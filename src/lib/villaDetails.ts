import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface VillaDetailsController {
  update: (time: number, glowFactor: number) => void;
  dispose: () => void;
}

/**
 * Adds a working VideoTexture TV (with animated canvas fallback), parked luxury car
 * (with optional GLB/DRACO override), and extra interior/exterior realism.
 */
export function createVillaDetails(
  scene: THREE.Scene,
  mats: {
    teakMat: THREE.Material;
    steelMat: THREE.Material;
    brassMat: THREE.Material;
    kotaMat: THREE.Material;
    linenMat: THREE.Material;
    oliveFabricMat: THREE.Material;
    glassMat: THREE.Material;
    warmLedMat: THREE.Material;
    asphaltMat: THREE.Material;
    lateriteMat: THREE.Material;
  },
  isHighTier: boolean,
): VillaDetailsController {
  // ── 1. WORKING TV (THREE.VideoTexture + Animated Canvas Fallback) ───────
  const tvGroup = new THREE.Group();
  tvGroup.position.set(-8.26, 1.85, -0.4);
  tvGroup.rotation.y = Math.PI / 2;

  // Floating teak credenza beneath the TV
  const credenza = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.34, 0.46), mats.teakMat);
  credenza.position.set(0, -1.18, 0.16);
  credenza.castShadow = true;
  credenza.receiveShadow = true;
  tvGroup.add(credenza);

  // Brushed brass credenza trim
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.82, 0.02, 0.47), mats.brassMat);
  trim.position.set(0, -1.0, 0.16);
  tvGroup.add(trim);

  // Ultra-thin 75" OLED bezel
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.18, 0.045), mats.steelMat);
  bezel.castShadow = true;
  tvGroup.add(bezel);

  // Animated canvas fallback texture (architectural ambient reel)
  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = 512;
  fallbackCanvas.height = 288;
  const fctx = fallbackCanvas.getContext('2d')!;
  const fallbackTex = new THREE.CanvasTexture(fallbackCanvas);
  fallbackTex.colorSpace = THREE.SRGBColorSpace;

  const video = document.createElement('video');
  video.src = './videos/tv-loop.mp4';
  video.loop = true;
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';

  let useVideo = false;
  const videoTex = new THREE.VideoTexture(video);
  videoTex.colorSpace = THREE.SRGBColorSpace;
  videoTex.minFilter = THREE.LinearFilter;
  videoTex.magFilter = THREE.LinearFilter;

  const screenMat = new THREE.MeshStandardMaterial({
    map: fallbackTex,
    emissiveMap: fallbackTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.05,
  });

  video.addEventListener('canplay', () => {
    video
      .play()
      .then(() => {
        useVideo = true;
        screenMat.map = videoTex;
        screenMat.emissiveMap = videoTex;
        screenMat.needsUpdate = true;
      })
      .catch(() => {
        useVideo = false;
      });
  });
  video.load();

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.1), screenMat);
  screenMesh.position.z = 0.026;
  tvGroup.add(screenMesh);

  // Subtle ambient screen glow onto living hall
  const tvGlow = new THREE.PointLight(0x9fc5e8, isHighTier ? 0.9 : 0.6, 7.5, 1.8);
  tvGlow.position.set(0, 0, 0.85);
  tvGroup.add(tvGlow);

  scene.add(tvGroup);

  // ── 2. PARKED LUXURY COUPE (SCULPTED AERODYNAMIC PROFILE) & DRIVEWAY ────
  // Brushed granite/asphalt driveway apron + concrete curbs on front-left approach
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.08, 11.8), mats.asphaltMat);
  driveway.position.set(-13.4, 0.04, 10.6);
  driveway.receiveShadow = true;
  scene.add(driveway);

  // Driveway stone curb & low laterite entry pier
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 11.8), mats.kotaMat);
  curb.position.set(-17.15, 0.08, 10.6);
  curb.castShadow = true;
  curb.receiveShadow = true;
  const gatePier = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.2, 0.7), mats.lateriteMat);
  gatePier.position.set(-17.2, 1.1, 16.2);
  gatePier.castShadow = true;
  gatePier.receiveShadow = true;
  scene.add(curb, gatePier);

  const car = new THREE.Group();
  car.position.set(-11.8, 0.08, 11.4);
  car.rotation.y = 0.52;

  const carPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d2025,
    roughness: 0.16,
    metalness: 0.85,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const carGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1016,
    roughness: 0.05,
    metalness: 0.25,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: 0.92 });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xc8c3ba,
    roughness: 0.22,
    metalness: 0.94,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xc4a068,
    roughness: 0.3,
    metalness: 0.8,
  });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xff2a1a,
    emissive: 0xff2200,
    emissiveIntensity: 2.4,
  });
  const headLedMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8ff,
    emissive: 0xdceaff,
    emissiveIntensity: 2.0,
  });

  const proceduralCar = new THREE.Group();

  // Soft contact shadow plane directly beneath car
  const carShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 5.1),
    new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.55 }),
  );
  carShadow.rotation.x = -Math.PI / 2;
  carShadow.position.y = 0.015;
  proceduralCar.add(carShadow);

  // Sculpted 3D tumblehome car body (narrower roof & hood crown, flared fenders — no flat slab sides)
  const carBodyGeo = new THREE.BoxGeometry(1.94, 0.54, 4.68, 12, 6, 20);
  const cbPos = carBodyGeo.attributes.position;
  for (let i = 0; i < cbPos.count; i++) {
    let x = cbPos.getX(i);
    let y = cbPos.getY(i) + 0.52; // shift base to y = 0.25..0.79
    const z = cbPos.getZ(i);

    // Taper width toward front nose & rear tail + flare over wheel arches
    const zNorm = z / 2.34;
    const endTaper = 1.0 - Math.pow(Math.abs(zNorm), 2.8) * 0.14;
    const frontWheelDist = Math.abs(z - 1.42);
    const rearWheelDist = Math.abs(z + 1.42);
    const fenderFlare =
      (frontWheelDist < 0.45 ? (1 - frontWheelDist / 0.45) * 0.06 : 0) +
      (rearWheelDist < 0.45 ? (1 - rearWheelDist / 0.45) * 0.07 : 0);

    // Tumblehome: upper beltline curves inward
    const yNorm = Math.max(0, (y - 0.25) / 0.54);
    const beltTaper = 1.0 - Math.pow(yNorm, 1.8) * 0.08;
    x *= endTaper * beltTaper + fenderFlare;

    // Slope hood down toward front & sculpt rear deck
    if (z > 0.65 && y > 0.55) {
      const hoodT = (z - 0.65) / 1.69;
      y -= hoodT * 0.22 * yNorm;
      // Subtle center hood power dome
      if (Math.abs(x) < 0.45) y += 0.025 * (1 - Math.abs(x) / 0.45);
    }
    if (z < -1.1 && y > 0.62) {
      const trunkT = (-z - 1.1) / 1.24;
      y -= trunkT * 0.09 * yNorm;
    }

    // Carve wheel well arches on lower sides
    if (Math.abs(x) > 0.72 && y < 0.58) {
      if (frontWheelDist < 0.43 || rearWheelDist < 0.43) {
        y = Math.max(y, 0.58);
      }
    }

    cbPos.setXYZ(i, x, y, z);
  }
  carBodyGeo.computeVertexNormals();

  const carBody = new THREE.Mesh(carBodyGeo, carPaintMat);
  carBody.castShadow = true;
  carBody.receiveShadow = true;
  proceduralCar.add(carBody);

  // Sculpted fastback cabin greenhouse (tapered roof & raked windshield/rear glass)
  const cabinGeo = new THREE.BoxGeometry(1.62, 0.46, 2.28, 6, 4, 10);
  const cgPos = cabinGeo.attributes.position;
  for (let i = 0; i < cgPos.count; i++) {
    let x = cgPos.getX(i);
    const y = cgPos.getY(i) + 0.98;
    let z = cgPos.getZ(i) - 0.16;
    const roofT = Math.max(0, (y - 0.75) / 0.46);
    // Narrow roof & rake front/rear glass inward
    x *= 1.0 - roofT * 0.2;
    if (z > 0.2) z -= roofT * 0.52;
    if (z < -0.4) z += roofT * 0.44;
    cgPos.setXYZ(i, x, y, z);
  }
  cabinGeo.computeVertexNormals();

  const greenhouse = new THREE.Mesh(cabinGeo, carGlassMat);
  greenhouse.castShadow = true;
  proceduralCar.add(greenhouse);

  // Painted roof cap matching tapered cabin top
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 1.24), carPaintMat);
  roofCap.position.set(0, 1.21, -0.2);
  roofCap.castShadow = true;
  proceduralCar.add(roofCap);

  // Side mirrors
  for (const mx of [-0.98, 0.98]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), carPaintMat);
    mirror.position.set(mx, 0.88, 0.58);
    mirror.castShadow = true;
    proceduralCar.add(mirror);
  }

  // Front grille + LED headlights + rear diffuser + dual exhausts + LED tail light bar
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.22, 0.06), mats.steelMat);
  grille.position.set(0, 0.36, 2.42);
  proceduralCar.add(grille);

  for (const lx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.06), headLedMat);
    hl.position.set(lx, 0.56, 2.36);
    proceduralCar.add(hl);
  }

  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.055, 0.06), tailLedMat);
  rearBar.position.set(0, 0.72, -2.37);
  proceduralCar.add(rearBar);

  for (const ex of [-0.55, 0.55]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12), alloyMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(ex, 0.25, -2.38);
    proceduralCar.add(exhaust);
  }

  // 4 wheels with real 5-spoke alloy rims & brass brake calipers
  const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimRingGeo = new THREE.TorusGeometry(0.22, 0.025, 8, 20);
  rimRingGeo.rotateY(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.22, 14);
  discGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.03, 0.42, 0.035);

  for (const [wx, wz] of [
    [-0.86, 1.42],
    [0.86, 1.42],
    [-0.86, -1.42],
    [0.86, -1.42],
  ]) {
    const wheel = new THREE.Group();
    wheel.position.set(wx, 0.35, wz);

    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = true;
    const caliper = new THREE.Mesh(discGeo, caliperMat);
    const rimRing = new THREE.Mesh(rimRingGeo, alloyMat);
    rimRing.position.x = wx < 0 ? -0.12 : 0.12;
    wheel.add(tire, caliper, rimRing);

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, alloyMat);
      spoke.position.x = wx < 0 ? -0.12 : 0.12;
      spoke.rotation.x = (s / 5) * Math.PI;
      wheel.add(spoke);
    }
    proceduralCar.add(wheel);
  }
  car.add(proceduralCar);
  scene.add(car);

  // Optional external DRACO .glb car model override (public/models/car.glb)
  const carDraco = new DRACOLoader();
  carDraco.setDecoderPath('./draco/gltf/');
  const carLoader = new GLTFLoader();
  carLoader.setDRACOLoader(carDraco);
  carLoader.load(
    './models/car.glb',
    (gltf) => {
      car.remove(proceduralCar);
      const model = gltf.scene;
      // Normalize scale to ~4.65m length and seat flush on the driveway
      const rawBox = new THREE.Box3().setFromObject(model);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const maxDim = Math.max(rawSize.x, rawSize.z, 0.001);
      const scaleFactor = 4.65 / maxDim;
      model.scale.setScalar(scaleFactor);
      model.updateMatrixWorld(true);

      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = scaledBox.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -scaledBox.min.y, -center.z);

      model.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
        }
      });
      car.add(carShadow, model);
      carDraco.dispose();
    },
    undefined,
    () => {
      carDraco.dispose();
    },
  );

  // ── 3. EXTRA INTERIOR & POOLSIDE REALISM ────────────────────────────────
  // Brass floor inlay border around living hall rug
  const inlay1 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.01, 0.025), mats.brassMat);
  inlay1.position.set(-2.0, 0.255, 1.2);
  const inlay2 = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.01, 0.025), mats.brassMat);
  inlay2.position.set(-2.0, 0.255, -2.8);
  scene.add(inlay1, inlay2);

  // Coffee table architectural books & brass tray
  const book1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), mats.oliveFabricMat);
  book1.position.set(-2.1, 0.63, -0.2);
  book1.rotation.y = 0.14;
  const book2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.28), mats.linenMat);
  book2.position.set(-2.08, 0.67, -0.22);
  book2.rotation.y = -0.08;
  scene.add(book1, book2);

  // Master suite teak nightstands + warm bedside table lamps
  for (const nx of [7.15, 10.05]) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.44, 0.48), mats.teakMat);
    stand.position.set(nx, 4.14, -2.75);
    stand.castShadow = true;
    stand.receiveShadow = true;
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 12), mats.brassMat);
    lampBase.position.set(nx, 4.45, -2.75);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.16, 14), mats.warmLedMat);
    lampShade.position.set(nx, 4.6, -2.75);
    scene.add(stand, lampBase, lampShade);
  }

  // Pair of teak & linen poolside sun loungers aligned north-south along the east deck (clear of glass & pool!)
  for (const lz of [-1.2, 1.4]) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 1.92), mats.teakMat);
    frame.position.set(13.3, 0.26, lz);
    frame.castShadow = true;
    frame.receiveShadow = true;
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 1.82), mats.linenMat);
    pad.position.set(13.3, 0.41, lz);
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.58), mats.linenMat);
    backrest.position.set(13.3, 0.55, lz - 0.68);
    backrest.rotation.x = 0.42;
    scene.add(frame, pad, backrest);
  }

  // Warm low architectural bollard lights along the entrance stepping pavers
  for (const [bx, bz] of [
    [-7.6, 8.8],
    [-6.6, 6.2],
    [-5.0, 4.4],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.58, 0.1), mats.steelMat);
    post.position.set(bx, 0.29, bz);
    post.castShadow = true;
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), mats.warmLedMat);
    lens.position.set(bx, 0.5, bz);
    scene.add(post, lens);
  }

  // Crisp dark gravel lawn-to-plinth border strip around front reflecting pool & entry
  const gravelFront = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.04, 0.55), mats.asphaltMat);
  gravelFront.position.set(3.2, -0.02, 9.05);
  gravelFront.receiveShadow = true;
  const gravelEast = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 14.8), mats.asphaltMat);
  gravelEast.position.set(17.55, -0.02, 1.6);
  gravelEast.receiveShadow = true;
  scene.add(gravelFront, gravelEast);

  // Manicured low tropical border hedges along driveway & front garden edge
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x1d3119, roughness: 0.9 });
  const hedgeGeo = new THREE.BoxGeometry(1.4, 0.58, 0.65);
  for (const [hx, hz, ry] of [
    [-16.4, 4.6, 0],
    [-14.8, 4.6, 0],
    [-13.2, 4.6, 0],
    [11.6, 7.6, Math.PI / 2],
    [11.6, 6.1, Math.PI / 2],
  ]) {
    const hedge = new THREE.Mesh(hedgeGeo, hedgeMat);
    hedge.position.set(hx, 0.24, hz);
    hedge.rotation.y = ry;
    hedge.castShadow = true;
    hedge.receiveShadow = true;
    scene.add(hedge);
  }

  // Teak low coffee table inside the garden pavilion
  const pavTable = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 0.65), mats.teakMat);
  pavTable.position.set(15.4, 0.44, -5.35);
  pavTable.castShadow = true;
  pavTable.receiveShadow = true;
  scene.add(pavTable);

  // ── 4. ARCHITECTURAL HOUSE REFINEMENTS (ROOF FASCIA, TRACKS, INTERIORS) ──
  // Brushed-steel roof parapet fascia trim & coping around main double-height roof slab
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(23.86, 0.14, 0.12), mats.steelMat);
  frontFascia.position.set(2.2, 7.56, 5.22);
  const rearFascia = new THREE.Mesh(new THREE.BoxGeometry(23.86, 0.14, 0.12), mats.steelMat);
  rearFascia.position.set(2.2, 7.56, -6.22);
  const leftFascia = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 11.46), mats.steelMat);
  leftFascia.position.set(-9.72, 7.56, -0.5);
  const rightFascia = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 11.46), mats.steelMat);
  rightFascia.position.set(14.12, 7.56, -0.5);
  scene.add(frontFascia, rearFascia, leftFascia, rightFascia);

  // Recessed warm soffit downlights along the front overhang & upper balcony ceiling
  const downlightGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14);
  for (const dx of [-7.0, -4.0, -1.0, 2.0, 5.0, 8.5, 11.5]) {
    const dl = new THREE.Mesh(downlightGeo, mats.warmLedMat);
    dl.position.set(dx, 7.03, 4.35);
    scene.add(dl);
  }

  // Sliding glass door floor & header tracks (front entrance + upper balcony)
  const frontTrack = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.03, 0.16), mats.steelMat);
  frontTrack.position.set(2.2, 0.26, 3.0);
  const upperTrack = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.03, 0.14), mats.steelMat);
  upperTrack.position.set(8.5, 3.92, 3.0);
  scene.add(frontTrack, upperTrack);

  // Architectural stone planters flanking the front entrance portal (sculpted tropical agave blades, NOT green balls!)
  const planterGeo = new THREE.BoxGeometry(0.86, 0.52, 0.86);
  const soilGeo = new THREE.BoxGeometry(0.76, 0.08, 0.76);
  const agaveBladeGeo = new THREE.PlaneGeometry(0.14, 0.72, 1, 3);
  agaveBladeGeo.translate(0, 0.36, 0);
  const ap = agaveBladeGeo.attributes.position;
  for (let i = 0; i < ap.count; i++) {
    const y = ap.getY(i);
    const t = Math.max(0, Math.min(1, y / 0.72));
    ap.setX(i, ap.getX(i) * (1 - t * 0.9));
    ap.setZ(i, t * t * 0.16);
  }
  agaveBladeGeo.computeVertexNormals();
  const planterLeafMat = new THREE.MeshStandardMaterial({
    color: 0x2c4e24,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  for (const px of [-4.65, -0.35]) {
    const box = new THREE.Mesh(planterGeo, mats.kotaMat);
    box.position.set(px, 0.51, 3.75);
    box.castShadow = true;
    box.receiveShadow = true;
    const soil = new THREE.Mesh(soilGeo, mats.asphaltMat);
    soil.position.set(px, 0.75, 3.75);
    scene.add(box, soil);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const blade = new THREE.Mesh(agaveBladeGeo, planterLeafMat);
      blade.position.set(px, 0.77, 3.75);
      blade.rotation.order = 'YXZ';
      blade.rotation.y = ang;
      blade.rotation.x = i < 5 ? 0.32 : 0.78;
      blade.castShadow = true;
      scene.add(blade);
    }
  }

  // Architectural teak louver accent + steel reveal strips on west blank plaster facade (breaks up boxiness!)
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.8, 0.08), mats.teakMat);
    slat.position.set(-8.74, 4.75, -0.2 - i * 0.28);
    slat.castShadow = true;
    scene.add(slat);
  }
  for (const ry of [3.55, 5.15]) {
    const reveal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 8.8), mats.steelMat);
    reveal.position.set(-8.7, ry, -1.2);
    scene.add(reveal);
  }

  // Dining table centerpiece ceramic bowl + brass candle holders
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.12, 16), mats.lateriteMat);
  bowl.position.set(-6.2, 1.08, -2.2);
  scene.add(bowl);

  // Master suite framed artwork above headboard
  const suiteArtFrame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.15, 0.05), mats.brassMat);
  suiteArtFrame.position.set(8.6, 5.65, -5.34);
  const suiteArtCanvas = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.05, 0.03), mats.linenMat);
  suiteArtCanvas.position.set(8.6, 5.65, -5.31);
  scene.add(suiteArtFrame, suiteArtCanvas);

  // ── 5. COMPLETE HOUSE INTERIORS (KITCHEN ISLAND, CURTAINS, WARDROBE) ───
  // Sleek teak & travertine kitchen island behind dining area
  const islandBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.88, 0.95), mats.teakMat);
  islandBase.position.set(-6.4, 0.69, -4.55);
  islandBase.castShadow = true;
  islandBase.receiveShadow = true;
  const islandTop = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.08, 1.05), mats.kotaMat);
  islandTop.position.set(-6.4, 1.16, -4.55);
  islandTop.castShadow = true;
  islandTop.receiveShadow = true;
  // Brass minimalist gooseneck faucet
  const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 10), mats.brassMat);
  faucetStem.position.set(-5.8, 1.37, -4.55);
  scene.add(islandBase, islandTop, faucetStem);

  // 3 minimalist steel & teak barstools at kitchen island
  for (const sx of [-7.2, -6.4, -5.6]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.64, 10), mats.steelMat);
    leg.position.set(sx, 0.57, -3.85);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.18, 0.06, 14), mats.teakMat);
    seat.position.set(sx, 0.91, -3.85);
    seat.castShadow = true;
    scene.add(leg, seat);
  }

  // Sheer linen floor-to-ceiling curtains framing living hall & master suite glass
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0xe6dfd2,
    roughness: 0.96,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  for (const [cx, cy, cz, ch] of [
    [-7.85, 1.92, 2.82, 3.32],
    [3.65, 1.92, 2.82, 3.32],
    [4.45, 5.45, 2.82, 3.05],
    [12.15, 5.45, 2.82, 3.05],
  ]) {
    const curtain = new THREE.Mesh(new THREE.BoxGeometry(0.65, ch, 0.12), curtainMat);
    curtain.position.set(cx, cy, cz);
    curtain.castShadow = true;
    scene.add(curtain);
  }

  // Master suite teak wardrobe recessed flush on north concrete wall, clear of stair landing & bathWall!
  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.65, 0.52), mats.teakMat);
  wardrobe.position.set(8.0, 5.24, -5.08);
  wardrobe.castShadow = true;
  wardrobe.receiveShadow = true;
  const wSeam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.55, 0.03), mats.steelMat);
  wSeam.position.set(8.0, 5.24, -4.81);
  for (const hx of [7.88, 8.12]) {
    const wh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.55, 0.04), mats.brassMat);
    wh.position.set(hx, 5.1, -4.79);
    scene.add(wh);
  }
  scene.add(wardrobe, wSeam);

  // Upper balcony round travertine side table between lounge chairs
  const balTable = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.42, 16), mats.kotaMat);
  balTable.position.set(8.45, 4.13, 4.25);
  balTable.castShadow = true;
  scene.add(balTable);

  // ── 6. PROPERTY COMPOUND FENCE & ARCHITECTURAL SLATTED GATE ────────────
  // Perimeter laterite & slatted teak compound fence enclosing the villa grounds
  const fenceHeight = 1.65;
  // West boundary wall (z: -15 .. +4.5 and +16.5 .. +20)
  const westWallRear = new THREE.Mesh(new THREE.BoxGeometry(0.42, fenceHeight, 20.5), mats.lateriteMat);
  westWallRear.position.set(-18.2, fenceHeight / 2, -5.2);
  westWallRear.castShadow = true;
  westWallRear.receiveShadow = true;
  scene.add(westWallRear);

  // North rear boundary wall (x: -18.2 .. +18.0, z: -15.4)
  const northWall = new THREE.Mesh(new THREE.BoxGeometry(36.4, fenceHeight, 0.42), mats.lateriteMat);
  northWall.position.set(-0.1, fenceHeight / 2, -15.4);
  northWall.castShadow = true;
  northWall.receiveShadow = true;
  scene.add(northWall);

  // Front low architectural boundary wall with vertical teak privacy slats (x: -9.8 .. +17.8, z: 16.2)
  const frontWallBase = new THREE.Mesh(new THREE.BoxGeometry(27.6, 0.72, 0.36), mats.lateriteMat);
  frontWallBase.position.set(4.0, 0.36, 16.2);
  frontWallBase.castShadow = true;
  frontWallBase.receiveShadow = true;
  scene.add(frontWallBase);

  for (let fx = -9.4; fx <= 17.4; fx += 0.45) {
    // Leave clean pedestrian opening at x in [-6.8, -4.6]
    if (fx > -6.8 && fx < -4.6) continue;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.12), mats.teakMat);
    slat.position.set(fx, 1.13, 16.2);
    slat.castShadow = true;
    scene.add(slat);
  }
  // Horizontal blackened-steel top & bottom rails unifying the vertical fence slats
  const fenceRailSegs: Array<[number, number]> = [
    [-8.15, 2.7],
    [6.4, 22.2],
  ];
  for (const [rx, rw] of fenceRailSegs) {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.05, 0.16), mats.steelMat);
    topRail.position.set(rx, 1.54, 16.2);
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.05, 0.16), mats.steelMat);
    botRail.position.set(rx, 0.74, 16.2);
    scene.add(topRail, botRail);
  }

  // Open slatted teak & steel sliding driveway gate tucked neatly open to the west (clear of Ferrari!)
  const openGateTop = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.12), mats.steelMat);
  openGateTop.position.set(-16.0, 1.54, 16.2);
  const openGateBot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.12), mats.steelMat);
  openGateBot.position.set(-16.0, 0.25, 16.2);
  scene.add(openGateTop, openGateBot);
  for (let gx = -17.4; gx <= -14.6; gx += 0.35) {
    const gs = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.28, 0.08), mats.teakMat);
    gs.position.set(gx, 0.89, 16.2);
    scene.add(gs);
  }

  // ── 7. ULTRA-DETAILED ROOM FURNISHINGS & MICRO-OBJECTS ─────────────────
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6a1a,
    emissive: 0xff4500,
    emissiveIntensity: 2.6,
    roughness: 0.4,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xeae4d8,
    roughness: 0.25,
    metalness: 0.05,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4d8,
    roughness: 0.18,
    metalness: 0.92,
  });
  const amberGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xb86820,
    transmission: 0.7,
    ior: 1.5,
    roughness: 0.1,
    transparent: true,
    opacity: 0.9,
  });

  // 7a. Living Room: Recessed Fireplace (with live warm flicker!) + Bookshelves + Floor Lamp + Indoor Plant
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 1.8), mats.steelMat);
  hearth.position.set(-8.28, 0.52, 1.6);
  const fireSlot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.25), emberMat);
  fireSlot.position.set(-8.22, 0.62, 1.6);
  const fireLight = new THREE.PointLight(0xff7722, 1.15, 7.5, 1.7);
  fireLight.position.set(-7.82, 0.82, 1.6);
  scene.add(hearth, fireSlot, fireLight);

  // Brass tray, candle & diffuser on coffee table
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 20), mats.brassMat);
  tray.position.set(-1.35, 0.62, -0.45);
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), ceramicMat);
  candle.position.set(-1.35, 0.69, -0.45);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), emberMat);
  flame.position.set(-1.35, 0.77, -0.45);
  scene.add(tray, candle, flame);

  // Tall indoor potted plant beside living hall TV
  const livPot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.44, 14), ceramicMat);
  livPot.position.set(-7.9, 0.47, -1.75);
  livPot.castShadow = true;
  scene.add(livPot);
  for (let i = 0; i < 8; i++) {
    const la = (i / 8) * Math.PI * 2;
    const leaf = new THREE.Mesh(agaveBladeGeo, planterLeafMat);
    leaf.position.set(-7.9, 0.7, -1.75);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = la;
    leaf.rotation.x = i < 3 ? 0.28 : 0.68;
    leaf.scale.setScalar(1.25);
    leaf.castShadow = true;
    scene.add(leaf);
  }

  // Floating teak bookshelves beside living hall TV + brass decorative sphere
  for (const sy of [1.25, 1.75, 2.25]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 1.2), mats.teakMat);
    shelf.position.set(-8.28, sy, -2.55);
    shelf.castShadow = true;
    scene.add(shelf);
    for (let b = 0; b < 4; b++) {
      const bk = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.22 + (b % 2) * 0.05, 0.05),
        b % 2 === 0 ? mats.oliveFabricMat : mats.linenMat,
      );
      bk.position.set(-8.26, sy + 0.13, -2.9 + b * 0.08);
      scene.add(bk);
    }
  }
  const shelfOrb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), mats.brassMat);
  shelfOrb.position.set(-8.25, 1.85, -2.25);
  scene.add(shelfOrb);

  // Sculptural brass floor lamp beside sectional sofa
  const flBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 16), mats.steelMat);
  flBase.position.set(-4.35, 0.27, -2.1);
  const flPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.68, 10), mats.brassMat);
  flPole.position.set(-4.35, 1.11, -2.1);
  const flShade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.28, 16), mats.warmLedMat);
  flShade.position.set(-4.35, 1.88, -2.1);
  scene.add(flBase, flPole, flShade);

  // 7b. Kitchen: Rear Full-Height Cabinetry + Appliances + Coffee Machine + Cutting Board + Plates/Glasses
  const rearCab = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 0.62), mats.teakMat);
  rearCab.position.set(-6.4, 1.65, -5.28);
  rearCab.castShadow = true;
  rearCab.receiveShadow = true;
  const ovenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.04), mats.steelMat);
  ovenDoor.position.set(-6.4, 1.55, -4.96);
  const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.04), chromeMat);
  ovenHandle.position.set(-6.4, 1.78, -4.92);
  const fridgePanel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.15, 0.04), chromeMat);
  fridgePanel.position.set(-7.62, 1.35, -4.96);
  const fridgeSeam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.15, 0.05), mats.steelMat);
  fridgeSeam.position.set(-7.62, 1.35, -4.94);
  for (const fx of [-7.7, -7.54]) {
    const fh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.55, 0.04), mats.steelMat);
    fh.position.set(fx, 1.45, -4.91);
    scene.add(fh);
  }
  scene.add(rearCab, ovenDoor, ovenHandle, fridgePanel, fridgeSeam);

  // Espresso coffee machine, teak cutting board, stacked plates & glasses on kitchen island
  const coffeeMachine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.34), mats.steelMat);
  coffeeMachine.position.set(-7.25, 1.38, -4.55);
  coffeeMachine.castShadow = true;
  const cuttingBoard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.32), mats.teakMat);
  cuttingBoard.position.set(-6.55, 1.215, -4.5);
  const plateStack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.08, 16), ceramicMat);
  plateStack.position.set(-6.05, 1.24, -4.65);
  scene.add(coffeeMachine, cuttingBoard, plateStack);

  for (const gx of [-6.85, -6.72]) {
    const glassCup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.11, 12), mats.glassMat);
    glassCup.position.set(gx, 1.255, -4.35);
    scene.add(glassCup);
  }
  // Induction cooktop + utensil crock + warm under-cabinet LED strip
  const cooktop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.015, 0.48), mats.steelMat);
  cooktop.position.set(-5.55, 1.21, -4.55);
  const crock = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.15, 12), ceramicMat);
  crock.position.set(-7.42, 1.275, -4.25);
  const underCabLed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.025, 0.04), mats.warmLedMat);
  underCabLed.position.set(-6.4, 2.02, -4.96);
  scene.add(cooktop, crock, underCabLed);

  // 7c. Dining Table: Linen Runner + Brass Taper Candles + Full Tableware Place Settings
  const runner = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.01, 0.34), mats.linenMat);
  runner.position.set(-6.2, 1.026, -2.2);
  scene.add(runner);
  for (const cx of [-6.65, -5.75]) {
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 12), mats.brassMat);
    holder.position.set(cx, 1.09, -2.2);
    const taper = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 8), ceramicMat);
    taper.position.set(cx, 1.24, -2.2);
    scene.add(holder, taper);
  }
  for (const dx of [-7.0, -6.2, -5.4]) {
    for (const dz of [-1.85, -2.55]) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 16), ceramicMat);
      plate.position.set(dx, 1.03, dz);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 12), mats.glassMat);
      cup.position.set(dx + 0.16, 1.07, dz + (dz < -2.2 ? 0.08 : -0.08));
      scene.add(plate, cup);
    }
  }

  // 7d. Master Bedroom: Potted Tropical Botanical Plant (natural blades, NOT sphere!) + Nightstand Book
  const bedPot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.42, 14), ceramicMat);
  bedPot.position.set(11.8, 4.13, 2.15);
  bedPot.castShadow = true;
  scene.add(bedPot);
  for (let i = 0; i < 9; i++) {
    const ba = (i / 9) * Math.PI * 2;
    const blade = new THREE.Mesh(agaveBladeGeo, planterLeafMat);
    blade.position.set(11.8, 4.35, 2.15);
    blade.rotation.order = 'YXZ';
    blade.rotation.y = ba;
    blade.rotation.x = i < 4 ? 0.28 : 0.68;
    blade.scale.setScalar(1.3);
    blade.castShadow = true;
    scene.add(blade);
  }
  const nightBook = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.18), mats.oliveFabricMat);
  nightBook.position.set(7.15, 4.38, -2.58);
  nightBook.rotation.y = 0.22;
  scene.add(nightBook);

  // 7e. En-Suite Bathroom (North-East Upper Wing: clear floor plan, zero overlap!)
  // Partition wall separating bedroom & en-suite bath (x = 10.35, z: -5.38..-2.95)
  const bathWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.95, 2.45), mats.kotaMat);
  bathWall.position.set(10.35, 5.4, -4.16);
  bathWall.castShadow = true;
  bathWall.receiveShadow = true;
  scene.add(bathWall);

  // Teak vanity + carved stone vessel sink + backlit mirror mounted flush on EAST wall (x = 12.41)
  const vanity = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.78, 1.2), mats.teakMat);
  vanity.position.set(12.12, 4.31, -3.25);
  vanity.castShadow = true;
  const stoneSink = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.14, 16), ceramicMat);
  stoneSink.position.set(12.1, 4.77, -3.25);
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 0.96), chromeMat);
  mirror.position.set(12.39, 5.56, -3.25);
  const mirrorGlow = new THREE.Mesh(new THREE.BoxGeometry(0.015, 1.14, 1.0), mats.warmLedMat);
  mirrorGlow.position.set(12.4, 5.56, -3.25);
  const towelRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.32, 12), mats.linenMat);
  towelRoll.position.set(12.1, 4.77, -2.85);
  const bottle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10), amberGlassMat);
  bottle1.position.set(12.1, 4.78, -3.65);
  const bottle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.13, 10), ceramicMat);
  bottle2.position.set(12.02, 4.765, -3.55);
  const sinkFaucet = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.28, 8), mats.brassMat);
  sinkFaucet.position.set(12.3, 4.84, -3.25);
  const bathMat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.9), mats.linenMat);
  bathMat.position.set(11.4, 3.93, -3.25);
  const bathLight = new THREE.PointLight(0xffdca8, 1.15, 5.5, 1.6);
  bathLight.position.set(11.6, 6.25, -4.0);
  scene.add(vanity, stoneSink, mirror, mirrorGlow, towelRoll, bottle1, bottle2, sinkFaucet, bathMat, bathLight);

  // Frameless glass walk-in shower enclosure in north-east corner (z: -5.36..-4.05, clear of vanity!)
  const showerGlass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.35, 0.03), mats.glassMat);
  showerGlass.position.set(11.82, 5.09, -4.05);
  const showerHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 16), mats.brassMat);
  showerHead.position.set(12.1, 6.2, -4.85);
  scene.add(showerGlass, showerHead);

  // 7f. Exterior Firepit Terrace (West Lawn, clear of laterite wall!) & Outdoor Dining Terrace (Front-East)
  const firepitPad = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.25, 0.1, 32), mats.kotaMat);
  firepitPad.position.set(-13.2, 0.0, -1.6);
  firepitPad.receiveShadow = true;
  const firepitBase = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.34, 20), mats.kotaMat);
  firepitBase.position.set(-13.2, 0.22, -1.6);
  firepitBase.castShadow = true;
  firepitBase.receiveShadow = true;
  const firepitEmbers = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 16), emberMat);
  firepitEmbers.position.set(-13.2, 0.39, -1.6);
  scene.add(firepitPad, firepitBase, firepitEmbers);

  // 4 outdoor lounge chairs around the firepit terrace
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lx = -13.2 + Math.cos(ang) * 1.95;
    const lz = -1.6 + Math.sin(ang) * 1.95;
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.38, 0.72), mats.teakMat);
    chair.position.set(lx, 0.24, lz);
    chair.rotation.y = -ang + Math.PI / 2;
    chair.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.66), mats.linenMat);
    cushion.position.set(lx, 0.47, lz);
    cushion.rotation.y = -ang + Math.PI / 2;
    scene.add(chair, cushion);
  }

  // Warm architectural exterior lanterns beside pavilion & firepit
  for (const [lx, lz] of [
    [13.8, -5.2],
    [-11.1, 0.1],
  ]) {
    const lFrame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, 0.22), mats.steelMat);
    lFrame.position.set(lx, 0.22, lz);
    const lCore = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.14), mats.warmLedMat);
    lCore.position.set(lx, 0.22, lz);
    scene.add(lFrame, lCore);
  }

  // Dedicated front-east stone terrace + outdoor patio dining table & 4 chairs (clear of both pools!)
  const outPad = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 3.8), mats.kotaMat);
  outPad.position.set(13.5, 0.0, 11.2);
  outPad.receiveShadow = true;
  const outTable = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 1.0), mats.teakMat);
  outTable.position.set(13.5, 0.8, 11.2);
  outTable.castShadow = true;
  const outLeg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 0.55), mats.steelMat);
  outLeg.position.set(13.5, 0.42, 11.2);
  scene.add(outPad, outTable, outLeg);
  for (const [ox, oz] of [
    [12.95, 11.88],
    [14.05, 11.88],
    [12.95, 10.52],
    [14.05, 10.52],
  ]) {
    const oc = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.46, 0.45), mats.teakMat);
    oc.position.set(ox, 0.28, oz);
    oc.castShadow = true;
    scene.add(oc);
  }

  // Update loop for animated TV fallback & subtle screen flicker
  let lastDraw = 0;
  const update = (time: number, glowFactor: number) => {
    tvGlow.intensity = (0.45 + Math.sin(time * 2.1) * 0.08) * Math.max(0.5, glowFactor * 0.55);
    fireLight.intensity = 0.95 + Math.sin(time * 6.5) * 0.18 + Math.cos(time * 11.2) * 0.1;

    if (!useVideo && time - lastDraw > 0.066) {
      lastDraw = time;
      const w = fallbackCanvas.width;
      const h = fallbackCanvas.height;

      // Subtle architectural dusk-to-horizon cinema loop
      const grad = fctx.createLinearGradient(0, 0, w, h);
      const shift = (Math.sin(time * 0.45) + 1) * 0.5;
      grad.addColorStop(0, `rgb(${Math.round(18 + shift * 22)}, ${Math.round(22 + shift * 16)}, 34)`);
      grad.addColorStop(0.55, `rgb(${Math.round(90 + shift * 75)}, ${Math.round(62 + shift * 38)}, 42)`);
      grad.addColorStop(1, '#121110');
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, w, h);

      // Moving architectural light bands
      fctx.fillStyle = 'rgba(196, 160, 104, 0.24)';
      for (let i = 0; i < 4; i++) {
        const bx = ((time * 28 + i * 140) % (w + 160)) - 80;
        fctx.fillRect(bx, 60 + i * 38, 90, 2);
      }

      fctx.fillStyle = 'rgba(239, 232, 218, 0.85)';
      fctx.font = '300 22px Georgia, serif';
      fctx.fillText('.nupura  ·  study 04', 34, h - 42);

      fallbackTex.needsUpdate = true;
    }
  };

  const dispose = () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    videoTex.dispose();
    fallbackTex.dispose();
  };

  return { update, dispose };
}
