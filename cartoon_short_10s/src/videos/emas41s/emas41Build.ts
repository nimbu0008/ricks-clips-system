import * as THREE from "three";
import { twoTone } from "../demo10s/shade";
import { rep, roofHD } from "../demo10s/paint";
import { NOINK } from "../demo10s/ink";
import {
  apronConcreteTex,
  barrierTex,
  chainLinkTex,
  cliffRockTex,
  coastalHillTex,
  compressorTex,
  corrugatedMetalTex,
  emasBlockTex,
  foamBurstCardTex,
  hangarInteriorTex,
  hangarSignTex,
  hazardStripeTex,
  icyRunwayTex,
  jetFuselageTex,
  jetNoseTex,
  jetTailTex,
  jetWingTex,
  oceanWaveTex,
  rainCardTex,
  runwayTarmacTex,
  skylineTowerTex,
  surfFoamTex,
  taxiwaySignTex,
  towerShaftTex,
  windsockTex,
} from "./emas41Paint";

export type BeaconLight = { pos: THREE.Vector3; color: THREE.Color; radius: number };

const lam = (color: number, map?: THREE.Texture) =>
  twoTone(new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, ...(map ? { map } : {}) }));

const phong = (color: number, map: THREE.Texture, shininess = 42, opacity = 1) =>
  twoTone(
    new THREE.MeshPhongMaterial({
      color,
      map,
      shininess,
      specular: new THREE.Color(0x88b4d8),
      ...(opacity < 1 ? { transparent: true, opacity, depthWrite: false } : {}),
    }),
  );

const unlit = (map: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ color: 0xffffff, map });

const emissiveBulb = (hex: number, intensity = 3.5) =>
  new THREE.MeshStandardMaterial({
    color: hex,
    emissive: hex,
    emissiveIntensity: intensity,
    toneMapped: false,
    roughness: 0.25,
  });

// ---------------- Deterministic 2D Gradient / Simplex-style fBm Noise ----------------

const hash2 = (ix: number, iy: number) => {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
};

const noise2D = (x: number, y: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};

const fbm2D = (x: number, y: number, octaves = 4) => {
  let v = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    v += amp * noise2D(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return v;
};

/** 64×64 Simplex/fBm heightfield for multi-tiered coastal cliff (z = -20.5 .. -36.5). */
const buildCliffHeightfieldGeo = () => {
  const geo = new THREE.PlaneGeometry(94, 16, 64, 64);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 28.5; // world z in [-36.5, -20.5]
    // Normalized drop progress from cliff rim (z = -20.8) toward ocean (z = -26.5)
    const t = Math.max(0, Math.min(1, (-20.8 - z) / 5.4));
    // Terraced multi-tier step + organic fBm crags
    const stepT = Math.floor(t * 3.5) / 3.5 * 0.35 + t * 0.65;
    const n = fbm2D(x * 0.16 + 7.1, z * 0.24 + 3.7, 4);
    const strata = (n - 0.5) * 2.1 * Math.sin(t * Math.PI);
    const y = -0.18 - stepT * 6.0 + strata;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
};

/** 64×64 displaced wave-swell ocean mesh (replaces flat 1D horizontal stripe plane). */
const buildOceanWaveGeo = () => {
  const geo = new THREE.PlaneGeometry(360, 260, 64, 64);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const swell = Math.sin(x * 0.11 + z * 0.22) * 0.28 + Math.cos(x * 0.06 - z * 0.17) * 0.22;
    const chop = (fbm2D(x * 0.14 + 2.3, z * 0.14 + 5.1, 3) - 0.5) * 0.45;
    pos.setY(i, swell + chop);
  }
  geo.computeVertexNormals();
  return geo;
};

/** 64×64 Simplex/fBm heightfield for layered coastal hills. */
const buildHillHeightfieldGeo = (w: number, d: number, peakH: number, seedOffset: number) => {
  const geo = new THREE.PlaneGeometry(w, d, 64, 64);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = (x / (w * 0.5));
    const nz = (z / (d * 0.5));
    const falloff = Math.max(0, 1 - nx * nx * 0.65) * Math.max(0, 1 - nz * nz);
    const n = fbm2D(x * 0.065 + seedOffset, z * 0.085 + seedOffset * 1.3, 4);
    const y = -6.0 + falloff * peakH * (0.45 + 0.85 * n);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
};

/** Shared vertex deformation for EMAS 2-ft deep wheel-crush trench so blocks & ribs never float apart. */
const deformEmasPoint = (x: number, y: number, z: number, trenchFactor: number): [number, number, number] => {
  if (trenchFactor <= 0) return [x, y, z];
  const r2 = Math.min(1, (x * x) / 0.85);
  const rutDepth = (1 - r2) * 0.44 * trenchFactor;
  const ripple = Math.sin(z * 11.5 + x * 4.0) * 0.035 * trenchFactor;
  const ny = y > 0.04 ? Math.max(0.05, y - rutDepth + ripple) : y;
  return [x, ny, z];
};

/** Engineered crushable concrete EMAS slab with sharp chamfered top step (no soft pillow/mattress look). */
const buildEmasBlockGeo = (w: number, h: number, d: number, trenchFactor: number) => {
  const geo = new THREE.BoxGeometry(w, h, d, 8, 4, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i) + h / 2;
    let z = pos.getZ(i);
    // Crisp engineered 2.5 cm chamfer step at top rim (y >= 0.88 * h)
    if (y > h * 0.88) {
      x *= 0.965;
      z *= 0.965;
    }
    const [dx, dy, dz] = deformEmasPoint(x, y, z, trenchFactor);
    pos.setXYZ(i, dx, dy, dz);
  }
  geo.computeVertexNormals();
  return geo;
};

// ---------------- Main Scene Builder ----------------

export const buildAirport41Scene = (root: THREE.Group): {
  fgBarrier: THREE.Mesh;
  jetGroup: THREE.Group;
  runwayMesh: THREE.Mesh;
  icyOverlay: THREE.Mesh;
  emasIntactGroup: THREE.Group;
  emasCrushedGroup: THREE.Group;
  shatterGroup: THREE.Group;
  foamParticles: THREE.Group;
  rainGroup: THREE.Group;
  beaconLights: BeaconLight[];
} => {
  const beaconLights: BeaconLight[] = [];

  // 1. 3D Displaced Wave-Swell Ocean + 64×64 Simplex-Noise Coastal Cliff & Hills + Dense Skyline Towers (NOINK)
  const ocean = new THREE.Mesh(buildOceanWaveGeo(), lam(0xffffff, rep(oceanWaveTex(), 10, 8)));
  ocean.position.set(0, -5.8, -110);
  ocean.receiveShadow = true;
  root.add(ocean);

  // 3D Sculpted Whitecap Foam Crests along ocean swell peaks
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-2.4, 0);
  crestShape.quadraticCurveTo(0, 0.28, 2.4, 0);
  crestShape.lineTo(2.1, -0.14);
  crestShape.quadraticCurveTo(0, 0.08, -2.1, -0.14);
  crestShape.closePath();
  const crestGeo = new THREE.ExtrudeGeometry(crestShape, { depth: 0.45, bevelEnabled: false });
  const crestMat = lam(0xeef6fc);
  for (const [wx, wz, sc] of [
    [-22, -32, 1.3], [-9, -36, 1.1], [5, -34, 1.4], [19, -38, 1.2],
    [-16, -46, 1.5], [2, -48, 1.2], [24, -44, 1.4],
  ] as [number, number, number][]) {
    const crest = new THREE.Mesh(crestGeo, crestMat);
    crest.scale.set(sc, 1, sc);
    crest.position.set(wx, -5.56, wz);
    crest.rotation.y = (wx % 3) * 0.12;
    root.add(crest);
  }

  const cliffMat = lam(0xffffff, rep(cliffRockTex(), 10, 3));
  const cliffTerrain = new THREE.Mesh(buildCliffHeightfieldGeo(), cliffMat);
  cliffTerrain.receiveShadow = true;
  root.add(cliffTerrain);

  const cliffLip = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.42, 1.4), lam(0x4b5364));
  cliffLip.position.set(0, -0.22, -21.2);
  cliffLip.castShadow = true;
  root.add(cliffLip);

  // Glowing red/amber runway-end warning beacons along the cliff lip (emissiveIntensity 3.5, toneMapped: false)
  const cliffWarnRed = emissiveBulb(0xff3b2f, 3.6);
  const cliffWarnAmber = emissiveBulb(0xffa42e, 3.4);
  for (let wx = -7.2; wx <= 7.2; wx += 2.4) {
    const wPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.42, 10), lam(0x282d3a));
    wPost.position.set(wx, 0.21, -20.85);
    const isRed = Math.abs(wx) < 3;
    const wLamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), isRed ? cliffWarnRed : cliffWarnAmber);
    wLamp.position.set(wx, 0.46, -20.85);
    root.add(wPost, wLamp);
    if (Math.abs(wx) <= 4.8) {
      beaconLights.push({
        pos: new THREE.Vector3(wx, 0.46, -20.85),
        color: new THREE.Color(isRed ? 1.0 : 1.0, isRed ? 0.25 : 0.65, isRed ? 0.2 : 0.22),
        radius: 5.5,
      });
    }
  }

  // Crashing whitewater ocean surf along cliff base
  const surfRing = new THREE.Mesh(new THREE.PlaneGeometry(92, 8.2), lam(0xffffff, rep(surfFoamTex(), 6, 1)));
  surfRing.rotation.x = -Math.PI / 2;
  surfRing.position.set(0, -5.62, -27.0);
  root.add(surfRing);

  const surfCrestMat = lam(0xf2efe6);
  for (let sx = -34; sx <= 34; sx += 4.0) {
    const surf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.34, 2.1), surfCrestMat);
    surf.position.set(sx, -5.58, -24.9 - (Math.abs(sx) % 3) * 0.45);
    root.add(surf);
  }

  // Seawall + concrete guardrail posts along outer cliff flanks
  const seawallL = new THREE.Mesh(new THREE.BoxGeometry(38, 0.65, 1.2), lam(0xffffff, rep(apronConcreteTex(), 6, 1)));
  seawallL.position.set(-26.5, 0.15, -20.6);
  const seawallR = new THREE.Mesh(new THREE.BoxGeometry(38, 0.65, 1.2), lam(0xffffff, rep(apronConcreteTex(), 6, 1)));
  seawallR.position.set(26.5, 0.15, -20.6);
  root.add(seawallL, seawallR);
  const railPostMat = lam(0x525a6a);
  for (const gx of [-24, -20, -16, -12, -9.5, 9.5, 12, 16, 20, 24]) {
    const gPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 0.24), railPostMat);
    gPost.position.set(gx, 0.82, -20.6);
    root.add(gPost);
  }

  // 64×64 Simplex-noise coastal ridge heightfields (NOINK layer for soft background depth)
  const hillMat = lam(0xffffff, rep(coastalHillTex(), 4, 2));
  const nearRidge = new THREE.Mesh(buildHillHeightfieldGeo(120, 32, 14, 1.7), hillMat);
  nearRidge.position.set(0, 0, -72);
  nearRidge.layers.set(NOINK);
  const farRidge = new THREE.Mesh(buildHillHeightfieldGeo(150, 38, 19, 9.3), hillMat);
  farRidge.position.set(-10, 0, -90);
  farRidge.layers.set(NOINK);
  root.add(nearRidge, farRidge);

  // Dense silhouette skyline towers with 180 tiny window dots per tower (NOINK layer)
  const skyTowerMat = unlit(skylineTowerTex());
  for (const [sx, sz, sw, sh] of [
    [-44, -98, 7, 16], [-36, -95, 6, 21], [-28, -99, 8, 14], [-20, -94, 6, 24], [-12, -97, 7, 18],
    [10, -96, 7, 19], [18, -93, 6, 25], [26, -98, 8, 15], [34, -95, 6, 22], [42, -97, 7, 17],
  ] as [number, number, number, number][]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 5.5), skyTowerMat);
    tower.position.set(sx, sh / 2 - 5.8, sz);
    tower.layers.set(NOINK);
    root.add(tower);
  }

  // Concrete Apron ending at cliff edge (z = -21)
  const apron = new THREE.Mesh(new THREE.BoxGeometry(90, 0.3, 56), lam(0xffffff, rep(apronConcreteTex(), 14, 9)));
  apron.position.set(0, -0.2, 7.0);
  apron.receiveShadow = true;
  root.add(apron);

  // 2. Macro Runway Mesh (swappable to createWetTarmacMaterial in emas41World.ts) + Meso Edge Lights & Taxiway Signs
  const runwayMesh = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.16, 48),
    lam(0xffffff, rep(runwayTarmacTex(), 1, 3)),
  );
  runwayMesh.position.set(0, -0.04, 12);
  runwayMesh.receiveShadow = true;
  root.add(runwayMesh);

  const icyOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(13.8, 47.6),
    phong(0xffffff, rep(icyRunwayTex(), 1, 3), 65, 0.72),
  );
  icyOverlay.rotation.x = -Math.PI / 2;
  icyOverlay.position.set(0, 0.055, 12);
  icyOverlay.receiveShadow = true;
  icyOverlay.visible = false;
  root.add(icyOverlay);

  const endStripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 0.5), lam(0xd9a836));
  endStripe.position.set(0, 0.05, -11.65);
  const hazardStripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.055, 0.65), lam(0xffffff, rep(hazardStripeTex(), 4, 1)));
  hazardStripe.position.set(0, 0.055, -12.1);
  root.add(endStripe, hazardStripe);

  // Caged Runway Edge Lights (emissiveIntensity 3.5, toneMapped: false)
  const amberBulbMat = emissiveBulb(0xffb43b, 3.5);
  const blueBulbMat = emissiveBulb(0x48a8ff, 3.5);
  const cageMat = lam(0x282d3a);
  for (let z = -10; z <= 22; z += 4) {
    for (const bx of [-7.2, 7.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.35, 12), cageMat);
      post.position.set(bx, 0.18, z);
      const isAmber = z < -2;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), isAmber ? amberBulbMat : blueBulbMat);
      bulb.position.set(bx, 0.42, z);
      const cageRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.02, 8, 14), cageMat);
      cageRing.rotation.x = Math.PI / 2;
      cageRing.position.set(bx, 0.42, z);
      root.add(post, bulb, cageRing);
      if (z === -10 || z === 2) {
        beaconLights.push({
          pos: new THREE.Vector3(bx, 0.42, z),
          color: new THREE.Color(isAmber ? 1.0 : 0.28, isAmber ? 0.68 : 0.65, isAmber ? 0.25 : 1.0),
          radius: 6.5,
        });
      }
    }
  }

  // Meso Taxiway Signs ("27L" & "RWY AHEAD")
  for (const [sx, sz, label, bg, fg] of [
    [-8.6, -2.5, "27L", "#9e2b25", "#f5efe6"],
    [8.6, 4.5, "RWY AHEAD", "#d9a22b", "#1e2230"],
  ] as [number, number, string, string, string][]) {
    const signBox = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.72, 0.22), unlit(taxiwaySignTex(label, bg, fg)));
    signBox.position.set(sx, 0.56, sz);
    signBox.rotation.y = sx < 0 ? 0.35 : -0.35;
    for (const lx of [-0.5, 0.5]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), cageMat);
      leg.position.set(sx + lx * 0.85, 0.18, sz);
      root.add(leg);
    }
    root.add(signBox);
  }

  // Chain-link Perimeter Fence along right apron flank
  const fenceMat = new THREE.MeshBasicMaterial({
    map: rep(chainLinkTex(), 6, 1),
    transparent: true,
    alphaTest: 0.2,
    side: THREE.DoubleSide,
  });
  const fenceMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 1.8), fenceMat);
  fenceMesh.rotation.y = Math.PI / 2;
  fenceMesh.position.set(11.8, 0.9, 2.0);
  fenceMesh.layers.set(NOINK);
  root.add(fenceMesh);
  for (let fz = -10; fz <= 14; fz += 4) {
    const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 8), lam(0x4b5362));
    fPost.position.set(11.8, 0.95, fz);
    root.add(fPost);
  }

  // Striped Airport Windsock on Mast
  const windsockGroup = new THREE.Group();
  const wsBase = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.22, 0.65), lam(0x464d5c));
  wsBase.position.y = 0.11;
  const wsMast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 12), lam(0xe2ddd4));
  wsMast.position.y = 1.9;
  const wsArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 8), lam(0x3a404c));
  wsArm.rotation.z = Math.PI / 2;
  wsArm.position.set(0.42, 3.55, 0);
  const wsSock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.09, 1.25, 16, 1, true), lam(0xffffff, windsockTex()));
  wsSock.rotation.z = Math.PI / 2 - 0.16;
  wsSock.position.set(1.02, 3.45, 0);
  windsockGroup.add(wsBase, wsMast, wsArm, wsSock);
  windsockGroup.position.set(8.2, 0, -14.2);
  root.add(windsockGroup);

  // 3. Intact EMAS Bed (f < 793) + Crushed EMAS Bed with 2-ft Deep Wheel Trench (f >= 793)
  const blockMat = lam(0xffffff, emasBlockTex());
  const intactGeo = buildEmasBlockGeo(1.72, 0.72, 1.52, 0);
  const crushedGeo = buildEmasBlockGeo(1.72, 0.68, 1.52, 1.0);
  const emasIntactGroup = new THREE.Group();
  const emasCrushedGroup = new THREE.Group();
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const bx = -5.4 + col * 1.80;
      const bz = -12.8 - row * 1.60;

      const intactBlk = new THREE.Mesh(intactGeo, blockMat);
      intactBlk.position.set(bx, 0, bz);
      intactBlk.castShadow = true;
      intactBlk.receiveShadow = true;
      emasIntactGroup.add(intactBlk);

      const isCrushed = row <= 3 && (col === 2 || col === 3 || col === 4);
      const crushedBlk = new THREE.Mesh(isCrushed ? crushedGeo : intactGeo, blockMat);
      crushedBlk.position.set(bx, 0, bz);
      crushedBlk.castShadow = true;
      crushedBlk.receiveShadow = true;
      emasCrushedGroup.add(crushedBlk);
    }
  }
  emasCrushedGroup.visible = false;
  root.add(emasIntactGroup, emasCrushedGroup);

  const shatterGroup = new THREE.Group();
  const shardShape = new THREE.Shape();
  shardShape.moveTo(-0.16, -0.10);
  shardShape.lineTo(0.16, -0.08);
  shardShape.lineTo(0.12, 0.11);
  shardShape.lineTo(-0.14, 0.09);
  shardShape.closePath();
  const chiseledShardGeo = new THREE.ExtrudeGeometry(shardShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  for (let i = 0; i < 24; i++) {
    const sx = -2.2 + ((i * 7) % 11) * 0.44;
    const sy = 0.24 + (i % 5) * 0.22;
    const sz = -13.0 - (i % 6) * 0.95;
    const shard = new THREE.Mesh(
      i % 2 === 0 ? chiseledShardGeo : new THREE.BoxGeometry(0.32, 0.18, 0.26),
      blockMat,
    );
    shard.position.set(sx, sy, sz);
    shard.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    shard.castShadow = true;
    shatterGroup.add(shard);
  }
  root.add(shatterGroup);

  const foamParticles = new THREE.Group();
  const foamCardMat = new THREE.MeshBasicMaterial({
    map: foamBurstCardTex(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 18; i++) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), foamCardMat);
    const isBillow = i >= 14;
    const sc = isBillow ? 0.44 + (i - 14) * 0.07 : 0.18 + ((i * 37) % 10) * 0.018;
    card.scale.set(sc, sc, sc);
    card.position.set(
      isBillow ? (i % 2 === 0 ? -1.85 : 1.85) : -2.2 + (i % 5) * 1.1,
      isBillow ? 0.34 : 0.16 + (i % 3) * 0.14,
      isBillow ? -13.6 - (i - 14) * 1.3 : -13.0 - Math.floor(i / 3) * 1.1,
    );
    card.rotation.y = (i % 4) * 0.55 - 0.8;
    card.layers.set(NOINK);
    foamParticles.add(card);
  }
  root.add(foamParticles);

  // 4. Chiseled Concrete Slabs + Compressor Cart + Orange Cones
  const rubbleMat = lam(0xffffff, apronConcreteTex());
  const slabShape = new THREE.Shape();
  slabShape.moveTo(-0.45, -0.32);
  slabShape.lineTo(0.42, -0.36);
  slabShape.lineTo(0.50, 0.28);
  slabShape.lineTo(-0.34, 0.38);
  slabShape.closePath();
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  });
  for (const [rx, rz, rs] of [[-5.2, -5.8, 0.95], [-4.5, -6.4, 0.78], [-5.8, -6.5, 1.08], [-4.9, -5.2, 0.65]] as [number, number, number][]) {
    const rb = new THREE.Mesh(slabGeo, rubbleMat);
    rb.scale.set(rs, rs, rs);
    rb.position.set(rx, 0.12 * rs, rz);
    rb.rotation.set(Math.PI / 2 - 0.18, rz, 0.35);
    rb.castShadow = true;
    root.add(rb);
  }

  const compCart = new THREE.Group();
  const compBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.86, 0.9), lam(0xffffff, compressorTex()));
  compBody.position.y = 0.68;
  compBody.castShadow = true;
  const compTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.1, 0.96), lam(0x3a404c));
  compTopCap.position.y = 1.14;
  const compExhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 16), lam(0x2d323e));
  compExhaust.position.set(-0.45, 1.32, -0.2);
  const compAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.12, 12), lam(0x3a404c));
  compAxle.rotation.x = Math.PI / 2;
  compAxle.position.set(0, 0.24, 0);
  const compWheelMat = lam(0x282b34);
  const compHubMat = lam(0xb8bec8);
  for (const wx of [-0.52, 0.52]) {
    for (const wz of [-0.48, 0.48]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24), compWheelMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.24, wz);
      wh.castShadow = true;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 24), compHubMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.24, wz);
      compCart.add(wh, hub);
    }
  }
  const hoseReel = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.34, 24), lam(0x374154));
  hoseReel.rotation.z = Math.PI / 2;
  hoseReel.position.set(0.84, 0.58, 0);
  for (const fx of [0.68, 1.00]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 24), lam(0xb8bec8));
    flange.rotation.z = Math.PI / 2;
    flange.position.set(fx, 0.58, 0);
    compCart.add(flange);
  }
  const towBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.08), lam(0x3a404c));
  towBar.position.set(-0.95, 0.34, 0);
  towBar.rotation.z = 0.25;
  compCart.add(compBody, compTopCap, compExhaust, compAxle, hoseReel, towBar);
  compCart.position.set(-7.9, 0, -4.6);
  compCart.rotation.y = 0.5;
  root.add(compCart);

  const coneMat = lam(0xe05d26);
  const coneBaseMat = lam(0x2d323e);
  for (const [cx, cz] of [[-3.2, -2.8], [-3.8, -8.5], [4.5, -10.5], [5.2, -9.8]] as [number, number][]) {
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), coneBaseMat);
    cBase.position.set(cx, 0.025, cz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.62, 16), coneMat);
    cone.position.set(cx, 0.33, cz);
    cone.castShadow = true;
    root.add(cBase, cone);
  }

  // 5. Open-Bay Corrugated "HANGAR 04" (trusses, tool chests, ladder, unlit sign, recessed windows)
  const hangarPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.55, 14.3), lam(0x464d5c));
  hangarPlinth.position.set(-13.0, 0.275, -6);
  hangarPlinth.receiveShadow = true;
  const extMetalMat = lam(0xffffff, rep(corrugatedMetalTex(), 2, 1));
  const intMetalMat = lam(0xffffff, rep(hangarInteriorTex(), 2, 1));

  const hangarBack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.8, 14), extMetalMat);
  hangarBack.position.set(-17.75, 3.4, -6);
  hangarBack.castShadow = true;
  hangarBack.receiveShadow = true;
  const hangarSideN = new THREE.Mesh(new THREE.BoxGeometry(10, 6.8, 0.5), extMetalMat);
  hangarSideN.position.set(-13.0, 3.4, -12.75);
  hangarSideN.castShadow = true;
  const hangarSideS = new THREE.Mesh(new THREE.BoxGeometry(10, 6.8, 0.5), extMetalMat);
  hangarSideS.position.set(-13.0, 3.4, 0.75);
  hangarSideS.castShadow = true;
  const hangarFrontN = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.8, 3.2), extMetalMat);
  hangarFrontN.position.set(-8.0, 3.4, -11.4);
  hangarFrontN.castShadow = true;
  const hangarFrontS = new THREE.Mesh(new THREE.BoxGeometry(0.45, 6.8, 3.2), extMetalMat);
  hangarFrontS.position.set(-8.0, 3.4, -0.6);
  hangarFrontS.castShadow = true;
  const hangarHeader = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 7.6), extMetalMat);
  hangarHeader.position.set(-8.0, 5.55, -6);
  hangarHeader.castShadow = true;

  const hangarIntBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.4, 13.0), intMetalMat);
  hangarIntBack.position.set(-17.42, 3.2, -6);
  hangarIntBack.receiveShadow = true;
  const hangarIntFloor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 13.2), lam(0x3a404a));
  hangarIntFloor.position.set(-12.9, -0.02, -6);
  hangarIntFloor.receiveShadow = true;
  const hangarRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, 14.6, 24, 1, false, 0, Math.PI),
    lam(0xffffff, roofHD("#455062")),
  );
  hangarRoof.rotation.z = Math.PI / 2;
  hangarRoof.rotation.y = Math.PI / 2;
  hangarRoof.position.set(-13.0, 6.8, -6);
  hangarRoof.castShadow = true;

  for (const vz of [-9.5, -2.5]) {
    const ventBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.65, 16), lam(0x3a4252));
    ventBase.position.set(-13.0, 12.1, vz);
    const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 0.24, 16), lam(0x5b6678));
    ventCap.position.set(-13.0, 12.52, vz);
    root.add(ventBase, ventCap);
  }

  const frameMat = lam(0x2d3646);
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.3, 1.0), frameMat);
  doorLeft.position.set(-7.95, 2.15, -10.0);
  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.3, 1.0), frameMat);
  doorRight.position.set(-7.95, 2.15, -2.0);
  const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 9.0), frameMat);
  doorLintel.position.set(-7.95, 4.15, -6);
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.88, 3.5), frameMat);
  signBacking.position.set(-7.70, 4.25, -6);
  const hangarSign = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 3.35), unlit(hangarSignTex()));
  hangarSign.position.set(-7.60, 4.25, -6);
  const doorSlats = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 7.6), lam(0x4b586a));
  doorSlats.position.set(-8.08, 3.52, -6);
  root.add(
    hangarPlinth, hangarBack, hangarSideN, hangarSideS, hangarFrontN, hangarFrontS, hangarHeader,
    hangarIntBack, hangarIntFloor, hangarRoof, doorLeft, doorRight, doorLintel, signBacking, hangarSign, doorSlats,
  );

  for (const tx of [-15.2, -12.6, -10.0]) {
    const colN = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.2, 0.28), frameMat);
    colN.position.set(tx, 2.6, -9.6);
    const colS = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.2, 0.28), frameMat);
    colS.position.set(tx, 2.6, -2.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 7.4), frameMat);
    beam.position.set(tx, 4.85, -6);
    root.add(colN, colS, beam);
  }

  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 3.2), lam(0x8c643b));
  benchTop.position.set(-11.8, 0.96, -7.2);
  benchTop.castShadow = true;
  const benchBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.88, 3.0), lam(0x8e3b2e));
  benchBody.position.set(-11.8, 0.45, -7.2);
  benchBody.castShadow = true;
  const toolRack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 2.8), lam(0x3a4252));
  toolRack.position.set(-12.2, 1.75, -7.2);
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 2.2), lam(0x475162));
  shelfFrame.position.set(-14.6, 1.1, -4.5);
  const oilDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 18), lam(0x2b568a));
  oilDrum.position.set(-11.4, 0.46, -4.6);
  oilDrum.castShadow = true;
  const ladderMat = lam(0xb8bec8);
  const ladderLegL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.08), ladderMat);
  ladderLegL.position.set(-10.6, 1.0, -8.5);
  ladderLegL.rotation.z = 0.18;
  const ladderLegR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.1, 0.08), ladderMat);
  ladderLegR.position.set(-10.1, 1.0, -8.5);
  ladderLegR.rotation.z = -0.18;
  root.add(benchTop, benchBody, toolRack, shelfFrame, oilDrum, ladderLegL, ladderLegR);
  for (const ry of [0.45, 0.9, 1.35, 1.75]) {
    const rung = new THREE.Mesh(new THREE.BoxGeometry(0.55 - ry * 0.15, 0.05, 0.16), ladderMat);
    rung.position.set(-10.35, ry, -8.5);
    root.add(rung);
  }
  const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.1), lam(0x7c8594));
  wrench.position.set(-11.7, 1.05, -6.8);
  wrench.rotation.y = 0.4;
  root.add(wrench);

  const trussChord = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 7.6), frameMat);
  trussChord.position.set(-7.88, 3.72, -6);
  root.add(trussChord);
  for (const tz of [-8.8, -7.4, -6.0, -4.6, -3.2]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.14), frameMat);
    strut.position.set(-7.88, 3.95, tz);
    const diag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.12), frameMat);
    diag.position.set(-7.88, 3.95, tz + 0.55);
    diag.rotation.x = 0.78;
    root.add(strut, diag);
  }

  const glassMat = lam(0x203248);
  for (const wz of [-11.4, -0.6]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 1.55), frameMat);
    winFrame.position.set(-7.96, 2.6, wz);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 1.25), glassMat);
    winGlass.position.set(-8.02, 2.6, wz);
    const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.1), frameMat);
    winMullionV.position.set(-7.95, 2.6, wz);
    const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.75), lam(0x525b6a));
    winSill.position.set(-7.88, 1.78, wz);
    root.add(winFrame, winGlass, winMullionV, winSill);
  }

  // 6. Striped Control Tower
  const towerPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 4.0), lam(0x464d5c));
  towerPlinth.position.set(10.5, 0.375, -14);
  towerPlinth.receiveShadow = true;
  const towerShaft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 13.5, 3.4), lam(0xffffff, rep(towerShaftTex(), 1, 3)));
  towerShaft.position.set(10.5, 6.75, -14);
  towerShaft.castShadow = true;
  for (const wy of [4.2, 7.0, 9.8]) {
    const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 1.2), frameMat);
    sFrame.position.set(8.78, wy, -14);
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.96), glassMat);
    sGlass.position.set(8.74, wy, -14);
    const sSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 1.36), lam(0x5a6272));
    sSill.position.set(8.72, wy - 0.52, -14);
    root.add(sFrame, sGlass, sSill);
  }
  const towerCab = new THREE.Mesh(
    new THREE.CylinderGeometry(2.72, 2.18, 2.4, 8),
    lam(0x385470),
  );
  towerCab.position.set(10.5, 14.7, -14);
  const towerCatwalk = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.34, 8), lam(0x3b4454));
  towerCatwalk.position.set(10.5, 13.55, -14);
  const towerSillRing = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 2.92, 0.24, 8), lam(0x2a3140));
  towerSillRing.position.set(10.5, 13.78, -14);
  const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.52, 8), lam(0x8e4332));
  towerCap.position.set(10.5, 16.15, -14);
  const radar = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), lam(0xf2ece2));
  radar.position.set(10.5, 17.2, -14);
  const towerAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 2.2, 8), lam(0xd8dde8));
  towerAntenna.position.set(11.6, 17.4, -13.2);
  root.add(towerPlinth, towerShaft, towerCatwalk, towerSillRing, towerCab, towerCap, radar, towerAntenna);
  for (let m = 0; m < 8; m++) {
    const ang = (m / 8) * Math.PI * 2 + Math.PI / 8;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, 0.24), lam(0x28303e));
    mullion.position.set(10.5 + Math.cos(ang) * 2.74, 14.7, -14 + Math.sin(ang) * 2.74);
    const railPost = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.75, 0.10), lam(0x28303e));
    railPost.position.set(10.5 + Math.cos(ang) * 3.16, 14.08, -14 + Math.sin(ang) * 3.16);
    root.add(mullion, railPost);
  }

  // 7. $300M Commercial Airliner (`jetGroup` centered at [0,0,0], pointing -Z)
  const jetGroup = new THREE.Group();
  const jetModel = new THREE.Group();
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.6, 32), lam(0xffffff, jetFuselageTex()));
  fuse.rotation.x = Math.PI / 2;
  fuse.position.y = 2.1;
  fuse.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 16), lam(0xffffff, jetNoseTex()));
  nose.scale.set(1, 0.96, 1.9);
  nose.position.set(0, 2.08, 3.8);
  nose.castShadow = true;

  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.16, 3.8, 32), lam(0xf2ece2));
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 2.12, -5.7);
  tailCone.castShadow = true;
  const apuRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 10, 24), lam(0x7c8492));
  apuRim.position.set(0, 2.12, -7.6);
  const apuNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.10, 0.24, 20), lam(0x282d3a));
  apuNozzle.rotation.x = Math.PI / 2;
  apuNozzle.position.set(0, 2.12, -7.68);
  const apuCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 16), lam(0x141824));
  apuCore.rotation.x = Math.PI / 2;
  apuCore.position.set(0, 2.12, -7.78);
  jetModel.add(apuRim, apuNozzle, apuCore);

  const wingRootFairing = new THREE.Mesh(new THREE.SphereGeometry(1.0, 20, 14), lam(0xdad6ce));
  wingRootFairing.scale.set(1.38, 0.42, 3.1);
  wingRootFairing.position.set(0, 1.55, -0.35);
  jetModel.add(wingRootFairing);

  const wingMat = lam(0xffffff, jetWingTex());
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 2.1), wingMat);
  wingL.position.set(-3.4, 1.75, -0.35);
  wingL.rotation.y = 0.28;
  wingL.castShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.16, 2.1), wingMat);
  wingR.position.set(3.4, 1.75, -0.35);
  wingR.rotation.y = -0.28;
  wingR.castShadow = true;
  const wingletL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.75), lam(0x2b568a));
  wingletL.position.set(-6.05, 2.12, -1.12);
  wingletL.rotation.z = 0.20;
  wingletL.rotation.x = -0.22;
  const wingletR = wingletL.clone();
  wingletR.position.x = 6.05;
  wingletR.rotation.z = -0.20;
  for (const fx of [-4.4, -2.0, 2.0, 4.4]) {
    const fairing = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.1, 12), lam(0xb8b3aa));
    fairing.rotation.x = Math.PI / 2;
    fairing.position.set(fx, 1.62, -0.95);
    jetModel.add(fairing);
  }

  const hStabL = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.11, 1.05), wingMat);
  hStabL.position.set(-1.32, 2.18, -6.2);
  hStabL.rotation.y = 0.34;
  hStabL.rotation.z = 0.05;
  const hStabR = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.11, 1.05), wingMat);
  hStabR.position.set(1.32, 2.18, -6.2);
  hStabR.rotation.y = -0.34;
  hStabR.rotation.z = -0.05;

  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(2.4, 0);
  finShape.lineTo(2.75, 2.95);
  finShape.lineTo(1.65, 2.95);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  finGeo.translate(0, 0, -0.08);
  const tail = new THREE.Mesh(finGeo, lam(0xffffff, jetTailTex()));
  tail.rotation.y = Math.PI / 2;
  tail.position.set(0, 2.55, -4.75);
  tail.castShadow = true;

  for (const ex of [-2.8, 2.8]) {
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.8, 24), lam(0xe2dcd2));
    cowl.rotation.x = Math.PI / 2;
    cowl.position.set(ex, 1.22, 0.45);
    cowl.castShadow = true;
    const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 10, 24), lam(0xb8bec8));
    intakeLip.position.set(ex, 1.22, 1.35);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 24), lam(0x161b28));
    intake.rotation.x = Math.PI / 2;
    intake.position.set(ex, 1.22, 1.32);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 16), lam(0x2b568a));
    spinner.rotation.x = Math.PI / 2;
    spinner.position.set(ex, 1.22, 1.44);
    const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 16), lam(0x3a3f4c));
    exhaust.rotation.x = -Math.PI / 2;
    exhaust.position.set(ex, 1.22, -0.58);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 1.1), lam(0x7c8494));
    pylon.position.set(ex, 1.55, 0.35);
    jetModel.add(cowl, intakeLip, intake, spinner, exhaust, pylon);
  }

  const gearMat = lam(0x222634);
  const strutMat = lam(0x9ca3b2);
  const hubMat = lam(0xd1d5e0);
  for (const [gx, gz] of [[0, 4.1], [-1.5, -0.5], [1.5, -0.5]] as [number, number][]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 12), strutMat);
    strut.position.set(gx, 0.9, gz);
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), strutMat);
    brace.position.set(gx, 1.05, gz - 0.25);
    brace.rotation.x = 0.55;
    jetModel.add(strut, brace);
    for (const wx of [-0.16, 0.16]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 20), gearMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(gx + wx, 0.32, gz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 16), hubMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(gx + wx, 0.32, gz);
      jetModel.add(tire, rim);
    }
  }

  const noseLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), emissiveBulb(0xfff0c8, 3.8));
  noseLight.position.set(0, 1.65, 5.95);
  jetModel.add(fuse, nose, tailCone, wingL, wingR, wingletL, wingletR, hStabL, hStabR, tail, noseLight);
  jetModel.rotation.y = Math.PI;
  jetGroup.add(jetModel);
  jetGroup.position.set(0.5, 0, 6.5);
  root.add(jetGroup);

  // 8. Rain / Sleet Cards (`NOINK` layer) for Beat 3 & Beat 4
  const rainGroup = new THREE.Group();
  const rainCardMat = new THREE.MeshBasicMaterial({
    map: rainCardTex(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 12; i++) {
    const rCard = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), rainCardMat);
    rCard.position.set(-8 + (i % 4) * 5.2, 3.6, -16 + Math.floor(i / 4) * 11);
    rCard.rotation.y = (i % 2) * 0.5 - 0.25;
    rCard.layers.set(NOINK);
    rainGroup.add(rCard);
  }
  rainGroup.visible = false;
  root.add(rainGroup);

  // 9. FOREGROUND Runway Safety Barrier (>= 2.0 m from lens)
  const fgBarrier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.35), lam(0xffffff, barrierTex()));
  fgBarrier.position.set(-3.2, 0.38, 11.5);
  fgBarrier.rotation.y = 0.35;
  fgBarrier.castShadow = true;
  root.add(fgBarrier);

  return {
    fgBarrier,
    jetGroup,
    runwayMesh,
    icyOverlay,
    emasIntactGroup,
    emasCrushedGroup,
    shatterGroup,
    foamParticles,
    rainGroup,
    beaconLights,
  };
};
