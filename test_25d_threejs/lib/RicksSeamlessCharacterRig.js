import * as THREE from 'three';

/**
 * RicksSeamlessCharacterRig
 * Solves floating limbs and bulbous ball-joint seams by rendering a 2D skeletal
 * hierarchy using Two-Pass Unified Outline Drawing onto a live Three.js 3D Plane
 * with alpha-tested silhouette shadows and cylindrical Y-axis billboarding.
 */
export class RicksSeamlessCharacterRig {
  constructor(options = {}) {
    this.widthPx = 512;
    this.heightPx = 768;
    this.heightMeters = options.heightMeters ?? 1.75;
    this.fillColor = options.fillColor ?? '#72DAFA';
    this.shadeColor = options.shadeColor ?? '#58BCE0';
    this.inkColor = options.inkColor ?? '#12151C';
    this.strokePx = options.strokePx ?? 6.5; // ~2.8% of head width

    this.canvas = document.createElement('canvas');
    this.canvas.width = this.widthPx;
    this.canvas.height = this.heightPx;
    this.ctx = this.canvas.getContext('2d');

    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;

    // 3D Plane with bottom-center pivot (feet flush at y = 0)
    const wMeters = this.heightMeters * (this.widthPx / this.heightPx);
    const geo = new THREE.PlaneGeometry(wMeters, this.heightMeters);
    geo.translate(0, this.heightMeters * 0.5, 0);

    const mat = new THREE.MeshStandardMaterial({
      map: this.texture,
      transparent: false,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.0
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: this.texture,
      alphaTest: 0.5
    });

    // Articulated skeletal pose state (radians & expression)
    this.pose = {
      hipY: 465,
      torsoLean: 0.0,
      headTilt: 0.0,
      lShoulder: 0.55, lElbow: -1.15,
      rShoulder: -0.55, rElbow: 1.15,
      lHip: 0.08, lKnee: 0.0,
      rHip: -0.08, rKnee: 0.0,
      blink: false,
      mouthOpen: 0.0
    };

    this.redraw();
  }

  /**
   * Computes forward kinematics for all 2D joints in canvas space
   */
  _solveFK() {
    const cx = this.widthPx * 0.5;
    const hip = { x: cx, y: this.pose.hipY };
    const torsoLen = 195;
    const shoulderCenter = {
      x: hip.x + Math.sin(this.pose.torsoLean) * torsoLen,
      y: hip.y - Math.cos(this.pose.torsoLean) * torsoLen
    };
    const headCenter = {
      x: shoulderCenter.x + Math.sin(this.pose.torsoLean + this.pose.headTilt) * 98,
      y: shoulderCenter.y - Math.cos(this.pose.torsoLean + this.pose.headTilt) * 98
    };

    const solveLimb = (origin, a1, len1, a2, len2) => {
      const mid = { x: origin.x + Math.sin(a1) * len1, y: origin.y + Math.cos(a1) * len1 };
      const end = { x: mid.x + Math.sin(a1 + a2) * len2, y: mid.y + Math.cos(a1 + a2) * len2 };
      return { origin, mid, end };
    };

    const lArm = solveLimb({ x: shoulderCenter.x - 36, y: shoulderCenter.y + 18 }, this.pose.lShoulder, 92, this.pose.lElbow, 88);
    const rArm = solveLimb({ x: shoulderCenter.x + 36, y: shoulderCenter.y + 18 }, this.pose.rShoulder, 92, this.pose.rElbow, 88);
    const lLeg = solveLimb({ x: hip.x - 26, y: hip.y + 10 }, this.pose.lHip, 125, this.pose.lKnee, 128);
    const rLeg = solveLimb({ x: hip.x + 26, y: hip.y + 10 }, this.pose.rHip, 125, this.pose.rKnee, 128);

    return { hip, shoulderCenter, headCenter, lArm, rArm, lLeg, rLeg };
  }

  /**
   * Draws a continuous bent limb (shoulder->elbow->hand) as ONE smooth stroke
   */
  _strokeLimbChain(ctx, limb, widthPx, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(limb.origin.x, limb.origin.y);
    ctx.lineTo(limb.mid.x, limb.mid.y);
    ctx.lineTo(limb.end.x, limb.end.y);
    ctx.stroke();
  }

  /**
   * TWO-PASS UNIFIED OUTLINE RENDERER:
   * Pass 1 draws entire connected silhouette in dark ink.
   * Pass 2 draws entire connected body in cel fill -> ZERO internal joint seams!
   */
  redraw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.widthPx, this.heightPx);
    const fk = this._solveFK();
    const sw = this.strokePx;

    const drawBodyPass = (extraWidth, color) => {
      // Legs & Arms (continuous bent tubes)
      this._strokeLimbChain(ctx, fk.lLeg, 34 + extraWidth * 2, color);
      this._strokeLimbChain(ctx, fk.rLeg, 34 + extraWidth * 2, color);
      this._strokeLimbChain(ctx, fk.lArm, 28 + extraWidth * 2, color);
      this._strokeLimbChain(ctx, fk.rArm, 28 + extraWidth * 2, color);

      // Tapered Bean Torso
      ctx.strokeStyle = color;
      ctx.lineWidth = 96 + extraWidth * 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fk.shoulderCenter.x, fk.shoulderCenter.y + 22);
      ctx.lineTo(fk.hip.x, fk.hip.y - 8);
      ctx.stroke();

      // Organic Pear/Oval Head
      ctx.save();
      ctx.translate(fk.headCenter.x, fk.headCenter.y);
      ctx.rotate(this.pose.torsoLean + this.pose.headTilt);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, 82 + extraWidth, 96 + extraWidth, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // PASS 1: Unified Outer Ink Outline
    drawBodyPass(sw, this.inkColor);
    // PASS 2: Unified Inner Cel Fill (erases all internal joint seam lines!)
    drawBodyPass(0, this.fillColor);

    // PASS 3: Expressive Clustered Face (Upper-Mid Head)
    ctx.save();
    ctx.translate(fk.headCenter.x, fk.headCenter.y);
    ctx.rotate(this.pose.torsoLean + this.pose.headTilt);

    // Eyes clustered at ~20% head width apart
    for (const ex of [-16, 16]) {
      ctx.fillStyle = this.inkColor;
      ctx.beginPath();
      ctx.ellipse(ex, -14, 7.5, this.pose.blink ? 1.5 : 10, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!this.pose.blink) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(ex + 2, -17, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating Expressive Brows
    ctx.strokeStyle = this.inkColor;
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-25, -31); ctx.quadraticCurveTo(-16, -36, -8, -31);
    ctx.moveTo(8, -31); ctx.quadraticCurveTo(16, -35, 25, -29);
    ctx.stroke();

    // Wide Curved Cartoon Smile
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.arc(0, 8, 42, 0.22 * Math.PI, 0.78 * Math.PI);
    ctx.stroke();
    ctx.restore();

    this.texture.needsUpdate = true;
  }

  update(camera, tSec, mode = 'idle') {
    if (mode === 'walk') {
      const p = tSec * 7.2;
      this.pose.hipY = 465 - Math.abs(Math.cos(p)) * 14;
      this.pose.lHip = Math.sin(p) * 0.45;
      this.pose.lKnee = Math.max(0, -Math.cos(p)) * 0.65;
      this.pose.rHip = -Math.sin(p) * 0.45;
      this.pose.rKnee = Math.max(0, Math.cos(p)) * 0.65;
      this.pose.lShoulder = -Math.sin(p) * 0.42;
      this.pose.lElbow = -0.35;
      this.pose.rShoulder = Math.sin(p) * 0.42;
      this.pose.rElbow = 0.35;
    } else {
      this.pose.hipY = 465 + Math.sin(tSec * 2.6) * 5;
      this.pose.headTilt = Math.sin(tSec * 1.8) * 0.06;
    }
    this.redraw();

    // Cylindrical Y-axis billboard (never leans backward on high drone angles)
    if (camera) {
      const camPos = new THREE.Vector3();
      camera.getWorldPosition(camPos);
      this.mesh.lookAt(camPos.x, this.mesh.position.y, camPos.z);
    }
  }
}
