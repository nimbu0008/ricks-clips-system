import * as THREE from "three";

export const FPS = 30;
export const TOTAL = 300;
export type V3 = [number, number, number];
export type LightMode = "day" | "golden";

export type Facing = "right34" | "left34" | "front";
export type Expr = "neutral" | "grin";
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
 * On the final shot (settleEnd = true), gently tapers the floor over the last 12–15 frames
 * so the final picture settles cleanly (<= 5% width/s) without a dead-still freeze.
 */
export const evaluateBeatProgress = (u: number, settleEnd = false): number => {
  const x = clamp01(u);
  const linFloor = settleEnd && x > 0.85 ? 0.22 - 0.17 * glide((x - 0.85) / 0.15) : 0.22;
  return linFloor * x + (1 - linFloor) * glide(x);
};

export type ShotDef = {
  id: number;
  a: number;
  b: number;
  light: LightMode;
  vector: string;
  carryBridge: string;
};

// 3 continuous CatmullRomCurve3 drone sequences (1 FLASH_AT + 1 XFADE, 0-3f pre-synced to words_emas10s_v3.json)
export const SHOTS: ShotDef[] = [
  {
    id: 1,
    a: 0,
    b: 77,
    light: "day",
    vector: "Drone crane down + Z push",
    carryBridge: "Daylight runway 27L + $300M jet + engineer sweep -> 4f FLASH_AT (f=77, 3f pre-'at') to Hangar 04",
  },
  {
    id: 2,
    a: 77,
    b: 198,
    light: "golden",
    vector: "Constant-radius lateral orbit",
    carryBridge: "Hangar 04 apron lateral orbit (zero zoom) -> 6f XFADE (f=198, 1f pre-'designed') onto Golden Dawn payoff",
  },
  {
    id: 3,
    a: 198,
    b: TOTAL,
    light: "golden",
    vector: "3/4 front-right drone push-in",
    carryBridge: "Continuous 3/4 approach framing full-body engineer + crushed EMAS + $300M jet (zero jammed fuselage)",
  },
];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

export const FLASH_AT = 77;
export const XFADE: Record<number, number> = { 3: 6 };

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
    b: 77,
    posCurve: mkCurve([
      [-5.4, 6.2, 14.5],
      [-5.2, 5.6, 11.8],
      [-5.0, 5.1, 9.6], // 2s (f=60): Daylight runway 27L + $300M jet + engineer + open horizon (~10.9%/s push)
      [-4.8, 4.8, 8.2],
    ]),
    lookCurve: mkCurve([
      [-1.4, 1.4, -10.5],
      [-1.4, 1.4, -10.5],
      [-1.4, 1.4, -10.5],
      [-1.4, 1.4, -10.5],
    ]),
    fovKeys: [45, 44, 43, 42],
    baseRoll: -0.008,
  },
  2: {
    id: 2,
    a: 77,
    b: 198,
    posCurve: mkCurve([
      [-0.5, 2.25, -3.7],
      [-1.4, 2.22, -2.5],
      [-2.3, 2.20, -1.9], // 5s (f=150): Constant-radius (~3.8m) lateral orbit on Hangar 04 + engineer [-4.0, -5.2]
      [-3.2, 2.22, -1.5],
    ]),
    lookCurve: mkCurve([
      [-4.0, 1.45, -5.2],
      [-4.0, 1.45, -5.2],
      [-4.0, 1.45, -5.2],
      [-4.0, 1.45, -5.2],
    ]),
    fovKeys: [43, 43, 43, 43],
    baseRoll: 0.008,
  },
  3: {
    id: 3,
    a: 198,
    b: TOTAL,
    posCurve: mkCurve([
      [11.0, 4.0, 1.0],
      [10.0, 3.7, -0.2],
      [9.2, 3.5, -1.4], // 8.5s (f=255): Golden Dawn $300M jet + EMAS + engineer [4.2, -6.5] (~9.5%/s push)
      [8.6, 3.35, -2.2],
    ]),
    lookCurve: mkCurve([
      [0.4, 1.4, -12.0],
      [0.4, 1.4, -12.0],
      [0.4, 1.4, -12.0],
      [0.4, 1.4, -12.0],
    ]),
    fovKeys: [49, 48, 47, 46],
    baseRoll: -0.006,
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
  const p = evaluateBeatProgress(u, seq.id === 3);
  const pos = seq.posCurve.getPoint(p);
  const look = seq.lookCurve.getPoint(p);

  const t0 = seq.posCurve.getTangent(clamp01(p - 0.02));
  const t1 = seq.posCurve.getTangent(clamp01(p + 0.02));
  const turnCross = t0.x * t1.z - t0.z * t1.x;
  const endCalm = seq.id === 3 && f >= 285 ? 1 - 0.85 * glide((f - 285) / 14) : 1;
  const bankRoll = Math.max(-0.04, Math.min(0.04, turnCross * 2.5)) * endCalm;
  const breathY = 0.01 * Math.sin(f * 0.085) * endCalm;
  const breathRoll = 0.004 * Math.cos(f * 0.07) * endCalm;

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

// 7f damped sign-flipping impact kicks: 1f pre-"ripped" (f=32) and 1f pre-"collapse" (f=229)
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

// Crisp DOF: 0.8-2.0 px on Wide/MS shots
export type Dof = { f: number; dur?: number; cInf: number; focus?: V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0.8 },
  { f: 77, dur: 16, cInf: 1.0, focus: [-4.0, 1.45, -5.2] },
  { f: 198, dur: 16, cInf: 1.4, focus: [4.2, 1.45, -6.5] },
];
export const dofAt = (f: number) => {
  let i = 0;
  while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i];
  const p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export const castAt = (f: number): {
  engineer: CastPoseOpts;
  jetPos: { x: number; y: number; z: number; yaw: number };
  emasCrushed: boolean;
} => {
  let engineer: CastPoseOpts;
  let jetPos: { x: number; y: number; z: number; yaw: number };
  let emasCrushed = false;

  if (f < 77) {
    // Shot 1 (2s @ f=60): Engineer standing near EMAS bed looking 3/4 right toward jet
    engineer = { x: -3.2, z: -10.5, walking: false, pointing: true, expr: "neutral", facing: "right34", visible: true };
    jetPos = { x: 3.8, y: 0, z: 4.8, yaw: -0.25 };
  } else if (f < 198) {
    // Shot 2 (5s @ f=150): Hangar 04 apron centered [-4.0, -5.2] clear of cart, then walking toward EMAS
    const walkU = clamp01((f - 156) / 42);
    engineer = {
      x: -4.0 + walkU * 1.8,
      z: -5.2 - walkU * 3.3,
      walking: f >= 156,
      pointing: f < 156,
      expr: "neutral",
      facing: "right34",
      visible: true,
    };
    jetPos = { x: 3.8, y: 0, z: 4.8, yaw: -0.25 };
  } else {
    // Shot 3 (8.5s @ f=255): Golden Dawn payoff — engineer [4.2, -6.5] inside lower-center 9:16 clear of hStab, jet sunken in crushed EMAS
    engineer = { x: 4.2, z: -6.5, walking: false, pointing: true, expr: "grin", facing: "left34", visible: true };
    const sinkU = clamp01((f - 210) / 36);
    jetPos = { x: 0.0, y: -0.52 * glide(sinkU), z: -14.5, yaw: 0.12 };
    emasCrushed = f >= 210;
  }

  return { engineer, jetPos, emasCrushed };
};
