import * as THREE from 'three';

export interface MasonryCutout {
  uMin: number;
  uMax: number;
  vMin: number;
  vMax: number;
}

export interface MasonryWallSegment {
  /** World/group X of wall center at bottom edge */
  cx: number;
  /** World/group Y of wall bottom edge */
  cy: number;
  /** World/group Z of wall center at bottom edge */
  cz: number;
  /** Wall yaw rotation around Y; local +X runs along wall length, local +Z faces outward */
  rotY: number;
  /** Total span along local X */
  length: number;
  /** Total vertical height along local Y */
  height: number;
  /** Offset along local +Z where stone back embeds into mortar bed */
  depthOffset: number;
  /** Rectangular cutouts in local (u in [-length/2, length/2], v in [0, height]) */
  cutouts?: MasonryCutout[];
}

export interface MasonryBuildOptions {
  seed?: number;
  palette?: number[];
  courseScale?: number;
  minProtrusion?: number;
  maxProtrusion?: number;
  mortarGap?: number;
  /** Subtle darkening near wall ends/corners & bottom course for grounded masonry shadow weight (0..0.45) */
  cornerDarkening?: number;
  /** Subtle overall aging/soot wear darkening (0..0.35) */
  wearDarkening?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export interface FloorPaverZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface StoneFloorTrafficZone {
  x: number;
  z: number;
  radiusX: number;
  radiusZ: number;
  /** Darkening & friction wear strength (0..0.35) */
  intensity: number;
}

export interface FloorPaverOptions {
  seed?: number;
  palette?: number[];
  y?: number;
  thickness?: number;
  stoneScale?: number;
  mortarGap?: number;
  excludeCircle?: { x: number; z: number; r: number };
  excludeRects?: FloorPaverZone[];
  trafficZones?: StoneFloorTrafficZone[];
  receiveShadow?: boolean;
}

export interface StonePlacementData {
  variant: number;
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
  sx: number;
  sy: number;
  sz: number;
  tint: number;
}

function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function darkenHexColor(hex: number, amount: number): number {
  const clamped = Math.max(0, Math.min(0.65, amount));
  const factor = 1 - clamped;
  const r = Math.max(0, Math.min(255, Math.round(((hex >> 16) & 0xff) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((hex >> 8) & 0xff) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((hex & 0xff) * factor)));
  return (r << 16) | (g << 8) | b;
}

/**
 * Computes organic foot-traffic & workshop friction patina intensity at world (x, z)
 * from high-traffic walkways and workstations. Pure & unit-testable.
 */
export function computeStoneTrafficWear(
  x: number,
  z: number,
  zones?: StoneFloorTrafficZone[],
): number {
  if (!zones || zones.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < zones.length; i++) {
    const zone = zones[i];
    const rx = Math.max(0.05, zone.radiusX);
    const rz = Math.max(0.05, zone.radiusZ);
    const nx = (x - zone.x) / rx;
    const nz = (z - zone.z) / rz;
    const d2 = nx * nx + nz * nz;
    if (d2 >= 1) continue;
    const falloff = 1 - Math.sqrt(d2);
    const smooth = falloff * falloff * (3 - 2 * falloff);
    total += smooth * Math.max(0, zone.intensity);
  }
  return Math.min(0.32, total);
}

// 6 distinct chiseled stone silhouettes fitting within [-0.5, +0.5] in X and Y, then beveled & extruded.
const STONE_OUTLINES: Array<Array<[number, number]>> = [
  // Variant 0: Rough-hewn irregular ashlar block with chipped upper corner
  [
    [-0.48, -0.44],
    [0.12, -0.47],
    [0.49, -0.41],
    [0.46, 0.24],
    [0.26, 0.47],
    [-0.36, 0.45],
    [-0.5, 0.14],
  ],
  // Variant 1: Tapered trapezoidal quarry stone
  [
    [-0.49, -0.46],
    [0.47, -0.43],
    [0.42, 0.36],
    [0.14, 0.48],
    [-0.41, 0.44],
    [-0.48, -0.02],
  ],
  // Variant 2: Chunky split-granite header / polygonal cobble
  [
    [-0.44, -0.47],
    [0.24, -0.48],
    [0.49, -0.22],
    [0.46, 0.38],
    [-0.08, 0.49],
    [-0.47, 0.32],
    [-0.49, -0.14],
  ],
  // Variant 3: Dressed long limestone course block with weathered lower-right notch
  [
    [-0.49, -0.43],
    [0.34, -0.46],
    [0.49, -0.32],
    [0.48, 0.41],
    [0.02, 0.47],
    [-0.47, 0.44],
    [-0.5, 0.04],
  ],
  // Variant 4: Chamfered medieval dressed flagstone slab with worn bevel corners
  [
    [-0.42, -0.48],
    [0.38, -0.48],
    [0.49, -0.35],
    [0.49, 0.31],
    [0.35, 0.47],
    [-0.39, 0.46],
    [-0.49, 0.34],
    [-0.48, -0.34],
  ],
  // Variant 5: Weathered antique quarry stone with slightly indented top ridge
  [
    [-0.47, -0.45],
    [0.45, -0.46],
    [0.5, -0.06],
    [0.44, 0.42],
    [0.08, 0.44],
    [-0.18, 0.48],
    [-0.48, 0.37],
  ],
];

export const STONE_VARIANT_COUNT = STONE_OUTLINES.length;

// 6 clean interior granite/limestone mineral patches sampled directly from cobblestone_floor_06_diff_4k_84f6f8e0.jpg
// so each 3D stone block displays crisp natural mineral grain & micro-relief without mini-grid tiling.
const STONE_UV_PATCHES: ReadonlyArray<{ u0: number; v0: number; uSpan: number; vSpan: number }> = [
  { u0: 0.16, v0: 0.87, uSpan: 0.11, vSpan: 0.065 },
  { u0: 0.41, v0: 0.75, uSpan: 0.065, vSpan: 0.065 },
  { u0: 0.58, v0: 0.42, uSpan: 0.075, vSpan: 0.075 },
  { u0: 0.25, v0: 0.56, uSpan: 0.085, vSpan: 0.068 },
  { u0: 0.72, v0: 0.64, uSpan: 0.078, vSpan: 0.072 },
  { u0: 0.11, v0: 0.26, uSpan: 0.088, vSpan: 0.07 },
];

function buildStoneVariantGeometry(variantIdx: number): THREE.BufferGeometry {
  const pts = STONE_OUTLINES[variantIdx % STONE_OUTLINES.length];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.8,
    bevelEnabled: true,
    bevelThickness: 0.088,
    bevelSize: 0.044,
    bevelSegments: 2,
    curveSegments: 1,
  });

  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const sizeX = Math.max(0.001, bb.max.x - bb.min.x);
  const sizeY = Math.max(0.001, bb.max.y - bb.min.y);
  const sizeZ = Math.max(0.001, bb.max.z - bb.min.z);
  const centerX = (bb.min.x + bb.max.x) * 0.5;
  const centerY = (bb.min.y + bb.max.y) * 0.5;

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const patch = STONE_UV_PATCHES[variantIdx % STONE_UV_PATCHES.length];

  for (let i = 0; i < pos.count; i++) {
    // Normalize X/Y to [-0.5, 0.5] and Z to [0, 1] (0 = mortar back, 1 = chiseled face)
    const nx = (pos.getX(i) - centerX) / sizeX;
    const ny = (pos.getY(i) - centerY) / sizeY;
    const nz = (pos.getZ(i) - bb.min.z) / sizeZ;
    pos.setXYZ(i, nx, ny, nz);

    // Map UVs cleanly onto a real stone mineral patch from the 4K reference photograph
    const uLocal = nx + 0.5 + (nz - 0.5) * 0.1;
    const vLocal = ny + 0.5 + (nz - 0.5) * 0.1;
    uv.setXY(
      i,
      patch.u0 + THREE.MathUtils.clamp(uLocal, 0.02, 0.98) * patch.uSpan,
      patch.v0 + THREE.MathUtils.clamp(vLocal, 0.02, 0.98) * patch.vSpan,
    );

    // Deep Crevice & Chipped-Bevel Ambient Occlusion: mortar trough ~0.46 -> proud chiseled face 1.0
    const edgeDist = Math.max(Math.abs(nx), Math.abs(ny)) * 2.0;
    const depthAo = 0.48 + 0.52 * Math.pow(THREE.MathUtils.clamp(nz, 0, 1), 0.78);
    const rimShade = 1.0 - Math.max(0, edgeDist - 0.72) * 0.22;
    const bevelRelief = nz > 0.88 && edgeDist > 0.76 ? 1.03 : 1.0;
    const ao = THREE.MathUtils.clamp(depthAo * rimShade * bevelRelief, 0.46, 1.0);
    colors[i * 3] = ao;
    colors[i * 3 + 1] = ao;
    colors[i * 3 + 2] = ao;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  // Provide uv2 so Three.js aoMap samples the derived stone Ambient Occlusion map natively
  geo.setAttribute('uv2', uv.clone());
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

let cachedVariants: THREE.BufferGeometry[] | null = null;

function getStoneVariantGeometries(): THREE.BufferGeometry[] {
  if (!cachedVariants) {
    cachedVariants = [];
    for (let i = 0; i < STONE_VARIANT_COUNT; i++) {
      cachedVariants.push(buildStoneVariantGeometry(i));
    }
  }
  return cachedVariants;
}

function overlapsCutout(
  uMin: number,
  uMax: number,
  vMin: number,
  vMax: number,
  cutouts?: MasonryCutout[],
): boolean {
  if (!cutouts || cutouts.length === 0) return false;
  for (let i = 0; i < cutouts.length; i++) {
    const c = cutouts[i];
    if (uMax > c.uMin && uMin < c.uMax && vMax > c.vMin && vMin < c.vMax) {
      return true;
    }
  }
  return false;
}

/**
 * Pure deterministic generator for coursed 3D wall stone placements.
 * Supports natural height/width variety, mortar gaps, cutouts, and subtle corner/grounding darkening.
 */
export function generateStoneWallPlacements(
  segments: MasonryWallSegment[],
  opts: MasonryBuildOptions = {},
): StonePlacementData[] {
  const rand = createRng(opts.seed ?? 7331);
  const palette = opts.palette ?? [
    0xffffff,
    0xf2ede4,
    0xded9d0,
    0xf5e5cc,
    0xd3d8de,
    0xe6dccb,
    0xc8ccd2,
  ];
  const courseScale = opts.courseScale ?? 1.0;
  const minProt = opts.minProtrusion ?? 0.02;
  const maxProt = opts.maxProtrusion ?? 0.048;
  const mortarGap = opts.mortarGap ?? 0.016;
  const cornerDarkening = Math.max(0, Math.min(0.45, opts.cornerDarkening ?? 0));
  const wearDarkening = Math.max(0, Math.min(0.35, opts.wearDarkening ?? 0));

  const out: StonePlacementData[] = [];
  const wallQuat = new THREE.Quaternion();
  const jitterEuler = new THREE.Euler();
  const jitterQuat = new THREE.Quaternion();
  const finalQuat = new THREE.Quaternion();
  const wallAxisY = new THREE.Vector3(0, 1, 0);
  const localVec = new THREE.Vector3();

  for (const seg of segments) {
    wallQuat.setFromAxisAngle(wallAxisY, seg.rotY);
    const halfLen = seg.length * 0.5;
    let vCursor = 0.01;
    let rowIdx = 0;

    while (vCursor < seg.height - 0.05) {
      const remainingH = seg.height - vCursor - 0.01;
      // Grounding medieval masonry: slightly heavier taller quarry blocks near base courses
      const baseWeightBoost = rowIdx === 0 ? 1.14 : rowIdx === 1 ? 1.05 : 1.0;
      const baseRowH = Math.min(
        remainingH,
        (0.25 + rand() * 0.14) * courseScale * baseWeightBoost,
      );
      if (baseRowH < 0.1) break;

      const stagger = rowIdx % 2 === 1 ? (0.14 + rand() * 0.18) * courseScale : 0;
      let uCursor = -halfLen + 0.008 + stagger * 0.22;

      while (uCursor < halfLen - 0.04) {
        const remU = halfLen - uCursor - 0.008;
        // Natural medieval ashlar mix: chunky headers, standard stretchers, and occasional long lintel stones
        const sizeRoll = rand();
        const targetW =
          sizeRoll < 0.26
            ? (0.22 + rand() * 0.13) * courseScale
            : sizeRoll < 0.82
              ? (0.35 + rand() * 0.3) * courseScale
              : (0.64 + rand() * 0.22) * courseScale;
        const stoneW = Math.min(remU, targetW);
        if (stoneW < 0.1) break;

        const stoneH = baseRowH * (0.9 + rand() * 0.11);
        const uCenter = uCursor + stoneW * 0.5;
        const vCenter = vCursor + stoneH * 0.5 + (rand() - 0.5) * 0.009;

        const wDraw = Math.max(0.08, stoneW - mortarGap);
        const hDraw = Math.max(0.08, stoneH - mortarGap);

        if (
          !overlapsCutout(
            uCenter - wDraw * 0.48,
            uCenter + wDraw * 0.48,
            vCenter - hDraw * 0.48,
            vCenter + hDraw * 0.48,
            seg.cutouts,
          )
        ) {
          const variant = Math.floor(rand() * STONE_VARIANT_COUNT);
          const prot = minProt + rand() * (maxProt - minProt);

          localVec.set(uCenter, vCenter, seg.depthOffset);
          localVec.applyQuaternion(wallQuat);
          localVec.x += seg.cx;
          localVec.y += seg.cy;
          localVec.z += seg.cz;

          jitterEuler.set(
            (rand() - 0.5) * 0.015,
            (rand() - 0.5) * 0.016,
            (rand() - 0.5) * 0.018,
          );
          jitterQuat.setFromEuler(jitterEuler);
          finalQuat.copy(wallQuat).multiply(jitterQuat);

          let tint = palette[Math.floor(rand() * palette.length)];
          let shade = wearDarkening * (0.4 + rand() * 0.6);
          if (cornerDarkening > 0) {
            const distFromEnd = Math.min(halfLen - Math.abs(uCenter), halfLen);
            const endFactor = distFromEnd < 0.85 ? (1 - distFromEnd / 0.85) * 0.72 : 0;
            const baseFactor = vCenter < 0.52 ? (1 - vCenter / 0.52) * 0.82 : 0;
            const topFactor = seg.height - vCenter < 0.35 ? (1 - (seg.height - vCenter) / 0.35) * 0.4 : 0;
            shade += cornerDarkening * Math.min(1.0, endFactor + baseFactor + topFactor);
          }
          if (shade > 0.005) {
            tint = darkenHexColor(tint, shade);
          }

          out.push({
            variant,
            x: localVec.x,
            y: localVec.y,
            z: localVec.z,
            qx: finalQuat.x,
            qy: finalQuat.y,
            qz: finalQuat.z,
            qw: finalQuat.w,
            sx: wDraw,
            sy: hDraw,
            sz: prot,
            tint,
          });
        }

        uCursor += stoneW;
      }

      vCursor += baseRowH;
      rowIdx++;
    }
  }

  return out;
}

export function buildStoneMasonryInstanced(
  parent: THREE.Group,
  segments: MasonryWallSegment[],
  material: THREE.Material,
  opts: MasonryBuildOptions = {},
): THREE.InstancedMesh[] {
  const castShadow = opts.castShadow ?? true;
  const receiveShadow = opts.receiveShadow ?? true;
  const placements = generateStoneWallPlacements(segments, opts);

  const buckets: StonePlacementData[][] = Array.from({ length: STONE_VARIANT_COUNT }, () => []);
  for (let i = 0; i < placements.length; i++) {
    const it = placements[i];
    buckets[it.variant % STONE_VARIANT_COUNT].push(it);
  }

  const variantGeos = getStoneVariantGeometries();
  const created: THREE.InstancedMesh[] = [];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  buckets.forEach((items, vIdx) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(variantGeos[vIdx], material, items.length);
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      pos.set(it.x, it.y, it.z);
      quat.set(it.qx, it.qy, it.qz, it.qw);
      scale.set(it.sx, it.sy, it.sz);
      mat4.compose(pos, quat, scale);
      inst.setMatrixAt(i, mat4);
      inst.setColorAt(i, color.setHex(it.tint));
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
 * Pure deterministic generator for independent beveled 3D floor stone flagstones/pavers
 * with subtle height relief, micro-tilt, mineral color diversity, and foot-traffic wear.
 */
export function generateStoneFloorPaverPlacements(
  zones: FloorPaverZone[],
  opts: FloorPaverOptions = {},
): StonePlacementData[] {
  const rand = createRng(opts.seed ?? 9187);
  const palette = opts.palette ?? [
    0xffffff,
    0xebe5db,
    0xd8d3c9,
    0xf2e4ce,
    0xcbd0d6,
    0xe0d8ca,
  ];
  const baseY = opts.y ?? 0.002;
  const thickness = opts.thickness ?? 0.026;
  const scale = opts.stoneScale ?? 1.0;
  const mortarGap = opts.mortarGap ?? 0.042;

  const out: StonePlacementData[] = [];
  const baseQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const tiltEuler = new THREE.Euler();
  const tiltQuat = new THREE.Quaternion();
  const rotZQuat = new THREE.Quaternion();
  const finalQuat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  for (const zone of zones) {
    let zCursor = zone.minZ + 0.03;
    let rowIdx = 0;

    while (zCursor < zone.maxZ - 0.14) {
      const remZ = zone.maxZ - zCursor - 0.03;
      const rowD = Math.min(remZ, (0.44 + rand() * 0.26) * scale);
      if (rowD < 0.22) break;

      const stagger = rowIdx % 2 === 1 ? (0.18 + rand() * 0.18) * scale : 0;
      let xCursor = zone.minX + 0.03 + stagger * 0.35;

      while (xCursor < zone.maxX - 0.14) {
        const remX = zone.maxX - xCursor - 0.03;
        const sizeRoll = rand();
        const stoneW = Math.min(
          remX,
          sizeRoll < 0.3
            ? (0.4 + rand() * 0.18) * scale
            : sizeRoll < 0.8
              ? (0.56 + rand() * 0.32) * scale
              : (0.86 + rand() * 0.22) * scale,
        );
        if (stoneW < 0.2) break;

        const stoneD = rowD * (0.88 + rand() * 0.12);
        const cx = xCursor + stoneW * 0.5;
        const cz = zCursor + stoneD * 0.5 + (rand() - 0.5) * 0.016;

        let skip = false;
        if (opts.excludeCircle) {
          const dist = Math.hypot(cx - opts.excludeCircle.x, cz - opts.excludeCircle.z);
          if (dist < opts.excludeCircle.r) skip = true;
        }
        if (!skip && opts.excludeRects) {
          for (const er of opts.excludeRects) {
            if (cx > er.minX && cx < er.maxX && cz > er.minZ && cz < er.maxZ) {
              skip = true;
              break;
            }
          }
        }

        if (!skip) {
          const variant = Math.floor(rand() * STONE_VARIANT_COUNT);
          const trafficWear = computeStoneTrafficWear(cx, cz, opts.trafficZones);
          // Worn high-traffic flagstones sit slightly lower & flatter from decades of footsteps
          const h = thickness * (0.8 + rand() * 0.38 - trafficWear * 0.28);
          const yawTurn = Math.floor(rand() * 4) * (Math.PI * 0.5) + (rand() - 0.5) * 0.075;
          rotZQuat.setFromAxisAngle(zAxis, yawTurn);
          tiltEuler.set((rand() - 0.5) * 0.011, (rand() - 0.5) * 0.011, 0);
          tiltQuat.setFromEuler(tiltEuler);
          finalQuat.copy(baseQuat).multiply(rotZQuat).multiply(tiltQuat);

          const wDraw = Math.max(0.18, stoneW - mortarGap);
          const dDraw = Math.max(0.18, stoneD - mortarGap);
          const swapAxes = Math.abs(Math.sin(yawTurn)) > 0.5;

          let tint = palette[Math.floor(rand() * palette.length)];
          if (trafficWear > 0.005) {
            tint = darkenHexColor(tint, trafficWear * 0.62);
          }

          out.push({
            variant,
            x: cx,
            y: baseY,
            z: cz,
            qx: finalQuat.x,
            qy: finalQuat.y,
            qz: finalQuat.z,
            qw: finalQuat.w,
            sx: swapAxes ? dDraw : wDraw,
            sy: swapAxes ? wDraw : dDraw,
            sz: Math.max(0.012, h),
            tint,
          });
        }

        xCursor += stoneW;
      }

      zCursor += rowD;
      rowIdx++;
    }
  }

  return out;
}

export function buildIrregularFloorPavers(
  parent: THREE.Group,
  zones: FloorPaverZone[],
  material: THREE.Material,
  opts: FloorPaverOptions = {},
): THREE.InstancedMesh[] {
  const receiveShadow = opts.receiveShadow ?? true;
  const placements = generateStoneFloorPaverPlacements(zones, opts);

  const buckets: StonePlacementData[][] = Array.from({ length: STONE_VARIANT_COUNT }, () => []);
  for (let i = 0; i < placements.length; i++) {
    const it = placements[i];
    buckets[it.variant % STONE_VARIANT_COUNT].push(it);
  }

  const variantGeos = getStoneVariantGeometries();
  const created: THREE.InstancedMesh[] = [];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  buckets.forEach((items, vIdx) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(variantGeos[vIdx], material, items.length);
    inst.castShadow = false;
    inst.receiveShadow = receiveShadow;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      pos.set(it.x, it.y, it.z);
      quat.set(it.qx, it.qy, it.qz, it.qw);
      scale.set(it.sx, it.sy, it.sz);
      mat4.compose(pos, quat, scale);
      inst.setMatrixAt(i, mat4);
      inst.setColorAt(i, color.setHex(it.tint));
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
    created.push(inst);
  });

  return created;
}

let cachedAoMaterial: THREE.MeshBasicMaterial | null = null;

function getContactAoMaterial(): THREE.MeshBasicMaterial {
  if (cachedAoMaterial) return cachedAoMaterial;
  const w = 64;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(8, 6, 4, 0.0)');
  grad.addColorStop(0.22, 'rgba(8, 6, 4, 0.35)');
  grad.addColorStop(0.5, 'rgba(8, 6, 4, 0.72)');
  grad.addColorStop(0.78, 'rgba(8, 6, 4, 0.35)');
  grad.addColorStop(1.0, 'rgba(8, 6, 4, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  cachedAoMaterial = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  return cachedAoMaterial;
}

let cachedAoBoxMaterial: THREE.MeshBasicMaterial | null = null;

function getContactAoBoxMaterial(): THREE.MeshBasicMaterial {
  if (cachedAoBoxMaterial) return cachedAoBoxMaterial;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  // Soft 2D rounded-box distance-field falloff so rectangular furniture never shows hard cutoff edges
  const halfInner = 0.56;
  const cornerR = 0.14;
  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5) / size * 2 - 1;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5) / size * 2 - 1;
      const qx = Math.max(0, Math.abs(nx) - (halfInner - cornerR));
      const qy = Math.max(0, Math.abs(ny) - (halfInner - cornerR));
      const dist = Math.hypot(qx, qy) - cornerR;
      const t = Math.max(0, Math.min(1, 1 - Math.max(0, dist) / (1 - halfInner)));
      // Smoothstep curve for natural soft penumbra
      const alpha = t * t * (3 - 2 * t) * 0.78;
      const idx = (py * size + px) * 4;
      data[idx] = 8;
      data[idx + 1] = 6;
      data[idx + 2] = 4;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  cachedAoBoxMaterial = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  return cachedAoBoxMaterial;
}

let cachedCornerAoMaterial: THREE.MeshBasicMaterial | null = null;

function getCornerCreviceAoMaterial(): THREE.MeshBasicMaterial {
  if (cachedCornerAoMaterial) return cachedCornerAoMaterial;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  for (let py = 0; py < size; py++) {
    const v = py / (size - 1); // 0 = top, 1 = bottom (floor)
    const verticalWeight = 0.42 + 0.58 * Math.pow(v, 0.85);
    const topFade = Math.min(1, v / 0.18);
    for (let px = 0; px < size; px++) {
      const nx = Math.abs((px + 0.5) / size * 2 - 1); // 0 at corner seam, 1 at edge
      const horiz = Math.pow(Math.max(0, 1 - nx), 1.75);
      const alpha = horiz * verticalWeight * topFade * 0.72;
      const idx = (py * size + px) * 4;
      data[idx] = 7;
      data[idx + 1] = 6;
      data[idx + 2] = 5;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  cachedCornerAoMaterial = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  return cachedCornerAoMaterial;
}

let cachedHearthGlowMaterial: THREE.MeshBasicMaterial | null = null;

function getHearthFloorGlowMaterial(): THREE.MeshBasicMaterial {
  if (cachedHearthGlowMaterial) return cachedHearthGlowMaterial;
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.28,
    size * 0.04,
    size * 0.5,
    size * 0.52,
    size * 0.5,
  );
  grad.addColorStop(0.0, 'rgba(255, 148, 54, 0.78)');
  grad.addColorStop(0.32, 'rgba(255, 112, 34, 0.44)');
  grad.addColorStop(0.68, 'rgba(218, 72, 18, 0.16)');
  grad.addColorStop(1.0, 'rgba(180, 48, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;

  cachedHearthGlowMaterial = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -5,
    polygonOffsetUnits: -5,
  });
  return cachedHearthGlowMaterial;
}

/**
 * Adds a subtle Global Illumination contact-shadow AO strip along a wall-floor or plinth-floor seam.
 */
export function addContactAoStrip(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  length: number,
  depth: number,
  rotY = 0,
  opacity = 0.65,
): THREE.Mesh {
  const baseMat = getContactAoMaterial();
  const mat =
    Math.abs(opacity - 0.68) < 0.02
      ? baseMat
      : baseMat.clone();
  mat.opacity = opacity;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length, depth), mat);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = rotY;
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.01, z);
  mesh.renderOrder = 2;
  parent.add(mesh);
  return mesh;
}

/**
 * Adds a mobile-friendly 2D feathered rounded-box contact shadow beneath rectangular furniture,
 * racks, counters, columns, crates, and forge plinths (avoids harsh rectangular edge cutoffs).
 */
export function addContactAoBox(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  width: number,
  depth: number,
  rotY = 0,
  opacity = 0.62,
): THREE.Mesh {
  const baseMat = getContactAoBoxMaterial();
  const mat =
    Math.abs(opacity - 0.62) < 0.02
      ? baseMat
      : baseMat.clone();
  mat.opacity = opacity;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat);
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = rotY;
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.01, z);
  mesh.renderOrder = 2;
  parent.add(mesh);
  return mesh;
}

/**
 * Adds a lightweight vertical corner-crevice Fake AO plane tucked into interior wall-wall corners
 * to deepen architectural depth without costly screen-space SSAO.
 */
export function addCornerCreviceAo(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  height: number,
  width: number,
  yaw: number,
  opacity = 0.36,
): THREE.Mesh {
  const baseMat = getCornerCreviceAoMaterial();
  const mat =
    Math.abs(opacity - 0.36) < 0.02
      ? baseMat
      : baseMat.clone();
  mat.opacity = opacity;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  mesh.renderOrder = 2;
  parent.add(mesh);
  return mesh;
}

/**
 * Adds a soft additive warm ember-orange light-bounce pool onto the hearth floor apron directly
 * in front of an active forge firebox.
 */
export function addHearthFloorGlow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radiusX: number,
  radiusZ: number,
  opacity = 0.3,
): THREE.Mesh {
  const mat = getHearthFloorGlowMaterial().clone();
  mat.opacity = opacity;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.01, z);
  mesh.renderOrder = 3;
  mesh.userData = { baseGlowOpacity: opacity };
  parent.add(mesh);
  return mesh;
}

const beveledBoxGeoCache = new Map<string, THREE.BufferGeometry>();

/**
 * Builds and caches a centered chamfered/beveled box of exact outer dimensions (w, h, d)
 * with clean world-scaled tri-planar UVs so stone, wood, marble, and steel tops catch
 * authentic edge highlights instead of razor-sharp 90-degree corners.
 */
export function createBeveledBoxGeometry(
  w: number,
  h: number,
  d: number,
  bevel = 0.016,
): THREE.BufferGeometry {
  const b = Math.max(0.004, Math.min(bevel, w * 0.22, h * 0.32, d * 0.22));
  const key = `${w.toFixed(3)}x${h.toFixed(3)}x${d.toFixed(3)}b${b.toFixed(3)}`;
  const cached = beveledBoxGeoCache.get(key);
  if (cached) return cached;

  const iw = Math.max(0.004, w - 2 * b);
  const id = Math.max(0.004, d - 2 * b);
  const ih = Math.max(0.004, h - 2 * b);

  const shape = new THREE.Shape();
  shape.moveTo(-iw * 0.5, -id * 0.5);
  shape.lineTo(iw * 0.5, -id * 0.5);
  shape.lineTo(iw * 0.5, id * 0.5);
  shape.lineTo(-iw * 0.5, id * 0.5);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: ih,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 1,
  });

  // Extrude spans Z in [-b, ih + b]; center it on origin and orient depth along Y
  geo.translate(0, 0, -ih * 0.5);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();

  // Tri-planar UVs scaled cleanly in meters so wood grain, marble veins & brushed steel stay crisp
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const invScale = 0.65;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const anx = Math.abs(norm.getX(i));
    const any = Math.abs(norm.getY(i));
    const anz = Math.abs(norm.getZ(i));
    if (any >= anx && any >= anz) {
      uv.setXY(i, (px + w * 0.5) * invScale, (pz + d * 0.5) * invScale);
    } else if (anx >= anz) {
      uv.setXY(i, (pz + d * 0.5) * invScale, (py + h * 0.5) * invScale);
    } else {
      uv.setXY(i, (px + w * 0.5) * invScale, (py + h * 0.5) * invScale);
    }
  }
  uv.needsUpdate = true;
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv.array), 2));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  beveledBoxGeoCache.set(key, geo);
  return geo;
}

