import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildRawGitHubUrl, DEFAULT_GITHUB_GLB_REPO } from './githubGlbLoader';
import { createWeaponMeshById, ShopMaterials } from './models';
import type { StandaloneRackLayout } from './shopLayoutConfig';
import type { RackLevel } from './tycoon';
import {
  TYCOON_WEAPON_ORDER,
  TycoonRackPadId,
  TycoonWeaponId,
  WEAPON_CATALOG,
} from './weaponCatalog';
import {
  attachWorld1WeaponToGroup,
  getWeaponShelfPresentation,
} from './world1AssetRegistry';
import { computePopInBounce } from './factoryVfxSystem';

// ============================================================================
// STANDALONE WEAPON RACKS SYSTEM (SINGLE SOURCE FOR ALL 6 WEAPON RACK LINES)
// ============================================================================
//
// All rack construction, visual styling, level evolution (Lv.1 -> Lv.2 -> Lv.3),
// weapon slot presentation, Hall 2 subtle aura animation, and future `.glb`
// model loading live cleanly inside this standalone module.
//
// To attach real `.glb` rack meshes from the GitHub repository later without
// touching any other game system, simply fill in `glbPath` inside
// `RACK_GLB_ASSETS` below (or call `registerRackGlbAsset(weaponId, ...)`).

export type RackTierStyle = 'modest_workshop' | 'obsidian_arcane';

export interface RackPalette {
  /** Tabletop primary surface color */
  woodTop: number;
  /** Cabinet / apron / lower shelf body color */
  woodFrame: number;
  /** Legs / plinth / dark structural framing color */
  woodDark: number;
  /** Cloth / velvet display runner surface color */
  cloth: number;
  /** Stitched border or glowing hem color */
  clothBorder: number;
  /** Corner straps / rivets / metallic trim color */
  hardware: number;
  /** Circular weapon rest pad color */
  pad: number;
  /** Base perimeter edge rail color */
  accentTrim: number;
  /** Subtle aura glow color (null for Hall 1 modest racks) */
  auraColor: number | null;
  /** Emissive tint for Hall 2 inlaid energy strip & subtle Lv.3 prism facets */
  auraEmissive: number | null;
}

export interface RackVisualConfig {
  weaponId: TycoonWeaponId;
  hall: 1 | 2;
  tierStyle: RackTierStyle;
  palette: RackPalette;
}

export interface RackGlbOverrideConfig {
  /**
   * Relative path inside the GitHub GLB repository (e.g. 'racks/wooden_sword_rack.glb')
   * or full `https://` URL. Leave `null` to use the built-in procedural rack mesh.
   */
  glbPath: string | null;
  /** Optional uniform scale multiplier applied after auto-fitting to the rack footprint */
  scale?: number;
  /** Optional vertical Y offset in meters after grounding flush to y = 0 */
  yOffset?: number;
  /** Optional extra Y-axis rotation offset in radians */
  rotYOffset?: number;
  /** Optional custom weapon surface height (defaults to 0.966m) */
  surfaceY?: number;
}

/**
 * Central visual progression table for all 6 weapon rack lines:
 * - Hall 1 (woodenSword, ironSword, knightShield):
 *   Modest, practical, grounded medieval carpentry/smithing tables — warm oak/walnut,
 *   muted oatmeal/ash linen, forged dark iron hardware (ZERO exaggerated gold/yellow).
 * - Hall 2 (battleAxe [Royal Spear], royalBow, arcaneStaff):
 *   Refined obsidian-slate pedestals with electric-blue, indigo, and deep-violet accents
 *   plus a balanced, subtle breathing aura (leaving plenty of headroom for the Grand Market).
 */
export const RACK_VISUAL_CONFIGS: Record<TycoonWeaponId, RackVisualConfig> = {
  woodenSword: {
    weaponId: 'woodenSword',
    hall: 1,
    tierStyle: 'modest_workshop',
    palette: {
      woodTop: 0xb58656,
      woodFrame: 0x875c35,
      woodDark: 0x5c3c20,
      cloth: 0xe8dfd0,
      clothBorder: 0xb8a388,
      hardware: 0x4d5866,
      pad: 0x9b866d,
      accentTrim: 0x6c4c2f,
      auraColor: null,
      auraEmissive: null,
    },
  },
  ironSword: {
    weaponId: 'ironSword',
    hall: 1,
    tierStyle: 'modest_workshop',
    palette: {
      woodTop: 0xa57446,
      woodFrame: 0x78502e,
      woodDark: 0x4e321a,
      cloth: 0xdfd8cc,
      clothBorder: 0x8c877d,
      hardware: 0x3f4956,
      pad: 0x87837c,
      accentTrim: 0x4b5563,
      auraColor: null,
      auraEmissive: null,
    },
  },
  knightShield: {
    weaponId: 'knightShield',
    hall: 1,
    tierStyle: 'modest_workshop',
    palette: {
      woodTop: 0x94643c,
      woodFrame: 0x6b4527,
      woodDark: 0x442a17,
      cloth: 0xd8d2c6,
      clothBorder: 0x7a7670,
      hardware: 0x374151,
      pad: 0x75777e,
      accentTrim: 0x3b4452,
      auraColor: null,
      auraEmissive: null,
    },
  },
  battleAxe: {
    weaponId: 'battleAxe',
    hall: 2,
    tierStyle: 'obsidian_arcane',
    palette: {
      woodTop: 0x22293b,
      woodFrame: 0x181d2b,
      woodDark: 0x10141f,
      cloth: 0x1c3a6e,
      clothBorder: 0x38bdf8,
      hardware: 0x7d92b0,
      pad: 0x264b82,
      accentTrim: 0x2a3550,
      auraColor: 0x38bdf8,
      auraEmissive: 0x0284c7,
    },
  },
  royalBow: {
    weaponId: 'royalBow',
    hall: 2,
    tierStyle: 'obsidian_arcane',
    palette: {
      woodTop: 0x23243d,
      woodFrame: 0x191a2e,
      woodDark: 0x111222,
      cloth: 0x30266e,
      clothBorder: 0x6366f1,
      hardware: 0x8b95c0,
      pad: 0x3b337a,
      accentTrim: 0x303259,
      auraColor: 0x6366f1,
      auraEmissive: 0x4338ca,
    },
  },
  arcaneStaff: {
    weaponId: 'arcaneStaff',
    hall: 2,
    tierStyle: 'obsidian_arcane',
    palette: {
      woodTop: 0x271f3b,
      woodFrame: 0x1c162c,
      woodDark: 0x120e1e,
      cloth: 0x3e1f66,
      clothBorder: 0x8b5cf6,
      hardware: 0x9b8ec4,
      pad: 0x4c2b7a,
      accentTrim: 0x3a2b5e,
      auraColor: 0x8b5cf6,
      auraEmissive: 0x6d28d9,
    },
  },
};

/**
 * Future `.glb` attachment table for all 6 weapon racks.
 * By default every `glbPath` is `null` so the procedural meshes render immediately with zero 404s.
 * To connect real `.glb` files from the GitHub repo later, set `glbPath` here (e.g. `'Rack_Wood.glb'`).
 */
export const RACK_GLB_ASSETS: Record<TycoonWeaponId, RackGlbOverrideConfig> = {
  woodenSword: { glbPath: null, scale: 1, yOffset: 0, rotYOffset: 0 },
  ironSword: { glbPath: null, scale: 1, yOffset: 0, rotYOffset: 0 },
  knightShield: { glbPath: null, scale: 1, yOffset: 0, rotYOffset: 0 },
  battleAxe: { glbPath: null, scale: 1, yOffset: 0, rotYOffset: 0 },
  royalBow: { glbPath: null, scale: 1, yOffset: 0, rotYOffset: 0 },
  arcaneStaff: { glbPath: null, scale: 1, yOffset: 0, rotYOffset: 0 },
};

export function getRackVisualConfig(weaponId: TycoonWeaponId): RackVisualConfig {
  return RACK_VISUAL_CONFIGS[weaponId];
}

export function getRackGlbConfig(weaponId: TycoonWeaponId): RackGlbOverrideConfig {
  return RACK_GLB_ASSETS[weaponId];
}

/**
 * Runtime hook to register or update a `.glb` rack asset path for any weapon line
 * without modifying any other game system.
 */
export function registerRackGlbAsset(
  weaponId: TycoonWeaponId,
  config: Partial<RackGlbOverrideConfig> & { glbPath: string | null },
): RackGlbOverrideConfig {
  const next: RackGlbOverrideConfig = {
    ...RACK_GLB_ASSETS[weaponId],
    ...config,
  };
  RACK_GLB_ASSETS[weaponId] = next;
  return next;
}

export function resolveRackGlbUrl(glbPath: string | null): string | null {
  if (!glbPath || !glbPath.trim()) return null;
  const trimmed = glbPath.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return buildRawGitHubUrl(trimmed, DEFAULT_GITHUB_GLB_REPO);
}

// ============================================================================
// PURE RACK LAYOUT, SCALE, AURA & PALETTE HELPERS (UNIT-TESTABLE)
// ============================================================================

export const RACK_PAD_SURFACE_Y = 0.952;
export const RACK_WEAPON_SLOT_Y = 0.966;

/**
 * Clean non-overlapping weapon slot coordinates matched to each visual rack level's tabletop size:
 * - Lv.1 (2 slots, compact 0.76x0.86 tabletop): 2 spacious centered pads
 * - Lv.2 (4 slots, medium 0.92x0.98 tabletop): 2x2 balanced grid
 * - Lv.3 (6 slots, grand 1.06x1.08 tabletop): 3x2 grand showcase grid
 */
export function getRackSlotPositions(perRackCapacity: number): Array<[number, number]> {
  if (perRackCapacity <= 2) {
    return [
      [-0.44, 0.0],
      [0.44, 0.0],
    ];
  }
  if (perRackCapacity <= 4) {
    return [
      [-0.5, -0.22],
      [0.5, -0.22],
      [-0.5, 0.22],
      [0.5, 0.22],
    ];
  }
  return [
    [-0.74, -0.25],
    [0.0, -0.25],
    [0.74, -0.25],
    [-0.74, 0.25],
    [0.0, 0.25],
    [0.74, 0.25],
  ];
}

export function getRackTableScaleForLevel(level: RackLevel): { sx: number; sz: number } {
  if (level <= 1) return { sx: 0.76, sz: 0.86 };
  if (level === 2) return { sx: 0.92, sz: 0.98 };
  return { sx: 1.06, sz: 1.08 };
}

/**
 * Balanced, subtle breathing curve for Hall 2 obsidian/blue/violet aura.
 * Keeps floor glow and recessed rim inlay refined rather than loud or glaring.
 */
export function computeRackAuraPulse(
  elapsedSec: number,
  phaseOffset = 0,
): {
  floorOpacity: number;
  inlayEmissive: number;
  crystalEmissive: number;
} {
  const wave = 0.5 + 0.5 * Math.sin(elapsedSec * 1.9 + phaseOffset);
  return {
    floorOpacity: 0.24 + wave * 0.14,
    inlayEmissive: 0.48 + wave * 0.3,
    crystalEmissive: 0.62 + wave * 0.36,
  };
}

/**
 * Utility guard used in unit tests to verify no bright/exaggerated yellow-gold
 * hex slips into any Hall 1 or Hall 2 rack palette.
 */
export function isBrightGoldOrYellowHex(hex: number): boolean {
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  // Bright saturated gold/yellow has high R, high G, low B, and strong chroma
  return r >= 190 && g >= 145 && b <= 105 && r - b >= 95 && g - b >= 55;
}

// ============================================================================
// SINGLE-LOAD CACHED GLB LOADER FOR FUTURE RACK OVERRIDES
// ============================================================================

function canUseBrowserLoaders(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

const rackGlbCache = new Map<string, Promise<THREE.Group | null>>();
let sharedRackGltfLoader: GLTFLoader | null = null;

function getRackGltfLoader(): GLTFLoader {
  if (!sharedRackGltfLoader) {
    sharedRackGltfLoader = new GLTFLoader();
    sharedRackGltfLoader.setCrossOrigin('anonymous');
  }
  return sharedRackGltfLoader;
}

export function loadCachedRackGlb(glbPath: string): Promise<THREE.Group | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  const url = resolveRackGlbUrl(glbPath);
  if (!url) return Promise.resolve(null);

  const existing = rackGlbCache.get(url);
  if (existing) return existing;

  const loader = getRackGltfLoader();
  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      url,
      (gltf) => {
        const scene = gltf.scene;
        scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });
        resolve(scene);
      },
      undefined,
      (err) => {
        console.warn(`[RacksSystem] Failed to load rack GLB (${url}); keeping procedural rack.`, err);
        resolve(null);
      },
    );
  });

  rackGlbCache.set(url, promise);
  return promise;
}

/**
 * Normalizes a loaded `.glb` rack clone so it fits cleanly inside the bay's local
 * tabletop width/depth (`targetWidth` x `targetDepth`) and sits flush at `y = 0`.
 */
function normalizeRackGlbToFootprint(
  source: THREE.Group,
  targetWidth: number,
  targetDepth: number,
  config: RackGlbOverrideConfig,
): THREE.Group {
  const clone = source.clone(true);
  const pivot = new THREE.Group();
  pivot.add(clone);

  if (config.rotYOffset) {
    clone.rotation.y += config.rotYOffset;
  }

  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    box.getSize(size);
    const scaleX = targetWidth / Math.max(size.x, 0.001);
    const scaleZ = targetDepth / Math.max(size.z, 0.001);
    const fitScale = Math.min(scaleX, scaleZ) * (config.scale ?? 1);
    clone.scale.multiplyScalar(fitScale);

    pivot.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y += (config.yOffset ?? 0) - scaledBox.min.y;
  }

  return pivot;
}

// ============================================================================
// PROCEDURAL SOFT AURA GLOW TEXTURE (CACHED ONCE, ZERO 404s)
// ============================================================================

let sharedAuraGlowTexture: THREE.CanvasTexture | null = null;

function getSharedAuraGlowTexture(): THREE.CanvasTexture | null {
  if (!canUseBrowserLoaders()) return null;
  if (sharedAuraGlowTexture) return sharedAuraGlowTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.48, 'rgba(255, 255, 255, 0.42)');
    grad.addColorStop(0.78, 'rgba(255, 255, 255, 0.12)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedAuraGlowTexture = tex;
  return tex;
}

// ============================================================================
// RIG INTERFACES (100% BACKWARD-COMPATIBLE WITH UnifiedCounterBayRig)
// ============================================================================

export interface RackAuraRefs {
  floorGlowMat: THREE.MeshBasicMaterial;
  inlayMat: THREE.MeshStandardMaterial;
  crystalMat: THREE.MeshStandardMaterial;
  phaseOffset: number;
}

export interface RackBayRig {
  padId: TycoonRackPadId;
  rackSlot: 1 | 2;
  weaponId: TycoonWeaponId;
  layout: StandaloneRackLayout;
  bayGroup: THREE.Group;
  tableStructureGroup: THREE.Group;
  proceduralStructureGroup: THREE.Group;
  glbOverrideGroup: THREE.Group;
  tier2DecorGroup: THREE.Group;
  tier3DecorGroup: THREE.Group;
  velvetRunner: THREE.Mesh;
  lockedOverlay: THREE.Mesh;
  slots: THREE.Group[];
  slotPads: THREE.Mesh[];
  slotAnimT: number[];
  auraRefs: RackAuraRefs | null;
  activeGlbPath: string | null;
  lastCount: number;
  lastCapacity: number;
  lastLevel: number;
  lastBuilt: boolean;
}

export interface HallRacksRig {
  hallId: 1 | 2;
  root: THREE.Group;
  bays: Partial<Record<TycoonRackPadId, RackBayRig>>;
  baysList: RackBayRig[];
  getBaysForWeapon: (weaponId: TycoonWeaponId) => RackBayRig[];
  getSlotWorldPosition: (
    weaponId: TycoonWeaponId,
    slotIndex: number,
    perRackCap?: number,
    fallbackCenter?: { x: number; z: number },
  ) => THREE.Vector3;
  syncRacksState: (opts: {
    builtPads: Record<string, boolean>;
    inventory: Record<string, number>;
    capacities: Record<TycoonWeaponId, number>;
    rackLevels?: Record<TycoonWeaponId, RackLevel>;
  }) => void;
  tickRacksAnimation: (dt: number) => void;
  attachGlbForWeapon: (weaponId: TycoonWeaponId) => void;
}

/**
 * Attempts to load and attach a configured `.glb` model for a single rack bay.
 * If `RACK_GLB_ASSETS[weaponId].glbPath` is `null` or fails to load, the
 * procedural rack stays cleanly visible as the default.
 */
export function tryAttachGlbRackModel(bay: RackBayRig, weaponId: TycoonWeaponId): void {
  const cfg = RACK_GLB_ASSETS[weaponId];
  if (!cfg?.glbPath) return;
  if (bay.activeGlbPath === cfg.glbPath) return;
  const targetPath = cfg.glbPath;
  bay.activeGlbPath = targetPath;

  void loadCachedRackGlb(targetPath).then((loaded) => {
    if (!loaded || bay.activeGlbPath !== targetPath) return;
    bay.glbOverrideGroup.clear();
    const fitted = normalizeRackGlbToFootprint(
      loaded,
      bay.layout.width,
      bay.layout.depth,
      cfg,
    );
    bay.glbOverrideGroup.add(fitted);
    bay.glbOverrideGroup.visible = true;
    bay.proceduralStructureGroup.visible = false;
  });
}

// ============================================================================
// PROCEDURAL RACK BUILDERS (HALL 1 MODEST WORKSHOP + HALL 2 OBSIDIAN ARCANE)
// ============================================================================

function buildSingleRackBay(
  bayLayout: StandaloneRackLayout,
  mats: ShopMaterials,
  softShadowMat: THREE.MeshBasicMaterial,
  padGeo: THREE.CylinderGeometry,
): RackBayRig {
  const cfg = RACK_VISUAL_CONFIGS[bayLayout.weaponId];
  const p = cfg.palette;
  const isObsidian = cfg.tierStyle === 'obsidian_arcane';
  const rw = bayLayout.width;
  const rd = bayLayout.depth;

  const bayGroup = new THREE.Group();
  bayGroup.name = `standalone_rack_${bayLayout.padId}`;
  bayGroup.position.set(bayLayout.x, 0, bayLayout.z);
  bayGroup.rotation.y = bayLayout.rotY;
  bayGroup.visible = false;

  // Table structure group scales cleanly with rack level (Lv.1 -> Lv.2 -> Lv.3)
  // while keeping weapon slots unscaled in sibling slotsContainer!
  const tableStructureGroup = new THREE.Group();
  tableStructureGroup.name = `rack_table_${bayLayout.padId}`;
  bayGroup.add(tableStructureGroup);

  // Separate procedural vs future GLB container so `.glb` swaps cleanly without breaking slots
  const proceduralStructureGroup = new THREE.Group();
  proceduralStructureGroup.name = `rack_procedural_${bayLayout.padId}`;
  tableStructureGroup.add(proceduralStructureGroup);

  const glbOverrideGroup = new THREE.Group();
  glbOverrideGroup.name = `rack_glb_${bayLayout.padId}`;
  glbOverrideGroup.visible = false;
  tableStructureGroup.add(glbOverrideGroup);

  // Per-rack PBR materials derived from RACK_VISUAL_CONFIGS
  const topMat = new THREE.MeshStandardMaterial({
    color: p.woodTop,
    roughness: isObsidian ? 0.34 : 0.62,
    metalness: isObsidian ? 0.24 : 0.03,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: p.woodFrame,
    roughness: isObsidian ? 0.42 : 0.68,
    metalness: isObsidian ? 0.2 : 0.03,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: p.woodDark,
    roughness: isObsidian ? 0.46 : 0.72,
    metalness: isObsidian ? 0.22 : 0.04,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: p.cloth,
    roughness: isObsidian ? 0.68 : 0.86,
    metalness: isObsidian ? 0.08 : 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const clothBorderMat = new THREE.MeshStandardMaterial({
    color: p.clothBorder,
    roughness: isObsidian ? 0.36 : 0.78,
    metalness: isObsidian ? 0.3 : 0.06,
    emissive: isObsidian && p.auraEmissive ? p.auraEmissive : 0x000000,
    emissiveIntensity: isObsidian ? 0.32 : 0,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -1.5,
  });
  const hardwareMat = new THREE.MeshStandardMaterial({
    color: p.hardware,
    roughness: isObsidian ? 0.28 : 0.48,
    metalness: isObsidian ? 0.78 : 0.64,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: p.accentTrim,
    roughness: isObsidian ? 0.38 : 0.56,
    metalness: isObsidian ? 0.36 : 0.24,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: p.pad,
    roughness: isObsidian ? 0.34 : 0.5,
    metalness: isObsidian ? 0.45 : 0.52,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Soft ground contact shadow under standalone rack (grounded at y = 0.012)
  const rShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(rw + 0.28, rd + 0.26),
    softShadowMat,
  );
  rShadow.rotation.x = -Math.PI / 2;
  rShadow.position.set(0, 0.012, 0.03);
  proceduralStructureGroup.add(rShadow);

  let auraRefs: RackAuraRefs | null = null;

  // =========================================================================
  // BASE STRUCTURE: HALL 1 MODEST WORKBENCH vs HALL 2 OBSIDIAN PEDESTAL
  // =========================================================================
  if (isObsidian) {
    // Subtle soft floor aura mist tucked neatly under the obsidian plinth
    const auraTex = getSharedAuraGlowTexture();
    const floorGlowMat = new THREE.MeshBasicMaterial({
      color: p.auraColor ?? 0x38bdf8,
      map: auraTex ?? undefined,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(rw + 1.05, rd + 1.02),
      floorGlowMat,
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, 0.018, 0);
    proceduralStructureGroup.add(floorGlow);

    // Sculpted stepped obsidian plinth flush on floor (y = 0)
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.06, 0.14, rd - 0.06),
      darkMat,
    );
    plinth.position.set(0, 0.07, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    proceduralStructureGroup.add(plinth);

    // Cool titanium-silver base molding band (NO yellow/gold)
    const baseTrimBand = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.02, 0.028, rd - 0.02),
      hardwareMat,
    );
    baseTrimBand.position.set(0, 0.15, 0);
    proceduralStructureGroup.add(baseTrimBand);

    // Obsidian pedestal body with recessed slate side panels
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.2, 0.64, rd - 0.2),
      frameMat,
    );
    cabinet.position.set(0, 0.48, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    proceduralStructureGroup.add(cabinet);

    // 4 Beveled obsidian corner pillars
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.13, 0.82, 0.13),
          darkMat,
        );
        pillar.position.set(sx * (rw * 0.5 - 0.1), 0.41, sz * (rd * 0.5 - 0.1));
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        proceduralStructureGroup.add(pillar);
      }
    }

    // Subtle recessed glowing energy channel inlaid around the tabletop perimeter
    const inlayMat = new THREE.MeshStandardMaterial({
      color: p.auraColor ?? 0x38bdf8,
      emissive: p.auraEmissive ?? 0x0284c7,
      emissiveIntensity: 0.58,
      roughness: 0.22,
      metalness: 0.2,
    });
    for (const sz of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.12, 0.02, 0.026),
        inlayMat,
      );
      strip.position.set(0, 0.858, sz * (rd * 0.5 + 0.004));
      proceduralStructureGroup.add(strip);
    }
    for (const sx of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.02, rd - 0.12),
        inlayMat,
      );
      strip.position.set(sx * (rw * 0.5 + 0.004), 0.858, 0);
      proceduralStructureGroup.add(strip);
    }

    const crystalMat = new THREE.MeshStandardMaterial({
      color: p.auraColor ?? 0x38bdf8,
      emissive: p.auraEmissive ?? 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.16,
      metalness: 0.25,
    });

    auraRefs = {
      floorGlowMat,
      inlayMat,
      crystalMat,
      phaseOffset: bayLayout.bayIndex * 1.15,
    };
  } else {
    // HALL 1 MODEST MEDIEVAL WORKBENCH TABLE (grounded at y = 0, practical & proportional)
    // Lower wooden stretcher shelf
    const lowerShelf = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.26, 0.055, rd - 0.24),
      frameMat,
    );
    lowerShelf.position.set(0, 0.21, 0);
    lowerShelf.castShadow = true;
    lowerShelf.receiveShadow = true;
    proceduralStructureGroup.add(lowerShelf);

    // Practical under-table apron box
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.22, 0.22, rd - 0.22),
      frameMat,
    );
    apron.position.set(0, 0.69, 0);
    apron.castShadow = true;
    apron.receiveShadow = true;
    proceduralStructureGroup.add(apron);

    // 4 Sturdy square oak corner legs resting flush at y = 0
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.115, 0.82, 0.115),
          darkMat,
        );
        leg.position.set(sx * (rw * 0.5 - 0.11), 0.41, sz * (rd * 0.5 - 0.11));
        leg.castShadow = true;
        leg.receiveShadow = true;
        proceduralStructureGroup.add(leg);
      }
    }
  }

  // Chamfered Tabletop Slab (shared height = 0.855 -> top surface at 0.9025)
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(rw, 0.095, rd),
    topMat,
  );
  tableTop.position.set(0, 0.855, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  proceduralStructureGroup.add(tableTop);

  // Base perimeter edge rail
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(rw + 0.028, 0.03, 0.032),
      trimMat,
    );
    rail.position.set(0, 0.885, sz * (rd * 0.5));
    proceduralStructureGroup.add(rail);
  }
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.03, rd + 0.028),
      trimMat,
    );
    rail.position.set(sx * (rw * 0.5), 0.885, 0);
    proceduralStructureGroup.add(rail);
  }

  // Cloth / Velvet Runner elevated cleanly above tabletop (ZERO Z-fighting)
  const velvetRunner = new THREE.Mesh(
    new THREE.BoxGeometry(rw - 0.22, 0.024, rd - 0.22),
    clothMat,
  );
  velvetRunner.position.set(0, 0.922, 0);
  velvetRunner.receiveShadow = true;
  proceduralStructureGroup.add(velvetRunner);

  // =========================================================================
  // TIER 2 VISUAL EVOLUTION (Visible at Lv.2+):
  // Hall 1: Stitched linen hem + dark forged-iron corner straps & leg collars
  // Hall 2: Luminous velvet hem + brushed titanium-silver brackets & collar bands
  // =========================================================================
  const tier2DecorGroup = new THREE.Group();
  tier2DecorGroup.name = `rack_tier2_${bayLayout.padId}`;
  tier2DecorGroup.visible = false;
  proceduralStructureGroup.add(tier2DecorGroup);

  for (const sz of [-1, 1]) {
    const clothTrim = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.2, 0.012, 0.024),
      clothBorderMat,
    );
    clothTrim.position.set(0, 0.931, sz * ((rd - 0.22) * 0.5));
    tier2DecorGroup.add(clothTrim);
  }
  for (const sx of [-1, 1]) {
    const clothTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.012, rd - 0.2),
      clothBorderMat,
    );
    clothTrim.position.set(sx * ((rw - 0.22) * 0.5), 0.931, 0);
    tier2DecorGroup.add(clothTrim);
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.165, 0.11, 0.165),
        hardwareMat,
      );
      cornerCap.position.set(sx * (rw * 0.5 - 0.05), 0.855, sz * (rd * 0.5 - 0.05));
      cornerCap.castShadow = true;
      tier2DecorGroup.add(cornerCap);

      const legBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.145, 0.055, 0.145),
        hardwareMat,
      );
      legBand.position.set(sx * (rw * 0.5 - 0.105), 0.26, sz * (rd * 0.5 - 0.105));
      tier2DecorGroup.add(legBand);
    }
  }

  for (const sz of [-1, 1]) {
    const subMolding = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.12, 0.032, 0.036),
      hardwareMat,
    );
    subMolding.position.set(0, 0.785, sz * (rd * 0.5 - 0.04));
    tier2DecorGroup.add(subMolding);
  }

  // =========================================================================
  // TIER 3 VISUAL EVOLUTION (Visible at Lv.3 MAX):
  // Hall 1: Practical forged-iron end-guards, riveted corner caps & iron plaque (ZERO gold/yellow!)
  // Hall 2: Sleek obsidian/silver corner prism crystals + subtle luminous front/back rune bar
  // =========================================================================
  const tier3DecorGroup = new THREE.Group();
  tier3DecorGroup.name = `rack_tier3_${bayLayout.padId}`;
  tier3DecorGroup.visible = false;
  proceduralStructureGroup.add(tier3DecorGroup);

  if (isObsidian && auraRefs) {
    // 4 Sleek low-profile obsidian & brushed-silver corner crystal finials (tasteful, not flashy)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const socket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.068, 0.095, 6),
          hardwareMat,
        );
        socket.position.set(sx * (rw * 0.5 - 0.06), 0.94, sz * (rd * 0.5 - 0.06));
        socket.castShadow = true;
        tier3DecorGroup.add(socket);

        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.052, 0),
          auraRefs.crystalMat,
        );
        crystal.scale.set(0.85, 1.35, 0.85);
        crystal.position.set(sx * (rw * 0.5 - 0.06), 1.02, sz * (rd * 0.5 - 0.06));
        crystal.castShadow = true;
        tier3DecorGroup.add(crystal);
      }
    }

    // Sleek brushed-silver upper perimeter frame + subtle luminous apron rune bar
    for (const sz of [-1, 1]) {
      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(rw + 0.04, 0.034, 0.036),
        hardwareMat,
      );
      topBar.position.set(0, 0.902, sz * (rd * 0.5));
      tier3DecorGroup.add(topBar);

      const runeBar = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.52, 0.026, 0.026),
        auraRefs.inlayMat,
      );
      runeBar.position.set(0, 0.48, sz * ((rd - 0.18) * 0.5 + 0.015));
      tier3DecorGroup.add(runeBar);
    }
    for (const sx of [-1, 1]) {
      const topBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.034, rd + 0.04),
        hardwareMat,
      );
      topBar.position.set(sx * (rw * 0.5), 0.902, 0);
      tier3DecorGroup.add(topBar);
    }
  } else {
    // Hall 1 Lv.3: Practical forged-iron corner rivets, sturdy iron perimeter guard & riveted emblem plate
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const rivetPost = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, 0.06, 0.085),
          hardwareMat,
        );
        rivetPost.position.set(sx * (rw * 0.5 - 0.06), 0.922, sz * (rd * 0.5 - 0.06));
        rivetPost.castShadow = true;
        tier3DecorGroup.add(rivetPost);
      }
    }

    // Forged dark-iron perimeter guard rail
    for (const sz of [-1, 1]) {
      const ironRail = new THREE.Mesh(
        new THREE.BoxGeometry(rw + 0.036, 0.036, 0.036),
        hardwareMat,
      );
      ironRail.position.set(0, 0.9, sz * (rd * 0.5));
      tier3DecorGroup.add(ironRail);

      // Humble forged-iron guild plate & wood brace on front/back apron
      const ironPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.12, 0.028),
        hardwareMat,
      );
      ironPlate.position.set(0, 0.67, sz * ((rd - 0.2) * 0.5 + 0.018));
      tier3DecorGroup.add(ironPlate);

      const braceBar = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.36, 0.034, 0.032),
        darkMat,
      );
      braceBar.position.set(0, 0.53, sz * ((rd - 0.2) * 0.5 + 0.014));
      tier3DecorGroup.add(braceBar);
    }
    for (const sx of [-1, 1]) {
      const ironRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.036, rd + 0.036),
        hardwareMat,
      );
      ironRail.position.set(sx * (rw * 0.5), 0.9, 0);
      tier3DecorGroup.add(ironRail);
    }
  }

  // Apply Lv.1 initial compact tabletop dimensions
  const lv1Scale = getRackTableScaleForLevel(1);
  tableStructureGroup.scale.set(lv1Scale.sx, 1, lv1Scale.sz);

  // Hidden dummy kept for back-compat interface parity
  const lockedOverlay = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  lockedOverlay.visible = false;

  // Unscaled sibling container for 6 Weapon Display Slots (capacities 2 -> 4 -> 6)
  const slotsContainer = new THREE.Group();
  slotsContainer.name = `rack_slots_${bayLayout.padId}`;
  bayGroup.add(slotsContainer);

  const slots: THREE.Group[] = [];
  const slotPads: THREE.Mesh[] = [];
  const initialPositions = getRackSlotPositions(6);

  for (let i = 0; i < 6; i++) {
    const [sx, sz] = initialPositions[i];

    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(sx, RACK_PAD_SURFACE_Y, sz);
    pad.castShadow = true;
    pad.receiveShadow = true;
    pad.visible = false;
    slotsContainer.add(pad);
    slotPads.push(pad);

    const slotAnchor = new THREE.Group();
    slotAnchor.position.set(sx, RACK_WEAPON_SLOT_Y, sz);
    slotAnchor.visible = false;

    const pres = getWeaponShelfPresentation(bayLayout.weaponId);
    const weaponHolder = new THREE.Group();
    weaponHolder.rotation.set(pres.rotX, pres.rotY, pres.rotZ);
    weaponHolder.scale.setScalar(pres.scale);
    weaponHolder.userData.flushSurfaceY = 0;

    const proceduralWeapon = createWeaponMeshById(bayLayout.weaponId, mats, 1);
    proceduralWeapon.scale.setScalar(0.84);
    proceduralWeapon.position.y = 0.06;
    weaponHolder.add(proceduralWeapon);

    attachWorld1WeaponToGroup(weaponHolder, proceduralWeapon, bayLayout.weaponId);
    slotAnchor.add(weaponHolder);

    slotsContainer.add(slotAnchor);
    slots.push(slotAnchor);
  }

  const rig: RackBayRig = {
    padId: bayLayout.padId,
    rackSlot: bayLayout.rackSlot,
    weaponId: bayLayout.weaponId,
    layout: bayLayout,
    bayGroup,
    tableStructureGroup,
    proceduralStructureGroup,
    glbOverrideGroup,
    tier2DecorGroup,
    tier3DecorGroup,
    velvetRunner,
    lockedOverlay,
    slots,
    slotPads,
    slotAnimT: [1, 1, 1, 1, 1, 1],
    auraRefs,
    activeGlbPath: null,
    lastCount: -1,
    lastCapacity: -1,
    lastLevel: -1,
    lastBuilt: false,
  };

  // Automatically attach `.glb` if configured in RACK_GLB_ASSETS (no-op while glbPath === null)
  tryAttachGlbRackModel(rig, bayLayout.weaponId);

  return rig;
}

// ============================================================================
// HALL RACKS RIG FACTORY (CREATES, SYNCS & ANIMATES ALL 6 RACKS FOR A HALL)
// ============================================================================

export function createHallRacksRig(
  hallId: 1 | 2,
  bayLayouts: readonly StandaloneRackLayout[],
  mats: ShopMaterials,
): HallRacksRig {
  const root = new THREE.Group();
  root.name = `hall_racks_${hallId}`;

  const softShadowMat = new THREE.MeshBasicMaterial({
    color: hallId === 2 ? 0x171828 : 0x3f2e1e,
    transparent: true,
    opacity: hallId === 2 ? 0.18 : 0.14,
    depthWrite: false,
  });
  const padGeo = new THREE.CylinderGeometry(0.142, 0.17, 0.026, 16);

  const bays: Partial<Record<TycoonRackPadId, RackBayRig>> = {};
  const baysList: RackBayRig[] = [];

  for (const bayLayout of bayLayouts) {
    const rig = buildSingleRackBay(bayLayout, mats, softShadowMat, padGeo);
    root.add(rig.bayGroup);
    bays[bayLayout.padId] = rig;
    baysList.push(rig);
  }

  const getBaysForWeapon = (weaponId: TycoonWeaponId): RackBayRig[] =>
    baysList
      .filter((b) => b.weaponId === weaponId)
      .sort((a, b) => a.rackSlot - b.rackSlot);

  const getSlotWorldPosition = (
    weaponId: TycoonWeaponId,
    slotIndex: number,
    perRackCap = 6,
    fallbackCenter?: { x: number; z: number },
  ): THREE.Vector3 => {
    const weaponBays = getBaysForWeapon(weaponId);
    if (weaponBays.length === 0) {
      return new THREE.Vector3(fallbackCenter?.x ?? 0, 1.02, fallbackCenter?.z ?? 0);
    }
    const safeCap = Math.max(2, Math.min(6, perRackCap));
    const useSecondary =
      slotIndex >= safeCap && weaponBays.length > 1 && weaponBays[1].lastBuilt;
    const targetBay = useSecondary ? weaponBays[1] : weaponBays[0];
    const localIdx = useSecondary ? slotIndex - safeCap : slotIndex;
    const clampedIdx = Math.max(0, Math.min(targetBay.slots.length - 1, localIdx));
    const slot = targetBay.slots[clampedIdx];
    const worldPos = new THREE.Vector3();
    slot.getWorldPosition(worldPos);
    return worldPos;
  };

  const syncRacksState: HallRacksRig['syncRacksState'] = ({
    builtPads,
    inventory,
    capacities,
    rackLevels,
  }) => {
    const handledWeapons = new Set<TycoonWeaponId>();
    for (const bayLayout of bayLayouts) {
      const wid = bayLayout.weaponId;
      if (handledWeapons.has(wid)) continue;
      handledWeapons.add(wid);

      const cfg = WEAPON_CATALOG[wid];
      const weaponBays = getBaysForWeapon(wid);
      const level: RackLevel = rackLevels?.[wid]
        ? (Math.max(1, Math.min(3, rackLevels[wid])) as RackLevel)
        : capacities[wid] >= 6
          ? 3
          : capacities[wid] >= 4
            ? 2
            : 1;
      const perRackCap = level === 3 ? 6 : level === 2 ? 4 : 2;
      const totalInv = Math.max(0, Math.floor(inventory[wid] ?? 0));

      const primaryBuilt = Boolean(builtPads[cfg.rackPadId]);
      const secondaryBuilt = Boolean(builtPads[cfg.secondaryRackPadId]);

      let remainingInv = totalInv;
      for (const bay of weaponBays) {
        const built = bay.rackSlot === 1 ? primaryBuilt : secondaryBuilt;
        const count = built ? Math.min(perRackCap, remainingInv) : 0;
        if (built) {
          remainingInv = Math.max(0, remainingInv - count);
        }

        if (
          bay.lastBuilt !== built ||
          bay.lastCapacity !== perRackCap ||
          bay.lastLevel !== level ||
          bay.lastCount !== count
        ) {
          const prevCount = bay.lastCount;
          bay.lastBuilt = built;
          bay.lastCapacity = perRackCap;
          bay.lastLevel = level;
          bay.lastCount = count;

          bay.bayGroup.visible = built;
          bay.velvetRunner.visible = built;

          // Real 3D Visual Evolution per Rack Level (Lv.1 -> Lv.2 -> Lv.3)
          const { sx, sz } = getRackTableScaleForLevel(level);
          bay.tableStructureGroup.scale.set(sx, 1, sz);
          bay.tier2DecorGroup.visible = built && level >= 2;
          bay.tier3DecorGroup.visible = built && level >= 3;

          const surfaceY = RACK_GLB_ASSETS[wid]?.surfaceY ?? RACK_WEAPON_SLOT_Y;
          const padY = surfaceY - (RACK_WEAPON_SLOT_Y - RACK_PAD_SURFACE_Y);
          const positions = getRackSlotPositions(perRackCap);
          for (let i = 0; i < bay.slots.length; i++) {
            const inCap = built && i < perRackCap;
            const pos = positions[Math.min(i, positions.length - 1)];
            bay.slotPads[i].position.set(pos[0], padY, pos[1]);
            bay.slotPads[i].visible = inCap;
            const isNowFilled = inCap && i < count;
            bay.slots[i].visible = isNowFilled;
            // Elastic Pop-In Bounce for newly placed weapons
            if (isNowFilled && prevCount >= 0 && i >= prevCount) {
              bay.slotAnimT[i] = 0.001;
              const initPop = computePopInBounce(0.001);
              bay.slots[i].position.set(pos[0], surfaceY + initPop.yLift, pos[1]);
              bay.slots[i].scale.setScalar(initPop.scale);
            } else {
              bay.slotAnimT[i] = 1;
              bay.slots[i].position.set(pos[0], surfaceY, pos[1]);
              bay.slots[i].scale.setScalar(1);
            }
          }
        }
      }
    }
  };

  let auraElapsed = 0;

  const tickRacksAnimation = (dt: number): void => {
    auraElapsed += dt;
    for (let b = 0; b < baysList.length; b++) {
      const bay = baysList[b];
      if (!bay.bayGroup.visible) continue;

      const surfaceY = RACK_GLB_ASSETS[bay.weaponId]?.surfaceY ?? RACK_WEAPON_SLOT_Y;
      for (let i = 0; i < bay.slots.length; i++) {
        const curT = bay.slotAnimT[i];
        if (curT < 1) {
          const nextT = Math.min(1, curT + dt * 3.6);
          bay.slotAnimT[i] = nextT;
          const pop = computePopInBounce(nextT);
          bay.slots[i].scale.setScalar(pop.scale);
          bay.slots[i].position.y = surfaceY + pop.yLift;
        }
      }

      if (bay.auraRefs) {
        const pulse = computeRackAuraPulse(auraElapsed, bay.auraRefs.phaseOffset);
        bay.auraRefs.floorGlowMat.opacity = pulse.floorOpacity;
        bay.auraRefs.inlayMat.emissiveIntensity = pulse.inlayEmissive;
        bay.auraRefs.crystalMat.emissiveIntensity = pulse.crystalEmissive;
      }
    }
  };

  const attachGlbForWeapon = (weaponId: TycoonWeaponId): void => {
    for (const bay of getBaysForWeapon(weaponId)) {
      tryAttachGlbRackModel(bay, weaponId);
    }
  };

  return {
    hallId,
    root,
    bays,
    baysList,
    getBaysForWeapon,
    getSlotWorldPosition,
    syncRacksState,
    tickRacksAnimation,
    attachGlbForWeapon,
  };
}

export const ALL_RACK_WEAPON_IDS: readonly TycoonWeaponId[] = TYCOON_WEAPON_ORDER;
