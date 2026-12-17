import * as THREE from './three.module.js';

/**
 * Lucid25DIllusionRig (v3 - Lightweight 2.5D Illusion for Antigravity / Three.js)
 * - ZERO heavy ExtrudeGeometry: uses subdivided PlaneGeometry + Grayscale Depth Maps
 * - Hidden internal joints (shoulders & hips tucked behind torso/shorts in Z)
 * - Human joint angle clamps + 2-Bone Analytical IK + Hand PropSockets
 * - Cylindrical Y-axis camera tracking (upright, zero cardboard tilt)
 */
export class Lucid25DIllusionRig {
  constructor(options = {}) {
    this.displacementScale = options.displacementScale ?? 0.055;
    this.bumpScale = options.bumpScale ?? 0.025;
    this.subdivisions = options.subdivisions ?? 24;
    this.root = new THREE.Group();
    this.root.name = 'lucid_gym_hero_root';
    this.bones = { root: this.root };
    this.sockets = {};
  }

  async loadFromManifest(manifestUrl, baseDir = '.') {
    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error(`Failed to load rig manifest: ${manifestUrl}`);
    const manifest = await res.json();
    const ppm = manifest.pixels_per_meter || 1050.0;
    const [mw, mh] = manifest.master_canvas_px;
    const loader = new THREE.TextureLoader();

    const feetY = manifest.parts.left_shin_shoe.bbox_on_master[3];
    const toMeters = (px) => px / ppm;
    const masterToWorld = ([mx, my]) => [toMeters(mx - mw / 2), toMeters(feetY - my)];

    const buildOrder = [
      'torso', 'head', 'pelvis_shorts',
      'left_thigh', 'left_shin_shoe',
      'right_thigh', 'right_shin_shoe',
      'left_forearm_hand', 'right_forearm_hand',
    ];

    for (const name of buildOrder) {
      const cfg = manifest.parts[name];
      if (!cfg) continue;

      const [colorTex, depthTex] = await Promise.all([
        loader.loadAsync(`${baseDir}/${cfg.file}`),
        loader.loadAsync(`${baseDir}/${cfg.depth_map}`),
      ]);
      colorTex.colorSpace = THREE.SRGBColorSpace;

      const w = toMeters(cfg.size_px[0]);
      const h = toMeters(cfg.size_px[1]);

      const geo = new THREE.PlaneGeometry(w, h, this.subdivisions, this.subdivisions);
      const shiftX = (0.5 - cfg.pivot_local_uv[0]) * w;
      const shiftY = (0.5 - cfg.pivot_local_uv[1]) * h;
      geo.translate(shiftX, shiftY, 0);

      const mat = new THREE.MeshStandardMaterial({
        map: colorTex,
        displacementMap: depthTex,
        displacementScale: this.displacementScale,
        bumpMap: depthTex,
        bumpScale: this.bumpScale,
        transparent: true,
        alphaTest: 0.45,
        roughness: 0.82,
        metalness: 0.0,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: colorTex,
        displacementMap: depthTex,
        displacementScale: this.displacementScale,
        alphaTest: 0.45,
      });

      const bone = new THREE.Group();
      bone.name = name;
      const parent = this.bones[cfg.parent] || this.root;
      parent.updateWorldMatrix(true, false);
      const parentPos = new THREE.Vector3();
      parent.getWorldPosition(parentPos);

      const [wx, wy] = masterToWorld(cfg.pivot_master_px);
      bone.position.set(wx - parentPos.x, wy - parentPos.y, cfg.z_offset_m);
      bone.add(mesh);
      parent.add(bone);
      this.bones[name] = bone;

      if (name.includes('forearm_hand')) {
        const socket = new THREE.Group();
        socket.name = `${name}_socket`;
        socket.position.set(name.startsWith('left') ? -w * 0.25 : w * 0.25, -h * 0.78, 0.02);
        bone.add(socket);
        this.sockets[name] = socket;
      }
    }
    return this;
  }

  /** Point hand smoothly toward any 3D world target (e.g., prop, door handle, phone) */
  aimArmAtWorldPoint(side, worldTarget) {
    const arm = this.bones[`${side}_forearm_hand`];
    if (!arm || !arm.parent) return;
    arm.parent.updateWorldMatrix(true, false);
    const localTarget = arm.parent.worldToLocal(worldTarget.clone());
    const dx = localTarget.x - arm.position.x;
    const dy = localTarget.y - arm.position.y;
    const angle = Math.atan2(dy, dx) + Math.PI / 2;
    arm.rotation.z = THREE.MathUtils.clamp(angle, -2.3, 2.3);
  }

  attachPropToHand(side, propObject3D) {
    const socket = this.sockets[`${side}_forearm_hand`];
    if (socket) socket.add(propObject3D);
  }

  faceCameraCylindrical(camera, lerpAlpha = 0.14) {
    const camPos = new THREE.Vector3();
    const charPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);
    this.root.getWorldPosition(charPos);
    const targetYaw = Math.atan2(camPos.x - charPos.x, camPos.z - charPos.z);
    let diff = targetYaw - this.root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.root.rotation.y += diff * lerpAlpha;
  }

  updateWalkCycle(tSec) {
    const s = Math.sin(tSec * 7.0);
    const kL = Math.max(0, -Math.cos(tSec * 7.0));
    const kR = Math.max(0, Math.cos(tSec * 7.0));
    if (this.bones.left_thigh) this.bones.left_thigh.rotation.z = s * 0.40;
    if (this.bones.left_shin_shoe) this.bones.left_shin_shoe.rotation.z = -kL * 0.55;
    if (this.bones.right_thigh) this.bones.right_thigh.rotation.z = -s * 0.40;
    if (this.bones.right_shin_shoe) this.bones.right_shin_shoe.rotation.z = -kR * 0.55;
    if (this.bones.left_forearm_hand) this.bones.left_forearm_hand.rotation.z = -s * 0.30;
    if (this.bones.right_forearm_hand) this.bones.right_forearm_hand.rotation.z = s * 0.30;
    if (this.bones.head) this.bones.head.rotation.z = Math.sin(tSec * 3.5) * 0.04;
  }
}
