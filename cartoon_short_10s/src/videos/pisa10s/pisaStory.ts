export const FPS = 30;
export const TOTAL = 300;
export type V3 = [number, number, number];

export const TOWER_TILT = -0.075; // ~4.3 deg lean around Z
export const TOWER_H = 21.0;      // balcony height
export const DROP_F = 96;         // f = 96 (3.20 s, "dropped")
export const HIT_F = 183;         // f = 183 (6.10 s, "slammed")

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

/** Height of both balls (metres above plaza): held at balcony, then identical freefall, then resting on cobbles */
export const ballY = (f: number, radius: number): number => {
  const y0 = 20.6;
  if (f < DROP_F) return y0;
  if (f >= HIT_F) return radius;
  const u = (f - DROP_F) / (HIT_F - DROP_F);
  return y0 - (y0 - radius) * (u * u);
};

export type Light = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: Light };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 76, light: "day" },
  { id: 2, a: 76, b: 155, light: "day" },
  { id: 3, a: 155, b: 220, light: "day" },
  { id: 4, a: 220, b: TOTAL, light: "golden" },
];
export const XFADE: Record<number, number> = { 4: 8 };
export const FLASH_AT = 74;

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
const pushK = (f: number, f0: number, rate: number) => rate * Math.max(0, f - f0);

// Drop X offset at balcony edge (tower leans right by sin(-TOWER_TILT) * 21 ~ +1.57 m)
export const DROP_X = 4.5;
export const DROP_Z = 1.8;

// Shot 1: Hero low-angle looking up at Leaning Tower & Galileo, gliding closer
const S1a = (f: number) => dolly([7.5, 2.2, 22.0], [1.2, 11.5, 0], pushK(f, 0, 0.0028), { fov: 46, roll: -0.03 });
const S1b = (f: number) => dolly([4.2, 2.8, 15.5], [1.5, 13.5, 0], pushK(f, 35, 0.0025), { fov: 42, roll: 0.02 });

// Shot 2: Balcony CU on Galileo holding both balls -> follow drop down the tower!
const S2a = (f: number) => dolly([DROP_X + 1.0, 21.4, DROP_Z + 4.8], [DROP_X - 0.2, 20.8, DROP_Z - 0.2], pushK(f, 76, 0.0025), { fov: 36 });
const S2b = (f: number) => {
  const y = ballY(f, 0.25);
  return { pos: [DROP_X + 2.8, Math.max(4.5, y + 0.5), DROP_Z + 7.2] as V3, look: [DROP_X, Math.max(2.0, y), DROP_Z] as V3, fov: 40, roll: -0.025 };
};

// Shot 3: Cobble-level ground shot! Wait for impact at f=183, then punch + crowd reaction
const S3a = (f: number) => dolly([DROP_X + 0.8, 1.45, DROP_Z + 8.6], [DROP_X - 1.2, 1.15, DROP_Z + 2.0], pushK(f, 155, 0.002), { fov: 42 });
const S3b = (f: number) => dolly([DROP_X + 0.4, 1.5, DROP_Z + 7.2], [DROP_X - 1.3, 1.2, DROP_Z + 2.2], pushK(f, 183, 0.003), { fov: 40, roll: 0.035 });

// Shot 4: Golden hour! Galileo walks past stunned professor with Leaning Tower & golden sky behind
const S4a = (f: number) => dolly([-5.5, 2.3, 15.5], [1.0, 4.2, 1.5], pushK(f, 216, 0.0022), { fov: 44 });
const S4b = (f: number) => dolly([-4.2, 2.4, 13.0], [1.4, 4.8, 1.8], pushK(f, 255, 0.0025), { fov: 42, roll: -0.02 });

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 35, dur: 26, s: S1b }],
  2: [{ f: 76, s: S2a }, { f: 112, dur: 22, s: S2b }],
  3: [{ f: 155, s: S3a }, { f: 183, cut: true, s: S3b }],
  4: [{ f: 216, s: S4a }, { f: 255, dur: 24, s: S4b }],
};

const KICKS: [number, number][] = [[HIT_F / FPS, 1.5]];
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
  { f: 76, cInf: 14 },
  { f: 112, dur: 20, cInf: 8 },
  { f: 155, cInf: 12 },
  { f: 220, cInf: 9 },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k };
};
