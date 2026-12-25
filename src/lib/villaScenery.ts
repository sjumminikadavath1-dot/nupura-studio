import * as THREE from 'three';

export interface SceneryController {
  update: (
    time: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color,
    horizonColor: THREE.Color,
    fogColor: THREE.Color,
    fogDensity: number,
    nightFactor: number,
  ) => void;
  dispose: () => void;
}

/**
 * Builds the 360° Kerala hillside & backwater lake vista, wooden viewing jetty,
 * volumetric sun shafts, drifting dust motes/fireflies, distant village lights,
 * and grounded radial contact shadows under key furniture.
 */
export function createVillaScenery(
  scene: THREE.Scene,
  mats: {
    teakMat: THREE.Material;
    steelMat: THREE.Material;
    warmLedMat: THREE.Material;
    barkMap: THREE.Texture;
    leafClusterMap: THREE.Texture;
  },
  isHighTier: boolean,
): SceneryController {
  const disposables: Array<{ dispose: () => void }> = [];

  // ── 1. TRANQUIL KERALA BACKWATER LAKE (REAR & SIDE HORIZON) ────────────
  // Extends around z = -20..-190 and wraps out wide so every exterior & balcony angle sees water!
  const lakeGeo = new THREE.PlaneGeometry(360, 175, 48, 24);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.35, -0.6).normalize() },
    uSunColor: { value: new THREE.Color(0xfff0d0) },
    uSkyColor: { value: new THREE.Color(0x4b82b0) },
    uDeepColor: { value: new THREE.Color(0x083448) },
    uFogColor: { value: new THREE.Color(0x9fb8cc) },
    uFogDensity: { value: 0.0032 },
  };
  const lakeMat = new THREE.ShaderMaterial({
    uniforms: lakeUniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      void main() {
        vec2 p = vWorldPos.xz;
        // Directional wind-gust bands sweeping across the lake surface
        float gustBand = 0.6 + 0.4 * sin(p.x * 0.08 - uTime * 0.55 + p.y * 0.05);
        float w1 = sin(p.x * 0.55 + uTime * 1.25) * cos(p.y * 0.48 - uTime * 0.95);
        float w2 = sin(p.x * 1.35 - uTime * 1.85 + p.y * 1.05) * 0.55 * gustBand;
        float w3 = cos(p.x * 3.1 + p.y * 2.6 + uTime * 2.4) * 0.3 * gustBand;
        vec3 n = normalize(vec3((w1 + w2 + w3) * 0.075, 1.0, (w1 - w2 + w3) * 0.075));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);
        fresnel = clamp(fresnel * 0.88 + 0.1, 0.0, 0.96);

        vec3 col = mix(uDeepColor, uSkyColor * 0.58, fresnel);

        // Long shimmering sun/moon glitter path across the lake
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 120.0);
        float broadSpec = pow(max(dot(n, halfVec), 0.0), 18.0) * 0.18;
        col += uSunColor * (spec * 1.6 + broadSpec);

        // Gentle shoreline foam band near z = -22
        float shoreDist = abs(p.y + 22.0);
        float foam = smoothstep(2.6, 0.0, shoreDist) * 0.28;
        col = mix(col, vec3(0.75, 0.84, 0.86), foam);

        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  // Lake sits cleanly on ONE side only (the rear/north backwater horizon z: -21..-195)
  const lake = new THREE.Mesh(lakeGeo, lakeMat);
  lake.position.set(0, -0.32, -108);
  scene.add(lake);

  // Sloped dark sandy embankment from the rear lawn edge down to the lake
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x3b3527, roughness: 0.96 });
  const bank = new THREE.Mesh(new THREE.BoxGeometry(150, 0.7, 8.5), bankMat);
  bank.position.set(0, -0.45, -20.5);
  bank.rotation.x = 0.16;
  bank.receiveShadow = true;
  scene.add(bank);

  // ── 2. 360° ROLLING LUSH HILLS & WESTERN GHATS MOUNTAIN RIDGES ─────────
  const buildHillRing = (
    innerR: number,
    outerR: number,
    segs: number,
    maxHeight: number,
    baseColorHex: number,
    peakColorHex: number,
    seedPhase: number,
  ) => {
    const geo = new THREE.RingGeometry(innerR, outerR, segs, 6);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    const colors: number[] = [];
    const baseCol = new THREE.Color(baseColorHex);
    const peakCol = new THREE.Color(peakColorHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      const t = Math.max(0, Math.min(1, (r - innerR) / (outerR - innerR)));
      const ang = Math.atan2(z, x);

      // Multi-octave organic mountain ridge profile
      const ridge =
        Math.sin(ang * 3.0 + seedPhase) * 0.45 +
        Math.sin(ang * 7.0 - seedPhase * 1.4) * 0.3 +
        Math.cos(ang * 13.0 + seedPhase * 0.7) * 0.18 +
        0.55;
      // Keep front-south slightly lower so hero camera sky breathes nicely while north/sides rise tall
      const frontFade = z > 18 ? 0.45 : 1.0;
      const arch = Math.sin(t * Math.PI);
      const h = Math.max(0, ridge * arch * maxHeight * frontFade) - 0.5;
      pos.setY(i, h);

      tmp.copy(baseCol).lerp(peakCol, Math.min(1, h / maxHeight));
      colors.push(tmp.r, tmp.g, tmp.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    return mesh;
  };

  // Near emerald forested hills bordering the far lake shore
  buildHillRing(128, 178, 96, 28, 0x1a331d, 0x2a4a2a, 0.6);
  // Distant misty Western Ghats mountain peaks wrapping 360°
  buildHillRing(168, 232, 96, 56, 0x21363c, 0x3f5b64, 2.3);

  // ── 3. CANTILEVERED TEAK LAKEFRONT VIEWING DECK & JETTY ────────────────
  const jetty = new THREE.Group();
  jetty.position.set(-2.0, -0.05, -23.5);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 12.0), mats.teakMat);
  deck.position.set(0, 0.12, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  jetty.add(deck);
  // Support pilings reaching down into the lake bed
  for (const [px, pz] of [
    [-1.75, -5.0],
    [1.75, -5.0],
    [-1.75, -1.0],
    [1.75, -1.0],
    [-1.75, 3.0],
    [1.75, 3.0],
  ]) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.0, 8), mats.steelMat);
    pile.position.set(px, -0.82, pz);
    jetty.add(pile);
  }
  // Subtle jetty warm brass lantern posts
  for (const [lx, lz] of [
    [-1.85, -5.5],
    [1.85, -5.5],
    [-1.85, 2.0],
    [1.85, 2.0],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), mats.steelMat);
    post.position.set(lx, 0.56, lz);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.1), mats.warmLedMat);
    bulb.position.set(lx, 0.98, lz);
    jetty.add(post, bulb);
  }
  scene.add(jetty);

  // Curved slate stepping stones linking rear house terrace cleanly to the lakeside jetty
  for (let i = 0; i < 6; i++) {
    const paver = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.72), mats.steelMat);
    paver.position.set(-2.0 + Math.sin(i * 0.5) * 0.35, -0.02, -10.5 - i * 1.25);
    paver.receiveShadow = true;
    scene.add(paver);
  }

  // Two serene traditional wooden Kerala lake boats (kettuvallam silhouettes) drifting gently on the lake
  const boats: Array<{ group: THREE.Group; baseX: number; speed: number; phase: number }> = [];
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.88 });
  const boatRoofMat = new THREE.MeshStandardMaterial({ color: 0x7c5c38, roughness: 0.92 });
  for (const [bx, bz, sc, spd] of [
    [-28, -58, 1.15, 0.35],
    [34, -76, 1.35, -0.26],
  ]) {
    const bg = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.6, 8.2, 8), boatHullMat);
    hull.rotation.z = Math.PI / 2;
    hull.scale.set(1, 1, 1.4);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 4.6, 10, 1, false, 0, Math.PI), boatRoofMat);
    canopy.rotation.z = Math.PI / 2;
    canopy.position.y = 0.55;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), mats.warmLedMat);
    lamp.position.set(2.9, 1.0, 0);
    bg.add(hull, canopy, lamp);
    bg.scale.setScalar(sc);
    bg.position.set(bx, -0.05, bz);
    scene.add(bg);
    boats.push({ group: bg, baseX: bx, speed: spd, phase: bx * 0.1 });
  }

  // ── 4. DISTANT SHORELINE VILLAGE LIGHTS (TWINKLING AT GOLDEN/BLUE HOUR) ─
  const lightPositions: number[] = [];
  let seed = 4207;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 64; i++) {
    const ang = Math.PI + (rand() - 0.5) * Math.PI * 1.15;
    const r = 132 + rand() * 14;
    lightPositions.push(
      Math.cos(ang) * r,
      0.8 + rand() * 4.5,
      Math.sin(ang) * r,
    );
  }
  const villageGeo = new THREE.BufferGeometry();
  villageGeo.setAttribute('position', new THREE.Float32BufferAttribute(lightPositions, 3));
  const villageMat = new THREE.PointsMaterial({
    color: 0xffc778,
    size: 1.5,
    transparent: true,
    opacity: 0.0,
    sizeAttenuation: true,
  });
  scene.add(new THREE.Points(villageGeo, villageMat));

  // ── 5. SOFT VOLUMETRIC SUN SHAFTS STREAMING INTO LIVING HALL ───────────
  const shaftUniforms = {
    uColor: { value: new THREE.Color(0xffe7b8) },
    uOpacity: { value: 0.065 },
  };
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: shaftUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.35, vUv.y);
        float fadeX = smoothstep(0.0, 0.4, vUv.x) * smoothstep(1.0, 0.6, vUv.x);
        gl_FragColor = vec4(uColor, fadeY * fadeX * uOpacity);
      }
    `,
  });
  const shaftGroup = new THREE.Group();
  for (const sx of [-3.2, -0.4, 2.2]) {
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 8.2), shaftMat);
    shaft.position.set(sx, 3.6, 0.8);
    shaft.rotation.set(0.32, 0.2, 0.26);
    shaftGroup.add(shaft);
  }
  scene.add(shaftGroup);

  // ── 6. FLOATING SUNLIT DUST MOTES & GARDEN FIREFLIES ───────────────────
  const moteCount = isHighTier ? 160 : 80;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (rand() - 0.5) * 40;
    motePos[i * 3 + 1] = 0.6 + rand() * 5.8;
    motePos[i * 3 + 2] = (rand() - 0.5) * 28;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    color: 0xffebb8,
    size: 0.09,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // ── 7. SOFT RADIAL CONTACT SHADOWS UNDER KEY FURNITURE ─────────────────
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 128;
  const aoCtx = aoCanvas.getContext('2d')!;
  const aoGrad = aoCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  aoGrad.addColorStop(0, 'rgba(8, 7, 6, 0.48)');
  aoGrad.addColorStop(0.55, 'rgba(8, 7, 6, 0.22)');
  aoGrad.addColorStop(1, 'rgba(8, 7, 6, 0)');
  aoCtx.fillStyle = aoGrad;
  aoCtx.fillRect(0, 0, 128, 128);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  disposables.push(aoTex);

  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
  });
  const addContactShadow = (x: number, y: number, z: number, w: number, d: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(x, y, z);
    scene.add(p);
  };
  addContactShadow(-2.1, 0.285, -1.5, 4.8, 3.2); // sectional sofa
  addContactShadow(-1.75, 0.285, -0.25, 2.5, 1.7); // coffee table
  addContactShadow(-6.2, 0.258, -2.2, 3.6, 2.1); // dining table
  addContactShadow(8.6, 3.935, -2.0, 3.1, 3.2); // master bed

  // Shoreline coastal canopy clusters framing the distant lakefront (right & left flanks)
  const shoreCanopyGeo = new THREE.PlaneGeometry(9, 7);
  const shoreCanopyMat = new THREE.MeshStandardMaterial({
    map: mats.leafClusterMap,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const shoreInst = new THREE.InstancedMesh(shoreCanopyGeo, shoreCanopyMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const side = i < 18 ? -1 : 1;
    const x = side * (22 + rand() * 34);
    const z = -22 - rand() * 14;
    dummy.position.set(x, 2.6 + rand() * 1.4, z);
    dummy.rotation.y = rand() * Math.PI;
    dummy.scale.setScalar(0.85 + rand() * 0.65);
    dummy.updateMatrix();
    shoreInst.setMatrixAt(i, dummy.matrix);
  }
  shoreInst.instanceMatrix.needsUpdate = true;
  scene.add(shoreInst);

  return {
    update: (time, sunDir, sunColor, horizonColor, fogColor, fogDensity, nightFactor) => {
      lakeUniforms.uTime.value = time;
      lakeUniforms.uSunDir.value.copy(sunDir);
      lakeUniforms.uSunColor.value.copy(sunColor);
      lakeUniforms.uSkyColor.value.copy(horizonColor);
      lakeUniforms.uFogColor.value.copy(fogColor);
      lakeUniforms.uFogDensity.value = fogDensity;

      villageMat.opacity = Math.max(0, Math.min(0.95, nightFactor * 1.1));
      shaftUniforms.uOpacity.value = Math.max(0, 0.055 * (1 - nightFactor * 0.92));
      shaftUniforms.uColor.value.copy(sunColor);

      // Directional coastal wind drift on sunlit dust motes / fireflies (+X breeze)
      motes.position.x = ((time * 0.55) % 8) - 4;
      motes.position.y = Math.sin(time * 0.45) * 0.24;
      moteMat.opacity = 0.26 + nightFactor * 0.42;

      // Gentle lake drift & wave bob on distant Kerala boats
      boats.forEach((b) => {
        b.group.position.x = b.baseX + Math.sin(time * 0.04 + b.phase) * 14 * Math.sign(b.speed);
        b.group.position.y = -0.05 + Math.sin(time * 1.1 + b.phase) * 0.08;
        b.group.rotation.z = Math.sin(time * 0.8 + b.phase) * 0.025;
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
