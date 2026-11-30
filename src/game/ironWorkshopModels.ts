import * as THREE from 'three';
import { WEAPON_ORDER } from './economy';
import {
  createWeaponMeshById,
  ShopMaterials,
} from './weaponModels';
import { RackCategoryId, WeaponId } from './types';
import {
  addContactAoBox,
  addContactAoStrip,
  addCornerCreviceAo,
  addHearthFloorGlow,
  buildIrregularFloorPavers,
  buildStoneMasonryInstanced,
  createBeveledBoxGeometry,
  MasonryWallSegment,
} from './masonryBuilder';
import {
  buildWoodPlankPanelsInstanced,
  WoodPlankPanelSpec,
} from './woodBuilder';
import {
  BrickArchSpec,
  BrickWallSegment,
  buildBrickArchInstanced,
  buildBrickMasonryInstanced,
} from './brickBuilder';
import {
  buildForgeWingAndHallDecals,
  buildSurfaceDecals,
  buildWorkshopFloorDecals,
  FloorDecalPlacement,
  generateWallSootPlacements,
} from './decalSystem';

const CHARRED_WOOD_PALETTE = [0x8c6d53, 0x765a44, 0x99795d, 0x664d39, 0x82634b];

interface RivetSpec {
  x: number;
  y: number;
  z: number;
  rx?: number;
  ry?: number;
  rz?: number;
  scale?: number;
}

let cachedRivetGeo: THREE.BufferGeometry | null = null;
function getRivetGeometry(): THREE.BufferGeometry {
  if (!cachedRivetGeo) {
    cachedRivetGeo = new THREE.CylinderGeometry(0.017, 0.022, 0.024, 6);
  }
  return cachedRivetGeo;
}

/** Instanced forged-iron dome-head rivets & bolt heads for hoods, bands, straps, and frames. */
function addIronRivetsInstanced(
  parent: THREE.Group,
  rivets: RivetSpec[],
  material: THREE.Material,
): void {
  if (rivets.length === 0) return;
  const inst = new THREE.InstancedMesh(getRivetGeometry(), material, rivets.length);
  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scl = new THREE.Vector3();
  for (let i = 0; i < rivets.length; i++) {
    const r = rivets[i];
    pos.set(r.x, r.y, r.z);
    euler.set(r.rx ?? 0, r.ry ?? 0, r.rz ?? 0);
    quat.setFromEuler(euler);
    scl.setScalar(r.scale ?? 1.0);
    mat4.compose(pos, quat, scl);
    inst.setMatrixAt(i, mat4);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.computeBoundingSphere();
  parent.add(inst);
}

let cachedAshMat: THREE.MeshStandardMaterial | null = null;
let cachedCoalLumpMat: THREE.MeshStandardMaterial | null = null;
let cachedFlueCavityMat: THREE.MeshStandardMaterial | null = null;
let cachedSoftSmokeMat: THREE.MeshBasicMaterial | null = null;

function getSoftSmokeMaterial(): THREE.MeshBasicMaterial {
  if (cachedSoftSmokeMat) return cachedSoftSmokeMat;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.06, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0.0, 'rgba(66, 62, 58, 0.52)');
  grad.addColorStop(0.42, 'rgba(78, 74, 70, 0.28)');
  grad.addColorStop(0.75, 'rgba(92, 88, 84, 0.09)');
  grad.addColorStop(1.0, 'rgba(92, 88, 84, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedSoftSmokeMat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  return cachedSoftSmokeMat;
}

function getForgeDetailMaterials() {
  if (!cachedAshMat) {
    cachedAshMat = new THREE.MeshStandardMaterial({
      color: 0x66625c,
      roughness: 0.98,
      metalness: 0.0,
    });
  }
  if (!cachedCoalLumpMat) {
    cachedCoalLumpMat = new THREE.MeshStandardMaterial({
      color: 0x1b1a1c,
      roughness: 0.72,
      metalness: 0.14,
    });
  }
  if (!cachedFlueCavityMat) {
    cachedFlueCavityMat = new THREE.MeshStandardMaterial({
      color: 0x0b0a0a,
      roughness: 0.99,
      metalness: 0.0,
    });
  }
  return {
    ashMat: cachedAshMat,
    coalLumpMat: cachedCoalLumpMat,
    flueCavityMat: cachedFlueCavityMat,
  };
}

export interface SmokeSpriteRef {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

export interface IronWorkshopRefs {
  tier3Group: THREE.Group;
  doorLeftIron: THREE.Group;
  doorRightIron: THREE.Group;
  fireShaderMaterials: THREE.ShaderMaterial[];
  smokeSprites: SmokeSpriteRef[];
  heatShimmerMeshes: THREE.Mesh[];
  rackSlots3: Record<WeaponId, THREE.Group[]>;
  rackPedestals3: Record<WeaponId, THREE.Mesh[]>;
  tier3ClearanceRack: THREE.Group;
  interactables: THREE.Object3D[];
}

const FLAME_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float heightFactor = smoothstep(0.0, 1.0, uv.y);
    float wave = sin(uTime * 6.5 + pos.y * 5.2 + uSeed * 3.1) * 0.045
               + cos(uTime * 11.2 + pos.x * 8.0 + uSeed) * 0.025;
    pos.x += wave * heightFactor;
    pos.z += sin(uTime * 5.1 + pos.y * 4.4 + uSeed) * 0.03 * heightFactor;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLAME_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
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

  void main() {
    float y = vUv.y;
    float x = (vUv.x - 0.5) * 2.0;
    float n = noise(vec2(vUv.x * 4.5 + uSeed, vUv.y * 3.5 - uTime * 3.8));
    float n2 = noise(vec2(vUv.x * 8.0 - uTime * 1.4, vUv.y * 6.0 - uTime * 5.4));
    float combined = n * 0.65 + n2 * 0.35;

    float widthMask = 1.0 - smoothstep(0.18, 0.92, abs(x) + y * 0.42 - combined * 0.32);
    float verticalFade = smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.55, 1.0, y));
    float intensity = clamp(widthMask * verticalFade * (0.85 + combined * 0.65), 0.0, 1.0);

    if (intensity < 0.05) discard;

    vec3 deepRed = vec3(0.88, 0.2, 0.03);
    vec3 brightOrange = vec3(1.0, 0.54, 0.1);
    vec3 whiteCore = vec3(1.0, 0.92, 0.65);

    vec3 col = mix(deepRed, brightOrange, smoothstep(0.18, 0.62, intensity));
    col = mix(col, whiteCore, smoothstep(0.65, 0.96, intensity) * (1.0 - y * 0.55));
    gl_FragColor = vec4(col, intensity * 0.92);
  }
`;

const HEAT_FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    float ripple = sin(vUv.y * 18.0 - uTime * 7.5 + sin(vUv.x * 10.0) * 1.6) * 0.5 + 0.5;
    float edgeX = 1.0 - smoothstep(0.25, 0.95, abs(vUv.x - 0.5) * 2.0);
    float edgeY = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y));
    float alpha = edgeX * edgeY * (0.06 + ripple * 0.08);
    vec3 warm = mix(vec3(1.0, 0.52, 0.14), vec3(1.0, 0.85, 0.52), ripple);
    gl_FragColor = vec4(warm, alpha);
  }
`;

function createFlameShaderMaterial(seed: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
    },
    vertexShader: FLAME_VERTEX_SHADER,
    fragmentShader: FLAME_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

export function buildTier3BayForgeStation(
  id: 0 | 1 | 2,
  mats: ShopMaterials,
  fireShaderMaterials: THREE.ShaderMaterial[],
  smokeSprites: SmokeSpriteRef[],
  heatShimmerMeshes: THREE.Mesh[],
  hearthGlowMeshes?: THREE.Mesh[],
): {
  ironForgeGroup: THREE.Group;
  hotBilletMesh: THREE.Mesh;
} {
  const g = new THREE.Group();
  const isCompact = id === 1;
  const hearthW = isCompact ? 1.66 : 2.15;
  const pierOffsetX = isCompact ? 0.68 : 0.9;
  const anvilX = isCompact ? 0.12 : 0.15;
  const anvilZ = -7.15;

  const { ashMat, coalLumpMat, flueCavityMat } = getForgeDetailMaterials();
  const forgeRivets: RivetSpec[] = [];

  // Ground contact ambient occlusion under forge plinth & anvil stump (sits cleanly above 0.038 forge pad)
  addContactAoBox(g, 0, 0.041, -8.28, hearthW + 0.56, 1.82, 0, 0.68);
  addContactAoBox(g, anvilX, 0.041, anvilZ, 1.18, 1.16, 0, 0.62);

  // Soft additive warm ember-orange bounce glow pooling onto the hearth apron floor in front of firebox
  const floorGlow = addHearthFloorGlow(g, 0, 0.043, -7.32, isCompact ? 1.5 : 1.92, 1.32, 0.3);
  hearthGlowMeshes?.push(floorGlow);

  // 1. Heavy Mortar-Backed Basalt Hearth Base & 3D Beveled Masonry
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(hearthW + 0.18, 0.18, 1.42), mats.forgedIron);
  plinth.position.set(0, 0.09, -8.28);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Beveled forged-iron corner gussets & rivets anchoring the hearth plinth
  [-1, 1].forEach((sx) => {
    const cornerGusset = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.21, 0.16), mats.forgedIron);
    cornerGusset.position.set(sx * (hearthW * 0.5 + 0.06), 0.105, -7.6);
    g.add(cornerGusset);
    forgeRivets.push({
      x: sx * (hearthW * 0.5 + 0.06),
      y: 0.105,
      z: -7.515,
      rx: Math.PI / 2,
      scale: 1.05,
    });
  });

  const hearthBody = new THREE.Mesh(new THREE.BoxGeometry(hearthW, 0.78, 1.28), mats.mortarBed);
  hearthBody.position.set(0, 0.57, -8.28);
  hearthBody.castShadow = true;
  hearthBody.receiveShadow = true;
  g.add(hearthBody);

  // Chamfered Dark Basalt Hearth Sill / Apron Ledge crowning the lower stone masonry
  const hearthSill = new THREE.Mesh(new THREE.BoxGeometry(hearthW + 0.1, 0.075, 1.38), mats.basaltStone);
  hearthSill.position.set(0, 0.96, -8.26);
  hearthSill.castShadow = true;
  hearthSill.receiveShadow = true;
  g.add(hearthSill);

  const hearthSillEdgeBar = new THREE.Mesh(new THREE.BoxGeometry(hearthW + 0.12, 0.042, 0.055), mats.forgedIron);
  hearthSillEdgeBar.position.set(0, 0.965, -7.57);
  g.add(hearthSillEdgeBar);
  for (let i = -2; i <= 2; i++) {
    forgeRivets.push({
      x: (i / 2) * (hearthW * 0.44),
      y: 0.965,
      z: -7.538,
      rx: Math.PI / 2,
      scale: 0.92,
    });
  }

  // Recessed Lower Ash-Cleanout Niche in front hearth stone masonry (shows internal hearth depth & spilled ash)
  const ashNicheW = isCompact ? 0.54 : 0.68;
  const ashNicheBack = new THREE.Mesh(new THREE.BoxGeometry(ashNicheW, 0.36, 0.14), flueCavityMat);
  ashNicheBack.position.set(0, 0.38, -7.68);
  g.add(ashNicheBack);
  const ashNicheLintel = new THREE.Mesh(new THREE.BoxGeometry(ashNicheW + 0.12, 0.055, 0.12), mats.forgedIron);
  ashNicheLintel.position.set(0, 0.57, -7.61);
  g.add(ashNicheLintel);
  [-1, 1].forEach((sx) => {
    forgeRivets.push({ x: sx * (ashNicheW * 0.45), y: 0.57, z: -7.545, rx: Math.PI / 2, scale: 0.85 });
  });
  const ashNicheBed = new THREE.Mesh(new THREE.CylinderGeometry(ashNicheW * 0.44, ashNicheW * 0.52, 0.06, 9), ashMat);
  ashNicheBed.scale.set(1, 0.55, 0.62);
  ashNicheBed.position.set(0, 0.21, -7.61);
  g.add(ashNicheBed);

  // Side Masonry Piers + Iron Corner Brackets (preserving exact design & iron bands)
  [-pierOffsetX, pierOffsetX].forEach((px) => {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.45, 0.44), mats.mortarBed);
    pier.position.set(px, 0.92, -7.82);
    pier.castShadow = true;
    g.add(pier);

    // Subtle stone-to-brick transition ledge at y = 0.78 on each pier
    const pierTransitionBand = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.042, 0.49), mats.forgedIron);
    pierTransitionBand.position.set(px, 0.78, -7.82);
    g.add(pierTransitionBand);

    const ironBand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.5), mats.forgedIron);
    ironBand.position.set(px, 1.46, -7.82);
    g.add(ironBand);

    [-0.1, 0.1].forEach((rxOff) => {
      forgeRivets.push({ x: px + rxOff, y: 1.46, z: -7.565, rx: Math.PI / 2, scale: 0.95 });
    });
  });

  // Arched Iron Lintel & Riveted Black Forged-Iron Hood (PRESERVED DESIGN + corner seam ribs & rivets!)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(hearthW + 0.12, 0.22, 0.52), mats.forgedIron);
  lintel.position.set(0, 1.62, -7.84);
  lintel.castShadow = true;
  g.add(lintel);

  const lintelLowerLip = new THREE.Mesh(new THREE.BoxGeometry(hearthW + 0.16, 0.042, 0.56), mats.forgedIron);
  lintelLowerLip.position.set(0, 1.515, -7.84);
  g.add(lintelLowerLip);

  const lintelRivetCount = isCompact ? 5 : 7;
  for (let i = 0; i < lintelRivetCount; i++) {
    const t = i / (lintelRivetCount - 1) - 0.5;
    forgeRivets.push({
      x: t * (hearthW - 0.14),
      y: 1.62,
      z: -7.575,
      rx: Math.PI / 2,
      scale: 1.08,
    });
  }

  const hoodTopR = isCompact ? 0.34 : 0.44;
  const hoodBotR = isCompact ? 0.88 : 1.12;
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(hoodTopR, hoodBotR, 1.12, 4),
    mats.forgedIron,
  );
  hood.rotation.y = Math.PI / 4;
  hood.position.set(0, 2.25, -8.24);
  hood.castShadow = true;
  hood.receiveShadow = true;
  g.add(hood);

  // Forged-iron pyramidal corner angle-seam ribs & rivets hugging the preserved black iron hood
  const hoodHalfBot = hoodBotR * Math.SQRT1_2 - 0.024;
  const hoodHalfTop = hoodTopR * Math.SQRT1_2 - 0.018;
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ].forEach(([sx, sz]) => {
    const pBot = new THREE.Vector3(sx * hoodHalfBot, 1.72, -8.24 + sz * hoodHalfBot);
    const pTop = new THREE.Vector3(sx * hoodHalfTop, 2.79, -8.24 + sz * hoodHalfTop);
    const segDir = new THREE.Vector3().subVectors(pTop, pBot);
    const ribLen = segDir.length();
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.044, ribLen, 0.044), mats.forgedIron);
    rib.position.copy(pBot).add(pTop).multiplyScalar(0.5);
    rib.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), segDir.clone().normalize());
    g.add(rib);

    // Rivets along front two hood corner seams
    if (sz > 0) {
      [0.24, 0.52, 0.8].forEach((f) => {
        const rp = new THREE.Vector3().lerpVectors(pBot, pTop, f);
        forgeRivets.push({ x: rp.x, y: rp.y, z: rp.z + 0.024, rx: Math.PI / 2, scale: 0.86 });
      });
    }
  });

  // Forged-iron collar flange cleanly joining the black iron hood to the red-brick chimney stack
  const chimW = isCompact ? 0.68 : 0.86;
  const hoodFlueCollar = new THREE.Mesh(
    new THREE.BoxGeometry(chimW + 0.14, 0.11, 0.78),
    mats.forgedIron,
  );
  hoodFlueCollar.position.set(0, 2.48, -8.46);
  g.add(hoodFlueCollar);
  [-0.3, 0, 0.3].forEach((rx) => {
    forgeRivets.push({ x: rx * chimW, y: 2.48, z: -8.065, rx: Math.PI / 2, scale: 0.92 });
  });

  const chimneyStack = new THREE.Mesh(
    new THREE.BoxGeometry(chimW, 1.35, 0.68),
    mats.mortarBed,
  );
  chimneyStack.position.set(0, 3.12, -8.46);
  chimneyStack.castShadow = true;
  chimneyStack.receiveShadow = true;
  g.add(chimneyStack);

  const chimneyBand = new THREE.Mesh(
    new THREE.BoxGeometry(chimW + 0.12, 0.14, 0.8),
    mats.forgedIron,
  );
  chimneyBand.position.set(0, 3.65, -8.46);
  g.add(chimneyBand);
  [-0.34, 0, 0.34].forEach((rx) => {
    forgeRivets.push({ x: rx * chimW, y: 3.65, z: -8.055, rx: Math.PI / 2, scale: 0.95 });
  });

  // Chamfered stone & iron chimney crown coping + deep dark recessed flue interior cavity
  const crownRimThick = 0.09;
  const crownY = 3.79;
  const frontBackRim = new THREE.BoxGeometry(chimW + 0.16, 0.09, crownRimThick);
  const sideRim = new THREE.BoxGeometry(crownRimThick, 0.09, 0.72);
  const rimFront = new THREE.Mesh(frontBackRim, mats.basaltStone);
  rimFront.position.set(0, crownY, -8.46 + 0.34);
  g.add(rimFront);
  const rimBack = new THREE.Mesh(frontBackRim, mats.basaltStone);
  rimBack.position.set(0, crownY, -8.46 - 0.34);
  g.add(rimBack);
  const rimLeft = new THREE.Mesh(sideRim, mats.basaltStone);
  rimLeft.position.set(-chimW * 0.5 - 0.035, crownY, -8.46);
  g.add(rimLeft);
  const rimRight = new THREE.Mesh(sideRim, mats.basaltStone);
  rimRight.position.set(chimW * 0.5 + 0.035, crownY, -8.46);
  g.add(rimRight);

  // Dark soot-lined recessed flue throat visible at chimney opening
  const flueCavity = new THREE.Mesh(
    new THREE.BoxGeometry(chimW - 0.12, 0.12, 0.54),
    flueCavityMat,
  );
  flueCavity.position.set(0, 3.755, -8.46);
  g.add(flueCavity);

  // Dress Heavy Lower Hearth & Lower Pier Plinths with true 3D beveled granite/basalt stones
  const hearthStoneSegments: MasonryWallSegment[] = [
    // Hearth front face with cutout for the recessed lower ash cleanout niche
    {
      cx: 0,
      cy: 0.18,
      cz: -8.28,
      rotY: 0,
      length: hearthW,
      height: 0.76,
      depthOffset: 0.626,
      cutouts: [{ uMin: -ashNicheW * 0.52, uMax: ashNicheW * 0.52, vMin: 0.0, vMax: 0.39 }],
    },
    // Hearth left & right faces
    { cx: 0, cy: 0.18, cz: -8.28, rotY: -Math.PI / 2, length: 1.28, height: 0.76, depthOffset: hearthW * 0.5 - 0.014 },
    { cx: 0, cy: 0.18, cz: -8.28, rotY: Math.PI / 2, length: 1.28, height: 0.76, depthOffset: hearthW * 0.5 - 0.014 },
    // Lower side piers front & outer faces (stone plinth transitioning to red brick at y = 0.78)
    { cx: -pierOffsetX, cy: 0.2, cz: -7.82, rotY: 0, length: 0.34, height: 0.58, depthOffset: 0.206 },
    { cx: pierOffsetX, cy: 0.2, cz: -7.82, rotY: 0, length: 0.34, height: 0.58, depthOffset: 0.206 },
    { cx: -pierOffsetX, cy: 0.2, cz: -7.82, rotY: -Math.PI / 2, length: 0.44, height: 0.58, depthOffset: 0.146 },
    { cx: pierOffsetX, cy: 0.2, cz: -7.82, rotY: Math.PI / 2, length: 0.44, height: 0.58, depthOffset: 0.146 },
  ];
  buildStoneMasonryInstanced(g, hearthStoneSegments, mats.realStoneBlock, {
    seed: 310 + id * 89,
    palette: [0xe6e0d6, 0xd4cec4, 0xbfbab1, 0xd9c4aa, 0xb2b7be, 0xc4bcb0],
    courseScale: 0.72,
    minProtrusion: 0.036,
    maxProtrusion: 0.062,
    mortarGap: 0.016,
    cornerDarkening: 0.26,
    wearDarkening: 0.18,
    castShadow: true,
    receiveShadow: true,
  });

  // Deep Refractory Red-Brick Firebox Interior Walls + Cast-Iron Fireback Plate (real depth & soot shadow)
  const fireboxInteriorW = isCompact ? 1.04 : 1.46;
  const fireboxBack = new THREE.Mesh(
    new THREE.BoxGeometry(fireboxInteriorW, 0.78, 0.08),
    mats.realBrickFirebox,
  );
  fireboxBack.position.set(0, 1.31, -8.62);
  fireboxBack.receiveShadow = true;
  g.add(fireboxBack);

  // Heavy cast-iron fireback plate seated inside the soot-darkened firebox
  const firebackPlate = new THREE.Mesh(
    new THREE.BoxGeometry(fireboxInteriorW * 0.68, 0.56, 0.045),
    mats.forgedIron,
  );
  firebackPlate.position.set(0, 1.27, -8.56);
  firebackPlate.receiveShadow = true;
  g.add(firebackPlate);

  // Dark upper firebox soffit shadow ceiling under the hood mouth
  const fireboxShadowRoof = new THREE.Mesh(
    new THREE.BoxGeometry(fireboxInteriorW, 0.06, 0.72),
    flueCavityMat,
  );
  fireboxShadowRoof.position.set(0, 1.67, -8.24);
  g.add(fireboxShadowRoof);

  [-(pierOffsetX - 0.18), pierOffsetX - 0.18].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.78), mats.realBrickFirebox);
    cheek.position.set(cx, 1.28, -8.2);
    cheek.receiveShadow = true;
    g.add(cheek);
  });

  // 3D Red-Brick Upper Hearth Piers & Chimney Flue Stack (with realistic heat & gradual upward smoke/soot)
  const hearthBrickSegments: BrickWallSegment[] = [
    // Upper hearth piers transitioning cleanly from lower stone base
    {
      cx: -pierOffsetX,
      cy: 0.78,
      cz: -7.82,
      rotY: 0,
      length: 0.34,
      height: 0.64,
      depthOffset: 0.206,
      bond: 'header',
      brickScale: 0.85,
      soot: { mode: 'radial', uCenter: 0.17, vCenter: 0.45, radius: 0.45, intensity: 0.38 },
    },
    {
      cx: pierOffsetX,
      cy: 0.78,
      cz: -7.82,
      rotY: 0,
      length: 0.34,
      height: 0.64,
      depthOffset: 0.206,
      bond: 'header',
      brickScale: 0.85,
      soot: { mode: 'radial', uCenter: -0.17, vCenter: 0.45, radius: 0.45, intensity: 0.38 },
    },
    {
      cx: -pierOffsetX,
      cy: 0.78,
      cz: -7.82,
      rotY: -Math.PI / 2,
      length: 0.44,
      height: 0.64,
      depthOffset: 0.146,
      bond: 'header',
      brickScale: 0.85,
    },
    {
      cx: pierOffsetX,
      cy: 0.78,
      cz: -7.82,
      rotY: Math.PI / 2,
      length: 0.44,
      height: 0.64,
      depthOffset: 0.146,
      bond: 'header',
      brickScale: 0.85,
    },
    // Chimney flue stack above the riveted iron hood with stronger gradual upward smoke/soot gradient
    {
      cx: 0,
      cy: 2.51,
      cz: -8.46,
      rotY: 0,
      length: chimW,
      height: 1.09,
      depthOffset: 0.326,
      bond: 'running',
      brickScale: 0.88,
      soot: { mode: 'top', radius: 1.02, intensity: 0.5 },
    },
    {
      cx: 0,
      cy: 2.51,
      cz: -8.46,
      rotY: -Math.PI / 2,
      length: 0.68,
      height: 1.09,
      depthOffset: chimW * 0.5 - 0.014,
      bond: 'running',
      brickScale: 0.88,
      soot: { mode: 'top', radius: 1.02, intensity: 0.5 },
    },
    {
      cx: 0,
      cy: 2.51,
      cz: -8.46,
      rotY: Math.PI / 2,
      length: 0.68,
      height: 1.09,
      depthOffset: chimW * 0.5 - 0.014,
      bond: 'running',
      brickScale: 0.88,
      soot: { mode: 'top', radius: 1.02, intensity: 0.5 },
    },
  ];
  buildBrickMasonryInstanced(g, hearthBrickSegments, mats.realBrickBlock, {
    seed: 3313 + id * 47,
    minProtrusion: 0.035,
    maxProtrusion: 0.058,
    mortarGap: 0.012,
    edgeDarkening: 0.18,
    castShadow: true,
    receiveShadow: true,
  });

  // 3D Radial Red-Brick Firebox Arch framing the glowing iron hearth opening
  buildBrickArchInstanced(
    g,
    [
      {
        cx: 0,
        cy: 1.04,
        cz: -7.76,
        radiusX: pierOffsetX - 0.15,
        radiusY: 0.43,
        archThickness: 0.17,
        depth: 0.38,
        brickCount: isCompact ? 11 : 13,
        startAngle: 0.08,
        endAngle: Math.PI - 0.08,
        sootIntensity: 0.48,
      },
    ],
    mats.realBrickBlock,
    { seed: 3361 + id * 29, castShadow: true, receiveShadow: true },
  );

  // 2. Iron Grate Bars, Crossbar & Glowing Coal Bed
  const grateSpan = isCompact ? 0.84 : 1.16;
  const grateCrossbar = new THREE.Mesh(new THREE.BoxGeometry(grateSpan + 0.08, 0.048, 0.068), mats.forgedIron);
  grateCrossbar.position.set(0, 1.01, -7.68);
  g.add(grateCrossbar);
  for (let gb = -2; gb <= 2; gb++) {
    const bx = (gb / 2) * (grateSpan * 0.44);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.56, 0.048), mats.forgedIron);
    bar.position.set(bx, 1.24, -7.68);
    bar.castShadow = true;
    g.add(bar);
    forgeRivets.push({ x: bx, y: 1.01, z: -7.64, rx: Math.PI / 2, scale: 0.72 });
  }

  const coalBed = new THREE.Mesh(
    new THREE.BoxGeometry(isCompact ? 0.96 : 1.26, 0.16, 0.72),
    mats.coalBed,
  );
  coalBed.position.set(0, 1.03, -8.12);
  g.add(coalBed);

  // Glowing Embers / Coals inside hearth
  for (let c = 0; c < 6; c++) {
    const cx = ((c % 3) - 1) * (isCompact ? 0.24 : 0.34);
    const cz = -8.02 + (Math.floor(c / 3) - 0.5) * 0.22;
    const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), mats.ember);
    lump.position.set(cx, 1.11, cz);
    g.add(lump);
  }

  // Subtle Spilled Ash & Scattered Black Coal Lumps on hearth apron & floor beside forge plinth
  const coalScatterCoords: ReadonlyArray<[number, number, number, number]> = [
    [-0.18, 0.052, -7.45, 0.042],
    [0.08, 0.048, -7.41, 0.036],
    [0.24, 0.054, -7.49, 0.045],
    [-0.42, 0.046, -7.52, 0.034],
    [0.52, 0.05, -7.53, 0.038],
    [-0.14, 1.005, -7.64, 0.028],
    [0.28, 1.005, -7.62, 0.03],
  ];
  coalScatterCoords.forEach(([lx, ly, lz, rad], idx) => {
    const coalLump = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), coalLumpMat);
    coalLump.scale.set(1.25, 0.62, 1.05);
    coalLump.position.set(lx, ly, lz);
    coalLump.rotation.set(idx * 0.7, idx * 1.1, idx * 0.4);
    g.add(coalLump);
  });
  const spilledAshMound = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.028, 9), ashMat);
  spilledAshMound.scale.set(1.2, 1, 0.72);
  spilledAshMound.position.set(-0.04, 0.044, -7.44);
  g.add(spilledAshMound);

  // 3. GLSL Shader Fire Flames + Heat Shimmer + Rising Smoke
  const flamePlanes = isCompact ? [-0.18, 0, 0.18] : [-0.28, 0, 0.28];
  flamePlanes.forEach((fx, idx) => {
    const flameMat = createFlameShaderMaterial(id * 3.7 + idx * 1.4);
    fireShaderMaterials.push(flameMat);

    const fGeo = new THREE.PlaneGeometry(idx === 1 ? 0.44 : 0.32, idx === 1 ? 0.62 : 0.46, 6, 8);
    const fFront = new THREE.Mesh(fGeo, flameMat);
    fFront.position.set(fx, 1.32, -8.04);
    g.add(fFront);

    const fCross = new THREE.Mesh(fGeo, flameMat);
    fCross.position.set(fx, 1.32, -8.04);
    fCross.rotation.y = Math.PI / 3;
    g.add(fCross);
  });

  const heatMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: HEAT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  fireShaderMaterials.push(heatMat);
  const heatPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(isCompact ? 0.85 : 1.1, 0.72),
    heatMat,
  );
  heatPlane.position.set(0, 1.62, -7.75);
  g.add(heatPlane);
  heatShimmerMeshes.push(heatPlane);

  const smokeMat = getSoftSmokeMaterial();
  for (let s = 0; s < 4; s++) {
    const sz = 0.58 + (s % 2) * 0.16;
    const puff = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), smokeMat);
    const baseY = 3.92 + s * 0.42;
    const baseX = (s % 2 === 0 ? -0.06 : 0.06);
    const baseZ = -8.46;
    puff.position.set(baseX, baseY, baseZ);
    const crossPuff = new THREE.Mesh(new THREE.PlaneGeometry(sz * 0.92, sz * 0.92), smokeMat);
    crossPuff.rotation.y = Math.PI / 2;
    puff.add(crossPuff);
    g.add(puff);
    smokeSprites.push({
      mesh: puff,
      baseX,
      baseY,
      baseZ,
      phase: id * 1.9 + s * 1.55,
      speed: 0.65 + (s % 2) * 0.2,
    });
  }

  // 4. Horned Steel Anvil on Banded Charred-Oak Block (with forged base flange, spikes & resting hammer)
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.44, 0.56, 12), mats.charredOak);
  stump.position.set(anvilX, 0.28, anvilZ);
  stump.castShadow = true;
  stump.receiveShadow = true;
  g.add(stump);

  [0.14, 0.46].forEach((by, bIdx) => {
    const rTop = bIdx === 0 ? 0.435 : 0.388;
    const rBot = bIdx === 0 ? 0.448 : 0.398;
    const stumpIronBand = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 0.072, 12), mats.forgedIron);
    stumpIronBand.position.set(anvilX, by, anvilZ);
    g.add(stumpIronBand);
  });

  // Anvil forged-iron footplate + corner hold-down spikes gripping the stump
  const anvilFoot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.065, 0.36), mats.forgedIron);
  anvilFoot.position.set(anvilX, 0.575, anvilZ);
  anvilFoot.castShadow = true;
  g.add(anvilFoot);
  [
    [-0.25, -0.15],
    [0.25, -0.15],
    [-0.25, 0.15],
    [0.25, 0.15],
  ].forEach(([dx, dz]) => {
    forgeRivets.push({ x: anvilX + dx, y: 0.612, z: anvilZ + dz, scale: 1.05 });
  });

  const anvilWaist = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.28), mats.forgedIron);
  anvilWaist.position.set(anvilX, 0.66, anvilZ);
  anvilWaist.castShadow = true;
  g.add(anvilWaist);

  const anvilFace = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.17, 0.34), mats.honedSteel);
  anvilFace.position.set(anvilX, 0.805, anvilZ);
  anvilFace.castShadow = true;
  g.add(anvilFace);

  const anvilHorn = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 10), mats.honedSteel);
  anvilHorn.rotation.z = -Math.PI / 2;
  anvilHorn.position.set(anvilX + 0.5, 0.815, anvilZ);
  anvilHorn.castShadow = true;
  g.add(anvilHorn);

  const anvilHeel = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.26), mats.honedSteel);
  anvilHeel.position.set(anvilX - 0.44, 0.825, anvilZ);
  g.add(anvilHeel);

  // Blacksmith Cross-Peen Hammer resting on the stump rim beside the anvil
  const hammerGroup = new THREE.Group();
  hammerGroup.position.set(anvilX - 0.28, 0.585, anvilZ + 0.24);
  hammerGroup.rotation.set(0.04, 0.62, 0);
  const hammerHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.34, 6), mats.ashWood);
  hammerHandle.rotation.z = Math.PI / 2;
  hammerGroup.add(hammerHandle);
  const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.056, 0.115), mats.forgedIron);
  hammerHead.position.set(0.13, 0, 0);
  hammerGroup.add(hammerHead);
  g.add(hammerGroup);

  // Glowing Hot Billet on Anvil (toggled visible while activeCraft !== null)
  const hotBilletMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.12), mats.hotBillet);
  hotBilletMesh.position.set(anvilX, 0.92, anvilZ);
  hotBilletMesh.rotation.y = 0.22;
  hotBilletMesh.visible = false;
  g.add(hotBilletMesh);

  // 5. Quench Barrel & Coal Bunker & Stacked Iron Ingots
  const quenchX = isCompact ? 0.92 : 1.18;
  const quenchZ = -7.2;
  addContactAoBox(g, quenchX, 0.041, quenchZ, 0.82, 0.82, 0, 0.56);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.215, 0.62, 12), mats.charredOak);
  barrel.position.set(quenchX, 0.31, quenchZ);
  barrel.castShadow = true;
  g.add(barrel);

  const stavePanels: WoodPlankPanelSpec[] = [];
  const staveCount = 10;
  for (let s = 0; s < staveCount; s++) {
    const ang = (s / staveCount) * Math.PI * 2;
    const rad = 0.228;
    stavePanels.push({
      cx: quenchX + Math.sin(ang) * rad,
      cy: 0.31,
      cz: quenchZ + Math.cos(ang) * rad,
      rotY: ang,
      width: 0.145,
      height: 0.6,
      grainAxis: 'vertical',
      plankWidth: 0.14,
      plankThickness: 0.016,
      gap: 0.006,
      palette: CHARRED_WOOD_PALETTE,
    });
  }
  buildWoodPlankPanelsInstanced(g, stavePanels, mats.realWoodPlank, {
    seed: 350 + id * 41,
    castShadow: true,
    receiveShadow: true,
  });

  [0.14, 0.48].forEach((hy) => {
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.258, 0.045, 14), mats.forgedIron);
    hoop.position.set(quenchX, hy, quenchZ);
    g.add(hoop);
  });

  const waterTop = new THREE.Mesh(new THREE.CircleGeometry(0.23, 12), mats.water);
  waterTop.rotation.x = -Math.PI / 2;
  waterTop.position.set(quenchX, 0.625, quenchZ);
  g.add(waterTop);

  // Ingot Stack on side of hearth
  if (!isCompact) {
    addContactAoBox(g, 1.28, 0.041, -8.35, 0.82, 0.72, 0, 0.52);
    const ingotBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.42), mats.charredOak);
    ingotBase.position.set(1.28, 0.06, -8.35);
    g.add(ingotBase);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2 - r; c++) {
        const ingot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.32), mats.honedSteel);
        ingot.position.set(1.18 + c * 0.2 + r * 0.1, 0.165 + r * 0.095, -8.35);
        ingot.castShadow = true;
        g.add(ingot);
      }
    }
  } else {
    const ingot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.3), mats.honedSteel);
    ingot.position.set(0.92, 0.045, -8.32);
    g.add(ingot);
  }

  // Riveted Twin-Jaw Blacksmith Tongs hanging from an iron wall peg on hearth pier
  const tongPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 6), mats.forgedIron);
  tongPeg.rotation.z = Math.PI / 2;
  tongPeg.position.set(-pierOffsetX - 0.17, 1.32, -7.82);
  g.add(tongPeg);

  const tongA = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.5, 6), mats.forgedIron);
  tongA.position.set(-pierOffsetX - 0.195, 1.08, -7.8);
  tongA.rotation.z = 0.06;
  g.add(tongA);
  const tongB = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.5, 6), mats.forgedIron);
  tongB.position.set(-pierOffsetX - 0.195, 1.08, -7.84);
  tongB.rotation.z = -0.05;
  g.add(tongB);
  forgeRivets.push({ x: -pierOffsetX - 0.195, y: 1.24, z: -7.82, rz: Math.PI / 2, scale: 0.78 });

  addIronRivetsInstanced(g, forgeRivets, mats.forgedIron);

  return { ironForgeGroup: g, hotBilletMesh };
}

export function createTier3IronWorkshop(
  mats: ShopMaterials,
  isSoftwareGl: boolean,
): IronWorkshopRefs {
  const tier3Group = new THREE.Group();
  tier3Group.visible = false;

  const fireShaderMaterials: THREE.ShaderMaterial[] = [];
  const smokeSprites: SmokeSpriteRef[] = [];
  const heatShimmerMeshes: THREE.Mesh[] = [];
  const interactables: THREE.Object3D[] = [];

  // =========================================================================
  // 1. MORTAR-BED FLOOR & IRREGULAR 3D STONE PAVERS + GEOMETRIC MEDALLIONS
  // =========================================================================
  const floorBase = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.1, 17.0), mats.mortarBed);
  floorBase.position.set(-0.9, -0.05, -1.0);
  floorBase.receiveShadow = true;
  tier3Group.add(floorBase);

  // Staggered, interlocking 3D beveled stone pavers with realistic foot-traffic wear zones
  buildIrregularFloorPavers(
    tier3Group,
    [{ minX: -9.35, maxX: 7.45, minZ: -6.12, maxZ: 7.22 }],
    mats.realStoneBlock,
    {
      seed: 4242,
      palette: [0xf8f5ef, 0xeae5dc, 0xd8d3ca, 0xeee0c9, 0xced3d9, 0xe0d6c6, 0xc3c8cf],
      y: 0.002,
      thickness: 0.028,
      stoneScale: 1.26,
      mortarGap: 0.038,
      excludeCircle: { x: -1.0, z: 1.4, r: 2.02 },
      excludeRects: [{ minX: -1.24, maxX: 1.24, minZ: 3.05, maxZ: 7.25 }],
      trafficZones: [
        // Entryway to medallion & display hall walkway
        { x: 0, z: 4.5, radiusX: 1.8, radiusZ: 2.8, intensity: 0.18 },
        { x: -1.0, z: 1.4, radiusX: 3.0, radiusZ: 2.8, intensity: 0.16 },
        // Display rack aisles (left swords/daggers & center heavy rack)
        { x: -5.4, z: 0.5, radiusX: 1.8, radiusZ: 4.4, intensity: 0.16 },
        { x: -1.0, z: -0.2, radiusX: 2.4, radiusZ: 1.4, intensity: 0.15 },
        // Checkout queue & counter approach
        { x: 3.1, z: 3.9, radiusX: 1.9, radiusZ: 2.4, intensity: 0.2 },
        // Forge wing threshold walkway
        { x: -2.0, z: -5.3, radiusX: 6.2, radiusZ: 1.4, intensity: 0.22 },
      ],
      receiveShadow: true,
    },
  );

  // Central 3D Geometric Star & Octagonal Stone/Iron Medallion (Zero Z-fighting!)
  const medallionGroup = new THREE.Group();
  medallionGroup.position.set(-1.0, 0.008, 1.4);
  tier3Group.add(medallionGroup);

  const outerOct = new THREE.Mesh(
    new THREE.CylinderGeometry(1.92, 1.98, 0.022, 8),
    mats.forgedIron,
  );
  outerOct.position.y = 0.016;
  outerOct.receiveShadow = true;
  medallionGroup.add(outerOct);

  const innerDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.62, 1.64, 0.024, 8),
    mats.basaltStone,
  );
  innerDisc.position.y = 0.021;
  innerDisc.receiveShadow = true;
  medallionGroup.add(innerDisc);

  const brassRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.52, 0.032, 6, 8),
    mats.goldTrimAccent,
  );
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = 0.036;
  medallionGroup.add(brassRing);

  // 8-Point Star Inlay Rays
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.018, 0.16), mats.limestoneInlay);
    ray.position.y = 0.03;
    ray.rotation.y = (i * Math.PI) / 4;
    medallionGroup.add(ray);
  }
  const centerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.026, 8), mats.forgedIron);
  centerHub.position.y = 0.035;
  medallionGroup.add(centerHub);

  // Bordered Iron Forge Wing Platform (Z = -7.75) with Mortar Bed & Heat-Hardened Dressed Granite Pavers
  const forgePad = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.022, 3.3), mats.mortarBed);
  forgePad.position.set(-1.4, 0.011, -7.75);
  forgePad.receiveShadow = true;
  tier3Group.add(forgePad);

  buildIrregularFloorPavers(
    tier3Group,
    [{ minX: -8.95, maxX: 6.15, minZ: -9.32, maxZ: -6.18 }],
    mats.realStoneBlock,
    {
      seed: 4888,
      palette: [0xc2c6cd, 0xb2b7bf, 0xcac6be, 0xa8adb5, 0xbbb5ab, 0x9ea3ab],
      y: 0.012,
      thickness: 0.025,
      stoneScale: 1.18,
      mortarGap: 0.034,
      trafficZones: [
        // Heavy smithing wear around Bay 0, Bay 1, Bay 2 anvils & Output Bench
        { x: -6.7, z: -7.1, radiusX: 1.5, radiusZ: 1.1, intensity: 0.28 },
        { x: -3.9, z: -7.1, radiusX: 1.3, radiusZ: 1.0, intensity: 0.28 },
        { x: 2.0, z: -7.1, radiusX: 1.5, radiusZ: 1.1, intensity: 0.24 },
        { x: 4.8, z: -7.1, radiusX: 1.5, radiusZ: 1.2, intensity: 0.22 },
      ],
      receiveShadow: true,
    },
  );

  const forgePadEdge = new THREE.Mesh(new THREE.BoxGeometry(15.28, 0.038, 0.14), mats.forgedIron);
  forgePadEdge.position.set(-1.4, 0.021, -6.12);
  tier3Group.add(forgePadEdge);

  // Entry Iron-Framed Dressed Stone Runner leading cleanly from grand doors to central medallion
  const entryRunnerTrim = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.024, 4.12), mats.forgedIron);
  entryRunnerTrim.position.set(0, 0.02, 5.1);
  tier3Group.add(entryRunnerTrim);
  const entryRunner = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.024, 3.96), mats.ironFloorSlab);
  entryRunner.position.set(0, 0.022, 5.1);
  entryRunner.receiveShadow = true;
  tier3Group.add(entryRunner);
  buildIrregularFloorPavers(
    tier3Group,
    [{ minX: -1.0, maxX: 1.0, minZ: 3.16, maxZ: 7.04 }],
    mats.realStoneBlock,
    {
      seed: 4612,
      palette: [0xcbc6bd, 0xbeb9b0, 0xd4cec4, 0xb5b3ad],
      y: 0.023,
      thickness: 0.014,
      stoneScale: 1.12,
      mortarGap: 0.03,
      trafficZones: [{ x: 0, z: 5.1, radiusX: 0.95, radiusZ: 2.1, intensity: 0.22 }],
      receiveShadow: true,
    },
  );
  addContactAoStrip(tier3Group, -1.28, 0.035, 5.1, 4.12, 0.24, Math.PI / 2, 0.38);
  addContactAoStrip(tier3Group, 1.28, 0.035, 5.1, 4.12, 0.24, Math.PI / 2, 0.38);

  // =========================================================================
  // 2. TRUE 3D IRREGULAR STONE MASONRY WALLS, POLYGONAL COLUMNS & ARCHES
  // =========================================================================
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.82, 17.16), mats.mortarBed);
  leftWall.position.set(-9.6, 1.91, -1.0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  tier3Group.add(leftWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(17.56, 3.82, 0.4), mats.mortarBed);
  backWall.position.set(-0.9, 1.91, -9.58);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  tier3Group.add(backWall);

  const rightBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.08, 8.16), mats.mortarBed);
  rightBack.position.set(7.65, 1.54, -5.5);
  rightBack.castShadow = true;
  rightBack.receiveShadow = true;
  tier3Group.add(rightBack);

  const rightFront = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 6.86), mats.mortarBed);
  rightFront.position.set(7.65, 0.5, 4.05);
  rightFront.receiveShadow = true;
  tier3Group.add(rightFront);
  const rightFrontCap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 6.95), mats.forgedIron);
  rightFrontCap.position.set(7.65, 1.05, 4.05);
  tier3Group.add(rightFrontCap);

  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(8.12, 1.0, 0.36), mats.mortarBed);
  frontLeft.position.set(-5.58, 0.5, 7.45);
  frontLeft.receiveShadow = true;
  tier3Group.add(frontLeft);
  const frontLeftCap = new THREE.Mesh(new THREE.BoxGeometry(8.22, 0.14, 0.56), mats.forgedIron);
  frontLeftCap.position.set(-5.58, 1.05, 7.45);
  tier3Group.add(frontLeftCap);

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(6.16, 1.0, 0.36), mats.mortarBed);
  frontRight.position.set(4.6, 0.5, 7.45);
  frontRight.receiveShadow = true;
  tier3Group.add(frontRight);
  const frontRightCap = new THREE.Mesh(new THREE.BoxGeometry(6.26, 0.14, 0.56), mats.forgedIron);
  frontRightCap.position.set(4.6, 1.05, 7.45);
  tier3Group.add(frontRightCap);

  // Heavy Iron Cornice Beams crowning back & left walls (overhanging 3D stones cleanly)
  const backCornice = new THREE.Mesh(new THREE.BoxGeometry(17.75, 0.24, 0.62), mats.forgedIron);
  backCornice.position.set(-0.9, 3.88, -9.58);
  tier3Group.add(backCornice);
  const leftCornice = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 17.35), mats.forgedIron);
  leftCornice.position.set(-9.6, 3.88, -1.0);
  tier3Group.add(leftCornice);

  // Build individual protruding 3D stones on all visible interior & exterior wall faces
  const wallMasonrySegments: MasonryWallSegment[] = [
    // Left wall inner face (core thickness 0.40 -> half 0.20)
    {
      cx: -9.6,
      cy: 0,
      cz: -1.0,
      rotY: Math.PI / 2,
      length: 17.16,
      height: 3.74,
      depthOffset: 0.186,
      cutouts: [
        { uMin: 2.55, uMax: 5.45, vMin: 1.72, vMax: 3.12 },
        { uMin: -2.9, uMax: -0.02, vMin: 1.72, vMax: 3.12 },
        { uMin: -7.1, uMax: -4.7, vMin: 1.72, vMax: 3.12 },
        // Architectural red-brick string-course band wrapping into the forge production wing (aligned with back wall at y=1.46)
        { uMin: 2.02, uMax: 8.42, vMin: 1.48, vMax: 1.7 },
        { uMin: 0.42, uMax: 0.78, vMin: 2.15, vMax: 2.75 },
      ],
    },
    // Left wall outer face (visible to 3rd-person isometric camera)
    {
      cx: -9.6,
      cy: 0,
      cz: -1.0,
      rotY: -Math.PI / 2,
      length: 17.16,
      height: 3.74,
      depthOffset: 0.186,
    },
    // Back wall inner face (core thickness 0.40 -> half 0.20)
    {
      cx: -0.9,
      cy: 0,
      cz: -9.58,
      rotY: 0,
      length: 17.56,
      height: 3.74,
      depthOffset: 0.186,
      cutouts: [
        { uMin: -1.78, uMax: -0.02, vMin: 1.84, vMax: 3.26 },
        { uMin: 1.65, uMax: 3.85, vMin: 1.84, vMax: 3.26 },
        // Integrated fireproof red-brick hearth backing panels behind Forge Bays 0, 1 & 2
        { uMin: -7.12, uMax: -4.68, vMin: 0.24, vMax: 3.46 },
        { uMin: -4.02, uMax: -2.08, vMin: 0.24, vMax: 3.46 },
        { uMin: 1.73, uMax: 4.07, vMin: 0.24, vMax: 1.7 },
        // Horizontal stone-and-brick soldier-course architectural band across back wall
        { uMin: -8.52, uMax: 7.58, vMin: 1.48, vMax: 1.7 },
        { uMin: -3.86, uMax: -3.54, vMin: 2.15, vMax: 2.75 },
        { uMin: 4.94, uMax: 5.26, vMin: 2.15, vMax: 2.75 },
      ],
    },
    // Right back wall (core thickness 0.36 -> half 0.18)
    {
      cx: 7.65,
      cy: 0,
      cz: -5.5,
      rotY: -Math.PI / 2,
      length: 8.16,
      height: 3.04,
      depthOffset: 0.166,
    },
    {
      cx: 7.65,
      cy: 0,
      cz: -5.5,
      rotY: Math.PI / 2,
      length: 8.16,
      height: 3.04,
      depthOffset: 0.166,
    },
    // Right front parapet wall (inner & outer)
    {
      cx: 7.65,
      cy: 0,
      cz: 4.05,
      rotY: -Math.PI / 2,
      length: 6.86,
      height: 0.96,
      depthOffset: 0.166,
    },
    {
      cx: 7.65,
      cy: 0,
      cz: 4.05,
      rotY: Math.PI / 2,
      length: 6.86,
      height: 0.96,
      depthOffset: 0.166,
    },
    // Front left & right parapet walls (inner & outer)
    {
      cx: -5.58,
      cy: 0,
      cz: 7.45,
      rotY: Math.PI,
      length: 8.1,
      height: 0.96,
      depthOffset: 0.166,
    },
    {
      cx: -5.58,
      cy: 0,
      cz: 7.45,
      rotY: 0,
      length: 8.1,
      height: 0.96,
      depthOffset: 0.166,
    },
    {
      cx: 4.6,
      cy: 0,
      cz: 7.45,
      rotY: Math.PI,
      length: 6.14,
      height: 0.96,
      depthOffset: 0.166,
    },
    {
      cx: 4.6,
      cy: 0,
      cz: 7.45,
      rotY: 0,
      length: 6.14,
      height: 0.96,
      depthOffset: 0.166,
    },
  ];

  buildStoneMasonryInstanced(tier3Group, wallMasonrySegments, mats.realStoneBlock, {
    seed: 7331,
    palette: [0xf7f4ee, 0xeae5dc, 0xd8d3ca, 0xeee0c9, 0xced3d9, 0xe0d6c6, 0xc3c8cf],
    courseScale: 1.0,
    minProtrusion: 0.04,
    maxProtrusion: 0.074,
    mortarGap: 0.017,
    cornerDarkening: 0.28,
    wearDarkening: 0.12,
    castShadow: true,
    receiveShadow: true,
  });

  // Molded Basalt Wall Skirting Plinths & Alternating Dark-Stone Corner Quoins for grounded masonry seams
  const skirtingSpecs: ReadonlyArray<[number, number, number, number, number, number]> = [
    [-9.36, 0.095, -1.0, 0.14, 0.19, 16.9],
    [-0.9, 0.095, -9.34, 17.2, 0.19, 0.14],
    [7.44, 0.095, -5.5, 0.14, 0.19, 8.05],
    [7.44, 0.095, 4.05, 0.14, 0.19, 6.75],
    [-5.58, 0.095, 7.24, 8.0, 0.19, 0.14],
    [4.6, 0.095, 7.24, 6.05, 0.19, 0.14],
  ];
  skirtingSpecs.forEach(([x, y, z, w, h, d]) => {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.basaltStone);
    skirt.position.set(x, y, z);
    skirt.receiveShadow = true;
    tier3Group.add(skirt);
  });

  // Under-cornice shadow cove moldings below iron wall cornices
  const backCorniceCove = new THREE.Mesh(new THREE.BoxGeometry(17.52, 0.07, 0.46), mats.basaltStone);
  backCorniceCove.position.set(-0.9, 3.73, -9.52);
  tier3Group.add(backCorniceCove);
  const leftCorniceCove = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 17.16), mats.basaltStone);
  leftCorniceCove.position.set(-9.54, 3.73, -1.0);
  tier3Group.add(leftCorniceCove);

  // Alternating carved basalt corner quoins anchoring the interior masonry corners
  [
    { x: -9.37, z: -9.35, hMax: 3.62 },
    { x: 7.45, z: -9.35, hMax: 2.95 },
  ].forEach(({ x, z, hMax }) => {
    for (let qi = 0; qi < Math.floor(hMax / 0.34); qi++) {
      const alt = qi % 2 === 0;
      const quoin = new THREE.Mesh(
        new THREE.BoxGeometry(alt ? 0.34 : 0.24, 0.31, alt ? 0.24 : 0.34),
        mats.basaltStone,
      );
      quoin.position.set(x, 0.32 + qi * 0.34, z);
      quoin.castShadow = true;
      quoin.receiveShadow = true;
      tier3Group.add(quoin);
    }
  });

  // Integrated 3D Red-Brick Forge Backing Panels & Stone-and-Brick Architectural String-Course Bands
  const t3WallBrickSegments: BrickWallSegment[] = [
    // Bay 0 fireproof brick hearth backing (with radial forge heat/soot darkening)
    {
      cx: -6.8,
      cy: 0.22,
      cz: -9.58,
      rotY: 0,
      length: 2.5,
      height: 3.26,
      depthOffset: 0.186,
      bond: 'running',
      soot: { mode: 'radial', uCenter: 0, vCenter: 1.38, radius: 1.55, intensity: 0.44 },
    },
    // Bay 1 fireproof brick hearth backing (preserving wall lantern cutout at worldX = -4.60)
    {
      cx: -3.95,
      cy: 0.22,
      cz: -9.58,
      rotY: 0,
      length: 2.0,
      height: 3.26,
      depthOffset: 0.186,
      bond: 'running',
      cutouts: [{ uMin: -0.81, uMax: -0.49, vMin: 1.93, vMax: 2.53 }],
      soot: { mode: 'radial', uCenter: 0, vCenter: 1.38, radius: 1.4, intensity: 0.44 },
    },
    // Bay 2 lower fireproof brick hearth backing (below Frieze 2)
    {
      cx: 2.0,
      cy: 0.22,
      cz: -9.58,
      rotY: 0,
      length: 2.4,
      height: 1.5,
      depthOffset: 0.186,
      bond: 'running',
      soot: { mode: 'radial', uCenter: 0, vCenter: 1.05, radius: 1.35, intensity: 0.4 },
    },
    // Back wall horizontal brick soldier-course string-course connecting between forge bays
    { cx: -8.765, cy: 1.46, cz: -9.58, rotY: 0, length: 1.37, height: 0.26, depthOffset: 0.186, bond: 'soldier' },
    { cx: -5.25, cy: 1.46, cz: -9.58, rotY: 0, length: 0.54, height: 0.26, depthOffset: 0.186, bond: 'soldier' },
    { cx: -1.075, cy: 1.46, cz: -9.58, rotY: 0, length: 3.69, height: 0.26, depthOffset: 0.186, bond: 'soldier' },
    { cx: 4.965, cy: 1.46, cz: -9.58, rotY: 0, length: 3.47, height: 0.26, depthOffset: 0.186, bond: 'soldier' },
    // Left wall horizontal brick soldier-course band flanking the forge production wing (aligned seamlessly at y=1.46)
    { cx: -9.6, cy: 1.46, cz: -6.225, rotY: Math.PI / 2, length: 6.45, height: 0.26, depthOffset: 0.186, bond: 'soldier' },
  ];
  buildBrickMasonryInstanced(tier3Group, t3WallBrickSegments, mats.realBrickBlock, {
    seed: 7387,
    minProtrusion: 0.036,
    maxProtrusion: 0.058,
    mortarGap: 0.013,
    edgeDarkening: 0.24,
    castShadow: true,
    receiveShadow: true,
  });

  // Recessed Stone-to-Brick Architectural Shadow Fillets framing soldier-course bands & hearth backing joints
  [1.45, 1.725].forEach((fy) => {
    const backFillet = new THREE.Mesh(new THREE.BoxGeometry(16.1, 0.028, 0.045), mats.basaltStone);
    backFillet.position.set(-0.9, fy, -9.365);
    tier3Group.add(backFillet);
    const leftFillet = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 6.45), mats.basaltStone);
    leftFillet.position.set(-9.385, fy, -6.225);
    tier3Group.add(leftFillet);
  });
  // Vertical basalt stone border jambs cleanly separating red-brick forge backing panels from stone walls
  [-8.06, -5.54, -4.96, -2.94].forEach((bx) => {
    const vTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 3.28, 0.068), mats.basaltStone);
    vTrim.position.set(bx, 1.85, -9.36);
    tier3Group.add(vTrim);
  });

  // Global Illumination Contact Ambient Occlusion Strips along wall-floor & forge plinth seams
  addContactAoStrip(tier3Group, -9.2, 0.034, -1.0, 16.7, 0.56, Math.PI / 2, 0.68);
  addContactAoStrip(tier3Group, -0.9, 0.041, -9.22, 17.1, 0.56, 0, 0.68);
  addContactAoStrip(tier3Group, 7.32, 0.034, -5.5, 8.0, 0.48, Math.PI / 2, 0.58);
  addContactAoStrip(tier3Group, 7.32, 0.034, 4.05, 6.7, 0.44, Math.PI / 2, 0.56);
  addContactAoStrip(tier3Group, -5.58, 0.034, 7.16, 7.8, 0.44, 0, 0.54);
  addContactAoStrip(tier3Group, 4.6, 0.034, 7.16, 5.9, 0.44, 0, 0.54);
  addContactAoStrip(tier3Group, -1.4, 0.035, -6.02, 15.2, 0.38, 0, 0.54);

  // Mobile-friendly vertical corner crevice AO deepening interior room corners
  addCornerCreviceAo(tier3Group, -9.16, 1.85, -9.16, 3.62, 0.88, Math.PI / 4, 0.42);
  addCornerCreviceAo(tier3Group, 7.22, 1.48, -9.16, 2.86, 0.82, -Math.PI / 4, 0.38);
  addCornerCreviceAo(tier3Group, -9.16, 0.54, 7.02, 0.94, 0.72, (3 * Math.PI) / 4, 0.34);
  addCornerCreviceAo(tier3Group, 7.22, 0.54, 7.02, 0.94, 0.72, -(3 * Math.PI) / 4, 0.34);

  // Collect hall metalwork rivets into a single instanced draw call for forged-iron authenticity
  const hallRivets: RivetSpec[] = [];

  // Sculpted Basalt & Iron Geometric Wall Pilasters & Frieze Panels
  const addWallFrieze = (px: number, py: number, pz: number, rotY: number, width: number) => {
    const f = new THREE.Group();
    f.position.set(px, py, pz);
    f.rotation.y = rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(width, 1.35, 0.12), mats.forgedIron);
    frame.castShadow = true;
    f.add(frame);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 1.18, 0.14), mats.basaltStone);
    f.add(slab);
    const diamond = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.17), mats.forgedIron);
    diamond.rotation.z = Math.PI / 4;
    f.add(diamond);
    const centerBoss = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), mats.goldTrimAccent);
    centerBoss.position.z = 0.08;
    f.add(centerBoss);

    // Corner forged rivets on each iron frieze frame
    const fRivets: RivetSpec[] = [];
    [-1, 1].forEach((sx) => {
      [-1, 1].forEach((sy) => {
        fRivets.push({ x: sx * (width * 0.5 - 0.07), y: sy * 0.59, z: 0.065, rx: Math.PI / 2, scale: 0.95 });
      });
    });
    addIronRivetsInstanced(f, fRivets, mats.forgedIron);
    tier3Group.add(f);
  };
  addWallFrieze(-1.8, 2.55, -9.27, 0, 1.65);
  addWallFrieze(1.85, 2.55, -9.27, 0, 2.1);
  addWallFrieze(-9.29, 2.42, -5.0, Math.PI / 2, 2.75);
  addWallFrieze(-9.29, 2.42, 0.45, Math.PI / 2, 2.75);
  addWallFrieze(-9.29, 2.42, 4.9, Math.PI / 2, 2.3);

  // Polygonal Stone Columns with Stepped Basalt Plinths & Riveted Forged-Iron Collars
  const buildColumn = (cx: number, cz: number, height: number) => {
    const col = new THREE.Group();
    col.position.set(cx, 0, cz);
    const lowerPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), mats.forgedIron);
    lowerPlinth.position.y = 0.07;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    col.add(lowerPlinth);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.54), mats.basaltStone);
    plinth.position.y = 0.25;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    col.add(plinth);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, height, 8), mats.basaltStone);
    shaft.position.y = 0.3 + height / 2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    col.add(shaft);

    // Lower & upper riveted forged-iron shaft binding rings
    [0.3 + height * 0.16, 0.3 + height * 0.52, 0.3 + height * 0.88].forEach((ry, idx) => {
      const r = idx === 0 ? 0.248 : idx === 1 ? 0.238 : 0.224;
      const ironRing = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.09, 8), mats.forgedIron);
      ironRing.position.y = ry;
      col.add(ironRing);
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2;
        hallRivets.push({
          x: cx + Math.cos(ang) * (r + 0.008),
          y: ry,
          z: cz + Math.sin(ang) * (r + 0.008),
          rx: Math.sin(ang) !== 0 ? Math.PI / 2 : 0,
          rz: Math.cos(ang) !== 0 ? Math.PI / 2 : 0,
          scale: 0.88,
        });
      }
    });

    const capNeck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), mats.basaltStone);
    capNeck.position.y = 0.3 + height - 0.02;
    col.add(capNeck);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.54), mats.forgedIron);
    cap.position.y = 0.3 + height + 0.11;
    cap.castShadow = true;
    col.add(cap);
    addContactAoBox(col, 0, cz < -6 ? 0.041 : 0.035, 0, 0.96, 0.96, 0, 0.62);
    tier3Group.add(col);
  };
  // Place columns tightly at bay dividers & outer corners (exact obstacle footprints!)
  [
    [-8.6, -6.52],
    [-5.12, -6.52],
    [-2.78, -6.52],
    [0.25, -6.52],
    [3.88, -6.52],
    [-9.15, 7.15],
    [7.25, 7.15],
  ].forEach(([cx, cz]) => buildColumn(cx, cz, 2.7));
  addIronRivetsInstanced(tier3Group, hallRivets, mats.forgedIron);

  // High Medieval Foundry Red-Brick Segmental Arches seated solidly on column caps & kissing the roof beam
  const forgeBayArches: BrickArchSpec[] = [
    { cx: -6.86, cy: 3.06, cz: -6.52, radiusX: 1.66, radiusY: 0.62, archThickness: 0.19, depth: 0.34, brickCount: 19, startAngle: 0.08, endAngle: Math.PI - 0.08, sootIntensity: 0.24 },
    { cx: -3.95, cy: 3.06, cz: -6.52, radiusX: 1.12, radiusY: 0.6, archThickness: 0.18, depth: 0.34, brickCount: 15, startAngle: 0.08, endAngle: Math.PI - 0.08, sootIntensity: 0.24 },
    { cx: 2.065, cy: 3.06, cz: -6.52, radiusX: 1.72, radiusY: 0.62, archThickness: 0.19, depth: 0.34, brickCount: 19, startAngle: 0.08, endAngle: Math.PI - 0.08, sootIntensity: 0.22 },
  ];
  buildBrickArchInstanced(tier3Group, forgeBayArches, mats.realBrickBlock, {
    seed: 7613,
    castShadow: !isSoftwareGl,
    receiveShadow: true,
  });

  // Exposed Charred Oak Roof Trusses over Forge Wing & Outer Perimeter (open center for crisp 3rd-person view!)
  const roofTimberPanels: WoodPlankPanelSpec[] = [];
  [-9.15, -6.52].forEach((tz) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(17.16, 0.22, 0.24), mats.charredOak);
    beam.position.set(-0.9, 3.85, tz);
    beam.castShadow = !isSoftwareGl;
    tier3Group.add(beam);
    roofTimberPanels.push(
      { cx: -0.9, cy: 3.85, cz: tz + 0.115, rotY: 0, width: 17.16, height: 0.22, grainAxis: 'horizontal', plankWidth: 0.115, plankThickness: 0.02, staggerJoints: true, palette: CHARRED_WOOD_PALETTE },
      { cx: -0.9, cy: 3.85, cz: tz - 0.115, rotY: Math.PI, width: 17.16, height: 0.22, grainAxis: 'horizontal', plankWidth: 0.115, plankThickness: 0.02, staggerJoints: true, palette: CHARRED_WOOD_PALETTE },
      { cx: -0.9, cy: 3.745, cz: tz, rotX: Math.PI / 2, width: 17.16, height: 0.24, grainAxis: 'horizontal', plankWidth: 0.12, plankThickness: 0.018, staggerJoints: true, palette: CHARRED_WOOD_PALETTE },
    );
  });
  [-8.6, -5.12, -2.78, 0.25, 3.88, 7.25].forEach((rx) => {
    const rafter = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 3.12), mats.charredOak);
    rafter.position.set(rx, 3.92, -7.85);
    tier3Group.add(rafter);
    roofTimberPanels.push(
      { cx: rx - 0.095, cy: 3.92, cz: -7.85, rotY: -Math.PI / 2, width: 3.12, height: 0.22, grainAxis: 'horizontal', plankWidth: 0.115, plankThickness: 0.02, staggerJoints: true, palette: CHARRED_WOOD_PALETTE },
      { cx: rx + 0.095, cy: 3.92, cz: -7.85, rotY: Math.PI / 2, width: 3.12, height: 0.22, grainAxis: 'horizontal', plankWidth: 0.115, plankThickness: 0.02, staggerJoints: true, palette: CHARRED_WOOD_PALETTE },
      { cx: rx, cy: 3.815, cz: -7.85, rotX: Math.PI / 2, rotZ: Math.PI / 2, width: 3.12, height: 0.22, grainAxis: 'horizontal', plankWidth: 0.115, plankThickness: 0.018, staggerJoints: true, palette: CHARRED_WOOD_PALETTE },
    );
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.14), mats.forgedIron);
    strap.position.set(rx, 3.92, -6.52);
    tier3Group.add(strap);
  });
  buildWoodPlankPanelsInstanced(tier3Group, roofTimberPanels, mats.realWoodPlank, {
    seed: 7741,
    castShadow: !isSoftwareGl,
    receiveShadow: true,
  });

  // Hanging Wrought-Iron Chandelier over Forge Walkway
  const chandelier = new THREE.Group();
  chandelier.position.set(-1.1, 3.45, -6.52);
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.65, 6), mats.forgedIron);
  chain.position.y = 0.32;
  chandelier.add(chain);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 6, 16), mats.forgedIron);
  wheel.rotation.x = Math.PI / 2;
  chandelier.add(wheel);
  for (let c = 0; c < 4; c++) {
    const ang = (c * Math.PI) / 2;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.08, 8), mats.forgedIron);
    cup.position.set(Math.cos(ang) * 0.62, 0.06, Math.sin(ang) * 0.62);
    chandelier.add(cup);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), mats.ember);
    flame.position.set(Math.cos(ang) * 0.62, 0.16, Math.sin(ang) * 0.62);
    chandelier.add(flame);
  }
  tier3Group.add(chandelier);

  // =========================================================================
  // 3. GRAND IRON ENTRANCE, SIGNBOARD & IRON DOUBLE DOORS
  // =========================================================================
  [-1.62, 1.62].forEach((jx, jIdx) => {
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 2.95, 0.58), mats.mortarBed);
    jamb.position.set(jx, 1.475, 7.45);
    jamb.castShadow = true;
    tier3Group.add(jamb);
    const jambBrickCutout = [{ uMin: -0.34, uMax: 0.34, vMin: 0.96, vMax: 1.52 }];
    const jambStones: MasonryWallSegment[] = [
      { cx: jx, cy: 0, cz: 7.45, rotY: 0, length: 0.52, height: 2.74, depthOffset: 0.276, cutouts: jambBrickCutout },
      { cx: jx, cy: 0, cz: 7.45, rotY: Math.PI, length: 0.52, height: 2.74, depthOffset: 0.276, cutouts: jambBrickCutout },
      { cx: jx, cy: 0, cz: 7.45, rotY: jIdx === 0 ? Math.PI / 2 : -Math.PI / 2, length: 0.58, height: 2.74, depthOffset: 0.246, cutouts: jambBrickCutout },
    ];
    buildStoneMasonryInstanced(tier3Group, jambStones, mats.realStoneBlock, {
      seed: 910 + jIdx * 37,
      courseScale: 0.72,
      minProtrusion: 0.032,
      maxProtrusion: 0.056,
      mortarGap: 0.014,
      castShadow: true,
    });
    // Integrated red-brick banding course interlocking cleanly into the stone entrance jambs
    buildBrickMasonryInstanced(
      tier3Group,
      [
        { cx: jx, cy: 0.96, cz: 7.45, rotY: 0, length: 0.52, height: 0.56, depthOffset: 0.276, bond: 'header', brickScale: 0.88 },
        { cx: jx, cy: 0.96, cz: 7.45, rotY: Math.PI, length: 0.52, height: 0.56, depthOffset: 0.276, bond: 'header', brickScale: 0.88 },
        { cx: jx, cy: 0.96, cz: 7.45, rotY: jIdx === 0 ? Math.PI / 2 : -Math.PI / 2, length: 0.58, height: 0.56, depthOffset: 0.246, bond: 'header', brickScale: 0.88 },
      ],
      mats.realBrickBlock,
      {
        seed: 947 + jIdx * 41,
        minProtrusion: 0.03,
        maxProtrusion: 0.048,
        mortarGap: 0.011,
        castShadow: true,
        receiveShadow: true,
      },
    );
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.68), mats.forgedIron);
    plate.position.set(jx, 2.86, 7.45);
    tier3Group.add(plate);
  });
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.06, 0.44, 0.68), mats.forgedIron);
  lintel.position.set(0, 3.04, 7.45);
  tier3Group.add(lintel);
  // Subtle recessed red-brick segmental arch tucked under the forged-iron entrance lintel
  buildBrickArchInstanced(
    tier3Group,
    [
      {
        cx: 0,
        cy: 2.48,
        cz: 7.45,
        radiusX: 1.32,
        radiusY: 0.34,
        archThickness: 0.16,
        depth: 0.44,
        brickCount: 15,
        startAngle: 0.24,
        endAngle: Math.PI - 0.24,
      },
    ],
    mats.realBrickBlock,
    { seed: 977, castShadow: true, receiveShadow: true },
  );

  const signPlate = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.74, 0.16), mats.forgedIron);
  signPlate.position.set(0, 3.62, 7.58);
  tier3Group.add(signPlate);
  const signInlay = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.54, 0.06), mats.ashlarStone);
  signInlay.position.set(0, 3.62, 7.66);
  tier3Group.add(signInlay);
  const signTrim = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.12, 0.2), mats.goldTrimAccent);
  signTrim.position.set(0, 4.0, 7.58);
  tier3Group.add(signTrim);

  // Crossed Iron Sword + Iron Axe Crest on Grand Entrance Sign
  const signSword = createWeaponMeshById('ironSword', mats, 4);
  signSword.scale.setScalar(0.84);
  signSword.position.set(-0.18, 3.3, 7.72);
  signSword.rotation.z = -0.62;
  tier3Group.add(signSword);
  const signAxe = createWeaponMeshById('ironAxe', mats, 4);
  signAxe.scale.setScalar(0.82);
  signAxe.position.set(0.18, 3.3, 7.72);
  signAxe.rotation.z = 0.62;
  tier3Group.add(signAxe);

  const buildIronDoorWing = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    const width = 1.4;
    const cx = side === -1 ? width / 2 : -width / 2;

    const panel = new THREE.Mesh(new THREE.BoxGeometry(width - 0.02, 2.56, 0.13), mats.charredOak);
    panel.position.set(cx, 1.29, 0);
    panel.castShadow = true;
    g.add(panel);

    buildWoodPlankPanelsInstanced(
      g,
      [
        {
          cx,
          cy: 1.29,
          cz: 0.062,
          rotY: 0,
          width: width - 0.04,
          height: 2.52,
          grainAxis: 'vertical',
          plankWidth: 0.22,
          plankThickness: 0.022,
          gap: 0.012,
          palette: CHARRED_WOOD_PALETTE,
        },
        {
          cx,
          cy: 1.29,
          cz: -0.062,
          rotY: Math.PI,
          width: width - 0.04,
          height: 2.52,
          grainAxis: 'vertical',
          plankWidth: 0.22,
          plankThickness: 0.022,
          gap: 0.012,
          palette: CHARRED_WOOD_PALETTE,
        },
      ],
      mats.realWoodPlank,
      { seed: side === -1 ? 841 : 842, castShadow: true, receiveShadow: true },
    );

    const doorRivets: RivetSpec[] = [];
    [0.18, 1.28, 2.44].forEach((ry) => {
      const band = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.15, 0.19), mats.forgedIron);
      band.position.set(cx, ry, 0);
      g.add(band);
      [-0.45, 0, 0.45].forEach((rx) => {
        doorRivets.push({ x: cx + rx, y: ry, z: 0.1, rx: Math.PI / 2, scale: 0.9 });
        doorRivets.push({ x: cx + rx, y: ry, z: -0.1, rx: Math.PI / 2, scale: 0.9 });
      });
    });
    addIronRivetsInstanced(g, doorRivets, mats.forgedIron);

    const handleX = side === -1 ? width - 0.18 : -width + 0.18;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 6, 12), mats.goldTrimAccent);
    ring.position.set(handleX, 1.12, 0.12);
    g.add(ring);
    return g;
  };
  const doorLeftIron = buildIronDoorWing(-1);
  const doorRightIron = buildIronDoorWing(1);
  doorLeftIron.visible = false;
  doorRightIron.visible = false;

  // =========================================================================
  // 4. IRON-ARMORED CHECKOUT COUNTER (Top Y = 1.17!) & MASTER FORGE CHAIR
  // =========================================================================
  const counter = new THREE.Group();
  counter.position.set(4.85, 0, 4.0);
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.05, 2.98), mats.basaltStone);
  counterBase.position.y = 0.525;
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  counter.add(counterBase);

  const counterPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.16, 3.12), mats.forgedIron);
  counterPlinth.position.y = 0.08;
  counter.add(counterPlinth);

  // Top surface MUST be at y = 1.17 (center 1.11 + half-height 0.06 = 1.17)
  const counterTop = new THREE.Mesh(createBeveledBoxGeometry(1.38, 0.12, 3.14, 0.018), mats.honedSteel);
  counterTop.position.y = 1.11;
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  counter.add(counterTop);

  // Subtle weapon-placement & brass-coin abrasion patina on the honed steel checkout top
  buildWorkshopFloorDecals(counter, [
    { kind: 'table_wear', x: -0.08, z: 0.32, scaleX: 0.86, scaleZ: 1.48, rotY: 0.06, strength: 0.62, y: 1.173 },
    { kind: 'drag_scratches', x: 0.1, z: -0.45, scaleX: 0.68, scaleZ: 0.96, rotY: -0.14, strength: 0.54, y: 1.173 },
  ]);

  const counterEdgeBand = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.045, 3.16), mats.forgedIron);
  counterEdgeBand.position.y = 1.055;
  counter.add(counterEdgeBand);

  const counterBrace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 2.35), mats.forgedIron);
  counterBrace.position.set(-0.62, 0.56, 0);
  counter.add(counterBrace);

  const counterRivets: RivetSpec[] = [];
  [-1.08, -0.54, 0.54, 1.08].forEach((rz) => {
    counterRivets.push({ x: -0.665, y: 0.84, z: rz, rz: Math.PI / 2, scale: 0.92 });
    counterRivets.push({ x: -0.665, y: 0.28, z: rz, rz: Math.PI / 2, scale: 0.92 });
  });
  addIronRivetsInstanced(counter, counterRivets, mats.forgedIron);

  const counterBoss = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.28), mats.goldTrimAccent);
  counterBoss.rotation.x = Math.PI / 4;
  counterBoss.position.set(-0.64, 0.56, 0);
  counter.add(counterBoss);

  const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.52), mats.leather);
  ledger.position.set(-0.16, 1.2, -0.82);
  ledger.rotation.y = 0.18;
  counter.add(ledger);

  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.08, 8), mats.forgedIron);
  lanternBase.position.set(-0.28, 1.2, -1.24);
  counter.add(lanternBase);
  const lanternGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.09, 0.18, 8),
    mats.ember,
  );
  lanternGlow.position.set(-0.28, 1.32, -1.24);
  counter.add(lanternGlow);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.1, 8), mats.forgedIron);
  lanternCap.position.set(-0.28, 1.45, -1.24);
  counter.add(lanternCap);
  addContactAoBox(counter, 0, 0.034, 0, 1.88, 3.66, 0, 0.66);
  tier3Group.add(counter);

  // Decorative Wrought-Iron & Leather Master Chair at TIER2_THRONE_OBSTACLE spot
  const masterChair = new THREE.Group();
  masterChair.position.set(6.35, 0, 5.28);
  masterChair.rotation.y = -Math.PI * 0.58;
  addContactAoBox(masterChair, 0, 0.034, 0, 1.02, 1.02, 0, 0.56);
  const chairBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 8), mats.forgedIron);
  chairBase.position.y = 0.05;
  chairBase.castShadow = true;
  chairBase.receiveShadow = true;
  masterChair.add(chairBase);
  const chairStem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.36, 8), mats.forgedIron);
  chairStem.position.y = 0.25;
  chairStem.castShadow = true;
  masterChair.add(chairStem);
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.52), mats.leather);
  chairSeat.position.y = 0.45;
  chairSeat.castShadow = true;
  chairSeat.receiveShadow = true;
  masterChair.add(chairSeat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.92, 0.12), mats.forgedIron);
  chairBack.position.set(0, 0.94, -0.22);
  chairBack.rotation.x = -0.08;
  chairBack.castShadow = true;
  chairBack.receiveShadow = true;
  masterChair.add(chairBack);
  const chairCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), mats.goldTrimAccent);
  chairCrest.position.set(0, 1.46, -0.26);
  chairCrest.castShadow = true;
  masterChair.add(chairCrest);
  tier3Group.add(masterChair);

  // =========================================================================
  // 5. TIER 3 FORGE OUTPUT BENCH & STORAGE COAL/INGOT PROPS
  // =========================================================================
  addContactAoBox(tier3Group, 5.05, 0.041, -7.8, 2.34, 2.34, 0, 0.66);
  const outBenchPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.12, 1.84), mats.forgedIron);
  outBenchPlinth.position.set(5.05, 0.06, -7.8);
  outBenchPlinth.castShadow = true;
  outBenchPlinth.receiveShadow = true;
  tier3Group.add(outBenchPlinth);
  const outBenchBase = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.66, 1.7), mats.mortarBed);
  outBenchBase.position.set(5.05, 0.43, -7.8);
  outBenchBase.castShadow = true;
  outBenchBase.receiveShadow = true;
  tier3Group.add(outBenchBase);
  buildStoneMasonryInstanced(
    tier3Group,
    [
      { cx: 5.05, cy: 0.12, cz: -7.8, rotY: 0, length: 1.66, height: 0.62, depthOffset: 0.836 },
      { cx: 5.05, cy: 0.12, cz: -7.8, rotY: -Math.PI / 2, length: 1.66, height: 0.62, depthOffset: 0.836 },
      { cx: 5.05, cy: 0.12, cz: -7.8, rotY: Math.PI / 2, length: 1.66, height: 0.62, depthOffset: 0.836 },
      { cx: 5.05, cy: 0.12, cz: -7.8, rotY: Math.PI, length: 1.66, height: 0.62, depthOffset: 0.836 },
    ],
    mats.realStoneBlock,
    {
      seed: 5050,
      courseScale: 0.72,
      minProtrusion: 0.036,
      maxProtrusion: 0.064,
      mortarGap: 0.016,
      cornerDarkening: 0.24,
      wearDarkening: 0.12,
    },
  );
  const outBenchTop = new THREE.Mesh(createBeveledBoxGeometry(1.88, 0.12, 1.88, 0.018), mats.forgedIron);
  outBenchTop.position.set(5.05, 0.79, -7.8);
  outBenchTop.castShadow = true;
  outBenchTop.receiveShadow = true;
  tier3Group.add(outBenchTop);
  const outBenchPlate = new THREE.Mesh(createBeveledBoxGeometry(1.66, 0.028, 1.66, 0.008), mats.honedSteel);
  outBenchPlate.position.set(5.05, 0.855, -7.8);
  outBenchPlate.receiveShadow = true;
  tier3Group.add(outBenchPlate);
  buildWorkshopFloorDecals(tier3Group, [
    { kind: 'table_wear', x: 5.05, z: -7.8, scaleX: 1.42, scaleZ: 1.42, rotY: 0.26, strength: 0.68, y: 0.872 },
    { kind: 'anvil_dust', x: 5.14, z: -7.72, scaleX: 1.15, scaleZ: 1.05, rotY: -0.3, strength: 0.56, y: 0.873 },
  ]);

  // Storage Corner Iron Weapon Crate & Timber-Planked Coal Bunker (with grounded contact AO & iron corner straps)
  addContactAoBox(tier3Group, 6.75, 0.041, -8.35, 1.28, 1.22, 0, 0.6);
  const coalBin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.54, 0.81), mats.charredOak);
  coalBin.position.set(6.75, 0.27, -8.35);
  coalBin.castShadow = true;
  tier3Group.add(coalBin);
  const coalBinRim = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.065, 0.88), mats.forgedIron);
  coalBinRim.position.set(6.75, 0.53, -8.35);
  tier3Group.add(coalBinRim);
  buildWoodPlankPanelsInstanced(
    tier3Group,
    [
      { cx: 6.75, cy: 0.275, cz: -8.35 + 0.402, rotY: 0, width: 0.9, height: 0.54, grainAxis: 'vertical', plankWidth: 0.18, plankThickness: 0.022, palette: CHARRED_WOOD_PALETTE },
      { cx: 6.75, cy: 0.275, cz: -8.35 - 0.402, rotY: Math.PI, width: 0.9, height: 0.54, grainAxis: 'vertical', plankWidth: 0.18, plankThickness: 0.022, palette: CHARRED_WOOD_PALETTE },
      { cx: 6.75 - 0.436, cy: 0.275, cz: -8.35, rotY: -Math.PI / 2, width: 0.82, height: 0.54, grainAxis: 'vertical', plankWidth: 0.18, plankThickness: 0.022, palette: CHARRED_WOOD_PALETTE },
      { cx: 6.75 + 0.436, cy: 0.275, cz: -8.35, rotY: Math.PI / 2, width: 0.82, height: 0.54, grainAxis: 'vertical', plankWidth: 0.18, plankThickness: 0.022, palette: CHARRED_WOOD_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 9640, castShadow: true, receiveShadow: true },
  );
  const coalMound = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), mats.coalBed);
  coalMound.scale.set(1.15, 0.65, 1.0);
  coalMound.position.set(6.75, 0.55, -8.35);
  tier3Group.add(coalMound);

  // =========================================================================
  // 6. TIER 3 STONE + IRON DISPLAY RACKS & LEGACY CLEARANCE RACK (LAYOUT PRESERVED)
  // =========================================================================
  const rackSlots3 = {} as Record<WeaponId, THREE.Group[]>;
  const rackPedestals3 = {} as Record<WeaponId, THREE.Mesh[]>;
  for (const wId of WEAPON_ORDER) {
    rackSlots3[wId] = [];
    rackPedestals3[wId] = [];
  }

  const buildIronDisplayRack = (
    category: RackCategoryId,
    cx: number,
    cz: number,
    rotY: number,
    items: WeaponId[],
    width = 3.05,
  ) => {
    const rackGroup = new THREE.Group();
    rackGroup.position.set(cx, 0, cz);
    rackGroup.rotation.y = rotY;
    tier3Group.add(rackGroup);

    const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, 1.56), mats.mortarBed);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    rackGroup.add(base);
    buildStoneMasonryInstanced(
      rackGroup,
      [
        { cx: 0, cy: 0, cz: 0, rotY: 0, length: width - 0.04, height: 0.32, depthOffset: 0.766 },
        { cx: 0, cy: 0, cz: 0, rotY: Math.PI, length: width - 0.04, height: 0.32, depthOffset: 0.766 },
        { cx: 0, cy: 0, cz: 0, rotY: -Math.PI / 2, length: 1.52, height: 0.32, depthOffset: width * 0.5 - 0.014 },
        { cx: 0, cy: 0, cz: 0, rotY: Math.PI / 2, length: 1.52, height: 0.32, depthOffset: width * 0.5 - 0.014 },
      ],
      mats.realStoneBlock,
      {
        seed: 800 + Math.round(Math.abs(cx * 17 + cz * 31)),
        courseScale: 0.62,
        minProtrusion: 0.034,
        maxProtrusion: 0.058,
        mortarGap: 0.015,
        cornerDarkening: 0.22,
        wearDarkening: 0.1,
      },
    );
    addContactAoBox(rackGroup, 0, 0.034, 0, width + 0.44, 2.04, 0, 0.66);

    const baseTrim = new THREE.Mesh(createBeveledBoxGeometry(width + 0.1, 0.09, 1.66, 0.015), mats.forgedIron);
    baseTrim.position.y = 0.35;
    baseTrim.castShadow = true;
    baseTrim.receiveShadow = true;
    rackGroup.add(baseTrim);

    const shelfMid = new THREE.Mesh(createBeveledBoxGeometry(width - 0.18, 0.14, 1.24, 0.016), mats.forgedIron);
    shelfMid.position.set(0, 0.69, -0.06);
    shelfMid.castShadow = true;
    shelfMid.receiveShadow = true;
    rackGroup.add(shelfMid);

    // Subtle blade-rest abrasion patina on the forged-iron rack shelves
    buildWorkshopFloorDecals(rackGroup, [
      { kind: 'drag_scratches', x: 0, z: 0.36, scaleX: width - 0.52, scaleZ: 0.44, rotY: 0.06, strength: 0.58, y: 0.398 },
      { kind: 'table_wear', x: 0, z: -0.1, scaleX: width - 0.56, scaleZ: 0.48, rotY: -0.08, strength: 0.55, y: 0.763 },
    ]);

    const rackRivets: RivetSpec[] = [];
    [-width / 2 + 0.14, width / 2 - 0.14].forEach((px) => {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.8, 1.36), mats.basaltStone);
      pier.position.set(px, 0.9, -0.08);
      pier.castShadow = true;
      pier.receiveShadow = true;
      rackGroup.add(pier);
      const pierBand = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.08, 1.4), mats.forgedIron);
      pierBand.position.set(px, 1.15, -0.08);
      rackGroup.add(pierBand);
      const cap = new THREE.Mesh(createBeveledBoxGeometry(0.3, 0.12, 1.44, 0.016), mats.forgedIron);
      cap.position.set(px, 1.84, -0.08);
      cap.castShadow = true;
      cap.receiveShadow = true;
      rackGroup.add(cap);
      rackRivets.push({ x: px, y: 1.15, z: 0.63, rx: Math.PI / 2, scale: 0.9 });
      rackRivets.push({ x: px, y: 1.84, z: 0.65, rx: Math.PI / 2, scale: 0.9 });
    });

    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(width - 0.44, 1.56, 0.14), mats.forgedIron);
    backBoard.position.set(0, 0.98, -0.62);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    rackGroup.add(backBoard);

    const backRelief = new THREE.Mesh(
      new THREE.BoxGeometry(width - 0.64, 1.36, 0.06),
      mats.basaltStone,
    );
    backRelief.position.set(0, 1.0, -0.53);
    backRelief.receiveShadow = true;
    rackGroup.add(backRelief);

    const cornice = new THREE.Mesh(createBeveledBoxGeometry(width + 0.14, 0.18, 0.32, 0.018), mats.forgedIron);
    cornice.position.set(0, 1.86, -0.6);
    cornice.castShadow = true;
    cornice.receiveShadow = true;
    rackGroup.add(cornice);

    for (let ri = -2; ri <= 2; ri++) {
      rackRivets.push({ x: (ri / 2) * (width * 0.4), y: 0.35, z: 0.835, rx: Math.PI / 2, scale: 0.88 });
      rackRivets.push({ x: (ri / 2) * (width * 0.38), y: 1.86, z: -0.435, rx: Math.PI / 2, scale: 0.9 });
    }
    addIronRivetsInstanced(rackGroup, rackRivets, mats.forgedIron);

    const emblemFrame = new THREE.Mesh(new THREE.BoxGeometry(width * 0.56, 0.2, 0.2), mats.forgedIron);
    emblemFrame.position.set(0, 2.02, -0.6);
    rackGroup.add(emblemFrame);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(width * 0.48, 0.12, 0.22), mats.goldTrimAccent);
    emblem.position.set(0, 2.02, -0.6);
    rackGroup.add(emblem);

    const colSpacing = 1.15;
    const startX = -((items.length - 1) * colSpacing) / 2;

    items.forEach((wId, itemIdx) => {
      const ix = startX + itemIdx * colSpacing;
      for (let s = 0; s < 6; s++) {
        const tierRow = s % 2;
        const depthOffset = Math.floor(s / 2);
        const px = ix + (depthOffset - 1) * 0.26;
        const py = tierRow === 0 ? 0.42 : 0.79;
        const pz = tierRow === 0 ? 0.44 - depthOffset * 0.11 : -0.18 - depthOffset * 0.1;

        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 10), mats.honedSteel);
        ped.position.set(px, py, pz);
        rackGroup.add(ped);
        rackPedestals3[wId].push(ped);

        const slotAnchor = new THREE.Group();
        slotAnchor.position.set(px, py + 0.03, pz);
        slotAnchor.rotation.x = 0.22;
        slotAnchor.scale.setScalar(wId === 'ironAxe' || wId === 'ironWarhammer' ? 1.18 : 1.36);
        slotAnchor.visible = false;
        slotAnchor.add(createWeaponMeshById(wId, mats, 1));
        rackGroup.add(slotAnchor);
        rackSlots3[wId].push(slotAnchor);
      }
    });

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.3, 1.98, 1.75),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.position.set(0, 0.98, 0);
    hitbox.userData = { interactType: 'rack', rackType: 'iron', category, weaponId: items[0], minTier: 3 };
    rackGroup.add(hitbox);
    interactables.push(hitbox);
  };

  buildIronDisplayRack('swords', -7.35, 2.7, Math.PI / 2, ['ironSword', 'ironSickle']);
  buildIronDisplayRack('daggers', -7.35, -1.7, Math.PI / 2, ['ironDagger'], 2.75);
  buildIronDisplayRack('heavy', -1.0, -1.6, 0, ['ironAxe', 'ironWarhammer']);

  // Tier 3 Legacy Clearance Rack at (-7.55, 5.6) supporting ALL 6 leftover wood+stone weapons
  const tier3ClearanceRack = new THREE.Group();
  tier3ClearanceRack.position.set(-7.55, 0, 5.6);
  tier3ClearanceRack.rotation.y = Math.PI / 2;
  tier3ClearanceRack.visible = false;
  tier3Group.add(tier3ClearanceRack);

  const clrBase = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.29, 1.35), mats.charredOak);
  clrBase.position.y = 0.145;
  clrBase.castShadow = true;
  tier3ClearanceRack.add(clrBase);
  const clrShelf = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 1.12), mats.forgedIron);
  clrShelf.position.set(0, 0.58, -0.05);
  clrShelf.castShadow = true;
  clrShelf.receiveShadow = true;
  tier3ClearanceRack.add(clrShelf);
  const clrBack = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.24, 0.08), mats.charredOak);
  clrBack.position.set(0, 0.85, -0.54);
  clrBack.castShadow = true;
  clrBack.receiveShadow = true;
  tier3ClearanceRack.add(clrBack);
  buildWoodPlankPanelsInstanced(
    tier3ClearanceRack,
    [
      { cx: 0, cy: 0.15, cz: 0.672, rotY: 0, width: 1.62, height: 0.28, grainAxis: 'horizontal', plankWidth: 0.14, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
      { cx: 0, cy: 0.15, cz: -0.672, rotY: Math.PI, width: 1.62, height: 0.28, grainAxis: 'horizontal', plankWidth: 0.14, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
      { cx: -0.806, cy: 0.15, cz: 0, rotY: -Math.PI / 2, width: 1.34, height: 0.28, grainAxis: 'horizontal', plankWidth: 0.14, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
      { cx: 0.806, cy: 0.15, cz: 0, rotY: Math.PI / 2, width: 1.34, height: 0.28, grainAxis: 'horizontal', plankWidth: 0.14, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
      { cx: 0, cy: 0.292, cz: 0, rotX: -Math.PI / 2, width: 1.62, height: 1.34, grainAxis: 'horizontal', plankWidth: 0.22, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
      { cx: 0, cy: 0.85, cz: -0.502, rotY: 0, width: 1.46, height: 1.22, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
      { cx: 0, cy: 0.85, cz: -0.578, rotY: Math.PI, width: 1.46, height: 1.22, grainAxis: 'vertical', plankWidth: 0.22, plankThickness: 0.018, palette: CHARRED_WOOD_PALETTE },
    ],
    mats.realWoodPlank,
    { seed: 1109, castShadow: true, receiveShadow: true },
  );

  const legacyWeapons: WeaponId[] = [
    'woodenDagger',
    'woodenSword',
    'stoneDagger',
    'stoneAxe',
    'stoneWarhammer',
    'stoneSword',
  ];
  legacyWeapons.forEach((wId, wIdx) => {
    const col = wIdx % 3;
    const row = Math.floor(wIdx / 3);
    const ix = (col - 1) * 0.44;
    const py = row === 0 ? 0.34 : 0.66;
    const pz = row === 0 ? 0.36 : -0.18;
    for (let s = 0; s < 6; s++) {
      const px = ix + (s % 2 === 0 ? -0.07 : 0.07);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.04, 8), mats.ashWood);
      ped.position.set(px, py, pz + Math.floor(s / 2) * 0.04);
      tier3ClearanceRack.add(ped);
      rackPedestals3[wId].push(ped);

      const anchor = new THREE.Group();
      anchor.position.set(px, py + 0.03, pz + Math.floor(s / 2) * 0.04);
      anchor.rotation.x = 0.2;
      anchor.scale.setScalar(0.95);
      anchor.visible = false;
      anchor.add(createWeaponMeshById(wId, mats, 1));
      tier3ClearanceRack.add(anchor);
      rackSlots3[wId].push(anchor);
    }
  });

  const clrHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(1.85, 1.65, 1.65),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  clrHitbox.position.set(0, 0.82, 0);
  clrHitbox.userData = {
    interactType: 'rack',
    rackType: 'clearance',
    isClearance: true,
    category: 'swords',
    weaponId: 'stoneSword',
    minTier: 3,
  };
  tier3ClearanceRack.add(clrHitbox);
  interactables.push(clrHitbox);

  addContactAoBox(tier3ClearanceRack, 0, 0.034, 0, 1.98, 1.72, 0, 0.58);

  // =========================================================================
  // 7. WORK-WEAR FLOOR DECALS (Forge Ash, Coal Soot, Anvil Scale, Foot & Bench Wear)
  // =========================================================================
  buildForgeWingAndHallDecals(tier3Group, {
    seed: 3303,
    activeBays: [{ x: -6.8 }, { x: -3.95, isCompact: true }, { x: 2.0 }],
    isWoodFloor: false,
    hallY: 0.032,
    forgePadY: 0.04,
  });

  // Extra blacksmith workshop ash, coal dust, hammer-scale & floor wear decals around hearths, bench & counter
  const extraIronWorkshopDecals: FloorDecalPlacement[] = [
    // Hearth apron ash, scorch & cooled spark spreads in front of Bays 0, 1, 2
    { kind: 'ash_smudge', x: -6.82, z: -7.42, y: 0.041, scaleX: 1.65, scaleZ: 1.08, rotY: 0.14, strength: 0.72 },
    { kind: 'light_scorch', x: -6.78, z: -7.52, y: 0.042, scaleX: 1.35, scaleZ: 0.88, rotY: -0.08, strength: 0.62 },
    { kind: 'spark_flecks', x: -6.65, z: -7.12, y: 0.042, scaleX: 1.2, scaleZ: 0.92, rotY: 0.4, strength: 0.75 },
    { kind: 'ash_smudge', x: -3.95, z: -7.42, y: 0.041, scaleX: 1.32, scaleZ: 0.94, rotY: -0.18, strength: 0.72 },
    { kind: 'light_scorch', x: -3.92, z: -7.52, y: 0.042, scaleX: 1.12, scaleZ: 0.82, rotY: 0.12, strength: 0.6 },
    { kind: 'spark_flecks', x: -3.85, z: -7.12, y: 0.042, scaleX: 1.05, scaleZ: 0.86, rotY: -0.35, strength: 0.75 },
    { kind: 'ash_smudge', x: 2.0, z: -7.42, y: 0.041, scaleX: 1.48, scaleZ: 0.96, rotY: 0.06, strength: 0.56 },
    // Coal bunker spill, crushed coal dust & iron-scale scatter around output bench
    { kind: 'coal_dust', x: 6.42, z: -8.12, y: 0.041, scaleX: 1.28, scaleZ: 1.15, rotY: 0.42, strength: 0.78 },
    { kind: 'anvil_dust', x: 5.05, z: -6.72, y: 0.041, scaleX: 1.45, scaleZ: 0.95, rotY: -0.22, strength: 0.62 },
    { kind: 'drag_scratches', x: 4.15, z: -6.85, y: 0.041, scaleX: 1.25, scaleZ: 0.78, rotY: 0.35, strength: 0.6 },
    // Subtle workshop foot traffic, rack-perimeter grit & crate scuffs near racks and checkout counter
    { kind: 'foot_wear', x: 3.55, z: 4.0, y: 0.032, scaleX: 1.4, scaleZ: 2.2, rotY: 0.04, strength: 0.56 },
    { kind: 'foot_wear', x: -5.55, z: 2.65, y: 0.032, scaleX: 1.2, scaleZ: 2.1, rotY: -0.08, strength: 0.55 },
    { kind: 'crevice_grit', x: -5.62, z: -1.7, y: 0.032, scaleX: 1.25, scaleZ: 1.75, rotY: 0.14, strength: 0.54 },
    { kind: 'drag_scratches', x: -1.0, z: -0.45, y: 0.032, scaleX: 1.5, scaleZ: 0.85, rotY: 0.1, strength: 0.56 },
  ];
  buildWorkshopFloorDecals(tier3Group, extraIronWorkshopDecals);

  // Surface-aligned vertical wall soot plumes behind torches & flanking the upper hearth bays
  buildSurfaceDecals(
    tier3Group,
    generateWallSootPlacements(
      [
        { x: -9.31, y: 2.86, z: -1.6, facing: 'west', scaleU: 0.72, scaleV: 1.18, strength: 0.85 },
        { x: -4.6, y: 2.86, z: -9.31, facing: 'north', scaleU: 0.76, scaleV: 1.2, strength: 0.88 },
        { x: 4.2, y: 2.86, z: -9.31, facing: 'north', scaleU: 0.72, scaleV: 1.15, strength: 0.82 },
      ],
      3907,
    ),
  );

  return {
    tier3Group,
    doorLeftIron,
    doorRightIron,
    fireShaderMaterials,
    smokeSprites,
    heatShimmerMeshes,
    rackSlots3,
    rackPedestals3,
    tier3ClearanceRack,
    interactables,
  };
}
