export const FPS = 30;
export const TOTAL = 300;
export type V3 = [number, number, number];

// "crushed" in words_drum.json is at 7.366 s (f = 221).
// Rule: impact lands 0-3 frames BEFORE its trigger word -> CRUSH_F = 219 (7.30 s).
export const CRUSH_F = 219;
export const WALK_F = 50;

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

/** Vacuum crush progression: subtle inward quiver 195..218, violent implosion 219..226 */
export const crushAt = (f: number): number => {
  if (f < 195) return 0;
  if (f < CRUSH_F) return 0.03 * ((f - 195) / (CRUSH_F - 195));
  if (f >= CRUSH_F + 7) return 1.0;
  const u = (f - CRUSH_F) / 7;
  return 0.03 + 0.97 * (1 - (1 - u) ** 3);
};

export type Facing = "right34" | "left34" | "front";

export const mechanicPos = (f: number): { x: number; z: number; walking: boolean; sealing: boolean; shocked: boolean; facing: Facing } => {
  if (f < WALK_F) {
    return { x: -0.95, z: 0.15, walking: false, sealing: true, shocked: false, facing: "right34" };
  }
  if (f < 105) {
    const u = (f - WALK_F) / 55;
    return { x: -0.95 - u * 1.85, z: 0.15 + u * 0.65, walking: true, sealing: false, shocked: false, facing: "left34" };
  }
  const shocked = f >= CRUSH_F + 2;
  return { x: -1.35, z: 0.45, walking: false, sealing: false, shocked, facing: shocked ? "front" : "right34" };
};

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 105, light: "day" },
  { id: 2, a: 105, b: 205, light: "golden" },
  { id: 3, a: 205, b: TOTAL, light: "golden" },
];
export const XFADE: Record<number, number> = { 2: 8 };
export const FLASH_AT = -10; // no flash, clean golden crossfade at f=105

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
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
// Continuous creeping push-in 0.25%/f (zero static holds!)
const pushK = (f: number, f0: number, rate = 0.0025) => rate * Math.max(0, f - f0);

// Shot 1 (0..105, Daylight): Workshop yard MS, 24f smootherstep glide at f=45 as mechanic walks away
const S1a = (f: number) => dolly([-0.3, 1.45, 7.0], [-0.45, 1.05, 0], pushK(f, 0, 0.0025), { fov: 42 });
const S1b = (f: number) => dolly([-1.1, 1.55, 6.2], [-0.9, 1.1, 0.2], pushK(f, 45, 0.0025), { fov: 40, roll: -0.02 });

// Shot 2 (105..205, Golden Hour): 24f smootherstep glide + 4 deg roll (0.07 rad) onto cooling drum
const S2a = (f: number) => dolly([1.8, 1.4, 5.2], [0.0, 0.72, 0], pushK(f, 101, 0.0025), { fov: 40, roll: 0.0 });
const S2b = (f: number) => dolly([0.85, 1.18, 3.8], [0.0, 0.68, 0], pushK(f, 130, 0.0028), { fov: 38, roll: 0.07 });

// Shot 3 (205..300, Golden Hour CU cInf 14px): Drum implodes at f=219 (+ 7f kick), then 24f glide to reveal shocked mechanic
const S3a = (f: number) => dolly([0.45, 0.95, 2.7], [0.0, 0.65, 0], pushK(f, 205, 0.0028), { fov: 36, roll: 0.04 });
const S3b = (f: number) => dolly([-0.65, 1.38, 6.0], [-0.65, 0.95, 0.2], pushK(f, 236, 0.0025), { fov: 45, roll: 0.0 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 45, dur: 24, s: S1b }],
  2: [{ f: 101, s: S2a }, { f: 130, dur: 24, s: S2b }],
  3: [{ f: 205, s: S3a }, { f: 236, dur: 24, s: S3b }],
};

const KICKS: [number, number][] = [[CRUSH_F / FPS, 1.6]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id] ?? CAMS[1], f);
  const a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

export type Dof = { f: number; dur?: number; cInf: number };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 45, dur: 24, cInf: 8 },
  { f: 105, cInf: 10 },
  { f: 205, cInf: 14 },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k };
};
