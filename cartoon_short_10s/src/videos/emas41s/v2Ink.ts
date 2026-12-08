import * as THREE from "three";
import { Effect, EffectAttribute, BlendFunction } from "postprocessing";
export { NOINK, noInkFallback } from "../demo10s/ink";

const frag = /* glsl */ `
uniform sampler2D uNormalBuffer;
uniform sampler2D uNoInkMask;
uniform float uHasNormal;
uniform float uHasNoInk;
uniform vec3 uShadowTint;
uniform float uCreaseThreshold;
uniform float uDepthFadeStart;
uniform float uDepthFadeEnd;
uniform float uEdgeThickness;

float viewDistAt(vec2 uv) {
  return -getViewZ(readDepth(uv));
}

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (depth >= 0.9999) {
    outputColor = inputColor;
    return;
  }
  if (uHasNoInk > 0.5 && texture2D(uNoInkMask, uv).r > 0.5) {
    outputColor = inputColor;
    return;
  }

  float pxScale = resolution.y / 1920.0;
  vec2 off = texelSize * uEdgeThickness * pxScale;

  vec2 uv00 = uv + vec2(-off.x, -off.y);
  vec2 uv11 = uv + vec2( off.x,  off.y);
  vec2 uv10 = uv + vec2( off.x, -off.y);
  vec2 uv01 = uv + vec2(-off.x,  off.y);

  float zc = -getViewZ(depth);
  float z00 = viewDistAt(uv00);
  float z11 = viewDistAt(uv11);
  float z10 = viewDistAt(uv10);
  float z01 = viewDistAt(uv01);

  // Roberts Cross 4-tap depth discontinuity
  float dEdge = (abs(z00 - z11) + abs(z10 - z01)) / max(zc, 0.5);
  float depthMask = smoothstep(0.025, 0.075, dEdge);

  // Roberts Cross 4-tap normal crease (~58 deg threshold ~ 0.47)
  float normalMask = 0.0;
  if (uHasNormal > 0.5) {
    vec3 n00 = texture2D(uNormalBuffer, uv00).xyz * 2.0 - 1.0;
    vec3 n11 = texture2D(uNormalBuffer, uv11).xyz * 2.0 - 1.0;
    vec3 n10 = texture2D(uNormalBuffer, uv10).xyz * 2.0 - 1.0;
    vec3 n01 = texture2D(uNormalBuffer, uv01).xyz * 2.0 - 1.0;
    float nDiff = length(n00 - n11) + length(n10 - n01);
    normalMask = smoothstep(uCreaseThreshold, uCreaseThreshold + 0.28, nDiff);
  }

  float edge = clamp(max(depthMask, normalMask), 0.0, 1.0);
  float depthFade = mix(1.0, 0.18, smoothstep(uDepthFadeStart, uDepthFadeEnd, zc));
  vec3 inkCol = mix(inputColor.rgb * 0.25, uShadowTint * 0.45, 0.60);

  outputColor = vec4(mix(inputColor.rgb, inkCol, edge * depthFade), inputColor.a);
}
`;

export type DepthFadedInkOptions = {
  normalBuffer?: THREE.Texture | null;
  noInkMask?: THREE.Texture | null;
  shadowTint?: THREE.ColorRepresentation;
  creaseThreshold?: number;
  depthFadeStart?: number;
  depthFadeEnd?: number;
  edgeThickness?: number;
};

export class DepthFadedInkEffect extends Effect {
  constructor(opts: DepthFadedInkOptions = {}) {
    super("DepthFadedInkEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["uNormalBuffer", new THREE.Uniform(opts.normalBuffer ?? null)],
        ["uNoInkMask", new THREE.Uniform(opts.noInkMask ?? null)],
        ["uHasNormal", new THREE.Uniform(opts.normalBuffer ? 1.0 : 0.0)],
        ["uHasNoInk", new THREE.Uniform(opts.noInkMask ? 1.0 : 0.0)],
        ["uShadowTint", new THREE.Uniform(new THREE.Color(opts.shadowTint ?? "#444380"))],
        ["uCreaseThreshold", new THREE.Uniform(opts.creaseThreshold ?? 0.47)],
        ["uDepthFadeStart", new THREE.Uniform(opts.depthFadeStart ?? 15.0)],
        ["uDepthFadeEnd", new THREE.Uniform(opts.depthFadeEnd ?? 45.0)],
        ["uEdgeThickness", new THREE.Uniform(opts.edgeThickness ?? 1.45)],
      ]),
    });
  }

  setNormalBuffer(tex: THREE.Texture | null) {
    this.uniforms.get("uNormalBuffer")!.value = tex;
    this.uniforms.get("uHasNormal")!.value = tex ? 1.0 : 0.0;
  }

  setNoInkMask(tex: THREE.Texture | null) {
    this.uniforms.get("uNoInkMask")!.value = tex;
    this.uniforms.get("uHasNoInk")!.value = tex ? 1.0 : 0.0;
  }

  setShadowTint(color: THREE.ColorRepresentation) {
    (this.uniforms.get("uShadowTint")!.value as THREE.Color).set(color);
  }
}
