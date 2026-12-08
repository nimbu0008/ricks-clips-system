export const FPS = 30;
export const TOTAL = 300;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

// Distinct engineer positions & facing per shot (aligned to SHOTS & words_emas10s_v2.json)
export const engineerPos = (f: number) => {
  if (f < 77) {
    // Shot 1 (f=0..76, still f=25): Standing near EMAS bed looking 3/4 right toward jet
    return { x: -3.2, z: -10.5, walking: false, pointing: true, expr: "neutral" as const, facing: "right34" as const };
  }
  if (f < 128) {
    // Shot 2 (f=77..127, still f=90): Hangar Apron beside compressor cart & torn concrete rubble
    return { x: -4.6, z: -4.8, walking: false, pointing: true, expr: "neutral" as const, facing: "right34" as const };
  }
  if (f < 198) {
    // Shot 3 (f=128..197, still f=165): Walking 3/4 left along the crushed EMAS blocks
    const u = (f - 128) / 70;
    return { x: 1.5 - u * 2.2, z: -11.4, walking: true, pointing: false, expr: "neutral" as const, facing: "left34" as const };
  }
  // Shot 4 (f=198..299, still f=240): Foreground-left on runway edge looking 3/4 right toward $300M jet
  return { x: -2.2, z: -3.5, walking: false, pointing: true, expr: "grin" as const, facing: "right34" as const };
};

export type LightMode = "day" | "golden";
export type ShotDef = { id: number; a: number; b: number; light: LightMode; vector: string; carryBridge: string };
export const SHOTS: ShotDef[] = [
  {
    id: 1,
    a: 0,
    b: 77,
    light: "day",
    vector: "Y crane down + Z push",
    carryBridge: "Runway centerline & apron edge Z-push -> 4f FLASH_AT (f=77, 3f pre-'at') into Hangar 04 apron",
  },
  {
    id: 2,
    a: 77,
    b: 128,
    light: "golden",
    vector: "X dolly",
    carryBridge: "Torn concrete rubble edge X-dolly -> 6f XFADE (f=128, 1f pre-'and') onto crushed EMAS bed",
  },
  {
    id: 3,
    a: 128,
    b: 198,
    light: "golden",
    vector: "Y crane rise / tilt",
    carryBridge: "Crushed EMAS block seam -> >50% reverse 180-deg reframe / 5f XFADE (f=198, 1f pre-'designed') onto engineer clipboard",
  },
  {
    id: 4,
    a: 198,
    b: TOTAL,
    light: "golden",
    vector: "Orbit + diagonal Z push",
    carryBridge: "Foreground engineer eye-line & clipboard diagonal push toward $300M jet",
  },
];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

// Transitions: 4f white flash after hook (3f before "at" @ f=80); XFADE on place/reframe shifts
export const FLASH_AT = 77;
export const XFADE: Record<number, number> = { 3: 6, 4: 5 };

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
// Creeping hold push-in (0.14–0.35%/f; optional punch boost on stressed words) — never dead-still
const pushK = (f: number, f0: number, rate = 0.0024, punchAt = -1, punchRate = 0.0055, punchDur = 12) => {
  const dt = Math.max(0, f - f0);
  let k = rate * dt;
  if (punchAt >= 0 && f >= punchAt) {
    const pdt = Math.min(punchDur, f - punchAt);
    k += (punchRate - rate) * pdt;
  }
  return k;
};

// Shot 1 (f=0..76): Y crane down + Z push over runway, jet & EMAS bed; punch on "ripped" (f=32)
const S1a = (f: number) => dolly([-4.2, 6.8, 19.8], [0.4, 2.4, -10.5], pushK(f, 0, 0.0022, 30, 0.0052, 10), { fov: 44, roll: -0.015 });
const S1b = (f: number) => dolly([-3.8, 5.2, 16.4], [0.2, 2.1, -10.5], pushK(f, 18, 0.0024, 30, 0.0052, 10), { fov: 42, roll: -0.01 });

// Shot 2 (f=77..127): X dolly across Hangar 04 apron beside compressor cart & rubble
const S2a = (f: number) => dolly([1.8, 1.85, -1.1], [-4.8, 1.35, -5.2], pushK(f, 77, 0.0025), { fov: 40, roll: 0.02 });
const S2b = (f: number) => dolly([0.6, 1.78, -1.4], [-4.8, 1.35, -5.2], pushK(f, 77, 0.0026), { fov: 40, roll: 0.02 });

// Shot 3 (f=128..197): Y crane rise + tilt along crushed EMAS blocks; punch on "crumbly" (f=177)
const S3a = (f: number) => dolly([4.2, 0.88, -8.4], [-0.8, 0.92, -12.0], pushK(f, 128, 0.0024, 175, 0.005, 10), { fov: 40, roll: -0.025 });
const S3b = (f: number) => dolly([3.9, 1.22, -8.8], [-0.9, 1.02, -12.0], pushK(f, 128, 0.0025, 175, 0.005, 10), { fov: 40, roll: -0.02 });

// Shot 4 (f=198..299): Orbit + diagonal Z push past foreground engineer toward $300M jet; punch on "300" (f=258)
const S4a = (f: number) => dolly([-4.1, 1.35, -10.0], [-0.8, 1.15, 4.5], pushK(f, 198, 0.0022), { fov: 44, roll: 0.018 });
const S4b = (f: number) => dolly([-3.6, 1.42, -9.2], [-0.5, 1.20, 4.5], pushK(f, 249, 0.0028, 256, 0.0055, 12), { fov: 41, roll: 0.025 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 14, dur: 26, s: S1b },
  ],
  2: [
    { f: 77, s: S2a },
    { f: 77, dur: 22, s: S2b },
  ],
  3: [
    { f: 128, s: S3a },
    { f: 132, dur: 24, s: S3b },
  ],
  4: [
    { f: 198, s: S4a },
    { f: 249, dur: 24, s: S4b },
  ],
};

export const camAt = (id: number, f: number): Cam => run(CAMS[id] ?? CAMS[1], f);

// Impact kicks: 6-7 frame damped sign-flipping shake, 1-2f pre-word ("ripped" @ 32, "collapse" @ 229)
export const KICKS: [number, number][] = [
  [31 / FPS, 1.2],
  [228 / FPS, 1.4],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

// Depth of field: wide establishing sharp (0px), MS/CU focused on engineer eyes
export type Dof = { f: number; dur?: number; cInf: number; focus?: V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: 77, dur: 16, cInf: 10.5, focus: [-4.6, 1.45, -4.8] },
  { f: 128, dur: 16, cInf: 11.5, focus: [0.4, 1.45, -11.4] },
  { f: 198, dur: 16, cInf: 9.0, focus: [-2.2, 1.45, -3.5] },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// Recognizable foreground edge framing (>= 2.0m lens clearance, 10-25% edge, 0.3-0.5x focus)
export const FOREGROUND = {
  shot1: { prop: "runway_safety_barrier", edgePct: 0.14, minLensDistM: 2.5 },
  shot3: { prop: "crushed_emas_block_edge", edgePct: 0.18, minLensDistM: 2.2 },
} as const;
