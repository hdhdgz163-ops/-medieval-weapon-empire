import * as THREE from 'three';

export interface MaterialTextureSet {
  floorAlbedo: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  woodFloorAlbedo: THREE.CanvasTexture;
  woodFloorBump: THREE.CanvasTexture;
  cobbleAlbedo: THREE.CanvasTexture;
  cobbleBump: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  woodWallAlbedo: THREE.CanvasTexture;
  wallAlbedo: THREE.CanvasTexture;
  wallBump: THREE.CanvasTexture;
  stoneReliefAlbedo: THREE.CanvasTexture;
  stoneRackTrimAlbedo: THREE.CanvasTexture;
  chiseledStoneAlbedo: THREE.CanvasTexture;
  cobwebAlpha: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
  forgedIronAlbedo: THREE.CanvasTexture;
  forgedIronNormal: THREE.CanvasTexture;
  forgedIronRoughness: THREE.CanvasTexture;
  forgedIronBump: THREE.CanvasTexture;
  brushedSteelAlbedo: THREE.CanvasTexture;
  brushedSteelRoughness: THREE.CanvasTexture;
  brushedSteelBump: THREE.CanvasTexture;
  basaltWallAlbedo: THREE.CanvasTexture;
  basaltWallBump: THREE.CanvasTexture;
  basaltWallRoughness: THREE.CanvasTexture;
  ironFloorSlabAlbedo: THREE.CanvasTexture;
  ironFloorSlabBump: THREE.CanvasTexture;
  ironFloorSlabRoughness: THREE.CanvasTexture;
  charredOakAlbedo: THREE.CanvasTexture;
  charredOakBump: THREE.CanvasTexture;
  // Photorealistic 4K Stone Reference PBR Maps (albedo from user reference photo; normal/roughness/bump/ao derived)
  realStoneAlbedo: THREE.CanvasTexture;
  realStoneNormal: THREE.CanvasTexture;
  realStoneRoughness: THREE.CanvasTexture;
  realStoneBump: THREE.CanvasTexture;
  realStoneAo: THREE.CanvasTexture;
  mortarBedAlbedo: THREE.CanvasTexture;
  // Photorealistic 4K Wood Reference PBR Maps (from user attached wood texture; normal/roughness/bump/ao derived)
  realWoodAlbedo: THREE.CanvasTexture;
  realWoodNormal: THREE.CanvasTexture;
  realWoodRoughness: THREE.CanvasTexture;
  realWoodBump: THREE.CanvasTexture;
  realWoodAo: THREE.CanvasTexture;
  // Photorealistic 4K Red Brick Reference PBR Maps (albedo from user attached brick texture; normal/roughness/bump/ao derived)
  realBrickAlbedo: THREE.CanvasTexture;
  realBrickNormal: THREE.CanvasTexture;
  realBrickRoughness: THREE.CanvasTexture;
  realBrickBump: THREE.CanvasTexture;
  realBrickAo: THREE.CanvasTexture;
  // Compact Procedural Fabric & Aged Leather PBR Maps (for character tunics, cloaks, aprons, boots, grips & rugs)
  fabricNormal: THREE.CanvasTexture;
  fabricRoughness: THREE.CanvasTexture;
  leatherAlbedo: THREE.CanvasTexture;
  leatherNormal: THREE.CanvasTexture;
  leatherRoughness: THREE.CanvasTexture;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAniso: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

// Dressed stone floor tiles for Tier 2 Stone Shop
function createStoneTilePair(maxAniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  bumpCanvas.width = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRand(101);

  cCtx.fillStyle = '#4e483f';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#2a2a2a';
  bCtx.fillRect(0, 0, size, size);

  const rows = 5;
  const cols = 4;
  const cellH = size / rows;
  const cellW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.46);
    for (let c = -1; c <= cols; c++) {
      const jitterW = (rand() - 0.5) * 12;
      const jitterH = (rand() - 0.5) * 8;
      const x = c * cellW + offset + 6;
      const y = r * cellH + 5;
      const w = cellW - 12 + jitterW;
      const h = cellH - 10 + jitterH;

      const toneShift = Math.floor(rand() * 24) - 12;
      const isWarmSlate = rand() > 0.45;
      const baseR = (isWarmSlate ? 164 : 148) + toneShift;
      const baseG = (isWarmSlate ? 156 : 144) + toneShift;
      const baseB = (isWarmSlate ? 136 : 126) + toneShift;

      cCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, Math.max(24, w), Math.max(24, h), 8);
      cCtx.fill();

      cCtx.strokeStyle = 'rgba(255, 248, 232, 0.25)';
      cCtx.lineWidth = 2.2;
      cCtx.stroke();

      for (let sp = 0; sp < 14; sp++) {
        const sx = x + 6 + rand() * Math.max(8, w - 12);
        const sy = y + 6 + rand() * Math.max(8, h - 12);
        cCtx.fillStyle = rand() > 0.5 ? 'rgba(62, 56, 48, 0.16)' : 'rgba(248, 242, 224, 0.16)';
        cCtx.fillRect(sx, sy, 3 + rand() * 7, 2 + rand() * 5);
      }

      const bumpVal = 184 + Math.floor(rand() * 44);
      bCtx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, Math.max(24, w), Math.max(24, h), 8);
      bCtx.fill();
    }
  }

  return {
    albedo: configureTexture(colorCanvas, true, 6, 6, maxAniso),
    bump: configureTexture(bumpCanvas, false, 6, 6, maxAniso),
  };
}

// Warm aged oak plank floor for Tier 1 Wooden Shop
function createWoodFloorPair(maxAniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  bumpCanvas.width = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRand(505);

  cCtx.fillStyle = '#53351d';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#404040';
  bCtx.fillRect(0, 0, size, size);

  const planks = 6;
  const pH = size / planks;
  for (let p = 0; p < planks; p++) {
    const tone = Math.floor(rand() * 26) - 13;
    const r = 152 + tone;
    const g = 104 + Math.floor(tone * 0.72);
    const b = 62 + Math.floor(tone * 0.48);
    cCtx.fillStyle = `rgb(${r},${g},${b})`;
    cCtx.fillRect(0, p * pH + 3, size, pH - 6);

    // Subtle sunlit top wear highlight
    cCtx.fillStyle = 'rgba(240, 192, 134, 0.22)';
    cCtx.fillRect(0, p * pH + 3, size, 3);

    // Subtle aged wood grain & knots
    for (let gLine = 0; gLine < 18; gLine++) {
      const gy = p * pH + 8 + rand() * (pH - 16);
      cCtx.fillStyle = rand() > 0.45 ? 'rgba(68, 38, 16, 0.22)' : 'rgba(218, 168, 108, 0.16)';
      cCtx.fillRect(0, gy, size, 2);
      bCtx.fillStyle = rand() > 0.5 ? 'rgb(138,138,138)' : 'rgb(184,184,184)';
      bCtx.fillRect(0, gy, size, 2);
    }

    // Staggered plank cross-joint + nail heads
    const jointX = ((p * 173 + 96) % (size - 80)) + 40;
    cCtx.fillStyle = '#3c220f';
    cCtx.fillRect(jointX, p * pH, 3, pH);
    bCtx.fillStyle = '#2d2d2d';
    bCtx.fillRect(jointX, p * pH, 3, pH);

    for (const nx of [jointX - 14, jointX + 14]) {
      cCtx.fillStyle = '#2d1c12';
      cCtx.beginPath();
      cCtx.arc(nx, p * pH + pH * 0.34, 3.2, 0, Math.PI * 2);
      cCtx.arc(nx, p * pH + pH * 0.68, 3.2, 0, Math.PI * 2);
      cCtx.fill();
    }

    cCtx.fillStyle = '#361f0e';
    cCtx.fillRect(0, p * pH, size, 3.5);
    bCtx.fillStyle = '#262626';
    bCtx.fillRect(0, p * pH, size, 3.5);
  }

  return {
    albedo: configureTexture(colorCanvas, true, 4.5, 4.5, maxAniso),
    bump: configureTexture(bumpCanvas, false, 4.5, 4.5, maxAniso),
  };
}

function createCobblePair(maxAniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  bumpCanvas.width = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRand(202);

  cCtx.fillStyle = '#4e4538';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 5;
  const cellH = size / rows;
  const cellW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 5;
      const y = r * cellH + 5;
      const w = cellW - 10;
      const h = cellH - 10;
      const base = 138 + Math.floor(rand() * 36);
      cCtx.fillStyle = `rgb(${base + 18}, ${base + 8}, ${base - 14})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 14);
      cCtx.fill();

      cCtx.strokeStyle = 'rgba(255, 232, 192, 0.22)';
      cCtx.lineWidth = 2;
      cCtx.stroke();

      const bv = 178 + Math.floor(rand() * 52);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 14);
      bCtx.fill();
    }
  }

  return {
    albedo: configureTexture(colorCanvas, true, 8, 5, maxAniso),
    bump: configureTexture(bumpCanvas, false, 8, 5, maxAniso),
  };
}

function createWoodPair(maxAniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  bumpCanvas.width = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRand(303);

  cCtx.fillStyle = '#734828';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);

  const planks = 4;
  const pH = size / planks;
  for (let p = 0; p < planks; p++) {
    const tone = Math.floor(rand() * 20) - 10;
    cCtx.fillStyle = `rgb(${138 + tone}, ${88 + Math.floor(tone * 0.7)}, ${49 + Math.floor(tone * 0.45)})`;
    cCtx.fillRect(0, p * pH + 3, size, pH - 6);

    cCtx.fillStyle = 'rgba(230, 178, 120, 0.22)';
    cCtx.fillRect(0, p * pH + 4, size, 4);

    for (let g = 0; g < 22; g++) {
      const gy = p * pH + 10 + rand() * (pH - 20);
      cCtx.fillStyle = rand() > 0.45 ? 'rgba(64, 34, 15, 0.22)' : 'rgba(205, 144, 88, 0.16)';
      cCtx.fillRect(0, gy, size, 2.5);
      bCtx.fillStyle = rand() > 0.5 ? 'rgb(108,108,108)' : 'rgb(174,174,174)';
      bCtx.fillRect(0, gy, size, 2.5);
    }

    for (const nx of [28, size * 0.5, size - 28]) {
      cCtx.fillStyle = '#2d241e';
      cCtx.beginPath();
      cCtx.arc(nx, p * pH + pH * 0.5, 4.2, 0, Math.PI * 2);
      cCtx.fill();
    }

    cCtx.fillStyle = '#3d210f';
    cCtx.fillRect(0, p * pH, size, 4);
    bCtx.fillStyle = '#2e2e2e';
    bCtx.fillRect(0, p * pH, size, 4);
  }

  return {
    albedo: configureTexture(colorCanvas, true, 1.8, 1.8, maxAniso),
    bump: configureTexture(bumpCanvas, false, 1.8, 1.8, maxAniso),
  };
}

// Weathered vertical timber plank wall texture for Tier 1 Wooden Shop
function createWoodWallTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(606);

  ctx.fillStyle = '#6b4225';
  ctx.fillRect(0, 0, size, size);

  const cols = 6;
  const colW = size / cols;
  for (let c = 0; c < cols; c++) {
    const tone = Math.floor(rand() * 24) - 12;
    ctx.fillStyle = `rgb(${132 + tone}, ${86 + Math.floor(tone * 0.7)}, ${50 + Math.floor(tone * 0.45)})`;
    ctx.fillRect(c * colW + 3, 0, colW - 6, size);

    ctx.fillStyle = 'rgba(232, 184, 128, 0.2)';
    ctx.fillRect(c * colW + 3, 0, 4, size);

    for (let g = 0; g < 18; g++) {
      const gx = c * colW + 8 + rand() * (colW - 16);
      ctx.fillStyle = rand() > 0.5 ? 'rgba(54, 28, 12, 0.24)' : 'rgba(210, 152, 92, 0.16)';
      ctx.fillRect(gx, 0, 2, size);
    }

    // Subtle weathered crack line on alternating boards
    if (c % 2 === 1) {
      ctx.strokeStyle = 'rgba(42, 22, 10, 0.38)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const cx = c * colW + colW * 0.55;
      ctx.moveTo(cx, size * 0.25);
      ctx.lineTo(cx - 5, size * 0.48);
      ctx.lineTo(cx + 3, size * 0.72);
      ctx.stroke();
    }

    ctx.fillStyle = '#3b2110';
    ctx.fillRect(c * colW, 0, 3.5, size);
  }

  return configureTexture(canvas, true, 4, 1.5, maxAniso);
}

function createWallMasonryPair(maxAniso: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  colorCanvas.width = colorCanvas.height = size;
  bumpCanvas.width = bumpCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const rand = seededRand(404);

  cCtx.fillStyle = '#5c554c';
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#343434';
  bCtx.fillRect(0, 0, size, size);

  const rows = 5;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 152 + Math.floor(rand() * 28);
      const x = c * colW + offset + 5;
      const y = r * rowH + 5;
      const w = colW - 10;
      const h = rowH - 10;

      cCtx.fillStyle = `rgb(${shade + 12}, ${shade + 8}, ${shade - 4})`;
      cCtx.beginPath();
      cCtx.roundRect(x, y, w, h, 8);
      cCtx.fill();

      cCtx.strokeStyle = 'rgba(252, 248, 236, 0.24)';
      cCtx.lineWidth = 2;
      cCtx.stroke();

      const bv = 175 + Math.floor(rand() * 48);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 8);
      bCtx.fill();
    }
  }

  return {
    albedo: configureTexture(colorCanvas, true, 5, 2, maxAniso),
    bump: configureTexture(bumpCanvas, false, 5, 2, maxAniso),
  };
}

// White Dragon & Botanical Vine Carved Bas-Relief Panel for Tier 2 Stone Walls
function createStoneDragonBotanicalRelief(maxAniso: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Carved slate-limestone recess background
  ctx.fillStyle = '#706a60';
  ctx.fillRect(0, 0, w, h);

  // Inner subtle bevel border
  ctx.strokeStyle = 'rgba(255, 252, 244, 0.9)';
  ctx.lineWidth = 7;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(244, 240, 230, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Botanical scrolling vines & leaves on left and right sides (pure white relief)
  const drawBotanicalScroll = (mirrorX: number) => {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(mirrorX, 1);

    ctx.strokeStyle = '#faf7f0';
    ctx.fillStyle = '#faf7f0';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Flowing vine stem
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(46, 70);
    ctx.bezierCurveTo(95, 58, 112, -10, 152, -32);
    ctx.bezierCurveTo(182, -48, 206, -18, 198, 16);
    ctx.bezierCurveTo(192, 38, 166, 44, 154, 26);
    ctx.stroke();

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(118, 14);
    ctx.bezierCurveTo(132, 46, 174, 72, 208, 60);
    ctx.stroke();

    // Sculpted botanical leaves
    const leaves = [
      { x: 96, y: 26, rot: -0.7, s: 1.0 },
      { x: 138, y: -38, rot: -0.3, s: 1.15 },
      { x: 186, y: -40, rot: 0.45, s: 0.95 },
      { x: 162, y: 58, rot: 0.85, s: 1.05 },
      { x: 205, y: 54, rot: 0.25, s: 0.85 },
    ];
    for (const lf of leaves) {
      ctx.save();
      ctx.translate(lf.x, lf.y);
      ctx.rotate(lf.rot);
      ctx.scale(lf.s, lf.s);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(14, -14, 30, 0);
      ctx.quadraticCurveTo(14, 14, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  };

  drawBotanicalScroll(1);
  drawBotanicalScroll(-1);

  // Central Heraldic White Dragon Emblem (wings, sinuous neck, horned dragon head, tail)
  ctx.save();
  ctx.translate(w / 2, h / 2 + 8);
  ctx.fillStyle = '#fcfaf4';
  ctx.strokeStyle = '#fcfaf4';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Dragon spread wings
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 8, -14);
    ctx.quadraticCurveTo(dir * 42, -74, dir * 82, -52);
    ctx.lineTo(dir * 64, -28);
    ctx.lineTo(dir * 72, -16);
    ctx.lineTo(dir * 46, -12);
    ctx.lineTo(dir * 52, 2);
    ctx.lineTo(dir * 12, 4);
    ctx.closePath();
    ctx.fill();
  });

  // Dragon sinuous body & tail
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.bezierCurveTo(-18, -12, 16, 12, 0, 44);
  ctx.bezierCurveTo(-10, 66, -34, 62, -46, 46);
  ctx.stroke();

  // Dragon chest & head
  ctx.beginPath();
  ctx.moveTo(-10, -34);
  ctx.lineTo(2, -62);
  ctx.lineTo(24, -56);
  ctx.lineTo(14, -42);
  ctx.lineTo(24, -34);
  ctx.lineTo(4, -26);
  ctx.closePath();
  ctx.fill();

  // Dragon horns
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -60);
  ctx.lineTo(-14, -78);
  ctx.moveTo(6, -60);
  ctx.lineTo(0, -80);
  ctx.stroke();
  ctx.restore();

  return configureTexture(canvas, true, 1, 1, maxAniso);
}

// White Ornamental Relief for Sides of Tier 2 Stone Weapon Racks
function createStoneRackSideTrim(maxAniso: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#5c5850';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#fbf8f0';
  ctx.fillStyle = '#fbf8f0';
  ctx.lineWidth = 6;
  ctx.strokeRect(12, 12, w - 24, h - 24);

  // Botanical vertical filigree & dragon crest medallion
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w / 2, 34);
  ctx.bezierCurveTo(w / 2 - 42, 72, w / 2 + 42, 124, w / 2, 162);
  ctx.bezierCurveTo(w / 2 - 34, 188, w / 2 + 28, 208, w / 2, 224);
  ctx.stroke();

  // Diamond stone rosette & leaves
  ctx.beginPath();
  ctx.arc(w / 2, 128, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w / 2, 108);
  ctx.lineTo(w / 2 + 16, 128);
  ctx.lineTo(w / 2, 148);
  ctx.lineTo(w / 2 - 16, 128);
  ctx.closePath();
  ctx.fill();

  // Corner botanical leaves
  [
    { x: 56, y: 66, r: -0.6 },
    { x: 200, y: 66, r: 0.6 },
    { x: 56, y: 192, r: 0.6 },
    { x: 200, y: 192, r: -0.6 },
  ].forEach((lf) => {
    ctx.save();
    ctx.translate(lf.x, lf.y);
    ctx.rotate(lf.r);
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(0, -14, 16, 0);
    ctx.quadraticCurveTo(0, 14, -16, 0);
    ctx.fill();
    ctx.restore();
  });

  return configureTexture(canvas, true, 1, 1, maxAniso);
}

function createChiseledStoneTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(777);

  ctx.fillStyle = '#8b8e94';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 4 + rand() * 14;
    const h = 3 + rand() * 10;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? 'rgba(225, 228, 235, 0.2)' : 'rgba(42, 46, 54, 0.22)';
    ctx.fillRect(x, y, w, h);
  }
  return configureTexture(canvas, true, 1, 1, maxAniso);
}

// Delicate silken cobweb alpha texture for Tier 1 Wooden Shop corners
function createCobwebTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(240, 236, 224, 0.72)';
  ctx.lineCap = 'round';

  // Quarter-circle corner cobweb anchored at top-left (0,0)
  const spokes = 7;
  const maxR = size * 0.94;
  ctx.lineWidth = 2.0;
  for (let i = 0; i < spokes; i++) {
    const ang = (i / (spokes - 1)) * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(ang) * maxR, Math.sin(ang) * maxR);
    ctx.stroke();
  }

  ctx.lineWidth = 1.5;
  const rings = [0.22, 0.4, 0.58, 0.76, 0.92];
  for (const rFrac of rings) {
    const r = maxR * rFrac;
    for (let i = 0; i < spokes - 1; i++) {
      const a0 = (i / (spokes - 1)) * (Math.PI / 2);
      const a1 = ((i + 1) / (spokes - 1)) * (Math.PI / 2);
      const mx = Math.cos((a0 + a1) * 0.5) * r * 0.84;
      const my = Math.sin((a0 + a1) * 0.5) * r * 0.84;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
      ctx.quadraticCurveTo(mx, my, Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createShadowDiscTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(24, 15, 9, 0.58)');
  grad.addColorStop(0.55, 'rgba(24, 15, 9, 0.28)');
  grad.addColorStop(1, 'rgba(24, 15, 9, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// TIER 3 REALISTIC IRON BLACKSMITH PBR PROCEDURAL TEXTURES
// ============================================================================

function createForgedIronPbrSet(maxAniso: number) {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  rCanvas.width = rCanvas.height = size;
  bCanvas.width = bCanvas.height = size;
  nCanvas.width = nCanvas.height = size;

  const aCtx = aCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d', { willReadFrequently: true })!;
  const nCtx = nCanvas.getContext('2d')!;
  const rand = seededRand(811);

  // Rich wrought-iron charcoal-gunmetal base (never flat black, never plastic)
  aCtx.fillStyle = '#333840';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(142,142,142)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(140,140,140)';
  bCtx.fillRect(0, 0, size, size);

  // Broad forge heat-scale & oxidation tonal variation (cool blued steel, warm umber-oxide, rubbed pewter)
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 28 + rand() * 72;
    const mode = rand();
    const grad = aCtx.createRadialGradient(x, y, 2, x, y, rad);
    if (mode < 0.42) {
      grad.addColorStop(0, 'rgba(62, 72, 86, 0.22)');
      grad.addColorStop(1, 'rgba(62, 72, 86, 0)');
    } else if (mode < 0.72) {
      grad.addColorStop(0, 'rgba(68, 52, 42, 0.18)');
      grad.addColorStop(1, 'rgba(68, 52, 42, 0)');
    } else {
      grad.addColorStop(0, 'rgba(98, 106, 118, 0.18)');
      grad.addColorStop(1, 'rgba(98, 106, 118, 0)');
    }
    aCtx.fillStyle = grad;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const rVal = mode < 0.72 ? 164 + Math.floor(rand() * 38) : 96 + Math.floor(rand() * 34);
    const rGrad = rCtx.createRadialGradient(x, y, 2, x, y, rad);
    rGrad.addColorStop(0, `rgba(${rVal},${rVal},${rVal},0.34)`);
    rGrad.addColorStop(1, `rgba(${rVal},${rVal},${rVal},0)`);
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Subtle hand-hammered iron facets (soft organic depressions without artificial ring outlines)
  for (let i = 0; i < 920; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 3.5 + rand() * 9.5;
    const shade = 40 + Math.floor(rand() * 34);
    const warmShift = rand() > 0.75 ? 4 : 0;
    const aGrad = aCtx.createRadialGradient(x, y, 0.5, x, y, rad);
    aGrad.addColorStop(0, `rgba(${shade + warmShift}, ${shade + 3}, ${shade + 7 - warmShift}, 0.24)`);
    aGrad.addColorStop(1, `rgba(${shade}, ${shade + 2}, ${shade + 6}, 0)`);
    aCtx.fillStyle = aGrad;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const rVal = 104 + Math.floor(rand() * 76);
    const rGrad = rCtx.createRadialGradient(x, y, 0.5, x, y, rad);
    rGrad.addColorStop(0, `rgba(${rVal},${rVal},${rVal},0.28)`);
    rGrad.addColorStop(1, `rgba(${rVal},${rVal},${rVal},0)`);
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();

    // Gentle shallow peen depression for refined metallic light breakup
    const bGrad = bCtx.createRadialGradient(x, y, rad * 0.1, x, y, rad);
    const centerB = 112 + Math.floor(rand() * 24);
    const rimB = 148 + Math.floor(rand() * 18);
    bGrad.addColorStop(0, `rgba(${centerB},${centerB},${centerB},0.34)`);
    bGrad.addColorStop(0.78, `rgba(${rimB},${rimB},${rimB},0.18)`);
    bGrad.addColorStop(1, 'rgba(140,140,140,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, rad, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine blacksmith file scratches, brushed directional mill-scale & worn metallic streaks
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 48;
    const ang = (rand() - 0.5) * 0.72;
    const isBrightScratch = rand() > 0.38;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;

    aCtx.strokeStyle = isBrightScratch
      ? `rgba(${104 + Math.floor(rand() * 38)}, ${112 + Math.floor(rand() * 38)}, ${124 + Math.floor(rand() * 36)}, 0.24)`
      : 'rgba(20, 22, 26, 0.28)';
    aCtx.lineWidth = 0.65 + rand() * 1.1;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x2, y2);
    aCtx.stroke();

    rCtx.strokeStyle = isBrightScratch ? 'rgba(72,72,72,0.38)' : 'rgba(192,192,192,0.3)';
    rCtx.lineWidth = 0.8 + rand() * 0.9;
    rCtx.beginPath();
    rCtx.moveTo(x, y);
    rCtx.lineTo(x2, y2);
    rCtx.stroke();

    bCtx.strokeStyle = isBrightScratch ? 'rgba(120,120,120,0.34)' : 'rgba(98,98,98,0.38)';
    bCtx.lineWidth = 0.75 + rand() * 0.85;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();
  }

  // Derive refined Sobel tangent-space Normal map from the forged-iron heightfield
  const bData = bCtx.getImageData(0, 0, size, size).data;
  const nImg = nCtx.createImageData(size, size);
  const strength = 1.45;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;

      const tl = bData[(ym * size + xm) * 4] / 255;
      const tc = bData[(ym * size + x) * 4] / 255;
      const tr = bData[(ym * size + xp) * 4] / 255;
      const ml = bData[(y * size + xm) * 4] / 255;
      const mr = bData[(y * size + xp) * 4] / 255;
      const bl = bData[(yp * size + xm) * 4] / 255;
      const bc = bData[(yp * size + x) * 4] / 255;
      const br = bData[(yp * size + xp) * 4] / 255;

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      nImg.data[idx] = Math.floor(((-dx * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor(((-dy * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor(((dz * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);

  return {
    albedo: configureTexture(aCanvas, true, 4, 4, maxAniso),
    normal: configureTexture(nCanvas, false, 4, 4, maxAniso),
    roughness: configureTexture(rCanvas, false, 4, 4, maxAniso),
    bump: configureTexture(bCanvas, false, 4, 4, maxAniso),
  };
}

function createBrushedSteelPbrSet(maxAniso: number) {
  const size = 256;
  const aCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  rCanvas.width = rCanvas.height = size;
  bCanvas.width = bCanvas.height = size;

  const aCtx = aCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rand = seededRand(822);

  aCtx.fillStyle = '#bcc6d0';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(76,76,76)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(138,138,138)';
  bCtx.fillRect(0, 0, size, size);

  // Subtle tempered-steel tonal bands & usage dulling
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 44;
    const g = aCtx.createRadialGradient(x, y, 1, x, y, rad);
    const cool = rand() > 0.35;
    g.addColorStop(0, cool ? 'rgba(130,142,156,0.18)' : 'rgba(148,136,120,0.15)');
    g.addColorStop(1, 'rgba(140,140,140,0)');
    aCtx.fillStyle = g;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const rv = 64 + Math.floor(rand() * 68);
    const rg = rCtx.createRadialGradient(x, y, 1, x, y, rad);
    rg.addColorStop(0, `rgba(${rv},${rv},${rv},0.36)`);
    rg.addColorStop(1, `rgba(${rv},${rv},${rv},0)`);
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine grindstone brushed streaks
  for (let i = 0; i < 460; i++) {
    const y = rand() * size;
    const bright = rand() > 0.5;
    aCtx.fillStyle = bright ? 'rgba(236,242,248,0.22)' : 'rgba(94,104,116,0.20)';
    aCtx.fillRect(0, y, size, 0.9 + rand() * 1.4);
    const rv = 52 + Math.floor(rand() * 72);
    rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.38)`;
    rCtx.fillRect(0, y, size, 1.4);
    const bv = bright ? 156 : 114;
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.34)`;
    bCtx.fillRect(0, y, size, 1.2);
  }

  // Cross-scratches & tiny hammer nicks from workshop use
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 28;
    const ang = (rand() - 0.5) * 1.4;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    aCtx.strokeStyle = rand() > 0.5 ? 'rgba(244,248,255,0.26)' : 'rgba(70,76,84,0.28)';
    aCtx.lineWidth = 0.8 + rand() * 0.9;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x2, y2);
    aCtx.stroke();

    bCtx.strokeStyle = 'rgba(84,84,84,0.5)';
    bCtx.lineWidth = 0.9;
    bCtx.beginPath();
    bCtx.moveTo(x, y);
    bCtx.lineTo(x2, y2);
    bCtx.stroke();
  }

  return {
    albedo: configureTexture(aCanvas, true, 1, 2, maxAniso),
    roughness: configureTexture(rCanvas, false, 1, 2, maxAniso),
    bump: configureTexture(bCanvas, false, 1, 2, maxAniso),
  };
}

function createBasaltWallPbrSet(maxAniso: number) {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  bCanvas.width = bCanvas.height = size;
  rCanvas.width = rCanvas.height = size;

  const aCtx = aCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const rand = seededRand(833);

  aCtx.fillStyle = '#252629';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#1d1d1d';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(230,230,230)';
  rCtx.fillRect(0, 0, size, size);

  const rows = 6;
  const cols = 4;
  const rH = size / rows;
  const cW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cW * 0.48);
    for (let c = -1; c <= cols; c++) {
      const x = c * cW + offset + 4;
      const y = r * rH + 4;
      const w = cW - 8;
      const h = rH - 8;
      const tone = 68 + Math.floor(rand() * 28);
      const warm = Math.floor(rand() * 10);
      aCtx.fillStyle = `rgb(${tone + warm}, ${tone + 4}, ${tone})`;
      aCtx.beginPath();
      aCtx.roundRect(x, y, w, h, 5);
      aCtx.fill();

      // Subtle mineral & soot mottling
      for (let m = 0; m < 16; m++) {
        const mx = x + 6 + rand() * Math.max(8, w - 12);
        const my = y + 6 + rand() * Math.max(8, h - 12);
        aCtx.fillStyle = rand() > 0.5 ? 'rgba(26, 26, 28, 0.24)' : 'rgba(134, 132, 126, 0.16)';
        aCtx.fillRect(mx, my, 4 + rand() * 12, 3 + rand() * 8);
      }

      aCtx.strokeStyle = 'rgba(165, 162, 154, 0.18)';
      aCtx.lineWidth = 2;
      aCtx.stroke();

      const bv = 165 + Math.floor(rand() * 62);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, w, h, 5);
      bCtx.fill();

      const rv = 178 + Math.floor(rand() * 48);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, w, h, 5);
      rCtx.fill();
    }
  }

  return {
    albedo: configureTexture(aCanvas, true, 4, 2, maxAniso),
    bump: configureTexture(bCanvas, false, 4, 2, maxAniso),
    roughness: configureTexture(rCanvas, false, 4, 2, maxAniso),
  };
}

function createIronFloorSlabPbrSet(maxAniso: number) {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  bCanvas.width = bCanvas.height = size;
  rCanvas.width = rCanvas.height = size;

  const aCtx = aCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const rand = seededRand(844);

  aCtx.fillStyle = '#312f2d';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#242424';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(225,225,225)';
  rCtx.fillRect(0, 0, size, size);

  const grid = 4;
  const cell = size / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const x = c * cell + 5;
      const y = r * cell + 5;
      const s = cell - 10;
      const base = 76 + Math.floor(rand() * 24);
      aCtx.fillStyle = `rgb(${base + 4}, ${base + 2}, ${base - 2})`;
      aCtx.beginPath();
      aCtx.roundRect(x, y, s, s, 6);
      aCtx.fill();

      for (let sp = 0; sp < 26; sp++) {
        const sx = x + 6 + rand() * (s - 12);
        const sy = y + 6 + rand() * (s - 12);
        aCtx.fillStyle = rand() > 0.5 ? 'rgba(30, 30, 32, 0.22)' : 'rgba(136, 132, 122, 0.16)';
        aCtx.fillRect(sx, sy, 3 + rand() * 10, 2 + rand() * 8);
      }

      aCtx.strokeStyle = 'rgba(175, 170, 158, 0.16)';
      aCtx.lineWidth = 2;
      aCtx.stroke();

      const bv = 175 + Math.floor(rand() * 48);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.beginPath();
      bCtx.roundRect(x, y, s, s, 6);
      bCtx.fill();

      const rv = 152 + Math.floor(rand() * 56);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.beginPath();
      rCtx.roundRect(x, y, s, s, 6);
      rCtx.fill();
    }
  }

  return {
    albedo: configureTexture(aCanvas, true, 6, 6, maxAniso),
    bump: configureTexture(bCanvas, false, 6, 6, maxAniso),
    roughness: configureTexture(rCanvas, false, 6, 6, maxAniso),
  };
}

function createCharredOakPbrSet(maxAniso: number) {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  bCanvas.width = bCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;
  const bCtx = bCanvas.getContext('2d')!;
  const rand = seededRand(855);

  aCtx.fillStyle = '#332014';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 110; i++) {
    const y = rand() * size;
    const tone = 38 + Math.floor(rand() * 34);
    aCtx.fillStyle = `rgba(${tone + 18}, ${tone + 6}, ${tone - 4}, 0.55)`;
    aCtx.fillRect(0, y, size, 2 + rand() * 5);
    const bv = 92 + Math.floor(rand() * 88);
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(0, y, size, 2 + rand() * 4);
  }

  return {
    albedo: configureTexture(aCanvas, true, 1.5, 1.5, maxAniso),
    bump: configureTexture(bCanvas, false, 1.5, 1.5, maxAniso),
  };
}

const REFERENCE_STONE_PHOTO_URL = '/assets/aistudio/cobblestone_floor_06_diff_4k_84f6f8e0.jpg';

function createMortarBedTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(901);

  ctx.fillStyle = '#6d6559';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 86 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgba(${v + 8}, ${v + 2}, ${v - 8}, 0.48)`;
    ctx.fillRect(x, y, 1.5 + rand() * 3.2, 1.5 + rand() * 3.2);
  }
  return configureTexture(canvas, true, 4, 4, maxAniso);
}

/**
 * Derives approximate Normal, Roughness, Bump, and Ambient Occlusion maps from the
 * reference stone photograph (not original photo-scanned PBR maps). Adds quarry micro-pitting,
 * subtle weathered tool scratches, matte-mineral roughness separation, and mortar crevice AO.
 */
function deriveStonePbrMaps(
  srcData: Uint8ClampedArray,
  dim: number,
  normalCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  aoCanvas: HTMLCanvasElement,
) {
  const nCtx = normalCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const aCtx = aoCanvas.getContext('2d')!;

  const nImg = nCtx.createImageData(dim, dim);
  const rImg = rCtx.createImageData(dim, dim);
  const bImg = bCtx.createImageData(dim, dim);
  const aImg = aCtx.createImageData(dim, dim);

  const heights = new Float32Array(dim * dim);
  const microWear = new Float32Array(dim * dim);
  const wearRand = seededRand(8821);

  // Subtle weathered stone tool scratches & aged chisel marks
  for (let s = 0; s < 120; s++) {
    const sx = wearRand() * dim;
    const sy = wearRand() * dim;
    const angle = wearRand() * Math.PI;
    const len = 18 + wearRand() * 64;
    const depth = 0.045 + wearRand() * 0.06;
    const steps = Math.ceil(len);
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    for (let k = 0; k < steps; k++) {
      const px = ((Math.round(sx + dx * k) % dim) + dim) % dim;
      const py = ((Math.round(sy + dy * k) % dim) + dim) % dim;
      const fade = Math.sin((k / steps) * Math.PI);
      const idx = py * dim + px;
      microWear[idx] = Math.max(microWear[idx], depth * fade);
    }
  }

  // Subtle quarry pores & weathered micro-cavities
  for (let pIdx = 0; pIdx < 280; pIdx++) {
    const cx = Math.floor(wearRand() * dim);
    const cy = Math.floor(wearRand() * dim);
    const rad = 1 + Math.floor(wearRand() * 3);
    const pitDepth = 0.06 + wearRand() * 0.085;
    for (let oy = -rad; oy <= rad; oy++) {
      for (let ox = -rad; ox <= rad; ox++) {
        const d = Math.hypot(ox, oy);
        if (d > rad + 0.35) continue;
        const px = ((cx + ox) % dim + dim) % dim;
        const py = ((cy + oy) % dim + dim) % dim;
        const falloff = 1 - d / (rad + 0.5);
        const idx = py * dim + px;
        microWear[idx] = Math.max(microWear[idx], pitDepth * falloff);
      }
    }
  }

  for (let i = 0; i < dim * dim; i++) {
    const p = i * 4;
    const r = srcData[p] / 255;
    const g = srcData[p + 1] / 255;
    const b = srcData[p + 2] / 255;
    const lum = r * 0.34 + g * 0.45 + b * 0.21;
    // Mortar joints in the reference photo are noticeably darker & browner than stone faces
    const warmth = r - b;
    const isMortar = lum < 0.265 || (lum < 0.31 && warmth > 0.055);
    const wear = microWear[i];
    const baseH = isMortar
      ? Math.max(0.04, lum * 0.52)
      : Math.min(1.0, 0.38 + lum * 0.68);
    const h = Math.max(0.02, baseH - wear * (isMortar ? 0.3 : 1.0));
    heights[i] = h;

    const bv = Math.round(h * 255);
    bImg.data[p] = bv;
    bImg.data[p + 1] = bv;
    bImg.data[p + 2] = bv;
    bImg.data[p + 3] = 255;

    // Matte-mineral roughness (never plastic): mortar ~0.96, cavities/scratches ~0.92, stone 0.72..0.88
    const stoneRough = Math.min(238, Math.round(226 - Math.min(0.62, lum) * 66 + wear * 210));
    const rough = isMortar ? 245 : Math.max(184, stoneRough);
    rImg.data[p] = rough;
    rImg.data[p + 1] = rough;
    rImg.data[p + 2] = rough;
    rImg.data[p + 3] = 255;

    // Approximate Ambient Occlusion derived from mortar troughs, stone relief depth & micro-cavities
    const aoNorm = isMortar
      ? 0.48 + lum * 0.55
      : Math.min(1.0, 0.78 + lum * 0.24 - wear * 1.45);
    const aoByte = Math.max(112, Math.min(255, Math.round(aoNorm * 255)));
    aImg.data[p] = aoByte;
    aImg.data[p + 1] = aoByte;
    aImg.data[p + 2] = aoByte;
    aImg.data[p + 3] = 255;
  }

  const strength = 4.15;
  for (let y = 0; y < dim; y++) {
    const ym1 = (y - 1 + dim) % dim;
    const yp1 = (y + 1) % dim;
    for (let x = 0; x < dim; x++) {
      const xm1 = (x - 1 + dim) % dim;
      const xp1 = (x + 1) % dim;

      const tl = heights[ym1 * dim + xm1];
      const t = heights[ym1 * dim + x];
      const tr = heights[ym1 * dim + xp1];
      const l = heights[y * dim + xm1];
      const r = heights[y * dim + xp1];
      const bl = heights[yp1 * dim + xm1];
      const b = heights[yp1 * dim + x];
      const br = heights[yp1 * dim + xp1];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const p = (y * dim + x) * 4;
      nImg.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  aCtx.putImageData(aImg, 0, 0);
}

function createReferenceStonePbrSet(
  maxAniso: number,
  fallbackStone: { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture },
  cobblePair: { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture },
  basaltPair: { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture },
) {
  const dim = 1024;
  const aCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const aoCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = dim;
  nCanvas.width = nCanvas.height = dim;
  rCanvas.width = rCanvas.height = dim;
  bCanvas.width = bCanvas.height = dim;
  aoCanvas.width = aoCanvas.height = dim;

  // Immediate procedural baseline so first render never waits for image decode
  const aCtx = aCanvas.getContext('2d', { willReadFrequently: true })!;
  aCtx.drawImage(fallbackStone.albedo.image as HTMLCanvasElement, 0, 0, dim, dim);
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.drawImage(fallbackStone.bump.image as HTMLCanvasElement, 0, 0, dim, dim);
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, dim, dim);
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(212,212,212)';
  rCtx.fillRect(0, 0, dim, dim);
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = 'rgb(236,236,236)';
  aoCtx.fillRect(0, 0, dim, dim);

  const realStoneAlbedo = configureTexture(aCanvas, true, 1, 1, maxAniso);
  const realStoneNormal = configureTexture(nCanvas, false, 1, 1, maxAniso);
  const realStoneRoughness = configureTexture(rCanvas, false, 1, 1, maxAniso);
  const realStoneBump = configureTexture(bCanvas, false, 1, 1, maxAniso);
  const realStoneAo = configureTexture(aoCanvas, false, 1, 1, maxAniso);

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      aCtx.drawImage(img, 0, 0, dim, dim);
      const srcPixels = aCtx.getImageData(0, 0, dim, dim).data;
      deriveStonePbrMaps(srcPixels, dim, nCanvas, rCanvas, bCanvas, aoCanvas);

      realStoneAlbedo.needsUpdate = true;
      realStoneNormal.needsUpdate = true;
      realStoneRoughness.needsUpdate = true;
      realStoneBump.needsUpdate = true;
      realStoneAo.needsUpdate = true;

      // Upgrade outdoor cobble street directly with the user's real 4K stone photograph
      const cImg = cobblePair.albedo.image as HTMLCanvasElement;
      const cCtx = cImg.getContext('2d');
      if (cCtx) {
        cCtx.drawImage(aCanvas, 0, 0, cImg.width, cImg.height);
        // Subtle sunlit warm outdoor lift matching courtyard atmosphere
        cCtx.fillStyle = 'rgba(210, 192, 162, 0.14)';
        cCtx.fillRect(0, 0, cImg.width, cImg.height);
        cobblePair.albedo.needsUpdate = true;
      }
      const cbImg = cobblePair.bump.image as HTMLCanvasElement;
      const cbCtx = cbImg.getContext('2d');
      if (cbCtx) {
        cbCtx.drawImage(bCanvas, 0, 0, cbImg.width, cbImg.height);
        cobblePair.bump.needsUpdate = true;
      }

      // Infuse Tier 3 basalt wall & hearth texture with the authentic stone grain from the photo
      const bwImg = basaltPair.albedo.image as HTMLCanvasElement;
      const bwCtx = bwImg.getContext('2d');
      if (bwCtx) {
        bwCtx.drawImage(aCanvas, 0, 0, bwImg.width, bwImg.height);
        // Subtle cool basalt glaze so iron equipment contrasts cleanly while preserving stone grain
        bwCtx.fillStyle = 'rgba(26, 28, 34, 0.24)';
        bwCtx.fillRect(0, 0, bwImg.width, bwImg.height);
        basaltPair.albedo.needsUpdate = true;
      }
      const bwbImg = basaltPair.bump.image as HTMLCanvasElement;
      const bwbCtx = bwbImg.getContext('2d');
      if (bwbCtx) {
        bwbCtx.drawImage(bCanvas, 0, 0, bwbImg.width, bwbImg.height);
        basaltPair.bump.needsUpdate = true;
      }
      const bwrImg = basaltPair.roughness.image as HTMLCanvasElement;
      const bwrCtx = bwrImg.getContext('2d');
      if (bwrCtx) {
        bwrCtx.drawImage(rCanvas, 0, 0, bwrImg.width, bwrImg.height);
        basaltPair.roughness.needsUpdate = true;
      }
    };
    img.src = REFERENCE_STONE_PHOTO_URL;
  }

  return {
    albedo: realStoneAlbedo,
    normal: realStoneNormal,
    roughness: realStoneRoughness,
    bump: realStoneBump,
    ao: realStoneAo,
  };
}

const REFERENCE_WOOD_PHOTO_URL = '/assets/aistudio/wood_shutter_diff_4k_aba6adb5.jpg';

function deriveWoodNormalRoughnessBump(
  srcData: Uint8ClampedArray,
  dim: number,
  normalCanvas: HTMLCanvasElement,
  roughCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  aoCanvas: HTMLCanvasElement,
) {
  const nCtx = normalCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const aoCtx = aoCanvas.getContext('2d')!;

  const nImg = nCtx.createImageData(dim, dim);
  const rImg = rCtx.createImageData(dim, dim);
  const bImg = bCtx.createImageData(dim, dim);
  const aoImg = aoCtx.createImageData(dim, dim);

  const heights = new Float32Array(dim * dim);
  const microScratch = new Float32Array(dim * dim);
  const scratchRand = seededRand(4419);

  // Bake ultra-fine organic surface scratches & workshop wear gouges across the 4K timber map
  for (let s = 0; s < 140; s++) {
    const sx = scratchRand() * dim;
    const sy = scratchRand() * dim;
    const len = 16 + scratchRand() * 78;
    const ang = (scratchRand() < 0.72 ? Math.PI * 0.5 : 0) + (scratchRand() - 0.5) * 0.42;
    const depth = 0.05 + scratchRand() * 0.09;
    const steps = Math.ceil(len);
    for (let k = 0; k <= steps; k++) {
      const px = Math.floor((sx + Math.cos(ang) * k + dim) % dim);
      const py = Math.floor((sy + Math.sin(ang) * k + dim) % dim);
      const fade = Math.sin((k / Math.max(1, steps)) * Math.PI);
      const idx = py * dim + px;
      microScratch[idx] = Math.max(microScratch[idx], depth * fade);
    }
  }

  for (let i = 0; i < dim * dim; i++) {
    const p = i * 4;
    const r = srcData[p] / 255;
    const g = srcData[p + 1] / 255;
    const b = srcData[p + 2] / 255;
    const lum = r * 0.36 + g * 0.48 + b * 0.16;
    const warmth = Math.max(0, r - b);

    // Detect deep vertical plank seams, dark knots, open grain pores vs raised worn heartwood ridges
    const isDeepCrackOrSeam = lum < 0.155;
    const isDarkKnotOrPore = lum >= 0.155 && lum < 0.255;
    const isNailHead = Math.abs(r - b) < 0.045 && lum > 0.36 && lum < 0.56;

    const baseH = isDeepCrackOrSeam
      ? Math.max(0.04, lum * 0.52)
      : isNailHead
        ? 0.86
        : isDarkKnotOrPore
          ? 0.22 + (lum - 0.155) * 1.65
          : Math.min(1.0, 0.36 + lum * 1.08 + warmth * 0.14);
    const h = Math.max(0.03, baseH - microScratch[i]);
    heights[i] = h;

    const bv = Math.round(h * 255);
    bImg.data[p] = bv;
    bImg.data[p + 1] = bv;
    bImg.data[p + 2] = bv;
    bImg.data[p + 3] = 255;

    // Physically grounded aged timber roughness:
    // Deep cracks/seams (~0.96 matte), pores/knots (~0.88), worn heartwood ridges (~0.62-0.76 soft satin sheen), fine scratches slightly rougher
    const scratchRoughBoost = microScratch[i] * 145;
    const rough = isDeepCrackOrSeam
      ? 246
      : isNailHead
        ? 142
        : isDarkKnotOrPore
          ? Math.round(THREE.MathUtils.clamp(228 - lum * 40 + scratchRoughBoost, 206, 242))
          : Math.round(THREE.MathUtils.clamp(218 - lum * 112 - warmth * 22 + scratchRoughBoost, 152, 232));
    rImg.data[p] = rough;
    rImg.data[p + 1] = rough;
    rImg.data[p + 2] = rough;
    rImg.data[p + 3] = 255;

    // Approximate Ambient Occlusion: deep plank seams & knots occluded, raised heartwood bright
    const aoVal = isDeepCrackOrSeam
      ? Math.round(92 + lum * 280)
      : isDarkKnotOrPore
        ? Math.round(168 + (lum - 0.155) * 420)
        : Math.round(THREE.MathUtils.clamp(218 + h * 36 - microScratch[i] * 130, 185, 255));
    aoImg.data[p] = aoVal;
    aoImg.data[p + 1] = aoVal;
    aoImg.data[p + 2] = aoVal;
    aoImg.data[p + 3] = 255;
  }

  // Emphasize horizontal normal gradient (dx) across longitudinal vertical wood fibers so grain relief pops realistically
  const strengthX = 3.55;
  const strengthY = 2.65;
  for (let y = 0; y < dim; y++) {
    const ym1 = (y - 1 + dim) % dim;
    const yp1 = (y + 1) % dim;
    for (let x = 0; x < dim; x++) {
      const xm1 = (x - 1 + dim) % dim;
      const xp1 = (x + 1) % dim;

      const tl = heights[ym1 * dim + xm1];
      const t = heights[ym1 * dim + x];
      const tr = heights[ym1 * dim + xp1];
      const l = heights[y * dim + xm1];
      const r = heights[y * dim + xp1];
      const bl = heights[yp1 * dim + xm1];
      const b = heights[yp1 * dim + x];
      const br = heights[yp1 * dim + xp1];

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strengthX;
      let ny = -dy * strengthY;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const p = (y * dim + x) * 4;
      nImg.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;
    }
  }

  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);
}

function createReferenceWoodPbrSet(
  maxAniso: number,
  woodPair: { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture },
  woodFloorPair: { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture },
  woodWallTex: THREE.CanvasTexture,
  charredOakPair: { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture },
) {
  const dim = 1024;
  const aCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const aoCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = dim;
  nCanvas.width = nCanvas.height = dim;
  rCanvas.width = rCanvas.height = dim;
  bCanvas.width = bCanvas.height = dim;
  aoCanvas.width = aoCanvas.height = dim;

  const aCtx = aCanvas.getContext('2d', { willReadFrequently: true })!;
  aCtx.drawImage(woodWallTex.image as HTMLCanvasElement, 0, 0, dim, dim);
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.drawImage(woodPair.bump.image as HTMLCanvasElement, 0, 0, dim, dim);
  const nCtx = nCanvas.getContext('2d')!;
  nCtx.fillStyle = 'rgb(128,128,255)';
  nCtx.fillRect(0, 0, dim, dim);
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = 'rgb(208,208,208)';
  rCtx.fillRect(0, 0, dim, dim);
  const aoCtx = aoCanvas.getContext('2d')!;
  aoCtx.fillStyle = 'rgb(235,235,235)';
  aoCtx.fillRect(0, 0, dim, dim);

  const realWoodAlbedo = configureTexture(aCanvas, true, 1, 1, maxAniso);
  const realWoodNormal = configureTexture(nCanvas, false, 1, 1, maxAniso);
  const realWoodRoughness = configureTexture(rCanvas, false, 1, 1, maxAniso);
  const realWoodBump = configureTexture(bCanvas, false, 1, 1, maxAniso);
  const realWoodAo = configureTexture(aoCanvas, false, 1, 1, maxAniso);

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      aCtx.drawImage(img, 0, 0, dim, dim);
      const srcPixels = aCtx.getImageData(0, 0, dim, dim).data;
      deriveWoodNormalRoughnessBump(srcPixels, dim, nCanvas, rCanvas, bCanvas, aoCanvas);

      realWoodAlbedo.needsUpdate = true;
      realWoodNormal.needsUpdate = true;
      realWoodRoughness.needsUpdate = true;
      realWoodBump.needsUpdate = true;
      realWoodAo.needsUpdate = true;

      // Upgrade general wood & furniture texture with the real 4K wood photograph
      const wImg = woodPair.albedo.image as HTMLCanvasElement;
      const wCtx = wImg.getContext('2d');
      if (wCtx) {
        wCtx.save();
        wCtx.translate(wImg.width / 2, wImg.height / 2);
        wCtx.rotate(Math.PI / 2);
        wCtx.drawImage(aCanvas, -wImg.height / 2, -wImg.width / 2, wImg.height, wImg.width);
        wCtx.restore();
        woodPair.albedo.needsUpdate = true;
      }
      const wbImg = woodPair.bump.image as HTMLCanvasElement;
      const wbCtx = wbImg.getContext('2d');
      if (wbCtx) {
        wbCtx.save();
        wbCtx.translate(wbImg.width / 2, wbImg.height / 2);
        wbCtx.rotate(Math.PI / 2);
        wbCtx.drawImage(bCanvas, -wbImg.height / 2, -wbImg.width / 2, wbImg.height, wbImg.width);
        wbCtx.restore();
        woodPair.bump.needsUpdate = true;
      }

      // Upgrade wood floors (rotated horizontally with warm aged wear)
      const wfImg = woodFloorPair.albedo.image as HTMLCanvasElement;
      const wfCtx = wfImg.getContext('2d');
      if (wfCtx) {
        wfCtx.save();
        wfCtx.translate(wfImg.width / 2, wfImg.height / 2);
        wfCtx.rotate(Math.PI / 2);
        wfCtx.drawImage(aCanvas, -wfImg.height / 2, -wfImg.width / 2, wfImg.height, wfImg.width);
        wfCtx.restore();
        woodFloorPair.albedo.needsUpdate = true;
      }
      const wfbImg = woodFloorPair.bump.image as HTMLCanvasElement;
      const wfbCtx = wfbImg.getContext('2d');
      if (wfbCtx) {
        wfbCtx.save();
        wfbCtx.translate(wfbImg.width / 2, wfbImg.height / 2);
        wfbCtx.rotate(Math.PI / 2);
        wfbCtx.drawImage(bCanvas, -wfbImg.height / 2, -wfbImg.width / 2, wfbImg.height, wfbImg.width);
        wfbCtx.restore();
        woodFloorPair.bump.needsUpdate = true;
      }

      // Upgrade vertical timber walls (Tier 1) directly
      const wwImg = woodWallTex.image as HTMLCanvasElement;
      const wwCtx = wwImg.getContext('2d');
      if (wwCtx) {
        wwCtx.drawImage(aCanvas, 0, 0, wwImg.width, wwImg.height);
        woodWallTex.needsUpdate = true;
      }

      // Upgrade charred oak timbers (Tier 3 trusses, anvil stumps, barrels) preserving dark smoked patina + real grain
      const coImg = charredOakPair.albedo.image as HTMLCanvasElement;
      const coCtx = coImg.getContext('2d');
      if (coCtx) {
        coCtx.drawImage(aCanvas, 0, 0, coImg.width, coImg.height);
        coCtx.fillStyle = 'rgba(26, 16, 10, 0.36)';
        coCtx.fillRect(0, 0, coImg.width, coImg.height);
        charredOakPair.albedo.needsUpdate = true;
      }
      const cobImg = charredOakPair.bump.image as HTMLCanvasElement;
      const cobCtx = cobImg.getContext('2d');
      if (cobCtx) {
        cobCtx.drawImage(bCanvas, 0, 0, cobImg.width, cobImg.height);
        charredOakPair.bump.needsUpdate = true;
      }
    };
    img.src = REFERENCE_WOOD_PHOTO_URL;
  }

  return {
    albedo: realWoodAlbedo,
    normal: realWoodNormal,
    roughness: realWoodRoughness,
    bump: realWoodBump,
    ao: realWoodAo,
  };
}

const REFERENCE_BRICK_PHOTO_URL = '/assets/aistudio/stacked_brick_wall_diff_4k_4368688c.jpg';

/**
 * Derives approximate Normal, Roughness, Bump, and Ambient Occlusion maps from the
 * attached 4K red-brick diffuse photograph (stacked_brick_wall_diff_4k_4368688c.jpg).
 */
function deriveBrickPbrMaps(
  albedoCanvas: HTMLCanvasElement,
  normalCanvas: HTMLCanvasElement,
  roughnessCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  aoCanvas: HTMLCanvasElement,
) {
  const w = albedoCanvas.width;
  const h = albedoCanvas.height;
  const aCtx = albedoCanvas.getContext('2d', { willReadFrequently: true })!;
  const nCtx = normalCanvas.getContext('2d')!;
  const rCtx = roughnessCanvas.getContext('2d')!;
  const bCtx = bumpCanvas.getContext('2d')!;
  const aoCtx = aoCanvas.getContext('2d')!;

  const src = aCtx.getImageData(0, 0, w, h).data;
  const heightMap = new Float32Array(w * h);
  const rImg = rCtx.createImageData(w, h);
  const bImg = bCtx.createImageData(w, h);
  const aoImg = aoCtx.createImageData(w, h);

  // Extract clay brick relief: deep recessed mortar seams vs porous hand-fired clay faces
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const r = src[idx] / 255;
    const g = src[idx + 1] / 255;
    const b = src[idx + 2] / 255;
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    // Red-clay warmth separates brick faces from shadowed neutral mortar joints
    const warmth = Math.max(0, r - (g * 0.55 + b * 0.45));
    const isMortar = lum < 0.21 || (lum < 0.27 && warmth < 0.055);

    const mortarDrop = isMortar
      ? Math.max(0.04, lum * 1.1)
      : Math.min(1.0, 0.46 + lum * 0.58 + warmth * 0.36);
    heightMap[i] = mortarDrop;

    // Matte kiln-fired clay (~0.78-0.92) and rougher recessed mortar (~0.95-0.99)
    const roughVal = isMortar
      ? 248 - Math.floor(lum * 20)
      : Math.max(196, Math.min(240, Math.floor(236 - lum * 36 - warmth * 24)));
    rImg.data[idx] = roughVal;
    rImg.data[idx + 1] = roughVal;
    rImg.data[idx + 2] = roughVal;
    rImg.data[idx + 3] = 255;

    const bumpVal = Math.max(0, Math.min(255, Math.floor(mortarDrop * 255)));
    bImg.data[idx] = bumpVal;
    bImg.data[idx + 1] = bumpVal;
    bImg.data[idx + 2] = bumpVal;
    bImg.data[idx + 3] = 255;

    // Approximate AO: darker in mortar trenches & clay pores, bright on proud kiln faces
    const aoVal = isMortar
      ? Math.max(92, Math.min(168, Math.floor(96 + lum * 280)))
      : Math.max(176, Math.min(255, Math.floor(172 + mortarDrop * 86)));
    aoImg.data[idx] = aoVal;
    aoImg.data[idx + 1] = aoVal;
    aoImg.data[idx + 2] = aoVal;
    aoImg.data[idx + 3] = 255;
  }

  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  aoCtx.putImageData(aoImg, 0, 0);

  // Sobel tangent-space Normal map from brick heightfield
  const nImg = nCtx.createImageData(w, h);
  const strength = 2.9;
  for (let y = 0; y < h; y++) {
    const ym = (y - 1 + h) % h;
    const yp = (y + 1) % h;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;

      const tl = heightMap[ym * w + xm];
      const tc = heightMap[ym * w + x];
      const tr = heightMap[ym * w + xp];
      const ml = heightMap[y * w + xm];
      const mr = heightMap[y * w + xp];
      const bl = heightMap[yp * w + xm];
      const bc = heightMap[yp * w + x];
      const br = heightMap[yp * w + xp];

      const dx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength;
      const dy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * w + x) * 4;
      nImg.data[idx] = Math.floor(((-dx * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 1] = Math.floor(((-dy * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 2] = Math.floor(((dz * invLen) * 0.5 + 0.5) * 255);
      nImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
}

function createReferenceBrickPbrSet(maxAniso: number) {
  const size = 1024;
  const aCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  const bCanvas = document.createElement('canvas');
  const aoCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  nCanvas.width = nCanvas.height = size;
  rCanvas.width = rCanvas.height = size;
  bCanvas.width = bCanvas.height = size;
  aoCanvas.width = aoCanvas.height = size;

  // Immediate warm stacked-brick procedural fallback until the 4K photograph decodes
  const aCtx = aCanvas.getContext('2d')!;
  const rand = seededRand(8842);
  aCtx.fillStyle = '#33251e';
  aCtx.fillRect(0, 0, size, size);

  const brickPalette = [
    '#9a4d32',
    '#8b432b',
    '#a65a3a',
    '#7c3d28',
    '#945238',
    '#824a34',
    '#a36345',
    '#743e2d',
  ];
  const rows = 20;
  const cols = 12;
  const rowH = size / rows;
  const colW = size / cols;
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 === 1 ? colW * 0.48 : 0;
    for (let col = -1; col <= cols; col++) {
      const bx = col * colW + offset + (rand() - 0.5) * 3;
      const by = row * rowH + (rand() - 0.5) * 2;
      const bw = colW - 4.5;
      const bh = rowH - 4.2;
      aCtx.fillStyle = brickPalette[Math.floor(rand() * brickPalette.length)];
      aCtx.fillRect(bx, by, bw, bh);
      // Kiln mottling & mineral dust
      aCtx.fillStyle = rand() > 0.5 ? 'rgba(218, 178, 148, 0.14)' : 'rgba(38, 22, 16, 0.18)';
      aCtx.fillRect(bx + 2, by + 2, bw - 4, bh * (0.3 + rand() * 0.4));
    }
  }

  deriveBrickPbrMaps(aCanvas, nCanvas, rCanvas, bCanvas, aoCanvas);

  const realBrickAlbedo = configureTexture(aCanvas, true, 1, 1, maxAniso);
  const realBrickNormal = configureTexture(nCanvas, false, 1, 1, maxAniso);
  const realBrickRoughness = configureTexture(rCanvas, false, 1, 1, maxAniso);
  const realBrickBump = configureTexture(bCanvas, false, 1, 1, maxAniso);
  const realBrickAo = configureTexture(aoCanvas, false, 1, 1, maxAniso);

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      aCtx.clearRect(0, 0, size, size);
      aCtx.drawImage(img, 0, 0, size, size);
      deriveBrickPbrMaps(aCanvas, nCanvas, rCanvas, bCanvas, aoCanvas);
      realBrickAlbedo.needsUpdate = true;
      realBrickNormal.needsUpdate = true;
      realBrickRoughness.needsUpdate = true;
      realBrickBump.needsUpdate = true;
      realBrickAo.needsUpdate = true;
    };
    img.src = REFERENCE_BRICK_PHOTO_URL;
  }

  return {
    albedo: realBrickAlbedo,
    normal: realBrickNormal,
    roughness: realBrickRoughness,
    bump: realBrickBump,
    ao: realBrickAo,
  };
}

// Procedural Woven Medieval Linen / Wool Fabric PBR Set (compact 256x256, shared across all characters & rugs)
function createWovenFabricPbrSet(maxAniso: number) {
  const size = 256;
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  nCanvas.width = nCanvas.height = size;
  rCanvas.width = rCanvas.height = size;
  const nCtx = nCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;

  const heights = new Float32Array(size * size);
  const rand = seededRand(7123);
  const rImg = rCtx.createImageData(size, size);
  const nImg = nCtx.createImageData(size, size);

  const threadPitch = 4; // fine medieval linen/wool cross-weave
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tx = Math.floor(x / threadPitch);
      const ty = Math.floor(y / threadPitch);
      const fx = (x % threadPitch) / threadPitch;
      const fy = (y % threadPitch) / threadPitch;
      const warpOnTop = (tx + ty) % 2 === 0;
      const warpArch = Math.sin(fx * Math.PI) * (0.72 + 0.28 * Math.sin(fy * Math.PI));
      const weftArch = Math.sin(fy * Math.PI) * (0.72 + 0.28 * Math.sin(fx * Math.PI));
      const fiberJitter = (rand() - 0.5) * 0.14;
      const h = THREE.MathUtils.clamp((warpOnTop ? warpArch * 0.78 + 0.22 : weftArch * 0.72 + 0.16) + fiberJitter, 0, 1);
      heights[y * size + x] = h;

      const p = (y * size + x) * 4;
      // Matte organic textile roughness (0.78..0.95)
      const rv = Math.round(THREE.MathUtils.clamp(242 - h * 44 + (rand() - 0.5) * 10, 196, 246));
      rImg.data[p] = rv;
      rImg.data[p + 1] = rv;
      rImg.data[p + 2] = rv;
      rImg.data[p + 3] = 255;
    }
  }

  const strength = 1.65;
  for (let y = 0; y < size; y++) {
    const ym1 = (y - 1 + size) % size;
    const yp1 = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm1 = (x - 1 + size) % size;
      const xp1 = (x + 1) % size;
      const dx = heights[y * size + xp1] - heights[y * size + xm1];
      const dy = heights[yp1 * size + x] - heights[ym1 * size + x];
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    normal: configureTexture(nCanvas, false, 4, 4, maxAniso),
    roughness: configureTexture(rCanvas, false, 4, 4, maxAniso),
  };
}

// Procedural Pebbled Aged Leather PBR Set (compact 256x256, shared across boots, aprons, belts, gloves & weapon grips)
function createAgedLeatherPbrSet(maxAniso: number) {
  const size = 256;
  const aCanvas = document.createElement('canvas');
  const nCanvas = document.createElement('canvas');
  const rCanvas = document.createElement('canvas');
  aCanvas.width = aCanvas.height = size;
  nCanvas.width = nCanvas.height = size;
  rCanvas.width = rCanvas.height = size;

  const aCtx = aCanvas.getContext('2d')!;
  const nCtx = nCanvas.getContext('2d')!;
  const rCtx = rCanvas.getContext('2d')!;
  const rand = seededRand(8417);

  // Neutral-warm leather base so material tint controls dark/warm hide hue cleanly
  aCtx.fillStyle = '#d2c2b2';
  aCtx.fillRect(0, 0, size, size);

  // Organic pebbled hide cells & warm burnished highlights
  const heights = new Float32Array(size * size);
  heights.fill(0.56);
  for (let c = 0; c < 420; c++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 2.6 + rand() * 5.2;
    const peak = 0.2 + rand() * 0.22;
    const rCeil = Math.ceil(rad);
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const d = Math.hypot(dx, dy) / rad;
        if (d >= 1) continue;
        const px = (Math.floor(cx) + dx + size) % size;
        const py = (Math.floor(cy) + dy + size) % size;
        const dome = (1 - d * d) * peak;
        heights[py * size + px] = Math.min(1, heights[py * size + px] + dome);
      }
    }
    const shade = rand() > 0.5 ? 'rgba(232,216,198,0.12)' : 'rgba(110,82,60,0.14)';
    aCtx.fillStyle = shade;
    aCtx.beginPath();
    aCtx.arc(cx, cy, rad * 0.85, 0, Math.PI * 2);
    aCtx.fill();
  }

  // Subtle leather flex creases & wear scratches
  aCtx.lineCap = 'round';
  for (let s = 0; s < 38; s++) {
    const x0 = rand() * size;
    const y0 = rand() * size;
    const len = 18 + rand() * 54;
    const ang = rand() * Math.PI * 2;
    const steps = Math.ceil(len);
    for (let k = 0; k <= steps; k++) {
      const px = (Math.floor(x0 + Math.cos(ang) * k) + size) % size;
      const py = (Math.floor(y0 + Math.sin(ang) * k) + size) % size;
      heights[py * size + px] = Math.max(0.12, heights[py * size + px] - 0.2);
    }
    aCtx.strokeStyle = 'rgba(78,52,36,0.22)';
    aCtx.lineWidth = 1.1;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.lineTo(x0 + Math.cos(ang) * len, y0 + Math.sin(ang) * len);
    aCtx.stroke();
  }

  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const strength = 1.9;
  for (let y = 0; y < size; y++) {
    const ym1 = (y - 1 + size) % size;
    const yp1 = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm1 = (x - 1 + size) % size;
      const xp1 = (x + 1) % size;
      const h = heights[y * size + x];
      const dx = heights[y * size + xp1] - heights[y * size + xm1];
      const dy = heights[yp1 * size + x] - heights[ym1 * size + x];
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const inv = 1 / Math.hypot(nx, ny, nz);
      nx *= inv;
      ny *= inv;
      nz *= inv;
      const p = (y * size + x) * 4;
      nImg.data[p] = Math.round((nx * 0.5 + 0.5) * 255);
      nImg.data[p + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nImg.data[p + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nImg.data[p + 3] = 255;

      // Burnished leather peaks (~0.56 satin) vs matte pores & creases (~0.84)
      const rv = Math.round(THREE.MathUtils.clamp(228 - h * 84 + (rand() - 0.5) * 8, 142, 224));
      rImg.data[p] = rv;
      rImg.data[p + 1] = rv;
      rImg.data[p + 2] = rv;
      rImg.data[p + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  return {
    albedo: configureTexture(aCanvas, true, 3, 3, maxAniso),
    normal: configureTexture(nCanvas, false, 3, 3, maxAniso),
    roughness: configureTexture(rCanvas, false, 3, 3, maxAniso),
  };
}

export function createShopTextures(maxAniso: number): MaterialTextureSet {
  const floor = createStoneTilePair(maxAniso);
  const woodFloor = createWoodFloorPair(maxAniso);
  const cobble = createCobblePair(maxAniso);
  const wood = createWoodPair(maxAniso);
  const wall = createWallMasonryPair(maxAniso);
  const woodWall = createWoodWallTexture(maxAniso);
  const forgedIron = createForgedIronPbrSet(maxAniso);
  const brushedSteel = createBrushedSteelPbrSet(maxAniso);
  const basaltWall = createBasaltWallPbrSet(maxAniso);
  const ironFloorSlab = createIronFloorSlabPbrSet(maxAniso);
  const charredOak = createCharredOakPbrSet(maxAniso);
  const mortarBedAlbedo = createMortarBedTexture(maxAniso);
  const realStone = createReferenceStonePbrSet(maxAniso, wall, cobble, basaltWall);
  const realWood = createReferenceWoodPbrSet(maxAniso, wood, woodFloor, woodWall, charredOak);
  const realBrick = createReferenceBrickPbrSet(maxAniso);
  const fabric = createWovenFabricPbrSet(maxAniso);
  const leather = createAgedLeatherPbrSet(maxAniso);

  return {
    floorAlbedo: floor.albedo,
    floorBump: floor.bump,
    woodFloorAlbedo: woodFloor.albedo,
    woodFloorBump: woodFloor.bump,
    cobbleAlbedo: cobble.albedo,
    cobbleBump: cobble.bump,
    woodAlbedo: wood.albedo,
    woodBump: wood.bump,
    woodWallAlbedo: woodWall,
    wallAlbedo: wall.albedo,
    wallBump: wall.bump,
    stoneReliefAlbedo: createStoneDragonBotanicalRelief(maxAniso),
    stoneRackTrimAlbedo: createStoneRackSideTrim(maxAniso),
    chiseledStoneAlbedo: createChiseledStoneTexture(maxAniso),
    cobwebAlpha: createCobwebTexture(),
    shadowDisc: createShadowDiscTexture(),
    forgedIronAlbedo: forgedIron.albedo,
    forgedIronNormal: forgedIron.normal,
    forgedIronRoughness: forgedIron.roughness,
    forgedIronBump: forgedIron.bump,
    brushedSteelAlbedo: brushedSteel.albedo,
    brushedSteelRoughness: brushedSteel.roughness,
    brushedSteelBump: brushedSteel.bump,
    basaltWallAlbedo: basaltWall.albedo,
    basaltWallBump: basaltWall.bump,
    basaltWallRoughness: basaltWall.roughness,
    ironFloorSlabAlbedo: ironFloorSlab.albedo,
    ironFloorSlabBump: ironFloorSlab.bump,
    ironFloorSlabRoughness: ironFloorSlab.roughness,
    charredOakAlbedo: charredOak.albedo,
    charredOakBump: charredOak.bump,
    realStoneAlbedo: realStone.albedo,
    realStoneNormal: realStone.normal,
    realStoneRoughness: realStone.roughness,
    realStoneBump: realStone.bump,
    realStoneAo: realStone.ao,
    mortarBedAlbedo,
    realWoodAlbedo: realWood.albedo,
    realWoodNormal: realWood.normal,
    realWoodRoughness: realWood.roughness,
    realWoodBump: realWood.bump,
    realWoodAo: realWood.ao,
    realBrickAlbedo: realBrick.albedo,
    realBrickNormal: realBrick.normal,
    realBrickRoughness: realBrick.roughness,
    realBrickBump: realBrick.bump,
    realBrickAo: realBrick.ao,
    fabricNormal: fabric.normal,
    fabricRoughness: fabric.roughness,
    leatherAlbedo: leather.albedo,
    leatherNormal: leather.normal,
    leatherRoughness: leather.roughness,
  };
}

export function disposeShopTextures(set: MaterialTextureSet) {
  Object.values(set).forEach((tex) => tex.dispose());
}
