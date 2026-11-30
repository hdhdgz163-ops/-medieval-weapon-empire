import * as THREE from 'three';
import { MasonryCutout } from './masonryBuilder';

export type BrickBondMode = 'running' | 'soldier' | 'header';

export interface BrickSootConfig {
  mode: 'radial' | 'top' | 'bottom';
  /** Maximum darkening strength in [0, 0.65] */
  intensity: number;
  /** Radial center in segment local U (default 0) */
  uCenter?: number;
  /** Radial center in segment local V (default 0) */
  vCenter?: number;
  /** Falloff radius in meters for 'radial', or band height in meters for 'top'/'bottom' */
  radius?: number;
}

export interface BrickWallSegment {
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
  /** Offset along local +Z where brick back embeds into mortar bed */
  depthOffset: number;
  /** Brick laying bond pattern */
  bond?: BrickBondMode;
  /** Optional scale multiplier for brick dimensions (default 1.0) */
  brickScale?: number;
  /** Rectangular cutouts in local (u in [-length/2, length/2], v in [0, height]) */
  cutouts?: MasonryCutout[];
  /** Optional realistic heat/smoke darkening gradient */
  soot?: BrickSootConfig;
}

export interface BrickBuildOptions {
  seed?: number;
  palette?: number[];
  brickScale?: number;
  minProtrusion?: number;
  maxProtrusion?: number;
  mortarGap?: number;
  /** Subtle contact-shadow darkening along brick panel borders abutting stone masonry (0..0.35) */
  edgeDarkening?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export interface BrickArchSpec {
  /** World/group X of arch springline center */
  cx: number;
  /** World/group Y of arch springline */
  cy: number;
  /** World/group Z of arch center */
  cz: number;
  /** Yaw rotation around Y (0 faces +Z) */
  rotY?: number;
  /** Horizontal radius from center to arch centerline */
  radiusX: number;
  /** Vertical radius from springline to arch crown centerline */
  radiusY: number;
  /** Radial thickness of each brick voussoir (height in radial direction) */
  archThickness: number;
  /** Depth of arch bricks along local Z */
  depth: number;
  /** Number of radial bricks along the arch */
  brickCount: number;
  /** Starting angle in radians (default 0.06 near right springer) */
  startAngle?: number;
  /** Ending angle in radians (default PI - 0.06 near left springer) */
  endAngle?: number;
  /** Optional central gap for a separate stone keystone */
  skipCenterKeystone?: boolean;
  /** Realistic firebox-mouth soot darkening concentrated toward arch crown (0..0.6) */
  sootIntensity?: number;
}

export interface BrickPlacement {
  variant: number;
  px: number;
  py: number;
  pz: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
  sx: number;
  sy: number;
  sz: number;
  r: number;
  g: number;
  b: number;
}

/** Natural hand-fired terracotta, russet, burnt-orange, ochre, and smoked clay brick tints */
export const MEDIEVAL_BRICK_PALETTE: ReadonlyArray<number> = [
  0xffffff,
  0xf5e8df,
  0xe8d4c6,
  0xfae2cf,
  0xdcc7ba,
  0xf0d6c2,
  0xcfb8ac,
  0xe4cbb8,
];

function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 6 subtle hand-molded medieval clay brick silhouettes within [-0.5, +0.5]
// Gently worn/chipped corners so every brick reads as real fired clay rather than a sterile box
const BRICK_OUTLINES: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [
    [-0.485, -0.455],
    [0.48, -0.47],
    [0.495, -0.18],
    [0.475, 0.45],
    [-0.12, 0.485],
    [-0.49, 0.44],
  ],
  [
    [-0.475, -0.47],
    [0.14, -0.485],
    [0.49, -0.44],
    [0.48, 0.465],
    [-0.46, 0.47],
    [-0.495, 0.14],
  ],
  [
    [-0.49, -0.445],
    [0.465, -0.465],
    [0.49, 0.24],
    [0.445, 0.48],
    [-0.475, 0.46],
    [-0.485, -0.1],
  ],
  [
    [-0.465, -0.48],
    [0.485, -0.45],
    [0.48, 0.44],
    [0.18, 0.485],
    [-0.48, 0.455],
    [-0.495, -0.22],
  ],
  [
    [-0.485, -0.46],
    [0.475, -0.475],
    [0.49, 0.46],
    [-0.36, 0.485],
    [-0.49, 0.36],
  ],
  [
    [-0.48, -0.465],
    [0.46, -0.48],
    [0.495, -0.34],
    [0.48, 0.47],
    [-0.475, 0.465],
  ],
];

// 6 verified clean interior clay brick UV patches sampled directly from
// /assets/aistudio/stacked_brick_wall_diff_4k_4368688c.jpg
// avoiding dark mortar seams so each 3D brick carries authentic fired clay texture & mineral grain
const BRICK_UV_PATCHES: ReadonlyArray<{ u0: number; v0: number; uSpan: number; vSpan: number }> = [
  { u0: 0.242, v0: 0.722, uSpan: 0.042, vSpan: 0.026 },
  { u0: 0.612, v0: 0.762, uSpan: 0.042, vSpan: 0.026 },
  { u0: 0.452, v0: 0.562, uSpan: 0.042, vSpan: 0.026 },
  { u0: 0.762, v0: 0.362, uSpan: 0.042, vSpan: 0.026 },
  { u0: 0.712, v0: 0.622, uSpan: 0.042, vSpan: 0.026 },
  { u0: 0.312, v0: 0.282, uSpan: 0.042, vSpan: 0.026 },
];

function buildBrickVariantGeometry(variantIdx: number): THREE.BufferGeometry {
  const pts = BRICK_OUTLINES[variantIdx % BRICK_OUTLINES.length];
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.82,
    bevelEnabled: true,
    bevelThickness: 0.088,
    bevelSize: 0.036,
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
  const patch = BRICK_UV_PATCHES[variantIdx % BRICK_UV_PATCHES.length];

  for (let i = 0; i < pos.count; i++) {
    // Normalize X/Y to [-0.5, 0.5] and Z to [0, 1] (0 = mortar back, 1 = exposed clay face)
    const nx = (pos.getX(i) - centerX) / sizeX;
    const ny = (pos.getY(i) - centerY) / sizeY;
    const nz = (pos.getZ(i) - bb.min.z) / sizeZ;
    pos.setXYZ(i, nx, ny, nz);

    // Map UVs onto a single authentic clay brick interior from the attached 4K photograph
    const uLocal = nx + 0.5 + (nz - 0.5) * 0.08;
    const vLocal = ny + 0.5 + (nz - 0.5) * 0.08;
    uv.setXY(
      i,
      patch.u0 + THREE.MathUtils.clamp(uLocal, 0.02, 0.98) * patch.uSpan,
      patch.v0 + THREE.MathUtils.clamp(vLocal, 0.02, 0.98) * patch.vSpan,
    );

    // Deep Crevice AO: darker inside mortar bed & joints, crisp natural clay warmth on proud face
    const edgeDist = Math.max(Math.abs(nx), Math.abs(ny)) * 2.0;
    const depthAo = 0.46 + 0.54 * Math.pow(THREE.MathUtils.clamp(nz, 0, 1), 0.76);
    const rimShade = 1.0 - Math.max(0, edgeDist - 0.74) * 0.2;
    const ao = THREE.MathUtils.clamp(depthAo * rimShade, 0.44, 1.0);
    colors[i * 3] = ao;
    colors[i * 3 + 1] = ao;
    colors[i * 3 + 2] = ao;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv2', new THREE.BufferAttribute(new Float32Array(uv.array), 2));
  pos.needsUpdate = true;
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

let cachedBrickVariants: THREE.BufferGeometry[] | null = null;

function getBrickVariantGeometries(): THREE.BufferGeometry[] {
  if (!cachedBrickVariants) {
    cachedBrickVariants = BRICK_OUTLINES.map((_, idx) => buildBrickVariantGeometry(idx));
  }
  return cachedBrickVariants;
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
 * Computes a realistic soot/heat darkening multiplier in [0.35, 1.0] for brick masonry
 * near forge fireboxes, chimney flues, or damp plinth bases.
 */
export function computeBrickSootMultiplier(
  u: number,
  v: number,
  height: number,
  soot?: BrickSootConfig,
): number {
  if (!soot || soot.intensity <= 0) return 1.0;
  const maxDark = THREE.MathUtils.clamp(soot.intensity, 0, 0.65);

  if (soot.mode === 'top') {
    const band = Math.max(0.15, soot.radius ?? height * 0.65);
    const distFromTop = Math.max(0, height - v);
    const t = THREE.MathUtils.clamp(1 - distFromTop / band, 0, 1);
    return THREE.MathUtils.clamp(1 - maxDark * t * t, 0.35, 1.0);
  }

  if (soot.mode === 'bottom') {
    const band = Math.max(0.15, soot.radius ?? height * 0.45);
    const distFromBottom = Math.max(0, v);
    const t = THREE.MathUtils.clamp(1 - distFromBottom / band, 0, 1);
    return THREE.MathUtils.clamp(1 - maxDark * t * t, 0.35, 1.0);
  }

  // 'radial' — heat/smoke darkening centered around a forge opening or flue throat
  const uc = soot.uCenter ?? 0;
  const vc = soot.vCenter ?? height * 0.5;
  const rad = Math.max(0.2, soot.radius ?? 1.1);
  // Smoke rises slightly faster vertically than horizontally
  const du = (u - uc) / rad;
  const dv = (v - vc) / (rad * 1.25);
  const dist = Math.hypot(du, dv);
  const t = THREE.MathUtils.clamp(1 - dist, 0, 1);
  return THREE.MathUtils.clamp(1 - maxDark * t * t, 0.35, 1.0);
}

function applySootTint(hex: number, sootMult: number): { r: number; g: number; b: number } {
  const baseR = ((hex >> 16) & 255) / 255;
  const baseG = ((hex >> 8) & 255) / 255;
  const baseB = (hex & 255) / 255;
  // Soot slightly desaturates red clay toward warm smoked charcoal
  const sootAmt = 1 - sootMult;
  return {
    r: THREE.MathUtils.clamp(baseR * (1 - sootAmt * 1.04), 0.14, 1.0),
    g: THREE.MathUtils.clamp(baseG * (1 - sootAmt * 0.98), 0.12, 1.0),
    b: THREE.MathUtils.clamp(baseB * (1 - sootAmt * 0.92), 0.11, 1.0),
  };
}

/**
 * Pure deterministic layout generator for 3D brick wall courses (running, soldier, header).
 * Exported for unit testing and shared by buildBrickMasonryInstanced.
 */
export function generateBrickWallPlacements(
  segments: BrickWallSegment[],
  opts: BrickBuildOptions = {},
): BrickPlacement[] {
  const rand = createRng(opts.seed ?? 5519);
  const palette = opts.palette ?? MEDIEVAL_BRICK_PALETTE;
  const globalScale = opts.brickScale ?? 1.0;
  const minProt = opts.minProtrusion ?? 0.03;
  const maxProt = opts.maxProtrusion ?? 0.052;
  const mortarGap = opts.mortarGap ?? 0.012;
  const edgeDarkening = THREE.MathUtils.clamp(opts.edgeDarkening ?? 0, 0, 0.35);

  const computeEdgeContactMult = (
    uCenter: number,
    vCenter: number,
    halfLen: number,
    height: number,
    isSingleCourseBand: boolean,
  ): number => {
    if (edgeDarkening <= 0) return 1.0;
    const edgeBandU = Math.min(0.28, halfLen * 0.35);
    const distU = Math.max(0, halfLen - Math.abs(uCenter));
    const uFactor = edgeBandU > 0.01 ? Math.max(0, 1 - distU / edgeBandU) : 0;
    let vFactor = 0;
    if (!isSingleCourseBand && height > 0.38) {
      const edgeBandV = Math.min(0.24, height * 0.28);
      const distV = Math.min(vCenter, Math.max(0, height - vCenter));
      vFactor = edgeBandV > 0.01 ? Math.max(0, 1 - distV / edgeBandV) : 0;
    } else if (isSingleCourseBand) {
      // Soldier bands sit inset directly between upper & lower stone courses
      vFactor = 0.28;
    }
    const contact = Math.max(uFactor * uFactor, vFactor * vFactor);
    return THREE.MathUtils.clamp(1 - edgeDarkening * contact, 0.62, 1.0);
  };

  const placements: BrickPlacement[] = [];
  const wallQuat = new THREE.Quaternion();
  const jitterEuler = new THREE.Euler();
  const jitterQuat = new THREE.Quaternion();
  const wallAxisY = new THREE.Vector3(0, 1, 0);
  const localVec = new THREE.Vector3();

  for (const seg of segments) {
    if (seg.length <= 0.05 || seg.height <= 0.05) continue;
    wallQuat.setFromAxisAngle(wallAxisY, seg.rotY);
    const halfLen = seg.length * 0.5;
    const bond: BrickBondMode = seg.bond ?? 'running';
    const scale = (seg.brickScale ?? 1.0) * globalScale;

    if (bond === 'soldier') {
      // Vertical upright brick course (ideal for sills, horizontal bands, and lintel trim)
      const brickWNom = 0.098 * scale;
      let uCursor = -halfLen + 0.005;
      while (uCursor < halfLen - 0.03) {
        const remU = halfLen - uCursor - 0.005;
        const brickW = Math.min(remU, brickWNom * (0.91 + rand() * 0.18));
        if (brickW < 0.045) break;

        const uCenter = uCursor + brickW * 0.5;
        const vCenter = seg.height * 0.5 + (rand() - 0.5) * 0.004;
        const wDraw = Math.max(0.038, brickW - mortarGap);
        const hDraw = Math.max(0.06, seg.height - mortarGap * 1.15);

        if (
          !overlapsCutout(
            uCenter - wDraw * 0.48,
            uCenter + wDraw * 0.48,
            vCenter - hDraw * 0.48,
            vCenter + hDraw * 0.48,
            seg.cutouts,
          )
        ) {
          const prot = minProt + rand() * (maxProt - minProt);
          localVec.set(uCenter, vCenter, seg.depthOffset);
          localVec.applyQuaternion(wallQuat);
          localVec.x += seg.cx;
          localVec.y += seg.cy;
          localVec.z += seg.cz;

          jitterEuler.set(
            (rand() - 0.5) * 0.012,
            (rand() - 0.5) * 0.014,
            (rand() - 0.5) * 0.016,
          );
          jitterQuat.setFromEuler(jitterEuler);
          const finalQuat = wallQuat.clone().multiply(jitterQuat);

          const sootMult = computeBrickSootMultiplier(uCenter, vCenter, seg.height, seg.soot);
          const edgeMult = computeEdgeContactMult(uCenter, vCenter, halfLen, seg.height, true);
          const tinted = applySootTint(palette[Math.floor(rand() * palette.length)], sootMult * edgeMult);

          placements.push({
            variant: Math.floor(rand() * BRICK_OUTLINES.length),
            px: localVec.x,
            py: localVec.y,
            pz: localVec.z,
            qx: finalQuat.x,
            qy: finalQuat.y,
            qz: finalQuat.z,
            qw: finalQuat.w,
            sx: wDraw,
            sy: hDraw,
            sz: prot,
            r: tinted.r,
            g: tinted.g,
            b: tinted.b,
          });
        }
        uCursor += brickW;
      }
      continue;
    }

    // Running bond or header bond horizontal courses
    const courseHNom = (bond === 'header' ? 0.096 : 0.104) * scale;
    const brickLNom = (bond === 'header' ? 0.165 : 0.255) * scale;

    let vCursor = 0.006;
    let rowIdx = 0;

    while (vCursor < seg.height - 0.03) {
      const remV = seg.height - vCursor - 0.006;
      const courseH = Math.min(remV, courseHNom * (0.91 + rand() * 0.18));
      if (courseH < 0.048) break;

      const isOddRow = rowIdx % 2 === 1;
      let uCursor = -halfLen + 0.006;
      let isFirstInRow = true;

      while (uCursor < halfLen - 0.03) {
        const remU = halfLen - uCursor - 0.006;
        // Authentic medieval Flemish/running-bond variation: half-brick starters + occasional shorter header bats
        let targetL: number;
        if (isFirstInRow && isOddRow) {
          targetL = brickLNom * (0.46 + rand() * 0.1);
        } else if (bond === 'running' && rand() < 0.15) {
          targetL = brickLNom * (0.64 + rand() * 0.16);
        } else {
          targetL = brickLNom * (0.88 + rand() * 0.28);
        }
        isFirstInRow = false;

        const brickL = Math.min(remU, targetL);
        if (brickL < 0.055) break;

        const uCenter = uCursor + brickL * 0.5;
        const vCenter = vCursor + courseH * 0.5 + (rand() - 0.5) * 0.004;
        const wDraw = Math.max(0.045, brickL - mortarGap);
        const hDraw = Math.max(0.042, courseH - mortarGap);

        if (
          !overlapsCutout(
            uCenter - wDraw * 0.48,
            uCenter + wDraw * 0.48,
            vCenter - hDraw * 0.48,
            vCenter + hDraw * 0.48,
            seg.cutouts,
          )
        ) {
          const prot = minProt + rand() * (maxProt - minProt);
          localVec.set(uCenter, vCenter, seg.depthOffset);
          localVec.applyQuaternion(wallQuat);
          localVec.x += seg.cx;
          localVec.y += seg.cy;
          localVec.z += seg.cz;

          jitterEuler.set(
            (rand() - 0.5) * 0.015,
            (rand() - 0.5) * 0.016,
            (rand() - 0.5) * 0.02,
          );
          jitterQuat.setFromEuler(jitterEuler);
          const finalQuat = wallQuat.clone().multiply(jitterQuat);

          const sootMult = computeBrickSootMultiplier(uCenter, vCenter, seg.height, seg.soot);
          const edgeMult = computeEdgeContactMult(uCenter, vCenter, halfLen, seg.height, false);
          const tinted = applySootTint(palette[Math.floor(rand() * palette.length)], sootMult * edgeMult);

          placements.push({
            variant: Math.floor(rand() * BRICK_OUTLINES.length),
            px: localVec.x,
            py: localVec.y,
            pz: localVec.z,
            qx: finalQuat.x,
            qy: finalQuat.y,
            qz: finalQuat.z,
            qw: finalQuat.w,
            sx: wDraw,
            sy: hDraw,
            sz: prot,
            r: tinted.r,
            g: tinted.g,
            b: tinted.b,
          });
        }

        uCursor += brickL;
      }

      vCursor += courseH;
      rowIdx++;
    }
  }

  return placements;
}

/**
 * Pure deterministic layout generator for radial 3D brick voussoir arches
 * (forge openings, windows, doorways, and stone-and-brick colonnade accents).
 */
export function generateBrickArchPlacements(
  arches: BrickArchSpec[],
  opts: { seed?: number; palette?: ReadonlyArray<number>; mortarGap?: number } = {},
): BrickPlacement[] {
  const rand = createRng(opts.seed ?? 6421);
  const palette = opts.palette ?? MEDIEVAL_BRICK_PALETTE;
  const mortarGap = opts.mortarGap ?? 0.013;

  const placements: BrickPlacement[] = [];
  const archQuat = new THREE.Quaternion();
  const radialQuat = new THREE.Quaternion();
  const jitterQuat = new THREE.Quaternion();
  const jitterEuler = new THREE.Euler();
  const yAxis = new THREE.Vector3(0, 1, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);
  const localPos = new THREE.Vector3();

  for (const arch of arches) {
    const count = Math.max(3, Math.floor(arch.brickCount));
    const startA = arch.startAngle ?? 0.05;
    const endA = arch.endAngle ?? Math.PI - 0.05;
    const sweep = endA - startA;
    if (sweep <= 0.05) continue;

    archQuat.setFromAxisAngle(yAxis, arch.rotY ?? 0);
    const centerIdx = Math.floor(count / 2);

    // Estimate arc length per voussoir for crisp wedge width with mortar gap
    const avgRadius = Math.hypot(arch.radiusX, arch.radiusY) * 0.7071;
    const nominalArcStep = (sweep * avgRadius) / count;

    for (let i = 0; i < count; i++) {
      if (arch.skipCenterKeystone && i === centerIdx) continue;

      const t = (i + 0.5) / count;
      const angle = startA + sweep * t;

      // Position on elliptical centerline; tangent determines radial orientation
      const lx = Math.cos(angle) * arch.radiusX;
      const ly = Math.sin(angle) * arch.radiusY;
      // Tangent vector of ellipse: (-radiusX * sin(a), radiusY * cos(a))
      const tx = -arch.radiusX * Math.sin(angle);
      const ty = arch.radiusY * Math.cos(angle);
      const tangentAngle = Math.atan2(ty, tx);

      // Slight radial stagger for hand-laid medieval arch character
      const radialJitter = (rand() - 0.5) * 0.008;
      const depthJitter = (rand() - 0.5) * 0.012;

      localPos.set(
        lx + Math.cos(angle) * radialJitter,
        ly + Math.sin(angle) * radialJitter,
        -arch.depth * 0.5 + depthJitter,
      );
      localPos.applyQuaternion(archQuat);
      localPos.x += arch.cx;
      localPos.y += arch.cy;
      localPos.z += arch.cz;

      // Local +X runs along tangent, local +Y runs radially outward
      radialQuat.setFromAxisAngle(zAxis, tangentAngle);
      jitterEuler.set(
        (rand() - 0.5) * 0.014,
        (rand() - 0.5) * 0.014,
        (rand() - 0.5) * 0.018,
      );
      jitterQuat.setFromEuler(jitterEuler);
      const finalQuat = archQuat.clone().multiply(radialQuat).multiply(jitterQuat);

      // Soot darkening peaks at arch crown (sin(angle) = 1) directly above firebox flames
      const crownFactor = Math.max(0, Math.sin(angle));
      const sootIntensity = THREE.MathUtils.clamp(arch.sootIntensity ?? 0, 0, 0.6);
      const sootMult = THREE.MathUtils.clamp(1 - sootIntensity * crownFactor * crownFactor, 0.4, 1.0);
      const tinted = applySootTint(palette[Math.floor(rand() * palette.length)], sootMult);

      const brickWidth = Math.max(0.05, nominalArcStep - mortarGap);
      const brickHeight = Math.max(0.06, arch.archThickness * (0.96 + rand() * 0.08));
      const brickDepth = Math.max(0.04, arch.depth * (0.96 + rand() * 0.08));

      placements.push({
        variant: Math.floor(rand() * BRICK_OUTLINES.length),
        px: localPos.x,
        py: localPos.y,
        pz: localPos.z,
        qx: finalQuat.x,
        qy: finalQuat.y,
        qz: finalQuat.z,
        qw: finalQuat.w,
        sx: brickWidth,
        sy: brickHeight,
        sz: brickDepth,
        r: tinted.r,
        g: tinted.g,
        b: tinted.b,
      });
    }
  }

  return placements;
}

function commitPlacementsToInstancedMeshes(
  parent: THREE.Group,
  placements: BrickPlacement[],
  material: THREE.Material,
  castShadow: boolean,
  receiveShadow: boolean,
): THREE.InstancedMesh[] {
  const variantGeos = getBrickVariantGeometries();
  const buckets: BrickPlacement[][] = variantGeos.map(() => []);
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    buckets[p.variant % variantGeos.length].push(p);
  }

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
      pos.set(it.px, it.py, it.pz);
      quat.set(it.qx, it.qy, it.qz, it.qw);
      scale.set(it.sx, it.sy, it.sz);
      mat4.compose(pos, quat, scale);
      inst.setMatrixAt(i, mat4);
      color.setRGB(it.r, it.g, it.b);
      inst.setColorAt(i, color);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    parent.add(inst);
    created.push(inst);
  });

  return created;
}

export function buildBrickMasonryInstanced(
  parent: THREE.Group,
  segments: BrickWallSegment[],
  material: THREE.Material,
  opts: BrickBuildOptions = {},
): THREE.InstancedMesh[] {
  const placements = generateBrickWallPlacements(segments, opts);
  return commitPlacementsToInstancedMeshes(
    parent,
    placements,
    material,
    opts.castShadow ?? true,
    opts.receiveShadow ?? true,
  );
}

export function buildBrickArchInstanced(
  parent: THREE.Group,
  arches: BrickArchSpec[],
  material: THREE.Material,
  opts: {
    seed?: number;
    palette?: ReadonlyArray<number>;
    mortarGap?: number;
    castShadow?: boolean;
    receiveShadow?: boolean;
  } = {},
): THREE.InstancedMesh[] {
  const placements = generateBrickArchPlacements(arches, opts);
  return commitPlacementsToInstancedMeshes(
    parent,
    placements,
    material,
    opts.castShadow ?? true,
    opts.receiveShadow ?? true,
  );
}
