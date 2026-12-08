import * as THREE from "three";
import { LIGHTS, LOOK } from "../demo10s/lights";
import { TONE, CHAR, untone } from "../demo10s/shade";
import { NOINK } from "../demo10s/ink";
import { Pen, fxCloud } from "../demo10s/toon";
import { MechanicRig, DrumFx } from "./drumCast";
import { buildOilDrum, buildWorkshopYard, DrumAssembly } from "./drumBuild";
import { SHOTS, camAt, crushAt, mechanicPos, CRUSH_F } from "./drumStory";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const SKY_VS = "varying vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }";
const SKY_FS = "uniform vec3 uTop, uHor, uBot; varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 c = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.72)); c = mix(c, uBot, clamp(-h * 4.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }";

export class DrumWorld {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.Fog;
  sky: THREE.Mesh;
  skyU: { uTop: THREE.IUniform<THREE.Color>; uHor: THREE.IUniform<THREE.Color>; uBot: THREE.IUniform<THREE.Color> };
  clouds: THREE.Mesh[] = [];
  sunDisc: THREE.Mesh;
  sunHalo: THREE.Mesh;

  drum: DrumAssembly;
  mechanic: MechanicRig;
  fx: DrumFx;
  fgCrate: THREE.Mesh;

  constructor() {
    const L0 = LIGHTS.day;
    this.fog = new THREE.Fog(L0.fog, L0.fogNear, L0.fogFar);
    this.sun = new THREE.DirectionalLight(L0.sunCol, L0.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 10;
    this.sun.shadow.camera.far = 260;
    this.sun.shadow.camera.left = -28;
    this.sun.shadow.camera.right = 28;
    this.sun.shadow.camera.top = 28;
    this.sun.shadow.camera.bottom = -28;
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
      new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(32, 32), new THREE.MeshBasicMaterial({ color: 0xffcf9e, fog: false, depthWrite: false }));
    this.sunDisc.layers.set(NOINK);
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = haloCanvas.height = 128;
    const hctx = haloCanvas.getContext("2d")!;
    const grad = hctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,207,158,0.68)");
    grad.addColorStop(1, "rgba(255,207,158,0)");
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 128, 128);
    this.sunHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(haloCanvas), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    this.sunHalo.layers.set(NOINK);
    this.root.add(this.sunDisc, this.sunHalo);

    for (let i = 0; i < 8; i++) {
      const cc = document.createElement("canvas");
      cc.width = 600; cc.height = 300;
      const p = new Pen(cc.getContext("2d")!);
      fxCloud(p, i + 3);
      const tex = new THREE.CanvasTexture(cc);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.cos(a) * 300, 90 + (i % 3) * 24, Math.sin(a) * 300);
      m.scale.set(95, 48, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.root.add(m);
    }

    const yard = buildWorkshopYard(this.root);
    this.fgCrate = yard.fgCrate;

    this.drum = buildOilDrum();
    this.drum.group.position.set(0, 0, 0);
    this.root.add(this.drum.group);

    this.mechanic = new MechanicRig();
    this.root.add(this.mechanic.root);

    this.fx = new DrumFx(this.root);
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

    // Camera-relative sun per preset (Day: az 75 / el 48, Golden: az 6 / el 7)
    const az = THREE.MathUtils.degToRad(L.az);
    const el = THREE.MathUtils.degToRad(L.el);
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

    // Restore warm golden sunlit key alongside #444380 violet-blue shadows (no pure-white clipping)
    TONE.uLitCol.value.set(isGolden ? 1.45 : L.lit[0], isGolden ? 0.68 : L.lit[1], isGolden ? 0.25 : L.lit[2]);
    TONE.uShadeCol.value.set(...L.shade);
    TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert;
    TONE.uSideK.value = L.sideK;
    TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;

    CHAR.uCharTint.value.set(...L.charTint);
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

    // Foreground crate visible only in Shot 1 & Shot 2 (outside 2.4 m of lens)
    this.fgCrate.visible = id !== 3;

    // Drum crush physics
    this.drum.updateCrush(crushAt(f));

    // Jointed Mechanic pose
    const mp = mechanicPos(f);
    const squash = f >= CRUSH_F && f < CRUSH_F + 8 ? Math.sin(((f - CRUSH_F) / 8) * Math.PI) : 0;
    this.mechanic.pose(f, cam, { ...mp, squash });

    // 2D Steam + Implosion Burst FX
    this.fx.update(f, cam, [0, 0, 0], CRUSH_F);

    return focus;
  }
}
