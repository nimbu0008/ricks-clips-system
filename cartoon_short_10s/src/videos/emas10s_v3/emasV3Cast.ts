import * as THREE from "three";
import { NOINK } from "../demo10s/ink";
import { blobMaterial } from "../demo10s/cardshade";
import wordsData from "../../../audio/words_emas10s_v3.json";
import { createCharacterCardMaterial, updateCharacterRimLight } from "../emas41s/v2Cardshade";
import {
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
  drawMouthShape,
  visemeAtFrame,
} from "../emas41s/emas41Toon";

const PLUM_INK = "#2c1638";

export { updateCharacterRimLight };
export type Facing = "right34" | "left34" | "front";
export type Expr = "neutral" | "grin";

export type CastPoseOpts = {
  x: number;
  z: number;
  walking: boolean;
  pointing: boolean;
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

const makeCrispHeadTex = (asym: number) => {
  const { t } = makeTex(340, 320, (ctx) => {
    const hPts = superellipsePts(170, 165, 130, 121, 1.70, 2.26, -0.125, asym, 0.01);
    tracePoly(ctx, hPts);
    ctx.fillStyle = "#fef9f6";
    ctx.fill();
    ctx.save();
    tracePoly(ctx, hPts);
    ctx.clip();
    const litX = asym > 0 ? 210 : asym < 0 ? 130 : 185;
    const grad = ctx.createRadialGradient(litX, 132, 35, 170, 165, 142);
    grad.addColorStop(0.58, "rgba(232,226,242,0)");
    grad.addColorStop(0.82, "rgba(232,226,242,0.92)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 340, 320);
    ctx.restore();
    // Crisp uniform dark plum contour (~4.6% of 260 px head width) for razor-sharp chin/head silhouette
    tracePoly(ctx, hPts);
    ctx.strokeStyle = PLUM_INK;
    ctx.lineWidth = 12;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  });
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
};

/** Stylized 2D cartoon hands/gloves (6 poses) anchored at (56, 56) wrist center. */
const createStylizedHandBank = (mirrorX = false): Record<HandPose, THREE.CanvasTexture> => {
  const poses: HandPose[] = ["open", "point", "fist", "grip", "palmUp", "wave"];
  const bank = {} as Record<HandPose, THREE.CanvasTexture>;

  for (const pose of poses) {
    const { t } = makeTex(112, 112, (ctx) => {
      ctx.save();
      if (mirrorX) {
        ctx.translate(112, 0);
        ctx.scale(-1, 1);
      }
      ctx.strokeStyle = PLUM_INK;
      ctx.fillStyle = "#fef9f6";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = 8.5;

      const drawPill = (x: number, y: number, rx: number, ry: number, rot = 0) => {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };

      if (pose === "fist") {
        drawPill(56, 56, 19, 17, 0);
        ctx.beginPath();
        ctx.moveTo(44, 48);
        ctx.lineTo(66, 48);
        ctx.stroke();
      } else if (pose === "grip") {
        drawPill(56, 56, 18, 17, 0);
        drawPill(44, 43, 9, 6, -0.4);
        ctx.beginPath();
        ctx.moveTo(62, 46);
        ctx.lineTo(70, 56);
        ctx.lineTo(62, 66);
        ctx.stroke();
      } else if (pose === "point") {
        drawPill(78, 44, 18, 7, -0.25);
        drawPill(54, 56, 17, 15, 0);
        drawPill(48, 42, 8, 5.5, -0.5);
      } else if (pose === "palmUp") {
        drawPill(56, 58, 18, 13, -0.15);
        drawPill(76, 50, 11, 5.5, -0.3);
        drawPill(72, 40, 10, 5, -0.5);
      } else if (pose === "wave") {
        drawPill(56, 62, 17, 15, 0);
        for (const [fx, fy, ang] of [
          [37, 36, -0.45],
          [49, 29, -0.15],
          [63, 29, 0.15],
          [75, 36, 0.45],
        ] as [number, number, number][]) {
          drawPill(fx, fy, 5.5, 12, ang);
        }
      } else {
        drawPill(56, 56, 16, 15, 0);
        drawPill(75, 44, 11, 5.5, -0.35);
        drawPill(77, 56, 12, 5.5, 0.05);
        drawPill(72, 68, 10, 5.5, 0.4);
        drawPill(48, 40, 9, 5.5, -0.65);
      }
      ctx.restore();
    });
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    bank[pose] = t;
  }
  return bank;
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

  // Substantial upper arm (18.5 px plum-inked sleeve/limb + rounded elbow joint cap)
  const upperTex = makeTex(96, 150, (ctx) => {
    taperedCurveLimb(ctx, [48 - sgn * 10, 14], [48 + sgn * 12, 74], [48 + sgn * 18, 134], 18.5);
    ctx.strokeStyle = "#e8e2d6";
    ctx.lineWidth = 8.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(48 - sgn * 10, 16);
    ctx.quadraticCurveTo(48 + sgn * 12, 74, 48 + sgn * 18, 132);
    ctx.stroke();
    ctx.fillStyle = PLUM_INK;
    ctx.beginPath();
    ctx.arc(48 + sgn * 18, 134, 9.5, 0, Math.PI * 2);
    ctx.fill();
  }).t;
  shoulder.add(makeLayerPlane(0.20, 0.30, upperTex, 0, 0.4, -0.13));

  // Elbow pivot -> forearm (16.5 px plum-inked forearm + inner highlight)
  const elbow = new THREE.Group();
  elbow.position.set(sgn * 0.0375, -0.248, 0.001);
  const foreTex = makeTex(96, 150, (ctx) => {
    ctx.fillStyle = PLUM_INK;
    ctx.beginPath();
    ctx.arc(48, 11, 9.5, 0, Math.PI * 2);
    ctx.fill();
    taperedCurveLimb(ctx, [48, 11], [48 + sgn * 8, 74], [48 + sgn * 4, 134], 16.5);
    ctx.strokeStyle = "#fef9f6";
    ctx.lineWidth = 6.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(48, 15);
    ctx.quadraticCurveTo(48 + sgn * 8, 74, 48 + sgn * 4, 132);
    ctx.stroke();
  }).t;
  elbow.add(makeLayerPlane(0.20, 0.28, foreTex, 0, 0.4, -0.12));

  // Wrist pivot -> stylized 6-pose 2D hand/glove anchored directly at wrist endpoint
  const wrist = new THREE.Group();
  wrist.position.set(sgn * 0.00833, -0.2301, 0.002);
  const handBank = createStylizedHandBank(mirrorHand);
  const handMesh = makeLayerPlane(0.19, 0.19, handBank.open, 0.002, 0.35);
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
 * Airport Engineer Rig (emas10s_v3 — Agents 02 & 09 compliant):
 * - x=+-0.062, y=0.82 tucked legs, 1.6x thicker tapered stroke, grounded flat-soled shoes on y=0, zero X-legs
 * - superellipsePts(), 3.1x tapered plum ink #241726 on NOINK, createCharacterCardMaterial rim-light
 * - 2-bone bent arms + 6-pose hand sprites anchored to wrist, head-sized clipboard (0.38 x 0.46 m)
 * - 10-12 Hz mouth visemes driven by words_emas10s_v3.json, 3/4 facing (+-0.72 rad, zero crab-walking)
 */
export class EngineerRig {
  root = new THREE.Group();
  contactShadowMesh: THREE.Mesh;
  legsGroup = new THREE.Group();
  leftLegPivot = new THREE.Group();
  rightLegPivot = new THREE.Group();
  torsoGroup = new THREE.Group();
  leftArm: TwoBoneArm;
  rightArm: TwoBoneArm;
  clipboardMesh: THREE.Mesh;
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

  constructor() {
    this.contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      blobMaterial(makeBlobTex())
    );
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.02;
    this.contactShadowMesh.layers.set(NOINK);
    this.root.add(this.contactShadowMesh);

    // 1.6x thicker tapered legs (19.5) + flat-soled 3/4 shoes planted on y=0 (canvas y=342)
    const legDraw = (flip: number) =>
      makeTex(120, 350, (ctx) => {
        taperedCurveLimb(ctx, [60, 12], [60 + flip * 16, 170], [60, 324], 19.5);
        ctx.fillStyle = PLUM_INK;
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

    // Torso: high-vis orange safety vest (#ff7b29 lit / #b85218 shade) + reflective stripes
    this.torsoGroup.position.set(0, 0.68, 0.002);
    const torsoTex = makeTex(280, 360, (ctx) => {
      const tPts = superellipsePts(140, 184, 84, 134, 2.05, 2.65, 0.08, 0.0, 0.008);
      tracePoly(ctx, tPts);
      ctx.fillStyle = "#ff7b29";
      ctx.fill();
      ctx.save();
      tracePoly(ctx, tPts);
      ctx.clip();
      ctx.fillStyle = "#b85218";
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

    // 2-bone arms + 6-pose hand sprites anchored to wrist
    this.leftArm = createTwoBoneArm("L", true);
    this.rightArm = createTwoBoneArm("R", false);

    // Head-sized clipboard (~0.38 x 0.46 m) clearly readable at chest/side
    const clipTex = makeTex(220, 260, (ctx) => {
      ctx.fillStyle = "#9c7042";
      ctx.strokeStyle = PLUM_INK;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.roundRect(24, 22, 172, 216, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f4efe6";
      ctx.fillRect(42, 48, 136, 172);
      ctx.strokeStyle = "#4d6078";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(58, 82); ctx.lineTo(162, 82);
      ctx.moveTo(58, 114); ctx.lineTo(162, 114);
      ctx.moveTo(58, 146); ctx.lineTo(140, 146);
      ctx.moveTo(58, 178); ctx.lineTo(120, 178);
      ctx.stroke();
      // EMAS blueprint schematic box
      ctx.strokeStyle = "#d97a28";
      ctx.lineWidth = 4;
      ctx.strokeRect(124, 154, 42, 44);
      // Metal clip
      ctx.fillStyle = "#7a828a";
      ctx.strokeStyle = PLUM_INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(76, 14, 68, 28, 6);
      ctx.fill();
      ctx.stroke();
    }).t;
    this.clipboardMesh = makeLayerPlane(0.38, 0.46, clipTex, 0.004, 0.4);
    this.clipboardMesh.position.set(0.08, 0.05, 0.004);
    this.rightArm.wrist.add(this.clipboardMesh);
    this.torsoGroup.add(this.leftArm.shoulder, this.rightArm.shoulder);

    // HeadGroup (seated into neck at y = 0.54; crisp NOINK plum chin contour, zero mipmap blur)
    this.headGroup.position.set(0, 0.54, 0.008);
    this.headTexR34 = makeCrispHeadTex(0.10);
    this.headTexL34 = makeCrispHeadTex(-0.10);
    this.headTexFront = makeCrispHeadTex(0.0);
    this.headBaseMesh = makeLayerPlane(0.62, 0.58, this.headTexR34, 0, 0.45, 0.24);
    this.headGroup.add(this.headBaseMesh);

    const ftex = makeTex(300, 260, () => {});
    ftex.t.minFilter = THREE.LinearFilter;
    ftex.t.generateMipmaps = false;
    this.faceTex = ftex.t;
    this.faceCtx = ftex.ctx;
    this.faceMesh = makeLayerPlane(0.50, 0.44, this.faceTex, 0.008, 0.1, 0.23);
    this.faceMesh.renderOrder = 3;
    const faceMat = this.faceMesh.material as THREE.MeshLambertMaterial;
    faceMat.polygonOffset = true;
    faceMat.polygonOffsetFactor = -2;
    this.headGroup.add(this.faceMesh);

    // Yellow hard hat strictly above eyebrows (y = 0.35)
    this.hatGroup.position.set(0, 0.35, 0.012);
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
    ctx.strokeStyle = PLUM_INK;
    ctx.fillStyle = PLUM_INK;
    ctx.lineCap = "round";

    const faceOffsetX = facing === "right34" ? 34 : facing === "left34" ? -34 : 0;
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
      ctx.fillStyle = PLUM_INK;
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
    } else {
      ctx.fillStyle = PLUM_INK;
      ctx.beginPath();
      ctx.ellipse(lx, ey + 2, 10 * lScale, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(rx, ey + 2, 10 * rScale, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(lx - 15, ey - 16);
      ctx.lineTo(lx + 14, ey - 14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 14, ey - 14);
      ctx.lineTo(rx + 15, ey - 16);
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

  pose(f: number, cam: THREE.Camera, opts: CastPoseOpts) {
    const t = f / 30;
    this.root.position.set(opts.x, 0, opts.z);

    // Yaw-only cylindrical billboarding + 3/4 facing (+-0.45 rad / +-26 deg, zero crab-walking)
    const dx = cam.position.x - opts.x;
    const dz = cam.position.z - opts.z;
    const camYaw = Math.atan2(dx, dz);
    const facingYaw = opts.facing === "right34" ? 0.45 : opts.facing === "left34" ? -0.45 : 0;
    this.root.rotation.set(0, camYaw + facingYaw, 0);

    if (opts.expr !== this.lastExpr) {
      this.lastExpr = opts.expr;
      this.swapBlinkUntil = f + 3;
      this.dipUntil = f + 3;
    }
    const dipAmt = f <= this.dipUntil ? -0.04 : 0;

    const breathe = 1 + 0.016 * Math.sin(t * 2.5) + dipAmt * 0.8;
    this.torsoGroup.scale.set(1 / Math.sqrt(breathe), breathe, 1);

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
    if (opts.walking) {
      const s = Math.sin(ph) * 0.25;
      this.leftLegPivot.rotation.z = Math.max(-0.28, Math.min(0.05, s - 0.09));
      this.rightLegPivot.rotation.z = Math.min(0.28, Math.max(-0.05, -s + 0.09));
      this.torsoGroup.position.y = 0.68 + Math.abs(Math.sin(ph)) * 0.036 + dipAmt;
      this.torsoGroup.rotation.z = opts.facing === "left34" ? 0.065 : opts.facing === "right34" ? -0.065 : 0;
      this.torsoGroup.rotation.x = 0.05;
    } else {
      this.leftLegPivot.rotation.z = 0;
      this.rightLegPivot.rotation.z = 0;
      this.torsoGroup.position.y = 0.68 + dipAmt;
      this.torsoGroup.rotation.z = opts.pointing ? (opts.facing === "right34" ? -0.04 : 0.04) : 0;
      this.torsoGroup.rotation.x = opts.pointing ? 0.04 : 0;
    }

    // 2-bone bent arms + 6-pose hand sprites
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
      this.leftArm.shoulder.rotation.z = -0.44 - 0.06 * Math.sin(t * 3);
      this.leftArm.elbow.rotation.z = -0.38;
      setArmHandPose(this.leftArm, opts.expr === "grin" ? "palmUp" : "point");
    } else {
      this.leftArm.shoulder.rotation.z = -0.20;
      this.leftArm.elbow.rotation.z = -0.22;
      setArmHandPose(this.leftArm, "open");
    }

    const tHead = Math.max(0, t - 1 / 30);
    this.headGroup.rotation.z = 0.03 * Math.sin(tHead * 2.5);

    const tHat = Math.max(0, t - 3 / 30);
    this.hatGroup.scale.x = opts.facing === "left34" ? -1 : 1;
    this.hatGroup.position.x = opts.facing === "right34" ? 0.04 : opts.facing === "left34" ? -0.04 : 0;
    this.hatGroup.position.y = 0.35 + 0.006 * Math.sin(tHat * 2.5);
    this.hatGroup.rotation.z = 0.02 * Math.cos(tHat * 2.5);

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

    const periodicFrame = f % 54;
    let blinkState: 0 | 1 | 2 = 0;
    if (periodicFrame < 4) {
      blinkState = periodicFrame === 1 || periodicFrame === 2 ? 2 : 1;
    } else if (f <= this.swapBlinkUntil) {
      const sf = this.swapBlinkUntil - f;
      blinkState = sf === 1 || sf === 2 ? 2 : 1;
    }

    const mouth = visemeAtFrame(f, opts.expr, WORDS, 0);
    this.drawFace(opts.expr, blinkState, opts.facing, mouth);
    updateCharacterRimLight(this.root, opts.lightDir3D ?? DEFAULT_LIGHT_DIR, cam);
  }
}
