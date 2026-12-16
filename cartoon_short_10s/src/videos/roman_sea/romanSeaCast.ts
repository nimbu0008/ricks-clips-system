// 2D plum-ink cartoon characters drawn per frame on a 360x640 canvas and shown as camera-facing
// cutout planes inside the 3D world (NOINK layer: they carry their own thick variable-width ink).
import * as THREE from "three";
import { NOINK } from "../demo10s/ink";

export type Facing = "right34" | "left34" | "front";
export type Expr = "neutral" | "talk" | "awe" | "smile";
export type Arm = "down" | "hold" | "point" | "raise" | "wide";
export type CharOpts = { facing: Facing; expr: Expr; arm: Arm; bob?: number; walk?: number };

const INK = "#241726";
const SKIN = "#f7e3cd";
const SKIN_SH = "#e6c5ab";

const CW = 360, CH = 640;

function supPath(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, n: number, rot = 0) {
  g.beginPath();
  const N = 72;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const x0 = Math.sign(ca) * Math.pow(Math.abs(ca), 2 / n) * rx;
    const y0 = Math.sign(sa) * Math.pow(Math.abs(sa), 2 / n) * ry;
    const x = cx + x0 * Math.cos(rot) - y0 * Math.sin(rot);
    const y = cy + x0 * Math.sin(rot) + y0 * Math.cos(rot);
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}
function limb(g: CanvasRenderingContext2D, pts: [number, number][], w: number, fill: string, outline = 10) {
  g.lineCap = "round"; g.lineJoin = "round";
  g.strokeStyle = INK; g.lineWidth = w + outline * 2;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  g.strokeStyle = fill; g.lineWidth = w;
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
}
function hand(g: CanvasRenderingContext2D, x: number, y: number, r = 17) {
  g.fillStyle = SKIN; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.stroke();
}

function armPts(pose: Arm, dir: number, side: "front" | "back", walking: boolean, t: number): [number, number][] {
  const s: [number, number] = [180 + dir * 74 * (side === "front" ? 1 : 0.85), 330];
  const sw = walking ? Math.sin(t * 2.2) * 14 : 0;
  if (side === "back") {
    if (pose === "raise") return [s, [s[0] - dir * 48, 262], [s[0] - dir * 64, 168]];
    if (pose === "wide") return [s, [s[0] - dir * 44, 390], [s[0] - dir * 74, 450]];
    return [s, [s[0] - dir * 22 + sw * 0.4, 410], [s[0] - dir * 26 + sw, 492]];
  }
  if (pose === "hold") return [s, [s[0] + dir * 34, 392], [s[0] + dir * 78, 372]];
  if (pose === "point") return [s, [s[0] + dir * 44, 362], [s[0] + dir * 96, 332]];
  if (pose === "raise") return [s, [s[0] + dir * 52, 256], [s[0] + dir * 70, 164]];
  if (pose === "wide") return [s, [s[0] + dir * 54, 380], [s[0] + dir * 88, 430]];
  return [s, [s[0] + dir * 24 + sw * 0.4, 408], [s[0] + dir * 30 + sw, 490]];
}

function drawFace(g: CanvasRenderingContext2D, cx: number, cy: number, dir: number, expr: Expr, isModern: boolean) {
  const fx = cx + dir * 20;
  const browY = expr === "awe" ? cy - 56 : expr === "talk" ? cy - 48 : cy - 42;
  g.strokeStyle = INK; g.lineCap = "round"; g.lineWidth = 13;
  const tilt = expr === "awe" ? -6 : expr === "smile" ? 6 : 2;
  g.beginPath(); g.moveTo(fx - 76, browY + tilt); g.quadraticCurveTo(fx - 52, browY - 12, fx - 26, browY + 2); g.stroke();
  g.beginPath(); g.moveTo(fx + 26, browY + 2 - (expr === "talk" ? 10 : 0)); g.quadraticCurveTo(fx + 52, browY - 12, fx + 76, browY + tilt); g.stroke();
  for (const sx of [-46, 46]) {
    const ex = fx + sx, ey = cy + 4;
    g.fillStyle = "#fffdf8"; g.strokeStyle = INK; g.lineWidth = 7;
    g.beginPath(); g.ellipse(ex, ey, 25, 22, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(ex + dir * 8, ey + 2, expr === "awe" ? 7 : 9, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(ex + dir * 8 - 3, ey - 3, 2.6, 0, 7); g.fill();
  }
  g.strokeStyle = INK; g.lineWidth = 8; g.lineCap = "round";
  g.beginPath(); g.moveTo(fx + dir * 58, cy + 10); g.quadraticCurveTo(fx + dir * 74, cy + 28, fx + dir * 58, cy + 38); g.stroke();
  const mx = fx + dir * 8, my = cy + 78;
  g.strokeStyle = INK; g.fillStyle = "#4a1d24"; g.lineWidth = 10;
  if (expr === "talk") {
    g.beginPath(); g.ellipse(mx, my, 24, 19, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "#fff8f0"; g.beginPath(); g.ellipse(mx, my - 9, 16, 5, 0, 0, 7); g.fill();
  } else if (expr === "awe") {
    g.beginPath(); g.ellipse(mx, my + 2, 17, 24, 0, 0, 7); g.fill(); g.stroke();
  } else if (expr === "smile") {
    g.beginPath(); g.moveTo(mx - 30, my - 6); g.quadraticCurveTo(mx, my + 26, mx + 30, my - 8); g.stroke();
  } else {
    g.beginPath(); g.moveTo(mx - 20, my + 2); g.quadraticCurveTo(mx, my + 12, mx + 20, my + 1); g.stroke();
  }
  void SKIN_SH;
}

function drawRoman(g: CanvasRenderingContext2D, o: CharOpts, t: number) {
  const dir = o.facing === "left34" ? -1 : 1;
  const bob = (o.bob ?? 0) + Math.sin(t * 2.4) * 2.5;
  const walk = o.walk ?? 0;
  const cy = 172 + bob;
  const back = armPts(o.arm, dir, "back", walk > 0, t * walk);
  limb(g, back, 26, SKIN, 11);
  hand(g, back[back.length - 1][0], back[back.length - 1][1]);
  const step = walk > 0 ? Math.sin(t * 2 * Math.PI * 1.0) * 20 : 0;
  limb(g, [[156, 520], [150 + step * 0.5, 588]], 24, SKIN, 11);
  limb(g, [[206, 520], [214 - step * 0.5, 588]], 24, SKIN, 11);
  g.fillStyle = "#6d4526"; g.strokeStyle = INK; g.lineWidth = 9;
  for (const [sx, s2] of [[150 + step * 0.5, 1], [214 - step * 0.5, 1]] as [number, number][]) {
    g.beginPath(); g.ellipse(sx + dir * 8, 604, 34, 15, 0, 0, 7); g.fill(); g.stroke();
  }
  g.strokeStyle = "#6d4526"; g.lineWidth = 7;
  for (const sx of [150 + step * 0.5, 214 - step * 0.5]) {
    g.beginPath(); g.moveTo(sx - 14, 566); g.lineTo(sx + 12, 588); g.moveTo(sx + 14, 566); g.lineTo(sx - 12, 588); g.stroke();
  }
  g.save(); g.translate(0, bob);
  g.fillStyle = "#2f5fa8"; g.strokeStyle = INK; g.lineWidth = 13; g.lineJoin = "round";
  g.beginPath();
  g.moveTo(110, 306); g.quadraticCurveTo(88, 420, 82, 512);
  g.quadraticCurveTo(180, 540, 278, 512);
  g.quadraticCurveTo(272, 420, 250, 306);
  g.quadraticCurveTo(180, 286, 110, 306); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "rgba(20,40,86,0.35)";
  g.beginPath(); g.moveTo(190, 312); g.quadraticCurveTo(236, 420, 236, 520); g.quadraticCurveTo(262, 516, 274, 510); g.quadraticCurveTo(268, 410, 248, 310); g.closePath(); g.fill();
  g.strokeStyle = "#d9b25e"; g.lineWidth = 10; g.beginPath(); g.moveTo(92, 492); g.quadraticCurveTo(180, 514, 268, 492); g.stroke();
  g.fillStyle = "#e2a23c"; g.strokeStyle = INK; g.lineWidth = 10;
  g.beginPath(); g.moveTo(96, 404); g.quadraticCurveTo(180, 424, 264, 404); g.lineTo(266, 436); g.quadraticCurveTo(180, 456, 94, 436); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.fillStyle = SKIN; g.strokeStyle = INK; g.lineWidth = 11;
  g.beginPath(); g.rect(160, 268 + bob, 44, 42); g.fill(); g.stroke();
  g.fillStyle = SKIN;
  supPath(g, 180 + dir * 8, cy + 6, 120, 110, 1.75);
  g.fill(); g.stroke();
  g.save();
  supPath(g, 180 + dir * 8, cy + 6, 120, 110, 1.75); g.clip();
  g.fillStyle = "#3b2a25";
  g.beginPath(); g.moveTo(40, cy - 110); g.lineTo(320, cy - 110); g.lineTo(320, cy - 36);
  g.quadraticCurveTo(272, cy - 58, 232, cy - 26); g.quadraticCurveTo(196, cy - 54, 152, cy - 24);
  g.quadraticCurveTo(110, cy - 52, 40, cy - 30); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
  g.strokeStyle = "#d6a640"; g.lineWidth = 11; g.lineCap = "round";
  g.beginPath(); g.moveTo(76, cy - 44); g.quadraticCurveTo(180, cy - 80, 290, cy - 44); g.stroke();
  for (let i = 0; i < 7; i++) {
    const lx = 92 + i * 29, ly = cy - 52 - Math.sin((i / 6) * Math.PI) * 14;
    g.fillStyle = "#8aa24a"; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.ellipse(lx, ly, 13, 6, -0.5 + i * 0.14, 0, 7); g.fill(); g.stroke();
  }
  g.restore();
  drawFace(g, 180 + dir * 8, cy + 6, dir, o.expr, false);
  const front = armPts(o.arm, dir, "front", walk > 0, t * walk);
  limb(g, front, 28, SKIN, 11);
  hand(g, front[front.length - 1][0], front[front.length - 1][1], 18);
  if (o.arm === "hold") {
    const hx = front[front.length - 1][0] + dir * 14, hy = front[front.length - 1][1] - 4;
    g.fillStyle = "#4d4641"; g.strokeStyle = INK; g.lineWidth = 9;
    g.beginPath(); g.moveTo(hx - 40, hy - 16); g.quadraticCurveTo(hx, hy - 44, hx + 40, hy - 16); g.quadraticCurveTo(hx + 30, hy + 18, hx, hy + 22); g.quadraticCurveTo(hx - 30, hy + 18, hx - 40, hy - 16); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#b56a3c"; g.beginPath(); g.moveTo(hx - 38, hy - 14); g.quadraticCurveTo(hx, hy - 30, hx + 38, hy - 14); g.quadraticCurveTo(hx, hy - 2, hx - 38, hy - 14); g.closePath(); g.fill();
    g.fillStyle = "#4d4641"; g.beginPath(); g.ellipse(hx, hy - 18, 26, 10, 0, 0, 7); g.fill(); g.stroke();
    g.fillStyle = "rgba(120,112,104,0.9)";
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(hx - 16 + i * 6, hy - 22 - ((i * 7) % 5), 1.8, 0, 7); g.fill(); }
  }
}

function drawModern(g: CanvasRenderingContext2D, o: CharOpts, t: number) {
  const dir = o.facing === "left34" ? -1 : 1;
  const bob = (o.bob ?? 0) + Math.sin(t * 2.2 + 1) * 2.2;
  const cy = 176 + bob;
  const back = armPts(o.arm === "point" ? "plain" as Arm : o.arm, dir, "back", false, t) as [number, number][];
  limb(g, back, 26, "#4b6f8f", 11);
  hand(g, back[back.length - 1][0], back[back.length - 1][1]);
  limb(g, [[156, 520], [150, 590]], 28, "#33415a", 11);
  limb(g, [[206, 520], [212, 590]], 28, "#33415a", 11);
  g.fillStyle = "#2a2522"; g.strokeStyle = INK; g.lineWidth = 9;
  for (const sx of [150, 212]) { g.beginPath(); g.ellipse(sx + dir * 8, 604, 32, 14, 0, 0, 7); g.fill(); g.stroke(); }
  g.save(); g.translate(0, bob);
  g.fillStyle = "#e8eef2"; g.strokeStyle = INK; g.lineWidth = 13; g.lineJoin = "round";
  g.beginPath();
  g.moveTo(112, 306); g.quadraticCurveTo(92, 420, 90, 512); g.quadraticCurveTo(180, 536, 270, 512);
  g.quadraticCurveTo(268, 420, 248, 306); g.quadraticCurveTo(180, 286, 112, 306); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f2b632";
  g.beginPath(); g.moveTo(118, 304); g.lineTo(180, 356); g.lineTo(242, 304); g.lineTo(250, 500); g.quadraticCurveTo(180, 520, 110, 500); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#f7f3e8"; g.lineWidth = 12;
  g.beginPath(); g.moveTo(124, 420); g.lineTo(236, 420); g.moveTo(120, 458); g.lineTo(240, 458); g.stroke();
  g.strokeStyle = "rgba(160,110,20,0.5)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(124, 420); g.lineTo(236, 420); g.moveTo(120, 458); g.lineTo(240, 458); g.stroke();
  g.restore();
  g.fillStyle = SKIN; g.strokeStyle = INK; g.lineWidth = 11;
  g.beginPath(); g.rect(160, 270 + bob, 44, 40); g.fill(); g.stroke();
  g.fillStyle = SKIN; supPath(g, 180 + dir * 8, cy + 6, 116, 106, 1.75); g.fill(); g.stroke();
  g.save(); supPath(g, 180 + dir * 8, cy + 6, 116, 106, 1.75); g.clip();
  g.fillStyle = "#4a3527"; g.fillRect(50, cy - 26, 260, 44);
  g.restore();
  drawFace(g, 180 + dir * 8, cy + 6, dir, o.expr, true);
  g.fillStyle = "#f4c53a"; g.strokeStyle = INK; g.lineWidth = 11; g.lineJoin = "round";
  g.beginPath(); g.moveTo(78 + dir * 8, cy - 54);
  g.quadraticCurveTo(84 + dir * 8, cy - 140, 180 + dir * 8, cy - 142);
  g.quadraticCurveTo(280 + dir * 8, cy - 140, 286 + dir * 8, cy - 54); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(184 + dir * 18, cy - 56, 132, 20, 0, 0, 7); g.fill(); g.stroke();
  g.strokeStyle = "#c9962a"; g.lineWidth = 7; g.beginPath(); g.moveTo(180 + dir * 8, cy - 140); g.lineTo(180 + dir * 8, cy - 66); g.stroke();
  const front: [number, number][] = o.arm === "point"
    ? [[180 + dir * 72, 330], [180 + dir * 110, 380], [180 + dir * 128, 352]]
    : [[180 + dir * 72, 330], [180 + dir * 96, 408], [180 + dir * 118, 396]];
  limb(g, front, 28, "#e8eef2", 11);
  const hx = front[front.length - 1][0], hy = front[front.length - 1][1];
  hand(g, hx, hy, 18);
  g.save(); g.translate(hx + dir * 14, hy + 6); g.rotate(-0.18 * dir);
  g.fillStyle = "#8a5a34"; g.strokeStyle = INK; g.lineWidth = 9;
  g.beginPath(); g.roundRect(-30, -44, 60, 82, 6); g.fill(); g.stroke();
  g.fillStyle = "#f6f1e4"; g.beginPath(); g.roundRect(-22, -34, 44, 62, 3); g.fill();
  g.strokeStyle = "#3c6ea8"; g.lineWidth = 5;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-14, -22 + i * 12); g.lineTo(14 - (i % 2) * 8, -22 + i * 12); g.stroke(); }
  g.fillStyle = "#9aa0a8"; g.beginPath(); g.roundRect(-10, -50, 20, 12, 3); g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke();
  g.restore();
}

export class ToonChar {
  mesh: THREE.Mesh;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tex: THREE.CanvasTexture;
  private kind: "roman" | "modern";
  private heightM: number;

  constructor(root: THREE.Object3D, kind: "roman" | "modern", heightM: number) {
    this.kind = kind; this.heightM = heightM;
    const c = document.createElement("canvas"); c.width = CW; c.height = CH;
    this.canvas = c; this.ctx = c.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(c);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({ map: this.tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.88, metalness: 0.0 });
    const wM = heightM * (CW / CH);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, heightM), mat);
    this.mesh.layers.set(NOINK);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.35 });
    this.mesh.renderOrder = 5;
    root.add(this.mesh);
  }

  update(o: CharOpts & { x: number; y: number; z: number; visible: boolean }, cam: THREE.PerspectiveCamera, t: number) {
    this.mesh.visible = o.visible;
    if (!o.visible) return;
    const g = this.ctx;
    g.clearRect(0, 0, CW, CH);
    g.lineJoin = "round"; g.lineCap = "round";
    if (this.kind === "roman") drawRoman(g, o, t); else drawModern(g, o, t);
    g.globalCompositeOperation = "source-atop";
    const dir = o.facing === "left34" ? -1 : 1;
    const wg = g.createLinearGradient(dir > 0 ? 40 : 320, 60, dir > 0 ? 320 : 40, 560);
    wg.addColorStop(0, "rgba(255,196,120,0.30)"); wg.addColorStop(0.45, "rgba(255,180,110,0.04)"); wg.addColorStop(1, "rgba(64,54,120,0.20)");
    g.fillStyle = wg; g.fillRect(0, 0, CW, CH);
    g.globalCompositeOperation = "source-over";
    this.tex.needsUpdate = true;

    this.mesh.position.set(o.x, o.y + this.heightM / 2, o.z);
    this.mesh.rotation.y = Math.atan2(cam.position.x - o.x, cam.position.z - o.z);
  }
}
