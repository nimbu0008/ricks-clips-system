export const FPS = 30;
export const TOTAL = 300;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

// Distinct engineer positions & facing per shot (4 completely different scenes/angles!)
export const engineerPos = (f: number) => {
  if (f < 65) {
    // Shot 1 (f=25): Standing near EMAS bed looking 3/4 right toward jet
    return { x: -3.2, z: -10.5, walking: false, pointing: true, expr: "neutral" as const, facing: "right34" as const };
  }
  if (f < 135) {
    // Shot 2 (f=90): At the Hangar Apron beside the machinery cart & torn concrete rubble, facing 3/4 right
    return { x: -4.6, z: -4.8, walking: false, pointing: true, expr: "neutral" as const, facing: "right34" as const };
  }
  if (f < 205) {
    // Shot 3 (f=165): Walking 3/4 left along the crushed EMAS blocks
    const u = (f - 135) / 70;
    return { x: 1.5 - u * 2.2, z: -11.4, walking: true, pointing: false, expr: "neutral" as const, facing: "left34" as const };
  }
  // Shot 4 (f=240): Foreground-left on runway edge looking 3/4 right toward approaching $300M jet
  return { x: -2.2, z: -3.5, walking: false, pointing: true, expr: "grin" as const, facing: "right34" as const };
};

export type LightMode = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: LightMode };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 65, light: "day" },
  { id: 2, a: 65, b: 135, light: "golden" },
  { id: 3, a: 135, b: 205, light: "golden" },
  { id: 4, a: 205, b: TOTAL, light: "golden" },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - a.look[i]) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number): Cam => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const dolly = (pos: V3, look: V3, k: number, extra: Partial<Cam> = {}): Shot => ({
  pos: [pos[0] + (look[0] - pos[0]) * k, pos[1] + (look[1] - pos[1]) * k, pos[2] + (look[2] - pos[2]) * k],
  look,
  ...extra,
});
const pushK = (f: number, f0: number, rate = 0.0025) => rate * Math.max(0, f - f0);

// 4 COMPLETELY DIFFERENT LOCATIONS, SITUATIONS & CAMERA ANGLES:
// Frame 1 (f=25): High wide airport establishing shot — Jet, Hangar, Control Tower, EMAS bed & FOREGROUND barrier all visible!
const S1a = (f: number) => dolly([-4.5, 6.5, 19.5], [0.5, 2.8, -10.0], pushK(f, 0, 0.0025), { fov: 50, roll: -0.02 });

// Frame 2 (f=90): Hangar Apron Machinery Interaction — side/3-4 angle showing engineer beside compressor cart, rubble & glowing hangar door!
const S2a = (f: number) => dolly([0.8, 1.55, -0.8], [-5.2, 1.25, -5.5], pushK(f, 65, 0.0028), { fov: 42, roll: 0.03 });

// Frame 3 (f=165): Low-angle Close-Up on Crushed EMAS Foam Blocks + walking engineer (cInf 12px)!
const S3a = (f: number) => dolly([4.4, 0.95, -8.2], [-1.0, 0.85, -12.4], pushK(f, 135, 0.0025), { fov: 42, roll: -0.035 });

// Frame 4 (f=240): Dramatic Reverse/3-4 Angle looking past Engineer (full body + both arms + clipboard + both legs inside 9:16) toward the $300M Jet (cInf 8px)!
const S4a = (f: number) => dolly([-3.9, 1.25, -9.8], [-0.7, 1.15, 4.5], pushK(f, 205, 0.0022), { fov: 48, roll: 0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }],
  2: [{ f: 65, s: S2a }],
  3: [{ f: 135, s: S3a }],
  4: [{ f: 205, s: S4a }],
};

export const camAt = (id: number, f: number): Cam => run(CAMS[id] ?? CAMS[1], f);

export type Dof = { f: number; dur?: number; cInf: number; focus?: V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 65, dur: 18, cInf: 9, focus: [-4.6, 1.45, -4.8] },
  { f: 135, dur: 18, cInf: 12, focus: [0.56, 1.45, -11.4] },
  { f: 205, dur: 18, cInf: 8, focus: [-2.2, 1.45, -3.5] },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
