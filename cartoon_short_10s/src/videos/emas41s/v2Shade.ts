import * as THREE from "three";
export { TONE, CHAR, untone, twoTone } from "../demo10s/shade";

const WET_TARMAC_VS = /* glsl */ `
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const WET_TARMAC_FS = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform vec3 uBaseColor;
uniform float uTime;
uniform float uRainIntensity;
uniform vec3 uSunDir;
uniform vec3 uLitCol;
uniform vec3 uShadeCol;
uniform vec3 uSkyTop;
uniform vec3 uSkyHor;
uniform int uLightCount;
uniform vec3 uLightPos[8];
uniform vec3 uLightColor[8];
uniform float uLightRadius[8];

varying vec3 vWorldPos;
varying vec3 vWorldNormal;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p *= 2.04;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 albedo = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb * uBaseColor : uBaseColor;

  // Procedural fBm puddle mask
  float puddleNoise = fbm(vWorldPos.xz * 0.22);
  float puddle = smoothstep(0.46, 0.64, puddleNoise) * clamp(uRainIntensity, 0.0, 1.0);

  // Animated rain ripples inside puddles
  vec3 N = normalize(vWorldNormal);
  if (puddle > 0.02 && uRainIntensity > 0.01) {
    vec2 cell = floor(vWorldPos.xz * 2.4);
    vec2 local = fract(vWorldPos.xz * 2.4) - 0.5;
    float phase = hash21(cell) * 6.2831;
    float d = length(local);
    float ripple = sin(d * 28.0 - uTime * 9.0 + phase) * exp(-d * 5.0) * puddle;
    N = normalize(N + vec3(local.x, 0.0, local.y) * ripple * 0.35);
  }

  vec3 V = normalize(cameraPosition - vWorldPos);
  float ndl = max(dot(N, normalize(uSunDir)), 0.0);
  float sunTerm = smoothstep(0.0, 0.22, ndl);
  vec3 preservedShadow = mix(albedo * 0.52, albedo * uShadeCol, 0.32);
  vec3 lit = mix(preservedShadow, albedo * uLitCol * mix(0.85, 1.0, ndl), sunTerm);

  // Darken wet asphalt slightly, add Fresnel sky sheen
  lit *= mix(1.0, 0.62, puddle * 0.75);
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  vec3 skySheen = mix(uSkyHor, uSkyTop, 0.35);
  lit += skySheen * fresnel * mix(0.08, 0.65, puddle);

  // Dynamic storm lights (up to 8): vertical reflection streaks + puddle speculars
  vec3 viewGround = normalize(vec3(V.x, 0.0, V.z) + vec3(1e-4));
  vec3 sideGround = vec3(-viewGround.z, 0.0, viewGround.x);
  for (int i = 0; i < 8; i++) {
    if (i >= uLightCount) break;
    vec3 lp = uLightPos[i];
    vec3 lc = uLightColor[i];
    float lr = max(uLightRadius[i], 0.5);

    vec3 toLight = lp - vWorldPos;
    float dist = length(toLight);
    float atten = pow(clamp(1.0 - dist / lr, 0.0, 1.0), 1.8);

    // Anisotropic vertical reflection streak along camera-to-light ground axis
    vec2 deltaXZ = vec2(vWorldPos.x - lp.x, vWorldPos.z - lp.z);
    float along = abs(dot(deltaXZ, viewGround.xz));
    float across = abs(dot(deltaXZ, sideGround.xz));
    float streak = exp(-across * 1.85) * exp(-along * 0.24) * (0.20 + 0.65 * puddle);

    vec3 H = normalize(normalize(toLight) + V);
    float spec = pow(max(dot(N, H), 0.0), mix(24.0, 78.0, puddle));

    lit += lc * (atten * 0.14 + streak * 0.28 + spec * atten * (0.18 + 0.55 * puddle));
  }

  gl_FragColor = vec4(lit, 1.0);
}
`;

export type WetTarmacMaterial = THREE.ShaderMaterial;

export function createWetTarmacMaterial(opts: {
  map?: THREE.Texture | null;
  color?: THREE.ColorRepresentation;
  rainIntensity?: number;
} = {}): WetTarmacMaterial {
  const lightPos = Array.from({ length: 8 }, () => new THREE.Vector3());
  const lightCol = Array.from({ length: 8 }, () => new THREE.Color(0x000000));
  const lightRad = new Array(8).fill(10.0);

  return new THREE.ShaderMaterial({
    vertexShader: WET_TARMAC_VS,
    fragmentShader: WET_TARMAC_FS,
    uniforms: {
      uMap: { value: opts.map ?? null },
      uHasMap: { value: opts.map ? 1.0 : 0.0 },
      uBaseColor: { value: new THREE.Color(opts.color ?? 0xffffff) },
      uTime: { value: 0 },
      uRainIntensity: { value: opts.rainIntensity ?? 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.4).normalize() },
      uLitCol: { value: new THREE.Vector3(1.62, 1.52, 1.32) },
      uShadeCol: { value: new THREE.Vector3(0.22, 0.23, 0.4) },
      uSkyTop: { value: new THREE.Color("#1e56b8") },
      uSkyHor: { value: new THREE.Color("#9ecaf4") },
      uLightCount: { value: 0 },
      uLightPos: { value: lightPos },
      uLightColor: { value: lightCol },
      uLightRadius: { value: lightRad },
    },
  });
}
