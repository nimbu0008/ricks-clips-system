import * as THREE from './three.module.js';

/**
 * Focal Length <-> Speed Coupling Law (Florin Flammer)
 */
export function getMaxAngularSpeedDegPerSec(focalLengthMm, baseSpeedAt24mm = 60.0) {
  return baseSpeedAt24mm * (24.0 / Math.max(14, focalLengthMm));
}

/**
 * Asymmetric Speed Graph Ramp (Jake In Motion):
 * Fast exponential whip into a continuous non-zero drift tail.
 */
export function asymmetricWhipToDrift(u, power = 3.2, driftTailWeight = 0.20) {
  const t = THREE.MathUtils.clamp(u, 0, 1);
  const expOut = 1 - Math.pow(1 - t, power);
  return (1 - driftTailWeight) * expOut + driftTailWeight * t;
}

/**
 * Onur Erdurak + Polyfjord Keyframe-Locked Breakdown Smoother:
 * Pins ALL Main Keyframes (0.000 drift) and smooths ONLY in-betweens (34/55/88 passes).
 */
export function keyframeLockedSmoothFrames(rawFrames, lockedFrameIndices = [], passes = 55, pinStrength = 1.0) {
  const N = rawFrames.length;
  if (N < 3 || passes <= 0) return rawFrames;

  const locked = new Set(lockedFrameIndices);
  locked.add(0);
  locked.add(N - 1);

  const original = rawFrames.map((f) => ({
    pos: f.pos.clone(),
    target: f.target.clone(),
    fov: f.fov,
    roll: f.roll ?? 0,
  }));

  let frames = original.map((f) => ({
    pos: f.pos.clone(),
    target: f.target.clone(),
    fov: f.fov,
    roll: f.roll,
  }));

  for (let pass = 0; pass < passes; pass++) {
    const next = new Array(N);
    next[0] = { pos: original[0].pos.clone(), target: original[0].target.clone(), fov: original[0].fov, roll: original[0].roll };
    next[N - 1] = { pos: original[N - 1].pos.clone(), target: original[N - 1].target.clone(), fov: original[N - 1].fov, roll: original[N - 1].roll };

    for (let i = 1; i < N - 1; i++) {
      if (locked.has(i) && pinStrength >= 1.0) {
        next[i] = { pos: original[i].pos.clone(), target: original[i].target.clone(), fov: original[i].fov, roll: original[i].roll };
        continue;
      }
      const prev = frames[i - 1], curr = frames[i], post = frames[i + 1];
      const sPos = new THREE.Vector3(
        0.25 * prev.pos.x + 0.50 * curr.pos.x + 0.25 * post.pos.x,
        0.25 * prev.pos.y + 0.50 * curr.pos.y + 0.25 * post.pos.y,
        0.25 * prev.pos.z + 0.50 * curr.pos.z + 0.25 * post.pos.z
      );
      const sTgt = new THREE.Vector3(
        0.25 * prev.target.x + 0.50 * curr.target.x + 0.25 * post.target.x,
        0.25 * prev.target.y + 0.50 * curr.target.y + 0.25 * post.target.y,
        0.25 * prev.target.z + 0.50 * curr.target.z + 0.25 * post.target.z
      );
      const sFov = 0.25 * prev.fov + 0.50 * curr.fov + 0.25 * post.fov;
      const sRoll = 0.25 * prev.roll + 0.50 * curr.roll + 0.25 * post.roll;

      if (locked.has(i)) {
        sPos.lerp(original[i].pos, pinStrength);
        sTgt.lerp(original[i].target, pinStrength);
        next[i] = {
          pos: sPos,
          target: sTgt,
          fov: THREE.MathUtils.lerp(sFov, original[i].fov, pinStrength),
          roll: THREE.MathUtils.lerp(sRoll, original[i].roll, pinStrength),
        };
      } else {
        next[i] = { pos: sPos, target: sTgt, fov: sFov, roll: sRoll };
      }
    }
    frames = next;
  }
  return frames;
}

/**
 * 4-Layer Hierarchical Cinema Rig (Root -> Offset -> ControlCamera, tracking independent Aim)
 * Supports 20mm wide-angle optics, 1.70m optional gravity walk, Anti-Clairvoyant Lag & DOF sync.
 */
export class HierarchicalCinemaRig {
  constructor(camera, { focalLengthMm = 20, reactionLagFrames = 5, maxBankDeg = 2.5, gravityHeightM = null } = {}) {
    this.camera = camera;
    this.root = new THREE.Object3D();
    this.offset = new THREE.Object3D();
    this.aim = new THREE.Object3D();

    this.camera.rotation.set(0, 0, 0);
    this.camera.filmGauge = 36;
    this.camera.setFocalLength(focalLengthMm);
    this.camera.updateProjectionMatrix();

    this.root.add(this.offset);
    this.offset.add(this.camera);

    this.reactionLagFrames = reactionLagFrames;
    this.maxBankDeg = maxBankDeg;
    this.gravityHeightM = gravityHeightM;
    this.focusDistance = 5.0;
  }

  applyBakedFrame(bakedFrames, frameIndex, getGroundY = null) {
    const N = bakedFrames.length;
    const idx = THREE.MathUtils.clamp(Math.round(frameIndex), 0, N - 1);
    const laggedAimIdx = THREE.MathUtils.clamp(idx - this.reactionLagFrames, 0, N - 1);

    const f = bakedFrames[idx];
    const laggedTarget = bakedFrames[laggedAimIdx].target;

    this.root.position.copy(f.pos);
    if (this.gravityHeightM !== null && typeof getGroundY === 'function') {
      this.root.position.y = getGroundY(this.root.position.x, this.root.position.z) + this.gravityHeightM;
    }
    this.aim.position.copy(laggedTarget);
    this.root.updateMatrixWorld(true);

    const worldCamPos = new THREE.Vector3();
    this.camera.getWorldPosition(worldCamPos);
    this.camera.lookAt(this.aim.position);

    if (f.roll) this.camera.rotation.z += THREE.MathUtils.degToRad(f.roll);
    this.focusDistance = worldCamPos.distanceTo(this.aim.position);
  }
}

/**
 * Backward-compatible Ricks Clips Butter-Smooth Variable-Speed 3D Spline Camera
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

    this.tStart = options.tStart ?? 0.06;
    this.tEnd = options.tEnd ?? 0.94;
    this.fovStart = options.fovStart ?? camera.fov;
    this.fovEnd = options.fovEnd ?? camera.fov;
    this.rollStartDeg = options.rollStartDeg ?? 0;
    this.rollEndDeg = options.rollEndDeg ?? options.rollDeg ?? 0;
    this.speedProfile = options.speedProfile ?? 'WHIP_TO_CREEP';
    this.ramps = options.ramps ?? null;
  }

  _evalRamps(u) {
    if (this.ramps && this.ramps.length >= 2) {
      for (let i = 0; i < this.ramps.length - 1; i++) {
        const a = this.ramps[i], b = this.ramps[i + 1];
        if (u >= a.u && u <= b.u) {
          const local = (u - a.u) / Math.max(1e-6, b.u - a.u);
          const s = local * local * (3 - 2 * local);
          const blend = 0.55 * local + 0.45 * s;
          return THREE.MathUtils.lerp(a.t, b.t, blend);
        }
      }
      return this.ramps[this.ramps.length - 1].t;
    }

    if (this.speedProfile === 'WHIP_TO_CREEP') return asymmetricWhipToDrift(u, 2.6, 0.28);
    if (this.speedProfile === 'CREEP_TO_WHIP') return 0.70 * Math.pow(u, 2.5) + 0.30 * u;
    if (this.speedProfile === 'SWOOP_SETTLE') {
      const s = u * u * (3 - 2 * u);
      return 0.65 * s + 0.35 * (1 - Math.pow(1 - u, 2.2));
    }
    const smooth = u * u * (3 - 2 * u);
    return 0.80 * u + 0.20 * smooth;
  }

  update(frameIndex, totalFrames = 90) {
    const denom = Math.max(1, totalFrames - 1);
    const u = Math.min(1, Math.max(0, frameIndex / denom));
    const eased = this._evalRamps(u);
    const t = this.tStart + (this.tEnd - this.tStart) * eased;

    const pos = this.posCurve.getPointAt(t);
    const lookTarget = this.targetCurve.getPointAt(t);

    this.camera.position.copy(pos);
    this.camera.lookAt(lookTarget);

    if (this.fovStart !== this.fovEnd) {
      this.camera.fov = THREE.MathUtils.lerp(this.fovStart, this.fovEnd, eased);
      this.camera.updateProjectionMatrix();
    }

    const roll = THREE.MathUtils.lerp(this.rollStartDeg, this.rollEndDeg, eased);
    if (roll !== 0) {
      this.camera.rotation.z += THREE.MathUtils.degToRad(roll);
    }
  }
}
