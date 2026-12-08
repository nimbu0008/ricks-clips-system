import { ctex, jit } from "../demo10s/paint";

const hash21 = (col: number, row: number) => {
  const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453123;
  return n - Math.floor(n);
};

/** 2048×2048 weathered runway tarmac (#3b414c) with crisp 1-3px mineral grain (zero blocky squares), cracks, skids & "27L". */
export const runwayTarmacTex = () =>
  ctex("e3v2_runwayTarmac2K", 2048, 2048, (g, r) => {
    g.fillStyle = "#3b414c";
    g.fillRect(0, 0, 2048, 2048);

    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const h = hash21(col, row);
        g.fillStyle = jit(() => (h + 0.5) % 1, "#3b414c", 0.14, 5, 0.12);
        g.fillRect(col * 256 + 4, row * 256 + 4, 248, 248);
        g.fillStyle = "rgba(244,246,248,0.08)";
        g.fillRect(col * 256 + 4, row * 256 + 4, 248, 3);
        g.fillRect(col * 256 + 4, row * 256 + 4, 3, 248);
        g.fillStyle = "rgba(12,14,20,0.18)";
        g.fillRect(col * 256 + 4, row * 256 + 249, 248, 3);
      }
    }

    // Crisp high-frequency 1-3px mineral asphalt aggregate (zero blocky rectangles)
    for (let i = 0; i < 24000; i++) {
      const sz = 1 + r() * 2.2;
      g.fillStyle = r() > 0.48 ? "rgba(244,246,248,0.13)" : "rgba(12,16,22,0.19)";
      g.fillRect(r() * 2048, r() * 2048, sz, sz);
    }

    // Fine branching surface cracks
    g.strokeStyle = "rgba(18,22,32,0.52)";
    g.lineWidth = 2.2;
    for (let i = 0; i < 75; i++) {
      let cx = r() * 2048;
      let cy = r() * 2048;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (r() - 0.5) * 70;
        cy += (r() - 0.5) * 80;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }

    // Dual rubber tire skid marks + weaving emergency braking streaks
    g.fillStyle = "rgba(16,18,24,0.44)";
    g.fillRect(832, 0, 58, 2048);
    g.fillRect(1160, 0, 58, 2048);
    g.strokeStyle = "rgba(14,16,22,0.34)";
    g.lineWidth = 16;
    for (let i = 0; i < 6; i++) {
      const ox = (i - 2.5) * 26;
      g.beginPath();
      g.moveTo(860 + ox, 0);
      g.bezierCurveTo(840 + ox, 680, 885 + ox, 1360, 855 + ox, 2048);
      g.stroke();
      g.beginPath();
      g.moveTo(1188 + ox, 0);
      g.bezierCurveTo(1168 + ox, 680, 1212 + ox, 1360, 1182 + ox, 2048);
      g.stroke();
    }

    g.fillStyle = "#1c2028";
    for (let y = 0; y < 2048; y += 256) g.fillRect(0, y, 2048, 7);
    for (let x = 0; x < 2048; x += 256) g.fillRect(x, 0, 7, 2048);

    g.fillStyle = "#f4f6f8";
    g.fillRect(56, 0, 28, 2048);
    g.fillRect(1964, 0, 28, 2048);

    for (let px = 140; px <= 1820; px += 180) {
      if (Math.abs(px - 1024) > 260) {
        g.fillStyle = "#f4f6f8";
        g.fillRect(px, 56, 88, 230);
      }
    }
    g.save();
    g.fillStyle = "#f4f6f8";
    g.font = "900 172px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("27L", 1024, 196);
    g.restore();

    g.fillStyle = "#f4f6f8";
    for (let y = 410; y < 2048; y += 280) {
      g.fillRect(980, y, 88, 160);
      g.fillStyle = "rgba(28,32,40,0.16)";
      g.fillRect(980, y + 24, 88, 8);
      g.fillStyle = "#f4f6f8";
    }
  });

/** 2048×2048 crisp mineral concrete apron (#3a404a) with expansion joints, hairline cracks, oil stains & fine grain. */
export const apronConcreteTex = () =>
  ctex("e3v2_apronConcrete2K", 2048, 2048, (g, r) => {
    g.fillStyle = "#3a404a";
    g.fillRect(0, 0, 2048, 2048);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        g.fillStyle = jit(r, "#3a404a", 0.14, 5, 0.12);
        g.fillRect(col * 256 + 4, row * 256 + 4, 248, 248);
        g.fillStyle = "rgba(244,246,248,0.09)";
        g.fillRect(col * 256 + 4, row * 256 + 4, 248, 3);
        g.fillRect(col * 256 + 4, row * 256 + 4, 3, 248);
        g.fillStyle = "rgba(12,14,20,0.20)";
        g.fillRect(col * 256 + 4, row * 256 + 249, 248, 3);
      }
    }
    // Crisp 1-3px mineral concrete grain (zero blocky squares)
    for (let i = 0; i < 26000; i++) {
      const sz = 1 + r() * 2.2;
      g.fillStyle = r() > 0.48 ? "rgba(244,246,248,0.13)" : "rgba(12,16,22,0.19)";
      g.fillRect(r() * 2048, r() * 2048, sz, sz);
    }
    // Hairline concrete cracks & weathered oil stains
    g.strokeStyle = "rgba(16,20,28,0.48)";
    g.lineWidth = 2;
    for (let i = 0; i < 65; i++) {
      let cx = r() * 2048;
      let cy = r() * 2048;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (r() - 0.5) * 75;
        cy += (r() - 0.5) * 75;
        g.lineTo(cx, cy);
      }
      g.stroke();
    }
    for (let i = 0; i < 24; i++) {
      const ox = r() * 2048;
      const oy = r() * 2048;
      const rad = 22 + r() * 42;
      const og = g.createRadialGradient(ox, oy, 2, ox, oy, rad);
      og.addColorStop(0, "rgba(16,18,24,0.28)");
      og.addColorStop(1, "rgba(16,18,24,0)");
      g.fillStyle = og;
      g.beginPath();
      g.arc(ox, oy, rad, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#181c24";
    for (let y = 0; y < 2048; y += 256) g.fillRect(0, y, 2048, 7);
    for (let x = 0; x < 2048; x += 256) g.fillRect(x, 0, 7, 2048);
  });

export const oceanWaveTex = () =>
  ctex("e3_oceanCellHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#2b5d8f";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 140; i++) {
      const cx = r() * 1024;
      const cy = r() * 1024;
      const rad = 45 + r() * 95;
      const grad = g.createRadialGradient(cx, cy, rad * 0.15, cx, cy, rad);
      if (i % 2 === 0) {
        grad.addColorStop(0, "rgba(72,138,192,0.22)");
        grad.addColorStop(1, "rgba(43,93,143,0)");
      } else {
        grad.addColorStop(0, "rgba(20,46,82,0.24)");
        grad.addColorStop(1, "rgba(43,93,143,0)");
      }
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
    }
    g.strokeStyle = "rgba(195,228,250,0.20)";
    g.lineWidth = 3;
    for (let i = 0; i < 65; i++) {
      const x = r() * 900;
      const y = r() * 1024;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 48, y - 12 + r() * 24, x + 96, y);
      g.stroke();
    }
  });

export const emasBlockTex = () =>
  ctex("e3_emasBlockHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#d9d4c7";
    g.fillRect(0, 0, 1024, 1024);
    for (let qy = 0; qy < 2; qy++) {
      for (let qx = 0; qx < 2; qx++) {
        g.fillStyle = jit(r, "#d9d4c7", 0.08, 4, 0.08);
        g.fillRect(qx * 512, qy * 512, 512, 512);
      }
    }
    for (let i = 0; i < 1100; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(248,246,240,0.12)" : "rgba(58,54,48,0.12)";
      g.fillRect(r() * 1024, r() * 1024, 3 + r() * 9, 3 + r() * 9);
    }
    g.strokeStyle = "#48443e";
    g.lineWidth = 24;
    g.strokeRect(12, 12, 1000, 1000);
    g.strokeStyle = "#32302c";
    g.lineWidth = 6;
    g.strokeRect(48, 48, 928, 928);
    g.fillStyle = "#f5b82e";
    g.fillRect(48, 48, 928, 34);
    g.fillStyle = "#201628";
    for (let hx = 48; hx < 950; hx += 96) g.fillRect(hx, 48, 48, 34);
    g.fillStyle = "rgba(52,48,42,0.35)";
    g.fillRect(509, 82, 6, 894);
    g.fillRect(48, 509, 928, 6);
  });

export const hazardStripeTex = () =>
  ctex("e3_hazardStripeHD", 1024, 256, (g, r) => {
    g.fillStyle = "#f5b82e";
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#201628";
    for (let x = -256; x < 1280; x += 128) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + 64, 0);
      g.lineTo(x + 192, 256);
      g.lineTo(x + 128, 256);
      g.closePath();
      g.fill();
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = "rgba(30,28,38,0.12)";
      g.fillRect(r() * 1024, r() * 256, 6 + r() * 18, 4 + r() * 10);
    }
  });

export const taxiwaySignTex = (label: string, bg: string, fg: string) =>
  ctex(`e3_sign_${label}`, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = fg;
    g.lineWidth = 12;
    g.strokeRect(14, 14, 484, 228);
    g.fillStyle = fg;
    g.font = label.length <= 4 ? "900 132px Arial, sans-serif" : "900 72px Arial, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(label, 256, 132);
  });

export const windsockTex = () =>
  ctex("e3_windsockHD", 512, 256, (g) => {
    g.fillStyle = "#e05a26";
    g.fillRect(0, 0, 512, 256);
    g.fillStyle = "#f5efe6";
    for (let y = 52; y < 256; y += 102) g.fillRect(0, y, 512, 50);
    g.strokeStyle = "#3a2826";
    g.lineWidth = 6;
    for (let y = 0; y <= 256; y += 51) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(512, y);
      g.stroke();
    }
  });

export const barrierTex = () =>
  ctex("e3_barrierHD", 1024, 512, (g, r) => {
    g.fillStyle = "#de6b2a";
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = "#f5efe6";
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 128, 512);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = "rgba(35,28,32,0.07)";
      g.fillRect(r() * 1024, r() * 512, 6 + r() * 18, 4 + r() * 10);
    }
    g.strokeStyle = "#34272a";
    g.lineWidth = 20;
    g.strokeRect(10, 10, 1004, 492);
  });

export const toolChestTex = () =>
  ctex("e3v2_toolChestHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#b8382c";
    g.fillRect(0, 0, 1024, 1024);
    g.strokeStyle = "#282c36";
    g.lineWidth = 18;
    g.strokeRect(18, 18, 988, 988);
    // 5 recessed tool drawers with brushed metal pulls
    for (let y = 64; y < 860; y += 160) {
      g.fillStyle = jit(r, "#a83228", 0.08, 3, 0.08);
      g.fillRect(64, y, 896, 132);
      g.strokeStyle = "#222630";
      g.lineWidth = 8;
      g.strokeRect(64, y, 896, 132);
      g.fillStyle = "#d4dae2";
      g.fillRect(240, y + 26, 544, 22);
      g.strokeStyle = "#48505e";
      g.lineWidth = 4;
      g.strokeRect(240, y + 26, 544, 22);
    }
  });

export const corrugatedMetalTex = () =>
  ctex("e3v2_hangarMetal2K", 2048, 2048, (g, r) => {
    g.fillStyle = "#82968b";
    g.fillRect(0, 0, 2048, 2048);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = jit(r, "#82968b", 0.12, 5, 0.12);
        g.fillRect(col * 512, row * 512, 512, 512);
      }
    }
    // Crisp high-frequency vertical corrugated ribs (every 32px at 2K)
    for (let x = 0; x < 2048; x += 32) {
      g.fillStyle = "rgba(244,246,248,0.14)";
      g.fillRect(x, 0, 8, 2048);
      g.fillStyle = "rgba(22,28,38,0.22)";
      g.fillRect(x + 14, 0, 10, 2048);
    }
    g.fillStyle = "#323e38";
    for (let y = 0; y < 2048; y += 512) {
      g.fillRect(0, y, 2048, 10);
      for (let x = 24; x < 2048; x += 64) {
        g.beginPath();
        g.arc(x, y + 24, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
    for (let x = 0; x < 2048; x += 512) g.fillRect(x, 0, 8, 2048);
    const ao = g.createLinearGradient(0, 1760, 0, 2048);
    ao.addColorStop(0, "rgba(20,26,32,0)");
    ao.addColorStop(1, "rgba(20,26,32,0.24)");
    g.fillStyle = ao;
    g.fillRect(0, 1760, 2048, 288);
  });

export const hangarInteriorTex = () =>
  ctex("e3v2_hangarInterior2K", 2048, 2048, (g, r) => {
    g.fillStyle = "#7d8a96";
    g.fillRect(0, 0, 2048, 2048);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = jit(r, "#7d8a96", 0.12, 5, 0.10);
        g.fillRect(col * 512, row * 512, 512, 512);
      }
    }
    for (let x = 0; x < 2048; x += 32) {
      g.fillStyle = "rgba(244,246,248,0.12)";
      g.fillRect(x, 0, 8, 2048);
      g.fillStyle = "rgba(22,28,38,0.20)";
      g.fillRect(x + 14, 0, 10, 2048);
    }
    g.fillStyle = "#36404c";
    for (let y = 0; y < 2048; y += 512) g.fillRect(0, y, 2048, 10);
    for (let x = 0; x < 2048; x += 512) g.fillRect(x, 0, 8, 2048);
  });

export const towerShaftTex = () =>
  ctex("e3_towerShaftHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#9ea6b0";
    g.fillRect(0, 0, 1024, 1024);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = jit(r, "#9ea6b0", 0.10, 4, 0.08);
        g.fillRect(col * 256, row * 128, 256, 128);
      }
    }
    g.fillStyle = "#b54c38";
    g.fillRect(0, 128, 1024, 128);
    g.fillRect(0, 640, 1024, 128);
    g.fillStyle = "#3c4254";
    for (let y = 0; y < 1024; y += 128) g.fillRect(0, y, 1024, 6);
    for (let x = 0; x < 1024; x += 256) g.fillRect(x, 0, 5, 1024);
  });

export const hangarSignTex = () =>
  ctex("e3_hangarSignHD", 1024, 256, (g) => {
    g.fillStyle = "#22344a";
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

export const compressorTex = () =>
  ctex("e3_compressorHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#d99b26";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 240; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(245,239,230,0.06)" : "rgba(45,30,22,0.08)";
      g.fillRect(r() * 1024, r() * 1024, 6 + r() * 20, 4 + r() * 12);
    }
    g.strokeStyle = "#4d3822";
    g.lineWidth = 10;
    g.strokeRect(24, 24, 976, 976);
    g.strokeRect(56, 56, 420, 520);
    g.strokeRect(520, 56, 448, 520);
    g.fillStyle = "#3a2b1c";
    for (let x = 48; x < 980; x += 64) {
      g.beginPath();
      g.arc(x, 40, 5, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x, 984, 5, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#2b2c36";
    for (let y = 120; y < 500; y += 44) g.fillRect(92, y, 340, 20);
    g.fillStyle = "#242632";
    g.fillRect(24, 820, 976, 120);
    g.fillStyle = "#e2b23b";
    for (let x = 24; x < 980; x += 120) g.fillRect(x, 820, 60, 120);
  });

export const skylineTowerTex = () =>
  ctex("e3_skylineTowerHD", 512, 1024, (g, r) => {
    g.fillStyle = "#3c4b62";
    g.fillRect(0, 0, 512, 1024);
    g.fillStyle = "#2b374a";
    for (let y = 0; y < 1024; y += 64) g.fillRect(0, y, 512, 5);
    for (let row = 0; row < 18; row++) {
      for (let col = 0; col < 10; col++) {
        const wx = 26 + col * 46;
        const wy = 24 + row * 54;
        const v = r();
        g.fillStyle = v > 0.65 ? "#466682" : v > 0.30 ? "#2e455c" : "#223346";
        g.fillRect(wx, wy, 20, 24);
      }
    }
  });

export const coastalHillTex = () =>
  ctex("e3_coastalHillHD", 1024, 1024, (g, r) => {
    g.fillStyle = "#4e5e4a";
    g.fillRect(0, 0, 1024, 1024);
    const tones = ["#4e5e4a", "#5c6a54", "#686e58", "#3e4d3b"];
    for (let i = 0; i < 280; i++) {
      const cx = r() * 1024;
      const cy = r() * 1024;
      const rad = 36 + r() * 85;
      const base = tones[i % tones.length];
      const grad = g.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      grad.addColorStop(0, base);
      grad.addColorStop(1, "rgba(78,94,74,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, rad, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(222,228,204,0.13)" : "rgba(32,42,30,0.17)";
      g.fillRect(r() * 1024, r() * 1024, 3 + r() * 12, 3 + r() * 8);
    }
  });

export const chainLinkTex = () =>
  ctex("e3_chainLinkHD", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(72,82,98,0.82)";
    g.lineWidth = 5;
    for (let i = -512; i < 1024; i += 32) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i + 512, 512);
      g.stroke();
      g.beginPath();
      g.moveTo(i, 512);
      g.lineTo(i + 512, 0);
      g.stroke();
    }
  });

export const jetNoseTex = () =>
  ctex("e3_jetNoseHD", 1024, 1024, (g) => {
    g.fillStyle = "#f4f6fa";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#d5dce6";
    g.fillRect(0, 560, 1024, 464);
    g.strokeStyle = "rgba(52,60,78,0.48)";
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(256, 512, 95, 190, 0, 0, Math.PI * 2);
    g.stroke();
    for (const y of [220, 380, 512, 680]) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
    }
    g.fillStyle = "rgba(44,52,70,0.5)";
    for (let x = 24; x < 1024; x += 32) {
      g.beginPath();
      g.arc(x, 388, 2.2, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = "#182438";
    g.beginPath();
    g.roundRect(148, 240, 216, 86, 16);
    g.fill();
    g.fillStyle = "rgba(165,205,235,0.28)";
    g.fillRect(160, 252, 192, 22);
    g.strokeStyle = "#f4f6fa";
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

export const jetFuselageTex = () =>
  ctex("e3_jetFuseHD", 1024, 1024, (g) => {
    g.fillStyle = "#f4f6fa";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#d5dce6";
    g.fillRect(0, 0, 148, 1024);
    g.fillRect(876, 0, 148, 1024);
    g.fillStyle = "#2b568a";
    g.fillRect(190, 0, 26, 1024);
    g.fillRect(808, 0, 26, 1024);
    g.fillStyle = "#d9912b";
    g.fillRect(216, 0, 10, 1024);
    g.fillRect(798, 0, 10, 1024);
    g.strokeStyle = "rgba(52,60,78,0.42)";
    g.lineWidth = 3;
    for (let y = 0; y < 1024; y += 128) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(1024, y);
      g.stroke();
      g.fillStyle = "rgba(44,52,70,0.55)";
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
    for (let y = 90; y < 930; y += 44) {
      for (const wx of [244, 756]) {
        g.fillStyle = "#2e455c";
        g.beginPath();
        g.roundRect(wx, y, 24, 26, 7);
        g.fill();
        g.fillStyle = "rgba(110,168,229,0.42)";
        g.fillRect(wx + 5, y + 6, 8, 12);
      }
    }
    for (const dy of [80, 860]) {
      for (const dx of [238, 746]) {
        g.strokeStyle = "#364155";
        g.lineWidth = 4;
        g.strokeRect(dx, dy, 40, 72);
      }
    }
  });

export const jetWingTex = () =>
  ctex("e3_jetWingHD", 1024, 1024, (g) => {
    g.fillStyle = "#cdc7be";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#b0b8c4";
    g.fillRect(0, 0, 1024, 96);
    g.fillStyle = "#bbb6ad";
    g.fillRect(0, 820, 1024, 204);
    g.strokeStyle = "rgba(48,56,70,0.42)";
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
      g.fillStyle = "rgba(44,50,64,0.48)";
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

export const jetTailTex = () =>
  ctex("e3_jetTailHD", 1024, 1024, (g) => {
    g.fillStyle = "#2b568a";
    g.fillRect(0, 0, 1024, 1024);
    g.fillStyle = "#d9912b";
    g.fillRect(0, 740, 1024, 110);
    g.fillStyle = "#f4f6fa";
    g.fillRect(0, 850, 1024, 174);
    g.strokeStyle = "rgba(18,28,44,0.45)";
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
