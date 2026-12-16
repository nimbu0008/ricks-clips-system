// The whole Roman harbor at golden hour as ONE continuous three.js scene (no cuts): sky, sea shader,
// limestone pier with arches + parapet + columns + lighthouse, stone quay, cracked modern concrete slab,
// volcanic-ash pile + mortar tub, crystal-sealed cracks, Roman merchant ship, rowboat, volcano + smoke,
// seagulls, foam, and the 2D plum-ink cast. update(f, cam, scene) poses everything as a pure function of f.
import * as THREE from "three";
import { LIGHTS, LOOK } from "../demo10s/lights";
import { TONE, twoTone, untone } from "../demo10s/shade";
import { NOINK } from "../demo10s/ink";
import { ToonChar } from "./romanSeaCast";
import { MotherChod } from "./romanSeaMotherChod";
import * as TX from "./romanSeaTextures";
import { camAt, FPS, clamp01, groundHeight, type V3 } from "./romanSeaCamera";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const L = LIGHTS.golden;
const K = LOOK.golden;
const SUN_DIR = V(-0.25, 0.175, -0.95).normalize();

const SKY_VS = "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
const SKY_FS = /* glsl */ `
uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
void main(){
  float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
  vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
  c = mix(c, c2, smoothstep(e.x, e.y, el));
  c = mix(c, c3, smoothstep(e.y, e.z, el));
  c = mix(c, c4, smoothstep(e.z, e.w, el));
  gl_FragColor = vec4(c, 1.0);
}`;

const SEA_VS = /* glsl */ `
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const SEA_FS = /* glsl */ `
uniform float uTime; uniform vec3 uSunDir, cDeep, cMid, cFar, cCrest, cGlint, cHor;
varying vec3 vW;
float wave(vec2 p, float t){
  float h = 0.0;
  h += sin(p.x * 0.33 + p.y * 0.21 + t * 0.85) * 0.52;
  h += sin(p.x * 0.78 - p.y * 0.47 + t * 1.35) * 0.30;
  h += sin(p.x * 1.85 + p.y * 1.55 + t * 2.10) * 0.18;
  return h;
}
void main(){
  vec2 p = vW.xz;
  float e = 0.32;
  float h0 = wave(p, uTime), hx = wave(p + vec2(e, 0.0), uTime), hz = wave(p + vec2(0.0, e), uTime);
  vec3 n = normalize(vec3((h0 - hx) * 1.1, 1.0, (h0 - hz) * 1.1));
  vec3 Vd = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(n, Vd), 0.0), 2.4);
  vec3 col = mix(cMid * 0.72, cDeep * 0.85, smoothstep(0.2, 1.0, fres) * 0.8);
  col = mix(col, cFar, smoothstep(90.0, 260.0, dist) * 0.8);
  vec3 R = reflect(-normalize(uSunDir), n);
  float sp = max(dot(R, Vd), 0.0);
  float glint = pow(sp, 320.0) * 2.6 + pow(sp, 52.0) * 0.10;
  float crest = smoothstep(0.64, 0.92, h0) * smoothstep(26.0, 3.0, dist);
  col = mix(col, cCrest, crest * 0.30);
  col += cGlint * glint * 0.85;
  // foam at pier base + quay edge
  float fn = sin(p.x * 2.3 + p.y * 1.7 + uTime * 1.8) * 0.5 + 0.5;
  float foam = 0.0;
  if (vW.z > -29.0 && vW.z < 5.2) foam = smoothstep(4.7, 3.5, abs(vW.x)) * smoothstep(3.3, 3.6, abs(vW.x));
  float qe = smoothstep(5.6, 4.2, vW.z) * step(3.8, vW.z);
  foam = max(foam, qe * 0.9);
  col = mix(col, vec3(0.93, 0.88, 0.82), clamp(foam, 0.0, 1.0) * (0.25 + 0.55 * fn));
  col = mix(col, cHor, smoothstep(210.0, 420.0, dist));
  gl_FragColor = vec4(col, 1.0);
}`;

export class RomanSeaWorld {
  root = new THREE.Group();
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private fog = new THREE.Fog("#efb489", 60, 420);
  private skyMat: THREE.ShaderMaterial;
  private sky: THREE.Mesh;
  private seaMat: THREE.ShaderMaterial;
  private sunDisc: THREE.Sprite;
  private sunHalo: THREE.Sprite;
  private clouds: THREE.Mesh[] = [];
  private ship: THREE.Group;
  private ship2: THREE.Group;
  private rowboat: THREE.Group;
  private sail!: THREE.Mesh;
  private gulls: { m: THREE.Mesh; cx: number; cz: number; r: number; sp: number; ph: number; h: number }[] = [];
  private volcanoSmoke: { m: THREE.Mesh; k: number }[] = [];
  private steam: { m: THREE.Mesh; k: number }[] = [];
  private foam: { m: THREE.Mesh; ph: number; cx: number; cz: number }[] = [];
  private flags: { cloth: THREE.Mesh; ph: number }[] = [];
  private crystalGroups: THREE.Group[] = [];
  private glowSprites: THREE.Sprite[] = [];
  private seamPlanes: THREE.Mesh[] = [];
  private crackPlanes: THREE.Mesh[] = [];
  private crystalLight: THREE.PointLight;
  private lhLight: THREE.PointLight;
  private lhGlow: THREE.Sprite;
  private roman: ToonChar;
  private modern: ToonChar;
  private motherChod: MotherChod;
  private aoRoman: THREE.Mesh;
  private aoModern: THREE.Mesh;
  private crystalMats: THREE.MeshPhongMaterial[] = [];

  constructor() {
    const R = this.root;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term;
    TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;

    // ---- lights ----
    this.sun = new THREE.DirectionalLight(L.sunCol, L.sunI);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 4;
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = 0.02;
    const sc = this.sun.shadow.camera;
    sc.left = -44; sc.right = 44; sc.top = 44; sc.bottom = -44; sc.near = 10; sc.far = 320; sc.updateProjectionMatrix();
    this.sun.target.position.set(0, 2, -4);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN_DIR, 150);
    this.hemi = new THREE.HemisphereLight(L.sky, L.ground, L.hemiI);
    R.add(this.sun, this.sun.target, this.hemi);

    // ---- sky, sun, clouds ----
    const skyU = {
      c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
      c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() },
    };
    K.sky.c.forEach((h, i) => untone(h, skyU[`c${i}` as keyof typeof skyU].value as THREE.Color));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d));
    skyU.e.value.set(e[1], e[2], e[3], e[4]);
    this.skyMat = new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 20), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);

    const discTex = TX.glowTex("rgba(255,245,220,1)", "rgba(255,210,150,0.65)");
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex, color: new THREE.Color(5.0, 3.4, 1.8), fog: false, depthWrite: false }));
    const haloTex = TX.glowTex("rgba(255,236,200,0.85)", "rgba(255,180,110,0.34)");
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: new THREE.Color(1.5, 1.15, 0.85), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.scale.setScalar(62); this.sunHalo.scale.setScalar(250);
    this.sunDisc.renderOrder = 4; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }

    const cloudCols: [string, string, string] = [K.cloud.lit, K.cloud.mid, K.cloud.shade];
    for (let i = 0; i < 7; i++) {
      const tex = TX.cloudTex(cloudCols, 20 + i);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
      const a = -Math.PI * 0.86 + i * 0.30 + (i % 2) * 0.14;
      const d = 520 + (i % 3) * 70;
      m.position.set(Math.cos(a) * d, 70 + (i % 4) * 26, Math.sin(a) * d);
      const w = 150 + (i % 3) * 50; m.scale.set(w, w * 0.46, 1);
      m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }

    // ---- sea ----
    const su = {
      uTime: { value: 0 }, uSunDir: { value: SUN_DIR.clone() },
      cDeep: { value: untone(K.water.trough) }, cMid: { value: untone(K.water.mid) }, cFar: { value: untone(K.water.far) },
      cCrest: { value: untone(K.water.crest) }, cGlint: { value: untone(K.water.glint) }, cHor: { value: untone(K.sky.c[0]) },
    };
    this.seaMat = new THREE.ShaderMaterial({ uniforms: su, vertexShader: SEA_VS, fragmentShader: SEA_FS });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1), this.seaMat);
    sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, -140);
    R.add(sea);

    // ---- materials ----
    const stoneBlocks = TX.stoneBlocks(1);
    const stoneMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: stoneBlocks }));
    const stoneDark = twoTone(new THREE.MeshLambertMaterial({ color: "#d8c8b0", map: stoneBlocks.clone() }));
    (stoneDark.map as THREE.Texture).needsUpdate = true;
    const deckMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: TX.stoneDeck(3) }));
    const woodMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: TX.woodPlanks(5) }));
    const woodDark = twoTone(new THREE.MeshLambertMaterial({ color: "#9a7a5a", map: TX.woodPlanks(6) }));
    const ashMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: TX.ashTex(9) }));
    const concreteTop = twoTone(new THREE.MeshLambertMaterial({ color: "#cfd8e6", map: TX.concreteSlab() }));
    const concreteSide = twoTone(new THREE.MeshLambertMaterial({ color: "#93a0b6" }));
    const mortarMat = twoTone(new THREE.MeshLambertMaterial({ color: "#b0aaa0" }));
    const terraMat = twoTone(new THREE.MeshLambertMaterial({ color: "#c06a3e" }));
    const plasterA = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: TX.plasterTex("#d9b483", 17) }));
    const roofMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: TX.roofTex() }));
    const hillMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8a6a78" }));
    const greenMat = twoTone(new THREE.MeshLambertMaterial({ color: "#42543a" }));
    const rustMat = twoTone(new THREE.MeshLambertMaterial({ color: "#7a4526" }));

    const addBox = (mat: THREE.Material | THREE.Material[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      m.castShadow = true; m.receiveShadow = true; R.add(m); return m;
    };

    // ---- quay ----
    const quayTop = deckMat.clone(); (quayTop.map as THREE.Texture).repeat.set(6, 4);
    addBox([stoneMat, stoneMat, quayTop, stoneMat, stoneMat, stoneMat], -14, 14, 0, 1.8, 4, 20);
    addBox(stoneDark, -14.2, 14.2, 1.8, 2.02, 3.85, 4.35);            // coping edge
    addBox(stoneDark, -14.2, -13.7, 1.8, 2.02, 4, 20);
    addBox(stoneDark, 13.7, 14.2, 1.8, 2.02, 4, 20);
    // steps from quay up to the pier deck
    addBox(stoneDark, -1.7, 1.7, 1.8, 2.0, 3.35, 4.0);
    addBox(stoneDark, -1.7, 1.7, 2.0, 2.2, 3.55, 4.0);

    // ---- pier deck ----
    const pierTop = deckMat.clone(); (pierTop.map as THREE.Texture).repeat.set(2, 10);
    addBox([stoneMat, stoneMat, pierTop, stoneMat, stoneMat, stoneMat], -3.4, 3.4, 1.75, 2.2, -28, 4);
    // parapets (low walls with a broken gap)
    for (const s of [-1, 1]) {
      addBox(stoneMat, s * 3.12, s * 3.42, 2.2, 2.78, -27.6, -0.7);
      addBox(stoneMat, s * 3.12, s * 3.42, 2.2, 2.78, 0.9, 3.9);
      if (s < 0) addBox(stoneMat, s * 3.12, s * 3.42, 2.2, 2.5, -0.7, 0.9); // broken low stub
    }

    // ---- pier side arcade: pillars + arched spandrels ----
    const pillarZ = [-26, -22, -18, -14, -10, -6, -2, 2];
    const archShape = (() => {
      const sh = new THREE.Shape();
      sh.moveTo(-2, 0); sh.lineTo(2, 0); sh.lineTo(2, 1.65); sh.lineTo(-2, 1.65); sh.closePath();
      const hole = new THREE.Path();
      hole.moveTo(1.32, 0); hole.absarc(0, 0, 1.32, 0, Math.PI, false); hole.lineTo(-1.32, 0); hole.closePath();
      sh.holes.push(hole);
      return sh;
    })();
    const archGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.45, bevelEnabled: false, curveSegments: 14 });
    archGeo.translate(0, 0, 0);
    const archTex = stoneBlocks.clone(); archTex.repeat.set(0.5, 0.7); archTex.needsUpdate = true;
    const archMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: archTex }));
    for (const s of [-1, 1]) {
      for (const z of pillarZ) addBox(stoneMat, s === 1 ? 2.95 : -3.45, s === 1 ? 3.45 : -2.95, -0.4, 1.25, z - 0.55, z + 0.55);
      for (let i = 0; i < pillarZ.length - 1; i++) {
        const zc = (pillarZ[i] + pillarZ[i + 1]) / 2;
        const m = new THREE.Mesh(archGeo, archMat);
        m.rotation.y = Math.PI / 2;
        m.position.set(s === 1 ? 2.95 : -3.45, 0.2, zc + 0.0);
        m.castShadow = true; m.receiveShadow = true;
        R.add(m);
      }
    }

    // ---- columns on the east side + broken column west ----
    const colMat = twoTone(new THREE.MeshLambertMaterial({ color: "#f1e4cf", map: stoneBlocks.clone() }));
    (colMat.map as THREE.Texture).repeat.set(1, 3); (colMat.map as THREE.Texture).needsUpdate = true;
    const addColumn = (x: number, z: number, h: number) => {
      addBox(stoneDark, x - 0.46, x + 0.46, 2.2, 2.62, z - 0.46, z + 0.46);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.36, h, 14), colMat);
      col.position.set(x, 2.62 + h / 2, z); col.castShadow = true; col.receiveShadow = true; R.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.34, 0.34, 12), colMat);
      cap.position.set(x, 2.62 + h + 0.17, z); cap.castShadow = true; R.add(cap);
      addBox(stoneDark, x - 0.52, x + 0.52, 2.62 + h + 0.34, 2.62 + h + 0.52, z - 0.52, z + 0.52);
    };
    addColumn(2.5, -4, 4.4); addColumn(2.5, -12, 4.4); addColumn(2.5, -20, 4.4);
    addColumn(-2.5, -22.5, 1.15); // broken stump

    // ---- lighthouse (Pharos) at the pier end ----
    addBox(stoneDark, -1.9, 1.9, 2.2, 5.9, -29.6, -27.0);
    addBox(stoneMat, -1.45, 1.45, 5.9, 9.1, -29.2, -27.4);
    addBox(stoneDark, -1.65, 1.65, 9.1, 9.32, -29.4, -27.2);
    addBox(stoneMat, -1.0, 1.0, 9.32, 11.7, -28.8, -27.8);
    addBox(stoneDark, -1.25, 1.25, 11.7, 11.92, -29.05, -27.55);
    // doorway + windows (painted dark planes)
    const dark = new THREE.MeshBasicMaterial({ color: "#2a1e26" });
    const hole = (w: number, h: number, x: number, y: number, z: number, ry: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), dark); m.position.set(x, y, z); m.rotation.y = ry; m.layers.set(NOINK); R.add(m);
    };
    hole(0.8, 1.5, 0.2, 3.05, -26.99, 0); hole(0.45, 0.7, -0.3, 7.0, -27.39, 0); hole(0.45, 0.7, 0.3, 10.2, -27.79, 0);
    hole(0.6, 1.4, 1.91, 3.1, -28.3, Math.PI / 2); hole(0.5, 5.0, 0.01, 7.6, -28.99, Math.PI);
    // brazier bowl + fire glow
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.36, 0.42, 14), twoTone(new THREE.MeshLambertMaterial({ color: "#3a2e2c" })));
    bowl.position.set(0, 12.12, -28.3); bowl.castShadow = true; R.add(bowl);
    const fire = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffd070" }));
    fire.scale.set(1, 1.35, 1); fire.position.set(0, 12.62, -28.3); fire.layers.set(NOINK); R.add(fire);
    this.lhGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex("rgba(255,246,214,1)", "rgba(255,170,80,0.45)"), color: "#ffd890", fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.lhGlow.position.set(0, 12.6, -28.3); this.lhGlow.scale.setScalar(5.5); this.lhGlow.layers.set(NOINK); R.add(this.lhGlow);
    this.lhLight = new THREE.PointLight(0xffa850, 70, 26, 1.6); this.lhLight.position.set(0, 12.8, -28.3); R.add(this.lhLight);

    // ---- cracked modern concrete slab on the quay ----
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.55, 4.2), [concreteSide, concreteSide, concreteTop, concreteSide, concreteSide, concreteSide]);
    slab.position.set(7.2, 1.8 + 0.275, 9.6); slab.rotation.y = 0.2; slab.castShadow = true; slab.receiveShadow = true; R.add(slab);
    // broken chunks + rebar
    for (const [x, y, z, r] of [[4.85, 1.95, 11.25, 0.38], [5.35, 1.87, 11.65, 0.24], [4.5, 1.86, 10.75, 0.2]] as const) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(r, r * 0.8, r * 0.9), concreteSide);
      c.position.set(x, y, z); c.rotation.set(0.3, r * 3, 0.2); c.castShadow = true; c.receiveShadow = true; R.add(c);
    }
    for (let i = 0; i < 4; i++) {
      const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 6), rustMat);
      rb.position.set(4.75 + i * 0.16, 2.16, 11.2 + (i % 2) * 0.2); rb.rotation.set(0.9 + i * 0.2, i, 0.5); rb.castShadow = true; R.add(rb);
    }

    // ---- volcanic ash pile + mortar tub + sacks (Roman engineer's station on the quay) ----
    const ash = new THREE.Mesh(new THREE.SphereGeometry(1.2, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), ashMat);
    ash.scale.set(1, 0.62, 1); ash.position.set(-6.25, 1.8, 10.85); ash.castShadow = true; ash.receiveShadow = true; R.add(ash);
    const ash2 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), ashMat);
    ash2.scale.set(1, 0.62, 1); ash2.position.set(-6.9, 1.8, 10.2); ash2.castShadow = true; R.add(ash2);
    // mortar tub
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.66, 0.72, 18), woodMat);
    tub.position.set(-5.7, 1.8 + 0.36, 11.25); tub.castShadow = true; tub.receiveShadow = true; R.add(tub);
    const mortar = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20), mortarMat);
    mortar.rotation.x = -Math.PI / 2; mortar.position.set(-5.7, 2.17, 11.25); mortar.receiveShadow = true; R.add(mortar);
    for (const yy of [0.22, 0.58]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.74 - (yy < 0.4 ? 0.02 : -0.02), 0.035, 8, 24), twoTone(new THREE.MeshLambertMaterial({ color: "#4a3a34" })));
      hoop.rotation.x = Math.PI / 2; hoop.position.set(-5.7, 1.8 + yy, 11.25); R.add(hoop);
    }
    // ash sacks
    for (const [x, z, s] of [[-8.8, 11.4, 0.5], [-8.3, 12.0, 0.42]] as const) {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(s, 14, 10), twoTone(new THREE.MeshLambertMaterial({ color: "#c9b48e" })));
      sack.scale.set(1.2, 0.72, 0.9); sack.position.set(x, 1.8 + s * 0.6, z); sack.castShadow = true; sack.receiveShadow = true; R.add(sack);
    }
    // amphorae near the camera path (foreground anchors) + rope coil + crates
    const amphMat = twoTone(new THREE.MeshLambertMaterial({ color: terraMat.color.clone().multiplyScalar(0.92) }));
    const amphPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      amphPts.push(new THREE.Vector2(0.1 + 0.34 * Math.sin(Math.PI * (0.12 + 0.83 * u)) * (u < 0.55 ? 1 : 1 - (u - 0.55) * 0.45), u * 0.95));
    }
    const amphGeo = new THREE.LatheGeometry(amphPts, 14);
    for (const [x, z, ry] of [[3.3, 14.2, 0.4], [3.85, 14.5, 1.7], [-1.9, 12.9, 0.9], [-2.5, 13.3, 2.2]] as const) {
      const a = new THREE.Mesh(amphGeo, amphMat);
      a.position.set(x, 1.8, z); a.rotation.y = ry; a.castShadow = true; a.receiveShadow = true; R.add(a);
    }
    const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.11, 10, 22), woodDark);
    ropeCoil.rotation.x = Math.PI / 2; ropeCoil.position.set(1.4, 1.9, 13.2); ropeCoil.castShadow = true; R.add(ropeCoil);
    addBox(woodMat, 4.6, 5.5, 1.8, 2.55, 15.0, 15.9);
    addBox(woodDark, 4.75, 5.35, 2.55, 3.05, 15.15, 15.75);
    // quay bollards
    for (const x of [-11.5, -8.8, 6.2, 11.0]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.85, 12), stoneDark);
      b.position.set(x, 2.25, 4.75); b.castShadow = true; b.receiveShadow = true; R.add(b);
    }
    // banners on quay-edge poles
    for (const [x, z, col] of [[-12.4, 5.2, "#b3302c"], [12.6, 5.2, "#c9973b"]] as const) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8), woodDark);
      pole.position.set(x, 1.8 + 2.3, z); pole.castShadow = true; R.add(pole);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.3, 6, 4), twoTone(new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide })));
      cloth.position.set(x + 0.8, 5.1, z); cloth.rotation.y = 0.4; cloth.castShadow = true; R.add(cloth);
      this.flags.push({ cloth, ph: x });
    }

    // ---- distant headland, town, volcano + smoke ----
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), hillMat);
    hill.scale.set(160, 16, 70); hill.position.set(-200, -3, -300); R.add(hill);
    const hill2 = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), hillMat);
    hill2.scale.set(90, 10, 45); hill2.position.set(110, -3, -330); R.add(hill2);
    // far shoreline landmass under the town
    addBox(twoTone(new THREE.MeshLambertMaterial({ color: "#8a7a62" })), -96, 22, -1.5, 2.2, -182, -156);
    const farHill = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), hillMat);
    farHill.scale.set(70, 14, 26); farHill.position.set(-38, 0, -184); R.add(farHill);
    for (let i = 0; i < 8; i++) {
      const w = 3 + (i % 3) * 1.6, h = 4 + (i % 4) * 2.2;
      addBox(i % 2 ? plasterA : stoneMat, -70 + i * 6.6, -70 + i * 6.6 + w, 2.0, 2.0 + h, -168 + (i % 3) * 2.2, -168 + (i % 3) * 2.2 + w * 0.8);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(w * 0.85, 1.8, 4), roofMat);
      rf.position.set(-70 + i * 6.6 + w / 2, h + 3.0, -168 + (i % 3) * 2.2 + w * 0.4); rf.rotation.y = Math.PI / 4; R.add(rf);
    }
    const volcano = new THREE.Mesh(new THREE.ConeGeometry(62, 58, 30, 4), twoTone(new THREE.MeshLambertMaterial({ color: "#8c6e80", map: TX.plasterTex("#94758a", 41) as unknown as THREE.Texture })));
    volcano.position.set(-150, 26, -360); volcano.rotation.y = 0.4; R.add(volcano);
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 6.8, 3.4, 18), twoTone(new THREE.MeshLambertMaterial({ color: "#4a3644" })));
    crater.position.set(-150, 54.4, -360); R.add(crater);
    for (let k = 0; k < 9; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TX.puffTex(), transparent: true, opacity: 0.8, depthWrite: false, fog: false, color: "#d8c2c8" }));
      m.layers.set(NOINK); R.add(m); this.volcanoSmoke.push({ m, k: k / 9 });
    }

    // ---- Roman merchant ship + far ship + rowboat ----
    const buildShip = (scale: number, far: boolean) => {
      const g = new THREE.Group();
      const sh = new THREE.Shape();
      const pts: [number, number][] = [[-5.8, 2.0], [-4.8, 0.55], [-3.0, -0.35], [-0.5, -0.8], [2.5, -0.6], [4.2, 0.1], [5.0, 1.45], [4.4, 1.5], [3.4, 0.75], [0, 0.35], [-3.6, 0.6], [-4.6, 1.5]];
      sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); sh.closePath();
      const hullGeo = new THREE.ExtrudeGeometry(sh, { depth: 2.8, bevelEnabled: false });
      hullGeo.translate(0, 0, -1.4); hullGeo.rotateY(Math.PI / 2);
      const hull = new THREE.Mesh(hullGeo, twoTone(new THREE.MeshLambertMaterial({ color: "#8a5a38", map: TX.woodPlanks(7) })));
      hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
      const deck = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 8.4), woodMat);
      deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0.62, 0.4); g.add(deck);
      // prow curl + stern post
      const prow = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 2.6, 8), woodDark);
      prow.position.set(0, 2.35, -5.35); prow.rotation.x = -0.42; prow.castShadow = true; g.add(prow);
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 8, 16, Math.PI * 1.3), woodDark);
      curl.position.set(0, 3.55, -6.0); curl.rotation.y = Math.PI / 2; curl.rotation.z = 0.4; g.add(curl);
      const stern = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.2, 8), woodDark);
      stern.position.set(0, 2.3, 5.0); stern.rotation.x = 0.25; g.add(stern);
      // mast, yard, sail
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 8.4, 10), woodMat);
      mast.position.set(0, 4.8, 0.2); mast.castShadow = true; g.add(mast);
      const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 5.6, 8), woodDark);
      yard.rotation.z = Math.PI / 2; yard.position.set(0, 8.45, 0.45); g.add(yard);
      const sailGeo = new THREE.PlaneGeometry(5.0, 4.2, 10, 5);
      const pos = sailGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setZ(i, Math.cos((x / 2.5) * Math.PI * 0.5) * 0.55 * (0.75 + 0.25 * Math.cos((y / 2.1) * Math.PI * 0.5)));
      }
      sailGeo.computeVertexNormals();
      const sail = new THREE.Mesh(sailGeo, twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: TX.sailTex(), side: THREE.DoubleSide })));
      sail.position.set(0, 6.3, 0.5); sail.rotation.y = 0.12; sail.castShadow = true; g.add(sail);
      if (!far) this.sail = sail;
      // rigging
      const rig = new THREE.MeshLambertMaterial({ color: "#3a2a24" });
      const line = (a: V3, b: V3) => {
        const pa = new THREE.Vector3(...a), pb = new THREE.Vector3(...b);
        const d = pb.clone().sub(pa); const len = d.length();
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, len, 5), rig);
        c.position.copy(pa).addScaledVector(d, 0.5);
        c.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(c);
      };
      line([0, 8.4, 0.5], [0, 3.4, -5.9]); line([0, 8.4, 0.5], [0, 2.9, 5.2]); line([0, 8.4, 0.5], [1.2, 0.9, 0.2]); line([0, 8.4, 0.5], [-1.2, 0.9, 0.2]);
      // oars
      for (let i = 0; i < 5; i++) {
        const z = -3 + i * 1.5;
        for (const s of [-1, 1]) {
          const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 4.4, 6), woodDark);
          oar.position.set(s * 2.0, 0.35, z); oar.rotation.z = s * 1.05; oar.rotation.x = 0.1; g.add(oar);
        }
      }
      g.scale.setScalar(scale);
      return g;
    };
    this.ship = buildShip(1.0, false); this.ship.position.set(12.5, 0.25, -7.5); this.ship.rotation.y = -0.18; R.add(this.ship);
    this.ship2 = buildShip(0.85, true); this.ship2.position.set(-26, 0.2, -54); this.ship2.rotation.y = 0.5; R.add(this.ship2);
    // rowboat near the pier (foreground life)
    this.rowboat = new THREE.Group();
    const rb = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 3.6), twoTone(new THREE.MeshLambertMaterial({ color: "#a4683c", map: TX.woodPlanks(8) })));
    rb.position.y = 0.18; rb.castShadow = true; this.rowboat.add(rb);
    const rbin = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 3.2), twoTone(new THREE.MeshLambertMaterial({ color: "#6b4026" })));
    rbin.position.y = 0.4; this.rowboat.add(rbin);
    for (const s of [-1, 1]) {
      const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.6, 6), woodDark);
      oar.position.set(s * 0.85, 0.4, 0.2); oar.rotation.z = s * 1.25; this.rowboat.add(oar);
    }
    this.rowboat.position.set(-9.2, 0.05, 3.2); this.rowboat.rotation.y = 0.5; R.add(this.rowboat);

    // ---- cracks on the pier's west wall + crystal clusters that grow in them ----
    const crackMat = new THREE.MeshBasicMaterial({ map: TX.crackDecalTex(false), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
    const sealedTex = TX.crackDecalTex(true);
    const sealedMat = new THREE.MeshBasicMaterial({ map: sealedTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const crackZ = [-10.6, -11.9, -13.2, -14.3, -15.4, -16.5, -17.7];
    for (const z of crackZ) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.3), crackMat);
      p.position.set(-3.445, 1.15, z); p.rotation.y = -Math.PI / 2; p.layers.set(NOINK); R.add(p);
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.5), sealedMat.clone());
      s.position.set(-3.47, 1.18, z); s.rotation.y = -Math.PI / 2; s.layers.set(NOINK); s.visible = false; R.add(s);
      this.seamPlanes.push(s);
      this.crackPlanes.push(p);
    }
    const crystalGeo = new THREE.ConeGeometry(1, 1, 5);
    crystalGeo.rotateZ(Math.PI / 2); // tip toward -x
    const clusterDefs: [number, number, number][] = [
      [-11.0, 0.7, 1.0], [-12.2, 1.25, 1.15], [-13.1, 0.55, 0.85], [-13.9, 1.5, 1.3], [-14.5, 0.9, 1.45],
      [-15.1, 1.65, 1.1], [-15.8, 0.6, 1.25], [-16.6, 1.2, 1.0], [-17.4, 0.8, 1.2], [-18.3, 1.3, 0.9],
    ];
    clusterDefs.forEach(([z, y, sc], ci) => {
      const g = new THREE.Group();
      g.position.set(-3.55, y, z);
      const mat = new THREE.MeshPhongMaterial({ color: "#f4f2ee", emissive: "#9fc0e4", emissiveIntensity: 0.34, specular: "#ffffff", shininess: 110 });
      this.crystalMats.push(mat);
      for (let k = 0; k < 5; k++) {
        const m = new THREE.Mesh(crystalGeo, mat);
        const len = (0.26 + ((k * 37 + ci * 11) % 10) / 10 * 0.36) * sc;
        m.scale.set(len, 0.07 + (k % 2) * 0.03, 0.07 + (k % 2) * 0.03);
        m.position.set(-len * 0.35, ((k - 2) * 0.07), ((k % 3) - 1) * 0.16);
        m.rotation.y = ((k - 2) * 0.22) + ((ci % 3) - 1) * 0.25;
        m.rotation.z = ((k % 2) ? 0.35 : -0.3) + ((ci + k) % 3 - 1) * 0.18;
        m.castShadow = false;
        g.add(m);
      }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.glowTex("rgba(226,244,255,1)", "rgba(130,190,255,0.35)"), color: "#bfe0ff", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      glow.position.set(-0.25, 0.05, 0); glow.scale.setScalar(1.9 * sc); glow.layers.set(NOINK);
      g.add(glow);
      g.scale.setScalar(0.001); g.visible = false;
      R.add(g); this.crystalGroups.push(g); this.glowSprites.push(glow);
    });
    this.crystalLight = new THREE.PointLight(0xbfe4ff, 0, 11, 1.8);
    this.crystalLight.position.set(-4.9, 1.6, -14.3); R.add(this.crystalLight);

    // ---- foam patches along the pier base + quay edge ----
    const foamTex = TX.glowTex("rgba(255,248,236,0.95)", "rgba(255,240,220,0.3)");
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1;
      const z = -26 + (i >> 1) * 4.2;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: "#fff2e0" }));
      m.rotation.x = -Math.PI / 2; m.position.set(s * 3.9, 0.06, z); m.layers.set(NOINK); R.add(m);
      this.foam.push({ m, ph: i * 1.7, cx: s * 3.9, cz: z });
    }
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.5), new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: "#fff2e0" }));
      m.rotation.x = -Math.PI / 2; m.position.set(-11 + i * 5.5, 0.06, 4.45); m.layers.set(NOINK); R.add(m);
      this.foam.push({ m, ph: i * 2.1, cx: -11 + i * 5.5, cz: 4.45 });
    }

    // ---- steam / sparkle puffs from the reacting mortar tub ----
    for (let k = 0; k < 7; k++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: TX.puffTex(), transparent: true, opacity: 0.0, depthWrite: false, fog: false }));
      m.layers.set(NOINK); R.add(m); this.steam.push({ m, k: k / 7 });
    }

    // ---- seagulls ----
    const gullMap = TX.gullTex();
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62), new THREE.MeshBasicMaterial({ map: gullMap, transparent: true, alphaTest: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false, color: "#fff6ea" }));
      m.layers.set(NOINK); R.add(m);
      this.gulls.push({ m, cx: -2 + i * 4.2, cz: -8 - (i % 3) * 9, r: 6 + (i % 3) * 3.5, sp: 0.32 + (i % 2) * 0.1, ph: i * 1.3, h: 9.5 + (i % 3) * 3.2 });
    }

    // ---- 2D cutout cast ----
    const aoTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
      gr.addColorStop(0, "rgba(22,14,34,0.6)"); gr.addColorStop(1, "rgba(22,14,34,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.aoRoman = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0), aoMat);
    this.aoRoman.rotation.x = -Math.PI / 2; this.aoRoman.layers.set(NOINK); R.add(this.aoRoman);
    this.aoModern = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0), aoMat);
    this.aoModern.rotation.x = -Math.PI / 2; this.aoModern.layers.set(NOINK); R.add(this.aoModern);
    this.roman = new ToonChar(R, "roman", 2.45);
    this.modern = new ToonChar(R, "modern", 2.35);
    this.motherChod = new MotherChod(R, 2.4);

    void groundHeight;
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): THREE.Vector3 {
    const t = f / FPS;
    const c = camAt(f);
    cam.position.copy(c.pos); cam.quaternion.copy(c.quat);
    cam.up.set(0, 1, 0); cam.fov = c.fov; cam.near = 0.2; cam.far = 1600;
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    cam.layers.enable(NOINK);

    scene.fog = this.fog; scene.background = null;
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear + 25; this.fog.far = L.fogFar + 140;
    this.sky.position.copy(cam.position);
    this.sunDisc.position.copy(cam.position).addScaledVector(SUN_DIR, 920);
    this.sunHalo.position.copy(this.sunDisc.position);
    this.sunDisc.scale.setScalar(58 + Math.sin(t * 1.7) * 2);
    this.sunHalo.scale.setScalar(230 + Math.sin(t * 1.1) * 6);
    for (const m of this.clouds) m.lookAt(cam.position.x, m.position.y, cam.position.z);

    // sea
    (this.seaMat.uniforms.uTime as THREE.IUniform).value = t;

    // ship + rowboat bobbing
    this.ship.position.y = 0.25 + Math.sin(t * 0.9) * 0.10;
    this.ship.rotation.z = Math.sin(t * 0.8 + 0.4) * 0.035;
    this.ship.rotation.x = Math.sin(t * 0.65) * 0.02;
    if (this.sail) this.sail.rotation.x = Math.sin(t * 1.7) * 0.05;
    this.ship2.position.x = -26 + Math.sin(t * 0.08) * 3.5;
    this.ship2.position.y = 0.2 + Math.sin(t * 0.7 + 1) * 0.1;
    this.ship2.rotation.z = Math.sin(t * 0.7 + 2) * 0.03;
    this.rowboat.position.y = 0.05 + Math.sin(t * 1.2) * 0.06;
    this.rowboat.rotation.z = Math.sin(t * 1.1 + 0.8) * 0.05;

    // volcano smoke
    for (const sm of this.volcanoSmoke) {
      const u = ((t * 0.055 + sm.k) % 1 + 1) % 1;
      const sz = 14 + u * 70;
      sm.m.position.set(-150 - u * 70, 56 + u * 60 + u * u * 10, -360 + u * 14);
      sm.m.scale.set(sz, sz * 0.8, 1);
      sm.m.quaternion.copy(cam.quaternion);
      (sm.m.material as THREE.MeshBasicMaterial).opacity = 0.62 * (1 - u) ** 1.1;
    }

    // foam pulse
    for (const fm of this.foam) {
      const k = 0.5 + 0.5 * Math.sin(t * 1.7 + fm.ph);
      fm.m.scale.set(0.8 + k * 0.5, 0.8 + k * 0.4, 1);
      fm.m.position.y = 0.05 + k * 0.05;
      (fm.m.material as THREE.MeshBasicMaterial).opacity = 0.28 + 0.4 * k;
    }

    // banners wave
    for (const fl of this.flags) {
      fl.cloth.rotation.y = 0.4 + Math.sin(t * 2.1 + fl.ph) * 0.22;
      fl.cloth.scale.x = 1 + Math.sin(t * 3.1 + fl.ph) * 0.05;
    }

    // gulls circling
    for (const g of this.gulls) {
      const a = t * g.sp + g.ph;
      g.m.position.set(g.cx + Math.cos(a) * g.r, g.h + Math.sin(t * 0.8 + g.ph) * 0.6, g.cz + Math.sin(a) * g.r * 0.7);
      g.m.quaternion.copy(cam.quaternion);
      g.m.rotateZ(Math.sin(t * 2.2 + g.ph) * 0.18);
      const flap = 0.75 + 0.25 * Math.sin(t * 3.4 + g.ph);
      g.m.scale.set(1, flap, 1);
    }

    // crystals grow cluster by cluster ("And grew crystals that sealed them shut", t=19.8..22.4)
    const growthStart = 19.85;
    let totalGrow = 0;
    this.crystalGroups.forEach((g, i) => {
      const u = clamp01((t - (growthStart + i * 0.17)) / 0.62);
      const back = u <= 0 ? 0 : 1 + 2.70158 * Math.pow(u - 1, 3) + 1.70158 * Math.pow(u - 1, 2); // easeOutBack
      const sc = Math.max(0.001, back * (1 + Math.sin(t * 2.6 + i) * 0.025));
      g.visible = u > 0;
      g.scale.setScalar(sc);
      totalGrow += u;
      const gl = this.glowSprites[i];
      (gl.material as THREE.SpriteMaterial).opacity = 0.42 * u * (0.75 + 0.25 * Math.sin(t * 2.4 + i * 1.7));
    });
    const growK = totalGrow / Math.max(1, this.crystalGroups.length);
    this.crystalMats.forEach((m, i) => { m.emissiveIntensity = 0.25 + 0.28 * growK + 0.10 * Math.sin(t * 2.8 + i); });
    this.seamPlanes.forEach((s, i) => {
      const u = clamp01((t - (growthStart + 0.15 + i * 0.17)) / 0.6);
      s.visible = u > 0;
      (s.material as THREE.MeshBasicMaterial).opacity = u * (0.75 + 0.25 * Math.sin(t * 3.0 + i * 1.3));
    });
    this.crystalLight.intensity = 42 * growK * (0.9 + 0.1 * Math.sin(t * 2.5));
    this.lhGlow.material.opacity = 0.85 + 0.15 * Math.sin(t * 6.5);
    this.lhLight.intensity = 62 + 14 * Math.sin(t * 5.3);

    // steam rising from the tub while the ash reacts (t=13.0..16.2)
    const steamK = clamp01((t - 12.9) / 0.6) * (1 - clamp01((t - 15.4) / 0.8));
    for (const st of this.steam) {
      const u = ((t * 0.62 + st.k) % 1 + 1) % 1;
      const sz = 0.7 + u * 2.2;
      st.m.position.set(-5.7 + Math.sin(u * 6 + st.k * 9) * 0.35, 2.35 + u * 2.6, 11.25 + Math.cos(u * 5 + st.k * 7) * 0.3);
      st.m.scale.set(sz, sz, 1);
      st.m.quaternion.copy(cam.quaternion);
      (st.m.material as THREE.MeshBasicMaterial).opacity = steamK * 0.62 * (1 - u) ** 1.2;
    }

    // ---- 2D cast ----
    const romanQuay = t >= 8.2 && t < 16.0;
    const romanPier = t >= 30.2;
    if (romanQuay) {
      let arm: "hold" | "raise" | "point" = "hold";
      let expr: "neutral" | "talk" | "awe" | "smile" = "talk";
      if (t > 12.6 && t < 13.7) { arm = "hold"; expr = "neutral"; }
      if (t >= 13.7) { arm = "raise"; expr = "awe"; }
      this.roman.update({ x: -4.1, y: 1.8, z: 11.55, facing: "left34", expr, arm, visible: true }, cam, t);
      this.aoRoman.visible = true; this.aoRoman.position.set(-4.1, 1.815, 11.55);
    } else if (romanPier) {
      this.roman.update({ x: 0.2, y: 2.2, z: -6.2, facing: "left34", expr: "smile", arm: "point", visible: true }, cam, t);
      this.aoRoman.visible = true; this.aoRoman.position.set(0.2, 2.215, -6.2);
    } else {
      this.roman.update({ x: 0, y: 0, z: 0, facing: "left34", expr: "neutral", arm: "down", visible: false }, cam, t);
      this.aoRoman.visible = false;
    }
    if (t >= 30.2) {
      this.modern.update({ x: 1.35, y: 2.2, z: -7.6, facing: "left34", expr: "smile", arm: "point", visible: true }, cam, t);
      this.aoModern.visible = true; this.aoModern.position.set(1.35, 2.215, -7.6);
    } else {
      this.modern.update({ x: 0, y: 0, z: 0, facing: "left34", expr: "neutral", arm: "down", visible: false }, cam, t);
      this.aoModern.visible = false;
    }
    // Mother Chod: visible on the quay scene so she is lit and shadowed like the other cast
    if (romanQuay) {
      this.motherChod.setPose(2.6, 1.8, 9.0, true);
    } else {
      this.motherChod.setPose(0, 0, 0, false);
    }
    this.motherChod.faceCamera(cam);

    // focus point for DOF = camera's current look point along the view axis
    const fwd = V(0, 0, -1).applyQuaternion(cam.quaternion);
    return cam.position.clone().addScaledVector(fwd, 8);
  }
}
