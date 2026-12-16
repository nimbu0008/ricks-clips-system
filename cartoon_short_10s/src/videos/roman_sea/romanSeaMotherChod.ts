// Mother Chod — texture-based character cutout integrated into the roman_sea scene.
// Uses the generated 540x960 transparent PNG as the base, then applies the same runtime
// rim-shadow gradient (source-atop) that ToonChar uses, so she carries directional cel
// shading + material depth instead of reading as a flat textured plane. The material is
// MeshStandardMaterial (lit, shadow-casting/receiving) with alpha-tested custom depth,
// and she sits on the NOINK layer with her baked Ricks-Clips ink outline.
import * as THREE from "three";
import { staticFile } from "remotion";
import { NOINK } from "../demo10s/ink";

export class MotherChod {
  mesh: THREE.Mesh;
  private heightM: number;
  private tex: THREE.CanvasTexture;

  constructor(root: THREE.Object3D, heightM = 2.4) {
    this.heightM = heightM;
    const CW = 540, CH = 960;
    const canvas = document.createElement("canvas");
    canvas.width = CW; canvas.height = CH;
    const ctx = canvas.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;

    // Load the baked PNG, then apply the runtime rim-shadow gradient (ToonChar parity).
    const img = new Image();
    img.onload = () => {
      const g = ctx;
      g.clearRect(0, 0, CW, CH);
      g.drawImage(img, 0, 0, CW, CH);
      g.globalCompositeOperation = "source-atop";
      const dir = 1; // facing right34
      const wg = g.createLinearGradient(dir > 0 ? 40 : CW - 40, 60, dir > 0 ? CW - 40 : 40, CH - 60);
      wg.addColorStop(0, "rgba(255,196,120,0.30)");
      wg.addColorStop(0.45, "rgba(255,180,110,0.04)");
      wg.addColorStop(1, "rgba(64,54,120,0.20)");
      g.fillStyle = wg;
      g.fillRect(0, 0, CW, CH);
      g.globalCompositeOperation = "source-over";
      this.tex.needsUpdate = true;
    };
    img.src = staticFile("mother_chod/Pose1_Neutral.png");

    const mat = new THREE.MeshStandardMaterial({
      map: this.tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide,
      roughness: 0.88, metalness: 0.0,
    });
    const wM = heightM * (540 / 960);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, heightM), mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: 0.35,
    });
    this.mesh.renderOrder = 5;
    this.mesh.layers.set(NOINK);
    root.add(this.mesh);
    this.mesh.visible = false;
  }

  setPose(x: number, y: number, z: number, visible: boolean) {
    this.mesh.visible = visible;
    if (!visible) return;
    this.mesh.position.set(x, y + this.heightM / 2, z);
  }

  faceCamera(cam: THREE.PerspectiveCamera) {
    if (!this.mesh.visible) return;
    this.mesh.rotation.y = Math.atan2(cam.position.x - this.mesh.position.x, cam.position.z - this.mesh.position.z);
  }
}
