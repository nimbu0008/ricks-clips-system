import * as THREE from "three";
import { NOINK } from "../demo10s/ink";
import { cardShade, blobMaterial } from "../demo10s/cardshade";
import { Pen, INK, fxPuff, fxCreak, Expr } from "../demo10s/toon";

export type Facing = "right34" | "left34" | "front";

export type HeroStyle = {
  coatLit: string;
  coatShade: string;
  hatCol: string;
  hatBrim: string;
  beard?: boolean;
};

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

const superellipsePts = (
  cx: number, cy: number, rx: number, ry: number,
  nTop: number, nBot: number, egg: number, asym: number, wobbleAmp: number, n = 84
): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const ct = Math.cos(t), st = Math.sin(t);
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

const taperedStroke = (ctx: CanvasRenderingContext2D, pts: P2[], baseW: number, lightAng = -2.2) => {
  const n = pts.length;
  const cx = (pts[Math.floor(n / 4)][0] + pts[Math.floor((3 * n) / 4)][0]) * 0.5;
  const cy = (pts[0][1] + pts[Math.floor(n / 2)][1]) * 0.5;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const ang = Math.atan2(a[1] - cy, a[0] - cx);
    const shadow = 0.5 - 0.5 * Math.cos(ang - lightAng);
    const w = baseW * (0.65 + 1.35 * Math.pow(shadow, 1.35)); // 3.1x taper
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
 * Agents 02, 09 & 10 compliant jointed CharacterRoot:
 * - x=+-0.062, y=0.82 legs tucked 10 cm inside torso
 * - superellipsePts(), 3.1x tapered plum ink, lavender shadow crescent
 * - facing: "right34" | "left34" | "front" (zero crab-walking)
 */
export class HeroRig {
  root = new THREE.Group();
  contactShadowMesh: THREE.Mesh;
  legsGroup = new THREE.Group();
  leftLegPivot = new THREE.Group();
  rightLegPivot = new THREE.Group();
  torsoGroup = new THREE.Group();
  leftArmGroup = new THREE.Group();
  rightArmGroup = new THREE.Group();
  headGroup = new THREE.Group();
  headBaseMesh: THREE.Mesh;
  headTexR34: THREE.CanvasTexture;
  headTexL34: THREE.CanvasTexture;
  headTexFront: THREE.CanvasTexture;
  faceMesh: THREE.Mesh;
  faceTex: THREE.CanvasTexture;
  faceCtx: CanvasRenderingContext2D;
  hatGroup = new THREE.Group();
  sweatMesh: THREE.Mesh;

  private lastFaceKey = "";
  private lastHeadFacing: Facing = "right34";
  private hasBeard: boolean;

  constructor(style: HeroStyle, showShadow = true) {
    this.hasBeard = !!style.beard;

    this.contactShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), blobMaterial(makeBlobTex()));
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.02;
    this.contactShadowMesh.layers.set(NOINK);
    this.contactShadowMesh.visible = showShadow;
    this.root.add(this.contactShadowMesh);

    // Legs tucked deep inside torso (x=+-0.062, y=0.82, z=-0.002)
    const legDraw = (flip: number) =>
      makeTex(120, 350, (ctx) => {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(60, 14);
        ctx.quadraticCurveTo(60 + flip * 10, 170, 60, 322);
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.roundRect(44 + flip * 6, 316, 36, 18, 9);
        ctx.fill();
      }).t;
    this.leftLegPivot.position.set(-0.062, 0.82, -0.002);
    this.rightLegPivot.position.set(0.062, 0.82, -0.002);
    this.leftLegPivot.add(makeLayerPlane(0.24, 0.86, legDraw(-1), -0.002, 0.4, -0.41));
    this.rightLegPivot.add(makeLayerPlane(0.24, 0.86, legDraw(1), -0.001, 0.4, -0.41));
    this.legsGroup.add(this.leftLegPivot, this.rightLegPivot);
    this.root.add(this.legsGroup);

    // Tapered bean torso (clean 2-tone cel shading)
    this.torsoGroup.position.set(0, 0.68, 0.002);
    const torsoTex = makeTex(280, 360, (ctx) => {
      const tPts = superellipsePts(140, 184, 84, 134, 2.05, 2.65, 0.08, 0.0, 0.008);
      tracePoly(ctx, tPts);
      ctx.fillStyle = style.coatLit;
      ctx.fill();
      ctx.save();
      tracePoly(ctx, tPts);
      ctx.clip();
      ctx.fillStyle = style.coatShade;
      ctx.fillRect(40, 40, 66, 290);
      ctx.restore();
      // Collar + buttons
      ctx.fillStyle = "#e8e2d6";
      ctx.beginPath();
      ctx.moveTo(108, 56); ctx.lineTo(140, 92); ctx.lineTo(172, 56); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8c45a";
      for (const by of [125, 165, 205]) {
        ctx.beginPath(); ctx.arc(140, by, 5, 0, Math.PI * 2); ctx.fill();
      }
      taperedStroke(ctx, tPts, 10);
    }).t;
    this.torsoGroup.add(makeLayerPlane(0.56, 0.72, torsoTex, 0, 0.4, 0.34));
    this.root.add(this.torsoGroup);

    // Curved arms tucked behind torso shoulder edge (x=+-0.11, z=-0.004)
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
    this.torsoGroup.add(this.leftArmGroup, this.rightArmGroup);

    // HeadGroup (y = 0.54, superellipse bean head + lavender crescent + 3.1x tapered ink)
    this.headGroup.position.set(0, 0.54, 0.008);
    const makeHeadTex = (asym: number) =>
      makeTex(340, 320, (ctx) => {
        const hPts = superellipsePts(170, 165, 130, 121, 1.70, 2.26, -0.125, asym, 0.01);
        tracePoly(ctx, hPts);
        ctx.fillStyle = "#fef9f6";
        ctx.fill();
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

    const ftex = makeTex(300, 260, () => {});
    this.faceTex = ftex.t;
    this.faceCtx = ftex.ctx;
    this.faceMesh = makeLayerPlane(0.50, 0.44, this.faceTex, 0.003, 0.1, 0.23);
    this.headGroup.add(this.faceMesh);

    // Hat/Cap strictly above eyebrows (y = 0.33)
    this.hatGroup.position.set(0, 0.33, 0.006);
    const hatTex = makeTex(340, 200, (ctx) => {
      ctx.fillStyle = style.hatCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(160, 122, 115, 62, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = style.hatBrim;
      ctx.beginPath();
      ctx.ellipse(230, 128, 68, 16, 0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }).t;
    this.hatGroup.add(makeLayerPlane(0.60, 0.35, hatTex, 0, 0.4, 0.04));
    this.headGroup.add(this.hatGroup);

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

    const faceOffsetX = facing === "right34" ? 26 : facing === "left34" ? -26 : 0;
    const cx = 150 + faceOffsetX;
    const lx = cx - 38, rx = cx + 38, ey = 122;
    const lScale = facing === "left34" ? 0.84 : 1;
    const rScale = facing === "right34" ? 0.84 : 1;

    if (blink) {
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(lx - 14 * lScale, ey); ctx.lineTo(lx + 14 * lScale, ey);
      ctx.moveTo(rx - 14 * rScale, ey); ctx.lineTo(rx + 14 * rScale, ey);
      ctx.stroke();
    } else if (expr === "shock") {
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
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(lx, ey + 2, 10 * lScale, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(rx, ey + 2, 10 * rScale, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 8;
      if (expr === "stern") {
        ctx.beginPath(); ctx.moveTo(lx - 14, ey - 18); ctx.lineTo(lx + 14, ey - 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx - 14, ey - 10); ctx.lineTo(rx + 14, ey - 18); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.moveTo(lx - 15, ey - 16); ctx.lineTo(lx + 14, ey - 14); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(rx - 14, ey - 14); ctx.lineTo(rx + 15, ey - 16); ctx.stroke();
      }
    }

    if (facing !== "front") {
      const nx = cx + (facing === "right34" ? 10 : -10);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(nx, ey + 14);
      ctx.lineTo(nx + (facing === "right34" ? 10 : -10), ey + 24);
      ctx.lineTo(nx, ey + 30);
      ctx.stroke();
    }

    if (this.hasBeard) {
      ctx.fillStyle = "#b8b4b0";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(cx, 206, 44, 24, 0, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const my = 182;
    if (expr === "shock") {
      ctx.fillStyle = "#5a1e28";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(cx, my + 4, 18, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === "laugh" || expr === "grin") {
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
    opts: { x: number; y?: number; z: number; walking: boolean; expr: Expr; facing: Facing; armsOut?: boolean; lean?: number; seed?: number }
  ) {
    const t = f / 30;
    this.root.position.set(opts.x, opts.y ?? 0, opts.z);
    this.root.lookAt(cam.position.x, opts.y ?? 0, cam.position.z);
    if (opts.facing === "right34") this.root.rotation.y += 0.34;
    else if (opts.facing === "left34") this.root.rotation.y -= 0.34;

    const breathe = 1 + 0.016 * Math.sin(t * 2.4 + (opts.seed ?? 0));
    this.torsoGroup.scale.set(1 / breathe, breathe, 1);

    if (opts.walking) {
      const ph = t * 2 * Math.PI * 1.4;
      this.leftLegPivot.rotation.z = Math.sin(ph) * 0.32;
      this.rightLegPivot.rotation.z = -Math.sin(ph) * 0.32;
      this.torsoGroup.position.y = 0.68 + Math.abs(Math.sin(ph)) * 0.04;
      this.torsoGroup.rotation.z = opts.facing === "left34" ? 0.07 : -0.07;
      this.leftArmGroup.rotation.z = -Math.sin(ph) * 0.28;
      this.rightArmGroup.rotation.z = Math.sin(ph) * 0.28;
    } else {
      this.leftLegPivot.rotation.z = 0;
      this.rightLegPivot.rotation.z = 0;
      this.torsoGroup.position.y = 0.68;
      this.torsoGroup.rotation.z = opts.lean ?? (opts.expr === "shock" ? 0.04 : 0);
      if (opts.armsOut) {
        this.leftArmGroup.rotation.z = -0.9;
        this.rightArmGroup.rotation.z = 0.9;
      } else if (opts.expr === "shock") {
        this.leftArmGroup.rotation.z = -1.85;
        this.rightArmGroup.rotation.z = 1.85;
      } else {
        this.leftArmGroup.rotation.z = -0.18 - 0.12 * Math.sin(t * 3 + (opts.seed ?? 0));
        this.rightArmGroup.rotation.z = 0.18 + 0.12 * Math.sin(t * 3 + (opts.seed ?? 0));
      }
    }

    const tHead = Math.max(0, t - 1 / 30);
    this.headGroup.rotation.z = opts.expr === "shock" ? -0.06 : 0.03 * Math.sin(tHead * 2.4);

    const tHat = Math.max(0, t - 3 / 30);
    this.hatGroup.scale.x = opts.facing === "left34" ? -1 : 1;
    this.hatGroup.position.x = opts.facing === "right34" ? 0.03 : opts.facing === "left34" ? -0.03 : 0;
    this.hatGroup.position.y = 0.33 + (opts.expr === "shock" ? 0.025 : 0.006 * Math.sin(tHat * 2.4));
    this.hatGroup.rotation.z = opts.expr === "shock" ? -0.10 : 0.02 * Math.cos(tHat * 2.4);

    if (opts.facing !== this.lastHeadFacing) {
      this.lastHeadFacing = opts.facing;
      const mat = this.headBaseMesh.material as THREE.MeshLambertMaterial;
      mat.map = opts.facing === "right34" ? this.headTexR34 : opts.facing === "left34" ? this.headTexL34 : this.headTexFront;
      mat.needsUpdate = true;
    }

    const blink = ((f + (opts.seed ?? 0) * 11) % 54) < 4;
    this.drawFace(opts.expr, blink, opts.facing);
    this.sweatMesh.visible = opts.expr === "shock" && (f % 16 < 12);
  }
}

export class DustFx {
  mesh: THREE.Mesh;
  tex: THREE.CanvasTexture;
  ctx: CanvasRenderingContext2D;

  constructor(root: THREE.Group) {
    const c = document.createElement("canvas");
    c.width = 600; c.height = 600;
    this.ctx = c.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false }));
    this.mesh.layers.set(NOINK);
    this.mesh.visible = false;
    root.add(this.mesh);
  }

  update(f: number, cam: THREE.Camera, pos: [number, number, number], hitF: number) {
    const dt = f - hitF;
    this.mesh.visible = dt >= 0 && dt < 22;
    if (!this.mesh.visible) return;
    const u = Math.min(1, dt / 20);
    this.mesh.position.set(pos[0], pos[1] + 0.65, pos[2] + 0.25);
    this.mesh.quaternion.copy(cam.quaternion);
    this.ctx.clearRect(0, 0, 600, 600);
    const p = new Pen(this.ctx);
    fxPuff(p, u);
    fxCreak(p, u);
    this.tex.needsUpdate = true;
  }
}
