// Mother Chod — texture-based character cutout integrated into the roman_sea scene.
// Uses the generated 540x960 transparent PNG as an albedo map on a MeshStandardMaterial
// plane (lit, shadow-casting, alpha-tested) so she picks up scene lighting and shadows
// instead of rendering flat. Carries her own baked outline (from the Ricks Clips DNA
// build) and sits on the NOINK layer, consistent with the ToonChar pipeline.
import * as THREE from "three";
import { staticFile } from "remotion";
import { NOINK } from "../demo10s/ink";

export class MotherChod {
  mesh: THREE.Mesh;
  private heightM: number;

  constructor(root: THREE.Object3D, heightM = 2.4) {
    this.heightM = heightM;
    const tex = new THREE.TextureLoader().load(staticFile("mother_chod/Pose1_Neutral.png"));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide,
      roughness: 0.88, metalness: 0.0,
    });
    const wM = heightM * (540 / 960);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, heightM), mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.35,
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
