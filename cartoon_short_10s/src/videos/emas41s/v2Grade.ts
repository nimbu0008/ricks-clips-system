import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";

const HORIZON_FOG_FRAG = /* glsl */ `
uniform vec3 uCameraPos;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec3 uSunDir;
uniform vec3 uHorColor;
uniform vec3 uSunColor;
uniform float uFogDensity;
uniform float uHeightFalloff;
uniform float uFogStart;

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (depth >= 0.9999) {
    outputColor = inputColor;
    return;
  }

  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 viewP = uInvProj * ndc;
  viewP /= max(viewP.w, 1e-5);
  vec3 worldPos = (uCamWorld * viewP).xyz;

  vec3 ray = worldPos - uCameraPos;
  float dist = length(ray);
  vec3 rayDir = ray / max(dist, 1e-4);

  float effDist = max(dist - uFogStart, 0.0);
  float heightFactor = exp(-max(worldPos.y, 0.0) * uHeightFalloff);
  float fogAmt = clamp(1.0 - exp(-effDist * uFogDensity * heightFactor), 0.0, 0.92);

  float sunScatter = pow(max(dot(rayDir, normalize(uSunDir)), 0.0), 6.0);
  vec3 fogCol = mix(uHorColor, uSunColor, clamp(sunScatter * 0.55, 0.0, 0.75));

  outputColor = vec4(mix(inputColor.rgb, fogCol, fogAmt), inputColor.a);
}
`;

export class HorizonHeightFogEffect extends Effect {
  private invProj = new THREE.Matrix4();

  constructor() {
    super("HorizonHeightFogEffect", HORIZON_FOG_FRAG, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["uCameraPos", new THREE.Uniform(new THREE.Vector3())],
        ["uInvProj", new THREE.Uniform(new THREE.Matrix4())],
        ["uCamWorld", new THREE.Uniform(new THREE.Matrix4())],
        ["uSunDir", new THREE.Uniform(new THREE.Vector3(0.4, 0.6, 0.5).normalize())],
        ["uHorColor", new THREE.Uniform(new THREE.Color("#9ecaf4"))],
        ["uSunColor", new THREE.Uniform(new THREE.Color("#ffd08a"))],
        ["uFogDensity", new THREE.Uniform(0.0022)],
        ["uHeightFalloff", new THREE.Uniform(0.045)],
        ["uFogStart", new THREE.Uniform(35.0)],
      ]),
    });
  }

  syncCamera(cam: THREE.PerspectiveCamera) {
    (this.uniforms.get("uCameraPos")!.value as THREE.Vector3).copy(cam.position);
    this.invProj.copy(cam.projectionMatrixInverse);
    (this.uniforms.get("uInvProj")!.value as THREE.Matrix4).copy(this.invProj);
    (this.uniforms.get("uCamWorld")!.value as THREE.Matrix4).copy(cam.matrixWorld);
  }

  setMood(opts: {
    horColor: THREE.ColorRepresentation;
    sunColor: THREE.ColorRepresentation;
    sunDir: THREE.Vector3;
    density: number;
    heightFalloff: number;
    fogStart: number;
  }) {
    (this.uniforms.get("uHorColor")!.value as THREE.Color).set(opts.horColor);
    (this.uniforms.get("uSunColor")!.value as THREE.Color).set(opts.sunColor);
    (this.uniforms.get("uSunDir")!.value as THREE.Vector3).copy(opts.sunDir).normalize();
    this.uniforms.get("uFogDensity")!.value = opts.density;
    this.uniforms.get("uHeightFalloff")!.value = opts.heightFalloff;
    this.uniforms.get("uFogStart")!.value = opts.fogStart;
  }
}

const SPLIT_TONE_FRAG = /* glsl */ `
uniform vec3 uShadowLift;
uniform vec3 uHighlightGain;
uniform float uContrast;
uniform float uSaturation;
uniform float uVignette;

vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
vec3 toLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = toSRGB(inputColor.rgb);

  // S-curve contrast (1.12)
  vec3 sc = c * c * (3.0 - 2.0 * c);
  c = mix(c, sc, clamp(uContrast - 1.0, 0.0, 0.5) * 2.0);

  // Saturation (1.16)
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = vec3(luma) + uSaturation * (c - vec3(luma));

  // Split-tone: indigo-plum shadow lift + warm highlight gain
  float wShadow = 1.0 - smoothstep(0.0, 0.45, luma);
  float wHigh = smoothstep(0.45, 1.0, luma);
  c += uShadowLift * wShadow;
  c *= mix(vec3(1.0), uHighlightGain, wHigh);

  // Soft 9:16 elliptical vignette (0.24)
  vec2 p = uv * 2.0 - 1.0;
  float r = length(vec2(p.x * 0.85, p.y)) * 0.70710678;
  c *= 1.0 - uVignette * smoothstep(0.42, 1.0, r);

  c = clamp(c, 0.0, 1.0);
  outputColor = vec4(toLinear(c), inputColor.a);
}
`;

export class SplitToneGradeEffect extends Effect {
  constructor() {
    super("SplitToneGradeEffect", SPLIT_TONE_FRAG, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uShadowLift", new THREE.Uniform(new THREE.Vector3(0.025, 0.015, 0.055))],
        ["uHighlightGain", new THREE.Uniform(new THREE.Vector3(1.04, 1.01, 0.96))],
        ["uContrast", new THREE.Uniform(1.12)],
        ["uSaturation", new THREE.Uniform(1.16)],
        ["uVignette", new THREE.Uniform(0.24)],
      ]),
    });
  }

  setMode(mode: "day" | "golden" | "night") {
    const u = this.uniforms;
    const lift = u.get("uShadowLift")!.value as THREE.Vector3;
    const gain = u.get("uHighlightGain")!.value as THREE.Vector3;
    if (mode === "day") {
      lift.set(0.002, 0.002, 0.004);
      gain.set(1.01, 1.00, 0.99);
      u.get("uContrast")!.value = 1.10;
      u.get("uSaturation")!.value = 0.94;
      u.get("uVignette")!.value = 0.20;
    } else if (mode === "golden") {
      lift.set(0.004, 0.003, 0.006);
      gain.set(1.01, 1.00, 0.99);
      u.get("uContrast")!.value = 1.12;
      u.get("uSaturation")!.value = 0.95;
      u.get("uVignette")!.value = 0.20;
    } else {
      lift.set(0.003, 0.003, 0.006);
      gain.set(1.00, 1.00, 1.00);
      u.get("uContrast")!.value = 1.14;
      u.get("uSaturation")!.value = 0.96;
      u.get("uVignette")!.value = 0.24;
    }
  }
}
