import * as THREE from "three";
import { NOINK } from "../demo10s/ink";
import { cardShade, blobMaterial } from "../demo10s/cardshade";
import { Pen, INK, fxPuff, fxCreak, Expr } from "../demo10s/toon";
import type { Facing } from "./drumStory";

const makeTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return { t, c, ctx };
};

const makeLayerPlane = (w: number, h: number, tex: THREE.Texture, z: number, alphaTest = 0.45, py = 0) => {
  const mat = cardShade(
    new THREE.MeshLambertMaterial({
      map: tex,
      transparent: true,
      alphaTest,
      depthWrite: alphaTest > 0.2,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  const geo = new THREE.PlaneGeometry(w, h);
  if (py !== 0) geo.translate(0, py, 0);
  const m = new THREE.Mesh(geo, mat);
  m.position.z = z;
  m.layers.set(NOINK);
  return m;
};

type P2 = [number, number];

/** Measured superellipse bean contour (characters.md): nTop 1.70, nBot 2.26, egg -0.125, asym +-0.10, 1% W wobble */
const superellipsePts = (
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  nTop: number,
  nBot: number,
  egg: number,
  asym: number,
  wobbleAmp: number,
  n = 84
): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const exp = st < 0 ? nTop : nBot;
    const ax = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / exp);
    const ay = Math.sign(st) * Math.pow(Math.abs(st), 2 / exp);
    const eggScale = 1 + egg * ay;
    const asymScale = 1 + asym * Math.max(0, ct * Math.sign(asym || 1)) * (1 - Math.abs(ay) * 0.4);
    const wob = 1 + wobbleAmp * (Math.sin(i * 1.9 + 0.7) * 0.6 + Math.cos(i * 3.1) * 0.4);
    pts.push([cx + rx * ax * eggScale * asymScale * wob, cy + ry * ay * wob]);
  }
  return pts;
};

const tracePoly = (ctx: CanvasRenderingContext2D, pts: P2[]) => {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
};

/** Variable-width plum ink stroke: ~2.9-3.5x taper (0.65x thin top/lit -> 1.95x thick bottom/shadow) */
const taperedStroke = (ctx: CanvasRenderingContext2D, pts: P2[], baseW: number, lightAng = -2.2) => {
  ctx.fillStyle = INK;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ang = Math.atan2(a[1] - (pts[0][1] + pts[Math.floor(n / 2)][1]) * 0.5, a[0] - (pts[Math.floor(n / 4)][0] + pts[Math.floor((3 * n) / 4)][0]) * 0.5);
    const shadow = 0.5 - 0.5 * Math.cos(ang - lightAng); // 0 = lit/top, 1 = shadow/bottom
    const w = baseW * (0.65 + 1.35 * Math.pow(shadow, 1.35)); // 0.65x -> 2.00x (~3.1x taper)
    ctx.strokeStyle = INK;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
};

const makeBlobTex = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 128);
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 56);
  grad.addColorStop(0, "rgba(40,32,52,0.65)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/**
 * Agent 02: Separated-layer jointed CharacterRoot (NEVER a single flat plane).
 * Proportions: ~3.5 HH (~1.72 m tall), bean head h/w ~0.935, plum ink #241726,
 * planted soles at y = 0, separate legs/torso/arms+wrench/head/face/cap with 1-3f lag.
 */
export class MechanicRig {
  root = new THREE.Group();
  contactShadowMesh: THREE.Mesh;
  legsGroup = new THREE.Group();
  leftLegPivot = new THREE.Group();
  rightLegPivot = new THREE.Group();
  torsoGroup = new THREE.Group();
  leftArmGroup = new THREE.Group();
  rightArmGroup = new THREE.Group();
  wrenchMesh: THREE.Mesh;
  headGroup = new THREE.Group();
  headBaseMesh: THREE.Mesh;
  headTexR34: THREE.CanvasTexture;
  headTexL34: THREE.CanvasTexture;
  headTexFront: THREE.CanvasTexture;
  faceMesh: THREE.Mesh;
  faceTex: THREE.CanvasTexture;
  faceCtx: CanvasRenderingContext2D;
  capGroup = new THREE.Group();
  sweatMesh: THREE.Mesh;

  private lastFaceKey = "";
  private lastHeadFacing: Facing = "right34";

  constructor() {
    // 1. Contact shadow at y = 0.02
    this.contactShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), blobMaterial(makeBlobTex()));
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.02;
    this.contactShadowMesh.layers.set(NOINK);
    this.root.add(this.contactShadowMesh);

    // 2. Legs (planted at y = 0, hip tucked 10 cm deep inside torso at x = ±0.062, y = 0.82, z = -0.002)
    this.legsGroup.position.y = 0;
    const legDraw = (flip: number) =>
      makeTex(120, 350, (ctx) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(60, 14);
        ctx.quadraticCurveTo(60 + flip * 10, 170, 60, 322);
        ctx.stroke();
        // Grounded boot
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.roundRect(44 + flip * 6, 316, 36, 18, 9);
        ctx.fill();
      }).t;
    const lLeg = makeLayerPlane(0.24, 0.86, legDraw(-1), -0.002, 0.4, -0.41);
    const rLeg = makeLayerPlane(0.24, 0.86, legDraw(1), -0.001, 0.4, -0.41);
    this.leftLegPivot.position.set(-0.062, 0.82, -0.002);
    this.rightLegPivot.position.set(0.062, 0.82, -0.002);
    this.leftLegPivot.add(lLeg);
    this.rightLegPivot.add(rLeg);
    this.legsGroup.add(this.leftLegPivot, this.rightLegPivot);
    this.root.add(this.legsGroup);

    // 3. Torso (clean bright 2-tone slate-blue coveralls #4b86b4 / #36648b, tapered plum ink)
    this.torsoGroup.position.set(0, 0.68, 0.002);
    const torsoTex = makeTex(280, 360, (ctx) => {
      const tPts = superellipsePts(140, 184, 84, 134, 2.05, 2.65, 0.08, 0.0, 0.008);
      tracePoly(ctx, tPts);
      ctx.fillStyle = "#4b86b4";
      ctx.fill();
      // Clean flat 2-tone cel shade crescent on left side (no muddy radial smudge)
      ctx.save();
      tracePoly(ctx, tPts);
      ctx.clip();
      ctx.fillStyle = "#36648b";
      ctx.fillRect(40, 40, 66, 290);
      ctx.restore();
      // Crisp straps + pocket + brass buttons
      ctx.fillStyle = "#2d5273";
      ctx.fillRect(88, 66, 20, 115);
      ctx.fillRect(172, 66, 20, 115);
      ctx.fillStyle = "#5c97c7";
      ctx.fillRect(108, 165, 64, 52);
      ctx.fillStyle = "#e8c45a";
      ctx.beginPath();
      ctx.arc(98, 140, 6, 0, Math.PI * 2);
      ctx.arc(182, 140, 6, 0, Math.PI * 2);
      ctx.fill();
      taperedStroke(ctx, tPts, 10);
    }).t;
    const torsoMesh = makeLayerPlane(0.56, 0.72, torsoTex, 0, 0.4, 0.34);
    this.torsoGroup.add(torsoMesh);
    this.root.add(this.torsoGroup);

    // 4. Arms (curved 0.055 W limbs tucked behind torso shoulder edge at x = ±0.11, z = -0.004)
    const armTex = makeTex(120, 280, (ctx) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(60, 20);
      ctx.quadraticCurveTo(42, 132, 60, 240);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(60, 246, 13, 0, Math.PI * 2);
      ctx.fill();
    }).t;
    this.leftArmGroup.position.set(-0.11, 0.50, -0.004);
    this.leftArmGroup.add(makeLayerPlane(0.24, 0.54, armTex, 0, 0.4, -0.24));

    this.rightArmGroup.position.set(0.11, 0.50, -0.004);
    this.rightArmGroup.add(makeLayerPlane(0.24, 0.54, armTex, 0, 0.4, -0.24));

    // Wrench prop centered directly inside the ink-dot hand (0, -0.46, 0.002)
    const wrenchTex = makeTex(220, 120, (ctx) => {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(25, 60);
      ctx.lineTo(175, 60);
      ctx.stroke();
      ctx.strokeStyle = "#8a95a0";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(25, 60);
      ctx.lineTo(175, 60);
      ctx.stroke();
      ctx.fillStyle = "#8a95a0";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(182, 60, 22, 0.5, Math.PI * 2 - 0.5);
      ctx.fill();
      ctx.stroke();
    }).t;
    this.wrenchMesh = makeLayerPlane(0.42, 0.22, wrenchTex, 0.002, 0.4);
    this.wrenchMesh.position.set(0.0, -0.46, 0.002);
    this.wrenchMesh.rotation.z = -0.35;
    this.rightArmGroup.add(this.wrenchMesh);
    this.torsoGroup.add(this.leftArmGroup, this.rightArmGroup);

    // 5. HeadGroup (seated 0.03 m into neck at y = 0.54, z = +0.008 m)
    // Measured superellipse bean head + soft lavender crescent #fef9f6 -> #e8e2f2 + 3.1x tapered plum ink
    this.headGroup.position.set(0, 0.54, 0.008);
    const makeHeadTex = (asym: number) =>
      makeTex(340, 320, (ctx) => {
        const hPts = superellipsePts(170, 165, 130, 121, 1.70, 2.26, -0.125, asym, 0.01);
        tracePoly(ctx, hPts);
        ctx.fillStyle = "#fef9f6";
        ctx.fill();
        // Soft 0.6 -> 0.8R lavender shadow crescent (#e8e2f2) on shadow side
        ctx.save();
        tracePoly(ctx, hPts);
        ctx.clip();
        const litX = asym > 0 ? 210 : asym < 0 ? 130 : 185;
        const grad = ctx.createRadialGradient(litX, 132, 35, 170, 165, 142);
        grad.addColorStop(0.58, "rgba(232,226,242,0)");
        grad.addColorStop(0.82, "rgba(232,226,242,0.92)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 340, 320);
        ctx.restore();
        taperedStroke(ctx, hPts, 10, asym < 0 ? -0.9 : -2.2);
      }).t;
    this.headTexR34 = makeHeadTex(0.10);
    this.headTexL34 = makeHeadTex(-0.10);
    this.headTexFront = makeHeadTex(0.0);
    this.headBaseMesh = makeLayerPlane(0.62, 0.58, this.headTexR34, 0, 0.4, 0.24);
    this.headGroup.add(this.headBaseMesh);

    // Face layer (z = +0.003 local)
    const ftex = makeTex(300, 260, () => {});
    this.faceTex = ftex.t;
    this.faceCtx = ftex.ctx;
    this.faceMesh = makeLayerPlane(0.50, 0.44, this.faceTex, 0.003, 0.1, 0.23);
    this.headGroup.add(this.faceMesh);

    // Cap layer (seated on crown strictly above eyebrows at y = 0.33, z = +0.006 local)
    this.capGroup.position.set(0, 0.33, 0.006);
    const capTex = makeTex(340, 200, (ctx) => {
      ctx.fillStyle = "#b84535";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.ellipse(160, 120, 118, 65, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cap visor
      ctx.fillStyle = "#8c3024";
      ctx.beginPath();
      ctx.ellipse(235, 128, 72, 18, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }).t;
    this.capGroup.add(makeLayerPlane(0.60, 0.35, capTex, 0, 0.4, 0.04));
    this.headGroup.add(this.capGroup);

    // Sweat drop FX on temple (for shocked/nervous payoff)
    const sweatTex = makeTex(80, 110, (ctx) => {
      ctx.fillStyle = "#9ad8ff";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(40, 12);
      ctx.quadraticCurveTo(68, 64, 40, 96);
      ctx.quadraticCurveTo(12, 64, 40, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }).t;
    this.sweatMesh = makeLayerPlane(0.11, 0.15, sweatTex, 0.008, 0.3);
    this.sweatMesh.position.set(0.24, 0.36, 0.008);
    this.sweatMesh.visible = false;
    this.headGroup.add(this.sweatMesh);

    this.torsoGroup.add(this.headGroup);
    this.root.add(this.torsoGroup);
  }

  private drawFace(expr: Expr, blink: boolean, facing: Facing) {
    const key = `${expr}_${blink ? 1 : 0}_${facing}`;
    if (key === this.lastFaceKey) return;
    this.lastFaceKey = key;
    const ctx = this.faceCtx;
    ctx.clearRect(0, 0, 300, 260);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineCap = "round";

    // Bold clean comic eyes at 0.26 W spacing, shifted +0.08 W toward facing side (NO tiny target circles)
    const faceOffsetX = facing === "right34" ? 26 : facing === "left34" ? -26 : 0;
    const cx = 150 + faceOffsetX;
    const lx = cx - 38;
    const rx = cx + 38;
    const ey = 122;
    const lScale = facing === "left34" ? 0.84 : 1;
    const rScale = facing === "right34" ? 0.84 : 1;

    if (blink) {
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(lx - 14 * lScale, ey); ctx.lineTo(lx + 14 * lScale, ey);
      ctx.moveTo(rx - 14 * rScale, ey); ctx.lineTo(rx + 14 * rScale, ey);
      ctx.stroke();
    } else if (expr === "shock") {
      // Wide comic shock eyes (bold outer ink + clean pupil, no tiny concentric rings)
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(lx, ey, 17 * lScale, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(rx, ey, 17 * rScale, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(lx, ey, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(rx, ey, 7, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(lx - 15, ey - 30); ctx.quadraticCurveTo(lx, ey - 40, lx + 15, ey - 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx - 15, ey - 30); ctx.quadraticCurveTo(rx, ey - 40, rx + 15, ey - 30); ctx.stroke();
    } else {
      // Bold ink-dot / half-lidded comic eyes (characters.md style)
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(lx, ey + 2, 10 * lScale, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(rx, ey + 2, 10 * rScale, 13, 0, 0, Math.PI * 2); ctx.fill();
      // Expressive comic brows
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(lx - 16, ey - 16); ctx.lineTo(lx + 14, ey - 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx - 14, ey - 14); ctx.lineTo(rx + 16, ey - 16); ctx.stroke();
    }

    // Small 3/4 nose tick toward facing direction
    if (facing !== "front") {
      const nx = cx + (facing === "right34" ? 10 : -10);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(nx, ey + 14);
      ctx.lineTo(nx + (facing === "right34" ? 10 : -10), ey + 24);
      ctx.lineTo(nx, ey + 30);
      ctx.stroke();
    }

    // Mouth shifted by faceOffsetX
    const my = 182;
    if (expr === "shock") {
      ctx.fillStyle = "#5a1e28";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(cx, my + 4, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === "grin") {
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, my - 4, 20, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 16, my);
      ctx.quadraticCurveTo(cx, my + 12, cx + 16, my - 2);
      ctx.stroke();
    }
    this.faceTex.needsUpdate = true;
  }

  /** Pose the jointed CharacterRoot with Agent 09 3/4 facing & walk-direction alignment (no crab-walking) */
  pose(f: number, cam: THREE.Camera, opts: { x: number; z: number; walking: boolean; sealing: boolean; shocked: boolean; facing: Facing; squash?: number }) {
    const t = f / 30;
    this.root.position.set(opts.x, 0, opts.z);
    // Orient root toward camera plane, then angle 3/4 toward interaction prop or walk direction
    this.root.lookAt(cam.position.x, 0, cam.position.z);
    if (opts.facing === "right34") this.root.rotation.y += 0.34;
    else if (opts.facing === "left34") this.root.rotation.y -= 0.34;

    const breathe = 1 + 0.016 * Math.sin(t * 2.6);
    const sq = opts.squash ?? 0;
    this.torsoGroup.scale.set(1 / breathe + sq * 0.08, breathe - sq * 0.08, 1);

    // Legs planted at y = 0, swinging in walk plane when walking
    if (opts.walking) {
      const ph = t * 2 * Math.PI * 1.4;
      this.leftLegPivot.rotation.z = Math.sin(ph) * 0.34;
      this.rightLegPivot.rotation.z = -Math.sin(ph) * 0.34;
      this.torsoGroup.position.y = 0.68 + Math.abs(Math.sin(ph)) * 0.04;
      this.torsoGroup.rotation.z = opts.facing === "left34" ? 0.07 : -0.07; // 4 deg lean in walk direction
    } else {
      this.leftLegPivot.rotation.z = 0;
      this.rightLegPivot.rotation.z = 0;
      this.torsoGroup.position.y = 0.68;
      this.torsoGroup.rotation.z = opts.shocked ? 0.04 : 0;
    }

    // Near/far arm Z-order + natural wrench orientation
    if (opts.sealing) {
      this.rightArmGroup.position.z = 0.006;
      this.leftArmGroup.position.z = -0.006;
      this.rightArmGroup.rotation.z = 0.85 + 0.28 * Math.sin(t * 14);
      this.leftArmGroup.rotation.z = -0.25;
      this.wrenchMesh.rotation.z = -0.35;
    } else if (opts.walking) {
      const ph = t * 2 * Math.PI * 1.4;
      this.leftArmGroup.position.z = 0.006;
      this.rightArmGroup.position.z = -0.006;
      this.leftArmGroup.rotation.z = -Math.sin(ph) * 0.28;
      this.rightArmGroup.rotation.z = Math.sin(ph) * 0.28;
      // Hang wrench naturally downward/forward along forearm while walking
      this.wrenchMesh.rotation.z = -1.35;
    } else if (opts.shocked) {
      this.rightArmGroup.position.z = 0.004;
      this.leftArmGroup.position.z = 0.004;
      this.rightArmGroup.rotation.z = 1.9;
      this.leftArmGroup.rotation.z = -1.9;
      this.wrenchMesh.rotation.z = -0.35;
    } else {
      this.rightArmGroup.rotation.z = 0.15 + 0.05 * Math.sin(t * 2.2);
      this.leftArmGroup.rotation.z = -0.15 - 0.05 * Math.sin(t * 2.2);
      this.wrenchMesh.rotation.z = -1.1;
    }

    // Head follow-through (1-frame lag: t - 1/30)
    const tHead = Math.max(0, t - 1 / 30);
    this.headGroup.rotation.z = opts.shocked ? -0.06 : 0.03 * Math.sin(tHead * 2.6);

    // Cap follow-through (3-frame lag: t - 3/30) + visor flips with facing direction
    const tCap = Math.max(0, t - 3 / 30);
    this.capGroup.scale.x = opts.facing === "left34" ? -1 : 1;
    this.capGroup.position.x = opts.facing === "right34" ? 0.03 : opts.facing === "left34" ? -0.03 : 0;
    this.capGroup.position.y = 0.33 + (opts.shocked ? 0.025 : 0.006 * Math.sin(tCap * 2.6));
    this.capGroup.rotation.z = opts.shocked ? -0.10 : 0.02 * Math.cos(tCap * 2.6);

    if (opts.facing !== this.lastHeadFacing) {
      this.lastHeadFacing = opts.facing;
      const mat = this.headBaseMesh.material as THREE.MeshLambertMaterial;
      mat.map = opts.facing === "right34" ? this.headTexR34 : opts.facing === "left34" ? this.headTexL34 : this.headTexFront;
      mat.needsUpdate = true;
    }

    const blink = (f % 54) < 4;
    const expr: Expr = opts.shocked ? "shock" : opts.sealing ? "grin" : "neutral";
    this.drawFace(expr, blink, opts.facing);
    this.sweatMesh.visible = opts.shocked && (f % 16 < 12);
  }
}

/** 2D FX Cards (steam wisps + implosion burst/creak) on NOINK layer */
export class DrumFx {
  steam: THREE.Mesh;
  steamTex: THREE.CanvasTexture;
  steamCtx: CanvasRenderingContext2D;
  burst: THREE.Mesh;
  burstTex: THREE.CanvasTexture;
  burstCtx: CanvasRenderingContext2D;

  constructor(root: THREE.Group) {
    const mk = (w: number, h: number) => {
      const c = document.createElement("canvas");
      c.width = 600; c.height = 600;
      const ctx = c.getContext("2d")!;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.layers.set(NOINK);
      root.add(m);
      return { m, tex, ctx };
    };
    const s = mk(1.5, 1.5);
    this.steam = s.m; this.steamTex = s.tex; this.steamCtx = s.ctx;
    const b = mk(2.8, 2.8);
    this.burst = b.m; this.burstTex = b.tex; this.burstCtx = b.ctx;
    this.burst.visible = false;
  }

  update(f: number, cam: THREE.Camera, drumPos: [number, number, number], implosionF: number) {
    // Steaming wisps above bung cap (f 0..105), fading out as it cools
    this.steam.visible = f < 110;
    if (this.steam.visible) {
      const u = ((f % 45) / 45);
      this.steam.position.set(drumPos[0] + 0.16, 1.35 + u * 0.45, drumPos[2]);
      this.steam.quaternion.copy(cam.quaternion);
      this.steamCtx.clearRect(0, 0, 600, 600);
      const p = new Pen(this.steamCtx);
      fxPuff(p, u);
      this.steamTex.needsUpdate = true;
    }

    // Implosion impact burst + creak lines at implosionF
    const dt = f - implosionF;
    this.burst.visible = dt >= 0 && dt < 20;
    if (this.burst.visible) {
      const u = Math.min(1, dt / 18);
      this.burst.position.set(drumPos[0], 0.72, drumPos[2] + 0.35);
      this.burst.quaternion.copy(cam.quaternion);
      this.burstCtx.clearRect(0, 0, 600, 600);
      const p = new Pen(this.burstCtx);
      fxPuff(p, u);
      fxCreak(p, u);
      this.burstTex.needsUpdate = true;
    }
  }
}
