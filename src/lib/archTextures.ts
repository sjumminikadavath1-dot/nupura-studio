import * as THREE from 'three';

function makeCanvas(w = 512, h = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  srgb = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function pseudoNoise(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export interface ArchTextureSet {
  concreteMap: THREE.CanvasTexture;
  concreteBump: THREE.CanvasTexture;
  teakMap: THREE.CanvasTexture;
  teakBump: THREE.CanvasTexture;
  lateriteMap: THREE.CanvasTexture;
  lateriteBump: THREE.CanvasTexture;
  kotaMap: THREE.CanvasTexture;
  kotaBump: THREE.CanvasTexture;
  juteMap: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
  waterNormalMap: THREE.DataTexture;
  causticMap: THREE.CanvasTexture;
  lawnMap: THREE.CanvasTexture;
  lawnBump: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  poolTileMap: THREE.CanvasTexture;
  linenMap: THREE.CanvasTexture;
  linenBump: THREE.CanvasTexture;
  brushedMetalMap: THREE.CanvasTexture;
  travertineMap: THREE.CanvasTexture;
  barkMap: THREE.CanvasTexture;
  barkBump: THREE.CanvasTexture;
  leafClusterMap: THREE.CanvasTexture;
  palmFrondMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createArchTextures(): ArchTextureSet {
  const rand = pseudoNoise(4099);

  // 1. Board-formed concrete
  const [cc, cctx] = makeCanvas(512, 512);
  const [cb, cbctx] = makeCanvas(512, 512);
  cctx.fillStyle = '#6c675e';
  cctx.fillRect(0, 0, 512, 512);
  cbctx.fillStyle = '#808080';
  cbctx.fillRect(0, 0, 512, 512);

  const plankH = 32;
  for (let y = 0; y < 512; y += plankH) {
    const shade = 98 + Math.floor(rand() * 24);
    cctx.fillStyle = `rgb(${shade}, ${shade - 4}, ${shade - 10})`;
    cctx.fillRect(0, y, 512, plankH - 1);
    // Plank seam
    cctx.fillStyle = 'rgba(30, 28, 25, 0.55)';
    cctx.fillRect(0, y + plankH - 2, 512, 2);
    cbctx.fillStyle = '#383838';
    cbctx.fillRect(0, y + plankH - 2, 512, 2);
    // Subtle wood grain imprint
    for (let g = 0; g < 18; g++) {
      const gy = y + rand() * (plankH - 3);
      cctx.fillStyle = `rgba(40, 38, 34, ${0.04 + rand() * 0.06})`;
      cctx.fillRect(0, gy, 512, 1);
    }
    // Tie-rod holes
    if ((y / plankH) % 3 === 1) {
      for (const tx of [128, 384]) {
        cctx.fillStyle = 'rgba(35,32,29,0.5)';
        cctx.beginPath();
        cctx.arc(tx, y + plankH / 2, 3.2, 0, Math.PI * 2);
        cctx.fill();
      }
    }
  }
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const a = rand() * 0.08;
    cctx.fillStyle = rand() > 0.5 ? `rgba(255,250,240,${a})` : `rgba(20,18,16,${a})`;
    cctx.fillRect(x, y, 2, 2);
    cbctx.fillStyle = rand() > 0.5 ? `rgba(210,210,210,${a * 2})` : `rgba(60,60,60,${a * 2})`;
    cbctx.fillRect(x, y, 2, 2);
  }
  // Subtle architectural weathering / rain streak stains under top & seams
  for (let s = 0; s < 18; s++) {
    const sx = rand() * 512;
    const sy = rand() * 200;
    const sh = 60 + rand() * 190;
    const sw = 8 + rand() * 26;
    const st = cctx.createLinearGradient(sx, sy, sx, sy + sh);
    st.addColorStop(0, 'rgba(32, 29, 25, 0.14)');
    st.addColorStop(1, 'rgba(32, 29, 25, 0)');
    cctx.fillStyle = st;
    cctx.fillRect(sx, sy, sw, sh);
  }
  const concreteMap = finalizeTexture(cc, 2.2, 1.4, true);
  const concreteBump = finalizeTexture(cb, 2.2, 1.4, false);

  // 2. Oiled Kerala Teak
  const [tc, tctx] = makeCanvas(512, 512);
  tctx.fillStyle = '#6b4024';
  tctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 2) {
    const v = Math.sin(x * 0.08) * 10 + (rand() - 0.5) * 14;
    const r = Math.min(255, Math.max(0, 108 + v));
    const g = Math.min(255, Math.max(0, 64 + v * 0.65));
    const b = Math.min(255, Math.max(0, 36 + v * 0.4));
    tctx.fillStyle = `rgb(${r},${g},${b})`;
    tctx.fillRect(x, 0, 2, 512);
  }
  for (let i = 0; i < 60; i++) {
    const y = rand() * 512;
    tctx.strokeStyle = `rgba(38, 19, 8, ${0.1 + rand() * 0.14})`;
    tctx.lineWidth = 1 + rand() * 1.4;
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.bezierCurveTo(170, y + (rand() - 0.5) * 12, 340, y + (rand() - 0.5) * 12, 512, y);
    tctx.stroke();
  }
  const teakMap = finalizeTexture(tc, 1.0, 1.0, true);
  // Teak grain bump/roughness
  const [tbc, tbctx] = makeCanvas(256, 256);
  tbctx.fillStyle = '#808080';
  tbctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const v = 122 + Math.floor(Math.sin(x * 0.14) * 10 + (rand() - 0.5) * 12);
    tbctx.fillStyle = `rgb(${v},${v},${v})`;
    tbctx.fillRect(x, 0, 2, 256);
  }
  const teakBump = finalizeTexture(tbc, 1.0, 1.0, false);

  // 3. Exposed Kerala Laterite Stone Blocks
  const [lc, lctx] = makeCanvas(512, 512);
  const [lb, lbctx] = makeCanvas(512, 512);
  lctx.fillStyle = '#2d160e';
  lctx.fillRect(0, 0, 512, 512);
  lbctx.fillStyle = '#252525';
  lbctx.fillRect(0, 0, 512, 512);

  const rowH = 64;
  const colW = 128;
  for (let row = 0; row < 512 / rowH; row++) {
    const offset = row % 2 === 0 ? 0 : colW / 2;
    for (let col = -1; col <= 512 / colW; col++) {
      const bx = col * colW + offset + 3;
      const by = row * rowH + 3;
      const bw = colW - 6;
      const bh = rowH - 6;
      const baseR = 104 + Math.floor((rand() - 0.5) * 22);
      const baseG = 62 + Math.floor((rand() - 0.5) * 14);
      const baseB = 46 + Math.floor((rand() - 0.5) * 10);
      lctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      lctx.fillRect(bx, by, bw, bh);
      lbctx.fillStyle = `rgb(${155 + Math.floor(rand() * 35)},${155 + Math.floor(rand() * 35)},${155 + Math.floor(rand() * 35)})`;
      lbctx.fillRect(bx, by, bw, bh);
      // Porous laterite pitting
      for (let p = 0; p < 80; p++) {
        const px = bx + rand() * bw;
        const py = by + rand() * bh;
        const rad = 1 + rand() * 3.5;
        lctx.fillStyle = rand() > 0.35 ? 'rgba(32,12,6,0.45)' : 'rgba(170,92,58,0.28)';
        lctx.beginPath();
        lctx.arc(px, py, rad, 0, Math.PI * 2);
        lctx.fill();
        lbctx.fillStyle = 'rgba(40,40,40,0.55)';
        lbctx.beginPath();
        lbctx.arc(px, py, rad, 0, Math.PI * 2);
        lbctx.fill();
      }
    }
  }
  const lateriteMap = finalizeTexture(lc, 1.8, 1.0, true);
  const lateriteBump = finalizeTexture(lb, 1.8, 1.0, false);

  // 4. Honed Kota Stone Tiles
  const [kc, kctx] = makeCanvas(512, 512);
  kctx.fillStyle = '#252624';
  kctx.fillRect(0, 0, 512, 512);
  const tile = 128;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const sh = 62 + Math.floor((rand() - 0.5) * 14);
      kctx.fillStyle = `rgb(${sh},${sh + 2},${sh - 1})`;
      kctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
      for (let n = 0; n < 30; n++) {
        kctx.fillStyle = `rgba(210,210,200,${rand() * 0.04})`;
        kctx.fillRect(c * tile + 2 + rand() * (tile - 6), r * tile + 2 + rand() * (tile - 6), 8, 2);
      }
    }
  }
  const kotaMap = finalizeTexture(kc, 5, 4, true);
  // Kota stone grout & micro-crack bump
  const [kbc, kbctx] = makeCanvas(256, 256);
  kbctx.fillStyle = '#929292';
  kbctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      kbctx.strokeStyle = '#363636';
      kbctx.lineWidth = 3;
      kbctx.strokeRect(c * 64 + 1, r * 64 + 1, 62, 62);
    }
  }
  const kotaBump = finalizeTexture(kbc, 5, 4, false);

  // 5. Woven Jute Rug
  const [jc, jctx] = makeCanvas(256, 256);
  jctx.fillStyle = '#6f5336';
  jctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 12) {
      const alt = ((y / 6) % 2) * 6;
      jctx.fillStyle = rand() > 0.5 ? '#826444' : '#5e452d';
      jctx.fillRect((x + alt) % 256, y, 10, 4);
    }
  }
  const juteMap = finalizeTexture(jc, 3, 2, true);

  // 6. Hand-trowelled Lime Plaster
  const [pc, pctx] = makeCanvas(256, 256);
  pctx.fillStyle = '#d4cbb8';
  pctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 8 + rand() * 24;
    pctx.fillStyle = rand() > 0.5 ? 'rgba(245,239,226,0.06)' : 'rgba(145,134,116,0.06)';
    pctx.beginPath();
    pctx.arc(x, y, r, 0, Math.PI * 2);
    pctx.fill();
  }
  const plasterMap = finalizeTexture(pc, 2, 1.5, true);

  // 7. Pool Water Ripple Bump
  const [wc, wctx] = makeCanvas(256, 256);
  const imgData = wctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const wave =
        Math.sin(x * 0.14 + y * 0.08) * 0.4 +
        Math.cos(x * 0.06 - y * 0.18) * 0.35 +
        Math.sin((x + y) * 0.22) * 0.25;
      const val = Math.floor(128 + wave * 64);
      const idx = (y * 256 + x) * 4;
      imgData.data[idx] = val;
      imgData.data[idx + 1] = val;
      imgData.data[idx + 2] = val;
      imgData.data[idx + 3] = 255;
    }
  }
  wctx.putImageData(imgData, 0, 0);
  const waterBump = finalizeTexture(wc, 5, 2, false);

  // 7b. Seamless RGB Tangent-Space Water Normal Map (for Three.js Water.js)
  const wnSize = 256;
  const wnData = new Uint8Array(wnSize * wnSize * 4);
  for (let y = 0; y < wnSize; y++) {
    for (let x = 0; x < wnSize; x++) {
      const u = (x / wnSize) * Math.PI * 2;
      const v = (y / wnSize) * Math.PI * 2;
      const dx =
        Math.cos(u * 2 + v * 1) * 0.35 +
        Math.cos(u * 5 - v * 3) * 0.25 +
        Math.cos(u * 9 + v * 7) * 0.14;
      const dy =
        Math.sin(v * 2 - u * 1) * 0.35 +
        Math.sin(v * 6 + u * 4) * 0.25 +
        Math.sin(v * 10 - u * 6) * 0.14;
      const nx = -dx * 0.55;
      const ny = -dy * 0.55;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const idx = (y * wnSize + x) * 4;
      wnData[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      wnData[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      wnData[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      wnData[idx + 3] = 255;
    }
  }
  const waterNormalMap = new THREE.DataTexture(wnData, wnSize, wnSize, THREE.RGBAFormat);
  waterNormalMap.wrapS = THREE.RepeatWrapping;
  waterNormalMap.wrapT = THREE.RepeatWrapping;
  waterNormalMap.needsUpdate = true;

  // 8. Natural Organic Lush Tropical Lawn (NO football-field stripes!)
  const [lwc, lwctx] = makeCanvas(512, 512);
  const [lwb, lwbctx] = makeCanvas(512, 512);
  lwctx.fillStyle = '#253f1a';
  lwctx.fillRect(0, 0, 512, 512);
  lwbctx.fillStyle = '#808080';
  lwbctx.fillRect(0, 0, 512, 512);
  // Large soft organic tonal patches (natural growth variation, not stripes)
  for (let i = 0; i < 45; i++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const pr = 40 + rand() * 75;
    const grad = lwctx.createRadialGradient(px, py, 0, px, py, pr);
    grad.addColorStop(0, rand() > 0.5 ? 'rgba(62, 98, 38, 0.22)' : 'rgba(24, 44, 16, 0.22)');
    grad.addColorStop(1, 'rgba(37, 63, 26, 0)');
    lwctx.fillStyle = grad;
    lwctx.beginPath();
    lwctx.arc(px, py, pr, 0, Math.PI * 2);
    lwctx.fill();
  }
  // Dense velvety micro-turf texture
  for (let i = 0; i < 20000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const g = 54 + Math.floor(rand() * 38);
    const r = Math.floor(g * (0.58 + rand() * 0.1));
    const b = Math.floor(g * (0.34 + rand() * 0.08));
    lwctx.fillStyle = `rgba(${r},${g},${b},0.6)`;
    lwctx.fillRect(x, y, 2, 2);
    const bv = 92 + Math.floor(rand() * 76);
    lwbctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    lwbctx.fillRect(x, y, 2, 2);
  }
  const lawnMap = finalizeTexture(lwc, 16, 16, true);
  const lawnBump = finalizeTexture(lwb, 16, 16, false);

  // 9. Brushed Granite / Asphalt Driveway
  const [ac, actx] = makeCanvas(256, 256);
  actx.fillStyle = '#202122';
  actx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 24 + Math.floor(rand() * 32);
    actx.fillStyle = `rgb(${v},${v},${v + 2})`;
    actx.fillRect(x, y, 2, 2);
  }
  const asphaltMap = finalizeTexture(ac, 4, 6, true);

  // 10. Luminous Resort Underwater Pool Mosaic Tiles
  const [ptc, ptctx] = makeCanvas(256, 256);
  ptctx.fillStyle = '#387d91';
  ptctx.fillRect(0, 0, 256, 256);
  const mTile = 32;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const shade = Math.floor(rand() * 24);
      ptctx.fillStyle = `rgb(${26 + shade}, ${96 + shade}, ${118 + shade})`;
      ptctx.fillRect(c * mTile + 1, r * mTile + 1, mTile - 2, mTile - 2);
    }
  }
  const poolTileMap = finalizeTexture(ptc, 6, 3, true);

  // 11. Woven Linen Upholstery
  const [lnc, lnctx] = makeCanvas(256, 256);
  lnctx.fillStyle = '#cfc4b0';
  lnctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    lnctx.fillStyle = y % 6 === 0 ? 'rgba(255,250,242,0.16)' : 'rgba(95,84,68,0.14)';
    lnctx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 3) {
    lnctx.fillStyle = x % 6 === 0 ? 'rgba(255,250,242,0.12)' : 'rgba(95,84,68,0.12)';
    lnctx.fillRect(x, 0, 1, 256);
  }
  const linenMap = finalizeTexture(lnc, 4, 4, true);
  const linenBump = finalizeTexture(lnc, 4, 4, false);

  // 11b. Anisotropic Brushed Metal Roughness/Bump Map
  const [bmc, bmctx] = makeCanvas(256, 256);
  bmctx.fillStyle = '#7c7c7c';
  bmctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const v = 105 + Math.floor((rand() - 0.5) * 44);
    bmctx.fillStyle = `rgb(${v},${v},${v})`;
    bmctx.fillRect(0, y, 256, 1);
  }
  const brushedMetalMap = finalizeTexture(bmc, 2, 2, false);

  // 11c. Underwater Pool Caustic Light Map
  const [cac, cactx] = makeCanvas(256, 256);
  const caImg = cactx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const c1 = Math.sin(u * 3 + Math.sin(v * 2));
      const c2 = Math.cos(v * 3 + Math.cos(u * 2));
      const val = Math.pow(Math.max(0, 1 - Math.abs(c1 + c2) * 0.65), 3);
      const bright = Math.min(255, Math.floor(val * 220));
      const idx = (y * 256 + x) * 4;
      caImg.data[idx] = Math.floor(bright * 0.65);
      caImg.data[idx + 1] = Math.floor(bright * 0.92);
      caImg.data[idx + 2] = bright;
      caImg.data[idx + 3] = 255;
    }
  }
  cactx.putImageData(caImg, 0, 0);
  const causticMap = finalizeTexture(cac, 4, 2, true);

  // 12. Veined Travertine Stone
  const [trc, trctx] = makeCanvas(256, 256);
  trctx.fillStyle = '#c5b79f';
  trctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const shift = Math.sin(y * 0.08) * 10 + (rand() - 0.5) * 12;
    const base = Math.min(225, Math.max(150, 192 + shift));
    trctx.fillStyle = `rgb(${base},${base - 12},${base - 28})`;
    trctx.fillRect(0, y, 256, 2);
  }
  const travertineMap = finalizeTexture(trc, 2, 2, true);

  // 13. Fibrous Tropical Tree Bark (Map + Bump)
  const [bkc, bkctx] = makeCanvas(256, 512);
  const [bkb, bkbctx] = makeCanvas(256, 512);
  bkctx.fillStyle = '#382a1e';
  bkctx.fillRect(0, 0, 256, 512);
  bkbctx.fillStyle = '#707070';
  bkbctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 512;
    const h = 24 + rand() * 75;
    const w = 2 + rand() * 5;
    const dark = rand() > 0.45;
    bkctx.fillStyle = dark ? 'rgba(26,18,12,0.55)' : 'rgba(92,74,54,0.38)';
    bkctx.fillRect(x, y, w, h);
    bkbctx.fillStyle = dark ? 'rgba(30,30,30,0.6)' : 'rgba(215,215,215,0.5)';
    bkbctx.fillRect(x, y, w, h);
  }
  const barkMap = finalizeTexture(bkc, 1, 3, true);
  const barkBump = finalizeTexture(bkb, 1, 3, false);

  // 14. Dense Alpha-Cutout Botanical Leaf Cluster Card (lush & full)
  const [lfc, lfctx] = makeCanvas(512, 512);
  lfctx.clearRect(0, 0, 512, 512);
  for (let i = 0; i < 270; i++) {
    const angle = rand() * Math.PI * 2;
    const distNorm = Math.pow(rand(), 0.58);
    const dist = distNorm * 205;
    const cx = 256 + Math.cos(angle) * dist;
    const cy = 256 + Math.sin(angle) * dist * 0.94;
    const len = 24 + rand() * 32;
    const wid = 10 + rand() * 12;
    const rot = angle + (rand() - 0.5) * 1.1;
    // Darker interior AO leaves, brighter sunlit outer leaves
    const ao = 0.55 + distNorm * 0.55;
    const g = Math.min(255, Math.floor((64 + rand() * 62) * ao));
    const r = Math.min(255, Math.floor(g * (0.48 + rand() * 0.2)));
    const b = Math.min(255, Math.floor(g * (0.28 + rand() * 0.12)));

    lfctx.save();
    lfctx.translate(cx, cy);
    lfctx.rotate(rot);
    lfctx.fillStyle = `rgb(${r},${g},${b})`;
    lfctx.beginPath();
    lfctx.moveTo(0, -len * 0.5);
    lfctx.quadraticCurveTo(wid, 0, 0, len * 0.5);
    lfctx.quadraticCurveTo(-wid, 0, 0, -len * 0.5);
    lfctx.fill();
    lfctx.strokeStyle = `rgba(${Math.min(255, r + 28)},${Math.min(255, g + 32)},${b},0.38)`;
    lfctx.lineWidth = 1;
    lfctx.beginPath();
    lfctx.moveTo(0, -len * 0.4);
    lfctx.lineTo(0, len * 0.4);
    lfctx.stroke();
    lfctx.restore();
  }
  const leafClusterMap = new THREE.CanvasTexture(lfc);
  leafClusterMap.colorSpace = THREE.SRGBColorSpace;
  leafClusterMap.anisotropy = 4;

  // 15. Alpha-Cutout Pinnate Coconut Palm Frond
  const [pfc, pfctx] = makeCanvas(512, 512);
  pfctx.clearRect(0, 0, 512, 512);
  // Central rachis stem
  pfctx.strokeStyle = '#4c5c2a';
  pfctx.lineWidth = 7;
  pfctx.beginPath();
  pfctx.moveTo(256, 505);
  pfctx.lineTo(256, 18);
  pfctx.stroke();
  for (let y = 34; y < 486; y += 11) {
    const t = 1 - Math.abs((y - 250) / 245);
    const span = 55 + t * 185;
    for (const side of [-1, 1]) {
      const g = 68 + Math.floor(rand() * 44);
      const r = Math.floor(g * 0.55);
      const b = Math.floor(g * 0.32);
      pfctx.fillStyle = `rgb(${r},${g},${b})`;
      pfctx.beginPath();
      pfctx.moveTo(256, y);
      pfctx.quadraticCurveTo(
        256 + side * span * 0.55,
        y - 16,
        256 + side * span,
        y + 18 + rand() * 14,
      );
      pfctx.quadraticCurveTo(256 + side * span * 0.45, y + 6, 256, y + 5);
      pfctx.fill();
    }
  }
  const palmFrondMap = new THREE.CanvasTexture(pfc);
  palmFrondMap.colorSpace = THREE.SRGBColorSpace;
  palmFrondMap.anisotropy = 4;

  return {
    concreteMap,
    concreteBump,
    teakMap,
    teakBump,
    lateriteMap,
    lateriteBump,
    kotaMap,
    kotaBump,
    juteMap,
    plasterMap,
    waterBump,
    waterNormalMap,
    causticMap,
    lawnMap,
    lawnBump,
    asphaltMap,
    poolTileMap,
    linenMap,
    linenBump,
    brushedMetalMap,
    travertineMap,
    barkMap,
    barkBump,
    leafClusterMap,
    palmFrondMap,
    dispose: () => {
      concreteMap.dispose();
      concreteBump.dispose();
      teakMap.dispose();
      teakBump.dispose();
      lateriteMap.dispose();
      lateriteBump.dispose();
      kotaMap.dispose();
      kotaBump.dispose();
      juteMap.dispose();
      plasterMap.dispose();
      waterBump.dispose();
      waterNormalMap.dispose();
      causticMap.dispose();
      lawnMap.dispose();
      lawnBump.dispose();
      asphaltMap.dispose();
      poolTileMap.dispose();
      linenMap.dispose();
      linenBump.dispose();
      brushedMetalMap.dispose();
      travertineMap.dispose();
      barkMap.dispose();
      barkBump.dispose();
      leafClusterMap.dispose();
      palmFrondMap.dispose();
    },
  };
}
