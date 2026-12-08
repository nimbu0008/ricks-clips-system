import * as THREE from "three";
import { LIGHTS, LightPreset } from "../demo10s/lights";

export type V2LightMode = "day" | "golden" | "night";

export const V2_LIGHTS: Record<V2LightMode, LightPreset> = {
  day: {
    ...LIGHTS.day,
    az: 62,
    el: 38,
    lit: [1.72, 1.66, 1.52],
    shade: [0.30, 0.31, 0.34],
    lift: [0.02, 0.02, 0.03],
    top: "#1557c0",
    hor: "#9ccdf8",
    fog: "#9ccdf8",
    fogNear: 55,
    fogFar: 360,
    sky: "#8ec0f2",
    ground: "#8c8276",
    hemiI: 0.64,
  },
  golden: {
    ...LIGHTS.golden,
    az: 58,
    el: 24,
    lit: [1.36, 1.24, 1.02],
    shade: [0.28, 0.27, 0.44], // #444380 breathable cool slate-violet
    lift: [0.04, 0.04, 0.09],
    top: "#4b568a",
    hor: "#ffe1a8",
    fog: "#f2b885",
    fogNear: 50,
    fogFar: 360,
    sky: "#f4b988",
    ground: "#6c5a74",
    hemiI: 0.72,
  },
  night: {
    az: -42,
    el: 26,
    lit: [1.10, 1.24, 1.46],
    shade: [0.20, 0.22, 0.28],
    lift: [0.02, 0.02, 0.04],
    lambert: 0.35,
    sideK: 0.8,
    term: 0.14,
    charTint: [0.88, 0.95, 1.08],
    charShade: 0.84,
    charGrad: 0.1,
    bodyGrad: 0.26,
    sideTint: [0.80, 0.88, 1.0],
    blob: [0.55, 0.62, 0.85],
    actorShadow: true,
    top: "#141e3c",
    hor: "#385284",
    skyCurve: [0.0, 0.5, 0.8],
    fog: "#283b64",
    fogNear: 40,
    fogFar: 260,
    sunDisc: "#d6ecff",
    sunCol: "#cde8ff",
    sunI: 3.0,
    sky: "#5676b2",
    ground: "#283252",
    hemiI: 0.58,
    bias: -0.0004,
    normalBias: 0.02,
  },
};

/** Sky-to-ground HemisphereLight bounce coupling from active sky gradient */
export function coupleSkyBounce(
  hemi: THREE.HemisphereLight,
  preset: LightPreset,
  mode: V2LightMode
) {
  hemi.color.set(preset.hor).lerp(new THREE.Color(preset.top), 0.35);
  hemi.groundColor.set(preset.ground);
  hemi.intensity = mode === "golden" ? 0.72 : mode === "day" ? 0.64 : 0.58;
}
