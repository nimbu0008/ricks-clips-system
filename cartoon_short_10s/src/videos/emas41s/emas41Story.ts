import * as THREE from "three";

export const FPS = 30;
export const TOTAL = 1242;
export type V3 = [number, number, number];
export type LightMode = "day" | "golden" | "night";

export type Facing = "right34" | "left34" | "front";
export type Expr = "neutral" | "grin" | "laugh";
export type CastPoseOpts = {
  x: number;
  z: number;
  walking: boolean;
  pointing: boolean;
  expr: Expr;
  facing: Facing;
  visible?: boolean;
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const glide = (u: number) => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};

/**
 * 22% linear velocity floor + 78% smootherstep surges — camera NEVER stalls at 0 velocity.
 */
export const evaluateBeatProgress = (u: number): number => {
  const x = clamp01(u);
  return 0.22 * x + 0.78 * glide(x);
};

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMode;
  vector: string;
  carryBridge: string;
};

// 6 continuous CatmullRomCurve3 drone sequences (only 5 total transitions: 3 XFADE + 2 FLASH_AT)
export const SHOTS: ShotDef[] = [
  {
    id: 1,
    a: 0,
    b: 128,
    light: "day",
    vector: "Drone crane down + Z push",
    carryBridge: "Elevated airport drone sweep -> 6f XFADE (f=128) onto walking engineer & EMAS blocks",
  },
  {
    id: 2,
    a: 128,
    b: 337,
    light: "golden",
    vector: "Low 3/4 track -> Orbit climb",
    carryBridge: "Continuous spline from EMAS walk climbing past jet -> 6f XFADE (f=337) to Hangar 04 bosses",
  },
  {
    id: 3,
    a: 337,
    b: 451,
    light: "golden",
    vector: "East-side arc + FOV punch-in",
    carryBridge: "Continuous orbital push on laughing bosses -> 4f FLASH_AT (f=451) onto icy storm runway",
  },
  {
    id: 4,
    a: 451,
    b: 793,
    light: "night",
    vector: "Storm drone descent -> Track -> High cliff climb",
    carryBridge: "Single continuous storm drone: skidding jet -> high wide cliff + jet + ocean -> 4f FLASH_AT (f=793)",
  },
  {
    id: 5,
    a: 793,
    b: 1064,
    light: "golden",
    vector: "Low wheel-sink track -> Shatter orbit -> 300-ft pull-back",
    carryBridge: "Forward of wingR (>=2.5m clear) -> shatter orbit -> 300-ft stop -> 6f XFADE (f=1064)",
  },
  {
    id: 6,
    a: 1064,
    b: TOTAL,
    light: "day",
    vector: "24mm crane rise -> 3/4 panorama settle",
    carryBridge: "Elevated 3/4 airport panorama with engineer unobstructed in front of jet",
  },
];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const FLASH_AT: number[] = [451, 793];
export const XFADE: Record<number, number> = {
  2: 6,
  3: 6,
  6: 6,
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type DroneCamSample = Cam & { speedPx: number };

export interface DroneSequence {
  id: number;
  a: number;
  b: number;
  posCurve: THREE.CatmullRomCurve3;
  lookCurve: THREE.CatmullRomCurve3;
  fovKeys: number[];
  baseRoll: number;
}

const mkCurve = (pts: V3[]) =>
  new THREE.CatmullRomCurve3(
    pts.map((p) => new THREE.Vector3(...p)),
    false,
    "centripetal",
    0.5
  );

export const DRONE_SEQUENCES: Record<number, DroneSequence> = {
  1: {
    id: 1,
    a: 0,
    b: 128,
    posCurve: mkCurve([
      [-5.2, 7.6, 20.5],
      [-5.0, 6.2, 14.5], // 2s (f=60): wide runway + EMAS + engineer + Hangar 04
      [-5.5, 5.4, 8.5],
      [-6.2, 4.8, 2.5],
    ]),
    lookCurve: mkCurve([
      [0.0, 1.8, -10.0],
      [-0.8, 1.6, -9.8],
      [-1.5, 1.5, -10.2],
      [-2.0, 1.4, -10.5],
    ]),
    fovKeys: [46, 42, 40, 38],
    baseRoll: -0.008,
  },
  2: {
    id: 2,
    a: 128,
    b: 337,
    posCurve: mkCurve([
      [4.4, 2.15, -8.0],
      [2.4, 2.15, -8.8], // 6s (f=180): engineer walking left34 along EMAS blocks
      [-1.5, 2.35, -8.5],
      [-2.2, 2.45, -5.8],
      [-1.8, 2.15, -3.2],
    ]),
    lookCurve: mkCurve([
      [0.2, 1.15, -11.4],
      [-0.6, 1.15, -11.4],
      [-1.8, 1.35, -7.8],
      [-3.4, 1.45, -5.2],
      [-4.2, 1.45, -4.8],
    ]),
    fovKeys: [40, 36, 40, 42, 40],
    baseRoll: 0.008,
  },
  3: {
    id: 3,
    a: 337,
    b: 451,
    posCurve: mkCurve([
      [-3.8, 2.32, -0.1],
      [-3.3, 2.24, -0.6], // 12s (f=360): Boss A & Boss B + outer arms + feet cleanly inside 9:16
      [-2.8, 2.20, -1.1],
      [-2.4, 2.18, -1.6],
    ]),
    lookCurve: mkCurve([
      [-4.2, 1.65, -4.8],
      [-4.2, 1.65, -4.8],
      [-4.2, 1.60, -4.8],
      [-4.1, 1.55, -4.9],
    ]),
    fovKeys: [48, 46, 44, 42],
    baseRoll: 0.01,
  },
  4: {
    id: 4,
    a: 451,
    b: 793,
    posCurve: mkCurve([
      [6.4, 5.6, 18.5],
      [6.0, 3.6, 11.5], // 16s (f=480): skidding jet on icy storm runway
      [5.8, 3.4, 1.5],
      [-9.8, 6.2, -32.5],
      [-10.8, 5.8, -34.5], // 22s (f=660): centered jet nose + EMAS edge + beacons + cliff + ocean
      [-8.5, 5.4, -30.5],
    ]),
    lookCurve: mkCurve([
      [0.0, 1.2, 4.0],
      [0.0, 1.1, 1.5],
      [0.0, 0.95, -7.5],
      [0.0, 0.9, -18.5],
      [0.0, 1.1, -19.5],
      [0.0, 0.9, -19.0],
    ]),
    fovKeys: [48, 42, 42, 48, 48, 46],
    baseRoll: 0.01,
  },
  5: {
    id: 5,
    a: 793,
    b: 1064,
    posCurve: mkCurve([
      [11.5, 2.8, -1.5],
      [9.5, 2.4, -3.5], // 28s (f=840): 3/4 forward view showing nose + main gear + EMAS trench + horizon
      [-2.8, 2.4, -9.2],
      [-5.2, 2.55, -11.8],
      [-5.6, 3.1, -19.8], // 33s (f=990): shattered dry foam + plane stopped dead in 300 ft
      [-3.6, 3.8, -22.5],
    ]),
    lookCurve: mkCurve([
      [-0.5, 1.2, -13.5],
      [-0.5, 1.2, -13.5],
      [0.0, 1.05, -14.8],
      [0.0, 1.1, -15.2],
      [0.0, 1.15, -15.2],
      [0.0, 1.2, -15.2],
    ]),
    fovKeys: [48, 48, 44, 42, 44, 42],
    baseRoll: -0.008,
  },
  6: {
    id: 6,
    a: 1064,
    b: TOTAL,
    posCurve: mkCurve([
      [11.2, 7.4, 2.8],
      [11.6, 8.2, 0.2], // 38s (f=1140): pulled back for full jet + Hangar 04 margin
      [10.2, 7.4, -1.8],
      [8.6, 6.8, -3.5],
    ]),
    lookCurve: mkCurve([
      [-0.8, 2.6, -12.2],
      [-0.8, 2.6, -12.2],
      [-0.8, 2.6, -12.2],
      [-0.8, 2.6, -12.5],
    ]),
    fovKeys: [52, 50, 48, 46],
    baseRoll: 0.0,
  },
};

const sampleFov = (keys: number[], p: number): number => {
  if (keys.length === 1) return keys[0];
  const scaled = clamp01(p) * (keys.length - 1);
  const i = Math.min(keys.length - 2, Math.floor(scaled));
  const t = glide(scaled - i);
  return keys[i] + (keys[i + 1] - keys[i]) * t;
};

const evalRawCam = (seq: DroneSequence, f: number): Cam => {
  const u = (f - seq.a) / Math.max(1, seq.b - seq.a);
  const p = evaluateBeatProgress(u);
  const pos = seq.posCurve.getPoint(p);
  const look = seq.lookCurve.getPoint(p);

  // FPV turn-bank roll (+-0.04 rad max) from spline curvature + subtle organic breath
  const t0 = seq.posCurve.getTangent(clamp01(p - 0.02));
  const t1 = seq.posCurve.getTangent(clamp01(p + 0.02));
  const turnCross = t0.x * t1.z - t0.z * t1.x;
  const bankRoll = Math.max(-0.04, Math.min(0.04, turnCross * 2.5));
  const breathY = 0.012 * Math.sin(f * 0.085);
  const breathRoll = 0.004 * Math.cos(f * 0.07);

  return {
    pos: [pos.x, pos.y + breathY, pos.z],
    look: [look.x, look.y, look.z],
    fov: sampleFov(seq.fovKeys, p),
    roll: seq.baseRoll + bankRoll + breathRoll,
  };
};

export const sampleDroneCamera = (id: number, f: number): DroneCamSample => {
  const seq = DRONE_SEQUENCES[id] ?? DRONE_SEQUENCES[1];
  const cur = evalRawCam(seq, f);
  const prev = evalRawCam(seq, Math.max(seq.a, f - 1));
  const ds = Math.hypot(cur.pos[0] - prev.pos[0], cur.pos[1] - prev.pos[1], cur.pos[2] - prev.pos[2]);
  const dist = Math.max(2.0, Math.hypot(cur.look[0] - cur.pos[0], cur.look[1] - cur.pos[1], cur.look[2] - cur.pos[2]));
  const fovRad = (cur.fov * Math.PI) / 180;
  const speedPx = (ds / dist) * (720 / (2 * Math.tan(fovRad * 0.5)));
  return { ...cur, speedPx };
};

export const camAt = (id: number, f: number): Cam => {
  const { pos, look, fov, roll } = sampleDroneCamera(id, f);
  return { pos, look, fov, roll };
};

export const camSpeedPx = (id: number, f: number): number => sampleDroneCamera(id, f).speedPx;

// 7f damped sign-flipping impact kicks: tire skid f=490, wheel sink f=836, foam shatter f=921
export const KICKS: [number, number][] = [
  [490 / FPS, 1.3],
  [836 / FPS, 1.6],
  [921 / FPS, 1.5],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

// Crisp DOF: 0.5-2.0 px on MS/Wides (5.0-6.5 px only on tight CUs)
export type Dof = { f: number; dur?: number; cInf: number; focus?: V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0.8 },
  { f: 128, dur: 18, cInf: 1.6, focus: [0.0, 1.35, -11.4] },
  { f: 206, dur: 18, cInf: 0.8 },
  { f: 337, dur: 18, cInf: 1.8, focus: [-4.2, 1.45, -4.8] },
  { f: 451, dur: 16, cInf: 0.8 },
  { f: 793, dur: 18, cInf: 2.0, focus: [0.0, 0.95, -12.5] },
  { f: 966, dur: 20, cInf: 0.8 },
  { f: 1064, dur: 20, cInf: 0.6 },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

// Jet Z helper: parked at z=+6.5 during Beats 1-2; skids +14 -> -9.5 in Beat 3; barrels -9.5 -> -16.8 in Beat 4; decelerates to -15.5 in Beat 5
function jetZAt(f: number): number {
  if (f < 451) return 6.5;
  if (f < 616) {
    const u = clamp01((f - 451) / 165);
    return 14.0 - u * 23.5;
  }
  if (f < 793) {
    const u = clamp01((f - 616) / 177);
    return -9.5 - u * 7.3;
  }
  if (f < 990) {
    const u = clamp01((f - 793) / 197);
    const decel = 1 - (1 - u) * (1 - u);
    return -9.5 - decel * 6.0;
  }
  return -15.5;
}

export const castAt = (f: number): {
  engineer: CastPoseOpts;
  bossA: CastPoseOpts;
  bossB: CastPoseOpts;
  jetPos: { x: number; y: number; z: number; yaw: number; pitch: number; roll: number };
  icy: boolean;
  shatterProgress: number;
} => {
  let engineer: CastPoseOpts = {
    x: -3.2,
    z: -10.5,
    walking: false,
    pointing: true,
    expr: "neutral",
    facing: "right34",
    visible: f < 337 || f >= 1064,
  };
  if (f >= 128 && f < 206) {
    const u = (f - 128) / 78;
    engineer = { x: 1.5 - u * 2.2, z: -11.4, walking: true, pointing: false, expr: "neutral", facing: "left34", visible: true };
  } else if (f >= 206 && f < 337) {
    engineer = { x: -2.2, z: -3.5, walking: false, pointing: true, expr: "grin", facing: "right34", visible: true };
  } else if (f >= 1064) {
    engineer = { x: 1.6, z: -8.2, walking: false, pointing: true, expr: "grin", facing: "left34", visible: true };
  }

  const bossesVisible = f >= 337 && f < 451;
  const bossA: CastPoseOpts = {
    x: -4.8,
    z: -4.8,
    walking: false,
    pointing: true,
    expr: "laugh",
    facing: "right34",
    visible: bossesVisible,
  };
  const bossB: CastPoseOpts = {
    x: -3.6,
    z: -4.8,
    walking: false,
    pointing: false,
    expr: "laugh",
    facing: "left34",
    visible: bossesVisible,
  };

  const z = jetZAt(f);
  let x = 0;
  let y = 0;
  let yaw = 0;
  let pitch = 0;
  let roll = 0;

  if (f >= 451 && f < 616) {
    const u = clamp01((f - 451) / 165);
    x = Math.sin(u * Math.PI * 1.3) * 1.1;
    yaw = 0.24 * Math.sin(u * Math.PI * 1.5 + 0.3);
    roll = -0.055 * Math.cos(u * Math.PI * 1.5);
  } else if (f >= 616 && f < 793) {
    x = 0.4;
    yaw = 0.22;
    roll = -0.04;
  } else if (f >= 793) {
    const sinkU = clamp01((f - 815) / 45);
    y = -0.58 * glide(sinkU);
    pitch = -0.035 * glide(sinkU);
    const settleU = clamp01((f - 793) / 60);
    yaw = 0.12 * (1 - glide(settleU));
  }

  const icy = f >= 451 && f < 793;
  const shatterProgress = f < 793 ? 0 : clamp01((f - 825) / 115);

  return {
    engineer,
    bossA,
    bossB,
    jetPos: { x, y, z, yaw, pitch, roll },
    icy,
    shatterProgress,
  };
};
