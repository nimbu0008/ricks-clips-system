import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import {
  BlendFunction,
  BloomEffect,
  Effect,
  EffectAttribute,
  NormalPass,
  Pass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";
import { EmasV3World } from "./emasV3World";
import { DepthFadedInkEffect, NOINK, noInkFallback } from "../emas41s/v2Ink";
import { HorizonHeightFogEffect, SplitToneGradeEffect } from "../emas41s/v2Grade";
import { LensBlur, computeV2CoC } from "../emas41s/v2Lensblur";
import { TOTAL, camAt, dofAt, shotAt } from "./emasV3Story";

export const EMAS10_V3_FRAMES = TOTAL;

const NOINK_VERT = /* glsl */ `
uniform mat3 uUvMat;
varying vec2 vUv;
void main() {
  vUv = (uUvMat * vec3(uv, 1.0)).xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const NOINK_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uHasMap;
uniform float uSkip;
varying vec2 vUv;
void main() {
  if (uSkip > 0.5) discard;
  if (uHasMap > 0.5 && texture2D(uMap, vUv).a < 0.15) discard;
  gl_FragColor = vec4(1.0);
}`;

/** Offscreen pass rendering alpha-clipped layer NOINK into uNoInkMask */
class NoInkMaskPass extends Pass {
  private world: THREE.Scene;
  private cam: THREE.PerspectiveCamera;
  private rt: THREE.WebGLRenderTarget;
  private maskMat: THREE.ShaderMaterial;
  private clearCol = new THREE.Color();

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    super("NoInkMaskPass");
    this.world = scene;
    this.cam = camera;
    this.needsSwap = false;
    this.rt = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: true,
    });
    this.maskMat = new THREE.ShaderMaterial({
      vertexShader: NOINK_VERT,
      fragmentShader: NOINK_FRAG,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: null },
        uHasMap: { value: 0 },
        uSkip: { value: 0 },
        uUvMat: { value: new THREE.Matrix3() },
      },
    });
    this.maskMat.onBeforeRender = (_r, _s, _c, _g, object, group) => {
      const mat = (object as THREE.Mesh).material as THREE.Material | THREE.Material[];
      const gi = (group as unknown as { materialIndex?: number } | null)?.materialIndex ?? 0;
      const src = (Array.isArray(mat) ? mat[gi] : mat) as
        | THREE.MeshBasicMaterial
        | THREE.MeshLambertMaterial
        | undefined;
      const u = this.maskMat.uniforms;
      const isAdditive = !!src && src.blending === THREE.AdditiveBlending;
      u.uSkip.value = isAdditive ? 1.0 : 0.0;
      const map = !isAdditive && src && "map" in src && src.map ? src.map : null;
      u.uMap.value = map;
      u.uHasMap.value = map ? 1.0 : 0.0;
      if (map) {
        map.updateMatrix();
        (u.uUvMat.value as THREE.Matrix3).copy(map.matrix);
      }
      this.maskMat.uniformsNeedUpdate = true;
    };
  }

  get texture() {
    return this.rt.texture;
  }

  override setSize(width: number, height: number) {
    this.rt.setSize(Math.max(1, width), Math.max(1, height));
  }

  override render(renderer: THREE.WebGLRenderer) {
    const mask = this.cam.layers.mask;
    const override = this.world.overrideMaterial;
    const background = this.world.background;
    const autoClear = renderer.autoClear;
    renderer.getClearColor(this.clearCol);
    const clearAlpha = renderer.getClearAlpha();

    this.cam.layers.set(NOINK);
    this.world.overrideMaterial = this.maskMat;
    this.world.background = null;
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(this.rt);
    renderer.clear(true, true, false);
    renderer.render(this.world, this.cam);

    this.cam.layers.mask = mask;
    this.world.overrideMaterial = override;
    this.world.background = background;
    renderer.setClearColor(this.clearCol, clearAlpha);
    renderer.autoClear = autoClear;
  }

  override dispose() {
    this.rt.dispose();
    this.maskMat.dispose();
  }
}

const SHUTTER_FRAG = /* glsl */ `
uniform float uActive;
uniform mat4 uCurrInvVP;
uniform mat4 uPrevVP;
uniform mat4 uNextVP;

void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  if (uActive < 0.5 || depth >= 0.9999) {
    outputColor = inputColor;
    return;
  }
  vec4 ndc = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 wp = uCurrInvVP * ndc;
  wp /= max(wp.w, 1e-5);

  vec4 pClip = uPrevVP * wp;
  vec4 nClip = uNextVP * wp;
  vec2 pUv = (pClip.xy / max(pClip.w, 1e-5)) * 0.5 + 0.5;
  vec2 nUv = (nClip.xy / max(nClip.w, 1e-5)) * 0.5 + 0.5;

  vec2 vel = clamp(nUv - pUv, vec2(-0.04), vec2(0.04));
  vec3 acc = inputColor.rgb;
  acc += texture2D(inputBuffer, clamp(uv - vel * 0.375, 0.0, 1.0)).rgb;
  acc += texture2D(inputBuffer, clamp(uv - vel * 0.125, 0.0, 1.0)).rgb;
  acc += texture2D(inputBuffer, clamp(uv + vel * 0.125, 0.0, 1.0)).rgb;
  acc += texture2D(inputBuffer, clamp(uv + vel * 0.375, 0.0, 1.0)).rgb;
  outputColor = vec4(acc * 0.2, inputColor.a);
}
`;

class ShutterBlurEffect extends Effect {
  constructor() {
    super("ShutterBlurEffect", SHUTTER_FRAG, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["uActive", new THREE.Uniform(0)],
        ["uCurrInvVP", new THREE.Uniform(new THREE.Matrix4())],
        ["uPrevVP", new THREE.Uniform(new THREE.Matrix4())],
        ["uNextVP", new THREE.Uniform(new THREE.Matrix4())],
      ]),
    });
  }
}

const makeBloom = () => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 0.92,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.65,
  });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();
const tmpCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.2, 1500);
const p0 = new THREE.Vector3();
const p1 = new THREE.Vector3();
const vpCurr = new THREE.Matrix4();
const vpPrev = new THREE.Matrix4();
const vpNext = new THREE.Matrix4();

function sampleCamVP(id: number, f: number, out: THREE.Matrix4) {
  const c = camAt(id, f);
  tmpCam.position.set(...c.pos);
  tmpCam.up.set(0, 1, 0);
  tmpCam.lookAt(...c.look);
  tmpCam.rotateZ(c.roll);
  tmpCam.fov = c.fov;
  tmpCam.updateProjectionMatrix();
  tmpCam.updateMatrixWorld();
  out.multiplyMatrices(tmpCam.projectionMatrix, tmpCam.matrixWorldInverse);
}

const Inner: React.FC<{ id: number }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, advance } = useThree();
  const world = useMemo(() => new EmasV3World(), []);
  const target = useMemo(() => new THREE.Vector3(), []);

  const fx = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const normalPass = new NormalPass(scene, cam);
    const noInkPass = new NoInkMaskPass(scene, cam);
    return {
      normalPass,
      noInkPass,
      ink: new DepthFadedInkEffect({
        normalBuffer: normalPass.texture,
        noInkMask: noInkPass.texture,
      }),
      fog: new HorizonHeightFogEffect(),
      lens: new LensBlur({ maxCoC: 16, nearScale: 1.15 }),
      shutter: new ShutterBlurEffect(),
      bloom: makeBloom(),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new SplitToneGradeEffect(),
    };
  }, [camera, scene]);

  useEffect(() => {
    return () => {
      fx.normalPass.dispose();
      fx.noInkPass.dispose();
      fx.ink.dispose();
      fx.fog.dispose();
      fx.lens.dispose();
      fx.shutter.dispose();
      fx.bloom.dispose();
      fx.tone.dispose();
      fx.grade.dispose();
    };
  }, [fx]);

  useEffect(() => {
    advance(performance.now());
  });

  // Strict v2 EffectComposer order (film grain OFF)
  const post = useMemo(
    () => (
      <EffectComposer multisampling={4} frameBufferType={THREE.HalfFloatType}>
        <primitive object={fx.normalPass} dispose={null} />
        <primitive object={fx.noInkPass} dispose={null} />
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.fog} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.shutter} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx]
  );

  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);

  fx.ink.setShadowTint(world.shadowTint);
  fx.fog.syncCamera(cam);
  fx.fog.setMood({
    horColor: world.horizonColor,
    sunColor: world.sunColor,
    sunDir: world.sunDir,
    density: 0.0018,
    heightFalloff: 0.048,
    fogStart: world.lightMode === "day" ? 45.0 : 32.0,
  });

  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus);
  else fpt.copy(target);
  const focusDist = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.focus = focusDist;
  // Crisp deep-focus look on Emas10V3Short (0 - 1.2 px max) so runways, towers, and textures stay tack-sharp
  const v2Coc = d.cInf <= 0.1 ? 0 : Math.min(1.2, computeV2CoC(focusDist) * 0.25);
  fx.lens.cInf = v2Coc < 0.25 ? 0 : v2Coc;

  vpCurr.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  sampleCamVP(id, Math.max(0, f - 1), vpPrev);
  p0.copy(target).project(cam);
  p1.copy(target).applyMatrix4(vpPrev);
  const camSpeedPx = Math.hypot((p0.x - p1.x) * 540, (p0.y - p1.y) * 960);
  if (camSpeedPx > 24.0) {
    sampleCamVP(id, Math.max(0, f - 0.25), vpPrev);
    sampleCamVP(id, Math.min(TOTAL - 1, f + 0.25), vpNext);
    fx.shutter.uniforms.get("uActive")!.value = 1.0;
    (fx.shutter.uniforms.get("uCurrInvVP")!.value as THREE.Matrix4).copy(vpCurr).invert();
    (fx.shutter.uniforms.get("uPrevVP")!.value as THREE.Matrix4).copy(vpPrev);
    (fx.shutter.uniforms.get("uNextVP")!.value as THREE.Matrix4).copy(vpNext);
  } else {
    fx.shutter.uniforms.get("uActive")!.value = 0.0;
  }

  fx.grade.setMode(world.lightMode);
  // Lift crushed shadow toe (17 -> ~29 Y') and tame hot highlights (226 -> ~206 Y') for 170-195 Y' contrast
  (fx.grade.uniforms.get("uShadowLift")!.value as THREE.Vector3).set(0.042, 0.044, 0.048);
  (fx.grade.uniforms.get("uHighlightGain")!.value as THREE.Vector3).set(0.92, 0.92, 0.92);
  fx.grade.uniforms.get("uContrast")!.value = 1.0;
  fx.grade.uniforms.get("uVignette")!.value = 0.08;

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const Emas10V3Short: React.FC = () => {
  const f = useCurrentFrame();
  const id = shotAt(f).id;
  return (
    <AbsoluteFill style={{ background: "#cfe3f2" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        onCreated={({ gl }) => {
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
        }}
        gl={{
          antialias: false,
          stencil: false,
          preserveDrawingBuffer: true,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 40, near: 0.2, far: 1500 }}
      >
        <Inner id={id} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
