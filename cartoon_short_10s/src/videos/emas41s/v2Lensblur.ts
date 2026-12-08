import * as THREE from "three";
export { LensBlur } from "../demo10s/lensblur";

/**
 * Compute v2 CoC radius (px at 1080x1920):
 * MS & Wides stay crisp (0.5 - 2.0 px), tight CUs 5.0 - 6.5 px.
 */
export function computeV2CoC(focusDist: number): number {
  return THREE.MathUtils.clamp(
    THREE.MathUtils.mapLinear(focusDist, 2.5, 11.0, 6.5, 0.5),
    0.5,
    6.5
  );
}
