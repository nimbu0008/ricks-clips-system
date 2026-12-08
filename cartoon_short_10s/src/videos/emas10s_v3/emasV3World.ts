import * as THREE from "three";
import { LightPreset } from "../demo10s/lights";
import { TONE, CHAR, untone } from "../emas41s/v2Shade";
import { NOINK } from "../emas41s/v2Ink";
import { V2_LIGHTS, V2LightMode, coupleSkyBounce } from "../emas41s/v2Lights";
import { Pen } from "../demo10s/toon";
import { EngineerRig, updateCharacterRimLight } from "./emasV3Cast";
import { buildAirportV3Scene } from "./emasV3Build";
import { SHOTS, camAt, castAt } from "./emasV3Story";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SKY_VS =
  "varying vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }";
const SKY_FS =
  "uniform vec3 uTop, uMid, uHor, uBot; varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 low = mix(uHor, uMid, smoothstep(0.0, 0.24, h)); vec3 c = mix(low, uTop, smoothstep(0.18, 0.82, h)); c = mix(c, uBot, clamp(-h * 4.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }";

const SKY_MID: Record<"day" | "golden", string> = {
  day: "#6ea8e5",
  golden: "#f29f6d",
};

const CONE_VS =
  "varying vec3 vNormalV; varying vec3 vViewDir; varying vec2 vUv; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vNormalV = normalize(normalMatrix * normal); vViewDir = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }";
const CONE_FS =
  "uniform vec3 uColor; uniform float uOpacity; varying vec3 vNormalV; varying vec3 vViewDir; varying vec2 vUv; void main(){ float fres = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.75); float lengthFade = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y)); float a = fres * lengthFade * uOpacity; gl_FragColor = vec4(uColor * a, a); }";

function makeVolumetricCloudTex(
  seed: number,
  rimCol: string,
  midCol: string,
  bellyCol: string
): THREE.CanvasTexture {
  const cc = document.createElement("canvas");
  cc.width = 600;
  cc.height = 300;
  const ctx = cc.getContext("2d")!;
  const p = new Pen(ctx);
  const s = (n: number) => {
    const x = Math.sin(seed * 91.7 + n * 17.3) * 43758.5453;
    return x - Math.floor(x);
  };
  const puffs = [
    { x: 185, y: 172, rx: 88, ry: 56 },
    { x: 295, y: 146, rx: 112, ry: 74 },
    { x: 408, y: 168, rx: 92, ry: 58 },
    { x: 245, y: 185, rx: 76, ry: 44 },
    { x: 355, y: 182, rx: 82, ry: 46 },
  ];
  for (let i = 0; i < puffs.length; i++) {
    puffs[i].x += (s(i) - 0.5) * 26;
    puffs[i].y += (s(i + 5) - 0.5) * 14;
  }
  const traceCloud = () => {
    ctx.beginPath();
    for (const pf of puffs) {
      ctx.moveTo(pf.x + pf.rx, pf.y);
      ctx.ellipse(pf.x, pf.y, pf.rx, pf.ry, 0, 0, Math.PI * 2);
    }
  };
  traceCloud();
  ctx.fillStyle = midCol;
  ctx.fill();

  ctx.save();
  traceCloud();
  ctx.clip();
  ctx.fillStyle = rimCol;
  ctx.beginPath();
  for (const pf of puffs) {
    ctx.moveTo(pf.x + pf.rx * 0.95, pf.y - 16);
    ctx.ellipse(pf.x, pf.y - 18, pf.rx * 0.95, pf.ry * 0.72, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.fillStyle = midCol;
  ctx.beginPath();
  for (const pf of puffs) {
    ctx.moveTo(pf.x + pf.rx * 0.92, pf.y + 8);
    ctx.ellipse(pf.x, pf.y + 10, pf.rx * 0.92, pf.ry * 0.78, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  ctx.fillStyle = bellyCol;
  ctx.beginPath();
  for (const pf of puffs) {
    ctx.moveTo(pf.x + pf.rx * 0.96, pf.y + 42);
    ctx.ellipse(pf.x, pf.y + 44, pf.rx * 0.96, pf.ry * 0.65, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.restore();
  void p;

  const tex = new THREE.CanvasTexture(cc);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactAoTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(18, 16, 42, 0.72)");
  g.addColorStop(0.55, "rgba(28, 26, 60, 0.36)");
  g.addColorStop(1, "rgba(36, 34, 72, 0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeContactAoDecal(
  tex: THREE.Texture,
  rx: number,
  rz: number,
  x = 0,
  z = 0,
  y = 0.015
): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.layers.set(NOINK);
  return m;
}

function makeFresnelCone(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  color: THREE.ColorRepresentation,
  opacity: number
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 20, 1, true);
  geo.translate(0, -height / 2, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: CONE_VS,
    fragmentShader: CONE_FS,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat);
  m.layers.set(NOINK);
  return m;
}

export class EmasV3World {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.Fog;
  sky: THREE.Mesh;
  skyU: {
    uTop: THREE.IUniform<THREE.Color>;
    uMid: THREE.IUniform<THREE.Color>;
    uHor: THREE.IUniform<THREE.Color>;
    uBot: THREE.IUniform<THREE.Color>;
  };
  clouds: THREE.Mesh[] = [];
  dayCloudTexs: THREE.CanvasTexture[] = [];
  goldenCloudTexs: THREE.CanvasTexture[] = [];
  sunDisc: THREE.Mesh;
  sunHalo: THREE.Mesh;
  engineer: EngineerRig;
  fgBarrier: THREE.Mesh;
  jetGroup: THREE.Group;
  emasIntactGroup: THREE.Group;
  emasCrushedGroup: THREE.Group;
  hangarLight: THREE.PointLight;
  hangarRim: THREE.PointLight;
  hangarPool: THREE.Mesh;
  hangarCone: THREE.Mesh;
  aoEngineer: THREE.Mesh;

  sunDir = new THREE.Vector3(0.4, 0.7, 0.5).normalize();
  horizonColor = new THREE.Color("#9ccdf8");
  sunColor = new THREE.Color("#fff3e0");
  lightMode: V2LightMode = "day";
  shadowTint = new THREE.Color("#363842");

  constructor() {
    const L0 = V2_LIGHTS.day;
    this.fog = new THREE.Fog(L0.fog, L0.fogNear, L0.fogFar);
    this.sun = new THREE.DirectionalLight(L0.sunCol, L0.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 5;
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -40;
    this.sun.shadow.camera.right = 40;
    this.sun.shadow.camera.top = 40;
    this.sun.shadow.camera.bottom = -40;
    this.sun.shadow.bias = L0.bias;
    this.sun.shadow.normalBias = L0.normalBias;
    this.hemi = new THREE.HemisphereLight(L0.sky, L0.ground, L0.hemiI);
    this.root.add(this.sun, this.sun.target, this.hemi);

    this.skyU = {
      uTop: { value: untone(L0.top) },
      uMid: { value: untone(SKY_MID.day) },
      uHor: { value: untone(L0.hor) },
      uBot: { value: untone(L0.hor) },
    };
    this.sky = new THREE.Mesh(
      new THREE.SphereGeometry(950, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: this.skyU,
        vertexShader: SKY_VS,
        fragmentShader: SKY_FS,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(30, 32),
      new THREE.MeshBasicMaterial({ color: 0xffcf9e, fog: false, depthWrite: false })
    );
    this.sunDisc.layers.set(NOINK);
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = haloCanvas.height = 128;
    const hctx = haloCanvas.getContext("2d")!;
    const grad = hctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,215,160,0.68)");
    grad.addColorStop(1, "rgba(255,215,160,0)");
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 128, 128);
    this.sunHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(haloCanvas),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    this.sunHalo.layers.set(NOINK);
    this.root.add(this.sunDisc, this.sunHalo);

    for (let i = 0; i < 8; i++) {
      const dayTex = makeVolumetricCloudTex(i + 4, "#ffffff", "#eef4fc", "#b4c4de");
      const goldTex = makeVolumetricCloudTex(i + 4, "#fff2cc", "#f7d8b5", "#8f8ab0");
      this.dayCloudTexs.push(dayTex);
      this.goldenCloudTexs.push(goldTex);
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: dayTex, transparent: true, depthWrite: false, fog: false })
      );
      const a = i < 5 ? -Math.PI / 2 + (i - 2) * 0.38 : ((i - 5) / 3) * Math.PI * 1.4 + 0.4;
      const dist = 135 + (i % 3) * 24;
      m.position.set(Math.cos(a) * dist, 28 + (i % 4) * 8, Math.sin(a) * dist);
      m.scale.set(68, 34, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.root.add(m);
    }

    const sc = buildAirportV3Scene(this.root);
    this.fgBarrier = sc.fgBarrier;
    this.jetGroup = sc.jetGroup;
    this.emasIntactGroup = sc.emasIntactGroup;
    this.emasCrushedGroup = sc.emasCrushedGroup;

    // NOINK Contact AO decals under wheels, engineer feet, and runway beacons
    const aoTex = makeContactAoTexture();
    this.jetGroup.add(
      makeContactAoDecal(aoTex, 0.75, 0.9, 0, -4.1, 0.02),
      makeContactAoDecal(aoTex, 0.85, 1.0, -1.5, 0.5, 0.02),
      makeContactAoDecal(aoTex, 0.85, 1.0, 1.5, 0.5, 0.02)
    );
    this.aoEngineer = makeContactAoDecal(aoTex, 0.55, 0.45);
    this.root.add(this.aoEngineer);
    for (const b of sc.beaconLights) {
      this.root.add(makeContactAoDecal(aoTex, 0.38, 0.38, b.pos.x, b.pos.z, 0.015));
    }

    // Warm golden "HANGAR 04" light pool + Fresnel volumetric cone for 5s (id === 2)
    this.hangarLight = new THREE.PointLight(0xffb36b, 0, 22, 1.3);
    this.hangarLight.position.set(-7.6, 3.6, -5.8);
    this.hangarRim = new THREE.PointLight(0xffd08a, 0, 14, 1.4);
    this.hangarRim.position.set(-5.8, 2.2, -5.8);

    const poolCanvas = document.createElement("canvas");
    poolCanvas.width = poolCanvas.height = 256;
    const pctx = poolCanvas.getContext("2d")!;
    const pgrad = pctx.createRadialGradient(112, 128, 16, 128, 128, 126);
    pgrad.addColorStop(0, "rgba(255, 208, 130, 0.96)");
    pgrad.addColorStop(0.45, "rgba(255, 179, 107, 0.72)");
    pgrad.addColorStop(0.8, "rgba(255, 160, 72, 0.28)");
    pgrad.addColorStop(1, "rgba(255, 145, 50, 0)");
    pctx.fillStyle = pgrad;
    pctx.fillRect(0, 0, 256, 256);
    const poolTex = new THREE.CanvasTexture(poolCanvas);
    poolTex.colorSpace = THREE.SRGBColorSpace;
    this.hangarPool = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 13),
      new THREE.MeshBasicMaterial({
        map: poolTex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.hangarPool.rotation.x = -Math.PI / 2;
    this.hangarPool.position.set(-5.2, 0.02, -5.6);
    this.hangarPool.layers.set(NOINK);

    this.hangarCone = makeFresnelCone(0.6, 3.2, 5.2, "#ffb36b", 0.24);
    this.hangarCone.position.set(-7.2, 3.8, -5.8);
    this.hangarCone.rotation.z = -0.45;
    this.root.add(this.hangarLight, this.hangarRim, this.hangarPool, this.hangarCone);

    this.engineer = new EngineerRig();
    this.root.add(this.engineer.root);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const preset = SHOTS[id - 1].light;
    this.lightMode = preset;
    const isGolden = preset === "golden";
    const isHangarApron = id === 2;
    const L: LightPreset = V2_LIGHTS[preset];

    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...c.look);
    cam.rotateZ(c.roll);
    cam.fov = c.fov;
    cam.near = 0.2;
    cam.far = 1500;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.layers.enable(NOINK);

    this.sky.position.copy(cam.position);
    untone(L.top, this.skyU.uTop.value);
    untone(SKY_MID[preset], this.skyU.uMid.value);
    untone(L.hor, this.skyU.uHor.value);
    untone(L.hor, this.skyU.uBot.value);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    this.horizonColor.set(L.hor);
    this.sunColor.set(L.sunCol);
    this.shadowTint.set(isGolden ? "#444380" : "#363842");

    const az = THREE.MathUtils.degToRad(isHangarApron ? 58 : L.az);
    const el = THREE.MathUtils.degToRad(isHangarApron ? 24 : L.el);
    const camFwd = V(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize();
    const camRight = V(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
    this.sunDir
      .set(0, 0, 0)
      .addScaledVector(camFwd, Math.cos(az) * Math.cos(el))
      .addScaledVector(camRight, Math.sin(az) * Math.cos(el))
      .setY(Math.sin(el))
      .normalize();

    const focus = V(...c.look);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 120);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;

    coupleSkyBounce(this.hemi, L, preset);
    this.hemi.intensity = isGolden ? 0.82 : 0.78;

    TONE.uLitCol.value.set(
      isGolden ? 1.26 : 1.42,
      isGolden ? 1.15 : 1.38,
      isGolden ? 0.96 : 1.28
    );
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(
      isGolden ? 0.052 : 0.055,
      isGolden ? 0.050 : 0.058,
      isGolden ? 0.068 : 0.068
    );
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(
      isHangarApron ? 0.18 : 0.04,
      isHangarApron ? 0.11 : 0.02,
      isHangarApron ? 0.04 : 0.0
    );
    TONE.uSat.value = isGolden ? 0.95 : 0.88;

    if (isHangarApron) {
      CHAR.uCharTint.value.set(1.06, 0.82, 0.56);
    } else {
      CHAR.uCharTint.value.set(...L.charTint);
    }
    CHAR.uCharShade.value = L.charShade;
    CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad;
    CHAR.uSideTint.value.set(...L.sideTint);

    this.sunDisc.visible = isGolden;
    this.sunHalo.visible = isGolden;
    if (isGolden) {
      this.sunDisc.position.copy(cam.position).addScaledVector(this.sunDir, 850);
      this.sunDisc.quaternion.copy(cam.quaternion);
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(260);
      this.sunHalo.quaternion.copy(cam.quaternion);
    }

    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i];
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = isGolden
        ? this.goldenCloudTexs[i]
        : this.dayCloudTexs[i];
    }

    this.fgBarrier.visible = id === 1;
    this.hangarLight.intensity = isHangarApron ? 90 : 0;
    this.hangarRim.intensity = isHangarApron ? 45 : 0;
    this.hangarPool.visible = isHangarApron;
    this.hangarCone.visible = isHangarApron;

    const st = castAt(f);
    this.jetGroup.position.set(st.jetPos.x, st.jetPos.y, st.jetPos.z);
    this.jetGroup.rotation.set(0, st.jetPos.yaw, 0);
    this.emasIntactGroup.visible = !st.emasCrushed;
    this.emasCrushedGroup.visible = st.emasCrushed;

    this.engineer.pose(f, cam, st.engineer);
    updateCharacterRimLight(this.engineer.root, this.sunDir, cam, L.sunCol);
    this.aoEngineer.visible = st.engineer.visible !== false;
    this.aoEngineer.position.set(st.engineer.x, 0.015, st.engineer.z);

    return focus;
  }
}
