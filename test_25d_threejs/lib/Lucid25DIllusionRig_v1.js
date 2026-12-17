import * as THREE from './three.module.js';

/**
 * LUCID 2.5D ILLUSION CHARACTER RIG (Three.js)
 * - ZERO THREE.ExtrudeGeometry (pure lightweight PlaneGeometry + grayscale depth displacementMap)
 * - Z-layer head parallax: hair_back (-0.04), head_blank (0), face_decal (+0.015), hair_front (+0.035)
 * - Shoulders & hips tucked behind torso (z = -0.02) with human joint clamps
 * - 2-Bone Analytical IK + PropSockets + alpha-tested customDepthMaterial cast shadows
 */
const DEFAULTS = {
  pixelsPerMeter: 780.0,
  displacementSegments: 24,
  displacementScaleTorso: 0.055,
  displacementScaleHead: 0.065,
  displacementScaleLimb: 0.032,
  clamps: {
    elbowMin: 0.0,
    elbowMax: THREE.MathUtils.degToRad(135),
    kneeMin: THREE.MathUtils.degToRad(-135),
    kneeMax: 0.0,
    shoulderMin: THREE.MathUtils.degToRad(-155),
    shoulderMax: THREE.MathUtils.degToRad(155),
    hipMin: THREE.MathUtils.degToRad(-110),
    hipMax: THREE.MathUtils.degToRad(95),
  },
};

function buildPlanePartMesh(width, height, colorTex, depthTex, dispScale, pivotShiftX, pivotShiftY, segs = 24) {
  const geo = new THREE.PlaneGeometry(width, height, depthTex ? segs : 1, depthTex ? segs : 1);
  geo.translate(pivotShiftX, pivotShiftY, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: colorTex,
    transparent: false,
    alphaTest: 0.45,
    roughness: 0.82,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  if (depthTex) {
    mat.displacementMap = depthTex;
    mat.displacementScale = dispScale;
  }

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: colorTex,
    alphaTest: 0.45,
  });
  return mesh;
}

export class Lucid25DIllusionRig {
  constructor(options = {}) {
    this.opts = { ...DEFAULTS, ...options };
    this.root = new THREE.Group();
    this.root.name = 'lucid_25d_character_root';
    this.bones = { root: this.root };
    this.sockets = {};
    this.expressionTextures = {};
    this.faceDecalMesh = null;
    this.upperArmLen = 0.26;
    this.forearmLen = 0.24;
  }

  async loadFromManifest(manifestUrl, partsBaseDir) {
    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error(`Failed to load manifest: ${manifestUrl}`);
    const manifest = await res.json();

    const ppm = manifest.pixels_per_meter || this.opts.pixelsPerMeter;
    const loader = new THREE.TextureLoader();

    const loadColor = async (filename) => {
      const tex = await loader.loadAsync(`${partsBaseDir}/${filename}`);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const loadDepth = async (filename) => {
      if (!filename) return null;
      return await loader.loadAsync(`${partsBaseDir}/${filename}`);
    };

    const parts = manifest.parts;
    const toMeters = (px) => px / ppm;
    const [masterW, masterH] = manifest.master_canvas_px || [1000, 1500];
    const feetY = parts.left_shin_boot ? parts.left_shin_boot.bbox_on_master[3] : masterH * 0.96;
    const masterToWorld = ([mx, my]) => [toMeters(mx - masterW / 2), toMeters(feetY - my)];

    for (const exprKey of ['face_neutral', 'face_angry', 'face_shocked', 'face_smiling']) {
      if (parts[exprKey]) this.expressionTextures[exprKey] = await loadColor(parts[exprKey].file);
    }

    // 1. TORSO (PlaneGeometry + Depth Map)
    const tCfg = parts.torso_v_taper;
    const tW = toMeters(tCfg.size_px[0]), tH = toMeters(tCfg.size_px[1]);
    const [tTex, tDepth] = await Promise.all([loadColor(tCfg.file), loadDepth(tCfg.depth_file)]);
    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'torso_v_taper';
    const [tWorldX, tWorldY] = masterToWorld(tCfg.pivot_master_px);
    torsoGroup.position.set(tWorldX, tWorldY, 0);
    torsoGroup.add(buildPlanePartMesh(
      tW, tH, tTex, tDepth, this.opts.displacementScaleTorso,
      (0.5 - tCfg.pivot_local_uv[0]) * tW,
      (0.5 - tCfg.pivot_local_uv[1]) * tH,
      this.opts.displacementSegments
    ));
    this.root.add(torsoGroup);
    this.bones.torso_v_taper = torsoGroup;

    // 2. HEAD + Z-LAYER PARALLAX STACK (hair_back -0.04, head 0, face +0.015, hair_front +0.035)
    const hCfg = parts.head_blank;
    const hW = toMeters(hCfg.size_px[0]), hH = toMeters(hCfg.size_px[1]);
    const [hTex, hDepth] = await Promise.all([loadColor(hCfg.file), loadDepth(hCfg.depth_file)]);
    const headGroup = new THREE.Group();
    headGroup.name = 'head_blank';
    const [hWorldX, hWorldY] = masterToWorld(hCfg.pivot_master_px);
    headGroup.position.set(hWorldX - tWorldX, hWorldY - tWorldY, 0.005);
    headGroup.add(buildPlanePartMesh(
      hW, hH, hTex, hDepth, this.opts.displacementScaleHead,
      (0.5 - hCfg.pivot_local_uv[0]) * hW,
      (0.5 - hCfg.pivot_local_uv[1]) * hH,
      this.opts.displacementSegments
    ));

    if (parts.hair_back) {
      const hb = parts.hair_back;
      const hbW = toMeters(hb.size_px[0]), hbH = toMeters(hb.size_px[1]);
      const [hbTex, hbDepth] = await Promise.all([loadColor(hb.file), loadDepth(hb.depth_file)]);
      const hbMesh = buildPlanePartMesh(
        hbW, hbH, hbTex, hbDepth, this.opts.displacementScaleLimb,
        (0.5 - hb.pivot_local_uv[0]) * hbW, (0.5 - hb.pivot_local_uv[1]) * hbH, 16
      );
      hbMesh.position.z = -0.04;
      headGroup.add(hbMesh);
    }

    if (this.expressionTextures.face_neutral && parts.face_neutral) {
      const fCfg = parts.face_neutral;
      const fW = toMeters(fCfg.size_px[0]), fH = toMeters(fCfg.size_px[1]);
      const fGeo = new THREE.PlaneGeometry(fW, fH);
      fGeo.translate((0.5 - fCfg.pivot_local_uv[0]) * fW, (0.5 - fCfg.pivot_local_uv[1]) * fH, 0);
      this.faceDecalMesh = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({
        map: this.expressionTextures.face_neutral,
        transparent: true,
        alphaTest: 0.15,
        depthWrite: false,
      }));
      this.faceDecalMesh.position.z = 0.015 + this.opts.displacementScaleHead;
      headGroup.add(this.faceDecalMesh);
    }

    if (parts.hair_front) {
      const hf = parts.hair_front;
      const hfW = toMeters(hf.size_px[0]), hfH = toMeters(hf.size_px[1]);
      const [hfTex, hfDepth] = await Promise.all([loadColor(hf.file), loadDepth(hf.depth_file)]);
      const hfMesh = buildPlanePartMesh(
        hfW, hfH, hfTex, hfDepth, this.opts.displacementScaleLimb,
        (0.5 - hf.pivot_local_uv[0]) * hfW, (0.5 - hf.pivot_local_uv[1]) * hfH, 16
      );
      hfMesh.position.z = 0.035 + this.opts.displacementScaleHead * 0.6;
      headGroup.add(hfMesh);
    }

    torsoGroup.add(headGroup);
    this.bones.head_blank = headGroup;

    // 3. HIERARCHICAL LIMBS (shoulders & hips tucked behind torso at z = -0.02)
    const buildLimb = async (name, parentGroup, zOffset, attachHandSocket = false) => {
      const cfg = parts[name];
      if (!cfg) return null;
      const lW = toMeters(cfg.size_px[0]), lH = toMeters(cfg.size_px[1]);
      const [tex, depth] = await Promise.all([loadColor(cfg.file), loadDepth(cfg.depth_file)]);
      const group = new THREE.Group();
      group.name = name;

      const [wx, wy] = masterToWorld(cfg.pivot_master_px);
      const parentWorldPos = new THREE.Vector3();
      parentGroup.updateWorldMatrix(true, false);
      parentGroup.getWorldPosition(parentWorldPos);

      group.position.set(wx - parentWorldPos.x, wy - parentWorldPos.y, zOffset);
      group.add(buildPlanePartMesh(
        lW, lH, tex, depth, this.opts.displacementScaleLimb,
        (0.5 - cfg.pivot_local_uv[0]) * lW,
        (0.5 - cfg.pivot_local_uv[1]) * lH,
        16
      ));
      parentGroup.add(group);
      this.bones[name] = group;

      if (attachHandSocket) {
        const socket = new THREE.Group();
        socket.name = `${name}_socket`;
        socket.position.set(0, -lH * 0.82, 0.02);
        group.add(socket);
        this.sockets[name] = socket;
      }
      return { group, length: lH, worldPivot: [wx, wy] };
    };

    const lUpper = await buildLimb('left_upper_arm', torsoGroup, -0.02);
    const lFore = await buildLimb('left_forearm_hand', lUpper.group, 0.005, true);
    const rUpper = await buildLimb('right_upper_arm', torsoGroup, -0.02);
    const rFore = await buildLimb('right_forearm_hand', rUpper.group, 0.005, true);

    if (lUpper && lFore) {
      this.upperArmLen = Math.hypot(
        lFore.worldPivot[0] - lUpper.worldPivot[0],
        lFore.worldPivot[1] - lUpper.worldPivot[1]
      );
      this.forearmLen = lFore.length * 0.80;
    }

    const lThigh = await buildLimb('left_thigh', torsoGroup, -0.022);
    await buildLimb('left_shin_boot', lThigh.group, 0.004);
    const rThigh = await buildLimb('right_thigh', torsoGroup, -0.022);
    await buildLimb('right_shin_boot', rThigh.group, 0.004);

    return this;
  }

  setExpression(exprKey) {
    const tex = this.expressionTextures[exprKey];
    if (tex && this.faceDecalMesh) {
      this.faceDecalMesh.material.map = tex;
      this.faceDecalMesh.material.needsUpdate = true;
    }
  }

  setJointAngle(boneName, zRad, xRad = 0, yRad = 0) {
    const b = this.bones[boneName];
    if (!b) return;
    const c = this.opts.clamps;
    let clampedZ = zRad;
    if (boneName.includes('forearm')) clampedZ = THREE.MathUtils.clamp(zRad, -c.elbowMax, c.elbowMax);
    else if (boneName.includes('upper_arm')) clampedZ = THREE.MathUtils.clamp(zRad, c.shoulderMin, c.shoulderMax);
    else if (boneName.includes('shin')) clampedZ = THREE.MathUtils.clamp(zRad, c.kneeMin, c.kneeMax);
    else if (boneName.includes('thigh')) clampedZ = THREE.MathUtils.clamp(zRad, c.hipMin, c.hipMax);
    b.rotation.set(xRad, yRad, clampedZ);
  }

  reachHandToWorldPoint(side, worldTarget, bendSign = 1) {
    const upper = this.bones[`${side}_upper_arm`];
    const lower = this.bones[`${side}_forearm_hand`];
    if (!upper || !lower || !upper.parent) return;

    upper.parent.updateWorldMatrix(true, false);
    const localTarget = upper.parent.worldToLocal(worldTarget.clone());
    const dx = localTarget.x - upper.position.x;
    const dy = localTarget.y - upper.position.y;

    const L1 = this.upperArmLen;
    const L2 = this.forearmLen;
    const dist = THREE.MathUtils.clamp(Math.hypot(dx, dy), Math.abs(L1 - L2) + 0.005, L1 + L2 - 0.005);

    const cosElbow = THREE.MathUtils.clamp((dist * dist - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
    const elbowAngle = bendSign * Math.acos(cosElbow);
    const cosShoulder = THREE.MathUtils.clamp((dist * dist + L1 * L1 - L2 * L2) / (2 * L1 * dist), -1, 1);
    const shoulderAngle = Math.atan2(dy, dx) + Math.PI / 2 - bendSign * Math.acos(cosShoulder);

    this.setJointAngle(`${side}_upper_arm`, shoulderAngle);
    this.setJointAngle(`${side}_forearm_hand`, elbowAngle);
  }

  faceCameraCylindrical(camera, lerpAlpha = 0.15) {
    const camPos = new THREE.Vector3();
    const charPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);
    this.root.getWorldPosition(charPos);
    const targetYaw = Math.atan2(camPos.x - charPos.x, camPos.z - charPos.z);
    let diff = targetYaw - this.root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.root.rotation.y += diff * lerpAlpha;
  }

  attachPropToHand(side, propObject3D) {
    const socket = this.sockets[`${side}_forearm_hand`];
    if (socket) socket.add(propObject3D);
  }
}
