import * as THREE from "three";
import { LIGHTS, LOOK } from "../demo10s/lights";
import { TONE, CHAR, untone } from "../demo10s/shade";
import { NOINK } from "../demo10s/ink";
import { Pen, fxCloud } from "../demo10s/toon";
import { EngineerRig } from "./emasV2Cast";
import { buildAirportV2Scene } from "./emasV2Build";
import { SHOTS, camAt, engineerPos } from "./emasV2Story";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SKY_VS =
  "varying vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }";
const SKY_FS =
  "uniform vec3 uTop, uHor, uBot; varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 c = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.72)); c = mix(c, uBot, clamp(-h * 4.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }";

export class EmasV2World {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.Fog;
  sky: THREE.Mesh;
  skyU: {
    uTop: THREE.IUniform<THREE.Color>;
    uHor: THREE.IUniform<THREE.Color>;
    uBot: THREE.IUniform<THREE.Color>;
  };
  clouds: THREE.Mesh[] = [];
  sunDisc: THREE.Mesh;
  sunHalo: THREE.Mesh;
  engineer: EngineerRig;
  fgBarrier?: THREE.Mesh;
  hangarLight: THREE.PointLight;
  hangarRim: THREE.PointLight;
  hangarPool: THREE.Mesh;
  hangarShaft: THREE.Mesh;

  constructor() {
    const L0 = LIGHTS.day;
    this.fog = new THREE.Fog(L0.fog, L0.fogNear, L0.fogFar);
    this.sun = new THREE.DirectionalLight(L0.sunCol, L0.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -36;
    this.sun.shadow.camera.right = 36;
    this.sun.shadow.camera.top = 36;
    this.sun.shadow.camera.bottom = -36;
    this.sun.shadow.bias = L0.bias;
    this.sun.shadow.normalBias = L0.normalBias;
    this.hemi = new THREE.HemisphereLight(L0.sky, L0.ground, L0.hemiI);
    this.root.add(this.sun, this.sun.target, this.hemi);

    this.skyU = {
      uTop: { value: untone(L0.top) },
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
      const cc = document.createElement("canvas");
      cc.width = 600;
      cc.height = 300;
      const p = new Pen(cc.getContext("2d")!);
      fxCloud(p, i + 4);
      const tex = new THREE.CanvasTexture(cc);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })
      );
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.cos(a) * 310, 92 + (i % 3) * 26, Math.sin(a) * 310);
      m.scale.set(95, 48, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.root.add(m);
    }

    const sc = buildAirportV2Scene(this.root);
    this.fgBarrier = sc?.fgBarrier;

    // Warm golden "HANGAR 04" bay light pool + soft light shaft + rim light for Shot 2 contrast
    this.hangarLight = new THREE.PointLight(0xffb44c, 0, 22, 1.3);
    this.hangarLight.position.set(-7.6, 3.6, -5.8);
    this.hangarRim = new THREE.PointLight(0xffcb78, 0, 14, 1.4);
    this.hangarRim.position.set(-5.8, 2.2, -5.8);

    const poolCanvas = document.createElement("canvas");
    poolCanvas.width = poolCanvas.height = 256;
    const pctx = poolCanvas.getContext("2d")!;
    const pgrad = pctx.createRadialGradient(104, 128, 12, 128, 128, 126);
    pgrad.addColorStop(0, "rgba(255, 218, 125, 0.92)");
    pgrad.addColorStop(0.45, "rgba(255, 185, 78, 0.56)");
    pgrad.addColorStop(0.8, "rgba(255, 155, 55, 0.18)");
    pgrad.addColorStop(1, "rgba(255, 145, 50, 0)");
    pctx.fillStyle = pgrad;
    pctx.fillRect(0, 0, 256, 256);
    const poolTex = new THREE.CanvasTexture(poolCanvas);
    poolTex.colorSpace = THREE.SRGBColorSpace;
    this.hangarPool = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 9.2),
      new THREE.MeshBasicMaterial({
        map: poolTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.hangarPool.rotation.x = -Math.PI / 2;
    this.hangarPool.position.set(-5.2, -0.035, -5.6);
    this.hangarPool.layers.set(NOINK);

    const shaftCanvas = document.createElement("canvas");
    shaftCanvas.width = 128;
    shaftCanvas.height = 256;
    const sctx = shaftCanvas.getContext("2d")!;
    const sgrad = sctx.createLinearGradient(0, 0, 0, 256);
    sgrad.addColorStop(0, "rgba(255, 208, 110, 0.34)");
    sgrad.addColorStop(0.65, "rgba(255, 180, 75, 0.14)");
    sgrad.addColorStop(1, "rgba(255, 160, 60, 0)");
    sctx.fillStyle = sgrad;
    sctx.beginPath();
    sctx.moveTo(28, 0);
    sctx.lineTo(100, 0);
    sctx.lineTo(126, 256);
    sctx.lineTo(2, 256);
    sctx.closePath();
    sctx.fill();
    const shaftTex = new THREE.CanvasTexture(shaftCanvas);
    shaftTex.colorSpace = THREE.SRGBColorSpace;
    this.hangarShaft = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 5.8),
      new THREE.MeshBasicMaterial({
        map: shaftTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    this.hangarShaft.position.set(-6.1, 1.85, -5.8);
    this.hangarShaft.rotation.y = Math.PI / 2;
    this.hangarShaft.rotation.x = -0.52;
    this.hangarShaft.layers.set(NOINK);

    this.root.add(this.hangarLight, this.hangarRim, this.hangarPool, this.hangarShaft);

    this.engineer = new EngineerRig();
    this.root.add(this.engineer.root);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const preset = SHOTS[id - 1].light;
    const L = LIGHTS[preset];
    const K = LOOK[preset];
    const isGolden = preset === "golden";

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
    untone(L.hor, this.skyU.uHor.value);
    untone(L.hor, this.skyU.uBot.value);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    // Shot 2 sun clears hangar wall (az=56 deg, el=22 deg) for warm golden key/rim against cool violet-blue shade
    const az = THREE.MathUtils.degToRad(id === 2 ? 56 : L.az);
    const el = THREE.MathUtils.degToRad(id === 2 ? 22 : L.el);
    const camFwd = V(0, 0, -1).applyQuaternion(cam.quaternion).setY(0).normalize();
    const camRight = V(1, 0, 0).applyQuaternion(cam.quaternion).setY(0).normalize();
    const sunDir = V()
      .addScaledVector(camFwd, Math.cos(az) * Math.cos(el))
      .addScaledVector(camRight, Math.sin(az) * Math.cos(el))
      .setY(Math.sin(el))
      .normalize();
    const focus = V(...c.look);
    this.sun.position.copy(focus).addScaledVector(sunDir, 120);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

    TONE.uLitCol.value.set(isGolden ? 1.45 : L.lit[0], isGolden ? 0.68 : L.lit[1], isGolden ? 0.25 : L.lit[2]);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;

    if (id === 2) {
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
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 850);
      this.sunDisc.quaternion.copy(cam.quaternion);
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(260);
      this.sunHalo.quaternion.copy(cam.quaternion);
    }

    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    if (this.fgBarrier) this.fgBarrier.visible = id === 1;
    const isDusk = id === 2;
    this.hangarLight.intensity = isDusk ? 42 : 0;
    this.hangarRim.intensity = isDusk ? 22 : 0;
    this.hangarPool.visible = isDusk;
    this.hangarShaft.visible = isDusk;
    this.engineer.pose(f, cam, engineerPos(f));

    return focus;
  }
}
