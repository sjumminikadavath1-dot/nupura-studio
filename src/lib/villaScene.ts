import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { createArchTextures } from './archTextures';
import {
  createInstancedTrees,
  createPhysicalSky,
  createRealisticWaterMaterial,
  createReflectiveWaterMesh,
  createWindGrass,
  detectDeviceQuality,
} from './villaEnvironment';
import { createVillaDetails } from './villaDetails';
import { createVillaScenery } from './villaScenery';

export type LightingMood = 'film' | 'morning' | 'golden' | 'blue';

interface MoodPreset {
  skyTop: number;
  skyHorizon: number;
  sunElevation: number;
  sunAzimuth: number;
  turbidity: number;
  rayleigh: number;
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
    skyTop: 0x3b6fa0,
    skyHorizon: 0xbed2e3,
    sunElevation: 22,
    sunAzimuth: 145,
    turbidity: 2.1,
    rayleigh: 2.2,
    fogColor: 0x9fb8cc,
    fogDensity: 0.0032,
    sunColor: 0xfff3de,
    sunIntensity: 2.45,
    sunPos: [26, 26, 20],
    hemiSky: 0xd0e4f5,
    hemiGround: 0x454336,
    hemiIntensity: 0.95,
    interiorGlow: 1.35,
    poolTint: 0x1b7a8e,
    exposure: 0.92,
    starOpacity: 0,
  },
  golden: {
    skyTop: 0x2b3a5c,
    skyHorizon: 0xd98c4e,
    sunElevation: 7.5,
    sunAzimuth: -115,
    turbidity: 6.2,
    rayleigh: 2.8,
    fogColor: 0x7d5740,
    fogDensity: 0.0055,
    sunColor: 0xffb366,
    sunIntensity: 2.6,
    sunPos: [-28, 12, 14],
    hemiSky: 0xcca180,
    hemiGround: 0x2d2219,
    hemiIntensity: 0.78,
    interiorGlow: 2.35,
    poolTint: 0x174d5c,
    exposure: 1.0,
    starOpacity: 0.15,
  },
  blue: {
    skyTop: 0x091121,
    skyHorizon: 0x1e2f4b,
    sunElevation: -3.5,
    sunAzimuth: -155,
    turbidity: 2.2,
    rayleigh: 0.65,
    fogColor: 0x0f1622,
    fogDensity: 0.007,
    sunColor: 0x8ea9d2,
    sunIntensity: 0.65,
    sunPos: [-12, 20, -18],
    hemiSky: 0x2f4364,
    hemiGround: 0x161310,
    hemiIntensity: 0.52,
    interiorGlow: 3.3,
    poolTint: 0x0d2d3d,
    exposure: 1.12,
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

  const quality = detectDeviceQuality();
  let isDisposed = false;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: quality.tier !== 'low',
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.maxPixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  let pmrem: THREE.PMREMGenerator | null = null;
  let envTex: THREE.Texture | null = null;
  let hdriEnvTex: THREE.Texture | null = null;
  if (quality.enablePmrem) {
    pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;
    // Upgrade to genuine local CC0 HDRI lighting/reflections once loaded
    new RGBELoader().load(
      './env/sunset_1k.hdr',
      (hdr) => {
        if (isDisposed || !pmrem) {
          hdr.dispose();
          return;
        }
        hdriEnvTex = pmrem.fromEquirectangular(hdr).texture;
        scene.environment = hdriEnvTex;
        hdr.dispose();
      },
      undefined,
      () => {
        // Fallback stays on RoomEnvironment seamlessly
      },
    );
  }
  const fog = new THREE.FogExp2(0x9fb8cc, 0.0032);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.12, 420);

  // Physical atmospheric Sky + evening stars
  const physicalSky = createPhysicalSky(scene);

  const starPositions: number[] = [];
  for (let i = 0; i < quality.starCount; i++) {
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
  sun.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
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
    bumpMap: tex.teakBump,
    bumpScale: 0.025,
    roughnessMap: tex.teakBump,
    roughness: 0.68,
    metalness: 0.04,
  });
  const lateriteMat = new THREE.MeshStandardMaterial({
    map: tex.lateriteMap,
    bumpMap: tex.lateriteBump,
    bumpScale: 0.09,
    roughness: 0.96,
    metalness: 0.02,
  });
  const kotaMat = new THREE.MeshStandardMaterial({
    map: tex.kotaMap,
    bumpMap: tex.kotaBump,
    bumpScale: 0.022,
    roughness: 0.64,
    metalness: 0.06,
  });
  const plasterMat = new THREE.MeshStandardMaterial({
    map: tex.plasterMap,
    roughness: 0.94,
    metalness: 0.0,
  });
  const juteMat = new THREE.MeshStandardMaterial({
    map: tex.juteMap,
    bumpMap: tex.juteMap,
    bumpScale: 0.03,
    roughness: 0.96,
  });
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: 0x181716,
    roughnessMap: tex.brushedMetalMap,
    bumpMap: tex.brushedMetalMap,
    bumpScale: 0.008,
    roughness: 0.42,
    metalness: 0.78,
    anisotropy: 0.55,
  });
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xc5a066,
    roughnessMap: tex.brushedMetalMap,
    bumpMap: tex.brushedMetalMap,
    bumpScale: 0.006,
    roughness: 0.28,
    metalness: 0.9,
    anisotropy: 0.68,
  });
  const linenMat = new THREE.MeshStandardMaterial({
    map: tex.linenMap,
    bumpMap: tex.linenBump,
    bumpScale: 0.015,
    color: 0xe6decb,
    roughness: 0.94,
  });
  const oliveFabricMat = new THREE.MeshStandardMaterial({
    map: tex.linenMap,
    bumpMap: tex.linenBump,
    bumpScale: 0.015,
    color: 0x4b523b,
    roughness: 0.92,
  });
  const travertineMat = new THREE.MeshStandardMaterial({
    map: tex.travertineMap,
    color: 0xd6cbb8,
    roughness: 0.68,
  });
  const lawnMat = new THREE.MeshStandardMaterial({
    map: tex.lawnMap,
    bumpMap: tex.lawnBump,
    bumpScale: 0.035,
    roughness: 0.96,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.asphaltMap,
    roughness: 0.85,
    metalness: 0.05,
  });
  const poolTileMat = new THREE.MeshStandardMaterial({
    map: tex.poolTileMap,
    emissiveMap: tex.causticMap,
    emissive: new THREE.Color(0x55d8eb),
    emissiveIntensity: 0.72,
    roughness: 0.34,
    metalness: 0.06,
  });
  const waterSystem = createRealisticWaterMaterial(
    scene,
    quality.enableWaterShader,
    tex.waterBump,
  );
  const poolMat = waterSystem.material;
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4e2e6,
    transparent: true,
    opacity: 0.24,
    ior: 1.52,
    thickness: 0.04,
    roughness: 0.04,
    metalness: 0.1,
    clearcoat: 1.0,
    reflectivity: 0.94,
    envMapIntensity: 1.55,
    side: THREE.DoubleSide,
  });
  const railGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd5e3e8,
    transparent: true,
    opacity: 0.26,
    ior: 1.52,
    thickness: 0.03,
    roughness: 0.04,
    clearcoat: 1.0,
    reflectivity: 0.94,
    envMapIntensity: 1.5,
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

  // ── 1. SITE, LAWN (WITH TRUE POOL CUTOUTS!), STONE PLINTH & FRONT POOL ──
  // Build the lawn from non-overlapping slabs so both pools are REAL recessed holes — ZERO buried grass!
  const addLawnSlab = (w: number, d: number, x: number, z: number) =>
    addBox(w, 0.4, d, lawnMat, x, -0.25, z, false, true);
  // Lawn slabs with true pool cutouts (solid sides, open shoreline ONLY on the rear/north lake side z < -21!)
  addLawnSlab(140, 15.9, 0, -13.05);
  // West of frontPool & house (x: -70 .. -4.2, z: -5.1 .. 70)
  addLawnSlab(65.8, 75.1, -37.1, 32.45);
  // South of frontPool (x: -4.2 .. 70, z: 8.7 .. 70)
  addLawnSlab(74.2, 61.3, 32.9, 39.35);
  // Between frontPool & lapPool/north (x: -4.2 .. 14.0, z: -5.1 .. 4.7)
  addLawnSlab(18.2, 9.8, 4.9, -0.2);
  // Strip between frontPool east edge and lapPool west edge (x: 10.6 .. 14.0, z: 4.7 .. 8.7)
  addLawnSlab(3.4, 4.0, 12.3, 6.7);
  // East of lapPool (x: 17.2 .. 70, z: -5.1 .. 8.7)
  addLawnSlab(52.8, 13.8, 43.6, 1.8);
  // Ground floor Kota stone plinth (stopped cleanly at z = 4.55 BEFORE frontPool coping at 4.72!)
  addBox(23.5, 0.25, 15.3, kotaMat, 2.0, 0.125, -3.1, false, true);
  // Outdoor slate stepping pavers leading from lawn to open entrance portal
  for (let i = 0; i < 6; i++) {
    addBox(2.6, 0.07, 1.0, kotaMat, -6.5 + i * 0.2, 0.035, 9.6 - i * 1.15, false, true);
  }
  addBox(3.4, 0.07, 1.8, kotaMat, -2.5, 0.04, 4.1, false, true);

  // Front reflecting pool — TRUE 0.85m deep open basin with tiled walls, floor, steps & underwater LEDs
  addBox(15.2, 0.9, 0.35, slabEdgeMat, 3.2, -0.25, 4.72, false, true);
  addBox(15.2, 0.9, 0.35, slabEdgeMat, 3.2, -0.25, 8.68, false, true);
  addBox(0.35, 0.9, 4.1, slabEdgeMat, -4.22, -0.25, 6.7, false, true);
  addBox(0.35, 0.9, 4.1, slabEdgeMat, 10.62, -0.25, 6.7, false, true);
  addBox(14.6, 0.08, 3.65, poolTileMat, 3.2, -0.66, 6.7, false, true);
  // Inner tiled pool walls
  addBox(14.6, 0.78, 0.06, poolTileMat, 3.2, -0.25, 4.91, false, true);
  addBox(14.6, 0.78, 0.06, poolTileMat, 3.2, -0.25, 8.49, false, true);
  // Submerged mosaic steps
  addBox(1.2, 0.22, 3.58, poolTileMat, -3.45, -0.51, 6.7, false, true);
  addBox(0.65, 0.42, 3.58, poolTileMat, -3.72, -0.41, 6.7, false, true);
  const frontPoolGeo = new THREE.PlaneGeometry(14.6, 3.6);
  const frontWater =
    quality.tier !== 'low'
      ? createReflectiveWaterMesh(frontPoolGeo, tex.waterNormalMap, quality.tier === 'high' ? 512 : 256)
      : (() => {
          const m = new THREE.Mesh(frontPoolGeo, poolMat);
          m.rotation.x = -Math.PI / 2;
          return m;
        })();
  frontWater.position.set(3.2, 0.14, 6.7);
  scene.add(frontWater);
  for (let x = -2.5; x <= 8.5; x += 3.6) {
    addBox(0.55, 0.06, 0.07, warmLedMat, x, -0.22, 4.96, false, false);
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
  // Low modular rounded linen L-sectional sofa (no sharp Minecraft blocks!)
  const addRoundedBox = (
    w: number,
    h: number,
    d: number,
    radius: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  addRoundedBox(3.9, 0.42, 1.15, 0.07, linenMat, -2.1, 0.5, -1.75);
  addRoundedBox(3.9, 0.44, 0.28, 0.08, linenMat, -2.1, 0.85, -2.2);
  addRoundedBox(1.15, 0.42, 2.0, 0.07, linenMat, -3.55, 0.5, -0.65);
  // Plump angled throw pillows
  addRoundedBox(0.46, 0.36, 0.14, 0.05, oliveFabricMat, -3.25, 0.84, -1.92, -0.22, 0.18, 0.06);
  addRoundedBox(0.46, 0.36, 0.14, 0.05, oliveFabricMat, -1.0, 0.84, -1.92, -0.2, -0.15, -0.04);
  // Monolithic travertine coffee table
  addBox(1.9, 0.34, 1.15, travertineMat, -1.75, 0.44, -0.25, true, true);
  // Sculptural ceramic vessel on coffee table
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.28, 14), lateriteMat);
  vase.position.set(-1.5, 0.75, -0.25);
  scene.add(vase);
  // Pair of sculpted teak & linen lounge chairs (rounded cushions + arms + legs)
  for (const [chx, chz, ry] of [
    [0.25, -0.95, -0.65],
    [-0.25, 0.95, -2.35],
  ] as Array<[number, number, number]>) {
    const chairGrp = new THREE.Group();
    chairGrp.position.set(chx, 0.25, chz);
    chairGrp.rotation.y = ry;
    for (const [lx, lz] of [
      [-0.28, -0.28],
      [0.28, -0.28],
      [-0.28, 0.28],
      [0.28, 0.28],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.28, 8), teakMat);
      leg.position.set(lx, 0.14, lz);
      leg.castShadow = true;
      chairGrp.add(leg);
    }
    const base = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.08, 0.72, 2, 0.02), teakMat);
    base.position.set(0, 0.28, 0);
    base.castShadow = true;
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.14, 0.64, 3, 0.045), linenMat);
    seat.position.set(0, 0.39, 0.02);
    seat.castShadow = true;
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.42, 0.14, 3, 0.045), linenMat);
    back.position.set(0, 0.62, -0.24);
    back.rotation.x = -0.18;
    back.castShadow = true;
    for (const ax of [-0.33, 0.33]) {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.05, 0.62, 2, 0.015), teakMat);
      arm.position.set(ax, 0.56, 0);
      chairGrp.add(arm);
    }
    chairGrp.add(base, seat, back);
    scene.add(chairGrp);
  }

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

  // Large framed artwork on board-formed concrete back wall (centered above sofa, clear of kitchen!)
  addBox(2.3, 2.75, 0.06, brassMat, -2.55, 2.9, -5.32, false, false);
  addBox(2.16, 2.61, 0.04, oliveFabricMat, -2.55, 2.9, -5.29, false, false);

  // Solid oiled teak Dining Area (x = -6.2, z = -2.2)
  addBox(2.8, 0.08, 1.15, teakMat, -6.2, 0.98, -2.2, true, true);
  addBox(0.1, 0.74, 0.9, steelMat, -7.2, 0.61, -2.2, true, true);
  addBox(0.1, 0.74, 0.9, steelMat, -5.2, 0.61, -2.2, true, true);
  for (const cx of [-7.1, -6.2, -5.3]) {
    for (const [cz, faceDir] of [
      [-1.35, -1],
      [-3.05, 1],
    ] as Array<[number, number]>) {
      // Real architectural dining chair: 4 slender steel legs + rounded teak seat + angled backrest
      for (const [lx, lz] of [
        [-0.17, -0.17],
        [0.17, -0.17],
        [-0.17, 0.17],
        [0.17, 0.17],
      ]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.46, 8), steelMat);
        leg.position.set(cx + lx, 0.48, cz + lz);
        leg.castShadow = true;
        scene.add(leg);
      }
      addRoundedBox(0.44, 0.055, 0.44, 0.02, teakMat, cx, 0.72, cz);
      addRoundedBox(0.42, 0.28, 0.045, 0.015, teakMat, cx, 0.9, cz - faceDir * 0.2, faceDir * 0.08);
    }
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
  // Low teak platform bed + soft rounded ivory linen mattress, folded olive blanket & plump pillows
  addRoundedBox(2.22, 0.28, 2.38, 0.03, teakMat, 8.6, 4.06, -2.0);
  addRoundedBox(2.06, 0.25, 2.16, 0.06, linenMat, 8.6, 4.32, -2.0);
  addRoundedBox(2.1, 0.11, 0.88, 0.045, oliveFabricMat, 8.6, 4.46, -1.25);
  // Folded cream duvet cuff
  addRoundedBox(2.08, 0.05, 0.24, 0.02, linenMat, 8.6, 4.48, -1.78);
  // Teak headboard + plump angled pillows
  addRoundedBox(2.42, 0.96, 0.14, 0.025, teakMat, 8.6, 4.55, -3.12);
  addRoundedBox(0.68, 0.18, 0.44, 0.06, linenMat, 8.15, 4.52, -2.72, 0.14, 0.06);
  addRoundedBox(0.68, 0.18, 0.44, 0.06, linenMat, 9.05, 4.52, -2.72, 0.14, -0.06);
  addRoundedBox(0.42, 0.16, 0.32, 0.05, oliveFabricMat, 8.6, 4.54, -2.42, 0.2);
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
  // Long narrow dark lap pool — TRUE 1.0m deep recessed open basin with tiled walls, floor & steps
  addBox(3.5, 1.05, 0.35, slabEdgeMat, 15.6, -0.32, -5.12, false, true);
  addBox(3.5, 1.05, 0.35, slabEdgeMat, 15.6, -0.32, 8.32, false, true);
  addBox(0.35, 1.05, 13.8, slabEdgeMat, 14.02, -0.32, 1.6, false, true);
  addBox(0.35, 1.05, 13.8, slabEdgeMat, 17.18, -0.32, 1.6, false, true);
  addBox(3.0, 0.08, 13.2, poolTileMat, 15.6, -0.82, 1.6, false, true);
  addBox(0.06, 0.92, 13.2, poolTileMat, 14.21, -0.32, 1.6, false, true);
  addBox(0.06, 0.92, 13.2, poolTileMat, 16.99, -0.32, 1.6, false, true);
  addBox(2.9, 0.24, 1.15, poolTileMat, 15.6, -0.66, -4.4, false, true);
  addBox(2.9, 0.44, 0.65, poolTileMat, 15.6, -0.56, -4.65, false, true);
  const lapPoolGeo = new THREE.PlaneGeometry(2.95, 13.2);
  const lapWater =
    quality.tier !== 'low'
      ? createReflectiveWaterMesh(lapPoolGeo, tex.waterNormalMap, quality.tier === 'high' ? 512 : 256)
      : (() => {
          const m = new THREE.Mesh(lapPoolGeo, poolMat);
          m.rotation.x = -Math.PI / 2;
          return m;
        })();
  lapWater.position.set(15.6, 0.14, 1.6);
  scene.add(lapWater);
  // Towering exposed porous Kerala laterite boundary wall
  addBox(0.55, 3.4, 18.0, lateriteMat, 17.85, 1.7, -0.2, true, true);
  addBox(0.08, 0.06, 12.8, warmLedMat, 16.92, -0.25, 1.6, false, false);

  // Minimal slatted oiled teak garden pavilion at north head of lap pool
  addBox(3.8, 0.18, 3.4, kotaMat, 15.4, 0.22, -6.2, false, true);
  addBox(4.2, 0.22, 3.8, slabEdgeMat, 15.4, 3.25, -6.2, true, true);
  addBox(3.8, 0.08, 3.4, teakMat, 15.4, 3.12, -6.2, false, true);
  for (let i = 0; i < 12; i++) {
    addBox(0.08, 2.85, 0.14, teakMat, 13.7 + i * 0.31, 1.68, -7.75, true, true);
  }
  addBox(2.4, 0.38, 1.1, linenMat, 15.4, 0.5, -6.5, true, true);

  // Tropical coconut palms framing villa & courtyard (bark + alpha-cutout pinnate fronds)
  const palmGroup = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: tex.barkMap,
    bumpMap: tex.barkBump,
    bumpScale: 0.06,
    roughness: 0.94,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    map: tex.palmFrondMap,
    alphaTest: 0.35,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const courtyardLeafMat = new THREE.MeshStandardMaterial({
    map: tex.leafClusterMap,
    alphaTest: 0.42,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  const makePalm = (x: number, z: number, height: number, lean: number) => {
    const p = new THREE.Group();
    p.position.set(x, 0, z);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(lean * 0.25, height * 0.36, lean * 0.1),
      new THREE.Vector3(lean * 0.72, height * 0.72, lean * 0.2),
      new THREE.Vector3(lean, height, lean * 0.28),
    ]);
    // Tapered organic coconut trunk (flared root base -> slender crown)
    const trunkSegs = 20;
    const radSegs = 10;
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, trunkSegs, 0.22, radSegs, false);
    const tPos = trunkGeo.attributes.position;
    const centerPt = new THREE.Vector3();
    for (let s = 0; s <= trunkSegs; s++) {
      const t = s / trunkSegs;
      trunkCurve.getPointAt(t, centerPt);
      // Flare base wider (1.35x) and taper crown slender (0.62x) with subtle growth-ring ridges
      const ring = 1.0 + Math.sin(t * 58.0) * 0.04;
      const taper = (1.35 - t * 0.73) * ring;
      for (let r = 0; r <= radSegs; r++) {
        const idx = s * (radSegs + 1) + r;
        const dx = tPos.getX(idx) - centerPt.x;
        const dy = tPos.getY(idx) - centerPt.y;
        const dz = tPos.getZ(idx) - centerPt.z;
        tPos.setXYZ(idx, centerPt.x + dx * taper, centerPt.y + dy * taper, centerPt.z + dz * taper);
      }
    }
    trunkGeo.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    p.add(trunk);

    const crown = new THREE.Group();
    crown.position.copy(trunkCurve.getPointAt(1));
    // Dense glossy cluster of 7 coconuts hanging snugly beneath the fronds
    const coconutMat = new THREE.MeshStandardMaterial({ color: 0x4b3519, roughness: 0.68 });
    const coconutGeo = new THREE.SphereGeometry(0.16, 10, 8);
    for (let c = 0; c < 7; c++) {
      const ca = (c / 7) * Math.PI * 2 + 0.2;
      const nut = new THREE.Mesh(coconutGeo, coconutMat);
      nut.scale.set(0.92, 1.2, 0.92);
      nut.position.set(Math.cos(ca) * 0.22, -0.32 - (c % 2) * 0.09, Math.sin(ca) * 0.22);
      nut.castShadow = true;
      crown.add(nut);
    }

    // 15 lush downward-facing arched pinnate fronds anchored directly at the crown hub (0,0,0)
    const frondMeshes: Array<{ pivot: THREE.Group; basePitch: number; phase: number }> = [];
    const tiers = [
      { count: 6, len: 4.9, width: 1.28, basePitch: 0.52, lift: 0.35, droop: 3.35 }, // lower heavy drooping
      { count: 5, len: 4.6, width: 1.2, basePitch: 0.28, lift: 0.58, droop: 2.55 }, // mid gracefully arched
      { count: 4, len: 3.8, width: 1.02, basePitch: -0.05, lift: 0.72, droop: 1.65 }, // upper crown tips curling down
    ];
    tiers.forEach((tier, ti) => {
      for (let i = 0; i < tier.count; i++) {
        const ang = (i / tier.count) * Math.PI * 2 + ti * 0.48;
        const pivot = new THREE.Group();
        pivot.rotation.order = 'YXZ';
        pivot.rotation.y = ang;
        pivot.rotation.x = tier.basePitch;

        // Anchor base edge right at z = 0 so fronds emerge seamlessly from the crown hub!
        const frondGeo = new THREE.PlaneGeometry(tier.width, tier.len, 2, 10);
        frondGeo.translate(0, tier.len / 2, 0);
        const fPos = frondGeo.attributes.position;
        for (let v = 0; v < fPos.count; v++) {
          const u = fPos.getY(v) / tier.len; // 0 at trunk hub .. 1 at drooping tip
          const xOff = fPos.getX(v);
          // Slight V-fold along center rachis + strong natural downward parabolic droop
          const archY = Math.sin(u * Math.PI * 0.65) * tier.lift - u * u * tier.droop;
          const vFold = Math.abs(xOff) * 0.16;
          fPos.setXYZ(v, xOff, archY - vFold, u * tier.len * 0.94);
        }
        frondGeo.computeVertexNormals();
        const frond = new THREE.Mesh(frondGeo, frondMat);
        frond.castShadow = true;
        pivot.add(frond);
        crown.add(pivot);
        frondMeshes.push({ pivot, basePitch: tier.basePitch, phase: x * 0.37 + ang + ti });
      }
    });

    p.add(crown);
    p.userData.crown = crown;
    p.userData.fronds = frondMeshes;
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

  // Multi-stemmed organic frangipani courtyard accent tree near front deck
  const frang = new THREE.Group();
  frang.position.set(11.6, 0.25, 5.2);
  const branchAngles = [0.25, 2.1, 4.15];
  branchAngles.forEach((bAng, bi) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(bAng) * 0.25, 1.35, Math.sin(bAng) * 0.25),
      new THREE.Vector3(Math.cos(bAng) * 0.65, 2.45 + bi * 0.18, Math.sin(bAng) * 0.65),
    ]);
    const limb = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.075 - bi * 0.008, 7, false), trunkMat);
    limb.castShadow = true;
    frang.add(limb);
    const tip = curve.getPoint(1);
    for (let k = 0; k < 2; k++) {
      const card = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.85), courtyardLeafMat);
      card.position.copy(tip);
      card.rotation.set(k === 0 ? 0.2 : -0.18, bAng + (k * Math.PI) / 2, 0);
      card.castShadow = true;
      frang.add(card);
    }
  });
  scene.add(frang);

  // Wind-swaying instanced grass, DRACO/GLTF tree scatter, working TV, car & extra interior details
  const windGrass = createWindGrass(scene, quality.grassCount);
  createInstancedTrees(scene, quality.treeCount, {
    barkMap: tex.barkMap,
    barkBump: tex.barkBump,
    leafClusterMap: tex.leafClusterMap,
  });
  const villaDetails = createVillaDetails(
    scene,
    {
      teakMat,
      steelMat,
      brassMat,
      kotaMat,
      linenMat,
      oliveFabricMat,
      glassMat,
      warmLedMat,
      asphaltMat,
      lateriteMat,
    },
    quality.tier === 'high',
  );
  const villaScenery = createVillaScenery(
    scene,
    {
      teakMat,
      steelMat,
      warmLedMat,
      barkMap: tex.barkMap,
      leafClusterMap: tex.leafClusterMap,
    },
    quality.tier === 'high',
  );

  // ── 6. FULL TWO-STOREY CINEMATIC WALKTHROUGH SPLINE ────────────────────
  // 17 evenly paced points so Chapter buttons 01..08 match their exact spaces:
  // 01 Exterior (p=0.00) · 02 Pool approach (p=0.14) · 03 Portal entry (p=0.29) · 04 Living hall (p=0.43)
  // 05 Dining & plinth (p=0.57) · 06 Climbing 17 lit treads (p=0.71) · 07 Top floor suite & balcony (p=0.86) · 08 Outdoor pool & dusk (p=1.00)
  const camCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-15.5, 3.35, 19.6), // 0 (01) Exterior reveal (frames villa + Ferrari + pool!)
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

  const tmpSky = new THREE.Color();
  const tmpFog = new THREE.Color();
  const tmpSun = new THREE.Color();
  const tmpHemiS = new THREE.Color();
  const tmpHemiG = new THREE.Color();
  const tmpSunDir = new THREE.Vector3();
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

    const skyDir = physicalSky.updateSky(
      lerpNumber(a.sunElevation, b.sunElevation, t),
      lerpNumber(a.sunAzimuth, b.sunAzimuth, t),
      lerpNumber(a.turbidity, b.turbidity, t),
      lerpNumber(a.rayleigh, b.rayleigh, t),
      lerpColor(a.skyTop, b.skyTop, t, tmpHemiS).getHex(),
      lerpColor(a.skyHorizon, b.skyHorizon, t, tmpSky).getHex(),
      lerpColor(a.sunColor, b.sunColor, t, tmpSun).getHex(),
      elapsed,
    );
    tmpSunDir.copy(skyDir).normalize();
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
    const poolTintHex = Math.round(lerpNumber(a.poolTint, b.poolTint, t));
    waterSystem.update(elapsed, poolTintHex, tmpSunDir, sun.color, tmpSky);
    [frontWater, lapWater].forEach((w) => {
      if ('material' in w && w.material instanceof THREE.ShaderMaterial && w.material.uniforms['time']) {
        w.material.uniforms['time'].value = elapsed * 0.95;
        w.material.uniforms['sunDirection']?.value.copy(tmpSunDir);
        w.material.uniforms['sunColor']?.value.copy(sun.color);
        w.material.uniforms['waterColor']?.value.setHex(poolTintHex);
      }
    });
    windGrass.update(elapsed, tmpSunDir, hemi.intensity);
    villaDetails.update(elapsed, glow);
    const nightFactor =
      mood === 'blue' ? 1 : mood === 'golden' ? 0.45 : mood === 'morning' ? 0 : Math.max(0, (p - 0.5) / 0.5);
    villaScenery.update(elapsed, tmpSunDir, sun.color, tmpSky, fog.color, fog.density, nightFactor);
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

  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let filmGradePass: ShaderPass | null = null;
  if (quality.tier !== 'low') {
    const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
      samples: quality.tier === 'high' ? 4 : 2,
      type: THREE.HalfFloatType,
    });
    composer = new EffectComposer(renderer, rt);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.12, // subtle halation ONLY on LEDs/highlights — never washes out sky!
      0.38,
      1.05,
    );
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());

    if (quality.tier === 'high') {
      filmGradePass = new ShaderPass({
        uniforms: {
          tDiffuse: { value: null },
          uTime: { value: 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            vec4 c = texture2D(tDiffuse, vUv);
            // Subtle architectural contrast & warm-highlight/cool-shadow grading
            c.rgb = pow(max(c.rgb, vec3(0.0)), vec3(0.98));
            float dist = distance(vUv, vec2(0.5));
            c.rgb *= smoothstep(0.92, 0.35, dist * 0.65);
            // Ultra-fine 1.4% film grain
            float grain = fract(sin(dot(vUv * 1000.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
            c.rgb += grain * 0.014;
            gl_FragColor = c;
          }
        `,
      });
      composer.addPass(filmGradePass);
    }
  }

  const resize = () => {
    const parent = canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    camera.aspect = Math.max(0.5, w / Math.max(1, h));
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    bloomPass?.setSize(w, h);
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
  let isHidden = document.visibilityState === 'hidden';
  let lastFrameTs = performance.now();

  const tick = (now = performance.now()) => {
    if (isDisposed || isHidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
    lastFrameTs = now;
    elapsed += dt;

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
        const phase = p.userData.phase as number;
        // Directional coastal wind gust sweeping across the crowns (+X/+Z)
        const gust = Math.sin(elapsed * 0.72 + phase) * 0.5 + Math.sin(elapsed * 1.85 + phase * 1.7) * 0.5;
        if (crown) {
          crown.rotation.z = -(0.045 + gust * 0.038);
          crown.rotation.x = Math.sin(elapsed * 0.55 + phase) * 0.02;
        }
        const fronds = p.userData.fronds as
          | Array<{ pivot: THREE.Group; basePitch: number; phase: number }>
          | undefined;
        fronds?.forEach((f) => {
          const flutter =
            Math.sin(elapsed * 1.9 + f.phase) * 0.045 +
            Math.sin(elapsed * 3.6 + f.phase * 2.1) * 0.02;
          f.pivot.rotation.x = f.basePitch + flutter + gust * 0.035;
          f.pivot.rotation.z = Math.sin(elapsed * 1.45 + f.phase) * 0.035;
        });
      });
      tex.waterBump.offset.x = (elapsed * 0.025) % 1;
      tex.waterBump.offset.y = (elapsed * 0.015) % 1;
      tex.waterNormalMap.offset.x = (elapsed * 0.032) % 1;
      tex.waterNormalMap.offset.y = (elapsed * 0.021) % 1;
      tex.causticMap.offset.x = (elapsed * 0.045) % 1;
      tex.causticMap.offset.y = (elapsed * -0.03) % 1;
    }
    if (filmGradePass?.uniforms['uTime']) {
      filmGradePass.uniforms['uTime'].value = elapsed;
    }

    if (composer) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  };

  const onVisibilityChange = () => {
    isHidden = document.visibilityState === 'hidden';
    if (isHidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!isHidden && !isDisposed && !rafId) {
      lastFrameTs = performance.now();
      tick(lastFrameTs);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  onProgress(100);
  onReady();
  if (!isHidden) tick(lastFrameTs);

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
      isDisposed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      villaDetails.dispose();
      villaScenery.dispose();
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Points ||
          obj instanceof THREE.InstancedMesh
        ) {
          obj.geometry?.dispose();
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach((m) => m?.dispose());
        }
      });
      hdriEnvTex?.dispose();
      envTex?.dispose();
      pmrem?.dispose();
      bloomPass?.dispose();
      composer?.dispose();
      tex.dispose();
      renderer.dispose();
    },
  };
}
