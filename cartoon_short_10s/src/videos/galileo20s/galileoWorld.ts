import * as THREE from "three";
import { LIGHTS, LOOK } from "../demo10s/lights";
import { TONE, CHAR, untone } from "../demo10s/shade";
import { NOINK } from "../demo10s/ink";
import { Pen, fxCloud } from "../demo10s/toon";
import { HeroRig, DustFx, Facing } from "./galileoCast";
import { buildPisaTown } from "./galileoBuild";
import { SHOTS, camAt, ballY, BALCONY_Y, DROP_X, DROP_Z, DROP_F, HIT_F, LightMode } from "./galileoStory";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SKY_VS = "varying vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }";
const SKY_FS = "uniform vec3 uTop, uHor, uBot; varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 c = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.72)); c = mix(c, uBot, clamp(-h * 4.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }";

type ModeCfg = {
  az: number; el: number;
  lit: [number, number, number]; shade: [number, number, number]; lift: [number, number, number];
  top: string; hor: string; fog: string; fogNear: number; fogFar: number;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  charTint: [number, number, number]; charShade: number; sideTint: [number, number, number];
  bounce: [number, number, number]; sat: number;
};

const NIGHT_CFG: ModeCfg = {
  az: 12, el: 28,
  lit: [0.46, 0.62, 0.96], shade: [0.10, 0.14, 0.28], lift: [0.04, 0.06, 0.14],
  top: "#0d1833", hor: "#2c4478", fog: "#2c4478", fogNear: 30, fogFar: 260,
  sunCol: "#cde8ff", sunI: 1.9, sky: "#354d80", ground: "#1a2238", hemiI: 0.45,
  charTint: [0.80, 0.90, 1.0], charShade: 0.85, sideTint: [0.82, 0.88, 1.0],
  bounce: [0.12, 0.16, 0.28], sat: 0.92,
};

const getCfg = (mode: LightMode): ModeCfg => {
  if (mode === "night") return NIGHT_CFG;
  const L = LIGHTS[mode];
  const K = LOOK[mode];
  return {
    az: L.az, el: L.el,
    lit: mode === "golden" ? [1.45, 0.68, 0.25] : L.lit,
    shade: L.shade, lift: L.lift,
    top: L.top, hor: L.hor, fog: L.fog, fogNear: L.fogNear, fogFar: L.fogFar,
    sunCol: L.sunCol, sunI: L.sunI, sky: L.sky, ground: L.ground, hemiI: L.hemiI,
    charTint: L.charTint, charShade: L.charShade, sideTint: L.sideTint,
    bounce: K.bounce, sat: K.sat,
  };
};

export class GalileoWorld {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.Fog;
  sky: THREE.Mesh;
  skyU: { uTop: THREE.IUniform<THREE.Color>; uHor: THREE.IUniform<THREE.Color>; uBot: THREE.IUniform<THREE.Color> };
  clouds: THREE.Mesh[] = [];
  sunDisc: THREE.Mesh;
  sunHalo: THREE.Mesh;

  ironBall: THREE.Mesh;
  woodBall: THREE.Mesh;
  fgCart: THREE.Group;
  galileo: HeroRig;
  scholarA: HeroRig;
  scholarB: HeroRig;
  dust: DustFx;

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
      new THREE.ShaderMaterial({ uniforms: this.skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false })
    );
    this.sky.layers.set(NOINK);
    this.root.add(this.sky);

    this.sunDisc = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xffcf9e, fog: false, depthWrite: false }));
    this.sunDisc.layers.set(NOINK);
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = haloCanvas.height = 128;
    const hctx = haloCanvas.getContext("2d")!;
    const grad = hctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,215,160,0.65)");
    grad.addColorStop(1, "rgba(255,215,160,0)");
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
      fxCloud(p, i + 2);
      const tex = new THREE.CanvasTexture(cc);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
      const a = (i / 8) * Math.PI * 2;
      m.position.set(Math.cos(a) * 310, 92 + (i % 3) * 26, Math.sin(a) * 310);
      m.scale.set(95, 48, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.root.add(m);
    }

    const town = buildPisaTown(this.root);
    this.ironBall = town.ironBall;
    this.woodBall = town.woodBall;
    this.fgCart = town.fgCart;

    this.galileo = new HeroRig({ coatLit: "#8c343e", coatShade: "#69242c", hatCol: "#5e242a", hatBrim: "#45191e", beard: true }, false);
    this.scholarA = new HeroRig({ coatLit: "#4b86b4", coatShade: "#36648b", hatCol: "#2c3d5e", hatBrim: "#1e2a42" }, true);
    this.scholarB = new HeroRig({ coatLit: "#788652", coatShade: "#56613a", hatCol: "#4a3e2e", hatBrim: "#332a1e" }, true);
    this.root.add(this.galileo.root, this.scholarA.root, this.scholarB.root);

    this.dust = new DustFx(this.root);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const mode = SHOTS[id - 1].light;
    const cfg = getCfg(mode);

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
    untone(cfg.top, this.skyU.uTop.value);
    untone(cfg.hor, this.skyU.uHor.value);
    untone(cfg.hor, this.skyU.uBot.value);
    untone(cfg.fog, this.fog.color);
    this.fog.near = cfg.fogNear;
    this.fog.far = cfg.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    const az = THREE.MathUtils.degToRad(cfg.az);
    const el = THREE.MathUtils.degToRad(cfg.el);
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
    this.sun.color.set(cfg.sunCol);
    this.sun.intensity = cfg.sunI;
    this.hemi.color.set(cfg.sky);
    this.hemi.groundColor.set(cfg.ground);
    this.hemi.intensity = cfg.hemiI;

    TONE.uLitCol.value.set(...cfg.lit);
    TONE.uShadeCol.value.set(...cfg.shade);
    TONE.uShadeLift.value.set(...cfg.lift);
    TONE.uBounce.value.set(...cfg.bounce);
    TONE.uSat.value = cfg.sat;

    CHAR.uCharTint.value.set(...cfg.charTint);
    CHAR.uCharShade.value = cfg.charShade;
    CHAR.uSideTint.value.set(...cfg.sideTint);

    const showDisc = mode !== "day";
    this.sunDisc.visible = showDisc;
    this.sunHalo.visible = showDisc;
    if (showDisc) {
      (this.sunDisc.material as THREE.MeshBasicMaterial).color.set(mode === "night" ? "#e6f2ff" : "#ffcf9e");
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 850);
      this.sunDisc.quaternion.copy(cam.quaternion);
      this.sunHalo.position.copy(this.sunDisc.position);
      this.sunHalo.scale.setScalar(mode === "night" ? 180 : 260);
      this.sunHalo.quaternion.copy(cam.quaternion);
    }

    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    // Foreground cart visible in Shot 1 only
    this.fgCart.visible = id === 1;

    // Balls
    this.ironBall.position.set(DROP_X - 0.35, ballY(f, 0.28), DROP_Z);
    this.woodBall.position.set(DROP_X + 0.35, ballY(f, 0.14), DROP_Z);

    // Galileo walks 3/4 right along balcony (f 120..255), then leans 3/4 over rail (f 255..420)
    const galWalk = f >= 120 && f < 255;
    const galX = galWalk ? 2.2 + ((f - 120) / 135) * (DROP_X - 2.2) : DROP_X;
    this.galileo.pose(f, cam, {
      x: galX,
      y: BALCONY_Y,
      z: DROP_Z - 0.35,
      walking: galWalk,
      expr: f >= DROP_F ? "grin" : "neutral",
      facing: "right34",
      armsOut: f >= DROP_F - 12 && f < DROP_F + 24,
      lean: f >= 270 && f < DROP_F + 20 ? -0.10 : 0,
      seed: 1,
    });

    // Scholars argue 3/4 toward each other (0..14.4s), turn "front" ONLY on shocked reaction (14.5..17.5s)
    const shocked = f >= HIT_F + 14;
    const facA: Facing = shocked ? "front" : "right34";
    const facB: Facing = shocked ? "front" : "left34";
    this.scholarA.pose(f, cam, {
      x: -0.85, z: 4.4, walking: false,
      expr: shocked ? "shock" : f >= 120 && f < 270 ? "laugh" : "stern",
      facing: facA, seed: 2,
    });
    this.scholarB.pose(f, cam, {
      x: 0.85, z: 4.4, walking: false,
      expr: shocked ? "shock" : f >= 120 && f < 270 ? "laugh" : "grin",
      facing: facB, seed: 3,
    });

    this.dust.update(f, cam, [DROP_X, 0, DROP_Z], HIT_F);

    return focus;
  }
}
