import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export type DeviceQualityTier = 'low' | 'balanced' | 'high';

export interface QualityConfig {
  tier: DeviceQualityTier;
  maxPixelRatio: number;
  shadowMapSize: number;
  grassCount: number;
  treeCount: number;
  enableWaterShader: boolean;
  enablePmrem: boolean;
  starCount: number;
}

/**
 * Detects device capability to scale Three.js GPU load per device (mobile vs desktop).
 */
export function detectDeviceQuality(): QualityConfig {
  const isTouchOrNarrow =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768);
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const mem =
    typeof navigator !== 'undefined'
      ? ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4)
      : 4;
  const saveData =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

  if (saveData || (isTouchOrNarrow && (cores <= 4 || mem <= 3))) {
    return {
      tier: 'low',
      maxPixelRatio: 1.15,
      shadowMapSize: 1024,
      grassCount: 10000,
      treeCount: 14,
      enableWaterShader: false,
      enablePmrem: false,
      starCount: 180,
    };
  }

  if (isTouchOrNarrow || cores <= 4) {
    return {
      tier: 'balanced',
      maxPixelRatio: 1.5,
      shadowMapSize: 1024,
      grassCount: 22000,
      treeCount: 20,
      enableWaterShader: true,
      enablePmrem: true,
      starCount: 280,
    };
  }

  return {
    tier: 'high',
    maxPixelRatio: 2,
    shadowMapSize: 2048,
    grassCount: 50000,
    treeCount: 28,
    enableWaterShader: true,
    enablePmrem: true,
    starCount: 420,
  };
}

/**
 * Creates a calibrated linear-space atmospheric Sky dome with drifting volumetric-style fBM clouds
 * (crisp blue morning, warm amber sunset, deep twilight) without Preetham HDR whiteout clipping.
 */
export function createPhysicalSky(scene: THREE.Scene) {
  const skyGeo = new THREE.SphereGeometry(320, 32, 20);
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x28629e) },
    uHorizonColor: { value: new THREE.Color(0xaecbe0) },
    uSunDir: { value: new THREE.Vector3(0.4, 0.35, 0.6).normalize() },
    uSunColor: { value: new THREE.Color(0xfff0cc) },
    uSunGlow: { value: 0.45 },
    uTime: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uSunGlow;
      uniform float uTime;
      varying vec3 vDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.03;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.56));
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunAmt, 14.0) * (0.28 * uSunGlow);
        col += uSunColor * pow(sunAmt, 240.0) * (0.85 * uSunGlow);

        // Soft drifting cumulus clouds above the horizon
        if (d.y > 0.04) {
          vec2 cloudUv = d.xz / (d.y + 0.16) * 1.45 + vec2(uTime * 0.009, uTime * 0.004);
          float c = fbm(cloudUv);
          float cloudMask = smoothstep(0.49, 0.78, c) * smoothstep(0.04, 0.24, d.y);
          vec3 cloudCol = mix(uHorizonColor * 1.06, vec3(0.96, 0.94, 0.9), 0.55);
          cloudCol += uSunColor * pow(sunAmt, 6.0) * 0.28 * uSunGlow;
          col = mix(col, cloudCol, cloudMask * 0.55);
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  const sunVec = new THREE.Vector3();
  const updateSky = (
    elevationDeg: number,
    azimuthDeg: number,
    _turbidity: number,
    _rayleigh: number,
    topHex?: number,
    horizonHex?: number,
    sunHex?: number,
    time = 0,
  ) => {
    const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    sunVec.setFromSphericalCoords(1, phi, theta);
    uniforms.uSunDir.value.copy(sunVec);
    uniforms.uTime.value = time;
    if (topHex !== undefined) uniforms.uTopColor.value.setHex(topHex);
    if (horizonHex !== undefined) uniforms.uHorizonColor.value.setHex(horizonHex);
    if (sunHex !== undefined) uniforms.uSunColor.value.setHex(sunHex);
    uniforms.uSunGlow.value = elevationDeg < 0 ? 0.08 : elevationDeg < 12 ? 0.9 : 0.45;
    return sunVec;
  };

  return { sky, updateSky };
}

/**
 * Checks whether a world (x, z) coordinate lies inside the villa, pools, pavers, or driveway.
 */
function isInsideExcludedZone(x: number, z: number): boolean {
  // Villa plinth & walls + east lap pool & pavilion
  if (x >= -10.8 && x <= 18.8 && z >= -8.8 && z <= 4.6) return true;
  // Front reflecting pool & coping
  if (x >= -4.8 && x <= 11.2 && z >= 4.4 && z <= 9.4) return true;
  // East lap pool & coping
  if (x >= 13.6 && x <= 17.8 && z >= -5.6 && z <= 8.8) return true;
  // Stepping pavers & entry path
  if (x >= -8.2 && x <= -1.2 && z >= 3.5 && z <= 11.0) return true;
  // Driveway & parked car apron
  if (x >= -18.5 && x <= -8.5 && z >= 4.4 && z <= 17.5) return true;
  // Firepit circular terrace (west)
  if ((x + 13.2) * (x + 13.2) + (z + 1.6) * (z + 1.6) < 11.0) return true;
  // Front-east outdoor dining terrace
  if (x >= 11.2 && x <= 15.8 && z >= 9.0 && z <= 13.5) return true;
  return false;
}

/**
 * Scatters up to 50,000 soft, lush cut-lawn grass tufts (not a flat football field, not spiky weeds).
 */
export function createWindGrass(
  scene: THREE.Scene,
  count: number,
): { update: (time: number, sunDir: THREE.Vector3, ambientBoost: number) => void } {
  // Subtle natural low cut-turf tuft (0.06m tall, blends seamlessly with lawnMap — NO bright spikes!)
  const bladeGeo = new THREE.PlaneGeometry(0.08, 0.06, 1, 2);
  bladeGeo.translate(0, 0.03, 0);
  const pos = bladeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / 0.06));
    pos.setX(i, pos.getX(i) * (1 - t * 0.72));
  }
  bladeGeo.computeVertexNormals();

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() },
    uAmbient: { value: 0.7 },
    uFogColor: { value: new THREE.Color(0x111722) },
    uFogDensity: { value: 0.014 },
  };

  const grassMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying float vHeight;
      varying float vShade;
      varying float vFogDepth;

      void main() {
        vHeight = clamp(position.y / 0.06, 0.0, 1.0);
        vec4 worldPos = instanceMatrix * vec4(position, 1.0);

        float wave1 = sin(uTime * 1.4 + worldPos.x * 0.5 + worldPos.z * 0.4);
        float sway = wave1 * (vHeight * vHeight) * 0.015;
        worldPos.x += sway;
        worldPos.z += sway * 0.5;

        vShade = 0.85 + 0.18 * fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 43758.5453);

        vec4 mvPos = viewMatrix * worldPos;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uAmbient;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying float vHeight;
      varying float vShade;
      varying float vFogDepth;

      void main() {
        vec3 rootCol = vec3(0.06, 0.11, 0.038) * vShade;
        vec3 tipCol = vec3(0.115, 0.195, 0.065) * vShade;
        vec3 col = mix(rootCol, tipCol, smoothstep(0.0, 1.0, vHeight));

        float sunLight = max(0.26, uSunDir.y * 0.85 + 0.22);
        col = col * (uAmbient * 0.46 + sunLight * 0.52);

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.InstancedMesh(bladeGeo, grassMat, count);
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  let placed = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let attempts = 0;
  while (placed < count && attempts < count * 5) {
    attempts++;
    const x = (rand() - 0.5) * 46;
    const z = (rand() - 0.5) * 36 + 2;
    if (isInsideExcludedZone(x, z)) continue;

    dummy.position.set(x, -0.05, z);
    dummy.rotation.y = rand() * Math.PI * 2;
    const scaleY = 0.75 + rand() * 0.45;
    const scaleX = 0.85 + rand() * 0.4;
    dummy.scale.set(scaleX, scaleY, 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    placed++;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);

  return {
    update: (time: number, sunDir: THREE.Vector3, ambientBoost: number) => {
      uniforms.uTime.value = time;
      uniforms.uSunDir.value.copy(sunDir);
      uniforms.uAmbient.value = ambientBoost;
      if (scene.fog instanceof THREE.FogExp2) {
        uniforms.uFogColor.value.copy(scene.fog.color);
        uniforms.uFogDensity.value = scene.fog.density;
      }
    },
  };
}

/**
 * Creates realistic animated water material (Fresnel sky reflection + dual-wave specular sun glint).
 */
export function createRealisticWaterMaterial(
  scene: THREE.Scene,
  useShader: boolean,
  waterBump: THREE.Texture,
) {
  if (!useShader) {
    const fallbackMat = new THREE.MeshPhysicalMaterial({
      color: 0x13242c,
      bumpMap: waterBump,
      bumpScale: 0.025,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    });
    return {
      material: fallbackMat,
      update: (_time: number, poolTint: number, _sunDir: THREE.Vector3, _sunCol: THREE.Color) => {
        fallbackMat.color.setHex(poolTint);
      },
    };
  }

  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x13242c) },
    uSkyColor: { value: new THREE.Color(0x6788a6) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xfff1d8) },
    uFogColor: { value: new THREE.Color(0x111722) },
    uFogDensity: { value: 0.014 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vFogDepth;
      varying float vWaveH;

      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Real gentle surface ripples in world space
        float w1 = sin(wp.x * 2.1 + uTime * 1.6) * cos(wp.z * 1.9 - uTime * 1.25);
        float w2 = sin(wp.x * 4.7 - uTime * 2.1 + wp.z * 3.8) * 0.45;
        float disp = (w1 + w2) * 0.016;
        wp.y += disp;
        vWaveH = disp;
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying float vFogDepth;
      varying float vWaveH;

      void main() {
        vec2 p = vWorldPos.xz;
        float w1 = sin(p.x * 2.8 + uTime * 1.55) * cos(p.y * 2.4 - uTime * 1.2);
        float w2 = sin(p.x * 6.2 - uTime * 2.2 + p.y * 4.5) * 0.55;
        float w3 = cos(p.x * 11.0 + p.y * 9.5 + uTime * 2.8) * 0.25;
        vec3 n = normalize(vec3((w1 + w2 + w3) * 0.085, 1.0, (w1 - w2 + w3) * 0.085));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.2);
        fresnel = clamp(fresnel * 0.88 + 0.08, 0.0, 0.96);

        // Animated underwater caustics shimmer
        float c1 = sin(p.x * 3.6 + uTime * 1.4 + sin(p.y * 2.7 - uTime));
        float c2 = cos(p.y * 4.1 - uTime * 1.3 + cos(p.x * 3.1 + uTime));
        float caustic = pow(clamp((c1 * c2) * 0.5 + 0.5, 0.0, 1.0), 3.5);
        vec3 waterBody = uDeepColor + vec3(0.08, 0.19, 0.22) * caustic * 0.55;

        vec3 col = mix(waterBody, uSkyColor * 0.78, fresnel);

        // Crisp sun glitter on wave crests
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 190.0);
        col += uSunColor * spec * 1.85;

        // Subtle pool-edge foam/meniscus
        float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        float foam = smoothstep(0.032, 0.0, edgeDist) * (0.35 + 0.25 * sin(p.x * 8.0 + uTime * 2.0));
        col = mix(col, vec3(0.75, 0.82, 0.84), clamp(foam, 0.0, 0.55));

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        // Translucent at steep viewing angles so underwater tiles & steps are visible!
        float alpha = mix(0.62, 0.94, fresnel);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  return {
    material: mat,
    update: (
      time: number,
      poolTint: number,
      sunDir: THREE.Vector3,
      sunCol: THREE.Color,
      skyCol?: THREE.Color,
    ) => {
      uniforms.uTime.value = time;
      uniforms.uDeepColor.value.setHex(poolTint);
      uniforms.uSunDir.value.copy(sunDir);
      uniforms.uSunColor.value.copy(sunCol);
      if (skyCol) uniforms.uSkyColor.value.copy(skyCol);
      if (scene.fog instanceof THREE.FogExp2) {
        uniforms.uFogColor.value.copy(scene.fog.color);
        uniforms.uFogDensity.value = scene.fog.density;
      }
    },
  };
}

/**
 * Creates a physically-based refractive + reflective translucent Water surface (true WebGL transmission + IOR 1.333).
 */
export function createReflectiveWaterMesh(
  geometry: THREE.BufferGeometry,
  waterNormals: THREE.Texture,
  _textureSize: number,
): THREE.Mesh {
  waterNormals.repeat.set(5, 3);
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x8adbe8,
    transmission: 0.94,
    opacity: 1,
    transparent: false,
    ior: 1.333,
    thickness: 0.45,
    attenuationColor: new THREE.Color(0x0c6e85),
    attenuationDistance: 3.6,
    roughness: 0.03,
    metalness: 0.0,
    reflectivity: 0.45,
    clearcoat: 0.35,
    clearcoatRoughness: 0.06,
    normalMap: waterNormals,
    normalScale: new THREE.Vector2(0.22, 0.22),
    envMapIntensity: 0.2,
  });

  const water = new THREE.Mesh(geometry, mat);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  return water;
}

/**
 * Sets up GLTFLoader + DRACOLoader to scatter `.glb` trees via InstancedMesh,
 * falling back to instanced botanical leaf-card trees (with bark textures) when no `.glb` is provided.
 */
export function createInstancedTrees(
  scene: THREE.Scene,
  count: number,
  treeTextures: {
    barkMap: THREE.Texture;
    barkBump: THREE.Texture;
    leafClusterMap: THREE.Texture;
  },
) {
  const dummy = new THREE.Object3D();
  const placements: Array<{ x: number; z: number; scale: number; rot: number }> = [];

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const radius = 21 + rand() * 20;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    // Keep the main camera approach corridor (Chapter 01/02/08) clear
    if (x > -18 && x < -4 && z > 10 && z < 24) continue;
    if (x > 14 && x < 26 && z > 12 && z < 24) continue;
    placements.push({
      x,
      z,
      scale: 0.85 + rand() * 0.65,
      rot: rand() * Math.PI * 2,
    });
  }

  const scatterFallbackTrees = () => {
    // Organic curved bark trunk + angled branches + crossed alpha-cutout botanical leaf cards
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.12, 1.8, 0.05),
      new THREE.Vector3(-0.08, 3.6, -0.04),
      new THREE.Vector3(0.05, 5.1, 0.06),
    ]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 10, 0.24, 8, false);
    const branchGeo = new THREE.CylinderGeometry(0.06, 0.13, 2.5, 7);
    branchGeo.translate(0, 1.25, 0);

    const trunkMat = new THREE.MeshStandardMaterial({
      map: treeTextures.barkMap,
      bumpMap: treeTextures.barkBump,
      bumpScale: 0.06,
      roughness: 0.94,
      metalness: 0.02,
    });

    // 5-plane volumetric botanical foliage card geometry so canopies look lush & full from every angle
    const cardA = new THREE.PlaneGeometry(3.4, 3.4, 1, 1);
    const cardB = new THREE.PlaneGeometry(3.4, 3.4, 1, 1);
    cardB.rotateY(Math.PI / 2);
    const cardC = new THREE.PlaneGeometry(3.2, 3.2, 1, 1);
    cardC.rotateX(Math.PI / 3);
    const cardD = new THREE.PlaneGeometry(3.1, 3.1, 1, 1);
    cardD.rotateY(Math.PI / 4);
    cardD.rotateX(-Math.PI / 5);
    const cardE = new THREE.PlaneGeometry(3.1, 3.1, 1, 1);
    cardE.rotateY(-Math.PI / 4);
    cardE.rotateZ(Math.PI / 5);

    const mergeCards = (geos: THREE.BufferGeometry[]) => {
      const merged = new THREE.BufferGeometry();
      const positions: number[] = [];
      const normals: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      let vOffset = 0;

      geos.forEach((g) => {
        const p = g.attributes.position;
        const n = g.attributes.normal;
        const u = g.attributes.uv;
        const idx = g.index;
        for (let i = 0; i < p.count; i++) {
          positions.push(p.getX(i), p.getY(i), p.getZ(i));
          normals.push(n.getX(i), n.getY(i), n.getZ(i));
          uvs.push(u.getX(i), u.getY(i));
        }
        if (idx) {
          for (let i = 0; i < idx.count; i++) indices.push(idx.getX(i) + vOffset);
        }
        vOffset += p.count;
        g.dispose();
      });

      merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      merged.setIndex(indices);
      return merged;
    };

    const foliageCardGeo = mergeCards([cardA, cardB, cardC, cardD, cardE]);
    const foliageMat = new THREE.MeshStandardMaterial({
      map: treeTextures.leafClusterMap,
      alphaTest: 0.34,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.0,
    });

    const branchOffsets: Array<[number, number, number, number, number]> = [
      [0.05, 3.1, 0.04, 0.55, 0.42],
      [-0.08, 3.45, -0.05, -0.58, -0.35],
      [0.02, 3.85, -0.1, -0.45, 0.52],
    ];
    const clusterOffsets: Array<[number, number, number, number]> = [
      [0, 6.1, 0, 1.18],
      [1.4, 5.05, 0.8, 0.96],
      [-1.35, 4.95, 0.85, 0.92],
      [0.3, 5.15, -1.4, 0.98],
      [-0.95, 5.55, -0.8, 0.9],
      [1.1, 5.7, -0.75, 0.88],
      [-1.05, 5.8, 0.4, 0.86],
      [0.15, 4.75, 1.35, 0.9],
    ];

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, placements.length);
    const branchInst = new THREE.InstancedMesh(
      branchGeo,
      trunkMat,
      placements.length * branchOffsets.length,
    );
    const canopyInst = new THREE.InstancedMesh(
      foliageCardGeo,
      foliageMat,
      placements.length * clusterOffsets.length,
    );
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    branchInst.castShadow = true;
    canopyInst.castShadow = true;
    canopyInst.receiveShadow = true;

    const childDummy = new THREE.Object3D();
    const shadeColor = new THREE.Color();
    let bIdx = 0;
    let cIdx = 0;

    placements.forEach((p, idx) => {
      dummy.position.set(p.x, -0.05, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      branchOffsets.forEach(([bx, by, bz, rx, rz]) => {
        childDummy.position.set(bx, by, bz);
        childDummy.rotation.set(rx, 0, rz);
        childDummy.scale.setScalar(1);
        childDummy.updateMatrix();
        childDummy.matrix.premultiply(dummy.matrix);
        branchInst.setMatrixAt(bIdx++, childDummy.matrix);
      });

      clusterOffsets.forEach(([cx, cy, cz, cs], ci) => {
        childDummy.position.set(cx, cy, cz);
        childDummy.rotation.set((ci % 2) * 0.25, ci * 1.3 + idx * 0.4, 0);
        childDummy.scale.setScalar(cs);
        childDummy.updateMatrix();
        childDummy.matrix.premultiply(dummy.matrix);
        canopyInst.setMatrixAt(cIdx, childDummy.matrix);
        shadeColor.setHSL(0.26 + (ci % 3) * 0.015, 0.24, 0.72 + ((idx + ci) % 4) * 0.07);
        canopyInst.setColorAt(cIdx, shadeColor);
        cIdx++;
      });
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    branchInst.instanceMatrix.needsUpdate = true;
    canopyInst.instanceMatrix.needsUpdate = true;
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    scene.add(trunkInst, branchInst, canopyInst);
  };

  // Attempt DRACO-compressed GLB tree loading if public/models/tree.glb is present
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('./draco/gltf/');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  gltfLoader.load(
    './models/tree.glb',
    (gltf) => {
      let meshFound = false;
      gltf.scene.traverse((child) => {
        if (child instanceof THREE.Mesh && !meshFound) {
          meshFound = true;
          const inst = new THREE.InstancedMesh(
            child.geometry,
            child.material,
            placements.length,
          );
          inst.castShadow = true;
          inst.receiveShadow = true;
          placements.forEach((p, idx) => {
            dummy.position.set(p.x, -0.05, p.z);
            dummy.rotation.set(0, p.rot, 0);
            dummy.scale.setScalar(p.scale);
            dummy.updateMatrix();
            inst.setMatrixAt(idx, dummy.matrix);
          });
          inst.instanceMatrix.needsUpdate = true;
          scene.add(inst);
        }
      });
      if (!meshFound) scatterFallbackTrees();
      dracoLoader.dispose();
    },
    undefined,
    () => {
      // No custom .glb present yet — render instanced procedural tropical trees cleanly
      scatterFallbackTrees();
      dracoLoader.dispose();
    },
  );
}
