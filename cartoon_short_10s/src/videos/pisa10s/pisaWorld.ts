import * as THREE from "three";
import { LIGHTS, LOOK } from "../demo10s/lights";
import { TONE, CHAR, twoTone, untone } from "../demo10s/shade";
import { NOINK } from "../demo10s/ink";
import { cobbleHD, grassHD, stoneHD, facadeHD, roofHD, rep } from "../demo10s/paint";
import { Pen, bodyFront, bodySide, townsfolk, fxCloud, fxPuff, fxRing, fxBurst, SKINS, Outfit, Expr } from "../demo10s/toon";
import { cardShade, blobMaterial } from "../demo10s/cardshade";
import { TOWER_TILT, DROP_F, HIT_F, DROP_X, DROP_Z, ballY, camAt, SHOTS } from "./pisaStory";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lam = (color: number, map?: THREE.Texture) =>
  twoTone(new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, ...(map ? { map } : {}) }));

const SKY_VS = "varying vec3 vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; }";
const SKY_FS = "uniform vec3 uTop, uHor, uBot; varying vec3 vD; void main(){ float h = normalize(vD).y; vec3 c = mix(uHor, uTop, pow(clamp(h, 0.0, 1.0), 0.72)); c = mix(c, uBot, clamp(-h * 4.0, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0); }";

const GALILEO: Outfit = {
  jacket: "#7d2932",
  pants: "#322e3c",
  boots: "#241726",
  hat: "hair",
  hair: "#c8c4be",
  moustache: "#c8c4be",
  skin: SKINS[0],
  build: "stout",
};

const PROFESSOR: Outfit = {
  jacket: "#3a4c7a",
  pants: "#2d303d",
  boots: "#241726",
  hat: "hair",
  hair: "#5a4a3a",
  moustache: "#5a4a3a",
  skin: SKINS[1],
  build: "adult",
};

const makeBlobTex = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 128);
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 56);
  grad.addColorStop(0, "rgba(45,35,55,0.65)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

type ActorCard = {
  mesh: THREE.Mesh;
  blob: THREE.Mesh;
  tex: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
};

const makeCard = (root: THREE.Group, blobTex: THREE.Texture, h = 1.75): ActorCard => {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const mat = cardShade(new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.45 }));
  const w = h * (600 / 1000);
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.layers.set(NOINK);
  root.add(mesh);

  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), blobMaterial(blobTex));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  blob.layers.set(NOINK);
  root.add(blob);

  return { mesh, blob, tex, canvas, ctx };
};

const drawCard = (c: ActorCard, fn: (p: Pen) => void) => {
  c.ctx.clearRect(0, 0, c.canvas.width, c.canvas.height);
  const p = new Pen(c.ctx);
  fn(p);
  c.tex.needsUpdate = true;
};

export class PisaWorld {
  root = new THREE.Group();
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.Fog;
  sky: THREE.Mesh;
  skyU: { uTop: THREE.IUniform<THREE.Color>; uHor: THREE.IUniform<THREE.Color>; uBot: THREE.IUniform<THREE.Color> };
  clouds: THREE.Mesh[] = [];
  sunDisc: THREE.Mesh;
  sunHalo: THREE.Mesh;

  cannonball: THREE.Mesh;
  pebble: THREE.Mesh;
  galileoBalcony: ActorCard;
  galileoGround: ActorCard;
  prof: ActorCard;
  crowd: { card: ActorCard; outfit: Outfit; x: number; z: number; seed: number }[] = [];
  fxPuffCard: THREE.Mesh;
  fxPuffTex: THREE.CanvasTexture;
  fxPuffCtx: CanvasRenderingContext2D;
  fxBurstCard: THREE.Mesh;
  fxBurstTex: THREE.CanvasTexture;
  fxBurstCtx: CanvasRenderingContext2D;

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

    // Sky dome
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

    // Golden sun disc + halo
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(32, 32),
      new THREE.MeshBasicMaterial({ color: 0xffdfaa, fog: false, depthWrite: false })
    );
    this.sunDisc.layers.set(NOINK);
    const haloCanvas = document.createElement("canvas");
    haloCanvas.width = haloCanvas.height = 128;
    const hctx = haloCanvas.getContext("2d")!;
    const grad = hctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, "rgba(255,215,150,0.65)");
    grad.addColorStop(1, "rgba(255,215,150,0)");
    hctx.fillStyle = grad;
    hctx.fillRect(0, 0, 128, 128);
    this.sunHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(haloCanvas), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })
    );
    this.sunHalo.layers.set(NOINK);
    this.root.add(this.sunDisc, this.sunHalo);

    // Clouds (600x300 design space scaled down to 256x128)
    for (let i = 0; i < 10; i++) {
      const cc = document.createElement("canvas");
      cc.width = 600; cc.height = 300;
      const p = new Pen(cc.getContext("2d")!);
      fxCloud(p, i + 1);
      const tex = new THREE.CanvasTexture(cc);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
      const a = (i / 10) * Math.PI * 2;
      m.position.set(Math.cos(a) * 320, 95 + (i % 3) * 28, Math.sin(a) * 320);
      m.scale.set(95, 48, 1);
      m.layers.set(NOINK);
      this.clouds.push(m);
      this.root.add(m);
    }

    // Piazza ground: green lawn + cobbled square
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), lam(0xffffff, rep(grassHD(), 24, 24)));
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.y = -0.02;
    lawn.receiveShadow = true;
    this.root.add(lawn);

    const plaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.14, 36), lam(0xffffff, rep(cobbleHD(), 7, 7)));
    plaza.position.set(0, -0.05, 4);
    plaza.receiveShadow = true;
    this.root.add(plaza);

    // Leaning Tower of Pisa (7 stacked cream-stone tiers + belfry, tilted around Z)
    const tower = new THREE.Group();
    tower.position.set(0, 0, 0);
    tower.rotation.z = TOWER_TILT;
    const stoneMat = lam(0xe8dfd0, rep(stoneHD(), 3, 2));
    const darkArchMat = lam(0x3a3236);
    const tierH = 2.85;
    for (let t = 0; t < 7; t++) {
      const r = t === 6 ? 2.45 : 3.25 - t * 0.04;
      const h = t === 6 ? 2.7 : tierH;
      const yBase = t * tierH;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.9, h, 24), stoneMat);
      core.position.y = yBase + h / 2;
      core.castShadow = true;
      core.receiveShadow = true;
      tower.add(core);

      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.24, 24), stoneMat);
      ring.position.y = yBase + h;
      ring.castShadow = true;
      tower.add(ring);

      const nCols = t === 6 ? 12 : 16;
      for (let k = 0; k < nCols; k++) {
        const ang = (k / nCols) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, h - 0.35, 8), stoneMat);
        col.position.set(Math.cos(ang) * (r * 0.94), yBase + h / 2, Math.sin(ang) * (r * 0.94));
        col.castShadow = true;
        tower.add(col);
        if (t > 0) {
          const arch = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.55, 0.18), darkArchMat);
          arch.position.set(Math.cos(ang + Math.PI / nCols) * (r * 0.88), yBase + h * 0.48, Math.sin(ang + Math.PI / nCols) * (r * 0.88));
          arch.rotation.y = -(ang + Math.PI / nCols) + Math.PI / 2;
          tower.add(arch);
        }
      }
    }
    this.root.add(tower);

    // Surrounding Italian townhouses
    const houses: [number, number, number, number, number, string][] = [
      [-18, -14, 10, 7.5, 8, "#d98a6c"],
      [-7, -18, 11, 8.8, 8, "#e6c78c"],
      [16, -15, 11, 8.2, 8, "#c96f55"],
      [-20, 6, 9, 7.2, 12, "#dfd1b8"],
      [21, 4, 9, 7.8, 12, "#d49a6a"],
    ];
    for (let i = 0; i < houses.length; i++) {
      const [hx, hz, hw, hh, hd, col] = houses[i];
      const ftex = facadeHD(`pisa_h_${i}`, hw, hh, { wall: col, shutter: "#4a645a" });
      const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), lam(0xffffff, ftex));
      body.position.set(hx, hh / 2, hz);
      body.castShadow = true;
      body.receiveShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hw, hd) * 0.72, 2.8, 4), lam(0xffffff, roofHD("#a44b36")));
      roof.rotation.y = Math.PI / 4;
      roof.position.set(hx, hh + 1.4, hz);
      roof.castShadow = true;
      this.root.add(body, roof);
    }

    // Cypress trees
    const trunkMat = lam(0x5c4230);
    const leafMat = lam(0x3b6e3c);
    for (const [tx, tz, th] of [[-12, -6, 6.5], [-13, 12, 7.2], [13, -7, 6.8], [14, 14, 5.8]] as [number, number, number][]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.4, 8), trunkMat);
      tr.position.set(tx, 0.7, tz);
      const cy = new THREE.Mesh(new THREE.ConeGeometry(1.05, th, 10), leafMat);
      cy.position.set(tx, 1.4 + th / 2, tz);
      cy.castShadow = true;
      this.root.add(tr, cy);
    }

    // Cannonball & pebble
    this.cannonball = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), lam(0x2d3038));
    this.cannonball.castShadow = true;
    this.pebble = new THREE.Mesh(new THREE.SphereGeometry(0.10, 16, 12), lam(0xd9b37c));
    this.pebble.castShadow = true;
    this.root.add(this.cannonball, this.pebble);

    // Characters
    const blobTex = makeBlobTex();
    this.galileoBalcony = makeCard(this.root, blobTex, 1.75);
    this.galileoGround = makeCard(this.root, blobTex, 1.75);
    this.prof = makeCard(this.root, blobTex, 1.72);

    const spots: [number, number][] = [
      [1.2, 4.5], [2.4, 5.8], [5.4, 4.2], [6.5, 5.4],
      [-0.8, 6.4], [3.1, 7.3], [4.9, 6.9], [7.2, 7.2],
    ];
    for (let i = 0; i < spots.length; i++) {
      const [x, z] = spots[i];
      this.crowd.push({ card: makeCard(this.root, blobTex, 1.68), outfit: townsfolk(i), x, z, seed: i + 10 });
    }

    // Impact FX cards (600x600 design space)
    const makeFx = () => {
      const c = document.createElement("canvas");
      c.width = 600; c.height = 600;
      const ctx = c.getContext("2d")!;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.layers.set(NOINK);
      m.visible = false;
      this.root.add(m);
      return { m, tex, ctx, c };
    };
    const pfx = makeFx();
    this.fxPuffCard = pfx.m; this.fxPuffTex = pfx.tex; this.fxPuffCtx = pfx.ctx;
    const bfx = makeFx();
    this.fxBurstCard = bfx.m; this.fxBurstTex = bfx.tex; this.fxBurstCtx = bfx.ctx;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const preset = SHOTS[id - 1].light;
    const L = LIGHTS[preset];
    const K = LOOK[preset];
    const isGolden = preset === "golden";

    // Camera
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

    // Sky & fog
    this.sky.position.copy(cam.position);
    untone(L.top, this.skyU.uTop.value);
    untone(L.hor, this.skyU.uHor.value);
    untone(L.hor, this.skyU.uBot.value);
    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    // Sun relative to camera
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

    TONE.uLitCol.value.set(...L.lit);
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

    for (const m of this.clouds) {
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
    }

    // Balls
    const yBig = ballY(f, 0.26);
    const ySmall = ballY(f, 0.10);
    this.cannonball.position.set(DROP_X - 0.35, yBig, DROP_Z);
    this.pebble.position.set(DROP_X + 0.35, ySmall, DROP_Z);

    // Galileo at balcony (visible shots 1..3)
    const showBalcony = id !== 4;
    this.galileoBalcony.mesh.visible = showBalcony;
    this.galileoBalcony.blob.visible = false;
    if (showBalcony) {
      this.galileoBalcony.mesh.position.set(DROP_X - 0.45, 19.75, DROP_Z - 0.35);
      this.galileoBalcony.mesh.lookAt(cam.position.x, this.galileoBalcony.mesh.position.y, cam.position.z);
      const expr: Expr = f >= DROP_F ? "grin" : "neutral";
      drawCard(this.galileoBalcony, (p) => bodyFront(p, GALILEO, { expr, mode: "stand", blink: f % 60 < 4 ? 1 : 0, seed: 1 }));
    }

    // Galileo walking in golden hour (shot 4)
    const showGroundGal = id === 4;
    this.galileoGround.mesh.visible = showGroundGal;
    this.galileoGround.blob.visible = showGroundGal;
    if (showGroundGal) {
      const u = Math.max(0, (f - 220) / 80);
      const gx = -1.5 + u * 3.8;
      this.galileoGround.mesh.position.set(gx, 0.02, 4.2);
      this.galileoGround.blob.position.set(gx, 0.03, 4.2);
      this.galileoGround.mesh.lookAt(cam.position.x, this.galileoGround.mesh.position.y, cam.position.z);
      const phase = (f * 0.06) % 1;
      drawCard(this.galileoGround, (p) => bodySide(p, GALILEO, { expr: "laugh", mode: "march", phase, blink: f % 55 < 4 ? 1 : 0, seed: 1 }));
    }

    // Professor
    this.prof.mesh.position.set(1.8, 0.02, 3.2);
    this.prof.blob.position.set(1.8, 0.03, 3.2);
    this.prof.mesh.lookAt(cam.position.x, this.prof.mesh.position.y, cam.position.z);
    const profExpr: Expr = f >= HIT_F ? "shock" : "stern";
    drawCard(this.prof, (p) => bodyFront(p, PROFESSOR, { expr: profExpr, mode: "stand", blink: f % 70 < 4 ? 1 : 0, seed: 2 }));

    // Crowd
    for (const cr of this.crowd) {
      cr.card.mesh.position.set(cr.x, 0.02, cr.z);
      cr.card.blob.position.set(cr.x, 0.03, cr.z);
      cr.card.mesh.lookAt(cam.position.x, cr.card.mesh.position.y, cam.position.z);
      const expr: Expr = f >= HIT_F ? "shock" : "neutral";
      drawCard(cr.card, (p) => bodyFront(p, cr.outfit, { expr, mode: "stand", blink: (f + cr.seed * 7) % 65 < 4 ? 1 : 0, seed: cr.seed }));
    }

    // Impact dust & burst at HIT_F (f=183..205)
    const dtHit = (f - HIT_F) / 30;
    const showFx = f >= HIT_F && f < HIT_F + 22;
    this.fxPuffCard.visible = showFx;
    this.fxBurstCard.visible = f >= HIT_F && f < HIT_F + 12;
    if (showFx) {
      const u = Math.min(1, dtHit / 0.7);
      this.fxPuffCard.position.set(DROP_X, 0.8, DROP_Z);
      this.fxPuffCard.quaternion.copy(cam.quaternion);
      this.fxPuffCtx.clearRect(0, 0, 600, 600);
      const p1 = new Pen(this.fxPuffCtx);
      fxPuff(p1, u);
      fxRing(p1, u);
      this.fxPuffTex.needsUpdate = true;

      if (this.fxBurstCard.visible) {
        this.fxBurstCard.position.set(DROP_X, 0.5, DROP_Z + 0.1);
        this.fxBurstCard.quaternion.copy(cam.quaternion);
        this.fxBurstCtx.clearRect(0, 0, 600, 600);
        const p2 = new Pen(this.fxBurstCtx);
        fxBurst(p2, Math.min(1, dtHit / 0.35));
        this.fxBurstTex.needsUpdate = true;
      }
    }

    return focus;
  }
}
