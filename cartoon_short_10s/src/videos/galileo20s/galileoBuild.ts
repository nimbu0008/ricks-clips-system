import * as THREE from "three";
import { twoTone } from "../demo10s/shade";
import { ctex, rep, cobbleHD, stoneHD, facadeHD, roofHD } from "../demo10s/paint";
import { TOWER_TILT } from "./galileoStory";

const lam = (color: number, map?: THREE.Texture) =>
  twoTone(new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, ...(map ? { map } : {}) }));

const woodCartTex = () =>
  ctex("cartWoodHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#9c7042";
    g.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y += 128) {
      g.fillStyle = r() > 0.5 ? "#92673b" : "#a87b4c";
      g.fillRect(0, y + 6, 1024, 118);
      g.fillStyle = "#48311b";
      g.fillRect(0, y, 1024, 7);
    }
  });

export const buildPisaTown = (root: THREE.Group) => {
  // Muted sage ground + cobbled piazza (zero neon grass)
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), lam(0x637356));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.02;
  lawn.receiveShadow = true;
  root.add(lawn);

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(38, 0.14, 38), lam(0xffffff, rep(cobbleHD(), 7, 7)));
  plaza.position.set(0, -0.05, 4);
  plaza.receiveShadow = true;
  root.add(plaza);

  // Detailed 7-tier Leaning Tower of Pisa (extruded columns, arches, cornices, top balcony rail)
  const tower = new THREE.Group();
  tower.rotation.z = TOWER_TILT;
  const stoneMat = lam(0xe8dfd0, rep(stoneHD(), 3, 2));
  const darkArchMat = lam(0x3a3236);
  const tierH = 2.85;
  for (let t = 0; t < 7; t++) {
    const r = t === 6 ? 2.45 : 3.25 - t * 0.04;
    const h = t === 6 ? 2.7 : tierH;
    const yBase = t * tierH;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 0.9, h, 24), stoneMat);
    core.position.y = yBase + h / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    tower.add(core);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.24, 24), stoneMat);
    ring.position.y = yBase + h;
    ring.castShadow = true;
    tower.add(ring);

    const nCols = t === 6 ? 12 : 16;
    for (let k = 0; k < nCols; k++) {
      const ang = (k / nCols) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, h - 0.35, 8), stoneMat);
      col.position.set(Math.cos(ang) * (r * 0.94), yBase + h / 2, Math.sin(ang) * (r * 0.94));
      col.castShadow = true;
      tower.add(col);
      if (t > 0) {
        const arch = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.55, 0.18), darkArchMat);
        arch.position.set(Math.cos(ang + Math.PI / nCols) * (r * 0.88), yBase + h * 0.48, Math.sin(ang + Math.PI / nCols) * (r * 0.88));
        arch.rotation.y = -(ang + Math.PI / nCols) + Math.PI / 2;
        tower.add(arch);
      }
    }
  }
  // Top balcony rail (knee-height, so ~2.5m-above-balcony camera crosses legs, never torso)
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.07, 8, 28), stoneMat);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 6 * tierH + 0.75;
  tower.add(railRing);
  root.add(tower);

  // Surrounding Italian buildings with plinths, cornices, extruded windows & shutters
  const houses: [number, number, number, number, number, string][] = [
    [-16, -12, 10, 7.6, 8, "#c97a63"],
    [-4, -18, 11, 8.6, 8, "#d9be8b"],
    [15, -14, 10.5, 8.0, 8, "#b8644f"],
    [-19, 5, 8.5, 7.2, 11, "#cfc2ab"],
    [19, 4, 8.5, 7.8, 11, "#c48c5e"],
  ];
  const winFrame = lam(0xdfd5c5);
  const winGlass = lam(0x4b6378);
  const shutterMat = lam(0x3f574e);
  for (let i = 0; i < houses.length; i++) {
    const [hx, hz, hw, hh, hd, col] = houses[i];
    const body = new THREE.Mesh(new THREE.BoxGeometry(hw, hh, hd), lam(0xffffff, facadeHD(`g20_h_${i}`, hw, hh, { wall: col, shutter: "#3f574e" })));
    body.position.set(hx, hh / 2, hz);
    body.castShadow = true;
    body.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.25, 0.6, hd + 0.25), lam(0x7c7468));
    plinth.position.set(hx, 0.3, hz);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.4, 0.26, hd + 0.4), lam(0xd9ceb8));
    cornice.position.set(hx, hh - 0.1, hz);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(hw, hd) * 0.74, 2.6, 4), lam(0xffffff, roofHD("#8e4332")));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(hx, hh + 1.3, hz);
    roof.castShadow = true;
    root.add(body, plinth, cornice, roof);

    const faceZ = hz + hd / 2 + 0.05;
    for (const wx of [hx - hw * 0.24, hx + hw * 0.24]) {
      for (const wy of [2.4, 5.2]) {
        if (wy + 0.9 > hh) continue;
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.12), winFrame);
        fr.position.set(wx, wy, faceZ);
        const gl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.14), winGlass);
        gl.position.set(wx, wy, faceZ + 0.01);
        const shL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.3, 0.08), shutterMat);
        shL.position.set(wx - 0.82, wy, faceZ);
        const shR = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.3, 0.08), shutterMat);
        shR.position.set(wx + 0.82, wy, faceZ);
        root.add(fr, gl, shL, shR);
      }
    }
  }

  // Layered distant hills & multi-cluster trees
  const hillMat = lam(0x6c7a69);
  for (const [hx, hz, hr, hs] of [[-16, -44, 18, 0.38], [12, -46, 20, 0.42], [0, -58, 26, 0.48]] as [number, number, number, number][]) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(hr, 16, 12), hillMat);
    hill.scale.set(1.8, hs, 0.8);
    hill.position.set(hx, -2.5, hz);
    root.add(hill);
  }
  const treeLeaf = lam(0x4b6e48);
  const treeTrunk = lam(0x5c4230);
  for (const [tx, tz, sc] of [[-9, -8, 1.0], [9, -9, 1.05], [-11, 10, 0.95], [11, 11, 0.9]] as [number, number, number][]) {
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

  // Hero Iron & Wooden Balls
  const ironBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), lam(0x323842));
  ironBall.castShadow = true;
  const woodBall = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), lam(0xc49556));
  woodBall.castShadow = true;
  root.add(ironBall, woodBall);

  // FOREGROUND wooden cart (>= 2.2 m from lens on Shot 1 bottom-left)
  const fgCart = new THREE.Group();
  const cartBed = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.85), lam(0xffffff, woodCartTex()));
  cartBed.position.y = 0.55;
  cartBed.castShadow = true;
  fgCart.add(cartBed);
  const wheelMat = lam(0x4d3620);
  for (const wx of [-0.45, 0.45]) {
    for (const wz of [-0.46, 0.46]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 14), wheelMat);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, 0.26, wz);
      fgCart.add(wh);
    }
  }
  fgCart.position.set(-2.2, 0, 9.2);
  fgCart.rotation.y = 0.4;
  root.add(fgCart);

  return { ironBall, woodBall, fgCart };
};
