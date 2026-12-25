import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createArchTextures } from './archTextures';

export type LightingMood = 'film' | 'morning' | 'golden' | 'blue';

interface MoodPreset {
  skyTop: number;
  skyHorizon: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  interiorGlow: number;
  poolTint: number;
  exposure: number;
  starOpacity: number;
}

const MOODS: Record<Exclude<LightingMood, 'film'>, MoodPreset> = {
  morning: {
    skyTop: 0x6788a6,
    skyHorizon: 0xdfcdb5,
    fogColor: 0xcfc0aa,
    fogDensity: 0.011,
    sunColor: 0xfff1d8,
    sunIntensity: 2.3,
    sunPos: [26, 26, 20],
    hemiSky: 0xdde8f2,
    hemiGround: 0x52483b,
    hemiIntensity: 1.15,
    interiorGlow: 0.85,
    poolTint: 0x263f46,
    exposure: 1.06,
    starOpacity: 0,
  },
  golden: {
    skyTop: 0x384461,
    skyHorizon: 0xd99254,
    fogColor: 0x73503b,
    fogDensity: 0.013,
    sunColor: 0xffb366,
    sunIntensity: 2.5,
    sunPos: [-28, 12, 14],
    hemiSky: 0xcca180,
    hemiGround: 0x2d2219,
    hemiIntensity: 0.82,
    interiorGlow: 2.1,
    poolTint: 0x1e2c33,
    exposure: 1.09,
    starOpacity: 0.15,
  },
  blue: {
    skyTop: 0x091121,
    skyHorizon: 0x1e2f4b,
    fogColor: 0x111722,
    fogDensity: 0.015,
    sunColor: 0x8ea9d2,
    sunIntensity: 0.65,
    sunPos: [-12, 20, -18],
    hemiSky: 0x2f4364,
    hemiGround: 0x161310,
    hemiIntensity: 0.52,
    interiorGlow: 3.3,
    poolTint: 0x0d1924,
    exposure: 1.16,
    starOpacity: 0.85,
  },
};

const lerpNumber = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpColor = (a: number, b: number, t: number, out: THREE.Color) =>
  out.setHex(a).lerp(new THREE.Color(b), t);

export interface VillaController {
  setProgress: (p: number) => void;
  setMood: (m: LightingMood) => void;
  setOrbitMode: (enabled: boolean) => void;
  dispose: () => void;
}

export function createVillaExperience(
  canvas: HTMLCanvasElement,
  onReady: () => void,
  onProgress: (pct: number) => void,
): VillaController {
  onProgress(15);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.38;
  const fog = new THREE.FogExp2(0x111722, 0.014);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.12, 220);

  // Sky gradient dome + subtle evening stars
  const skyGeo = new THREE.SphereGeometry(110, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(MOODS.morning.skyTop) },
      horizonColor: { value: new THREE.Color(MOODS.morning.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y * 1.45, 0.0, 1.0);
        gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.62)), 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  const starPositions: number[] = [];
  for (let i = 0; i < 420; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * (Math.PI * 0.42);
    const r = 98;
    starPositions.push(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi) + 6,
      r * Math.sin(phi) * Math.sin(theta),
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xf4ead8,
    size: 0.35,
    transparent: true,
    opacity: 0,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  onProgress(35);

  const tex = createArchTextures();

  // Lighting rig (exterior sun + hemisphere + warm interior hall + top floor + outdoor pool graze)
  const hemi = new THREE.HemisphereLight(0xdce7ef, 0x3b3328, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffcf9a, 1.9);
  sun.position.set(18, 22, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -28;
  sun.shadow.camera.right = 28;
  sun.shadow.camera.top = 22;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.0003;
  scene.add(sun);

  const livingLight = new THREE.PointLight(0xffcb84, 2.4, 20, 1.35);
  livingLight.position.set(-2.2, 4.9, -0.6);
  scene.add(livingLight);

  const diningLight = new THREE.PointLight(0xffbc6d, 2.0, 16, 1.4);
  diningLight.position.set(-6.0, 3.6, -2.0);
  scene.add(diningLight);

  const upperSuiteLight = new THREE.PointLight(0xffca80, 2.3, 18, 1.35);
  upperSuiteLight.position.set(8.2, 6.2, -0.6);
  scene.add(upperSuiteLight);

  const stairWashLight = new THREE.PointLight(0xffba6a, 1.9, 14, 1.5);
  stairWashLight.position.set(3.4, 4.2, -4.0);
  scene.add(stairWashLight);

  const lateriteGraze1 = new THREE.PointLight(0xff9f52, 2.2, 14, 1.6);
  lateriteGraze1.position.set(16.6, 1.2, 1.5);
  scene.add(lateriteGraze1);

  const pavilionLight = new THREE.PointLight(0xffbd6f, 2.1, 14, 1.5);
  pavilionLight.position.set(15.2, 2.2, -5.6);
  scene.add(pavilionLight);

  // Materials using procedural canvas PBR maps
  const concreteMat = new THREE.MeshStandardMaterial({
    map: tex.concreteMap,
    bumpMap: tex.concreteBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });
  const slabEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x2c2926,
    roughness: 0.82,
    metalness: 0.08,
  });
  const teakMat = new THREE.MeshStandardMaterial({
    map: tex.teakMap,
    roughness: 0.62,
    metalness: 0.05,
  });
  const lateriteMat = new THREE.MeshStandardMaterial({
    map: tex.lateriteMap,
    bumpMap: tex.lateriteBump,
    bumpScale: 0.08,
    roughness: 0.96,
    metalness: 0.02,
  });
  const kotaMat = new THREE.MeshStandardMaterial({
    map: tex.kotaMap,
    roughness: 0.66,
    metalness: 0.05,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    map: tex.plasterMap,
    roughness: 0.94,
    metalness: 0.0,
  });
  const juteMat = new THREE.MeshStandardMaterial({
    map: tex.juteMap,
    roughness: 0.96,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x161514,
    roughness: 0.42,
    metalness: 0.72,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc5a066,
    roughness: 0.26,
    metalness: 0.88,
  });
  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xd0c6b3,
    roughness: 0.95,
  });
  const oliveFabricMat = new THREE.MeshStandardMaterial({
    color: 0x454a36,
    roughness: 0.92,
  });
  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xc5b8a1,
    roughness: 0.72,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x1b2618,
    roughness: 1,
  });
  const poolMat = new THREE.MeshPhysicalMaterial({
    color: 0x13242c,
    bumpMap: tex.waterBump,
    bumpScale: 0.025,
    roughness: 0.06,
    metalness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0dfe6,
    transparent: true,
    opacity: 0.18,
    roughness: 0.06,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const railGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd5e3e8,
    transparent: true,
    opacity: 0.22,
    roughness: 0.05,
    side: THREE.DoubleSide,
  });
  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b3,
    emissive: 0xffb85c,
    emissiveIntensity: 1.9,
    roughness: 0.25,
  });

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    cast = true,
    receive = true,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    scene.add(mesh);
    return mesh;
  };

  onProgress(55);

  // ── 1. SITE, LAWN, STONE PLINTH & FRONT REFLECTING POOL ────────────────
  addBox(140, 0.4, 140, lawnMat, 0, -0.25, 0, false, true);
  // Main ground-floor honed Kota stone plinth (extends to courtyard rear)
  addBox(23.5, 0.25, 16.5, kotaMat, 2.0, 0.125, -2.5, false, true);
  // Outdoor slate stepping pavers leading from lawn to open entrance portal
  for (let i = 0; i < 6; i++) {
    addBox(2.6, 0.07, 1.0, kotaMat, -6.5 + i * 0.2, 0.035, 9.6 - i * 1.15, false, true);
  }
  addBox(3.4, 0.07, 1.8, kotaMat, -2.5, 0.04, 4.1, false, true);

  // Front reflecting pool beside approach
  addBox(15.2, 0.22, 4.1, slabEdgeMat, 3.2, 0.06, 6.7, false, true);
  const frontPool = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 3.55), poolMat);
  frontPool.rotation.x = -Math.PI / 2;
  frontPool.position.set(3.2, 0.18, 6.7);
  scene.add(frontPool);
  for (let x = -2.5; x <= 8.5; x += 3.6) {
    addBox(0.35, 0.04, 0.06, warmLedMat, x, 0.19, 4.95, false, false);
  }

  // ── 2. GROUND FLOOR SHELL & DOUBLE-HEIGHT LIVING HALL ─────────────────
  // Foreground left exposed laterite entry wall
  addBox(0.6, 3.45, 7.6, lateriteMat, -8.8, 1.75, 2.4, true, true);
  // Left enclosure wall (lime plaster)
  addBox(0.38, 6.4, 9.2, plasterMat, -8.5, 3.2, -1.2, true, true);
  // Towering board-formed concrete rear wall of main hall + dining
  addBox(11.6, 6.4, 0.45, concreteMat, -2.7, 3.2, -5.6, true, true);
  // Upper section continuing behind staircase & mezzanine
  addBox(10.0, 7.2, 0.45, concreteMat, 7.8, 3.6, -5.6, true, true);
  // Right outer wall (upper suite backdrop; ground floor glazed to lap pool court)
  addBox(0.38, 3.6, 8.8, plasterMat, 12.6, 5.4, -1.2, true, true);
  const eastPoolGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 3.45), glassMat);
  eastPoolGlass.rotation.y = Math.PI / 2;
  eastPoolGlass.position.set(12.6, 1.92, -1.2);
  scene.add(eastPoolGlass);
  addBox(0.14, 3.6, 0.14, steelMat, 12.6, 1.92, 3.0, true, true);
  addBox(0.14, 3.6, 0.14, steelMat, 12.6, 1.92, -1.2, true, true);
  addBox(0.14, 3.6, 0.14, steelMat, 12.6, 1.92, -5.4, true, true);
  // Double-height hall ceiling slab & warm oiled teak soffit (x: -9.5..13.5)
  addBox(23.8, 0.46, 11.4, slabEdgeMat, 2.2, 7.35, -0.5, true, true);
  addBox(22.8, 0.1, 10.8, teakMat, 2.2, 7.08, -0.5, false, true);

  // Subtle ceiling cove linear lighting strips inside hall & overhang
  for (const lx of [-5.5, -1.8, 2.0]) {
    addBox(2.4, 0.04, 0.08, warmLedMat, lx, 7.02, 3.8, false, false);
    addBox(2.4, 0.04, 0.08, warmLedMat, lx, 7.02, -1.6, false, false);
  }

  // Front Ground Floor Glass Facade — OPEN ENTRANCE PORTAL left clear at x ∈ [-3.9, -1.1]
  // Steel mullions & header beam
  addBox(21.4, 0.16, 0.18, steelMat, 2.2, 3.62, 3.0, true, true); // lintel separating GF & UF
  addBox(21.4, 0.16, 0.18, steelMat, 2.2, 6.98, 3.0, true, true); // upper lintel
  for (const cx of [-8.2, -4.0, -1.0, 4.0, 6.4, 10.0, 12.4]) {
    addBox(0.14, 6.85, 0.14, steelMat, cx, 3.55, 3.0, true, true);
  }
  // Ground floor glass panes (SKIPPING open doorway -4.0..-1.0!)
  const gfPaneRight = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 3.35), glassMat);
  gfPaneRight.position.set(1.5, 1.92, 3.0);
  scene.add(gfPaneRight);
  const gfPaneEast = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 3.35), glassMat);
  gfPaneEast.position.set(8.2, 1.92, 3.0);
  scene.add(gfPaneEast);
  // Double-height upper glass pane above living hall (-8.2..4.0)
  const ufHallGlass = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 3.25), glassMat);
  ufHallGlass.position.set(-2.1, 5.32, 3.0);
  scene.add(ufHallGlass);
  // Vertical teak louver screens framing left dining edge
  for (let i = 0; i < 14; i++) {
    addBox(0.06, 6.8, 0.2, teakMat, -8.05 + i * 0.26, 3.55, 3.08, true, true);
  }
  // Open sliding teak entrance door panels pushed neatly aside
  addBox(0.08, 3.35, 1.3, teakMat, -4.08, 1.92, 2.2, true, true);
  addBox(0.08, 3.35, 1.3, teakMat, -0.92, 1.92, 2.2, true, true);

  // ── 3. GROUND FLOOR INTERIORS: HALL, SOFA, DINING & STAIRCASE ─────────
  // Woven jute living room rug
  addBox(5.6, 0.04, 3.8, juteMat, -2.0, 0.27, -0.8, false, true);
  // Low modular linen L-sectional sofa
  addBox(3.9, 0.42, 1.15, linenMat, -2.1, 0.5, -1.75, true, true);
  addBox(3.9, 0.44, 0.28, linenMat, -2.1, 0.85, -2.2, true, true);
  addBox(1.15, 0.42, 2.0, linenMat, -3.55, 0.5, -0.65, true, true);
  // Throw pillows
  addBox(0.45, 0.35, 0.14, oliveFabricMat, -3.25, 0.85, -1.9, false, false);
  addBox(0.45, 0.35, 0.14, oliveFabricMat, -1.0, 0.85, -1.9, false, false);
  // Monolithic travertine coffee table
  addBox(1.9, 0.34, 1.15, travertineMat, -1.75, 0.44, -0.25, true, true);
  // Sculptural ceramic vessel on coffee table
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.28, 14), lateriteMat);
  vase.position.set(-1.5, 0.75, -0.25);
  scene.add(vase);
  // Pair of teak & linen lounge chairs
  for (const chx of [0.15, 0.15]) {
    const chz = chx === 0.15 ? -0.9 : 0;
    addBox(0.75, 0.36, 0.75, teakMat, chx, 0.45, chz - 0.1, true, true);
  }
  addBox(0.72, 0.16, 0.72, linenMat, 0.15, 0.66, -1.0, true, true);
  addBox(0.75, 0.36, 0.75, teakMat, -0.3, 0.45, 0.9, true, true);
  addBox(0.72, 0.16, 0.72, linenMat, -0.3, 0.66, 0.9, true, true);

  // Brass cylindrical pendant cluster over living hall
  [
    [-1.75, 4.1, -0.25, 2.9],
    [-1.1, 4.65, -0.65, 2.4],
    [-2.15, 4.95, 0.05, 2.1],
  ].forEach(([px, py, pz, cord]) => {
    addBox(0.02, cord, 0.02, brassMat, px, py + cord / 2, pz, false, false);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.46, 16), brassMat);
    shade.position.set(px, py, pz);
    scene.add(shade);
  });

  // Large framed artwork on board-formed concrete back wall (shifted left to frame stair wall cleanly)
  addBox(2.3, 2.75, 0.06, brassMat, -4.3, 2.9, -5.32, false, false);
  addBox(2.16, 2.61, 0.04, oliveFabricMat, -4.3, 2.9, -5.29, false, false);

  // Solid oiled teak Dining Area (x = -6.2, z = -2.2)
  addBox(2.8, 0.08, 1.15, teakMat, -6.2, 0.98, -2.2, true, true);
  addBox(0.1, 0.74, 0.9, steelMat, -7.2, 0.61, -2.2, true, true);
  addBox(0.1, 0.74, 0.9, steelMat, -5.2, 0.61, -2.2, true, true);
  for (const cx of [-7.1, -6.2, -5.3]) {
    addBox(0.45, 0.48, 0.45, teakMat, cx, 0.5, -1.35, true, true);
    addBox(0.45, 0.48, 0.45, teakMat, cx, 0.5, -3.05, true, true);
  }
  // Linear brass dining pendant
  addBox(2.0, 0.08, 0.12, brassMat, -6.2, 2.85, -2.2, false, false);
  addBox(2.0, 0.03, 0.06, warmLedMat, -6.2, 2.8, -2.2, false, false);

  // ── ARCHITECTURAL CANTILEVERED STAIRCASE (y = 0.25 → y = 3.92 exact) ────
  const stairRise = 3.92 - 0.25; // 3.67 m
  const totalRisers = 18;
  const riserH = stairRise / totalRisers; // ~0.2039 m
  const treadCount = 17;
  const stairZCenter = -4.67;
  const stairWidth = 1.38; // z: -5.36 .. -3.98
  const treadStartX = -0.35;
  const treadPitchX = 0.285; // ends cleanly at x = 4.21 flush with mezzanine slab x = 4.2

  // Monolithic honed Kota stone starter plinth (first riser block)
  addBox(1.15, riserH, 1.66, kotaMat, -0.88, 0.25 + riserH / 2, -4.53, true, true);
  addBox(1.16, 0.015, 0.02, brassMat, -0.88, 0.25 + riserH - 0.004, -3.7, false, false);
  // Subtle shadow-gap base recess strip under plinth
  addBox(1.06, 0.035, 1.54, slabEdgeMat, -0.88, 0.268, -4.56, false, false);

  // Sculptural stoneware urn & tropical leaf planter beside starter plinth
  const urn = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.56, 16), lateriteMat);
  urn.position.set(-1.72, 0.53, -4.65);
  urn.castShadow = true;
  scene.add(urn);
  for (let l = 0; l < 5; l++) {
    const la = (l / 5) * Math.PI * 2 + 0.3;
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.72, 0.018), steelMat);
    stem.position.set(-1.72 + Math.cos(la) * 0.06, 1.05, -4.65 + Math.sin(la) * 0.06);
    stem.rotation.z = Math.cos(la) * 0.28;
    stem.rotation.x = Math.sin(la) * 0.28;
    scene.add(stem);
    const leaf = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x263f22, roughness: 0.78, side: THREE.DoubleSide }),
    );
    leaf.scale.set(0.7, 1.35, 1);
    leaf.position.set(-1.72 + Math.cos(la) * 0.2, 1.38 + (l % 2) * 0.12, -4.65 + Math.sin(la) * 0.2);
    leaf.rotation.x = -Math.PI / 2.6 + Math.sin(la) * 0.25;
    leaf.rotation.z = la;
    scene.add(leaf);
  }

  // Continuous recessed blackened-steel diagonal structural spine beam under treads
  const spineCurve = new THREE.LineCurve3(
    new THREE.Vector3(treadStartX - 0.16, 0.25 + riserH * 0.65, -5.08),
    new THREE.Vector3(treadStartX + (treadCount - 1) * treadPitchX + 0.15, 3.74, -5.08),
  );
  const spineTube = new THREE.Mesh(
    new THREE.TubeGeometry(spineCurve, 2, 0.09, 6, false),
    steelMat,
  );
  spineTube.castShadow = true;
  scene.add(spineTube);

  // Per-step independent warm LED materials for sequential motion-sensor illumination
  const stepLedMats: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < treadCount; i++) {
    const sx = treadStartX + i * treadPitchX;
    const topY = 0.25 + (i + 2) * riserH;
    const treadThickness = 0.072;

    // Wall-mounted blackened steel anchor plate bolted flush to board-formed concrete wall
    addBox(0.24, 0.11, 0.035, steelMat, sx, topY - treadThickness / 2 - 0.01, -5.355, true, true);
    // Subtle steel side support bracket under tread root
    addBox(0.18, 0.06, 0.42, steelMat, sx, topY - treadThickness - 0.025, -5.14, true, false);

    // Thick sculpted oiled teak tread with slight 2.5cm nosing overhang
    addBox(0.31, treadThickness, stairWidth, teakMat, sx + 0.01, topY - treadThickness / 2, stairZCenter, true, true);

    // Darker recessed teak shadow-line soffit lip underneath tread
    addBox(0.27, 0.014, stairWidth - 0.04, slabEdgeMat, sx + 0.01, topY - treadThickness - 0.007, stairZCenter, false, false);

    // Brushed brass anti-slip nosing inlay strip flush along front lip of every step
    addBox(0.014, 0.009, stairWidth - 0.02, brassMat, sx - 0.138, topY + 0.002, stairZCenter, false, false);

    // Independent warm linear LED strip recessed underneath the front overhang
    const stepLedMat = new THREE.MeshStandardMaterial({
      color: 0xffdfab,
      emissive: 0xffb357,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    stepLedMats.push(stepLedMat);
    addBox(0.022, 0.012, stairWidth - 0.12, stepLedMat, sx - 0.115, topY - treadThickness - 0.008, stairZCenter, false, false);

    // Brushed brass machined cylindrical standoff pucks on outer edge (every 2nd tread)
    if (i % 2 === 0 || i === treadCount - 1) {
      const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.045, 16), brassMat);
      puck.rotation.x = Math.PI / 2;
      puck.position.set(sx + 0.01, topY - treadThickness / 2, -3.965);
      scene.add(puck);
    }

    // Wall-recessed brushed brass step sconce fixtures every 4 steps
    if (i === 2 || i === 6 || i === 10 || i === 14) {
      addBox(0.11, 0.075, 0.02, brassMat, sx, topY + 0.28, -5.36, false, false);
      addBox(0.085, 0.025, 0.022, warmLedMat, sx, topY + 0.26, -5.355, false, false);
    }
  }

  // Angled continuous low-iron tempered glass stair balustrade (extruded polygon matching exact slope)
  const balStartX = treadStartX - 0.14;
  const balEndX = treadStartX + (treadCount - 1) * treadPitchX + 0.16;
  const balBotY0 = 0.25 + riserH * 1.1;
  const balBotY1 = 3.68;
  const balHeight = 1.02;
  const glassShape = new THREE.Shape();
  glassShape.moveTo(balStartX, balBotY0);
  glassShape.lineTo(balEndX, balBotY1);
  glassShape.lineTo(balEndX, balBotY1 + balHeight + 0.24);
  glassShape.lineTo(balStartX, balBotY0 + balHeight + 0.12);
  glassShape.closePath();

  const stairGlassGeo = new THREE.ExtrudeGeometry(glassShape, {
    depth: 0.02,
    bevelEnabled: false,
  });
  const stairGlassMesh = new THREE.Mesh(stairGlassGeo, railGlassMat);
  stairGlassMesh.position.set(0, 0, -3.965);
  scene.add(stairGlassMesh);

  // Continuous brushed brass handrail with bottom vertical newel post + curved return elbows
  const railZ = -3.955;
  const postX = balStartX + 0.02;
  const postBotY = 0.25 + riserH;
  const postTopY = balBotY0 + balHeight + 0.13;
  // Grounded vertical steel & brass newel post anchored cleanly into stone starter plinth
  const newel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, postTopY - postBotY, 16), brassMat);
  newel.position.set(postX, (postTopY + postBotY) / 2, railZ);
  scene.add(newel);
  const newelFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.018, 16), steelMat);
  newelFlange.position.set(postX, postBotY + 0.009, railZ);
  scene.add(newelFlange);

  const railPts = [
    new THREE.Vector3(postX - 0.14, postTopY, railZ),
    new THREE.Vector3(postX, postTopY, railZ),
    new THREE.Vector3(balEndX, 4.96, railZ),
    new THREE.Vector3(4.25, 4.96, railZ),
  ];
  const smoothRail = new THREE.CatmullRomCurve3(railPts, false, 'catmullrom', 0.12);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(smoothRail, 48, 0.028, 12, false), brassMat));

  // Luminous ceiling slot skylight directly above staircase flight
  addBox(5.6, 0.05, 0.22, warmLedMat, 1.9, 7.04, -4.68, false, false);

  // ── 4. TOP FLOOR: MEZZANINE GALLERY, MASTER SUITE & BALCONY ────────────
  // Upper floor slab spanning east wing (x = 4.2..12.8, z = -5.6..5.35 including cantilevered balcony!)
  addBox(8.6, 0.28, 10.95, concreteMat, 8.5, 3.74, -0.12, true, true);
  addBox(8.5, 0.06, 10.85, kotaMat, 8.5, 3.89, -0.12, false, true);

  // Sleek glass mezzanine balustrade overlooking the double-height living hall
  // OPEN STAIR LANDING GAP at z = -5.36 .. -3.96 so visitor walks smoothly onto top floor!
  const mezRailLen = 6.96; // z = -3.96 .. 3.0
  const mezRailZCenter = -0.48;
  const mezRailGlass = new THREE.Mesh(new THREE.PlaneGeometry(mezRailLen, 1.04), railGlassMat);
  mezRailGlass.rotation.y = Math.PI / 2;
  mezRailGlass.position.set(4.25, 4.44, mezRailZCenter);
  scene.add(mezRailGlass);
  addBox(0.06, 0.05, mezRailLen, brassMat, 4.25, 4.96, mezRailZCenter, false, false);
  // Brass standoff pucks along mezzanine edge
  for (let mz = -3.8; mz <= 2.8; mz += 1.32) {
    const mp = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 14), brassMat);
    mp.rotation.z = Math.PI / 2;
    mp.position.set(4.23, 3.92, mz);
    scene.add(mp);
  }

  // Upper floor Master Bedroom Suite
  // Warm woven rug under bed
  addBox(3.8, 0.03, 3.2, juteMat, 8.4, 3.93, -1.2, false, true);
  // Low teak platform bed + ivory linen + olive throw
  addBox(2.2, 0.28, 2.35, teakMat, 8.6, 4.06, -2.0, true, true);
  addBox(2.05, 0.24, 2.15, linenMat, 8.6, 4.32, -2.0, true, true);
  addBox(2.08, 0.08, 0.85, oliveFabricMat, 8.6, 4.45, -1.25, false, false);
  // Pillows & teak headboard
  addBox(2.4, 0.95, 0.14, teakMat, 8.6, 4.55, -3.12, true, true);
  addBox(0.65, 0.18, 0.42, linenMat, 8.15, 4.52, -2.72, false, false);
  addBox(0.65, 0.18, 0.42, linenMat, 9.05, 4.52, -2.72, false, false);
  // Brass globe pendant bedside lamp
  addBox(0.02, 2.0, 0.02, brassMat, 7.25, 6.08, -2.55, false, false);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), warmLedMat);
  globe.position.set(7.25, 5.05, -2.55);
  scene.add(globe);

  // Signature brushed-brass projecting window seat on east wall
  addBox(0.95, 0.14, 2.8, brassMat, 12.1, 4.38, -0.4, true, true);
  addBox(0.88, 0.16, 2.65, linenMat, 12.1, 4.53, -0.4, false, false);
  addBox(0.16, 2.1, 2.8, brassMat, 12.48, 5.42, -0.4, false, false);

  // Open sliding glass balcony portal on upper front wall (x ∈ [6.5, 9.9] wide open!)
  const balGlassLeft = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.1), glassMat);
  balGlassLeft.position.set(5.25, 5.45, 3.0);
  scene.add(balGlassLeft);
  const balGlassRight = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.1), glassMat);
  balGlassRight.position.set(11.2, 5.45, 3.0);
  scene.add(balGlassRight);

  // Upper glass balcony balustrade overlooking front lawn & reflecting pool
  const balRail = new THREE.Mesh(new THREE.PlaneGeometry(8.55, 1.05), railGlassMat);
  balRail.position.set(8.5, 4.44, 5.32);
  scene.add(balRail);
  addBox(8.55, 0.05, 0.06, brassMat, 8.5, 4.98, 5.32, false, false);
  // Two teak balcony lounge chairs
  addBox(0.8, 0.36, 0.85, teakMat, 6.2, 4.1, 4.15, true, true);
  addBox(0.8, 0.36, 0.85, teakMat, 10.7, 4.1, 4.15, true, true);

  onProgress(75);

  // ── 5. OUTDOOR LAP POOL COURT, LATERITE WALL & GARDEN PAVILION ─────────
  // Long narrow dark lap pool tucked along east boundary
  addBox(3.5, 0.22, 13.8, slabEdgeMat, 15.6, 0.06, 1.6, false, true);
  const lapPool = new THREE.Mesh(new THREE.PlaneGeometry(2.95, 13.2), poolMat);
  lapPool.rotation.x = -Math.PI / 2;
  lapPool.position.set(15.6, 0.18, 1.6);
  scene.add(lapPool);
  // Towering exposed porous Kerala laterite boundary wall
  addBox(0.55, 3.4, 18.0, lateriteMat, 17.85, 1.7, -0.2, true, true);
  addBox(0.08, 0.05, 14.0, warmLedMat, 17.42, 0.22, 1.4, false, false);

  // Minimal slatted oiled teak garden pavilion at north head of lap pool
  addBox(3.8, 0.18, 3.4, kotaMat, 15.4, 0.22, -6.2, false, true);
  addBox(4.2, 0.22, 3.8, slabEdgeMat, 15.4, 3.25, -6.2, true, true);
  addBox(3.8, 0.08, 3.4, teakMat, 15.4, 3.12, -6.2, false, true);
  for (let i = 0; i < 12; i++) {
    addBox(0.08, 2.85, 0.14, teakMat, 13.7 + i * 0.31, 1.68, -7.75, true, true);
  }
  addBox(2.4, 0.38, 1.1, linenMat, 15.4, 0.5, -6.5, true, true);

  // Tropical coconut palms framing villa & courtyard
  const palmGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b3127, roughness: 0.95 });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x20321f,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  const makePalm = (x: number, z: number, height: number, lean: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.35, height * 0.42, lean * 0.14),
      new THREE.Vector3(lean, height, lean * 0.26),
    ];
    const trunk = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trunkPts), 14, 0.2, 8, false),
      trunkMat,
    );
    trunk.castShadow = true;
    p.add(trunk);

    const crown = new THREE.Group();
    crown.position.copy(trunkPts[2]);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 3.9, 1, 4), frondMat);
      const posAttr = frond.geometry.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        const y = posAttr.getY(v);
        posAttr.setZ(v, -Math.pow((y + 1.95) * 0.3, 2));
      }
      frond.geometry.computeVertexNormals();
      frond.rotation.order = 'YXZ';
      frond.rotation.y = ang;
      frond.rotation.x = Math.PI / 2.2;
      frond.position.set(Math.sin(ang) * 1.5, -0.35, Math.cos(ang) * 1.5);
      crown.add(frond);
    }
    p.add(crown);
    p.userData.crown = crown;
    p.userData.phase = x * 0.6;
    palmGroup.add(p);
  };

  makePalm(-13.5, -9.5, 13.5, 1.4);
  makePalm(-4.5, -11.5, 15.2, -0.9);
  makePalm(5.5, -13.0, 16.0, 1.1);
  makePalm(14.5, -10.5, 13.8, -1.2);
  makePalm(-16.0, 2.5, 12.2, 1.5);
  makePalm(20.5, 3.5, 12.8, -1.4);
  makePalm(24.5, 7.5, 13.0, -1.0);
  scene.add(palmGroup);

  // Frangipani courtyard accent tree near front deck
  const frang = new THREE.Group();
  frang.position.set(11.6, 0.25, 5.2);
  const fTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 8), trunkMat);
  fTrunk.position.y = 1.1;
  frang.add(fTrunk);
  for (let i = 0; i < 4; i++) {
    const bAng = (i / 4) * Math.PI * 2 + 0.5;
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 1), frondMat);
    canopy.scale.set(1.25, 0.55, 1.25);
    canopy.position.set(Math.cos(bAng) * 0.8, 2.35 + (i % 2) * 0.3, Math.sin(bAng) * 0.8);
    frang.add(canopy);
  }
  scene.add(frang);

  // ── 6. FULL TWO-STOREY CINEMATIC WALKTHROUGH SPLINE ────────────────────
  // 17 evenly paced points so Chapter buttons 01..08 match their exact spaces:
  // 01 Exterior (p=0.00) · 02 Pool approach (p=0.14) · 03 Portal entry (p=0.29) · 04 Living hall (p=0.43)
  // 05 Dining & plinth (p=0.57) · 06 Climbing 17 lit treads (p=0.71) · 07 Top floor suite & balcony (p=0.86) · 08 Outdoor pool & dusk (p=1.00)
  const camCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-13.8, 3.2, 17.8),  // 0 (01) Exterior reveal
    new THREE.Vector3(-10.0, 2.45, 14.5), // 1
    new THREE.Vector3(-6.4, 1.92, 11.2),  // 2 (02) Approach beside reflecting pool
    new THREE.Vector3(-3.0, 1.85, 6.8),   // 3      Lining up with open teak doorway
    new THREE.Vector3(-2.5, 1.78, 3.4),   // 4 (03) Threshold — entering the front portal
    new THREE.Vector3(-1.4, 1.88, 1.3),   // 5      Inside living hall looking across
    new THREE.Vector3(0.4, 1.95, 0.15),   // 6 (04) Double-height living hall framing sofa & stair
    new THREE.Vector3(-3.8, 2.02, -0.55), // 7      Moving past sofa toward dining
    new THREE.Vector3(-5.0, 2.05, -2.1),  // 8 (05) Dining & board-formed concrete wall
    new THREE.Vector3(-2.0, 1.95, -4.1),  // 9      Approaching stone starter plinth
    new THREE.Vector3(-0.35, 2.02, -4.62),// 10     Foot of staircase centered on treads
    new THREE.Vector3(1.85, 3.68, -4.62), // 11 (06) Mid-flight realistic eye-height climb
    new THREE.Vector3(4.05, 5.26, -4.62), // 12     Top tread crossing open landing gap
    new THREE.Vector3(5.6, 5.42, -2.3),   // 13     Mezzanine gallery overlook into suite
    new THREE.Vector3(7.6, 5.35, 0.75),   // 14 (07) Top floor master bedroom & brass window seat
    new THREE.Vector3(8.5, 5.25, 4.15),   // 15     Out on open glass balcony above pool
    new THREE.Vector3(21.5, 6.2, 18.8),   // 16 (08) Unobstructed wide twilight outdoor finale
  ]);

  const lookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.2, 3.2, -0.5),   // 0 (01)
    new THREE.Vector3(-1.0, 2.4, 2.0),   // 1
    new THREE.Vector3(-2.3, 1.9, 1.8),   // 2 (02)
    new THREE.Vector3(-2.5, 1.82, -1.5), // 3
    new THREE.Vector3(-2.4, 1.78, -2.4), // 4 (03)
    new THREE.Vector3(-4.2, 1.78, -1.8), // 5
    new THREE.Vector3(-3.8, 1.75, -2.0), // 6 (04)
    new THREE.Vector3(-2.2, 2.0, -4.2),  // 7
    new THREE.Vector3(-0.8, 2.15, -4.6), // 8 (05) framing dining, artwork, plinth & stairs
    new THREE.Vector3(1.5, 2.95, -4.65), // 9
    new THREE.Vector3(2.8, 3.7, -4.65),  // 10
    new THREE.Vector3(4.8, 4.95, -4.45), // 11 (06) climbing gaze up brass rail
    new THREE.Vector3(6.8, 5.1, -3.2),   // 12
    new THREE.Vector3(8.8, 4.9, -1.6),   // 13
    new THREE.Vector3(11.8, 4.85, -0.4), // 14 (07) brass window seat & suite
    new THREE.Vector3(4.0, 2.6, 8.8),    // 15      out over pool & lawn
    new THREE.Vector3(6.5, 2.8, 0.5),    // 16 (08) wide villa & lap pool court finale
  ]);

  let targetProgress = 0;
  let currentProgress = 0;
  let mood: LightingMood = 'film';
  let orbitMode = false;
  let orbitYaw = 0.25;
  let orbitPitch = 0.16;
  let orbitDist = 21;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  const tmpTop = new THREE.Color();
  const tmpHorizon = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpHemiS = new THREE.Color();
  const tmpHemiG = new THREE.Color();
  const tmpPool = new THREE.Color();
  const lookTarget = new THREE.Vector3();

  const applyLighting = (p: number) => {
    let a: MoodPreset;
    let b: MoodPreset;
    let t: number;

    if (mood === 'film') {
      if (p < 0.45) {
        a = MOODS.morning;
        b = MOODS.golden;
        t = p / 0.45;
      } else {
        a = MOODS.golden;
        b = MOODS.blue;
        t = (p - 0.45) / 0.55;
      }
    } else {
      a = MOODS[mood];
      b = MOODS[mood];
      t = 0;
    }

    skyMat.uniforms.topColor.value.copy(lerpColor(a.skyTop, b.skyTop, t, tmpTop));
    skyMat.uniforms.horizonColor.value.copy(lerpColor(a.skyHorizon, b.skyHorizon, t, tmpHorizon));
    fog.color.copy(lerpColor(a.fogColor, b.fogColor, t, tmpFog));
    fog.density = lerpNumber(a.fogDensity, b.fogDensity, t);
    starMat.opacity = lerpNumber(a.starOpacity, b.starOpacity, t);

    sun.color.copy(lerpColor(a.sunColor, b.sunColor, t, tmpSun));
    sun.intensity = lerpNumber(a.sunIntensity, b.sunIntensity, t);
    sun.position.set(
      lerpNumber(a.sunPos[0], b.sunPos[0], t),
      lerpNumber(a.sunPos[1], b.sunPos[1], t),
      lerpNumber(a.sunPos[2], b.sunPos[2], t),
    );

    hemi.color.copy(lerpColor(a.hemiSky, b.hemiSky, t, tmpHemiS));
    hemi.groundColor.copy(lerpColor(a.hemiGround, b.hemiGround, t, tmpHemiG));
    hemi.intensity = lerpNumber(a.hemiIntensity, b.hemiIntensity, t);

    const glow = lerpNumber(a.interiorGlow, b.interiorGlow, t);
    livingLight.intensity = glow * 1.25;
    diningLight.intensity = glow * 1.05;
    upperSuiteLight.intensity = glow * 1.2;
    stairWashLight.intensity = glow * 1.35;
    lateriteGraze1.intensity = glow * 1.1;
    pavilionLight.intensity = glow * 1.05;
    warmLedMat.emissiveIntensity = Math.max(0.65, glow * 0.85);
    poolMat.color.copy(lerpColor(a.poolTint, b.poolTint, t, tmpPool));
    renderer.toneMappingExposure = lerpNumber(a.exposure, b.exposure, t);
    scene.environmentIntensity = mood === 'blue' || (mood === 'film' && p > 0.72) ? 0.24 : 0.42;

    // Sequential motion-sensor warm LED cascade across all 17 stair treads
    const stairWave = (p - 0.56) / 0.22; // peaks smoothly right during Chapter 06 climb
    stepLedMats.forEach((mat, idx) => {
      const normIdx = idx / Math.max(1, stepLedMats.length - 1);
      const waveDist = Math.abs(normIdx - stairWave);
      const cascadeBoost = stairWave >= -0.25 && stairWave <= 1.35
        ? Math.max(0, 1 - waveDist * 2.2) * 2.3
        : 0;
      const baseStepGlow = Math.max(0.45, glow * 0.55);
      mat.emissiveIntensity = baseStepGlow + cascadeBoost;
    });
  };

  const resize = () => {
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    camera.aspect = Math.max(0.5, w / Math.max(1, h));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };
  resize();
  window.addEventListener('resize', resize);

  const onPointerDown = (e: PointerEvent) => {
    if (!orbitMode) return;
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!isDragging || !orbitMode) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    orbitYaw -= dx * 0.0055;
    orbitPitch = Math.max(-0.06, Math.min(0.75, orbitPitch + dy * 0.004));
  };
  const onPointerUp = (e: PointerEvent) => {
    isDragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };
  const onWheel = (e: WheelEvent) => {
    if (!orbitMode) return;
    orbitDist = Math.max(6, Math.min(34, orbitDist + e.deltaY * 0.012));
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: true });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;
  let elapsed = 0;

  const tick = () => {
    rafId = requestAnimationFrame(tick);
    elapsed += 0.016;

    currentProgress += (targetProgress - currentProgress) * (reducedMotion ? 1 : 0.075);
    const clampedP = Math.max(0, Math.min(1, currentProgress));

    applyLighting(clampedP);

    if (orbitMode) {
      const center = new THREE.Vector3(3.0, 2.8, 0.2);
      camera.position.set(
        center.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * orbitDist,
        Math.max(1.2, center.y + Math.sin(orbitPitch) * orbitDist),
        center.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * orbitDist,
      );
      camera.fov = 48;
      camera.updateProjectionMatrix();
      camera.lookAt(center);
    } else {
      camCurve.getPoint(clampedP, camera.position);
      lookCurve.getPoint(clampedP, lookTarget);

      // Subtle human stair-stepping cadence solely during the staircase ascent
      if (!reducedMotion && clampedP >= 0.60 && clampedP <= 0.77) {
        const climbU = (clampedP - 0.60) / 0.17;
        const envelope = Math.sin(climbU * Math.PI);
        const bob = Math.sin(climbU * 14 * Math.PI) * 0.018 * envelope;
        camera.position.y += bob;
        lookTarget.y += bob * 0.45;
      }

      // Dynamic architectural lens breathing (wider inside hall/suite, tighter hero framing outdoors)
      const targetFov =
        clampedP < 0.16
          ? 45
          : clampedP < 0.54
            ? 50
            : clampedP < 0.78
              ? 47
              : clampedP < 0.90
                ? 49
                : 44;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * 0.08;
        camera.updateProjectionMatrix();
      }

      camera.lookAt(lookTarget);
    }

    if (!reducedMotion) {
      palmGroup.children.forEach((p) => {
        const crown = p.userData.crown as THREE.Group | undefined;
        if (crown) {
          crown.rotation.z = Math.sin(elapsed * 0.65 + (p.userData.phase as number)) * 0.024;
        }
      });
      tex.waterBump.offset.x = (elapsed * 0.025) % 1;
      tex.waterBump.offset.y = (elapsed * 0.015) % 1;
    }

    renderer.render(scene, camera);
  };

  onProgress(100);
  onReady();
  tick();

  return {
    setProgress: (p: number) => {
      targetProgress = Math.max(0, Math.min(1, p));
    },
    setMood: (m: LightingMood) => {
      mood = m;
    },
    setOrbitMode: (enabled: boolean) => {
      if (enabled && !orbitMode) {
        const offset = camera.position.clone().sub(new THREE.Vector3(3.0, 2.8, 0.2));
        orbitDist = Math.max(7, Math.min(32, offset.length()));
        orbitYaw = Math.atan2(offset.x, offset.z);
        orbitPitch = Math.max(-0.06, Math.min(0.75, Math.asin(offset.y / Math.max(1, orbitDist))));
      }
      orbitMode = enabled;
    },
    dispose: () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      envTex.dispose();
      pmrem.dispose();
      tex.dispose();
      renderer.dispose();
    },
  };
}
