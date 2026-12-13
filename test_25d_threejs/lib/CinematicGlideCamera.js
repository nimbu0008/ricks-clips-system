import * as THREE from './three.module.js';

/**
 * Ricks Clips Butter-Smooth 3D Spline Camera (CAMERA_GLIDE_MASTER_SPEC.md)
 * - Zero shake / zero jitter (zero Math.sin or procedural noise)
 * - Continuous multi-axis 3D glide along dual CatmullRomCurve3 splines
 * - Trimmed domain [tStart, tEnd] so cuts enter & exit already in motion
 */
export class CinematicGlideCamera {
  constructor(camera, posPoints, targetPoints, options = {}) {
    this.camera = camera;
    this.posCurve = new THREE.CatmullRomCurve3(
      posPoints.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );
    this.targetCurve = new THREE.CatmullRomCurve3(
      targetPoints.map((p) => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );

    this.tStart = options.tStart ?? 0.08;
    this.tEnd = options.tEnd ?? 0.92;
    this.fovStart = options.fovStart ?? camera.fov;
    this.fovEnd = options.fovEnd ?? camera.fov;
    this.rollDeg = options.rollDeg ?? 0;
  }

  _glideEase(u) {
    const smooth = u * u * (3 - 2 * u);
    return 0.80 * u + 0.20 * smooth;
  }

  update(frameIndex, totalFrames = 90) {
    const denom = Math.max(1, totalFrames - 1);
    const u = Math.min(1, Math.max(0, frameIndex / denom));
    const eased = this._glideEase(u);
    const t = this.tStart + (this.tEnd - this.tStart) * eased;

    const pos = this.posCurve.getPointAt(t);
    const lookTarget = this.targetCurve.getPointAt(t);

    this.camera.position.copy(pos);
    this.camera.lookAt(lookTarget);

    if (this.fovStart !== this.fovEnd) {
      this.camera.fov = THREE.MathUtils.lerp(this.fovStart, this.fovEnd, eased);
      this.camera.updateProjectionMatrix();
    }

    if (this.rollDeg !== 0) {
      this.camera.rotation.z += THREE.MathUtils.degToRad(this.rollDeg * eased);
    }
  }
}
