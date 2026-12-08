import * as THREE from "three";
import { NOINK } from "../demo10s/ink";
import { blobMaterial } from "../demo10s/cardshade";
import wordsData from "../../../audio/words_emas41s.json";
import { createCharacterCardMaterial, updateCharacterRimLight } from "./v2Cardshade";
import {
  INK,
  P2,
  HandPose,
  MouthShape,
  WordSpan,
  makeTex,
  superellipsePts,
  tracePoly,
  taperedStroke,
  taperedCurveLimb,
  makeBlobTex,
  makeHeadTex,
  createHandSpriteBank,
  drawMouthShape,
  visemeAtFrame,
} from "./emas41Toon";

export type Facing = "right34" | "left34" | "front";
export type Expr = "neutral" | "grin" | "laugh" | "smug" | "shock";

export type CastPoseOpts = {
  x: number;
  z: number;
  visible?: boolean;
  walking: boolean;
  pointing: boolean;
  laughing?: boolean;
  expr: Expr;
  facing: Facing;
  lightDir3D?: THREE.Vector3;
};

const WORDS = wordsData as WordSpan[];
const DEFAULT_LIGHT_DIR = new THREE.Vector3(0.65, 0.55, 0.52);

const makeLayerPlane = (w: number, h: number, tex: THREE.Texture, z: number, alphaTest = 0.45, py = 0) => {
  const mat = createCharacterCardMaterial({
    map: tex,
    transparent: true,
    alphaTest,
    depthWrite: alphaTest > 0.2,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const geo = new THREE.PlaneGeometry(w, h);
  if (py !== 0) geo.translate(0, py, 0);
  const m = new THREE.Mesh(geo, mat);
  m.position.z = z;
  m.layers.set(NOINK);
  return m;
};

type TwoBoneArm = {
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  handMesh: THREE.Mesh;
  handBank: Record<HandPose, THREE.CanvasTexture>;
  lastHandPose: HandPose;
};

const createTwoBoneArm = (side: "L" | "R", mirrorHand: boolean): TwoBoneArm => {
  const sgn = side === "L" ? -1 : 1;
  const shoulder = new THREE.Group();
  shoulder.position.set(sgn * 0.125, 0.50, -0.004);

  // Upper arm (shoulder -> elbow): quadratic Bezier curve
  const upperTex = makeTex(96, 150, (ctx) => {
    taperedCurveLimb(ctx, [48 - sgn * 10, 14], [48 + sgn * 12, 74], [48 + sgn * 18, 134], 11.5);
  }).t;
  shoulder.add(makeLayerPlane(0.20, 0.30, upperTex, 0, 0.4, -0.13));

  // Elbow pivot -> forearm (elbow -> wrist): exact match to upperTex endpoint (sgn*0.0375, -0.248)
  const elbow = new THREE.Group();
  elbow.position.set(sgn * 0.0375, -0.248, 0.001);
  const foreTex = makeTex(96, 150, (ctx) => {
    taperedCurveLimb(ctx, [48, 11], [48 + sgn * 8, 74], [48 + sgn * 4, 134], 10.5);
  }).t;
  elbow.add(makeLayerPlane(0.20, 0.28, foreTex, 0, 0.4, -0.12));

  // Wrist pivot -> 6-pose hand sprite bank anchored on exact wrist Bezier endpoint (sgn*0.00833, -0.2301)
  const wrist = new THREE.Group();
  wrist.position.set(sgn * 0.00833, -0.2301, 0.002);
  const handBank = createHandSpriteBank(mirrorHand);
  const handMesh = makeLayerPlane(0.16, 0.16, handBank.open, 0.002, 0.35);
  wrist.add(handMesh);

  elbow.add(wrist);
  shoulder.add(elbow);

  return { shoulder, elbow, wrist, handMesh, handBank, lastHandPose: "open" };
};

const setArmHandPose = (arm: TwoBoneArm, pose: HandPose) => {
  if (pose === arm.lastHandPose) return;
  arm.lastHandPose = pose;
  const mat = arm.handMesh.material as THREE.MeshLambertMaterial;
  mat.map = arm.handBank[pose];
  mat.needsUpdate = true;
};

/**
 * Shared v2 CharacterRoot base for all emas41s cast (Agents 02 & 09 compliant):
 * - 2-Bone Quadratic Bezier arms (shoulder -> elbow -> wrist) + 6-pose hand sprite bank
 * - Tucked legs (x = +-0.062, y = 0.82, z = -0.002), clamped +-0.28 rad stride (zero X-legs)
 * - 10-12 Hz words.json-driven mouth visemes + 3-frame anticipation dips + spine lean
 * - v2Cardshade inner warm rim + cool #6b79b0 bounce with dark plum ink protection
 */
abstract class BaseCartoonRig {
  root = new THREE.Group();
  contactShadowMesh: THREE.Mesh;
  legsGroup = new THREE.Group();
  leftLegPivot = new THREE.Group();
  rightLegPivot = new THREE.Group();
  torsoGroup = new THREE.Group();
  leftArm: TwoBoneArm;
  rightArm: TwoBoneArm;
  headGroup = new THREE.Group();
  headBaseMesh: THREE.Mesh;
  headTexR34: THREE.CanvasTexture;
  headTexL34: THREE.CanvasTexture;
  headTexFront: THREE.CanvasTexture;
  faceMesh: THREE.Mesh;
  faceTex: THREE.CanvasTexture;
  faceCtx: CanvasRenderingContext2D;
  hatGroup = new THREE.Group();

  private lastFaceKey = "";
  private lastHeadFacing: Facing = "right34";
  private lastExpr: Expr = "neutral";
  private swapBlinkUntil = -1;
  private dipUntil = -1;
  protected poseFrameOffset = 0;

  constructor(headY = 0.54, hatY = 0.35) {
    this.contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      blobMaterial(makeBlobTex())
    );
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.02;
    this.contactShadowMesh.layers.set(NOINK);
    this.root.add(this.contactShadowMesh);

    // 1.6x thicker tapered legs (baseW = 19.5) with subtle knee bend & flat-soled 3/4 shoes planted on y=0
    const legDraw = (flip: number) =>
      makeTex(120, 350, (ctx) => {
        taperedCurveLimb(ctx, [60, 12], [60 + flip * 16, 170], [60, 324], 19.5);
        // Flat-soled 3/4 shoe resting squarely on ground plane y=0 (canvas y=342)
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.moveTo(40 + flip * 2, 342);
        ctx.lineTo(84 + flip * 10, 342);
        ctx.quadraticCurveTo(92 + flip * 10, 322, 74 + flip * 6, 318);
        ctx.lineTo(44 + flip * 2, 320);
        ctx.quadraticCurveTo(36 + flip * 2, 330, 40 + flip * 2, 342);
        ctx.closePath();
        ctx.fill();
      }).t;
    this.leftLegPivot.position.set(-0.062, 0.82, -0.002);
    this.rightLegPivot.position.set(0.062, 0.82, -0.002);
    this.leftLegPivot.add(makeLayerPlane(0.24, 0.86, legDraw(-1), -0.002, 0.4, -0.41));
    this.rightLegPivot.add(makeLayerPlane(0.24, 0.86, legDraw(1), -0.001, 0.4, -0.41));
    this.legsGroup.add(this.leftLegPivot, this.rightLegPivot);
    this.root.add(this.legsGroup);

    this.torsoGroup.position.set(0, 0.68, 0.002);

    this.leftArm = createTwoBoneArm("L", true);
    this.rightArm = createTwoBoneArm("R", false);
    this.torsoGroup.add(this.leftArm.shoulder, this.rightArm.shoulder);

    this.headGroup.position.set(0, headY, 0.008);
    this.headTexR34 = makeHeadTex(0.10);
    this.headTexL34 = makeHeadTex(-0.10);
    this.headTexFront = makeHeadTex(0.0);
    this.headBaseMesh = makeLayerPlane(0.62, 0.58, this.headTexR34, 0, 0.4, 0.24);
    this.headGroup.add(this.headBaseMesh);

    const ftex = makeTex(300, 260, () => {});
    this.faceTex = ftex.t;
    this.faceCtx = ftex.ctx;
    this.faceMesh = makeLayerPlane(0.50, 0.44, this.faceTex, 0.003, 0.1, 0.23);
    this.headGroup.add(this.faceMesh);

    this.hatGroup.position.set(0, hatY, 0.006);
    this.headGroup.add(this.hatGroup);
    this.torsoGroup.add(this.headGroup);
    this.root.add(this.torsoGroup);
  }

  private drawFace(expr: Expr, blinkState: 0 | 1 | 2, facing: Facing, mouth: MouthShape) {
    const key = `${expr}_${blinkState}_${facing}_${mouth}`;
    if (key === this.lastFaceKey) return;
    this.lastFaceKey = key;
    const ctx = this.faceCtx;
    ctx.clearRect(0, 0, 300, 260);
    ctx.strokeStyle = INK;
    ctx.fillStyle = INK;
    ctx.lineCap = "round";

    const faceOffsetX = facing === "right34" ? 35 : facing === "left34" ? -35 : 0;
    const cx = 150 + faceOffsetX;
    const lx = cx - 38;
    const rx = cx + 38;
    const ey = 124;
    const lScale = facing === "left34" ? 0.84 : 1;
    const rScale = facing === "right34" ? 0.84 : 1;

    if (blinkState === 2) {
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(lx - 14 * lScale, ey);
      ctx.lineTo(lx + 14 * lScale, ey);
      ctx.moveTo(rx - 14 * rScale, ey);
      ctx.lineTo(rx + 14 * rScale, ey);
      ctx.stroke();
    } else if (blinkState === 1) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(lx, ey + 4, 10 * lScale, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx, ey + 4, 10 * rScale, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 15, ey - 10);
      ctx.lineTo(lx + 14, ey - 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 14, ey - 8);
      ctx.lineTo(rx + 15, ey - 10);
      ctx.stroke();
    } else if (expr === "laugh") {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(lx, ey + 6, 13 * lScale, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, ey + 6, 13 * rScale, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 14, ey - 18);
      ctx.lineTo(lx + 13, ey - 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 13, ey - 22);
      ctx.lineTo(rx + 14, ey - 18);
      ctx.stroke();
    } else if (expr === "smug") {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(lx, ey + 3, 10 * lScale, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx, ey + 3, 10 * rScale, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 14, ey - 5);
      ctx.lineTo(lx + 14, ey - 3);
      ctx.moveTo(rx - 14, ey - 3);
      ctx.lineTo(rx + 14, ey - 5);
      ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(lx - 15, ey - 16);
      ctx.lineTo(lx + 12, ey - 14);
      ctx.moveTo(rx - 12, ey - 20);
      ctx.lineTo(rx + 15, ey - 14);
      ctx.stroke();
    } else {
      const eyeRy = expr === "shock" ? 16 : 13;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(lx, ey + 2, 10 * lScale, eyeRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx, ey + 2, 10 * rScale, eyeRy, 0, 0, Math.PI * 2);
      ctx.fill();
      const browLift = expr === "shock" ? 7 : 0;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 15, ey - 16 - browLift);
      ctx.lineTo(lx + 14, ey - 14 - browLift);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 14, ey - 14 - browLift);
      ctx.lineTo(rx + 15, ey - 16 - browLift);
      ctx.stroke();
    }

    if (facing !== "front") {
      const nx = cx + (facing === "right34" ? 10 : -10);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(nx, ey + 14);
      ctx.lineTo(nx + (facing === "right34" ? 10 : -10), ey + 24);
      ctx.lineTo(nx, ey + 30);
      ctx.stroke();
    }

    drawMouthShape(ctx, mouth, cx, 182);
    this.faceTex.needsUpdate = true;
  }

  protected abstract poseArms(t: number, ph: number, opts: CastPoseOpts): void;

  /** Updates 2D directional rim-light & cool bounce across all character layers. */
  updateRim(lightDir3D: THREE.Vector3, cam: THREE.Camera, rimColor?: THREE.ColorRepresentation) {
    updateCharacterRimLight(this.root, lightDir3D, cam, rimColor);
  }

  pose(f: number, cam: THREE.Camera, opts: CastPoseOpts) {
    this.root.visible = opts.visible !== undefined ? opts.visible : true;
    if (!this.root.visible) return;

    const fEff = f + this.poseFrameOffset;
    const t = fEff / 30;
    this.root.position.set(opts.x, 0, opts.z);

    // Yaw-only cylindrical billboarding + true +-45 deg (+-0.785 rad) 3/4 peer/prop facing
    const dx = cam.position.x - opts.x;
    const dz = cam.position.z - opts.z;
    const camYaw = Math.atan2(dx, dz);
    const facingYaw = opts.facing === "right34" ? 0.785 : opts.facing === "left34" ? -0.785 : 0;
    this.root.rotation.set(0, camYaw + facingYaw, 0);

    // 3-frame anticipation dip before laughs/points/recoils or expression swaps
    if (opts.expr !== this.lastExpr) {
      this.lastExpr = opts.expr;
      this.swapBlinkUntil = f + 3;
      this.dipUntil = f + 3;
    }
    const inAnticipation =
      f <= this.dipUntil ||
      (f >= 334 && f <= 336) ||
      (f >= 363 && f <= 365) ||
      (f >= 388 && f <= 390);
    const dipAmt = inAnticipation ? -0.045 : 0;

    // Volume-preserving breathing (+-1.6%) + laugh chuckle squash/stretch
    const isLaughing = Boolean(opts.laughing || opts.expr === "laugh");
    const chuckle = isLaughing ? Math.abs(Math.sin(t * 14)) * 0.042 : 0;
    const breathe = 1 + 0.016 * Math.sin(t * 2.5) - chuckle * 0.65 + dipAmt * 0.9;
    this.torsoGroup.scale.set(1 / Math.sqrt(breathe), breathe, 1);

    // Arm Z layering: near arm in front of torso edge, far arm behind
    if (opts.facing === "right34") {
      this.leftArm.shoulder.position.z = -0.004;
      this.rightArm.shoulder.position.z = 0.006;
    } else if (opts.facing === "left34") {
      this.leftArm.shoulder.position.z = 0.006;
      this.rightArm.shoulder.position.z = -0.004;
    } else {
      this.leftArm.shoulder.position.z = -0.004;
      this.rightArm.shoulder.position.z = -0.004;
    }

    const ph = t * 2 * Math.PI * 1.4;
    let torsoPitch = 0;
    let torsoTilt = 0;
    if (opts.walking) {
      // Clamped +-0.28 rad outward-biased stride (zero X-legs)
      const s = Math.sin(ph) * 0.25;
      this.leftLegPivot.rotation.z = Math.max(-0.28, Math.min(0.05, s - 0.09));
      this.rightLegPivot.rotation.z = Math.min(0.28, Math.max(-0.05, -s + 0.09));
      this.torsoGroup.position.y = 0.68 + Math.abs(Math.sin(ph)) * 0.036 + dipAmt;
      torsoTilt = opts.facing === "left34" ? 0.065 : opts.facing === "right34" ? -0.065 : 0;
      torsoPitch = 0.05;
    } else {
      this.leftLegPivot.rotation.z = 0;
      this.rightLegPivot.rotation.z = 0;
      this.torsoGroup.position.y = 0.68 + chuckle * 0.65 + dipAmt;
      const peerLean = isLaughing || opts.pointing ? (opts.facing === "right34" ? -0.045 : opts.facing === "left34" ? 0.045 : 0) : 0;
      torsoTilt = peerLean + (isLaughing ? Math.sin(t * 11) * 0.048 : 0);
      torsoPitch = isLaughing ? -0.06 - Math.abs(Math.sin(t * 14)) * 0.04 : opts.pointing ? 0.04 : 0;
    }
    this.torsoGroup.rotation.z = torsoTilt;
    this.torsoGroup.rotation.x = torsoPitch + (inAnticipation ? 0.06 : 0);

    this.poseArms(t, ph, opts);

    // Head 1-frame lag, hat 3-frame lag
    const tHead = Math.max(0, t - 1 / 30);
    const headLaughTilt = isLaughing ? Math.sin(tHead * 14) * 0.085 : 0;
    this.headGroup.rotation.z = 0.03 * Math.sin(tHead * 2.5) + headLaughTilt;

    const tHat = Math.max(0, t - 3 / 30);
    this.hatGroup.scale.x = opts.facing === "left34" ? -1 : 1;
    this.hatGroup.position.x = opts.facing === "right34" ? 0.042 : opts.facing === "left34" ? -0.042 : 0;
    this.hatGroup.position.y =
      this.hatBaseY + 0.006 * Math.sin(tHat * 2.5) + (isLaughing ? Math.abs(Math.sin(tHat * 14)) * 0.015 : 0);
    this.hatGroup.rotation.z = 0.02 * Math.cos(tHat * 2.5) + (isLaughing ? -Math.sin(tHat * 14) * 0.05 : 0);

    if (opts.facing !== this.lastHeadFacing) {
      this.lastHeadFacing = opts.facing;
      const mat = this.headBaseMesh.material as THREE.MeshLambertMaterial;
      mat.map =
        opts.facing === "right34"
          ? this.headTexR34
          : opts.facing === "left34"
          ? this.headTexL34
          : this.headTexFront;
      mat.needsUpdate = true;
    }

    // 4-frame shaped blink (half / shut / shut / half) every 54 frames + pre-word synced
    const periodicFrame = Math.abs(fEff) % 54;
    let blinkState: 0 | 1 | 2 = 0;
    if (periodicFrame < 4) {
      blinkState = periodicFrame === 1 || periodicFrame === 2 ? 2 : 1;
    } else if (f <= this.swapBlinkUntil) {
      const sf = this.swapBlinkUntil - f;
      blinkState = sf === 1 || sf === 2 ? 2 : 1;
    } else if (f >= 363 && f <= 366) {
      const bf = f - 363;
      blinkState = bf === 1 || bf === 2 ? 2 : 1;
    } else if (f >= 388 && f <= 391) {
      const bf = f - 388;
      blinkState = bf === 1 || bf === 2 ? 2 : 1;
    }

    const mouth = visemeAtFrame(f, opts.expr, WORDS, this.poseFrameOffset);
    this.drawFace(opts.expr, blinkState, opts.facing, mouth);
    this.updateRim(opts.lightDir3D ?? DEFAULT_LIGHT_DIR, cam);
  }

  protected get hatBaseY() {
    return 0.35;
  }
}

/**
 * Airport Engineer Rig (high-vis orange vest, hard hat above brows, 2-bone arms + gripping clipboard).
 */
export class EngineerRig extends BaseCartoonRig {
  clipboardMesh: THREE.Mesh;

  constructor() {
    super(0.54, 0.35);

    const torsoTex = makeTex(280, 360, (ctx) => {
      const tPts = superellipsePts(140, 184, 84, 134, 2.05, 2.65, 0.08, 0.0, 0.008);
      tracePoly(ctx, tPts);
      ctx.fillStyle = "#d97a28";
      ctx.fill();
      ctx.save();
      tracePoly(ctx, tPts);
      ctx.clip();
      ctx.fillStyle = "#a65a1a";
      ctx.fillRect(40, 40, 64, 290);
      ctx.fillStyle = "#e8e38c";
      ctx.fillRect(50, 210, 180, 22);
      ctx.fillRect(92, 60, 20, 150);
      ctx.fillRect(168, 60, 20, 150);
      ctx.fillStyle = "#e8e2d6";
      ctx.beginPath();
      ctx.moveTo(112, 54);
      ctx.lineTo(140, 96);
      ctx.lineTo(168, 54);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      taperedStroke(ctx, tPts, 10);
    }).t;
    this.torsoGroup.add(makeLayerPlane(0.56, 0.72, torsoTex, 0, 0.4, 0.34));

    const clipTex = makeTex(180, 220, (ctx) => {
      ctx.fillStyle = "#9c7042";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(28, 24, 128, 172, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4efe6";
      ctx.fillRect(44, 48, 96, 130);
      ctx.strokeStyle = "#8a94a0";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(56, 76); ctx.lineTo(124, 76);
      ctx.moveTo(56, 102); ctx.lineTo(124, 102);
      ctx.moveTo(56, 128); ctx.lineTo(106, 128);
      ctx.stroke();
      ctx.fillStyle = "#7a828a";
      ctx.fillRect(64, 18, 52, 24);
    }).t;
    this.clipboardMesh = makeLayerPlane(0.26, 0.32, clipTex, 0.004, 0.4);
    this.clipboardMesh.position.set(0.05, 0.04, 0.004);
    this.rightArm.wrist.add(this.clipboardMesh);

    const hatTex = makeTex(340, 200, (ctx) => {
      const domePts: P2[] = [];
      for (let i = 0; i <= 40; i++) {
        const ang = Math.PI + (i / 40) * Math.PI;
        const ct = Math.cos(ang);
        const st = Math.sin(ang);
        const ax = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / 1.85);
        const ay = Math.sign(st) * Math.pow(Math.abs(st), 2 / 1.85);
        domePts.push([160 + 116 * ax, 124 + 68 * ay]);
      }
      tracePoly(ctx, domePts);
      ctx.fillStyle = "#e8b838";
      ctx.fill();
      taperedStroke(ctx, domePts, 10, -2.2);

      const brimPts = superellipsePts(228, 128, 70, 16, 2.0, 2.2, 0.0, 0.12, 0.005, 48);
      tracePoly(ctx, brimPts);
      ctx.fillStyle = "#c99824";
      ctx.fill();
      taperedStroke(ctx, brimPts, 9, -2.2);
    }).t;
    this.hatGroup.add(makeLayerPlane(0.62, 0.36, hatTex, 0, 0.4, 0.04));
  }

  protected poseArms(t: number, ph: number, opts: CastPoseOpts) {
    // Right arm holds clipboard up at chest/side using "grip" hand pose
    this.rightArm.shoulder.rotation.z = 0.24 + (opts.walking ? 0.04 * Math.sin(ph) : 0);
    this.rightArm.elbow.rotation.z = 1.15;
    this.rightArm.wrist.rotation.z = -0.35;
    this.clipboardMesh.position.z = opts.facing === "left34" ? 0.008 : 0.004;
    setArmHandPose(this.rightArm, "grip");

    if (opts.walking) {
      this.leftArm.shoulder.rotation.z = -0.22 - Math.sin(ph) * 0.20;
      this.leftArm.elbow.rotation.z = -0.25 + Math.cos(ph) * 0.12;
      setArmHandPose(this.leftArm, "open");
    } else if (opts.pointing) {
      this.leftArm.shoulder.rotation.z = -0.42 - 0.06 * Math.sin(t * 3);
      this.leftArm.elbow.rotation.z = -0.38;
      setArmHandPose(this.leftArm, opts.expr === "grin" ? "palmUp" : "point");
    } else if (opts.expr === "shock") {
      this.leftArm.shoulder.rotation.z = -0.58;
      this.leftArm.elbow.rotation.z = -0.52;
      setArmHandPose(this.leftArm, "wave");
    } else {
      this.leftArm.shoulder.rotation.z = -0.20;
      this.leftArm.elbow.rotation.z = -0.22;
      setArmHandPose(this.leftArm, "open");
    }
  }
}

/**
 * Airport Boss Rig (variant "A" | "B") with Peer Asymmetry:
 * - Distinct head heights (A = 0.565, B = 0.515), distinct executive hair vs. fedora, +6 f pose offset on B
 * - 2-bone arms + 6-pose hand sprite bank + opposite 3/4 facing toward peer
 */
export class BossRig extends BaseCartoonRig {
  constructor(variant: "A" | "B" = "A") {
    super(variant === "A" ? 0.565 : 0.515, 0.35);

    const isA = variant === "A";
    this.poseFrameOffset = isA ? 0 : 6; // +6 f peer asymmetry offset

    const suitLit = isA ? "#28364d" : "#353742";
    const suitShade = isA ? "#1b2436" : "#23242e";
    const tieColor = isA ? "#b8353b" : "#c99632";

    const torsoTex = makeTex(280, 360, (ctx) => {
      const tPts = superellipsePts(140, 184, 86, 134, 2.02, 2.65, 0.07, 0.0, 0.008);
      tracePoly(ctx, tPts);
      ctx.fillStyle = suitLit;
      ctx.fill();
      ctx.save();
      tracePoly(ctx, tPts);
      ctx.clip();
      ctx.fillStyle = suitShade;
      ctx.fillRect(40, 40, 64, 290);
      ctx.fillStyle = "#f2eee6";
      ctx.beginPath();
      ctx.moveTo(108, 52);
      ctx.lineTo(140, 136);
      ctx.lineTo(172, 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = tieColor;
      ctx.beginPath();
      ctx.moveTo(132, 66);
      ctx.lineTo(148, 66);
      ctx.lineTo(152, 162);
      ctx.lineTo(140, 184);
      ctx.lineTo(128, 162);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(140, 206, 5, 0, Math.PI * 2);
      ctx.arc(140, 240, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      taperedStroke(ctx, tPts, 10);
    }).t;
    this.torsoGroup.add(makeLayerPlane(0.56, 0.72, torsoTex, 0, 0.4, 0.34));

    const headTopTex = makeTex(340, 200, (ctx) => {
      if (isA) {
        const hairPts = superellipsePts(174, 114, 114, 54, 1.65, 2.4, -0.1, 0.14, 0.015, 56);
        tracePoly(ctx, hairPts);
        ctx.fillStyle = "#2e2432";
        ctx.fill();
        taperedStroke(ctx, hairPts, 9, -2.2);
      } else {
        const crownPts = superellipsePts(164, 92, 86, 52, 1.55, 2.5, -0.08, 0.05, 0.008, 48);
        tracePoly(ctx, crownPts);
        ctx.fillStyle = "#3a3648";
        ctx.fill();
        taperedStroke(ctx, crownPts, 9, -2.2);
        ctx.fillStyle = "#b88c32";
        ctx.fillRect(88, 112, 152, 14);
        const brimPts = superellipsePts(196, 132, 118, 18, 2.0, 2.2, 0.0, 0.1, 0.005, 48);
        tracePoly(ctx, brimPts);
        ctx.fillStyle = "#2b2736";
        ctx.fill();
        taperedStroke(ctx, brimPts, 9, -2.2);
      }
    }).t;
    this.hatGroup.add(makeLayerPlane(0.62, 0.36, headTopTex, 0, 0.4, 0.04));
  }

  protected poseArms(t: number, ph: number, opts: CastPoseOpts) {
    const isLaughing = Boolean(opts.laughing || opts.expr === "laugh");
    const dir = opts.facing === "left34" ? -1 : 1;

    if (opts.walking) {
      this.leftArm.shoulder.rotation.z = -0.20 - Math.sin(ph) * 0.22;
      this.leftArm.elbow.rotation.z = -0.20;
      this.rightArm.shoulder.rotation.z = 0.20 - Math.sin(ph) * 0.22;
      this.rightArm.elbow.rotation.z = 0.20;
      setArmHandPose(this.leftArm, "open");
      setArmHandPose(this.rightArm, "open");
    } else if (opts.pointing && isLaughing) {
      // Dynamic peer-to-peer pointing + laughing gesture
      if (dir > 0) {
        this.rightArm.shoulder.rotation.z = 0.86 + Math.sin(t * 9) * 0.14;
        this.rightArm.elbow.rotation.z = 0.32;
        this.leftArm.shoulder.rotation.z = -0.34 - Math.cos(t * 11) * 0.12;
        this.leftArm.elbow.rotation.z = -0.68;
        setArmHandPose(this.rightArm, "point");
        setArmHandPose(this.leftArm, "fist");
      } else {
        this.leftArm.shoulder.rotation.z = -0.86 - Math.sin(t * 9) * 0.14;
        this.leftArm.elbow.rotation.z = -0.32;
        this.rightArm.shoulder.rotation.z = 0.34 + Math.cos(t * 11) * 0.12;
        this.rightArm.elbow.rotation.z = 0.68;
        setArmHandPose(this.leftArm, "point");
        setArmHandPose(this.rightArm, "fist");
      }
    } else if (isLaughing) {
      this.leftArm.shoulder.rotation.z = -0.52 - Math.sin(t * 10) * 0.16;
      this.leftArm.elbow.rotation.z = -0.48;
      this.rightArm.shoulder.rotation.z = 0.56 + Math.cos(t * 10) * 0.16;
      this.rightArm.elbow.rotation.z = 0.52;
      setArmHandPose(this.leftArm, "palmUp");
      setArmHandPose(this.rightArm, "wave");
    } else if (opts.pointing) {
      this.leftArm.shoulder.rotation.z = dir < 0 ? -0.78 - 0.08 * Math.sin(t * 3) : -0.22;
      this.leftArm.elbow.rotation.z = dir < 0 ? -0.25 : -0.35;
      this.rightArm.shoulder.rotation.z = dir > 0 ? 0.78 + 0.08 * Math.sin(t * 3) : 0.22;
      this.rightArm.elbow.rotation.z = dir > 0 ? 0.25 : 0.35;
      setArmHandPose(this.leftArm, dir < 0 ? "point" : "open");
      setArmHandPose(this.rightArm, dir > 0 ? "point" : "open");
    } else {
      this.leftArm.shoulder.rotation.z = -0.18;
      this.leftArm.elbow.rotation.z = -0.24;
      this.rightArm.shoulder.rotation.z = 0.18;
      this.rightArm.elbow.rotation.z = 0.24;
      setArmHandPose(this.leftArm, "open");
      setArmHandPose(this.rightArm, "open");
    }
  }
}
