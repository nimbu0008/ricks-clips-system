import * as THREE from "three";
import { twoTone } from "../demo10s/shade";
import { ctex, rep, cobbleHD, grassHD, facadeHD, roofHD } from "../demo10s/paint";

const lam = (color: number, map?: THREE.Texture) =>
  twoTone(new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, ...(map ? { map } : {}) }));

/** Painted 1024x1024 desaturated steel oil drum texture with welded seams & rivets */
const steelDrumTex = () =>
  ctex("steelDrumHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#56616b";
    g.fillRect(0, 0, 1024, 1024);
    // Subtle vertical brushed streaks
    for (let i = 0; i < 160; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(20,25,30,0.06)";
      g.fillRect(r() * 1024, 0, 2 + r() * 6, 1024);
    }
    // Dark-tint horizontal weld seams & rivets
    for (const y of [240, 512, 784]) {
      g.fillStyle = "#2b3137";
      g.fillRect(0, y - 4, 1024, 8);
      for (let x = 24; x < 1024; x += 64) {
        g.fillStyle = "#343b42";
        g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill();
      }
    }
    // Painted muted yellow hazard stripe around center band
    g.fillStyle = "#a38c45";
    g.fillRect(0, 456, 1024, 52);
    g.fillStyle = "#2b3137";
    g.fillRect(0, 454, 1024, 4);
    g.fillRect(0, 506, 1024, 4);
  });

/** Painted 1024x1024 wooden workshop crate texture with plank seams */
const crateWoodTex = () =>
  ctex("crateWoodHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#a87e4d";
    g.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y += 128) {
      g.fillStyle = r() > 0.5 ? "#9c7344" : "#b38855";
      g.fillRect(0, y + 6, 1024, 118);
      g.fillStyle = "#4d3620";
      g.fillRect(0, y, 1024, 7);
    }
    // Diagonal brace & frame border
    g.strokeStyle = "#4d3620";
    g.lineWidth = 36;
    g.strokeRect(18, 18, 988, 988);
    g.beginPath();
    g.moveTo(30, 30);
    g.lineTo(994, 994);
    g.stroke();
  });

export type DrumAssembly = {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  basePos: Float32Array;
  updateCrush: (crush01: number) => void;
};

/**
 * Agent 03: Detailed Hero Steel Oil Drum (structural rolling ribs, chimes, bung cap,
 * desaturated iron + twoTone(), and real-time 4-lobe vacuum implosion vertex deformation).
 */
export const buildOilDrum = (): DrumAssembly => {
  const group = new THREE.Group();
  const ironMat = lam(0xffffff, steelDrumTex());
  const darkIron = lam(0x363d44);
  const brassCap = lam(0xb89648);

  const R = 0.42;
  const H = 1.18;
  const geo = new THREE.CylinderGeometry(R, R, H, 32, 16, false);
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const basePos = new Float32Array(posAttr.array.length);
  basePos.set(posAttr.array as Float32Array);

  const bodyMesh = new THREE.Mesh(geo, ironMat);
  bodyMesh.position.y = H / 2;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  // Structural rolling ribs + top/bottom chimes (store base vertices for identical vacuum buckling)
  const ribs: { mesh: THREE.Mesh; geo: THREE.TorusGeometry; base: Float32Array; ry: number }[] = [];
  for (const ry of [0.02, 0.39, 0.79, H - 0.02]) {
    const rGeo = new THREE.TorusGeometry(R + 0.012, 0.02, 8, 32);
    rGeo.rotateX(Math.PI / 2);
    const rPos = rGeo.attributes.position as THREE.BufferAttribute;
    const rBase = new Float32Array(rPos.array.length);
    rBase.set(rPos.array as Float32Array);
    const rib = new THREE.Mesh(rGeo, darkIron);
    rib.position.y = ry;
    rib.castShadow = true;
    ribs.push({ mesh: rib, geo: rGeo, base: rBase, ry });
    group.add(rib);
  }

  // Threaded bung cap on top lid
  const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 12), brassCap);
  bung.position.set(0.16, H + 0.03, 0.08);
  bung.castShadow = true;
  group.add(bung);

  const deformPoint = (bx: number, byWorld: number, bz: number, c: number): [number, number, number] => {
    const yNorm = (byWorld - H / 2) / (H / 2); // -1..+1
    const waist = Math.max(0, 1 - yNorm * yNorm);
    const ang = Math.atan2(bz, bx);
    const buckle = 1 - c * waist * (0.58 + 0.25 * Math.cos(3 * ang + 0.4));
    return [bx * buckle, byWorld * (1 - c * 0.06), bz * (1 - c * waist * 0.72)];
  };

  const updateCrush = (crush01: number) => {
    const c = Math.max(0, Math.min(1, crush01));
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const [nx, ny, nz] = deformPoint(basePos[i], basePos[i + 1] + H / 2, basePos[i + 2], c);
      arr[i] = nx;
      arr[i + 1] = ny - H / 2;
      arr[i + 2] = nz;
    }
    posAttr.needsUpdate = true;
    geo.computeVertexNormals();

    for (const r of ribs) {
      const rArr = (r.geo.attributes.position as THREE.BufferAttribute).array as Float32Array;
      for (let i = 0; i < rArr.length; i += 3) {
        const [nx, ny, nz] = deformPoint(r.base[i], r.base[i + 1] + r.ry, r.base[i + 2], c);
        rArr[i] = nx;
        rArr[i + 1] = ny - r.ry;
        rArr[i + 2] = nz;
      }
      r.geo.attributes.position.needsUpdate = true;
      r.geo.computeVertexNormals();
    }
  };

  return { group, bodyMesh, basePos, updateCrush };
};

/**
 * Agent 03: 3D Workshop Yard with painted concrete slab, architectural buildings
 * (plinths, cornices, window sills, shutters, door steps, roof overhangs, chimneys),
 * yard fence, and recognizable FOREGROUND wooden crate (>= 2.4 m from lens).
 */
export const buildWorkshopYard = (root: THREE.Group) => {
  // Muted sage-olive ground + painted concrete workshop apron (NO neon-green grass)
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), lam(0x637356));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.02;
  lawn.receiveShadow = true;
  root.add(lawn);

  const apron = new THREE.Mesh(new THREE.BoxGeometry(28, 0.12, 24), lam(0xffffff, rep(cobbleHD(), 6, 5)));
  apron.position.set(0, -0.05, 0);
  apron.receiveShadow = true;
  root.add(apron);

  // Buildings with full architectural trim (plinth, cornice, roof, chimney + pot)
  const buildings: [number, number, number, number, number, string, string][] = [
    [-6.5, -9.5, 10.5, 7.2, 7.5, "#b86b54", "#6b3e33"],
    [6.5, -10.0, 11.0, 8.4, 8.0, "#cbb795", "#7a4434"],
    [-16.0, -2.5, 7.5, 7.0, 11.0, "#c79a63", "#5d4336"],
    [16.5, -2.0, 7.5, 7.8, 11.5, "#a86e58", "#613c32"],
  ];

  for (let i = 0; i < buildings.length; i++) {
    const [bx, bz, bw, bh, bd, wallCol, roofCol] = buildings[i];
    const ftex = facadeHD(`wk_b_${i}`, bw, bh, { wall: wallCol, shutter: "#3f574e" });
    const body = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), lam(0xffffff, ftex));
    body.position.set(bx, bh / 2, bz);
    body.castShadow = true;
    body.receiveShadow = true;

    // Stone plinth at base
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.28, 0.65, bd + 0.28), lam(0x7c7468));
    plinth.position.set(bx, 0.32, bz);
    plinth.receiveShadow = true;

    // Cornice overhang under roof
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.45, 0.28, bd + 0.45), lam(0xd9ceb8));
    cornice.position.set(bx, bh - 0.1, bz);
    cornice.castShadow = true;

    // Pitched roof + chimney + pot
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(bw, bd) * 0.74, 2.5, 4), lam(0xffffff, roofHD(roofCol)));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(bx, bh + 1.25, bz);
    roof.castShadow = true;

    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), lam(0x8e5242));
    chim.position.set(bx + bw * 0.22, bh + 1.6, bz);
    chim.castShadow = true;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 8), lam(0x52342c));
    pot.position.set(bx + bw * 0.22, bh + 2.65, bz);

    root.add(body, plinth, cornice, roof, chim, pot);

    // Extruded 3D window frames, sills & shutters on the front/inner faces
    const winFrame = lam(0xdfd5c5);
    const winGlass = lam(0x4b6378);
    const shutterMat = lam(0x3f574e);
    const faceZ = bz + bd / 2 + 0.05;
    for (const wx of [bx - bw * 0.24, bx + bw * 0.24]) {
      for (const wy of [2.4, 5.1]) {
        if (wy + 0.9 > bh) continue;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.14), winFrame);
        frame.position.set(wx, wy, faceZ);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.2, 0.16), winGlass);
        glass.position.set(wx, wy, faceZ + 0.01);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.26), winFrame);
        sill.position.set(wx, wy - 0.78, faceZ + 0.05);
        sill.castShadow = true;
        const shL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.10), shutterMat);
        shL.position.set(wx - 0.88, wy, faceZ);
        const shR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.4, 0.10), shutterMat);
        shR.position.set(wx + 0.88, wy, faceZ);
        root.add(frame, glass, sill, shL, shR);
      }
    }
  }

  // Layered distant horizon silhouettes (multi-cluster stylized trees, distant rooftops, low hills)
  const hillMat = lam(0x6c7a69);
  for (const [hx, hz, hr, hs] of [[-12, -42, 16, 0.35], [8, -46, 18, 0.4], [0, -56, 24, 0.45]] as [number, number, number, number][]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 16, 12), hillMat);
    hill.scale.set(1.8, hs, 0.8);
    hill.position.set(hx, -2.5, hz);
    root.add(hill);
  }
  const treeLeaf = lam(0x4b6e48);
  const treeTrunk = lam(0x5c4230);
  for (const [tx, tz, sc] of [[-2.4, -12, 0.85], [2.1, -13.5, 0.95], [0.2, -18, 1.15], [-3.8, -17, 1.0]] as [number, number, number][]) {
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * sc, 0.22 * sc, 1.8 * sc, 8), treeTrunk);
    trk.position.set(tx, 0.9 * sc, tz);
    root.add(trk);
    for (const [ox, oy, oz, r] of [[0, 2.2, 0, 1.05], [-0.55, 1.85, 0.25, 0.75], [0.55, 1.9, -0.2, 0.72]] as [number, number, number, number][]) {
      const crn = new THREE.Mesh(new THREE.SphereGeometry(r * sc, 12, 10), treeLeaf);
      crn.position.set(tx + ox * sc, oy * sc, tz + oz * sc);
      crn.castShadow = true;
      root.add(crn);
    }
  }

  // Workshop clutter (stacked tires, red toolbox, oil can)
  const tireMat = lam(0x282c30);
  for (let t = 0; t < 3; t++) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.11, 10, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(1.9, 0.11 + t * 0.22, -1.6);
    tire.castShadow = true;
    root.add(tire);
  }
  const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.34, 0.32), lam(0xa63a30));
  toolbox.position.set(1.4, 0.17, 0.6);
  toolbox.rotation.y = -0.4;
  toolbox.castShadow = true;
  const oilCan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.32, 12), lam(0xb88f3d));
  oilCan.position.set(1.85, 0.16, 0.9);
  oilCan.castShadow = true;
  root.add(toolbox, oilCan);

  // Timber yard fence along back
  const woodMat = lam(0x70533c);
  for (let x = -12; x <= 12; x += 2.0) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), woodMat);
    post.position.set(x, 0.67, -5.4);
    post.castShadow = true;
    root.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.12, 0.08), woodMat);
  rail.position.set(0, 1.05, -5.4);
  const rail2 = new THREE.Mesh(new THREE.BoxGeometry(24.5, 0.12, 0.08), woodMat);
  rail2.position.set(0, 0.55, -5.4);
  root.add(rail, rail2);

  // Recognizable FOREGROUND workshop crate (>= 2.4 m from lens, bottom-left corner < 20% edge)
  const fgCrate = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.75, 0.85), lam(0xffffff, crateWoodTex()));
  fgCrate.position.set(-1.95, 0.37, 3.2);
  fgCrate.rotation.y = 0.35;
  fgCrate.castShadow = true;
  fgCrate.receiveShadow = true;
  root.add(fgCrate);

  return { fgCrate };
};
