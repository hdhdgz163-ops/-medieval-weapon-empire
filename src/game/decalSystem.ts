import * as THREE from 'three';

export type FloorDecalKind =
  | 'ash_smudge'      // 0: Soft forge ash & soot halo
  | 'light_scorch'    // 1: Faint irregular heat-charred smudge
  | 'drag_scratches'  // 2: Fine directional iron/crate drag scratches
  | 'foot_wear'       // 3: Soft foot-traffic & grit patina
  | 'spark_flecks'    // 4: Scattered tiny cooled spark / slag specks
  | 'wood_stain'      // 5: Dark oil, resin & damp wood wear blotch
  | 'anvil_dust'      // 6: Iron-filing & soot ring around work stumps
  | 'crevice_grit'    // 7: Subtle accumulated hearth/threshold dust
  | 'corner_dust'     // 8: Soft accumulated dust & cobweb-grit wedge for room/plinth corners
  | 'wall_soot'       // 9: Upward-feathered smoke & thermal soot plume for vertical walls/chimneys/torches
  | 'table_wear'      // 10: Subtle tabletop nicks, tool abrasion & coin/oil patina for counters & benches
  | 'coal_dust';      // 11: Fine crushed charcoal & hearth cinder powder halo

export interface FloorDecalPlacement {
  kind: FloorDecalKind;
  x: number;
  z: number;
  y?: number;
  scaleX: number;
  scaleZ: number;
  rotY: number;
  /** RGB multiplier (kept natural & subtle so underlying stone/wood grain shines through) */
  tint?: number;
  /** Controls intensity via color darkening / alpha-friendly tint */
  strength?: number;
}

export type SurfaceFacing = 'floor' | 'north' | 'south' | 'east' | 'west';

export interface SurfaceDecalPlacement {
  kind: FloorDecalKind;
  x: number;
  y: number;
  z: number;
  /** Surface normal orientation so decals adhere cleanly to walls, tabletops, plinths, and corners */
  facing: SurfaceFacing;
  /** Width along the surface tangent X */
  scaleU: number;
  /** Height/length along the surface tangent V */
  scaleV: number;
  /** In-plane twist around surface normal (radians) */
  roll?: number;
  tint?: number;
  strength?: number;
}

export interface RoomCornerSpec {
  x: number;
  z: number;
  /** Corner interior diagonal yaw pointing from the corner into the room */
  inwardYaw: number;
  scale?: number;
  tint?: number;
}

export interface WallTorchSootSpec {
  x: number;
  y: number;
  z: number;
  facing: Exclude<SurfaceFacing, 'floor'>;
  scaleU?: number;
  scaleV?: number;
  strength?: number;
}

const ATLAS_COLS = 4;
const ATLAS_ROWS = 3;
const KIND_COUNT = 12;

const KIND_INDEX: Record<FloorDecalKind, number> = {
  ash_smudge: 0,
  light_scorch: 1,
  drag_scratches: 2,
  foot_wear: 3,
  spark_flecks: 4,
  wood_stain: 5,
  anvil_dust: 6,
  crevice_grit: 7,
  corner_dust: 8,
  wall_soot: 9,
  table_wear: 10,
  coal_dust: 11,
};

function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Pure Euler rotation helper aligning a XZ-plane decal quad (default normal +Y)
 * flush onto floor or vertical wall faces (north = +Z inward, south = -Z inward,
 * east = -X inward, west = +X inward) plus optional in-plane roll.
 */
export function computeSurfaceDecalEuler(
  facing: SurfaceFacing,
  roll = 0,
): { rx: number; ry: number; rz: number; order: THREE.EulerOrder } {
  // Base tile geometry lies in XZ with normal +Y and plume top along -Z.
  // Using 'YZX' order (R = Ry * Rz * Rx):
  //   1) Rx(+PI/2) tilts normal +Y -> +Z and plume top -Z -> +Y (world up)
  //   2) Rz(roll) applies in-plane twist around the wall normal
  //   3) Ry(yaw) rotates around world +Y to face north (+Z), west (+X), south (-Z), or east (-X)
  switch (facing) {
    case 'floor':
      return { rx: 0, ry: roll, rz: 0, order: 'YZX' };
    case 'north': // Back wall at -Z, face normal points +Z into shop
      return { rx: Math.PI / 2, ry: 0, rz: roll, order: 'YZX' };
    case 'south': // Front wall at +Z, face normal points -Z into shop
      return { rx: Math.PI / 2, ry: Math.PI, rz: roll, order: 'YZX' };
    case 'west': // Left wall at -X, face normal points +X into shop
      return { rx: Math.PI / 2, ry: Math.PI / 2, rz: roll, order: 'YZX' };
    case 'east': // Right wall at +X, face normal points -X into shop
      return { rx: Math.PI / 2, ry: -Math.PI / 2, rz: roll, order: 'YZX' };
  }
}

/**
 * Pure generator for organic, non-repetitive corner dust & crevice grit decals
 * placed cleanly in interior room corners.
 */
export function generateCornerDustPlacements(
  corners: RoomCornerSpec[],
  opts: { seed: number; floorY: number; defaultTint?: number; strength?: number },
): FloorDecalPlacement[] {
  const rand = createRng(opts.seed);
  const out: FloorDecalPlacement[] = [];
  for (let i = 0; i < corners.length; i++) {
    const c = corners[i];
    const baseScale = c.scale ?? 1.25;
    const jitter = (rand() - 0.5) * 0.14;
    out.push({
      kind: 'corner_dust',
      x: c.x + Math.sin(c.inwardYaw) * 0.12 + (rand() - 0.5) * 0.06,
      z: c.z + Math.cos(c.inwardYaw) * 0.12 + (rand() - 0.5) * 0.06,
      y: opts.floorY + (i % 3) * 0.0004,
      scaleX: baseScale * (0.92 + rand() * 0.24),
      scaleZ: baseScale * (0.88 + rand() * 0.24),
      rotY: c.inwardYaw + jitter,
      tint: c.tint ?? opts.defaultTint ?? 0xd6cab8,
      strength: (opts.strength ?? 0.84) * (0.9 + rand() * 0.16),
    });
  }
  return out;
}

/**
 * Pure generator for upward-feathered wall soot plumes behind wall torches,
 * sconces, and forge flue transitions.
 */
export function generateWallSootPlacements(
  spots: WallTorchSootSpec[],
  seed: number,
): SurfaceDecalPlacement[] {
  const rand = createRng(seed);
  return spots.map((s) => ({
    kind: 'wall_soot',
    x: s.x,
    y: s.y + (rand() - 0.5) * 0.04,
    z: s.z,
    facing: s.facing,
    scaleU: (s.scaleU ?? 0.68) * (0.92 + rand() * 0.18),
    scaleV: (s.scaleV ?? 1.05) * (0.92 + rand() * 0.18),
    roll: (rand() - 0.5) * 0.08,
    tint: 0xd6cdc4,
    strength: (s.strength ?? 0.84) * (0.9 + rand() * 0.15),
  }));
}

let cachedAtlasTex: THREE.CanvasTexture | null = null;
let cachedTileGeos: THREE.BufferGeometry[] | null = null;
let cachedDecalMat: THREE.MeshStandardMaterial | null = null;

function paintSoftBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  colorRgb: string,
  peakAlpha: number,
  rot = 0,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.06, 0, 0, rx);
  grad.addColorStop(0.0, `rgba(${colorRgb}, ${peakAlpha})`);
  grad.addColorStop(0.42, `rgba(${colorRgb}, ${peakAlpha * 0.54})`);
  grad.addColorStop(0.76, `rgba(${colorRgb}, ${peakAlpha * 0.14})`);
  grad.addColorStop(1.0, `rgba(${colorRgb}, 0.0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function getDecalAtlasTexture(): THREE.CanvasTexture {
  if (cachedAtlasTex) return cachedAtlasTex;

  const tile = 192;
  const w = ATLAS_COLS * tile;
  const h = ATLAS_ROWS * tile;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const rand = createRng(8088);
  const half = tile * 0.5;
  const sc = tile / 128;

  const tileOrigin = (idx: number) => ({
    ox: (idx % ATLAS_COLS) * tile,
    oy: Math.floor(idx / ATLAS_COLS) * tile,
  });

  // 0: ash_smudge — layered soft charcoal/warm-gray ash smudge
  {
    const { ox, oy } = tileOrigin(0);
    for (let i = 0; i < 9; i++) {
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * 30 * sc,
        oy + half + (rand() - 0.5) * 26 * sc,
        (24 + rand() * 24) * sc,
        (18 + rand() * 20) * sc,
        i % 2 === 0 ? '32, 30, 28' : '74, 70, 64',
        0.2 + rand() * 0.13,
        rand() * Math.PI,
      );
    }
    for (let s = 0; s < 64; s++) {
      const x = ox + 22 * sc + rand() * 84 * sc;
      const y = oy + 22 * sc + rand() * 84 * sc;
      const d = Math.hypot(x - (ox + half), y - (oy + half)) / (46 * sc);
      if (d > 1) continue;
      ctx.fillStyle = `rgba(28, 26, 24, ${(1 - d) * 0.3})`;
      ctx.fillRect(x, y, (1.2 + rand() * 2.2) * sc, (1.2 + rand() * 2.2) * sc);
    }
  }

  // 1: light_scorch — subtle burnt umber/charcoal heat mark (soft radial, never solid black)
  {
    const { ox, oy } = tileOrigin(1);
    paintSoftBlob(ctx, ox + half, oy + half, 50 * sc, 40 * sc, '36, 20, 12', 0.36, 0.4);
    for (let i = 0; i < 5; i++) {
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * 24 * sc,
        oy + half + (rand() - 0.5) * 20 * sc,
        (16 + rand() * 18) * sc,
        (12 + rand() * 14) * sc,
        '20, 13, 9',
        0.26,
        rand() * Math.PI,
      );
    }
  }

  // 2: drag_scratches — natural abrasion & worn dark-amber/charcoal drag grooves
  {
    const { ox, oy } = tileOrigin(2);
    paintSoftBlob(ctx, ox + half, oy + half, 46 * sc, 26 * sc, '40, 32, 24', 0.15, 0.1);
    ctx.lineCap = 'round';
    for (let l = 0; l < 24; l++) {
      const y = oy + (30 + rand() * 68) * sc;
      const x0 = ox + (16 + rand() * 30) * sc;
      const len = (24 + rand() * 54) * sc;
      const dy = (rand() - 0.5) * 10 * sc;
      ctx.strokeStyle = l % 3 === 0 ? 'rgba(146, 122, 92, 0.22)' : 'rgba(26, 18, 13, 0.38)';
      ctx.lineWidth = (0.75 + rand() * 1.25) * sc;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + len, y + dy);
      ctx.stroke();
    }
  }

  // 3: foot_wear — gentle traffic patina & worn path smoothing
  {
    const { ox, oy } = tileOrigin(3);
    for (let i = 0; i < 9; i++) {
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * 32 * sc,
        oy + half + (rand() - 0.5) * 26 * sc,
        (22 + rand() * 24) * sc,
        (16 + rand() * 18) * sc,
        i % 2 === 0 ? '42, 33, 25' : '76, 64, 50',
        0.18 + rand() * 0.09,
        rand() * Math.PI,
      );
    }
  }

  // 4: spark_flecks — cooled dark slag & warm ember-rust micro specks
  {
    const { ox, oy } = tileOrigin(4);
    paintSoftBlob(ctx, ox + half, oy + half, 42 * sc, 36 * sc, '32, 22, 16', 0.14, 0.2);
    for (let p = 0; p < 76; p++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.pow(rand(), 0.7) * 48 * sc;
      const px = ox + half + Math.cos(ang) * rad;
      const py = oy + half + Math.sin(ang) * rad;
      const fade = 1 - rad / (50 * sc);
      ctx.fillStyle =
        p % 4 === 0
          ? `rgba(148, 68, 22, ${0.5 * fade})`
          : `rgba(22, 18, 15, ${0.52 * fade})`;
      const sz = (1.1 + rand() * 2.1) * sc;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 5: wood_stain — dark oil, pitch & damp aging ring on boards & stone
  {
    const { ox, oy } = tileOrigin(5);
    paintSoftBlob(ctx, ox + half, oy + half, 46 * sc, 38 * sc, '34, 21, 12', 0.32, -0.3);
    paintSoftBlob(ctx, ox + 56 * sc, oy + 60 * sc, 28 * sc, 22 * sc, '22, 13, 8', 0.24, 0.5);
  }

  // 6: anvil_dust — ring of hammered scale, iron dust & soot around anvil stump
  {
    const { ox, oy } = tileOrigin(6);
    paintSoftBlob(ctx, ox + half, oy + half, 52 * sc, 48 * sc, '30, 28, 26', 0.32, 0);
    for (let p = 0; p < 68; p++) {
      const ang = rand() * Math.PI * 2;
      const rad = (14 + rand() * 36) * sc;
      const px = ox + half + Math.cos(ang) * rad;
      const py = oy + half + Math.sin(ang) * rad;
      ctx.fillStyle = p % 3 === 0 ? 'rgba(88, 82, 76, 0.4)' : 'rgba(20, 18, 16, 0.44)';
      ctx.fillRect(px, py, (1.5 + rand() * 2.1) * sc, (1.2 + rand() * 1.9) * sc);
    }
  }

  // 7: crevice_grit — soft dusty threshold / mortar grime smudge
  {
    const { ox, oy } = tileOrigin(7);
    for (let i = 0; i < 8; i++) {
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * 34 * sc,
        oy + half + (rand() - 0.5) * 28 * sc,
        (20 + rand() * 22) * sc,
        (14 + rand() * 18) * sc,
        i % 2 === 0 ? '60, 50, 38' : '36, 30, 24',
        0.19 + rand() * 0.09,
        rand() * Math.PI,
      );
    }
  }

  // 8: corner_dust — soft triangular accumulated dust & grit settling into room/plinth corners
  {
    const { ox, oy } = tileOrigin(8);
    // Concentrate dusty accumulation toward the back-corner (-Z in local quad) tapering softly outward
    for (let i = 0; i < 9; i++) {
      const spread = i / 9;
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * (24 + spread * 24) * sc,
        oy + (34 + spread * 46 + (rand() - 0.5) * 14) * sc,
        (28 - spread * 8 + rand() * 14) * sc,
        (22 - spread * 5 + rand() * 12) * sc,
        i % 3 === 0 ? '84, 74, 62' : '44, 38, 32',
        (0.24 - spread * 0.1) + rand() * 0.06,
        rand() * Math.PI,
      );
    }
    for (let g = 0; g < 46; g++) {
      const gx = ox + (24 + rand() * 80) * sc;
      const gy = oy + (20 + Math.pow(rand(), 1.35) * 78) * sc;
      const edgeFade = 1 - Math.hypot((gx - (ox + half)) / (48 * sc), (gy - (oy + half)) / (48 * sc));
      if (edgeFade <= 0) continue;
      ctx.fillStyle = g % 2 === 0
        ? `rgba(116, 104, 88, ${0.26 * edgeFade})`
        : `rgba(46, 40, 34, ${0.28 * edgeFade})`;
      ctx.fillRect(gx, gy, (1.2 + rand() * 1.8) * sc, (1.2 + rand() * 1.8) * sc);
    }
  }

  // 9: wall_soot — upward-feathered smoke & thermal soot plume for vertical walls above torches/hearths
  {
    const { ox, oy } = tileOrigin(9);
    // Plume is strongest near lower-center and rises upward (smaller Y on canvas = higher V in UV)
    paintSoftBlob(ctx, ox + half, oy + 76 * sc, 26 * sc, 34 * sc, '22, 18, 16', 0.34, 0);
    paintSoftBlob(ctx, ox + half + 4 * sc, oy + 52 * sc, 30 * sc, 42 * sc, '32, 26, 22', 0.24, 0.12);
    paintSoftBlob(ctx, ox + half - 3 * sc, oy + 34 * sc, 24 * sc, 28 * sc, '48, 42, 38', 0.14, -0.1);
    for (let i = 0; i < 6; i++) {
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * 24 * sc,
        oy + (34 + rand() * 54) * sc,
        (12 + rand() * 14) * sc,
        (16 + rand() * 18) * sc,
        '26, 22, 19',
        0.14 + rand() * 0.08,
        (rand() - 0.5) * 0.4,
      );
    }
  }

  // 10: table_wear — tabletop abrasion, fine blade nicks, mug/oil ring & smooth edge patina
  {
    const { ox, oy } = tileOrigin(10);
    paintSoftBlob(ctx, ox + half, oy + half, 46 * sc, 36 * sc, '42, 32, 22', 0.16, 0.2);
    // Faint worn oil / lantern ring off-center
    ctx.strokeStyle = 'rgba(34, 24, 16, 0.26)';
    ctx.lineWidth = 2.4 * sc;
    ctx.beginPath();
    ctx.arc(ox + 84 * sc, oy + 52 * sc, 13 * sc, 0, Math.PI * 2);
    ctx.stroke();
    // Fine multi-angle workshop chisel & weapon-placement nicks
    ctx.lineCap = 'round';
    for (let s = 0; s < 26; s++) {
      const cx = ox + (24 + rand() * 80) * sc;
      const cy = oy + (24 + rand() * 80) * sc;
      const len = (8 + rand() * 26) * sc;
      const ang = (rand() - 0.5) * 1.1;
      ctx.strokeStyle = s % 3 === 0 ? 'rgba(156, 134, 108, 0.22)' : 'rgba(28, 20, 14, 0.34)';
      ctx.lineWidth = (0.65 + rand() * 0.95) * sc;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len);
      ctx.stroke();
    }
  }

  // 11: coal_dust — fine scattered charcoal powder & crushed hearth cinder specks
  {
    const { ox, oy } = tileOrigin(11);
    for (let i = 0; i < 6; i++) {
      paintSoftBlob(
        ctx,
        ox + half + (rand() - 0.5) * 32 * sc,
        oy + half + (rand() - 0.5) * 28 * sc,
        (20 + rand() * 22) * sc,
        (16 + rand() * 18) * sc,
        i % 2 === 0 ? '18, 17, 16' : '46, 42, 38',
        0.24 + rand() * 0.12,
        rand() * Math.PI,
      );
    }
    for (let c = 0; c < 85; c++) {
      const ang = rand() * Math.PI * 2;
      const rad = Math.pow(rand(), 0.72) * 50 * sc;
      const px = ox + half + Math.cos(ang) * rad;
      const py = oy + half + Math.sin(ang) * rad;
      const fade = 1 - rad / (52 * sc);
      ctx.fillStyle =
        c % 5 === 0
          ? `rgba(88, 82, 76, ${0.42 * fade})`
          : `rgba(14, 13, 12, ${0.58 * fade})`;
      const rx = (1.1 + rand() * 2.6) * sc;
      const ry = (0.9 + rand() * 2.0) * sc;
      ctx.fillRect(px, py, rx, ry);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedAtlasTex = tex;
  return tex;
}

function getDecalTileGeometries(): THREE.BufferGeometry[] {
  if (cachedTileGeos) return cachedTileGeos;
  const geos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < KIND_COUNT; i++) {
    const col = i % ATLAS_COLS;
    const row = Math.floor(i / ATLAS_COLS);
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const uMin = col / ATLAS_COLS + 0.008;
    const uMax = (col + 1) / ATLAS_COLS - 0.008;
    const vMax = 1.0 - row / ATLAS_ROWS - 0.01;
    const vMin = 1.0 - (row + 1) / ATLAS_ROWS + 0.01;
    for (let k = 0; k < uv.count; k++) {
      const u = uv.getX(k);
      const v = uv.getY(k);
      uv.setXY(k, THREE.MathUtils.lerp(uMin, uMax, u), THREE.MathUtils.lerp(vMin, vMax, v));
    }
    uv.needsUpdate = true;
    geos.push(geo);
  }
  cachedTileGeos = geos;
  return geos;
}

function getDecalMaterial(): THREE.MeshStandardMaterial {
  if (cachedDecalMat) return cachedDecalMat;
  cachedDecalMat = new THREE.MeshStandardMaterial({
    map: getDecalAtlasTexture(),
    transparent: true,
    opacity: 0.9,
    alphaTest: 0.01,
    depthWrite: false,
    roughness: 0.95,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  return cachedDecalMat;
}

export function buildWorkshopFloorDecals(
  parent: THREE.Group,
  placements: FloorDecalPlacement[],
  defaultY = 0.032,
): THREE.InstancedMesh[] {
  const buckets: FloorDecalPlacement[][] = Array.from({ length: KIND_COUNT }, () => []);
  for (const p of placements) {
    buckets[KIND_INDEX[p.kind]].push(p);
  }

  const geos = getDecalTileGeometries();
  const mat = getDecalMaterial();
  const created: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  buckets.forEach((list, idx) => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(geos[idx], mat, list.length);
    inst.castShadow = false;
    inst.receiveShadow = true;
    inst.renderOrder = 1;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      dummy.position.set(it.x, (it.y ?? defaultY) + 0.01, it.z);
      dummy.rotation.set(0, it.rotY, 0);
      dummy.scale.set(it.scaleX, 1, it.scaleZ);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      col.setHex(it.tint ?? 0xffffff);
      const s = it.strength ?? 1.0;
      col.multiplyScalar(THREE.MathUtils.clamp(s, 0.55, 1.15));
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
    created.push(inst);
  });

  return created;
}

/**
 * Instanced surface-aligned decal builder for vertical walls (torch/hearth soot),
 * plinth faces, and angled/horizontal work surfaces without Z-fighting.
 */
export function buildSurfaceDecals(
  parent: THREE.Group,
  placements: SurfaceDecalPlacement[],
): THREE.InstancedMesh[] {
  const buckets: SurfaceDecalPlacement[][] = Array.from({ length: KIND_COUNT }, () => []);
  for (const p of placements) {
    buckets[KIND_INDEX[p.kind]].push(p);
  }

  const geos = getDecalTileGeometries();
  const mat = getDecalMaterial();
  const created: THREE.InstancedMesh[] = [];
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  buckets.forEach((list, idx) => {
    if (list.length === 0) return;
    const inst = new THREE.InstancedMesh(geos[idx], mat, list.length);
    inst.castShadow = false;
    inst.receiveShadow = true;
    inst.renderOrder = 1;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const { rx, ry, rz, order } = computeSurfaceDecalEuler(it.facing, it.roll ?? 0);
      dummy.position.set(it.x, it.y, it.z);
      dummy.rotation.set(rx, ry, rz, order);
      dummy.scale.set(it.scaleU, 1, it.scaleV);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      col.setHex(it.tint ?? 0xffffff);
      const s = it.strength ?? 1.0;
      col.multiplyScalar(THREE.MathUtils.clamp(s, 0.55, 1.15));
      inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
    created.push(inst);
  });

  return created;
}

/**
 * Generates logical, non-repetitive work-wear decals tied directly to forge bays,
 * anvils, quench barrels, material transport routes, display racks, and checkout lanes.
 */
export function buildForgeWingAndHallDecals(
  parent: THREE.Group,
  opts: {
    seed: number;
    activeBays: Array<{ x: number; isCompact?: boolean }>;
    isWoodFloor?: boolean;
    hallY: number;
    forgePadY: number;
  },
): THREE.InstancedMesh[] {
  const rand = createRng(opts.seed);
  const decals: FloorDecalPlacement[] = [];

  // 1. Forge Bay Hearths (Tier 2/3) OR Carpentry Workbench Wear (Tier 1 Wood Floor)
  for (const bay of opts.activeBays) {
    const cx = bay.x;
    const anvilX = cx + (bay.isCompact ? 0.12 : 0.15);
    const quenchX = cx + (bay.isCompact ? 0.92 : 1.18);

    if (opts.isWoodFloor) {
      // Tier 1 Carpentry Workshop wear: warm sawdust/shavings patina, wood-oil blotches, boot scuffs & lumber drag scratches
      decals.push({
        kind: 'crevice_grit',
        x: cx + 0.15 + (rand() - 0.5) * 0.18,
        z: -7.15,
        y: opts.forgePadY,
        scaleX: 1.85,
        scaleZ: 1.35,
        rotY: (rand() - 0.5) * 0.4,
        tint: 0xdcb98a,
        strength: 0.92,
      });
      decals.push({
        kind: 'drag_scratches',
        x: cx + 0.1 + (rand() - 0.5) * 0.16,
        z: -6.55,
        y: opts.forgePadY + 0.001,
        scaleX: 1.55,
        scaleZ: 1.05,
        rotY: 0.18 + (rand() - 0.5) * 0.35,
        strength: 0.94,
      });
      decals.push({
        kind: 'wood_stain',
        x: quenchX + 0.08,
        z: -7.25,
        y: opts.forgePadY + 0.001,
        scaleX: 1.05,
        scaleZ: 0.96,
        rotY: rand() * Math.PI * 2,
        strength: 0.88,
      });
      decals.push({
        kind: 'foot_wear',
        x: cx - 0.55,
        z: -7.08,
        y: opts.forgePadY + 0.002,
        scaleX: 1.18,
        scaleZ: 1.05,
        rotY: rand() * Math.PI,
        strength: 0.92,
      });
      decals.push({
        kind: 'drag_scratches',
        x: cx + 0.15,
        z: -5.55,
        y: opts.hallY,
        scaleX: 1.35 + rand() * 0.25,
        scaleZ: 0.95 + rand() * 0.2,
        rotY: 0.25 + (rand() - 0.5) * 0.45,
      });
      continue;
    }

    // Hearth mouth ash, fine coal dust & faint scorch marks (at z ~ -7.52, right before hearth grate)
    decals.push({
      kind: 'ash_smudge',
      x: cx + (rand() - 0.5) * 0.16,
      z: -7.5,
      y: opts.forgePadY,
      scaleX: bay.isCompact ? 1.35 : 1.7,
      scaleZ: 0.95,
      rotY: (rand() - 0.5) * 0.45,
      strength: 0.95,
    });
    decals.push({
      kind: 'coal_dust',
      x: cx - 0.22 + (rand() - 0.5) * 0.22,
      z: -7.46,
      y: opts.forgePadY + 0.0007,
      scaleX: bay.isCompact ? 1.05 : 1.28,
      scaleZ: 0.78,
      rotY: rand() * Math.PI * 2,
      strength: 0.88,
    });
    decals.push({
      kind: 'light_scorch',
      x: cx + (rand() - 0.5) * 0.18,
      z: -7.42,
      y: opts.forgePadY + 0.001,
      scaleX: 0.95 + rand() * 0.28,
      scaleZ: 0.72 + rand() * 0.2,
      rotY: rand() * Math.PI,
      strength: 0.95,
    });

    // Anvil hammering soot ring + cooled spark scatter
    decals.push({
      kind: 'anvil_dust',
      x: anvilX,
      z: -7.12,
      y: opts.forgePadY + 0.001,
      scaleX: 1.48 + rand() * 0.24,
      scaleZ: 1.42 + rand() * 0.22,
      rotY: rand() * Math.PI * 2,
      strength: 0.92,
    });
    decals.push({
      kind: 'spark_flecks',
      x: anvilX - 0.15,
      z: -6.95,
      y: opts.forgePadY + 0.002,
      scaleX: 1.55,
      scaleZ: 1.35,
      rotY: rand() * Math.PI * 2,
    });

    // Quench barrel moisture/oil wear halo
    decals.push({
      kind: 'wood_stain',
      x: quenchX,
      z: -7.18,
      y: opts.forgePadY + 0.001,
      scaleX: 0.96 + rand() * 0.18,
      scaleZ: 0.92 + rand() * 0.18,
      rotY: rand() * Math.PI * 2,
      strength: 0.86,
    });

    // Smith standing scuff & drag marks in front of bay (-6.3..-5.5)
    decals.push({
      kind: 'foot_wear',
      x: cx - 0.35 + (rand() - 0.5) * 0.25,
      z: -6.65,
      y: opts.forgePadY + 0.001,
      scaleX: 1.05,
      scaleZ: 0.9,
      rotY: rand() * Math.PI,
    });
    decals.push({
      kind: 'drag_scratches',
      x: cx + 0.15,
      z: -5.55,
      y: opts.hallY,
      scaleX: 1.25 + rand() * 0.3,
      scaleZ: 0.95 + rand() * 0.2,
      rotY: 0.25 + (rand() - 0.5) * 0.5,
    });
  }

  // 2. Material Transport Lane (Forge Wing -> Output Bench & Storage Corner)
  const transportPoints: Array<[number, number, FloorDecalKind]> = [
    [0.8, -6.7, 'drag_scratches'],
    [3.3, -6.9, 'drag_scratches'],
    [4.4, -7.2, 'foot_wear'],
    [5.1, -6.45, 'crevice_grit'],
    [6.15, -7.45, 'wood_stain'],
    [6.4, -6.4, 'drag_scratches'],
    [-1.8, -7.9, 'foot_wear'], // In front of Special Orders Board
    [1.85, -7.35, 'foot_wear'], // In front of Order Collection Table
  ];
  for (const [tx, tz, kind] of transportPoints) {
    const isOnPad = tz < -6.15 && tx < 6.15;
    decals.push({
      kind,
      x: tx + (rand() - 0.5) * 0.2,
      z: tz + (rand() - 0.5) * 0.2,
      y: isOnPad ? opts.forgePadY + 0.001 : opts.hallY,
      scaleX: 1.05 + rand() * 0.45,
      scaleZ: 0.88 + rand() * 0.32,
      rotY: rand() * Math.PI * 2,
      strength: 0.9,
    });
  }

  // 3. Main Hall High-Traffic Zones (Display Rack aisles, Checkout Counter, Entrance Threshold)
  const hallSpots: Array<{ x: number; z: number; kind: FloorDecalKind; sx: number; sz: number; rot?: number }> = [
    // Rack aisles where stocker & customers walk constantly
    { x: -5.85, z: 2.65, kind: 'foot_wear', sx: 1.45, sz: 1.15 },
    { x: -5.85, z: -1.65, kind: 'foot_wear', sx: 1.35, sz: 1.05 },
    { x: -3.35, z: -0.25, kind: 'drag_scratches', sx: 1.3, sz: 0.95, rot: 0.6 },
    { x: -1.1, z: -3.1, kind: 'foot_wear', sx: 1.4, sz: 1.05 },
    // Checkout counter customer queue wear
    { x: 3.72, z: 3.95, kind: 'foot_wear', sx: 1.45, sz: 1.55 },
    { x: 3.65, z: 4.85, kind: 'crevice_grit', sx: 1.25, sz: 1.1 },
    // Entrance threshold dirt & boot wear
    { x: 0.0, z: 6.75, kind: 'crevice_grit', sx: 1.75, sz: 1.2 },
    { x: -0.25, z: 5.35, kind: 'foot_wear', sx: 1.35, sz: 1.1 },
  ];
  for (const hs of hallSpots) {
    decals.push({
      kind: hs.kind,
      x: hs.x + (rand() - 0.5) * 0.16,
      z: hs.z + (rand() - 0.5) * 0.16,
      y: opts.hallY,
      scaleX: hs.sx,
      scaleZ: hs.sz,
      rotY: hs.rot ?? rand() * Math.PI * 2,
      strength: opts.isWoodFloor ? 0.92 : 0.88,
    });
  }

  // 4. Organic corner dust wedges tucked naturally into the four perimeter shop corners
  const cornerDust = generateCornerDustPlacements(
    [
      { x: -8.9, z: -8.85, inwardYaw: Math.PI * 0.25, scale: 1.55 },
      { x: 7.05, z: -8.85, inwardYaw: -Math.PI * 0.25, scale: 1.45 },
      { x: -8.9, z: 6.75, inwardYaw: Math.PI * 0.75, scale: 1.5 },
      { x: 7.05, z: 6.75, inwardYaw: -Math.PI * 0.75, scale: 1.4 },
    ],
    {
      seed: opts.seed + 313,
      floorY: opts.hallY + 0.0006,
      defaultTint: opts.isWoodFloor ? 0xc8b295 : 0xbdb3a4,
      strength: opts.isWoodFloor ? 0.82 : 0.86,
    },
  );
  decals.push(...cornerDust);

  // 5. Extra subtle wood stains & scratches if Tier 1 wooden floor
  if (opts.isWoodFloor) {
    decals.push(
      { kind: 'wood_stain', x: -5.65, z: -6.95, y: opts.forgePadY + 0.001, scaleX: 1.1, scaleZ: 0.95, rotY: 0.7 },
      { kind: 'drag_scratches', x: -4.2, z: 1.8, y: opts.hallY, scaleX: 1.2, scaleZ: 0.85, rotY: 1.1 },
      { kind: 'wood_stain', x: 3.9, z: 3.4, y: opts.hallY, scaleX: 1.05, scaleZ: 0.9, rotY: 2.1 },
    );
  }

  return buildWorkshopFloorDecals(parent, decals, opts.hallY);
}
