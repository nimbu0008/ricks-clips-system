export const FPS = 30;
export const TOTAL = 600;
export type V3 = [number, number, number];

export const TOWER_TILT = -0.075;
export const DROP_X = 3.8;
export const DROP_Z = 1.6;
export const BALCONY_Y = 17.1; // 6th tier balcony top
export const DROP_F = 315;     // 10.50s: opens both hands
export const HIT_F = 421;      // 14.03s: 2f BEFORE "same" (14.109s / f=423)

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

export const ballY = (f: number, radius: number): number => {
  const y0 = BALCONY_Y + 1.1;
  if (f < DROP_F) return y0;
  if (f >= HIT_F) return radius;
  const u = (f - DROP_F) / (HIT_F - DROP_F);
  return y0 - (y0 - radius) * (u * u);
};

export type LightMode = "day" | "golden" | "night";
export type ShotDef = { id: number; a: number; b: number; light: LightMode };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 120, light: "day" },
  { id: 2, a: 120, b: 270, light: "day" },
  { id: 3, a: 270, b: 421, light: "golden" },
  { id: 4, a: 421, b: 525, light: "golden" },
  { id: 5, a: 525, b: TOTAL, light: "night" },
];
export const XFADE: Record<number, number> = { 3: 8, 5: 8 };
export const FLASH_AT = 120;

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
const pushK = (f: number, f0: number, rate = 0.0025, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate);
  return s;
};

// Shot 1 (0..120, Daylight): smootherstep push-in gliding past FOREGROUND cart (>= 2.4m) toward arguing scholars
const S1a = (f: number) => dolly([-1.4, 1.45, 11.8], [0.0, 1.25, 3.8], pushK(f, 0, 0.0025), { fov: 44 });
const S1b = (f: number) => dolly([-0.3, 1.40, 8.2], [0.0, 1.20, 4.2], pushK(f, 36, 0.0028), { fov: 40 });

// Shot 2 (120..270, Daylight): Sweeping aerial crane/orbit climb up Leaning Tower (~2.5 m above balcony so rail crosses legs)
const S2a = (f: number) => {
  const u = glide((f - 120) / 145);
  const ang = -0.35 + u * 0.90;
  const r = 16.5 - u * 5.0;
  const y = 5.5 + u * 14.5; // climbs cleanly up to 20.0 m (~2.9 m above BALCONY_Y)
  return { pos: [Math.sin(ang) * r, y, Math.cos(ang) * r] as V3, look: [2.6 * u, 9.5 + u * 8.6, 0.8 * u] as V3, fov: 46 - u * 4, roll: 0.02 * Math.sin(u * Math.PI) };
};

// Shot 3 (270..421, Golden Hour): Lean over rail -> object-follow vertical tracking with 4.5 deg (0.0785 rad) Dutch roll
const S3a = (f: number) => dolly([DROP_X + 1.4, BALCONY_Y + 2.4, DROP_Z + 5.2], [DROP_X - 0.3, BALCONY_Y + 1.2, DROP_Z], pushK(f, 266, 0.0025), { fov: 38 });
const S3b = (f: number) => {
  const y = ballY(f, 0.28);
  return { pos: [DROP_X + 2.4, Math.max(2.2, y + 0.6), DROP_Z + 6.4] as V3, look: [DROP_X, Math.max(0.8, y), DROP_Z] as V3, fov: 40, roll: 0.0785 };
};

// Shot 4 (421..525, Golden Hour): Ground impact + 20f whip-pan glide into cInf 15px CU on shocked scholars
const S4a = (f: number) => dolly([DROP_X + 1.5, 1.25, DROP_Z + 5.2], [DROP_X, 0.55, DROP_Z], pushK(f, 421, 0.0028, 0.006, 15), { fov: 40, roll: 0.04 });
const S4b = (f: number) => dolly([0.0, 1.38, 10.2], [0.0, 1.15, 4.4], pushK(f, 445, 0.0025, 0.006, 20), { fov: 42, roll: 0.0 });

// Shot 5 (525..600, Night-Blue): Moonlit wide/MS showing stunned scholars + tower
const S5a = (f: number) => dolly([-2.8, 2.2, 12.5], [0.6, 3.8, 1.5], pushK(f, 521, 0.0025), { fov: 44, roll: -0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 36, dur: 28, s: S1b }],
  2: [{ f: 120, s: S2a }],
  3: [{ f: 266, s: S3a }, { f: 315, dur: 24, s: S3b }],
  4: [{ f: 421, s: S4a }, { f: 445, dur: 20, s: S4b }],
  5: [{ f: 521, s: S5a }],
};

const KICKS: [number, number][] = [[HIT_F / FPS, 1.6]];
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
  { f: 120, cInf: 0 },
  { f: 270, cInf: 10 },
  { f: 315, dur: 24, cInf: 12 },
  { f: 445, dur: 20, cInf: 15 },
  { f: 525, cInf: 6 },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k };
};
