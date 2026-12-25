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
  lateriteMap: THREE.CanvasTexture;
  lateriteBump: THREE.CanvasTexture;
  kotaMap: THREE.CanvasTexture;
  juteMap: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  waterBump: THREE.CanvasTexture;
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
  const teakMap = finalizeTexture(tc, 2, 2, true);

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
      const baseR = 114 + Math.floor((rand() - 0.5) * 32);
      const baseG = 52 + Math.floor((rand() - 0.5) * 18);
      const baseB = 34 + Math.floor((rand() - 0.5) * 14);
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
  const lateriteMap = finalizeTexture(lc, 2.5, 1.4, true);
  const lateriteBump = finalizeTexture(lb, 2.5, 1.4, false);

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

  return {
    concreteMap,
    concreteBump,
    teakMap,
    lateriteMap,
    lateriteBump,
    kotaMap,
    juteMap,
    plasterMap,
    waterBump,
    dispose: () => {
      concreteMap.dispose();
      concreteBump.dispose();
      teakMap.dispose();
      lateriteMap.dispose();
      lateriteBump.dispose();
      kotaMap.dispose();
      juteMap.dispose();
      plasterMap.dispose();
      waterBump.dispose();
    },
  };
}
