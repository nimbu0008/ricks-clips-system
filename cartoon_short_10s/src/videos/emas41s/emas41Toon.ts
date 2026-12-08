import * as THREE from "three";
import { INK } from "../demo10s/toon";

export { INK };
export type P2 = [number, number];
export type HandPose = "open" | "point" | "fist" | "grip" | "palmUp" | "wave";
export type MouthShape = "closed" | "smallO" | "wideA" | "teethGrin" | "frown";
export type WordSpan = { word: string; start: number; end: number };

export const makeTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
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

/**
 * Measured reference superellipse (REF_MICRO_DATASET/04_characters_ink):
 * h/w ~ 0.93, n_top = 1.70, n_bot = 2.26, egg = -0.125, asym = +-0.10, 1% wobble.
 */
export const superellipsePts = (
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

export const tracePoly = (ctx: CanvasRenderingContext2D, pts: P2[], close = true) => {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (close) ctx.closePath();
};

/**
 * Variable-width plum ink (#241726) with ~3.1x thick/thin taper:
 * thin 0.65x on top/lit side, thick 2.00x on bottom/shadow side (50-90 deg).
 */
export const taperedStroke = (
  ctx: CanvasRenderingContext2D,
  pts: P2[],
  baseW: number,
  lightAng = -2.2,
  closed = true
) => {
  const n = pts.length;
  const cx = (pts[Math.floor(n / 4)][0] + pts[Math.floor((3 * n) / 4)][0]) * 0.5;
  const cy = (pts[0][1] + pts[Math.floor(n / 2)][1]) * 0.5;
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  const limit = closed ? n : n - 1;
  for (let i = 0; i < limit; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const ang = Math.atan2(a[1] - cy, a[0] - cx);
    const shadow = 0.5 - 0.5 * Math.cos(ang - lightAng);
    const w = baseW * (0.65 + 1.35 * Math.pow(shadow, 1.35));
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
};

/** Tapered plum ink open stroke along a quadratic Bezier curve (0.055 W stick limbs). */
export const taperedCurveLimb = (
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
    const w = baseW * (1.08 - 0.16 * Math.sin(t * Math.PI));
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(prev[0], prev[1]);
    ctx.lineTo(cur[0], cur[1]);
    ctx.stroke();
    prev = cur;
  }
};

export const makeBlobTex = () => {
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

export const makeHeadTex = (asym: number) =>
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

/** 6-pose hand sprite bank ("open" | "point" | "fist" | "grip" | "palmUp" | "wave") */
export const createHandSpriteBank = (mirrorX = false): Record<HandPose, THREE.CanvasTexture> => {
  const poses: HandPose[] = ["open", "point", "fist", "grip", "palmUp", "wave"];
  const bank = {} as Record<HandPose, THREE.CanvasTexture>;

  for (const pose of poses) {
    bank[pose] = makeTex(96, 96, (ctx) => {
      ctx.save();
      if (mirrorX) {
        ctx.translate(96, 0);
        ctx.scale(-1, 1);
      }
      ctx.strokeStyle = INK;
      ctx.fillStyle = INK;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Base ink-dot palm/wrist centered strictly at (48, 48) so hand never detaches from wrist joint
      if (pose === "fist") {
        ctx.beginPath();
        ctx.arc(48, 48, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef9f6";
        ctx.beginPath();
        ctx.arc(46, 44, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (pose === "grip") {
        ctx.beginPath();
        ctx.arc(48, 48, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef9f6";
        ctx.beginPath();
        ctx.arc(46, 48, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(40, 34);
        ctx.quadraticCurveTo(56, 30, 58, 44);
        ctx.stroke();
      } else if (pose === "point") {
        ctx.beginPath();
        ctx.arc(48, 48, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(48, 44);
        ctx.lineTo(84, 34);
        ctx.stroke();
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(46, 42);
        ctx.lineTo(58, 28);
        ctx.stroke();
      } else if (pose === "palmUp") {
        ctx.beginPath();
        ctx.ellipse(48, 48, 16, 11, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 7;
        for (const [fx, fy] of [
          [70, 42],
          [68, 32],
          [58, 26],
        ] as P2[]) {
          ctx.beginPath();
          ctx.moveTo(52, 44);
          ctx.lineTo(fx, fy);
          ctx.stroke();
        }
      } else if (pose === "wave") {
        ctx.beginPath();
        ctx.arc(48, 48, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 7;
        for (const [fx, fy] of [
          [28, 24],
          [40, 16],
          [54, 16],
          [66, 24],
        ] as P2[]) {
          ctx.beginPath();
          ctx.moveTo(48, 46);
          ctx.lineTo(fx, fy);
          ctx.stroke();
        }
      } else {
        // "open"
        ctx.beginPath();
        ctx.arc(48, 48, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 6.5;
        for (const [fx, fy] of [
          [68, 34],
          [72, 48],
          [66, 62],
          [44, 30],
        ] as P2[]) {
          ctx.beginPath();
          ctx.moveTo(48, 48);
          ctx.lineTo(fx, fy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }).t;
  }
  return bank;
};

/** 5 viseme mouth shapes: closed | smallO | wideA | teethGrin | frown */
export const drawMouthShape = (ctx: CanvasRenderingContext2D, shape: MouthShape, cx: number, my: number) => {
  ctx.strokeStyle = INK;
  ctx.lineCap = "round";
  if (shape === "teethGrin") {
    ctx.fillStyle = "#ffffff";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, my - 4, 20, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (shape === "wideA") {
    ctx.fillStyle = "#5a1e28";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, my - 4, 22, 0.08, Math.PI - 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e86e78";
    ctx.beginPath();
    ctx.arc(cx, my + 11, 9.5, Math.PI, Math.PI * 2);
    ctx.fill();
  } else if (shape === "smallO") {
    ctx.fillStyle = "#5a1e28";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx, my + 2, 10.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (shape === "frown") {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 15, my + 5);
    ctx.quadraticCurveTo(cx, my - 5, cx + 15, my + 4);
    ctx.stroke();
  } else {
    // "closed"
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(cx - 16, my);
    ctx.quadraticCurveTo(cx, my + 9, cx + 16, my - 2);
    ctx.stroke();
  }
};

/**
 * 10-12 Hz mouth viseme selector driven by words_emas41s.json timing spans.
 */
export const visemeAtFrame = (
  f: number,
  expr: "neutral" | "grin" | "laugh" | "smug" | "shock",
  words: WordSpan[],
  frameOffset = 0
): MouthShape => {
  const t = (f + frameOffset * 0.4) / 30;
  const activeWord = words.find((w) => t >= w.start - 0.03 && t <= w.end + 0.02);
  // 11 Hz viseme tick (every ~2.7 frames at 30fps)
  const tick = Math.floor(((f + frameOffset) * 11) / 30);

  if (activeWord) {
    const ch = activeWord.word.toLowerCase();
    if (expr === "laugh") {
      const seq: MouthShape[] = ["wideA", "teethGrin", "smallO", "wideA"];
      return seq[tick % seq.length];
    }
    if (/[ou]/.test(ch)) {
      const seq: MouthShape[] = ["smallO", "wideA", "closed", "smallO"];
      return seq[tick % seq.length];
    }
    if (/[ei]/.test(ch)) {
      const seq: MouthShape[] = ["teethGrin", "wideA", "closed", "teethGrin"];
      return seq[tick % seq.length];
    }
    const seq: MouthShape[] = ["wideA", "closed", "smallO", "teethGrin"];
    return seq[tick % seq.length];
  }

  if (expr === "laugh") {
    const seq: MouthShape[] = ["wideA", "teethGrin", "smallO", "teethGrin"];
    return seq[Math.floor((f + frameOffset) / 4) % seq.length];
  }
  if (expr === "grin") return "teethGrin";
  if (expr === "shock") return "smallO";
  if (expr === "smug") return "frown";
  return "closed";
};
