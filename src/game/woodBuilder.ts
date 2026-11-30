import * as THREE from 'three';

export interface WoodPlankPanelSpec {
  /** Center X in parent space */
  cx: number;
  /** Center Y in parent space */
  cy: number;
  /** Center Z in parent space */
  cz: number;
  /** Euler rotation X */
  rotX?: number;
  /** Euler rotation Y */
  rotY?: number;
  /** Euler rotation Z */
  rotZ?: number;
  /** Total span along local X */
  width: number;
  /** Total span along local Y */
  height: number;
  /** Grain orientation along local panel axes */
  grainAxis: 'vertical' | 'horizontal';
  /** Target width of each individual plank perpendicular to grain */
  plankWidth?: number;
  /** Base thickness protruding along local +Z from local z=0 */
  plankThickness?: number;
  /** Air gap between adjacent planks */
  gap?: number;
  /** Whether to split long planks into staggered butt-joint segments */
  staggerJoints?: boolean;
  /** Optional custom tint palette */
  palette?: number[];
  /** Optional subtle age/wear darkening (0..0.35) for weathered lower boards or work surfaces */
  wearDarkening?: number;
}

export interface WoodFloorZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WoodFloorTrafficZone {
  x: number;
  z: number;
  rx: number;
  rz: number;
  /** Subtle foot-wear patina intensity in [-0.18, +0.18]: negative = darker oiled/grit wear, positive = lighter scuffed oak */
  patinaShift?: number;
}

export interface WoodFloorOptions {
  seed?: number;
  y?: number;
  thickness?: number;
  plankWidth?: number;
  plankLength?: number;
  gap?: number;
  along?: 'x' | 'z';
  palette?: number[];
  excludeRects?: WoodFloorZone[];
  trafficZones?: WoodFloorTrafficZone[];
  receiveShadow?: boolean;
}

export interface TimberPegSpec {
  x: number;
  y: number;
  z: number;
  /** Orientation axis along which the dowel protrudes */
  axis: 'x' | 'y' | 'z';
  radius?: number;
  length?: number;
  tint?: number;
}

export interface WoodPlankPlacement {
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

function createRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Eight distinct clean single-board UV regions sampled across all 7 vertical oak boards
// of /assets/aistudio/wood_shutter_diff_4k_aba6adb5.jpg, carefully avoiding the central
// horizontal iron-nail row (v ~ 0.48) so adjacent planks showcase unique authentic knots,
// heartwood grain striations, and weathered checks without nail-dot repetition.
const PLANK_UV_PATCHES: ReadonlyArray<{ u0: number; uSpan: number; v0: number; vSpan: number }> = [
  { u0: 0.025, uSpan: 0.095, v0: 0.56, vSpan: 0.4 },   // Board 1 upper (fine straight grain)
  { u0: 0.168, uSpan: 0.104, v0: 0.56, vSpan: 0.4 },   // Board 2 upper (knot & rich olive-brown grain)
  { u0: 0.168, uSpan: 0.104, v0: 0.05, vSpan: 0.39 },  // Board 2 lower (warm cathedral grain)
  { u0: 0.312, uSpan: 0.104, v0: 0.56, vSpan: 0.4 },   // Board 3 upper (bold golden-oak knot)
  { u0: 0.312, uSpan: 0.104, v0: 0.05, vSpan: 0.39 },  // Board 3 lower (deep aged amber fibers)
  { u0: 0.456, uSpan: 0.096, v0: 0.56, vSpan: 0.4 },   // Board 4 upper (weathered rustic knot)
  { u0: 0.588, uSpan: 0.102, v0: 0.05, vSpan: 0.39 },  // Board 5 lower (warm chestnut knot & checks)
  { u0: 0.728, uSpan: 0.106, v0: 0.56, vSpan: 0.4 },   // Board 6 upper (crisp honey-brown fibers)
];

function buildPlankVariantGeometry(variantIdx: number): THREE.BufferGeometry {
  // Hand-hewn medieval timber board silhouette inside [-0.5, 0.5] with subtle edge irregularity
  const wJitter =
    variantIdx % 4 === 1 ? 0.012 : variantIdx % 4 === 2 ? -0.01 : variantIdx % 4 === 3 ? 0.006 : 0.0;
  const endTaper = variantIdx % 2 === 0 ? 0.005 : -0.005;
  const shape = new THREE.Shape();
  shape.moveTo(-0.49 + wJitter, -0.496);
  shape.lineTo(0.49 + endTaper, -0.493);
  shape.lineTo(0.496 - wJitter, 0.02);
  shape.lineTo(0.488 - endTaper, 0.496);
  shape.lineTo(-0.492, 0.493);
  shape.lineTo(-0.496 + wJitter, -0.04);
  shape.closePath();

  // Crisp 2-segment chamfered bevels so board edges catch warm directional light and cast seam depth
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.8,
    bevelEnabled: true,
    bevelThickness: 0.105,
    bevelSize: 0.022,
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
  const patch = PLANK_UV_PATCHES[variantIdx % PLANK_UV_PATCHES.length];

  for (let i = 0; i < pos.count; i++) {
    // Normalize X/Y to [-0.5, 0.5], Z to [0, 1] (0 = recessed backing, 1 = exposed wood face)
    const nx = (pos.getX(i) - centerX) / sizeX;
    const ny = (pos.getY(i) - centerY) / sizeY;
    const nz = (pos.getZ(i) - bb.min.z) / sizeZ;
    pos.setXYZ(i, nx, ny, nz);

    // Grain runs strictly along local Y of the base plank geometry
    const uLocal = THREE.MathUtils.clamp(nx + 0.5 + (nz - 0.5) * 0.06, 0.02, 0.98);
    const vLocal = THREE.MathUtils.clamp(ny + 0.5 + (nz - 0.5) * 0.04, 0.02, 0.98);
    uv.setXY(
      i,
      patch.u0 + uLocal * patch.uSpan,
      patch.v0 + vLocal * patch.vSpan,
    );

    // Deep Crevice Ambient Occlusion in board seams + subtle butt-joint end-grain darkening
    const sideDist = Math.abs(nx) * 2.0;
    const endDist = Math.abs(ny) * 2.0;
    const depthAo = 0.42 + 0.58 * Math.pow(THREE.MathUtils.clamp(nz, 0, 1), 0.72);
    const sideRimShade = 1.0 - Math.max(0, sideDist - 0.76) * 0.34;
    const endJointShade = 1.0 - Math.max(0, endDist - 0.86) * 0.42;
    const ao = THREE.MathUtils.clamp(depthAo * sideRimShade * endJointShade, 0.36, 1.0);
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

let cachedPlankGeos: THREE.BufferGeometry[] | null = null;

function getPlankVariantGeometries(): THREE.BufferGeometry[] {
  if (!cachedPlankGeos) {
    cachedPlankGeos = PLANK_UV_PATCHES.map((_, idx) => buildPlankVariantGeometry(idx));
  }
  return cachedPlankGeos;
}

const DEFAULT_WOOD_PALETTE = [
  0xffffff,
  0xf2e6d6,
  0xe3d2bc,
  0xd8c3a8,
  0xc9b49a,
  0xebe0d0,
  0xd2bc9f,
  0xbfa688,
];

function hexToRgbMult(hex: number, mult: number, warmthShift = 0): { r: number; g: number; b: number } {
  const r0 = ((hex >> 16) & 255) / 255;
  const g0 = ((hex >> 8) & 255) / 255;
  const b0 = (hex & 255) / 255;
  return {
    r: THREE.MathUtils.clamp(r0 * (mult + warmthShift * 0.14), 0.14, 1.0),
    g: THREE.MathUtils.clamp(g0 * (mult + warmthShift * 0.04), 0.12, 1.0),
    b: THREE.MathUtils.clamp(b0 * (mult - warmthShift * 0.08), 0.1, 1.0),
  };
}

/**
 * Computes subtle organic floorboard patina shift at (x, z) from high-traffic workshop paths
 * (entrance, rack aisles, workbench, checkout queue). Clamped safely to [-0.22, +0.22].
 */
export function computeFloorTrafficWear(
  x: number,
  z: number,
  zones?: WoodFloorTrafficZone[],
): number {
  if (!zones || zones.length === 0) return 0;
  let totalShift = 0;
  for (let i = 0; i < zones.length; i++) {
    const zne = zones[i];
    const dx = (x - zne.x) / Math.max(0.25, zne.rx);
    const dz = (z - zne.z) / Math.max(0.25, zne.rz);
    const d2 = dx * dx + dz * dz;
    if (d2 >= 1) continue;
    const falloff = (1 - d2) * (1 - d2);
    totalShift += (zne.patinaShift ?? -0.1) * falloff;
  }
  return THREE.MathUtils.clamp(totalShift, -0.22, 0.22);
}

/**
 * Pure deterministic layout generator for 3D beveled timber plank panels.
 */
export function generateWoodPlankPanelPlacements(
  panels: WoodPlankPanelSpec[],
  opts: { seed?: number } = {},
): WoodPlankPlacement[] {
  const rand = createRng(opts.seed ?? 5151);
  const placements: WoodPlankPlacement[] = [];

  const panelEuler = new THREE.Euler();
  const panelQuat = new THREE.Quaternion();
  const grainQuat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const jitterEuler = new THREE.Euler();
  const jitterQuat = new THREE.Quaternion();
  const localPos = new THREE.Vector3();

  for (const p of panels) {
    if (p.width <= 0.02 || p.height <= 0.02) continue;
    panelEuler.set(p.rotX ?? 0, p.rotY ?? 0, p.rotZ ?? 0);
    panelQuat.setFromEuler(panelEuler);

    const palette = p.palette ?? DEFAULT_WOOD_PALETTE;
    const targetPlankW = p.plankWidth ?? 0.24;
    const baseThick = p.plankThickness ?? 0.032;
    const gap = p.gap ?? 0.011;
    const isHorizontal = p.grainAxis === 'horizontal';
    const baseWear = THREE.MathUtils.clamp(p.wearDarkening ?? 0, 0, 0.35);

    const perpSpan = isHorizontal ? p.height : p.width;
    const alongSpan = isHorizontal ? p.width : p.height;
    const count = Math.max(1, Math.round(perpSpan / targetPlankW));
    const step = perpSpan / count;

    for (let i = 0; i < count; i++) {
      const perpCenter = -perpSpan * 0.5 + (i + 0.5) * step;
      const drawW = Math.max(0.036, step - gap - (rand() - 0.5) * 0.003);

      // Optional staggered butt-joint segmentation along long boards
      const segs =
        p.staggerJoints && alongSpan > 2.0
          ? Math.max(2, Math.round(alongSpan / 1.75))
          : 1;
      const segStagger = segs > 1 && i % 2 === 1 ? (alongSpan / segs) * 0.42 : 0;

      let cursor = -alongSpan * 0.5;
      for (let s = 0; s < segs; s++) {
        const remaining = alongSpan * 0.5 - cursor;
        if (remaining < 0.08) break;
        const rawLen =
          segs === 1
            ? alongSpan
            : s === 0 && segStagger > 0
              ? segStagger + (alongSpan / segs) * 0.5
              : alongSpan / segs;
        const segLen = Math.min(remaining, Math.max(0.18, rawLen));
        const alongCenter = cursor + segLen * 0.5;
        const drawL = Math.max(0.055, segLen - (segs > 1 ? gap * 0.9 : 0));

        const lx = isHorizontal ? alongCenter : perpCenter;
        const ly = isHorizontal ? perpCenter : alongCenter;
        localPos.set(lx, ly, 0).applyQuaternion(panelQuat);
        localPos.x += p.cx;
        localPos.y += p.cy;
        localPos.z += p.cz;

        const flipEnd = rand() < 0.5 ? Math.PI : 0;
        grainQuat.setFromAxisAngle(zAxis, (isHorizontal ? Math.PI / 2 : 0) + flipEnd);

        // Subtle organic carpentry tolerance so boards read as hand-fitted timber, not sterile clones
        jitterEuler.set(
          (rand() - 0.5) * 0.011,
          (rand() - 0.5) * 0.014,
          (rand() - 0.5) * 0.01,
        );
        jitterQuat.setFromEuler(jitterEuler);
        const finalQuat = panelQuat.clone().multiply(grainQuat).multiply(jitterQuat);

        const variant = Math.floor(rand() * PLANK_UV_PATCHES.length);
        const thick = baseThick * (0.84 + rand() * 0.32);
        const hex = palette[Math.floor(rand() * palette.length)];
        // Per-board natural condition variance (aged darker boards vs fresher warm planks)
        const boardCondition = 0.89 + rand() * 0.18 - baseWear;
        const warmthShift = (rand() - 0.5) * 0.25;
        const rgb = hexToRgbMult(hex, boardCondition, warmthShift);

        placements.push({
          variant,
          px: localPos.x,
          py: localPos.y,
          pz: localPos.z,
          qx: finalQuat.x,
          qy: finalQuat.y,
          qz: finalQuat.z,
          qw: finalQuat.w,
          sx: drawW,
          sy: drawL,
          sz: thick,
          r: rgb.r,
          g: rgb.g,
          b: rgb.b,
        });

        cursor += segLen;
      }
    }
  }

  return placements;
}

/**
 * Pure deterministic layout generator for 3D beveled wooden floorboards with staggered joints,
 * board-condition variance, and optional organic traffic-wear patina.
 */
export function generateWoodFloorPlacements(
  zone: WoodFloorZone,
  opts: WoodFloorOptions = {},
): WoodPlankPlacement[] {
  const rand = createRng(opts.seed ?? 6262);
  const palette = opts.palette ?? DEFAULT_WOOD_PALETTE;
  const baseY = opts.y ?? 0.002;
  const thickness = opts.thickness ?? 0.026;
  const targetW = opts.plankWidth ?? 0.3;
  const targetL = opts.plankLength ?? 2.25;
  const gap = opts.gap ?? 0.014;
  const along = opts.along ?? 'z';

  const placements: WoodPlankPlacement[] = [];

  // Rotate base plank (-PI/2 around X) so local Z depth points +Y upward,
  // and local Y grain runs along world -Z (or rotated 90 deg for world X).
  const baseQuat = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0),
    -Math.PI / 2,
  );
  const yawQuat = new THREE.Quaternion();
  const jitterEuler = new THREE.Euler();
  const jitterQuat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  const perpMin = along === 'z' ? zone.minX : zone.minZ;
  const perpMax = along === 'z' ? zone.maxX : zone.maxZ;
  const lenMin = along === 'z' ? zone.minZ : zone.minX;
  const lenMax = along === 'z' ? zone.maxZ : zone.maxX;

  const perpSpan = perpMax - perpMin;
  const cols = Math.max(1, Math.round(perpSpan / targetW));
  const stepP = perpSpan / cols;

  for (let c = 0; c < cols; c++) {
    const pCenter = perpMin + (c + 0.5) * stepP;
    const drawW = Math.max(0.11, stepP - gap);
    let cursor = lenMin;
    const staggerOffset = ((c * 5) % 4) * (targetL * 0.24);
    let firstSeg = true;

    while (cursor < lenMax - 0.12) {
      const rem = lenMax - cursor;
      const segL =
        firstSeg && staggerOffset > 0.22
          ? Math.min(rem, staggerOffset + targetL * 0.42)
          : Math.min(rem, targetL * (0.74 + rand() * 0.42));
      firstSeg = false;
      if (segL < 0.16) break;

      const lCenter = cursor + segL * 0.5;
      const cx = along === 'z' ? pCenter : lCenter;
      const cz = along === 'z' ? lCenter : pCenter;

      let skip = false;
      if (opts.excludeRects) {
        for (const er of opts.excludeRects) {
          if (cx > er.minX && cx < er.maxX && cz > er.minZ && cz < er.maxZ) {
            skip = true;
            break;
          }
        }
      }

      if (!skip) {
        const variant = Math.floor(rand() * PLANK_UV_PATCHES.length);
        // Slight height relief variation between aged boards so oblique sunlight catches seams
        const h = thickness * (0.86 + rand() * 0.28);
        const flipEnd = rand() < 0.5 ? Math.PI : 0;
        const baseYaw = along === 'z' ? flipEnd : Math.PI / 2 + flipEnd;
        yawQuat.setFromAxisAngle(zAxis, baseYaw + (rand() - 0.5) * 0.011);
        jitterEuler.set((rand() - 0.5) * 0.009, (rand() - 0.5) * 0.009, 0);
        jitterQuat.setFromEuler(jitterEuler);

        const finalQuat = baseQuat.clone().multiply(yawQuat).multiply(jitterQuat);
        const drawL = Math.max(0.14, segL - gap);

        const hex = palette[Math.floor(rand() * palette.length)];
        const trafficShift = computeFloorTrafficWear(cx, cz, opts.trafficZones);
        const boardCondition = 0.88 + rand() * 0.2 + trafficShift;
        const warmthShift = (rand() - 0.5) * 0.26;
        const rgb = hexToRgbMult(hex, boardCondition, warmthShift);

        placements.push({
          variant,
          px: cx,
          py: baseY,
          pz: cz,
          qx: finalQuat.x,
          qy: finalQuat.y,
          qz: finalQuat.z,
          qw: finalQuat.w,
          sx: drawW,
          sy: drawL,
          sz: h,
          r: rgb.r,
          g: rgb.g,
          b: rgb.b,
        });
      }

      cursor += segL;
    }
  }

  return placements;
}

function commitPlankPlacements(
  parent: THREE.Group,
  placements: WoodPlankPlacement[],
  material: THREE.Material,
  castShadow: boolean,
  receiveShadow: boolean,
): THREE.InstancedMesh[] {
  const geos = getPlankVariantGeometries();
  const buckets: WoodPlankPlacement[][] = geos.map(() => []);
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    buckets[p.variant % geos.length].push(p);
  }

  const created: THREE.InstancedMesh[] = [];
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  buckets.forEach((items, vIdx) => {
    if (items.length === 0) return;
    const inst = new THREE.InstancedMesh(geos[vIdx], material, items.length);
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

export function buildWoodPlankPanelsInstanced(
  parent: THREE.Group,
  panels: WoodPlankPanelSpec[],
  material: THREE.Material,
  opts: { seed?: number; castShadow?: boolean; receiveShadow?: boolean } = {},
): THREE.InstancedMesh[] {
  const placements = generateWoodPlankPanelPlacements(panels, opts);
  return commitPlankPlacements(
    parent,
    placements,
    material,
    opts.castShadow ?? true,
    opts.receiveShadow ?? true,
  );
}

export function buildWoodFloorPlanks(
  parent: THREE.Group,
  zone: WoodFloorZone,
  material: THREE.Material,
  opts: WoodFloorOptions = {},
): THREE.InstancedMesh[] {
  const placements = generateWoodFloorPlacements(zone, opts);
  return commitPlankPlacements(
    parent,
    placements,
    material,
    false,
    opts.receiveShadow ?? true,
  );
}

let cachedPegGeo: THREE.BufferGeometry | null = null;

function getTimberPegGeometry(): THREE.BufferGeometry {
  if (!cachedPegGeo) {
    cachedPegGeo = new THREE.CylinderGeometry(0.85, 1.0, 1.0, 6);
  }
  return cachedPegGeo;
}

/**
 * Instanced wooden mortise-and-tenon dowel pegs for medieval timber joints
 * (post-beam junctions, knee braces, door rails, and rack carpentry).
 */
export function buildTimberPegsInstanced(
  parent: THREE.Group,
  pegs: TimberPegSpec[],
  material: THREE.Material,
  opts: { castShadow?: boolean; receiveShadow?: boolean } = {},
): THREE.InstancedMesh | null {
  if (pegs.length === 0) return null;
  const inst = new THREE.InstancedMesh(getTimberPegGeometry(), material, pegs.length);
  inst.castShadow = opts.castShadow ?? false;
  inst.receiveShadow = opts.receiveShadow ?? true;

  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();
  const xAxis = new THREE.Vector3(1, 0, 0);
  const zAxis = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i < pegs.length; i++) {
    const p = pegs[i];
    const r = p.radius ?? 0.022;
    const len = p.length ?? 0.036;
    pos.set(p.x, p.y, p.z);
    if (p.axis === 'x') {
      quat.setFromAxisAngle(zAxis, -Math.PI / 2);
    } else if (p.axis === 'z') {
      quat.setFromAxisAngle(xAxis, Math.PI / 2);
    } else {
      quat.identity();
    }
    scale.set(r, len, r);
    mat4.compose(pos, quat, scale);
    inst.setMatrixAt(i, mat4);
    color.setHex(p.tint ?? 0xffffff);
    inst.setColorAt(i, color);
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  parent.add(inst);
  return inst;
}
