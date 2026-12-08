import * as THREE from "three";
import { LFB, CHAR } from "../demo10s/shade";
import { CARD_K } from "../demo10s/cardshade";

export type V2CharacterCardUniforms = {
  uLightDir2D: { value: THREE.Vector2 };
  uRimColor: { value: THREE.Color };
  uBounceColor: { value: THREE.Color };
  uRimStrength: { value: number };
  uBounceStrength: { value: number };
  uTexelStep: { value: number };
};

const V2_DECL =
  "#include <common>\n" +
  "uniform vec3 uCharTint; uniform float uCharShade; uniform float uGrad; uniform float uBodyGrad; uniform vec3 uSideTint;" +
  " uniform float uGradK; uniform float uGradKB; uniform float uTintK; uniform float uNorm; uniform float uGain; uniform float uPx;" +
  " uniform vec2 uLightDir2D; uniform vec3 uRimColor; uniform vec3 uBounceColor;" +
  " uniform float uRimStrength; uniform float uBounceStrength; uniform float uTexelStep;";

const V2_CARD = /* glsl */ `
vec3 tintK = mix( vec3( 1.0 ), uCharTint, uTintK );
tintK /= pow( max( dot( tintK, vec3( 0.2126, 0.7152, 0.0722 ) ), 0.2 ), uNorm );
vec3 outgoingLight = diffuseColor.rgb * tintK;
#if NUM_DIR_LIGHTS > 0
{
  vec3 sunV = directionalLights[ 0 ].direction;
  vec3 upV = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
  float side = sign( sunV.x ) * smoothstep( 0.0, 0.35, abs( sunV.x ) );
  float head = smoothstep( 0.565, 0.6, vMapUv.y );
  float hw = mix( 0.15, 0.2, head );
  float uu = clamp( ( vMapUv.x - 0.5 ) / hw, -1.0, 1.0 ) * sign( dFdx( vMapUv.x ) + 1e-7 );
  float t = uu * side;
  float g = mix( uBodyGrad * uGradKB, min( uGrad * uGradK, 0.4 ), head );
  float dark = smoothstep( -0.15, 0.9, -t );
  vec3 sideK = mix( vec3( 1.0 ), uSideTint, dark * clamp( g / max( min( uGrad * uGradK, 0.4 ), 1e-3 ), 0.0, 1.5 ) * 0.5 );
  float top = 1.0 + 0.05 * clamp( ( vMapUv.y - 0.69 ) / 0.11, -1.0, 1.0 ) * clamp( dot( sunV, upV ) * 2.0, 0.0, 1.0 ) * head;
  float lift = 1.0 + 0.04 * smoothstep( 0.0, 0.9, t );
  outgoingLight *= mix( uCharShade, 1.0, sunVis ) * ( 1.0 - g * dark ) * sideK * top * lift * uGain;
}
#endif
#ifdef USE_MAP
{
  // 2D Directional Rim-Light + Cool Bounce (#6b79b0) with Dark Plum Ink Protection (luma < 0.22)
  float srcLuma = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) );
  float inkProtect = smoothstep( 0.16, 0.25, srcLuma );
  vec2 l2 = normalize( uLightDir2D + vec2( 1e-5 ) );
  vec2 stepUv = l2 * uTexelStep;

  float aLitOut = texture2D( map, vMapUv + stepUv ).a;
  float aLitOut2 = texture2D( map, vMapUv + stepUv * 2.0 ).a;
  float rimEdge = smoothstep( 0.65, 0.15, min( aLitOut, aLitOut2 ) ) * step( 0.5, diffuseColor.a );

  float aShadOut = texture2D( map, vMapUv - stepUv ).a;
  float aShadOut2 = texture2D( map, vMapUv - stepUv * 2.0 ).a;
  float bounceEdge = smoothstep( 0.65, 0.15, min( aShadOut, aShadOut2 ) ) * step( 0.5, diffuseColor.a );

  outgoingLight += uRimColor * ( uRimStrength * rimEdge * inkProtect );
  outgoingLight = mix( outgoingLight, max( outgoingLight, uBounceColor * 1.15 ), bounceEdge * uBounceStrength * inkProtect );
}
#endif
`;

export function createCharacterCardMaterial(
  params: THREE.MeshLambertMaterialParameters,
  rimOpts?: { rimColor?: THREE.ColorRepresentation; bounceColor?: THREE.ColorRepresentation; rimStrength?: number; bounceStrength?: number }
): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial(params);
  m.emissive.set(0x000000);
  m.emissiveIntensity = 0;
  m.emissiveMap = null;

  const v2Uniforms: V2CharacterCardUniforms = {
    uLightDir2D: { value: new THREE.Vector2(0.7, 0.7) },
    uRimColor: { value: new THREE.Color(rimOpts?.rimColor ?? "#ffd6a0") },
    uBounceColor: { value: new THREE.Color(rimOpts?.bounceColor ?? "#6b79b0") },
    uRimStrength: { value: rimOpts?.rimStrength ?? 0.48 },
    uBounceStrength: { value: rimOpts?.bounceStrength ?? 0.36 },
    uTexelStep: { value: 0.012 },
  };
  m.userData.v2Uniforms = v2Uniforms;

  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, CHAR, CARD_K, v2Uniforms);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", V2_DECL)
      .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
      .replace(
        "vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;",
        V2_CARD
      );
  };
  m.customProgramCacheKey = () => "card_v2_rim";
  return m;
}

const _tmpDir = new THREE.Vector3();

/**
 * Projects nearest active 3D light direction into camera view space (uLightDir2D)
 * on every character card material in the given Object3D or Material.
 */
export function updateCharacterRimLight(
  target: THREE.Object3D | THREE.Material,
  lightDir3D: THREE.Vector3,
  cam: THREE.Camera,
  rimColor?: THREE.ColorRepresentation
) {
  _tmpDir.copy(lightDir3D).normalize().transformDirection(cam.matrixWorldInverse);
  const len2 = Math.hypot(_tmpDir.x, _tmpDir.y);
  const lx = len2 > 1e-4 ? _tmpDir.x / len2 : 0.65;
  const ly = len2 > 1e-4 ? _tmpDir.y / len2 : 0.76;

  const applyMat = (mat: THREE.Material) => {
    const u = mat.userData?.v2Uniforms as V2CharacterCardUniforms | undefined;
    if (!u) return;
    u.uLightDir2D.value.set(lx, ly);
    if (rimColor !== undefined) u.uRimColor.value.set(rimColor);
  };

  if ((target as THREE.Material).isMaterial) {
    applyMat(target as THREE.Material);
    return;
  }

  (target as THREE.Object3D).traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;
    if (Array.isArray(mesh.material)) mesh.material.forEach(applyMat);
    else applyMat(mesh.material);
  });
}
