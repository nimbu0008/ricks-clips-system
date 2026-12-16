// RicksProceduralCharacter.js
// Assembles the procedurally generated Ricks Clips character parts into a
// jointed THREE.Group hierarchy. Parts + rig_manifest.json are produced by
// scripts/build_ricks_character_rig.py.
import * as THREE from './three.module.js';

export class RicksProceduralCharacter {
  constructor(manifestUrl = '../assets/ricks_character/rig_manifest.json') {
    this.manifestUrl = manifestUrl;
    this.root = new THREE.Group();
    this.root.name = 'CharacterRoot';
    this.parts = {};
    this.bones = {};
    this.ready = false;
  }

  async load() {
    const res = await fetch(this.manifestUrl);
    this.manifest = await res.json();
    const base = this.manifestUrl.replace(/rig_manifest\.json$/, '');
    // bone hierarchy
    const boneNames = this.manifest.bones;
    for (const name of boneNames) {
      const g = new THREE.Group();
      g.name = name;
      this.bones[name] = g;
    }
    // parent chain
    const parents = {
      root: null, pelvis: 'root', spine: 'pelvis', neck: 'spine', head: 'neck',
      l_upper_arm: 'spine', l_forearm: 'l_upper_arm', l_hand: 'l_forearm',
      r_upper_arm: 'spine', r_forearm: 'r_upper_arm', r_hand: 'r_forearm',
      l_thigh: 'pelvis', l_shin: 'l_thigh', l_foot: 'l_shin',
      r_thigh: 'pelvis', r_shin: 'r_thigh', r_foot: 'r_shin',
    };
    for (const [child, parent] of Object.entries(parents)) {
      if (parent) this.bones[parent].add(this.bones[child]);
    }
    this.root.add(this.bones.root);

    // load textures
    const loader = new THREE.TextureLoader();
    const loadTex = (file) => new Promise((resolve) => {
      loader.load(base + file, (t) => { t.colorSpace = THREE.SRGBColorSpace; resolve(t); },
        undefined, () => resolve(null));
    });

    for (const part of this.manifest.parts) {
      const tex = await loadTex(part.file);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
      // plane sized to texture aspect; default 1x1, scale by manifest if present
      const geo = new THREE.PlaneGeometry(1, 1);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = part.name;
      this.parts[part.name] = mesh;
    }

    // assemble meshes into bones (offsets in local space)
    const attach = (boneName, partName, offset = [0, 0, 0]) => {
      const mesh = this.parts[partName];
      if (!mesh || !this.bones[boneName]) return;
      mesh.position.set(offset[0], offset[1], offset[2]);
      this.bones[boneName].add(mesh);
    };

    attach('head', 'head', [0, 0.15, 0.01]);
    attach('spine', 'torso', [0, 0, 0.002]);
    attach('l_upper_arm', 'upper_arm', [0, -0.4, -0.004]);
    attach('l_forearm', 'forearm', [0, -0.4, -0.004]);
    attach('r_upper_arm', 'upper_arm', [0, -0.4, -0.004]);
    attach('r_forearm', 'forearm', [0, -0.4, -0.004]);
    attach('l_thigh', 'thigh', [0, -0.5, -0.002]);
    attach('l_shin', 'shin', [0, -0.5, -0.002]);
    attach('r_thigh', 'thigh', [0, -0.5, -0.002]);
    attach('r_shin', 'shin', [0, -0.5, -0.002]);
    attach('l_hand', 'hand_open', [0, -0.05, 0.006]);
    attach('r_hand', 'hand_open', [0, -0.05, 0.006]);

    // prop socket marker on right hand
    const socket = new THREE.Group();
    socket.name = 'PropSocket';
    this.bones.r_hand.add(socket);
    this.propSocket = socket;

    this.ready = true;
    return this.root;
  }

  setPose(poseName) {
    // placeholder: apply a named pose by rotating bones; extend as needed
    if (!this.ready) return;
    // reset
    for (const b of Object.values(this.bones)) b.rotation.set(0, 0, 0);
    if (poseName === 'Pose2_Bend90') {
      this.bones.l_forearm.rotation.z = Math.PI / 2;
      this.bones.r_forearm.rotation.z = -Math.PI / 2;
      this.bones.l_shin.rotation.z = Math.PI / 2;
      this.bones.r_shin.rotation.z = -Math.PI / 2;
    } else if (poseName === 'Pose4_Reach') {
      this.bones.r_upper_arm.rotation.z = -Math.PI / 3;
      this.bones.r_forearm.rotation.z = -Math.PI / 4;
    }
  }
}

export default RicksProceduralCharacter;
