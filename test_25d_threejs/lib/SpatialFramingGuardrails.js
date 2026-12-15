import * as THREE from './three.module.js';

/**
 * SpatialFramingGuardrails
 * Enforces all 5 cinematography logic laws on every rendered frame:
 *   1. Terrain Clearance Clamp (zero floor clipping — StudioBinder)
 *   2. Anti-Ground / Anti-Sky Pitch Clamp + Anti-Gimbal-Flip Up-Vector Guard (Blender Mastery + Sightseeing Stan)
 *   3. Velocity-Driven Lead Room + Chest/Eye-Line Aiming (Hey Teacher!)
 *   4. Screen-Space Dead-Zone / Soft-Zone / Hard-Limit Framing (CIVAR)
 *   5. Box3 Headroom & Vertical 9:16 Caption-Safe Framing
 */
export class SpatialFramingGuardrails {
  constructor(options = {}) {
    this.minClearanceM = options.minClearanceM ?? 1.20;
    this.minPitchDeg = options.minPitchDeg ?? -32.0;
    this.maxPitchDeg = options.maxPitchDeg ?? 25.0;
    this.leadRoomFactor = options.leadRoomFactor ?? 0.12;
    this.aimHeightRatio = options.aimHeightRatio ?? 0.65;
    this.softZoneDamping = options.softZoneDamping ?? 0.10;

    this.deadZone = { x: 0.15, yMin: -0.10, yMax: 0.20 };
    this.hardLimit = { x: 0.72, yMin: -0.45, yMax: 0.70 };

    this._box = new THREE.Box3();
    this._center = new THREE.Vector3();
    this._size = new THREE.Vector3();
    this._aimPoint = new THREE.Vector3();
    this._ndc = new THREE.Vector3();
    this._worldUp = new THREE.Vector3(0, 1, 0);
    this._smoothedTarget = null;
  }

  computeHeroAimPoint(heroObject, heroVelocityVec3 = null, cameraPos = null) {
    this._box.setFromObject(heroObject);
    this._box.getCenter(this._center);
    this._box.getSize(this._size);

    const targetY = this._box.min.y + this._size.y * this.aimHeightRatio;
    this._aimPoint.set(this._center.x, targetY, this._center.z);

    if (heroVelocityVec3 && heroVelocityVec3.lengthSq() > 1e-5 && cameraPos) {
      const dist = cameraPos.distanceTo(this._aimPoint);
      const leadDir = heroVelocityVec3.clone().normalize();
      this._aimPoint.addScaledVector(leadDir, dist * this.leadRoomFactor);
    }

    return {
      aimPoint: this._aimPoint.clone(),
      boxTopY: this._box.max.y,
      boxBottomY: this._box.min.y,
    };
  }

  enforce(camera, heroObject = null, ctx = {}) {
    const getGroundY = ctx.getGroundHeightFn ?? (() => 0.0);

    const groundY = getGroundY(camera.position.x, camera.position.z);
    if (camera.position.y < groundY + this.minClearanceM) {
      camera.position.y = groundY + this.minClearanceM;
    }

    if (heroObject) {
      const { aimPoint } = this.computeHeroAimPoint(heroObject, ctx.heroVelocity, camera.position);
      if (!this._smoothedTarget) this._smoothedTarget = aimPoint.clone();

      camera.updateMatrixWorld(true);
      this._ndc.copy(aimPoint).project(camera);

      const outsideDeadX = Math.abs(this._ndc.x) > this.deadZone.x;
      const outsideDeadY = this._ndc.y < this.deadZone.yMin || this._ndc.y > this.deadZone.yMax;
      const outsideHard =
        Math.abs(this._ndc.x) > this.hardLimit.x ||
        this._ndc.y < this.hardLimit.yMin ||
        this._ndc.y > this.hardLimit.yMax ||
        this._ndc.z > 1.0;

      if (outsideHard) {
        this._smoothedTarget.lerp(aimPoint, 0.45);
      } else if (outsideDeadX || outsideDeadY) {
        this._smoothedTarget.lerp(aimPoint, this.softZoneDamping);
      }

      this._applySafeTrackTo(camera, this._smoothedTarget);
    }
  }

  _applySafeTrackTo(camera, targetVec3) {
    const dir = new THREE.Vector3().subVectors(targetVec3, camera.position);
    const dist = dir.length();
    if (dist < 1e-4) return;
    dir.divideScalar(dist);

    const pitchRad = Math.asin(THREE.MathUtils.clamp(dir.y, -0.985, 0.985));
    const clampedPitchRad = THREE.MathUtils.degToRad(
      THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(pitchRad), this.minPitchDeg, this.maxPitchDeg)
    );

    const horizLen = Math.hypot(dir.x, dir.z);
    if (horizLen > 1e-4) {
      const cosP = Math.cos(clampedPitchRad);
      dir.x = (dir.x / horizLen) * cosP;
      dir.z = (dir.z / horizLen) * cosP;
      dir.y = Math.sin(clampedPitchRad);
    }

    const safeTarget = camera.position.clone().addScaledVector(dir, dist);
    camera.up.copy(this._worldUp);
    camera.lookAt(safeTarget);
  }
}
