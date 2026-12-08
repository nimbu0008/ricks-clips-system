import * as THREE from "three";
import { NOINK } from "../demo10s/ink";
import { cardShade, blobMaterial } from "../demo10s/cardshade";
import { INK } from "../demo10s/toon";

export type Facing = "right34" | "left34" | "front";
export type Expr = "neutral" | "grin";

type P2 = [number, number];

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

/**
 * Measured reference superellipse (REF_MICRO_DATASET/04_characters_ink):
 * h/w ~ 0.93, n_top = 1.70, n_bot = 2.26, egg = -0.125, asym = +-0.10, 1% wobble.
 */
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

/**
 * Variable-width plum ink (#241726) with ~3.1x thick/thin taper:
 * thin 0.65x on top/lit side, thick 2.00x on bottom/shadow side (50-90 deg).
 */
const taperedStroke = (ctx: CanvasRenderingContext2D, pts: P2[], baseW: number, lightAng = -2.2) => {
  const n = pts.length;
  const cx = (pts[Math.floor(n / 4)][0] + pts[Math.floor((3 * n) / 4)][0]) * 0.5;
  const cy = (pts[0][1] + pts[Math.floor(n / 2)][1]) * 0.5;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ang = Math.atan2(a[1] - cy, a[0] - cx);
    const shadow = 0.5 - 0.5 * Math.cos(ang - lightAng);
    const w = baseW * (0.65 + 1.35 * Math.pow(shadow, 1.35)); // 3.08x max/min taper
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
};

/** Tapered plum ink open stroke along a quadratic curve (for 0.055 W stick limbs). */
const taperedCurveLimb = (
  ctx: CanvasRenderingContext2D,
  p0: P2,
  p1: P2,
  p2: P2,
  baseW: number,
  steps = 20
) => {
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  let prev: P2 = p0;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const s = 1 - t;
    const cur: P2 = [
      s * s * p0[0] + 2 * s * t * p1[0] + t * t * p2[0],
      s * s * p0[1] + 2 * s * t * p1[1] + t * t * p2[1],
    ];
    // Slight taper: thicker near shoulder/hip, clean 0.055 W mid-limb
    const w = baseW * (1.08 - 0.16 * Math.sin(t * Math.PI));
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.lineTo(cur[0], cur[1]);
    ctx.stroke();
    prev = cur;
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
 * Airport Engineer Rig (emas10s_v2 — Agents 02 & 09 compliant):
 * - Jointed CharacterRoot hierarchy on NOINK layer with cardShade lighting
 * - Tucked legs (x = +-0.062, y = 0.82, z = -0.002) -> zero air gaps
 * - superellipsePts() head & torso (ctx.ellipse banned), 3.1x tapered plum ink (#241726)
 * - Bright #fef9f6 face + soft lavender shadow crescent, bold comic eyes, hard hat above brows
 * - Both arms clearly visible in right34, left34, and front; right hand gripping clipboard at chest/side
 * - Yaw-only cylindrical billboarding + facing state machine (zero crab-walking)
 */
export class EngineerRig {
  root = new THREE.Group();
  contactShadowMesh: THREE.Mesh;
  legsGroup = new THREE.Group();
  leftLegPivot = new THREE.Group();
  rightLegPivot = new THREE.Group();
  torsoGroup = new THREE.Group();
  leftArmGroup = new THREE.Group();
  rightArmGroup = new THREE.Group();
  clipboardMesh: THREE.Mesh;
  headGroup = new THREE.Group();
  headBaseMesh: THREE.Mesh;
  headTexR34: THREE.CanvasTexture;
  headTexL34: THREE.CanvasTexture;
  headTexFront: THREE.CanvasTexture;
  faceMesh: THREE.Mesh;
  faceTex: THREE.CanvasTexture;
  faceCtx: CanvasRenderingContext2D;
  hatGroup = new THREE.Group();

  private lastFaceKey = "";
  private lastHeadFacing: Facing = "right34";
  private lastExpr: Expr = "neutral";
  private swapBlinkUntil = -1;

  constructor() {
    // Ground contact shadow blob
    this.contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      blobMaterial(makeBlobTex())
    );
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.02;
    this.contactShadowMesh.layers.set(NOINK);
    this.root.add(this.contactShadowMesh);

    // Legs tucked deep behind torso bottom (x = +-0.062, y = 0.82, z = -0.002)
    const legDraw = (flip: number) =>
      makeTex(120, 350, (ctx) => {
        taperedCurveLimb(ctx, [60, 12], [60 + flip * 10, 170], [60, 322], 12);
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.roundRect(42 + flip * 5, 316, 38, 18, 9);
        ctx.fill();
      }).t;
    this.leftLegPivot.position.set(-0.062, 0.82, -0.002);
    this.rightLegPivot.position.set(0.062, 0.82, -0.002);
    this.leftLegPivot.add(makeLayerPlane(0.24, 0.86, legDraw(-1), -0.002, 0.4, -0.41));
    this.rightLegPivot.add(makeLayerPlane(0.24, 0.86, legDraw(1), -0.001, 0.4, -0.41));
    this.legsGroup.add(this.leftLegPivot, this.rightLegPivot);
    this.root.add(this.legsGroup);

    // Torso: high-vis orange safety vest (#d97a28 lit / #a65a1a shade) over slate shirt + reflective stripes
    this.torsoGroup.position.set(0, 0.68, 0.002);
    const torsoTex = makeTex(280, 360, (ctx) => {
      const tPts = superellipsePts(140, 184, 84, 134, 2.05, 2.65, 0.08, 0.0, 0.008);
      tracePoly(ctx, tPts);
      ctx.fillStyle = "#d97a28";
      ctx.fill();
      ctx.save();
      tracePoly(ctx, tPts);
      ctx.clip();
      // Left-side form shade
      ctx.fillStyle = "#a65a1a";
      ctx.fillRect(40, 40, 64, 290);
      // Reflective yellow-silver vest stripes
      ctx.fillStyle = "#e8e38c";
      ctx.fillRect(50, 210, 180, 22);
      ctx.fillRect(92, 60, 20, 150);
      ctx.fillRect(168, 60, 20, 150);
      // Shirt collar
      ctx.fillStyle = "#e8e2d6";
      ctx.beginPath();
      ctx.moveTo(112, 54);
      ctx.lineTo(140, 96);
      ctx.lineTo(168, 54);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      taperedStroke(ctx, tPts, 10);
    }).t;
    this.torsoGroup.add(makeLayerPlane(0.56, 0.72, torsoTex, 0, 0.4, 0.34));

    // Left arm: shoulder tucked behind left torso edge (x = -0.128, y = 0.50, z = -0.004),
    // curving cleanly outward at side with ink-dot hand clearly visible in all 3 facings
    const leftArmTex = makeTex(140, 280, (ctx) => {
      taperedCurveLimb(ctx, [96, 22], [30, 132], [40, 240], 11.5);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(40, 246, 13, 0, Math.PI * 2);
      ctx.fill();
    }).t;
    this.leftArmGroup.position.set(-0.128, 0.50, -0.004);
    this.leftArmGroup.add(makeLayerPlane(0.28, 0.54, leftArmTex, 0, 0.4, -0.24));

    // Right arm: shoulder tucked behind right torso edge (x = +0.115, y = 0.50, z = -0.004),
    // bent outward at elbow and up to chest/side so wrist & clipboard sit clearly at chest/side (never hips/crotch)
    const rightArmTex = makeTex(160, 240, (ctx) => {
      taperedCurveLimb(ctx, [46, 22], [96, 118], [116, 86], 11.5);
    }).t;
    this.rightArmGroup.position.set(0.115, 0.50, -0.004);
    this.rightArmGroup.add(makeLayerPlane(0.32, 0.46, rightArmTex, 0, 0.4, -0.17));

    // Clipboard + ink-dot hand visibly gripping its inner edge at the wrist (chest/side height)
    const clipTex = makeTex(180, 220, (ctx) => {
      ctx.fillStyle = "#9c7042";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(28, 24, 128, 172, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4efe6";
      ctx.fillRect(44, 48, 96, 130);
      // Blueprint/checklist lines on clipboard paper
      ctx.strokeStyle = "#8a94a0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(56, 76); ctx.lineTo(124, 76);
      ctx.moveTo(56, 102); ctx.lineTo(124, 102);
      ctx.moveTo(56, 128); ctx.lineTo(106, 128);
      ctx.stroke();
      // Metal clip
      ctx.fillStyle = "#7a828a";
      ctx.fillRect(64, 18, 52, 24);
      // Visible ink-dot hand + thumb gripping the clipboard edge at the wrist
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(34, 96, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef9f6";
      ctx.beginPath();
      ctx.arc(34, 96, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }).t;
    this.clipboardMesh = makeLayerPlane(0.26, 0.32, clipTex, 0.008, 0.4);
    this.clipboardMesh.position.set(0.155, -0.075, 0.008);
    this.rightArmGroup.add(this.clipboardMesh);
    this.torsoGroup.add(this.leftArmGroup, this.rightArmGroup);

    // HeadGroup (seated into neck at y = 0.54, z = 0.008; 1-frame lag)
    this.headGroup.position.set(0, 0.54, 0.008);
    const makeHeadTex = (asym: number) =>
      makeTex(340, 320, (ctx) => {
        // h/w = 121 / 130 = 0.931; n_top = 1.70, n_bot = 2.26, egg = -0.125, asym = +-0.10, wobble = 1%
        const hPts = superellipsePts(170, 165, 130, 121, 1.70, 2.26, -0.125, asym, 0.01);
        tracePoly(ctx, hPts);
        ctx.fillStyle = "#fef9f6";
        ctx.fill();
        ctx.save();
        tracePoly(ctx, hPts);
        ctx.clip();
        // Soft lavender shadow crescent on far side (lit face stays bright #fef9f6)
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

    // Face layer (z = +0.003 above headBaseMesh)
    const ftex = makeTex(300, 260, () => {});
    this.faceTex = ftex.t;
    this.faceCtx = ftex.ctx;
    this.faceMesh = makeLayerPlane(0.50, 0.44, this.faceTex, 0.003, 0.1, 0.23);
    this.headGroup.add(this.faceMesh);

    // Yellow safety hard hat strictly above eyebrows (y = 0.35, z = +0.006), superellipse dome + tapered plum ink
    this.hatGroup.position.set(0, 0.35, 0.006);
    const hatTex = makeTex(340, 200, (ctx) => {
      // Crown dome (half superellipse, no ctx.ellipse)
      const domePts: P2[] = [];
      for (let i = 0; i <= 40; i++) {
        const t = Math.PI + (i / 40) * Math.PI;
        const ct = Math.cos(t);
        const st = Math.sin(t);
        const ax = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / 1.85);
        const ay = Math.sign(st) * Math.pow(Math.abs(st), 2 / 1.85);
        domePts.push([160 + 116 * ax, 124 + 68 * ay]);
      }
      tracePoly(ctx, domePts);
      ctx.fillStyle = "#e8b838";
      ctx.fill();
      taperedStroke(ctx, domePts, 10, -2.2);

      // Hard hat visor brim pointing toward facing side
      const brimPts = superellipsePts(228, 128, 70, 16, 2.0, 2.2, 0.0, 0.12, 0.005, 48);
      tracePoly(ctx, brimPts);
      ctx.fillStyle = "#c99824";
      ctx.fill();
      taperedStroke(ctx, brimPts, 9, -2.2);
    }).t;
    this.hatGroup.add(makeLayerPlane(0.62, 0.36, hatTex, 0, 0.4, 0.04));
    this.headGroup.add(this.hatGroup);

    this.torsoGroup.add(this.headGroup);
    this.root.add(this.torsoGroup);
  }

  private drawFace(expr: Expr, blinkState: 0 | 1 | 2, facing: Facing) {
    const key = `${expr}_${blinkState}_${facing}`;
    if (key === this.lastFaceKey) return;
    this.lastFaceKey = key;
    const ctx = this.faceCtx;
    ctx.clearRect(0, 0, 300, 260);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineCap = "round";

    // +0.08 W shift toward facing side, 0.26 W eye spacing
    const faceOffsetX = facing === "right34" ? 26 : facing === "left34" ? -26 : 0;
    const cx = 150 + faceOffsetX;
    const lx = cx - 38;
    const rx = cx + 38;
    const ey = 124;
    const lScale = facing === "left34" ? 0.84 : 1;
    const rScale = facing === "right34" ? 0.84 : 1;

    if (blinkState === 2) {
      // Shut
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(lx - 14 * lScale, ey);
      ctx.lineTo(lx + 14 * lScale, ey);
      ctx.moveTo(rx - 14 * rScale, ey);
      ctx.lineTo(rx + 14 * rScale, ey);
      ctx.stroke();
    } else if (blinkState === 1) {
      // Half-blink
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(lx, ey + 4, 10 * lScale, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx, ey + 4, 10 * rScale, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 15, ey - 10);
      ctx.lineTo(lx + 14, ey - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 14, ey - 8);
      ctx.lineTo(rx + 15, ey - 10);
      ctx.stroke();
    } else {
      // Bold clean comic eyes (no blush, no catchlights) + brows
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(lx, ey + 2, 10 * lScale, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx, ey + 2, 10 * rScale, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 15, ey - 16);
      ctx.lineTo(lx + 14, ey - 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 14, ey - 14);
      ctx.lineTo(rx + 15, ey - 16);
      ctx.stroke();
    }

    // 3/4 profile nose
    if (facing !== "front") {
      const nx = cx + (facing === "right34" ? 10 : -10);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(nx, ey + 14);
      ctx.lineTo(nx + (facing === "right34" ? 10 : -10), ey + 24);
      ctx.lineTo(nx, ey + 30);
      ctx.stroke();
    }

    // Mouth
    const my = 182;
    if (expr === "grin") {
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
      ctx.quadraticCurveTo(cx, my + 10, cx + 16, my - 2);
      ctx.stroke();
    }
    this.faceTex.needsUpdate = true;
  }

  pose(
    f: number,
    cam: THREE.Camera,
    opts: { x: number; z: number; walking: boolean; pointing: boolean; expr: Expr; facing: Facing }
  ) {
    const t = f / 30;
    this.root.position.set(opts.x, 0, opts.z);

    // Yaw-only cylindrical billboarding + facing state machine (zero crab-walking)
    const dx = cam.position.x - opts.x;
    const dz = cam.position.z - opts.z;
    const camYaw = Math.atan2(dx, dz);
    const facingYaw = opts.facing === "right34" ? 0.34 : opts.facing === "left34" ? -0.34 : 0;
    this.root.rotation.set(0, camYaw + facingYaw, 0);

    // Volume-preserving breathing (+-1.6%)
    const breathe = 1 + 0.016 * Math.sin(t * 2.5);
    this.torsoGroup.scale.set(1 / Math.sqrt(breathe), breathe, 1);

    // Arm Z layering: near arm in front of torso edge, far arm behind (both always visible)
    if (opts.facing === "right34") {
      this.leftArmGroup.position.z = -0.004;
      this.rightArmGroup.position.z = 0.006;
      this.clipboardMesh.position.z = 0.008;
    } else if (opts.facing === "left34") {
      this.leftArmGroup.position.z = 0.006;
      this.rightArmGroup.position.z = -0.004;
      this.clipboardMesh.position.z = 0.010;
    } else {
      this.leftArmGroup.position.z = -0.004;
      this.rightArmGroup.position.z = -0.004;
      this.clipboardMesh.position.z = 0.008;
    }

    if (opts.walking) {
      const ph = t * 2 * Math.PI * 1.4;
      this.leftLegPivot.rotation.z = Math.sin(ph) * 0.32;
      this.rightLegPivot.rotation.z = -Math.sin(ph) * 0.32;
      this.torsoGroup.position.y = 0.68 + Math.abs(Math.sin(ph)) * 0.038;
      this.torsoGroup.rotation.z = opts.facing === "left34" ? 0.065 : opts.facing === "right34" ? -0.065 : 0;
      this.leftArmGroup.rotation.z = -0.26 - Math.sin(ph) * 0.22;
      this.rightArmGroup.rotation.z = 0.05 * Math.sin(ph);
      this.clipboardMesh.rotation.z = -0.10;
    } else {
      this.leftLegPivot.rotation.z = 0;
      this.rightLegPivot.rotation.z = 0;
      this.torsoGroup.position.y = 0.68;
      this.torsoGroup.rotation.z = 0;
      if (opts.pointing) {
        this.leftArmGroup.rotation.z = -0.36 - 0.05 * Math.sin(t * 3);
        this.rightArmGroup.rotation.z = 0.10;
        this.clipboardMesh.rotation.z = -0.10;
      } else {
        this.leftArmGroup.rotation.z = -0.22;
        this.rightArmGroup.rotation.z = 0.04;
        this.clipboardMesh.rotation.z = -0.10;
      }
    }

    // Head 1-frame lag, hat 3-frame lag
    const tHead = Math.max(0, t - 1 / 30);
    this.headGroup.rotation.z = 0.03 * Math.sin(tHead * 2.5);

    const tHat = Math.max(0, t - 3 / 30);
    this.hatGroup.scale.x = opts.facing === "left34" ? -1 : 1;
    this.hatGroup.position.x = opts.facing === "right34" ? 0.03 : opts.facing === "left34" ? -0.03 : 0;
    this.hatGroup.position.y = 0.35 + 0.006 * Math.sin(tHat * 2.5);
    this.hatGroup.rotation.z = 0.02 * Math.cos(tHat * 2.5);

    if (opts.facing !== this.lastHeadFacing) {
      this.lastHeadFacing = opts.facing;
      const mat = this.headBaseMesh.material as THREE.MeshLambertMaterial;
      mat.map =
        opts.facing === "right34"
          ? this.headTexR34
          : opts.facing === "left34"
          ? this.headTexL34
          : this.headTexFront;
      mat.needsUpdate = true;
    }

    // 4-frame shaped blink (half / shut / shut / half) every 54 frames + on expression swap
    if (opts.expr !== this.lastExpr) {
      this.lastExpr = opts.expr;
      this.swapBlinkUntil = f + 3;
    }
    const periodicFrame = f % 54;
    let blinkState: 0 | 1 | 2 = 0;
    if (periodicFrame < 4) {
      blinkState = periodicFrame === 1 || periodicFrame === 2 ? 2 : 1;
    } else if (f <= this.swapBlinkUntil) {
      const sf = this.swapBlinkUntil - f;
      blinkState = sf === 1 || sf === 2 ? 2 : 1;
    }

    this.drawFace(opts.expr, blinkState, opts.facing);
  }
}
