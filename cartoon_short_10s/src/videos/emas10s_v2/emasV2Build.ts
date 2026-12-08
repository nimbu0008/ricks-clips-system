import * as THREE from "three";
import { twoTone } from "../demo10s/shade";
import { ctex, jit, rep, roofHD } from "../demo10s/paint";

const lam = (color: number, map?: THREE.Texture) =>
  twoTone(new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, ...(map ? { map } : {}) }));

const unlit = (map: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ color: 0xffffff, map });

/** Shared vertex deformation helper for crushed EMAS foam blocks & ribs so displaced surfaces never float apart. */
const deformEmasPoint = (x: number, y: number, z: number, trenchFactor: number): [number, number, number] => {
  if (trenchFactor <= 0) return [x, y, z];
  const r2 = Math.min(1, (x * x) / 0.85);
  const rutDepth = (1 - r2) * 0.24 * trenchFactor;
  const ripple = Math.sin(z * 11.5 + x * 4.0) * 0.028 * trenchFactor;
  const ny = y > 0.04 ? Math.max(0.05, y - rutDepth + ripple) : y;
  return [x, ny, z];
};

// ---------------- 1024+ px Canvas2D Painted Textures ----------------

const runwayTarmacTex = () =>
  ctex("v2_runwayTarmacHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#454a52";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 640; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(15,18,22,0.075)";
      g.fillRect(r() * 1024, r() * 1024, 5 + r() * 18, 3 + r() * 10);
    }
    // Dual tire skid marks
    g.fillStyle = "rgba(20,22,26,0.32)";
    g.fillRect(416, 0, 28, 1024);
    g.fillRect(580, 0, 28, 1024);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = "rgba(18,20,24,0.18)";
      g.fillRect(408 + r() * 44, r() * 1024, 6 + r() * 10, 28 + r() * 60);
      g.fillRect(572 + r() * 44, r() * 1024, 6 + r() * 10, 28 + r() * 60);
    }
    // Dark-tint concrete slab seams
    g.fillStyle = "#22262b";
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 7);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 7, 1024);
    // Dashed weathered white runway centerline
    g.fillStyle = "#eae5db";
    for (let y = 32; y < 1024; y += 256) {
      g.fillRect(486, y, 52, 140);
      g.fillStyle = "rgba(35,38,42,0.12)";
      g.fillRect(486, y + 18, 52, 6);
      g.fillStyle = "#eae5db";
    }
  });

const apronConcreteTex = () =>
  ctex("v2_apronConcreteHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#6c7178";
    g.fillRect(0, 0, 1024, 1024);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = jit(r, "#6c7178", 0.06, 2, 0.08);
        g.fillRect(col * 256 + 4, row * 256 + 4, 248, 248);
      }
    }
    for (let i = 0; i < 720; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(20,24,30,0.065)";
      g.fillRect(r() * 1024, r() * 1024, 5 + r() * 22, 4 + r() * 14);
    }
    // Dark-tint expansion joint seams
    g.fillStyle = "#32373e";
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 7);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 7, 1024);
    // Weathered taxiway oil stains
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "rgba(25,28,32,0.09)";
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 18 + r() * 40, 10 + r() * 22, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });

const emasBlockTex = () =>
  ctex("v2_emasBlockHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#dbd3c3";
    g.fillRect(0, 0, 1024, 1024);
    // Porous cellular concrete micro-grain
    for (let i = 0; i < 900; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.11)" : "rgba(75,66,54,0.11)";
      g.fillRect(r() * 1024, r() * 1024, 4 + r() * 12, 4 + r() * 12);
    }
    // Dark-tint outer block seam & inner chamfer seam
    g.strokeStyle = "#5e564a";
    g.lineWidth = 30;
    g.strokeRect(15, 15, 994, 994);
    g.strokeStyle = "rgba(72,64,54,0.38)";
    g.lineWidth = 7;
    g.strokeRect(64, 64, 896, 896);
    // Subtle stencil seam line across middle
    g.strokeStyle = "rgba(65,58,50,0.22)";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(64, 512);
    g.lineTo(960, 512);
    g.stroke();
  });

const barrierTex = () =>
  ctex("v2_barrierHD", 1024, 512, (g, r) => {
    g.fillStyle = "#de6b2a";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#efe8de";
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 128, 512);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = "rgba(35,25,18,0.07)";
      g.fillRect(r() * 1024, r() * 512, 6 + r() * 18, 4 + r() * 10);
    }
    g.strokeStyle = "#34271e";
    g.lineWidth = 20;
    g.strokeRect(10, 10, 1004, 492);
  });

const oceanWaveTex = () =>
  ctex("v2_oceanWaveHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#295880";
    g.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y += 64) {
      g.fillStyle = y % 128 === 0 ? "rgba(18,42,66,0.28)" : "rgba(64,122,168,0.18)";
      g.fillRect(0, y, 1024, 34);
    }
    for (let i = 0; i < 280; i++) {
      const y = r() * 1024;
      const x = r() * 1024;
      const w = 70 + r() * 190;
      g.fillStyle = i % 3 === 0 ? "rgba(180,225,245,0.24)" : "rgba(20,44,68,0.30)";
      g.fillRect(x, y, w, 6 + r() * 8);
    }
    for (let i = 0; i < 95; i++) {
      g.fillStyle = "rgba(235,248,255,0.36)";
      g.fillRect(r() * 940, r() * 1020, 45 + r() * 95, 4);
    }
  });

const corrugatedMetalTex = () =>
  ctex("v2_hangarMetalHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#9aa1a9";
    g.fillRect(0, 0, 1024, 1024);
    for (let x = 0; x < 1024; x += 32) {
      g.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.12)" : "rgba(24,30,38,0.17)";
      g.fillRect(x, 0, 16, 1024);
    }
    g.fillStyle = "#323a45";
    for (let y = 0; y < 1024; y += 256) {
      g.fillRect(0, y, 1024, 7);
      for (let x = 16; x < 1024; x += 48) {
        g.beginPath();
        g.arc(x, y + 16, 4, 0, Math.PI * 2);
        g.fill();
      }
    }
    for (let i = 0; i < 260; i++) {
      g.fillStyle = "rgba(25,30,36,0.065)";
      g.fillRect(r() * 1024, r() * 1024, 10 + r() * 35, 6 + r() * 20);
    }
  });

const hangarInteriorTex = () =>
  ctex("v2_hangarInteriorHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#2b333d";
    g.fillRect(0, 0, 1024, 1024);
    for (let x = 0; x < 1024; x += 32) {
      g.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.06)" : "rgba(10,14,18,0.25)";
      g.fillRect(x, 0, 16, 1024);
    }
    g.fillStyle = "#1a2028";
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 8);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = "rgba(15,18,22,0.12)";
      g.fillRect(r() * 1024, r() * 1024, 10 + r() * 30, 6 + r() * 16);
    }
  });

const towerShaftTex = () =>
  ctex("v2_towerShaftHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#c8c2b6";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 340; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(40,42,46,0.06)";
      g.fillRect(r() * 1024, r() * 1024, 8 + r() * 24, 6 + r() * 16);
    }
    // Aviation warning stripes
    g.fillStyle = "#b54c38";
    g.fillRect(0, 128, 1024, 128);
    g.fillRect(0, 640, 1024, 128);
    // Concrete panel seams
    g.fillStyle = "#3f454d";
    for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 1024, 6);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 5, 1024);
  });

const hangarSignTex = () =>
  ctex("v2_hangarSignHD", 1024, 256, (g) => {
    g.fillStyle = "#223447";
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = "#e6b84c";
    g.lineWidth = 14;
    g.strokeRect(12, 12, 1000, 232);
    g.fillStyle = "#f5efe6";
    g.font = "900 124px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("HANGAR 04", 512, 134);
  });

const compressorTex = () =>
  ctex("v2_compressorHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#d99b26";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(45,30,10,0.08)";
      g.fillRect(r() * 1024, r() * 1024, 6 + r() * 20, 4 + r() * 12);
    }
    // Panel borders & rivets
    g.strokeStyle = "#4d3818";
    g.lineWidth = 10;
    g.strokeRect(24, 24, 976, 976);
    g.strokeRect(56, 56, 420, 520);
    g.strokeRect(520, 56, 448, 520);
    g.fillStyle = "#3a2b14";
    for (let x = 48; x < 980; x += 64) {
      g.beginPath();
      g.arc(x, 40, 5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x, 984, 5, 0, Math.PI * 2);
      g.fill();
    }
    // Cooling louver slats
    g.fillStyle = "#2d2a26";
    for (let y = 120; y < 500; y += 44) g.fillRect(92, y, 340, 20);
    // Pressure gauge dial on right panel
    g.fillStyle = "#ebe6dc";
    g.beginPath();
    g.arc(744, 240, 66, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "#2d2a26";
    g.lineWidth = 8;
    g.stroke();
    g.beginPath();
    g.moveTo(744, 240);
    g.lineTo(780, 205);
    g.stroke();
    // Hazard stripe band along bottom
    g.fillStyle = "#242629";
    g.fillRect(24, 820, 976, 120);
    g.fillStyle = "#e2b23b";
    for (let x = 24; x < 980; x += 120) g.fillRect(x, 820, 60, 120);
  });

const skylineTex = () =>
  ctex("v2_skylineHD", 1024, 1024, (g) => {
    g.fillStyle = "#46586b";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#344354";
    for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 1024, 8);
    for (let y = 40; y < 980; y += 72) {
      for (let x = 48; x < 976; x += 84) {
        g.fillStyle = (x + y) % 5 === 0 ? "rgba(235,215,165,0.42)" : "rgba(24,34,46,0.55)";
        g.fillRect(x, y, 42, 38);
      }
    }
  });

const coastalHillTex = () =>
  ctex("v2_coastalHillHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#526578";
    g.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024; y += 128) {
      g.fillStyle = y % 256 === 0 ? "rgba(38,50,64,0.28)" : "rgba(105,126,146,0.18)";
      g.fillRect(0, y, 1024, 52);
    }
    g.strokeStyle = "rgba(28,36,46,0.42)";
    g.lineWidth = 4;
    for (let i = 0; i < 65; i++) {
      const x = r() * 940;
      const y = r() * 980;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 30 + r() * 60, y + (r() - 0.5) * 28);
      g.stroke();
    }
    for (let i = 0; i < 220; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(62,86,78,0.34)" : "rgba(88,108,98,0.26)";
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 14 + r() * 34, 8 + r() * 18, r() * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  });

const jetNoseTex = () =>
  ctex("v2_jetNoseHD", 1024, 1024, (g) => {
    g.fillStyle = "#ebe7df";
    g.fillRect(0, 0, 1024, 1024);
    // Belly shade
    g.fillStyle = "#cfd4db";
    g.fillRect(0, 560, 1024, 464);
    // Radome nose cone seam around +Z (u = 0.25 -> x = 256)
    g.strokeStyle = "rgba(55,65,78,0.48)";
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(256, 512, 95, 190, 0, 0, Math.PI * 2);
    g.stroke();
    // Longitudinal panel seams & rivets
    for (const y of [220, 380, 512, 680]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    g.fillStyle = "rgba(48,56,68,0.5)";
    for (let x = 24; x < 1024; x += 32) {
      g.beginPath();
      g.arc(x, 388, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    // Curved multi-pane cockpit windshield painted cleanly on UV (zero Z-fighting)
    g.fillStyle = "#182433";
    g.beginPath();
    g.roundRect(148, 240, 216, 86, 16);
    g.fill();
    g.fillStyle = "rgba(165,205,235,0.28)";
    g.fillRect(160, 252, 192, 22);
    g.strokeStyle = "#ebe7df";
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(148, 240, 216, 86, 16);
    g.stroke();
    for (const mx of [256, 202, 310]) {
      g.beginPath();
      g.moveTo(mx, 238);
      g.lineTo(mx, 328);
      g.stroke();
    }
  });

const jetFuselageTex = () =>
  ctex("v2_jetFuseHD", 1024, 1024, (g) => {
    g.fillStyle = "#ebe7df";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#cfd4db";
    g.fillRect(0, 0, 148, 1024);
    g.fillRect(876, 0, 148, 1024);
    // Airline cheatline stripes
    g.fillStyle = "#2b568a";
    g.fillRect(190, 0, 26, 1024);
    g.fillRect(808, 0, 26, 1024);
    g.fillStyle = "#d9912b";
    g.fillRect(216, 0, 10, 1024);
    g.fillRect(798, 0, 10, 1024);
    // Panel seams & rivets
    g.strokeStyle = "rgba(55,65,78,0.42)";
    g.lineWidth = 3;
    for (let y = 0; y < 1024; y += 128) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
      g.fillStyle = "rgba(48,56,68,0.55)";
      for (let x = 16; x < 1024; x += 28) {
        g.beginPath();
        g.arc(x, y + 8, 2.2, 0, Math.PI * 2);
        g.fill();
      }
    }
    for (const sx of [168, 340, 512, 684, 856]) {
      g.beginPath();
      g.moveTo(sx, 0);
      g.lineTo(sx, 1024);
      g.stroke();
    }
    // Passenger window rows
    for (let y = 90; y < 930; y += 44) {
      for (const wx of [244, 756]) {
        g.fillStyle = "#182433";
        g.beginPath();
        g.roundRect(wx, y, 24, 26, 7);
        g.fill();
        g.fillStyle = "rgba(255,232,175,0.45)";
        g.fillRect(wx + 5, y + 6, 8, 12);
      }
    }
    // Cabin doors
    for (const dy of [80, 860]) {
      for (const dx of [238, 746]) {
        g.strokeStyle = "#36414f";
        g.lineWidth = 4;
        g.strokeRect(dx, dy, 40, 72);
      }
    }
  });

const jetWingTex = () =>
  ctex("v2_jetWingHD", 1024, 1024, (g) => {
    g.fillStyle = "#c8c3ba";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#b0b6be";
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = "#b7b2a8";
    g.fillRect(0, 820, 1024, 204);
    g.strokeStyle = "rgba(50,58,68,0.42)";
    g.lineWidth = 4;
    for (let x = 0; x < 1024; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, 1024);
      g.stroke();
    }
    for (let y = 96; y < 1024; y += 180) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
      g.fillStyle = "rgba(45,52,60,0.48)";
      for (let x = 18; x < 1024; x += 36) {
        g.beginPath();
        g.arc(x, y + 8, 2.5, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.strokeStyle = "#9e4838";
    g.lineWidth = 6;
    g.strokeRect(80, 240, 864, 520);
  });

const jetTailTex = () =>
  ctex("v2_jetTailHD", 1024, 1024, (g) => {
    g.fillStyle = "#2b568a";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#d9912b";
    g.fillRect(0, 740, 1024, 110);
    g.fillStyle = "#ebe7df";
    g.fillRect(0, 850, 1024, 174);
    g.strokeStyle = "rgba(18,28,42,0.45)";
    g.lineWidth = 4;
    for (let y = 128; y < 1024; y += 160) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(740, 0);
    g.lineTo(740, 1024);
    g.stroke();
  });

// ---------------- Beveled & Deformable EMAS Block Geometry ----------------

const buildEmasBlockGeo = (w: number, h: number, d: number, trenchFactor: number) => {
  const geo = new THREE.BoxGeometry(w, h, d, 6, 3, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + h / 2; // shift base to y = 0
    let z = pos.getZ(i);
    // Top-edge bevel taper so every EMAS block has crisp 3D chamfers for InkPass
    if (y > h * 0.72) {
      const t = (y - h * 0.72) / (h * 0.28);
      x *= 1 - 0.055 * t;
      z *= 1 - 0.055 * t;
    }
    const [dx, dy, dz] = deformEmasPoint(x, y, z, trenchFactor);
    pos.setXYZ(i, dx, dy, dz);
  }
  geo.computeVertexNormals();
  return geo;
};

// ---------------- Main Scene Builder ----------------

export const buildAirportV2Scene = (root: THREE.Group): { fgBarrier: THREE.Mesh } => {
  // 1. Coastal Ocean + Seawall + Layered Hills & Skyline (zero bare horizon gaps)
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), lam(0xffffff, rep(oceanWaveTex(), 12, 12)));
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.4, -95);
  root.add(ocean);

  const seawall = new THREE.Mesh(new THREE.BoxGeometry(92, 0.75, 1.5), lam(0xffffff, rep(apronConcreteTex(), 14, 1)));
  seawall.position.set(0, -0.14, -34.2);
  seawall.receiveShadow = true;
  root.add(seawall);

  const skyLineMat = lam(0xffffff, rep(skylineTex(), 1, 2));
  const skyCapMat = lam(0x364454);
  for (const [sx, sz, sw, sh] of [
    [-34, -94, 7, 13], [-26, -92, 6, 11], [-19, -95, 5, 17], [-12, -90, 7, 10],
    [13, -93, 6, 15], [21, -96, 8, 20], [30, -91, 6, 12], [38, -94, 7, 16],
  ] as [number, number, number, number][]) {
    const bld = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 5), skyLineMat);
    bld.position.set(sx, sh / 2 - 0.4, sz);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.65, 1.4, 3.2), skyCapMat);
    roofCap.position.set(sx, sh + 0.3, sz);
    root.add(bld, roofCap);
  }

  const hillMat = lam(0xffffff, rep(coastalHillTex(), 3, 2));
  const farHillMat = lam(0xffffff, rep(coastalHillTex(), 4, 2));
  for (const [hx, hz, hr, far] of [
    [-24, -68, 22, false], [18, -72, 26, false], [0, -82, 30, true], [-48, -86, 28, true], [46, -84, 26, true],
  ] as [number, number, number, boolean][]) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(hr, 20, 14), far ? farHillMat : hillMat);
    h.scale.set(1.9, 0.35, 0.7);
    h.position.set(hx, -2.2, hz);
    root.add(h);
  }

  // Concrete Apron
  const apron = new THREE.Mesh(new THREE.BoxGeometry(90, 0.3, 80), lam(0xffffff, rep(apronConcreteTex(), 14, 12)));
  apron.position.set(0, -0.2, 6);
  apron.receiveShadow = true;
  root.add(apron);

  // 2. 3D Runway Tarmac + Threshold + Edge Beacons
  const runway = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, 48), lam(0xffffff, rep(runwayTarmacTex(), 1, 3)));
  runway.position.set(0, -0.04, 12);
  runway.receiveShadow = true;
  root.add(runway);

  const endStripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 0.5), lam(0xd9a836));
  endStripe.position.set(0, 0.05, -11.8);
  root.add(endStripe);

  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.45) });
  const blueBeaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.4, 2.5) });
  for (let z = -10; z <= 22; z += 4) {
    for (const bx of [-7.2, 7.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.35, 12), lam(0x2e3238));
      post.position.set(bx, 0.18, z);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), z < -2 ? beaconMat : blueBeaconMat);
      bulb.position.set(bx, 0.42, z);
      root.add(post, bulb);
    }
  }

  // 3. Beveled Crushable EMAS Foam Arrestor Bed + Crushed Trench (shared deformEmasPoint)
  const blockMat = lam(0xffffff, emasBlockTex());
  const intactGeo = buildEmasBlockGeo(1.72, 0.54, 1.52, 0);
  const crushedGeo = buildEmasBlockGeo(1.72, 0.38, 1.52, 1.0);
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const isCrushed = row <= 2 && (col === 2 || col === 3);
      const blk = new THREE.Mesh(isCrushed ? crushedGeo : intactGeo, blockMat);
      blk.position.set(-5.4 + col * 1.80, 0, -13.0 - row * 1.60);
      blk.castShadow = true;
      blk.receiveShadow = true;
      root.add(blk);
    }
  }

  // Crushed foam debris chunks along the trench rim
  for (const [fx, fz, fs] of [[-1.6, -13.4, 0.16], [-0.4, -14.2, 0.14], [0.8, -13.8, 0.18], [-1.1, -15.6, 0.15]] as [number, number, number][]) {
    const chunk = new THREE.Mesh(new THREE.DodecahedronGeometry(fs, 0), blockMat);
    chunk.position.set(fx, fs * 0.65, fz);
    chunk.rotation.set(fx * 2, fz, 0.5);
    chunk.castShadow = true;
    root.add(chunk);
  }

  // 4. Torn Concrete Rubble + Compressor Cart + Orange Cones (Beat 2)
  const rubbleMat = lam(0xffffff, apronConcreteTex());
  for (const [rx, rz, rs] of [[-5.2, -5.8, 0.45], [-4.5, -6.4, 0.35], [-5.8, -6.5, 0.50], [-4.9, -5.2, 0.28]] as [number, number, number][]) {
    const rb = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rubbleMat);
    rb.position.set(rx, rs * 0.5, rz);
    rb.rotation.set(rx, rz, 0.4);
    rb.castShadow = true;
    root.add(rb);
  }

  const compCart = new THREE.Group();
  const compBody = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.86, 0.9), lam(0xffffff, compressorTex()));
  compBody.position.y = 0.68;
  compBody.castShadow = true;
  const compTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.1, 0.96), lam(0x3a4048));
  compTopCap.position.y = 1.14;
  const compExhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.32, 16), lam(0x2d3238));
  compExhaust.position.set(-0.45, 1.32, -0.2);
  const compAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.12, 12), lam(0x3a4048));
  compAxle.rotation.x = Math.PI / 2;
  compAxle.position.set(0, 0.24, 0);
  const compWheelMat = lam(0x282b30);
  const compHubMat = lam(0xb8bec4);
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
  const hoseReel = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.34, 24), lam(0x374151));
  hoseReel.rotation.z = Math.PI / 2;
  hoseReel.position.set(0.84, 0.58, 0);
  for (const fx of [0.68, 1.00]) {
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.04, 24), lam(0xb8bec4));
    flange.rotation.z = Math.PI / 2;
    flange.position.set(fx, 0.58, 0);
    compCart.add(flange);
  }
  const towBar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.08), lam(0x3a4048));
  towBar.position.set(-0.95, 0.34, 0);
  towBar.rotation.z = 0.25;
  compCart.add(compBody, compTopCap, compExhaust, compAxle, hoseReel, towBar);
  compCart.position.set(-6.4, 0, -4.6);
  compCart.rotation.y = 0.5;
  root.add(compCart);

  // Orange traffic cones well clear of compressor cart wheels
  const coneMat = lam(0xe05d26);
  const coneBaseMat = lam(0x2d3238);
  for (const [cx, cz] of [[-3.2, -2.8], [-3.8, -8.5], [4.5, -10.5], [5.2, -9.8]] as [number, number][]) {
    const cBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.46), coneBaseMat);
    cBase.position.set(cx, 0.025, cz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.62, 16), coneMat);
    cone.position.set(cx, 0.33, cz);
    cone.castShadow = true;
    root.add(cBase, cone);
  }

  // 5. Open-Bay Corrugated "HANGAR 04" (interior steel columns, trusses, workbench/tool rack, unlit sign, recessed windows)
  const hangarPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.55, 14.3), lam(0x464d56));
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
  const hangarIntFloor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 13.2), lam(0x3a4048));
  hangarIntFloor.position.set(-12.9, -0.02, -6);
  hangarIntFloor.receiveShadow = true;
  const hangarRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(5.2, 5.2, 14.6, 24, 1, false, 0, Math.PI),
    lam(0xffffff, roofHD("#45505c")),
  );
  hangarRoof.rotation.z = Math.PI / 2;
  hangarRoof.rotation.y = Math.PI / 2;
  hangarRoof.position.set(-13.0, 6.8, -6);
  hangarRoof.castShadow = true;

  for (const vz of [-9.5, -2.5]) {
    const ventBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.65, 16), lam(0x3a424c));
    ventBase.position.set(-13.0, 12.1, vz);
    const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 0.24, 16), lam(0x5b6673));
    ventCap.position.set(-13.0, 12.52, vz);
    root.add(ventBase, ventCap);
  }

  const frameMat = lam(0x2d3640);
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
  const doorSlats = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 7.6), lam(0x4b5866));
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
  const toolRack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.35, 2.8), lam(0x3a424c));
  toolRack.position.set(-12.2, 1.75, -7.2);
  const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 2.2), lam(0x47515e));
  shelfFrame.position.set(-14.6, 1.1, -4.5);
  const oilDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 18), lam(0x2b568a));
  oilDrum.position.set(-11.4, 0.46, -4.6);
  oilDrum.castShadow = true;
  root.add(benchTop, benchBody, toolRack, shelfFrame, oilDrum);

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

  const glassMat = lam(0x203246);
  for (const wz of [-11.4, -0.6]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 1.55), frameMat);
    winFrame.position.set(-7.96, 2.6, wz);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 1.25), glassMat);
    winGlass.position.set(-8.02, 2.6, wz);
    const winMullionV = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.1), frameMat);
    winMullionV.position.set(-7.95, 2.6, wz);
    const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 1.75), lam(0x525b66));
    winSill.position.set(-7.88, 1.78, wz);
    root.add(winFrame, winGlass, winMullionV, winSill);
  }

  // 6. Striped Control Tower with Recessed Shaft Windows & Cab Mullions
  const towerPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 4.0), lam(0x464d56));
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
    const sSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 1.36), lam(0x5a626d));
    sSill.position.set(8.72, wy - 0.52, -14);
    root.add(sFrame, sGlass, sSill);
  }
  const towerCab = new THREE.Mesh(
    new THREE.CylinderGeometry(2.72, 2.18, 2.4, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.15, 0.58) }),
  );
  towerCab.position.set(10.5, 14.7, -14);
  const towerCatwalk = new THREE.Mesh(new THREE.CylinderGeometry(3.25, 3.25, 0.34, 8), lam(0x3b444f));
  towerCatwalk.position.set(10.5, 13.55, -14);
  const towerSillRing = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 2.92, 0.24, 8), lam(0x2a313a));
  towerSillRing.position.set(10.5, 13.78, -14);
  const towerCap = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.52, 8), lam(0x8e4332));
  towerCap.position.set(10.5, 16.15, -14);
  const radar = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), lam(0xe2ddd4));
  radar.position.set(10.5, 17.2, -14);
  const towerAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 2.2, 8), lam(0xd8dde4));
  towerAntenna.position.set(11.6, 17.4, -13.2);
  root.add(towerPlinth, towerShaft, towerCatwalk, towerSillRing, towerCab, towerCap, radar, towerAntenna);
  for (let m = 0; m < 8; m++) {
    const ang = (m / 8) * Math.PI * 2 + Math.PI / 8;
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, 0.24), lam(0x28303a));
    mullion.position.set(10.5 + Math.cos(ang) * 2.74, 14.7, -14 + Math.sin(ang) * 2.74);
    const railPost = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.75, 0.10), lam(0x28303a));
    railPost.position.set(10.5 + Math.cos(ang) * 3.16, 14.08, -14 + Math.sin(ang) * 3.16);
    root.add(mullion, railPost);
  }

  // 7. $300M Commercial Airliner on Runway
  const jet = new THREE.Group();
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.6, 32), lam(0xffffff, jetFuselageTex()));
  fuse.rotation.x = Math.PI / 2;
  fuse.position.y = 2.1;
  fuse.castShadow = true;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.15, 32, 16), lam(0xffffff, jetNoseTex()));
  nose.scale.set(1, 0.96, 1.9);
  nose.position.set(0, 2.08, 3.8);
  nose.castShadow = true;
  const tailCone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 1.15, 2.6, 32), lam(0xebe7df));
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 2.18, -5.0);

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
    jet.add(fairing);
  }
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 1.15), wingMat);
  hStab.position.set(0, 2.25, -5.4);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 1.7), lam(0xffffff, jetTailTex()));
  tail.position.set(0, 3.55, -5.0);
  tail.rotation.x = -0.24;
  tail.castShadow = true;

  for (const ex of [-2.8, 2.8]) {
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.8, 24), lam(0xdad6ce));
    cowl.rotation.x = Math.PI / 2;
    cowl.position.set(ex, 1.22, 0.45);
    cowl.castShadow = true;
    const intakeLip = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 10, 24), lam(0xb8bec4));
    intakeLip.position.set(ex, 1.22, 1.35);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.12, 24), lam(0x161b22));
    intake.rotation.x = Math.PI / 2;
    intake.position.set(ex, 1.22, 1.32);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 16), lam(0x2b568a));
    spinner.rotation.x = Math.PI / 2;
    spinner.position.set(ex, 1.22, 1.44);
    const exhaust = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 16), lam(0x3a3f47));
    exhaust.rotation.x = -Math.PI / 2;
    exhaust.position.set(ex, 1.22, -0.58);
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, 1.1), lam(0x888d94));
    pylon.position.set(ex, 1.55, 0.35);
    jet.add(cowl, intakeLip, intake, spinner, exhaust, pylon);
  }

  const gearMat = lam(0x22262c);
  const strutMat = lam(0x9ca3af);
  const hubMat = lam(0xd1d5db);
  for (const [gx, gz] of [[0, 4.1], [-1.5, -0.5], [1.5, -0.5]] as [number, number][]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 12), strutMat);
    strut.position.set(gx, 0.9, gz);
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), strutMat);
    brace.position.set(gx, 1.05, gz - 0.25);
    brace.rotation.x = 0.55;
    jet.add(strut, brace);
    for (const wx of [-0.16, 0.16]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 20), gearMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(gx + wx, 0.32, gz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 16), hubMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(gx + wx, 0.32, gz);
      jet.add(tire, rim);
    }
  }

  const noseLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.2, 1.5) }),
  );
  noseLight.position.set(0, 1.65, 5.95);
  jet.add(fuse, nose, tailCone, wingL, wingR, wingletL, wingletR, hStab, tail, noseLight);
  jet.position.set(0.5, 0, 6.5);
  jet.rotation.y = Math.PI;
  root.add(jet);

  // 8. FOREGROUND Runway Safety Barrier (>= 2.0 m from lens)
  const fgBarrier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.35), lam(0xffffff, barrierTex()));
  fgBarrier.position.set(-3.2, 0.38, 11.5);
  fgBarrier.rotation.y = 0.35;
  fgBarrier.castShadow = true;
  root.add(fgBarrier);

  return { fgBarrier };
};
