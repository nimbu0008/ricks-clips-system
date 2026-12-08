import * as THREE from "three";
import { twoTone } from "../demo10s/shade";
import { ctex, rep, roofHD } from "../demo10s/paint";

const lam = (color: number, map?: THREE.Texture) =>
  twoTone(new THREE.MeshLambertMaterial({ color: map ? 0xffffff : color, ...(map ? { map } : {}) }));

const unlit = (map: THREE.Texture) =>
  new THREE.MeshBasicMaterial({ color: 0xffffff, map });

const runwayTarmacTex = () =>
  ctex("runwayTarmacHD3", 1024, 1024, (g, r) => {
    g.fillStyle = "#454a52";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 480; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(15,18,22,0.065)";
      g.fillRect(r() * 1024, r() * 1024, 6 + r() * 20, 3 + r() * 10);
    }
    // Tire skid marks
    g.fillStyle = "rgba(22,24,28,0.28)";
    g.fillRect(420, 0, 26, 1024);
    g.fillRect(578, 0, 26, 1024);
    // Concrete slab seams
    g.fillStyle = "#24272c";
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 6);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 6, 1024);
    // Dashed white runway centerline
    g.fillStyle = "#ebe6dc";
    for (let y = 32; y < 1024; y += 256) g.fillRect(486, y, 52, 140);
  });

const apronConcreteTex = () =>
  ctex("apronConcreteHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#6c7178";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 650; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(20,24,30,0.06)";
      g.fillRect(r() * 1024, r() * 1024, 6 + r() * 24, 4 + r() * 14);
    }
    // Expansion joint seams
    g.fillStyle = "#363b42";
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 6);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 6, 1024);
    // Subtle weathered taxiway oil stains
    for (let i = 0; i < 14; i++) {
      g.fillStyle = "rgba(25,28,32,0.08)";
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 18 + r() * 40, 10 + r() * 22, r() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  });

const emasBlockTex = () =>
  ctex("emasBlockHD3", 1024, 1024, (g, r) => {
    g.fillStyle = "#dcd4c4";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 720; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(80,72,60,0.10)";
      g.fillRect(r() * 1024, r() * 1024, 4 + r() * 12, 4 + r() * 12);
    }
    g.strokeStyle = "#6e6558";
    g.lineWidth = 30;
    g.strokeRect(15, 15, 994, 994);
    // Inner chamfer seam
    g.strokeStyle = "rgba(75,68,58,0.35)";
    g.lineWidth = 6;
    g.strokeRect(64, 64, 896, 896);
  });

const barrierTex = () =>
  ctex("barrierHD3", 1024, 512, (g, r) => {
    g.fillStyle = "#e06d2c";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#f2ece4";
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 128, 512);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = "rgba(35,25,18,0.06)";
      g.fillRect(r() * 1024, r() * 512, 6 + r() * 18, 4 + r() * 10);
    }
    g.strokeStyle = "#3a2c22";
    g.lineWidth = 18;
    g.strokeRect(9, 9, 1006, 494);
  });

const oceanWaveTex = () =>
  ctex("oceanWaveHD2", 1024, 1024, (g, r) => {
    g.fillStyle = "#295880";
    g.fillRect(0, 0, 1024, 1024);
    // Layered tonal swell bands
    for (let y = 0; y < 1024; y += 64) {
      g.fillStyle = y % 128 === 0 ? "rgba(18,42,66,0.28)" : "rgba(64,122,168,0.18)";
      g.fillRect(0, y, 1024, 34);
    }
    for (let i = 0; i < 260; i++) {
      const y = r() * 1024;
      const x = r() * 1024;
      const w = 70 + r() * 190;
      g.fillStyle = i % 3 === 0 ? "rgba(180,225,245,0.24)" : "rgba(20,44,68,0.30)";
      g.fillRect(x, y, w, 6 + r() * 8);
    }
    // Crisp painted whitecap wave crests
    for (let i = 0; i < 90; i++) {
      g.fillStyle = "rgba(235,248,255,0.36)";
      g.fillRect(r() * 940, r() * 1020, 45 + r() * 95, 4);
    }
  });

const corrugatedMetalTex = () =>
  ctex("hangarMetalHD2", 1024, 1024, (g, r) => {
    g.fillStyle = "#9da3ab";
    g.fillRect(0, 0, 1024, 1024);
    for (let x = 0; x < 1024; x += 32) {
      g.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.12)" : "rgba(25,32,40,0.16)";
      g.fillRect(x, 0, 16, 1024);
    }
    g.fillStyle = "#343d48";
    for (let y = 0; y < 1024; y += 256) {
      g.fillRect(0, y, 1024, 7);
      for (let x = 16; x < 1024; x += 48) {
        g.beginPath(); g.arc(x, y + 16, 4, 0, Math.PI * 2); g.fill();
      }
    }
    for (let i = 0; i < 240; i++) {
      g.fillStyle = "rgba(25,30,36,0.06)";
      g.fillRect(r() * 1024, r() * 1024, 10 + r() * 35, 6 + r() * 20);
    }
  });

const towerShaftTex = () =>
  ctex("towerShaftHD2", 1024, 1024, (g, r) => {
    g.fillStyle = "#c8c2b6";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 320; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(40,42,46,0.06)";
      g.fillRect(r() * 1024, r() * 1024, 8 + r() * 24, 6 + r() * 16);
    }
    g.fillStyle = "#b54c38";
    g.fillRect(0, 128, 1024, 128);
    g.fillRect(0, 640, 1024, 128);
    // Concrete panel seams & rivets
    g.fillStyle = "#3f454d";
    for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 1024, 6);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 5, 1024);
    g.fillStyle = "#202b38";
    for (let y = 300; y < 960; y += 190) g.fillRect(430, y, 164, 68);
  });

const hangarSignTex = () =>
  ctex("hangarSignHD2", 1024, 256, (g) => {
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
  ctex("compressorHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#d99b26";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 200; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(45,30,10,0.07)";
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
      g.beginPath(); g.arc(x, 40, 5, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x, 984, 5, 0, Math.PI * 2); g.fill();
    }
    // Cooling louver slats
    g.fillStyle = "#2d2a26";
    for (let y = 120; y < 500; y += 44) g.fillRect(92, y, 340, 20);
    // Hazard stripe band along bottom
    g.fillStyle = "#242629";
    g.fillRect(24, 820, 976, 120);
    g.fillStyle = "#e2b23b";
    for (let x = 24; x < 980; x += 120) g.fillRect(x, 820, 60, 120);
  });

const skylineTex = () =>
  ctex("skylineHD", 1024, 1024, (g) => {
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
  ctex("coastalHillHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#526578";
    g.fillRect(0, 0, 1024, 1024);
    // Layered rock strata & ridge bands
    for (let y = 0; y < 1024; y += 128) {
      g.fillStyle = y % 256 === 0 ? "rgba(38,50,64,0.28)" : "rgba(105,126,146,0.18)";
      g.fillRect(0, y, 1024, 52);
    }
    // Painted rock crags & dark crevices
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
    // Muted coastal foliage/scrub patches
    for (let i = 0; i < 220; i++) {
      g.fillStyle = i % 2 === 0 ? "rgba(62,86,78,0.34)" : "rgba(88,108,98,0.26)";
      g.beginPath();
      g.ellipse(r() * 1024, r() * 1024, 14 + r() * 34, 8 + r() * 18, r() * 0.4, 0, Math.PI * 2);
      g.fill();
    }
  });

const hangarInteriorTex = () =>
  ctex("hangarInteriorHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#2b333d";
    g.fillRect(0, 0, 1024, 1024);
    for (let x = 0; x < 1024; x += 32) {
      g.fillStyle = x % 64 === 0 ? "rgba(255,255,255,0.06)" : "rgba(10,14,18,0.24)";
      g.fillRect(x, 0, 16, 1024);
    }
    g.fillStyle = "#1c222a";
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 8);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = "rgba(15,18,22,0.12)";
      g.fillRect(r() * 1024, r() * 1024, 10 + r() * 30, 6 + r() * 16);
    }
  });

const jetNoseTex = () =>
  ctex("jetNoseHD", 1024, 1024, (g) => {
    g.fillStyle = "#ebe7df";
    g.fillRect(0, 0, 1024, 1024);
    // Belly shade (lower half of sphere v < 0.5 -> Canvas y > 512)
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
      g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
    }
    g.fillStyle = "rgba(48,56,68,0.5)";
    for (let x = 24; x < 1024; x += 32) {
      g.beginPath(); g.arc(x, 388, 2.2, 0, Math.PI * 2); g.fill();
    }
    // Clean painted wrap-around cockpit windshield centered at x=256 (u=0.25, +Z front), y=245..345
    g.fillStyle = "#182433";
    g.beginPath();
    g.roundRect(148, 240, 216, 86, 16);
    g.fill();
    // Subtle sky reflection band inside windshield
    g.fillStyle = "rgba(165,205,235,0.28)";
    g.fillRect(160, 252, 192, 22);
    // Crisp windshield frame & mullions
    g.strokeStyle = "#ebe7df";
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(148, 240, 216, 86, 16);
    g.stroke();
    for (const mx of [256, 202, 310]) {
      g.beginPath(); g.moveTo(mx, 238); g.lineTo(mx, 328); g.stroke();
    }
  });

const jetFuselageTex = () =>
  ctex("jetFuseHD2", 1024, 1024, (g) => {
    g.fillStyle = "#ebe7df";
    g.fillRect(0, 0, 1024, 1024);
    // Belly shade around u=0 / u=1 (CylinderGeometry theta=0 rotates to -Y under rotation.x = +PI/2)
    g.fillStyle = "#cfd4db";
    g.fillRect(0, 0, 148, 1024);
    g.fillRect(876, 0, 148, 1024);
    // Airline cheatline stripe on both sides of cylinder UV (around x=256 and x=768)
    g.fillStyle = "#2b568a";
    g.fillRect(190, 0, 26, 1024);
    g.fillRect(808, 0, 26, 1024);
    g.fillStyle = "#d9912b";
    g.fillRect(216, 0, 10, 1024);
    g.fillRect(798, 0, 10, 1024);
    // Circumferential & longitudinal fuselage panel seams + rivets
    g.strokeStyle = "rgba(55,65,78,0.42)";
    g.lineWidth = 3;
    for (let y = 0; y < 1024; y += 128) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
      g.fillStyle = "rgba(48,56,68,0.55)";
      for (let x = 16; x < 1024; x += 28) {
        g.beginPath(); g.arc(x, y + 8, 2.2, 0, Math.PI * 2); g.fill();
      }
    }
    for (const sx of [168, 340, 512, 684, 856]) {
      g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, 1024); g.stroke();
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
  ctex("jetWingHD", 1024, 1024, (g) => {
    g.fillStyle = "#c8c3ba";
    g.fillRect(0, 0, 1024, 1024);
    // Leading edge metallic strip
    g.fillStyle = "#b0b6be";
    g.fillRect(0, 0, 1024, 96);
    // Trailing edge flap/aileron zone
    g.fillStyle = "#b7b2a8";
    g.fillRect(0, 820, 1024, 204);
    // Panel seams & rivets
    g.strokeStyle = "rgba(50,58,68,0.42)";
    g.lineWidth = 4;
    for (let x = 0; x < 1024; x += 128) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke();
    }
    for (let y = 96; y < 1024; y += 180) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
      g.fillStyle = "rgba(45,52,60,0.48)";
      for (let x = 18; x < 1024; x += 36) {
        g.beginPath(); g.arc(x, y + 8, 2.5, 0, Math.PI * 2); g.fill();
      }
    }
    // No-step warning line
    g.strokeStyle = "#9e4838";
    g.lineWidth = 6;
    g.strokeRect(80, 240, 864, 520);
  });

const jetTailTex = () =>
  ctex("jetTailHD", 1024, 1024, (g) => {
    g.fillStyle = "#2b568a";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#d9912b";
    g.fillRect(0, 740, 1024, 110);
    g.fillStyle = "#ebe7df";
    g.fillRect(0, 850, 1024, 174);
    g.strokeStyle = "rgba(18,28,42,0.45)";
    g.lineWidth = 4;
    for (let y = 128; y < 1024; y += 160) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
    }
    // Rudder hinge seam
    g.beginPath(); g.moveTo(740, 0); g.lineTo(740, 1024); g.stroke();
  });

export const buildAirportScene = (root: THREE.Group) => {
  // 1. Coastal Ocean with layered 1024px painted wave textures + seawall + distant city/mountain silhouettes
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(360, 360), lam(0xffffff, rep(oceanWaveTex(), 12, 12)));
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.4, -95);
  root.add(ocean);

  // Coastal seawall / breakwater along far apron edge
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(92, 0.7, 1.4), lam(0xffffff, rep(apronConcreteTex(), 14, 1)));
  seawall.position.set(0, -0.15, -34.2);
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

  const apron = new THREE.Mesh(new THREE.BoxGeometry(90, 0.3, 80), lam(0xffffff, rep(apronConcreteTex(), 14, 12)));
  apron.position.set(0, -0.2, 6);
  apron.receiveShadow = true;
  root.add(apron);

  // 2. 3D Runway Tarmac
  const runway = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, 48), lam(0xffffff, rep(runwayTarmacTex(), 1, 3)));
  runway.position.set(0, -0.04, 12);
  runway.receiveShadow = true;
  root.add(runway);

  // Yellow threshold bar & runway edge lights (HDR emissive for Bloom!)
  const endStripe = new THREE.Mesh(new THREE.BoxGeometry(14, 0.05, 0.5), lam(0xd9a836));
  endStripe.position.set(0, 0.05, -11.8);
  root.add(endStripe);

  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.45) }); // HDR > 1.0 for Bloom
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

  // 3. Crushable EMAS Foam Arrestor Bed (individual 3D blocks + crushed trench on one side)
  const blockMat = lam(0xffffff, emasBlockTex());
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 7; col++) {
      const isCrushed = row <= 1 && (col === 2 || col === 3);
      const h = isCrushed ? 0.22 : 0.54;
      const blk = new THREE.Mesh(new THREE.BoxGeometry(1.72, h, 1.52), blockMat);
      blk.position.set(-5.4 + col * 1.80, h / 2, -13.0 - row * 1.60);
      blk.castShadow = true;
      blk.receiveShadow = true;
      root.add(blk);
    }
  }

  // Torn concrete rubble chunks & yellow compressor cart + jackhammer near hangar apron (Frame 2!)
  const rubbleMat = lam(0xffffff, apronConcreteTex());
  for (const [rx, rz, rs] of [[-5.2, -5.8, 0.45], [-4.5, -6.4, 0.35], [-5.8, -6.5, 0.50], [-4.9, -5.2, 0.28]] as [number, number, number][]) {
    const rb = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rubbleMat);
    rb.position.set(rx, rs * 0.5, rz);
    rb.rotation.set(rx, rz, 0.4);
    rb.castShadow = true;
    root.add(rb);
  }
  // Machinery / Compressor Cart (smooth 24-segment wheels with hubcaps, hose reel, textured body)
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
  // Hose reel with side flanges + coiled hose + tow bar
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

  // Stacked Orange Traffic Cones (with square base plates, clear of compressor cart)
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

  // 4. Airport Hangar (left, x = -13.0, z = -6) with real recessed interior, trusses, workbench/tool rack & visible signage!
  const hangarPlinth = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.55, 14.3), lam(0x464d56));
  hangarPlinth.position.set(-13.0, 0.275, -6);
  hangarPlinth.receiveShadow = true;
  const extMetalMat = lam(0xffffff, rep(corrugatedMetalTex(), 2, 1));
  const intMetalMat = lam(0xffffff, rep(hangarInteriorTex(), 2, 1));
  // Exterior shell walls leaving the front bay (-9.8 < z < -2.2, y < 4.0) genuinely open & recessed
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
  // Dark corrugated interior back wall + floor slab
  const hangarIntBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 6.4, 13.0), intMetalMat);
  hangarIntBack.position.set(-17.42, 3.2, -6);
  hangarIntBack.receiveShadow = true;
  const hangarIntFloor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, 13.2), lam(0x3a4048));
  hangarIntFloor.position.set(-12.9, -0.02, -6);
  hangarIntFloor.receiveShadow = true;
  const hangarRoof = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 14.6, 24, 1, false, 0, Math.PI), lam(0xffffff, roofHD("#45505c")));
  hangarRoof.rotation.z = Math.PI / 2;
  hangarRoof.rotation.y = Math.PI / 2;
  hangarRoof.position.set(-13.0, 6.8, -6);
  hangarRoof.castShadow = true;
  // Rooftop vent stacks
  for (const vz of [-9.5, -2.5]) {
    const ventBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.65, 16), lam(0x3a424c));
    ventBase.position.set(-13.0, 12.1, vz);
    const ventCap = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 0.24, 16), lam(0x5b6673));
    ventCap.position.set(-13.0, 12.52, vz);
    root.add(ventBase, ventCap);
  }
  // Framed hangar doorway + lower/closer "HANGAR 04" sign visible in Shot 2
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
    hangarIntBack, hangarIntFloor, hangarRoof, doorLeft, doorRight, doorLintel, signBacking, hangarSign, doorSlats
  );

  // Visible interior steel roof/wall trusses + columns inside the recessed bay
  for (const tx of [-15.2, -12.6, -10.0]) {
    const colN = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.2, 0.28), frameMat);
    colN.position.set(tx, 2.6, -9.6);
    const colS = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.2, 0.28), frameMat);
    colS.position.set(tx, 2.6, -2.4);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 7.4), frameMat);
    beam.position.set(tx, 4.85, -6);
    root.add(colN, colS, beam);
  }

  // Interior workbench, tool rack & shelving props (replacing flat bayCrate)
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

  // Structural steel roof trusses spanning under the hangar lintel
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

  // 3D Recessed Hangar Windows with frames, sills, and mullions on front-facing wall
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

  // 5. Control Tower (right, x = +10.5, z = -14) with plinth, textured shaft, recessed windows, catwalk rail, cab glass & mullions!
  const towerPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.75, 4.0), lam(0x464d56));
  towerPlinth.position.set(10.5, 0.375, -14);
  towerPlinth.receiveShadow = true;
  const towerShaft = new THREE.Mesh(new THREE.BoxGeometry(3.4, 13.5, 3.4), lam(0xffffff, rep(towerShaftTex(), 1, 3)));
  towerShaft.position.set(10.5, 6.75, -14);
  towerShaft.castShadow = true;
  // 3D recessed shaft window frames & sills facing runway (-X)
  for (const wy of [4.2, 7.0, 9.8]) {
    const sFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 1.2), frameMat);
    sFrame.position.set(8.78, wy, -14);
    const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.76, 0.96), glassMat);
    sGlass.position.set(8.74, wy, -14);
    const sSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 1.36), lam(0x5a626d));
    sSill.position.set(8.72, wy - 0.52, -14);
    root.add(sFrame, sGlass, sSill);
  }
  const towerCab = new THREE.Mesh(new THREE.CylinderGeometry(2.72, 2.18, 2.4, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 1.15, 0.58) }));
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

  // Distant coastal hills (layered silhouettes with 1024px painted terrain/rock/foliage texture)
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

  // 6. $300M Commercial Airliner on Runway (1024px panel seams/rivets, cockpit glass + mullions, swept wings + winglets, turbofans, tricycle gear!)
  const jet = new THREE.Group();
  const fuseMat = lam(0xffffff, jetFuselageTex());
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 7.6, 32), fuseMat);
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
  // Swept main wings + winglets + flap track fairings + horizontal stabilizers + vertical tail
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
  // Twin under-wing turbofan engines (cowling + intake lip + dark intake + fan spinner + exhaust + pylon)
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
  // Tricycle landing gear (nose + twin main bogies with hubcaps & struts)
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
  // Nose landing light (cockpit windshield is cleanly painted on nose UV to eliminate Z-fighting)
  const noseLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.2, 1.5) }));
  noseLight.position.set(0, 1.65, 5.95);
  jet.add(fuse, nose, tailCone, wingL, wingR, wingletL, wingletR, hStab, tail, noseLight);
  jet.position.set(0.5, 0, 6.5);
  jet.rotation.y = Math.PI; // nose pointing toward -Z (toward EMAS!)
  root.add(jet);

  // 7. FOREGROUND Runway Safety Barrier (>= 2.4 m from lens)
  const fgBarrier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.35), lam(0xffffff, barrierTex()));
  fgBarrier.position.set(-3.2, 0.38, 11.5);
  fgBarrier.rotation.y = 0.35;
  fgBarrier.castShadow = true;
  root.add(fgBarrier);

  return { fgBarrier };
};
