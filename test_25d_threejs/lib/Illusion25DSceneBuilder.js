import * as THREE from './three.module.js';

/**
 * 0. CAMERA-PIVOT DEPTH SCALING (Tier 3 Background Planes)
 * Moves a 2D background layer deeper into Z space along the reference camera's
 * forward ray while scaling it uniformly by targetDistance / refDistance.
 */
export function placeLayerAlongCameraRay(mesh, refCamera, targetDistance, refDistance = 10.0) {
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(refCamera.quaternion).normalize();
  mesh.position.copy(refCamera.position).addScaledVector(forward, targetDistance);
  const scale = targetDistance / Math.max(0.01, refDistance);
  mesh.scale.setScalar(scale);
  mesh.quaternion.copy(refCamera.quaternion);
  return mesh;
}

/**
 * 1. CAMERA MAPPING / PROJECTION (PolyPaint hM_uhazFOl0 + BlenderVitals Gei6p43LoPA)
 */
export function applyCameraProjectionUVs(mesh, projectionCamera) {
  projectionCamera.updateMatrixWorld(true);
  projectionCamera.updateProjectionMatrix();
  mesh.updateMatrixWorld(true);

  const geom = mesh.geometry;
  const posAttr = geom.attributes.position;
  const uvArray = new Float32Array(posAttr.count * 2);

  const vWorld = new THREE.Vector3();
  const vNdc = new THREE.Vector3();

  for (let i = 0; i < posAttr.count; i++) {
    vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
    vNdc.copy(vWorld).project(projectionCamera);

    uvArray[i * 2] = THREE.MathUtils.clamp((vNdc.x + 1.0) * 0.5, 0.001, 0.999);
    uvArray[i * 2 + 1] = THREE.MathUtils.clamp((vNdc.y + 1.0) * 0.5, 0.001, 0.999);
  }

  geom.setAttribute('uv', new THREE.BufferAttribute(uvArray, 2));
  geom.attributes.uv.needsUpdate = true;
  return mesh;
}

/**
 * 2. 2D IMAGE-TO-3D EXTRUDED FACADE RELIEF (BlenderVitals j-WegUytMA8)
 */
export function createReliefFacadeMesh({
  albedoTexture,
  heightTexture,
  normalTexture = null,
  width = 6.0,
  height = 8.0,
  displacementScale = 0.45,
  segments = 64,
}) {
  const geom = new THREE.PlaneGeometry(width, height, segments, segments);
  geom.translate(0, height * 0.5, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: albedoTexture,
    displacementMap: heightTexture,
    displacementScale,
    displacementBias: -displacementScale * 0.35,
    normalMap: normalTexture,
    roughness: 0.85,
    metalness: 0.05,
  });

  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * 3. GROUNDED 2D CHARACTER IN 3D WORLD (e1OknT-o5Po) +
 * 4. DEPTH-INFLATED 2.5D SPRITE (Smack Studio id5oaZ9ZAGQ)
 */
export function createGrounded2DCharacter({
  albedoTexture,
  depthTexture = null,
  normalTexture = null,
  height = 1.75,
  aspect = 0.65,
  displacementScale = 0.16,
  contactShadowOpacity = 0.55,
}) {
  const group = new THREE.Group();
  const width = height * aspect;
  const segs = depthTexture ? 48 : 1;

  const charGeom = new THREE.PlaneGeometry(width, height, segs, segs);
  charGeom.translate(0, height * 0.5, 0);

  const charMat = new THREE.MeshStandardMaterial({
    map: albedoTexture,
    transparent: false,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.0,
    fog: true,
  });

  if (depthTexture) {
    charMat.displacementMap = depthTexture;
    charMat.displacementScale = displacementScale;
  }
  if (normalTexture) {
    charMat.normalMap = normalTexture;
    charMat.normalScale = new THREE.Vector2(1.4, 1.4);
  }

  const charMesh = new THREE.Mesh(charGeom, charMat);
  charMesh.castShadow = true;
  charMesh.receiveShadow = true;
  group.add(charMesh);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, `rgba(0,0,0,${contactShadowOpacity})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowGeom = new THREE.PlaneGeometry(width * 1.15, width * 0.65);
  shadowGeom.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeom, shadowMat);
  contactShadow.position.y = 0.01;
  group.add(contactShadow);

  group.faceCameraYOnly = (camera) => {
    const dx = camera.position.x - group.position.x;
    const dz = camera.position.z - group.position.z;
    group.rotation.y = Math.atan2(dx, dz);
  };

  return group;
}
