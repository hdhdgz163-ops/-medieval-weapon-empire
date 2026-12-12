import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildRawGitHubUrl, DEFAULT_GITHUB_GLB_REPO } from './githubGlbLoader';
import { createWeaponMeshById, ShopMaterials } from './models';
import type { RackOrientation, StandaloneRackLayout } from './shopLayoutConfig';
import type { RackLevel } from './tycoon';
import {
  TYCOON_WEAPON_ORDER,
  TycoonRackPadId,
  TycoonWeaponId,
  WEAPON_CATALOG,
} from './weaponCatalog';
import {
  alignWeaponMeshFlushOnSurface,
  attachWorld1WeaponToGroup,
  getWeaponShelfPresentation,
} from './world1AssetRegistry';
import { computePopInBounce } from './factoryVfxSystem';

// ============================================================================
// STANDALONE WEAPON RACKS SYSTEM (ALL 6 FACTORIES × 2 RACKS = 12 RACKS TOTAL)
// ============================================================================
//
// Unified per-hall architectural craft + unmistakable per-factory visual emblems:
// - Hall 1 (6 racks: Wooden Sword, Iron Sword, Knight Shield — 2 each):
//   Unified handcrafted oak & walnut workshop display racks reinforced with
//   forged-iron brackets, corner gussets, rivets, arches, and woven linen runners.
// - Hall 2 (6 racks: Royal Spear, Royal Bow, Arcane Staff — 2 each):
//   Unified regal obsidian-marble & gilded-gold royal armory pedestals with fluted
//   stone pilasters, gothic alcoves, gilded filigree arches, royal velvet carpets,
//   and subtle breathing crystal/rune aura inlays.
// - Per-Factory Signature Emblems:
//   Every rack carries a crisp painted weapon shield plaque (front & back),
//   a factory-colored woven ribbon & cradle trim, AND an unscaled camera-facing
//   Corner Heraldic Crest Standard crowned with a sculpted 3D geometric weapon sigil
//   so both players and customers identify each factory's 2 racks at a glance.

export type RackTierStyle = 'hall1_workshop' | 'hall2_royal';

export type WeaponSigilKind =
  | 'wooden_sword'
  | 'iron_sword'
  | 'knight_shield'
  | 'royal_spear'
  | 'royal_bow'
  | 'arcane_staff';

export interface RackHallArchitecturePalette {
  /** Primary tabletop surface color */
  woodTop: number;
  /** Cabinet / apron / pedestal body color */
  woodFrame: number;
  /** Structural legs / plinth / pilasters color */
  woodDark: number;
  /** Linen / velvet display runner surface color */
  cloth: number;
  /** Primary forged-iron (Hall 1) or gilded-gold (Hall 2) metalwork color */
  hardware: number;
  /** Secondary brushed gunmetal / burnished gold highlight metal */
  hardwareHighlight: number;
  /** Base perimeter edge rail / cornice trim color */
  accentTrim: number;
  /** Outer metal ring of each weapon display cradle */
  pad: number;
}

export interface RackEmblemConfig {
  sigilKind: WeaponSigilKind;
  /** Signature bright accent color for crest border, ribbon trim, & gem */
  accentHex: number;
  /** Deep woven banner / silk cloth hem color */
  ribbonHex: number;
  /** Highlight / crystal glow color */
  glowHex: number;
  /** Subtle emissive tint (used for Hall 2 rune inlays & crystals, null in Hall 1) */
  emissiveHex: number | null;
  /** High-contrast heraldic plaque background CSS */
  badgeBgCss: string;
  /** High-contrast heraldic plaque rim CSS */
  badgeStrokeCss: string;
  /** High-contrast weapon silhouette fill CSS */
  iconFillCss: string;
  /** Short readable emblem badge title */
  labelAr: string;
  labelEn: string;
}

export interface RackPalette extends RackHallArchitecturePalette {
  /** Factory-colored stitched runner hem / silk border */
  clothBorder: number;
  /** Subtle aura glow color (null for Hall 1 grounded workshop racks) */
  auraColor: number | null;
  /** Emissive tint for Hall 2 inlaid energy strip & Lv.3 corner crystals */
  auraEmissive: number | null;
}

export interface RackVisualConfig {
  weaponId: TycoonWeaponId;
  hall: 1 | 2;
  tierStyle: RackTierStyle;
  architecture: RackHallArchitecturePalette;
  emblem: RackEmblemConfig;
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
  /** Optional custom weapon surface height (defaults to RACK_WEAPON_SLOT_Y) */
  surfaceY?: number;
}

/**
 * Unified Hall 1 Workshop Architectural Palette (shared verbatim across all 6 Hall 1 racks):
 * Hand-planed honey oak, seasoned walnut, smoked oak legs, natural parchment linen,
 * and hammered dark forged iron with brushed gunmetal rivets.
 */
export const HALL_1_ARCHITECTURE_PALETTE: RackHallArchitecturePalette = {
  woodTop: 0xb4804c,
  woodFrame: 0x82552e,
  woodDark: 0x4f3119,
  cloth: 0xebe2d2,
  hardware: 0x3b4450,
  hardwareHighlight: 0x677485,
  accentTrim: 0x5c3b20,
  pad: 0x4a5462,
};

/**
 * Unified Hall 2 Royal Armory Architectural Palette (shared verbatim across all 6 Hall 2 racks):
 * Polished carved dark obsidian-marble, midnight royal slate, deep imperial velvet,
 * sculpted antique royal gold filigree & pilasters, and silver-steel hairline trim.
 */
export const HALL_2_ARCHITECTURE_PALETTE: RackHallArchitecturePalette = {
  woodTop: 0x22293e,
  woodFrame: 0x191f30,
  woodDark: 0x101423,
  cloth: 0x1d2647,
  hardware: 0xd6aa43,
  hardwareHighlight: 0xf0cc6c,
  accentTrim: 0x9faec4,
  pad: 0xc99c3a,
};

/**
 * Distinct per-factory visual identity for all 6 weapon factories.
 * Applied to the heraldic shield plaques, corner crest standards, woven runner borders,
 * and Hall 2 signature gems so each factory's 2 racks are unmistakable at first glance.
 */
export const RACK_EMBLEM_CONFIGS: Record<TycoonWeaponId, RackEmblemConfig> = {
  woodenSword: {
    sigilKind: 'wooden_sword',
    accentHex: 0xd97706,
    ribbonHex: 0xb45309,
    glowHex: 0xf59e0b,
    emissiveHex: null,
    badgeBgCss: '#3b210a',
    badgeStrokeCss: '#f59e0b',
    iconFillCss: '#fde68a',
    labelAr: 'السيف الخشبي',
    labelEn: 'Wooden Sword',
  },
  ironSword: {
    sigilKind: 'iron_sword',
    accentHex: 0x0ea5e9,
    ribbonHex: 0x0369a1,
    glowHex: 0x38bdf8,
    emissiveHex: null,
    badgeBgCss: '#0b2540',
    badgeStrokeCss: '#38bdf8',
    iconFillCss: '#e0f2fe',
    labelAr: 'السيف الحديدي',
    labelEn: 'Iron Sword',
  },
  knightShield: {
    sigilKind: 'knight_shield',
    accentHex: 0xa855f7,
    ribbonHex: 0x7e22ce,
    glowHex: 0xc084fc,
    emissiveHex: null,
    badgeBgCss: '#291145',
    badgeStrokeCss: '#c084fc',
    iconFillCss: '#f3e8ff',
    labelAr: 'درع الفارس',
    labelEn: 'Knight Shield',
  },
  battleAxe: {
    sigilKind: 'royal_spear',
    accentHex: 0xef4444,
    ribbonHex: 0x991b1b,
    glowHex: 0xf87171,
    emissiveHex: 0xb91c1c,
    badgeBgCss: '#3f0c14',
    badgeStrokeCss: '#f87171',
    iconFillCss: '#fecaca',
    labelAr: 'الرمح الملكي',
    labelEn: 'Royal Spear',
  },
  royalBow: {
    sigilKind: 'royal_bow',
    accentHex: 0x10b981,
    ribbonHex: 0x065f46,
    glowHex: 0x34d399,
    emissiveHex: 0x047857,
    badgeBgCss: '#062c22',
    badgeStrokeCss: '#34d399',
    iconFillCss: '#d1fae5',
    labelAr: 'القوس الملكي',
    labelEn: 'Royal Bow',
  },
  arcaneStaff: {
    sigilKind: 'arcane_staff',
    accentHex: 0x22d3ee,
    ribbonHex: 0x155e75,
    glowHex: 0x67e8f9,
    emissiveHex: 0x0891b2,
    badgeBgCss: '#082a3b',
    badgeStrokeCss: '#22d3ee',
    iconFillCss: '#cffafe',
    labelAr: 'العصا السحرية',
    labelEn: 'Arcane Staff',
  },
};

function makeRackVisualConfig(weaponId: TycoonWeaponId, hall: 1 | 2): RackVisualConfig {
  const architecture =
    hall === 1 ? HALL_1_ARCHITECTURE_PALETTE : HALL_2_ARCHITECTURE_PALETTE;
  const emblem = RACK_EMBLEM_CONFIGS[weaponId];
  return {
    weaponId,
    hall,
    tierStyle: hall === 1 ? 'hall1_workshop' : 'hall2_royal',
    architecture,
    emblem,
    palette: {
      ...architecture,
      clothBorder: hall === 1 ? emblem.ribbonHex : emblem.accentHex,
      auraColor: hall === 2 ? emblem.accentHex : null,
      auraEmissive: hall === 2 ? emblem.emissiveHex : null,
    },
  };
}

/**
 * Central visual configuration table for all 6 weapon rack lines (12 racks total):
 * - Hall 1 (woodenSword, ironSword, knightShield):
 *   Unified oak-and-forged-iron workshop tables with distinct factory crest emblems.
 * - Hall 2 (battleAxe [Royal Spear], royalBow, arcaneStaff):
 *   Unified carved dark-marble & gilded-gold royal pedestals with distinct royal gem crests.
 */
export const RACK_VISUAL_CONFIGS: Record<TycoonWeaponId, RackVisualConfig> = {
  woodenSword: makeRackVisualConfig('woodenSword', 1),
  ironSword: makeRackVisualConfig('ironSword', 1),
  knightShield: makeRackVisualConfig('knightShield', 1),
  battleAxe: makeRackVisualConfig('battleAxe', 2),
  royalBow: makeRackVisualConfig('royalBow', 2),
  arcaneStaff: makeRackVisualConfig('arcaneStaff', 2),
};

/**
 * Future `.glb` attachment table for all 6 weapon racks.
 * By default every `glbPath` is `null` so the rich procedural meshes render immediately.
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
// PURE RACK LAYOUT, SCALE, CREST POSITION & AURA HELPERS (UNIT-TESTABLE)
// ============================================================================

export const RACK_PAD_SURFACE_Y = 0.952;
export const RACK_WEAPON_SLOT_Y = 0.968;

/** Fixed isometric South-East camera azimuth atan2(8.2, 15.8) so crest plaques face the player cleanly */
export const ISOMETRIC_CAMERA_YAW_RAD = Math.atan2(8.2, 15.8);

/**
 * Clean non-overlapping weapon slot coordinates matched to each visual rack level's tabletop size:
 * - Lv.1 (2 slots, compact 0.78x0.88 tabletop): 2 spacious centered cradles
 * - Lv.2 (4 slots, medium 0.92x0.97 tabletop): 2x2 balanced grid
 * - Lv.3 (6 slots, grand 1.03x1.04 tabletop): 3x2 grand showcase grid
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
      [-0.52, -0.22],
      [0.52, -0.22],
      [-0.52, 0.22],
      [0.52, 0.22],
    ];
  }
  return [
    [-0.74, -0.24],
    [0.0, -0.24],
    [0.74, -0.24],
    [-0.74, 0.24],
    [0.0, 0.24],
    [0.74, 0.24],
  ];
}

export function getRackTableScaleForLevel(level: RackLevel): { sx: number; sz: number } {
  if (level <= 1) return { sx: 0.78, sz: 0.88 };
  if (level === 2) return { sx: 0.92, sz: 0.97 };
  return { sx: 1.03, sz: 1.04 };
}

/**
 * Computes the local `(x, z)` corner for the unscaled Heraldic Crest Standard post
 * so it always stands on the camera-far / wall-anchored corner of the tabletop,
 * guaranteeing ZERO visual obstruction of displayed weapons from the SE isometric camera.
 */
export function getCrestStandardLocalCorner(
  orientation: RackOrientation,
  rw: number,
  rd: number,
  level: RackLevel,
): { x: number; z: number } {
  const { sx, sz } = getRackTableScaleForLevel(level);
  const halfW = rw * sx * 0.5 - 0.055;
  const halfD = rd * sz * 0.5 - 0.055;
  switch (orientation) {
    case 'wall_south':
      return { x: halfW, z: halfD };
    case 'wall_east':
      return { x: -halfW, z: -halfD };
    case 'wall_west':
      return { x: halfW, z: -halfD };
    case 'center':
    default:
      return { x: -halfW, z: -halfD };
  }
}

/**
 * Balanced, refined breathing pulse for Hall 2 royal marble/gold rune inlays & corner crystals.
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
    floorOpacity: 0.22 + wave * 0.14,
    inlayEmissive: 0.48 + wave * 0.3,
    crystalEmissive: 0.62 + wave * 0.36,
  };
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
// CACHED PROCEDURAL PBR TEXTURES & HIGH-CONTRAST HERALDIC WEAPON PLAQUES
// ============================================================================

let sharedAuraGlowTexture: THREE.CanvasTexture | null = null;
let sharedOakPlankTexture: THREE.CanvasTexture | null = null;
let sharedRoyalMarbleTexture: THREE.CanvasTexture | null = null;
let sharedLinenWeaveTexture: THREE.CanvasTexture | null = null;
let sharedRoyalVelvetTexture: THREE.CanvasTexture | null = null;
const weaponEmblemTextureCache = new Map<TycoonWeaponId, THREE.CanvasTexture>();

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

/** Crisp procedural planked oak grain texture for Hall 1 workshop racks */
function getOakPlankTexture(): THREE.CanvasTexture | null {
  if (!canUseBrowserLoaders()) return null;
  if (sharedOakPlankTexture) return sharedOakPlankTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e6d8c5';
    ctx.fillRect(0, 0, 256, 256);

    const planks = 4;
    const plankH = 256 / planks;
    for (let i = 0; i < planks; i++) {
      const y = i * plankH;
      const shade = i % 2 === 0 ? 'rgba(255, 248, 236, 0.16)' : 'rgba(92, 56, 28, 0.12)';
      ctx.fillStyle = shade;
      ctx.fillRect(0, y, 256, plankH);

      // Fine wood grain fibers
      for (let g = 0; g < 16; g++) {
        const gy = y + 3 + (g * (plankH - 6)) / 16;
        ctx.strokeStyle =
          g % 3 === 0 ? 'rgba(72, 42, 18, 0.18)' : 'rgba(255, 240, 220, 0.12)';
        ctx.lineWidth = g % 4 === 0 ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.bezierCurveTo(
          85,
          gy + Math.sin(i * 2.1 + g) * 2.6,
          170,
          gy - Math.cos(i * 1.7 + g) * 2.4,
          256,
          gy,
        );
        ctx.stroke();
      }

      // Plank bevel seam
      ctx.fillStyle = 'rgba(42, 22, 10, 0.38)';
      ctx.fillRect(0, y, 256, 2.5);
      ctx.fillStyle = 'rgba(255, 244, 224, 0.24)';
      ctx.fillRect(0, y + 2.5, 256, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  sharedOakPlankTexture = tex;
  return tex;
}

/** Polished carved dark obsidian-marble veining texture for Hall 2 royal racks */
function getRoyalMarbleTexture(): THREE.CanvasTexture | null {
  if (!canUseBrowserLoaders()) return null;
  if (sharedRoyalMarbleTexture) return sharedRoyalMarbleTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d4d9e6';
    ctx.fillRect(0, 0, 256, 256);

    // Soft cloudy mineral sheen
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(0.5, 'rgba(130, 145, 180, 0.06)');
    grad.addColorStop(1, 'rgba(255, 240, 200, 0.14)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Fine marble & antique-gold mineral veins
    const veins: Array<{ pts: [number, number][]; color: string; width: number }> = [
      {
        pts: [
          [0, 42],
          [68, 74],
          [144, 58],
          [210, 106],
          [256, 118],
        ],
        color: 'rgba(246, 214, 134, 0.34)',
        width: 2.0,
      },
      {
        pts: [
          [0, 186],
          [54, 162],
          [128, 198],
          [194, 174],
          [256, 210],
        ],
        color: 'rgba(195, 212, 242, 0.32)',
        width: 1.8,
      },
      {
        pts: [
          [24, 0],
          [78, 86],
          [116, 152],
          [172, 256],
        ],
        color: 'rgba(240, 206, 120, 0.22)',
        width: 1.3,
      },
      {
        pts: [
          [184, 0],
          [150, 96],
          [212, 182],
          [238, 256],
        ],
        color: 'rgba(255, 255, 255, 0.18)',
        width: 1.2,
      },
    ];

    for (const v of veins) {
      ctx.strokeStyle = v.color;
      ctx.lineWidth = v.width;
      ctx.beginPath();
      ctx.moveTo(v.pts[0][0], v.pts[0][1]);
      for (let i = 1; i < v.pts.length; i++) {
        ctx.lineTo(v.pts[i][0], v.pts[i][1]);
      }
      ctx.stroke();
    }

    // Subtle beveled stone border frame
    ctx.strokeStyle = 'rgba(255, 242, 205, 0.22)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 248);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  sharedRoyalMarbleTexture = tex;
  return tex;
}

function getClothWeaveTexture(isRoyal: boolean): THREE.CanvasTexture | null {
  if (!canUseBrowserLoaders()) return null;
  if (!isRoyal && sharedLinenWeaveTexture) return sharedLinenWeaveTexture;
  if (isRoyal && sharedRoyalVelvetTexture) return sharedRoyalVelvetTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e8e8e8';
    ctx.fillRect(0, 0, 128, 128);

    if (isRoyal) {
      // Diamond royal velvet damask pattern
      ctx.strokeStyle = 'rgba(255, 244, 214, 0.16)';
      ctx.lineWidth = 1.5;
      const step = 32;
      for (let x = -128; x < 256; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 128, 128);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + 128, 0);
        ctx.lineTo(x, 128);
        ctx.stroke();
      }
    } else {
      // Cross-hatched medieval woven linen fabric
      ctx.fillStyle = 'rgba(130, 106, 78, 0.12)';
      for (let i = 0; i < 128; i += 8) {
        ctx.fillRect(i, 0, 2, 128);
        ctx.fillRect(0, i, 128, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  if (isRoyal) {
    sharedRoyalVelvetTexture = tex;
  } else {
    sharedLinenWeaveTexture = tex;
  }
  return tex;
}

/**
 * Draws a crisp 256×256 heraldic shield emblem unique to each of the 6 weapon factories
 * so players recognize every factory's 2 racks instantaneously from the isometric view.
 */
function getWeaponEmblemTexture(weaponId: TycoonWeaponId): THREE.CanvasTexture | null {
  if (!canUseBrowserLoaders()) return null;
  const cached = weaponEmblemTextureCache.get(weaponId);
  if (cached) return cached;

  const cfg = RACK_VISUAL_CONFIGS[weaponId];
  const em = cfg.emblem;
  const isRoyal = cfg.hall === 2;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Deep radial emblem backing
    const bgGrad = ctx.createRadialGradient(128, 112, 18, 128, 128, 134);
    bgGrad.addColorStop(0, em.badgeStrokeCss);
    bgGrad.addColorStop(0.28, em.badgeBgCss);
    bgGrad.addColorStop(1, '#090b12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 256, 256);

    // Heraldic inner shield frame
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(32, 24);
    ctx.lineTo(224, 24);
    ctx.lineTo(224, 146);
    ctx.quadraticCurveTo(224, 206, 128, 236);
    ctx.quadraticCurveTo(32, 206, 32, 146);
    ctx.closePath();
    ctx.fillStyle = em.badgeBgCss;
    ctx.fill();
    ctx.lineWidth = isRoyal ? 12 : 10;
    ctx.strokeStyle = isRoyal ? '#e8bd55' : em.badgeStrokeCss;
    ctx.stroke();

    // Inner accent hairline
    ctx.lineWidth = 4;
    ctx.strokeStyle = em.badgeStrokeCss;
    ctx.stroke();
    ctx.restore();

    // Subtle radial halo behind the weapon icon
    const iconGlow = ctx.createRadialGradient(128, 124, 8, 128, 124, 78);
    iconGlow.addColorStop(0, `${em.badgeStrokeCss}66`);
    iconGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = iconGlow;
    ctx.beginPath();
    ctx.arc(128, 124, 78, 0, Math.PI * 2);
    ctx.fill();

    // Distinct high-contrast vector weapon silhouette per factory
    ctx.save();
    ctx.translate(128, 126);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    switch (em.sigilKind) {
      case 'wooden_sword': {
        // Crossed bold training/oak sword silhouette
        ctx.rotate(-Math.PI / 4);
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 4;
        // Blade
        ctx.beginPath();
        ctx.moveTo(0, -76);
        ctx.lineTo(15, -48);
        ctx.lineTo(13, 28);
        ctx.lineTo(-13, 28);
        ctx.lineTo(-15, -48);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Center fuller line
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(0, -56);
        ctx.lineTo(0, 20);
        ctx.stroke();
        // Crossguard
        ctx.fillStyle = '#d97706';
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 3.5;
        ctx.fillRect(-38, 24, 76, 15);
        ctx.strokeRect(-38, 24, 76, 15);
        // Grip + pommel
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-8, 39, 16, 26);
        ctx.beginPath();
        ctx.arc(0, 70, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'iron_sword': {
        // Twin-edge Forged Greatsword + Steel Spark Star
        ctx.fillStyle = '#e0f2fe';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4.5;
        // Upright broadsword blade
        ctx.beginPath();
        ctx.moveTo(0, -82);
        ctx.lineTo(18, -50);
        ctx.lineTo(15, 26);
        ctx.lineTo(-15, 26);
        ctx.lineTo(-18, -50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Center ridge highlight
        ctx.fillStyle = '#93c5fd';
        ctx.beginPath();
        ctx.moveTo(0, -78);
        ctx.lineTo(14, -48);
        ctx.lineTo(12, 24);
        ctx.lineTo(0, 24);
        ctx.closePath();
        ctx.fill();
        // Curved steel crossguard
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-46, 22);
        ctx.quadraticCurveTo(0, 36, 46, 22);
        ctx.lineTo(42, 36);
        ctx.quadraticCurveTo(0, 46, -42, 36);
        ctx.closePath();
        ctx.fill();
        // Grip + diamond pommel
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-8, 38, 16, 24);
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.moveTo(0, 58);
        ctx.lineTo(14, 70);
        ctx.lineTo(0, 82);
        ctx.lineTo(-14, 70);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'knight_shield': {
        // Bold Heraldic Heater Kite Shield with Cross & Boss
        ctx.beginPath();
        ctx.moveTo(-54, -62);
        ctx.lineTo(54, -62);
        ctx.lineTo(54, 6);
        ctx.quadraticCurveTo(52, 54, 0, 78);
        ctx.quadraticCurveTo(-52, 54, -54, 6);
        ctx.closePath();
        ctx.fillStyle = '#a855f7';
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#f3e8ff';
        ctx.stroke();

        // Bold metallic cross division
        ctx.fillStyle = '#f3e8ff';
        ctx.fillRect(-10, -58, 20, 128);
        ctx.fillRect(-50, -16, 100, 20);

        // Center shield boss
        ctx.beginPath();
        ctx.arc(0, -6, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#581c87';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#f3e8ff';
        ctx.stroke();
        break;
      }

      case 'royal_spear': {
        // Imperial Royal Halberd/Spearhead with Golden Wings
        ctx.rotate(-Math.PI / 5);
        // Shaft
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(-6, 12, 12, 74);
        // Ornate side wings
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -84);
        ctx.lineTo(28, -20);
        ctx.lineTo(12, 12);
        ctx.lineTo(-12, 12);
        ctx.lineTo(-28, -20);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Cross collar bar
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-36, 4);
        ctx.lineTo(0, -8);
        ctx.lineTo(36, 4);
        ctx.lineTo(28, 18);
        ctx.lineTo(0, 10);
        ctx.lineTo(-28, 18);
        ctx.closePath();
        ctx.fill();
        // Crimson ruby core
        ctx.beginPath();
        ctx.arc(0, -24, 11, 0, Math.PI * 2);
        ctx.fillStyle = '#fecaca';
        ctx.fill();
        break;
      }

      case 'royal_bow': {
        // Royal Recurve Bow + Drawn Emerald Arrow
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.arc(-14, 0, 62, -Math.PI * 0.44, Math.PI * 0.44);
        ctx.stroke();
        // Bowstring
        ctx.strokeStyle = '#d1fae5';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-2, -60);
        ctx.lineTo(-42, 0);
        ctx.lineTo(-2, 60);
        ctx.stroke();
        // Drawn arrow
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(64, 0);
        ctx.stroke();
        // Broad emerald arrowhead
        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.moveTo(78, 0);
        ctx.lineTo(48, -18);
        ctx.lineTo(54, 0);
        ctx.lineTo(48, 18);
        ctx.closePath();
        ctx.fill();
        // Fletching feathers
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-48, 0);
        ctx.lineTo(-64, -14);
        ctx.lineTo(-40, -14);
        ctx.lineTo(-30, 0);
        ctx.lineTo(-40, 14);
        ctx.lineTo(-64, 14);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'arcane_staff': {
        // Arcane Crystal Staff + Orbiting Rune Ring
        // Gilded staff shaft
        ctx.fillStyle = '#e5be5c';
        ctx.fillRect(-7, 6, 14, 76);
        // Crescent arcane cradle
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(0, -28, 34, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();
        // Orbiting magic ring
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(0, -32, 54, 18, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        // Glowing diamond arcane crystal
        ctx.fillStyle = '#22d3ee';
        ctx.strokeStyle = '#ecfeff';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, -76);
        ctx.lineTo(24, -34);
        ctx.lineTo(0, 2);
        ctx.lineTo(-24, -34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  weaponEmblemTextureCache.set(weaponId, tex);
  return tex;
}

// ============================================================================
// SCULPTED 3D WEAPON SIGIL BUILDER (MOUNTED ATOP EACH RACK'S CREST STANDARD)
// ============================================================================

function build3DWeaponSigil(
  weaponId: TycoonWeaponId,
  accentMat: THREE.MeshStandardMaterial,
  metalMat: THREE.MeshStandardMaterial,
  highlightMat: THREE.MeshStandardMaterial,
  gemMat: THREE.MeshStandardMaterial,
): { group: THREE.Group; animatedOrb: THREE.Object3D | null } {
  const g = new THREE.Group();
  let animatedOrb: THREE.Object3D | null = null;
  const sigil = RACK_EMBLEM_CONFIGS[weaponId].sigilKind;

  switch (sigil) {
    case 'wooden_sword': {
      // Crossed miniature oak training blades with iron crossguards
      for (const tilt of [-0.45, 0.45]) {
        const bladeGroup = new THREE.Group();
        bladeGroup.rotation.z = tilt;
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.016), accentMat);
        blade.position.y = 0.05;
        bladeGroup.add(blade);
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.024), metalMat);
        guard.position.y = -0.06;
        bladeGroup.add(guard);
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.065, 6), metalMat);
        grip.position.y = -0.105;
        bladeGroup.add(grip);
        g.add(bladeGroup);
      }
      break;
    }

    case 'iron_sword': {
      // Upright gleaming broadsword piercing an azure steel diamond
      const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), accentMat);
      diamond.scale.set(1.0, 1.0, 0.35);
      diamond.position.y = 0.02;
      g.add(diamond);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.26, 0.018), highlightMat);
      blade.position.y = 0.07;
      g.add(blade);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.024, 0.028), metalMat);
      guard.position.y = -0.05;
      g.add(guard);
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), highlightMat);
      pommel.position.y = -0.115;
      g.add(pommel);
      break;
    }

    case 'knight_shield': {
      // 3D beveled heater kite shield with raised cross & boss
      const shieldBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.21, 0.032), accentMat);
      shieldBody.position.y = 0.02;
      g.add(shieldBody);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.09, 4), accentMat);
      tip.rotation.z = Math.PI;
      tip.rotation.y = Math.PI / 4;
      tip.scale.set(1.0, 1.0, 0.26);
      tip.position.y = -0.12;
      g.add(tip);
      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.042), highlightMat);
      crossV.position.y = 0.01;
      g.add(crossV);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.042), highlightMat);
      crossH.position.y = 0.035;
      g.add(crossH);
      break;
    }

    case 'royal_spear': {
      // Gilded halo ring framing a sculpted crimson-and-gold royal spearhead
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.016, 8, 20), highlightMat);
      halo.position.y = 0.02;
      g.add(halo);
      const spearhead = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.22, 4), gemMat);
      spearhead.position.y = 0.08;
      g.add(spearhead);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.024), highlightMat);
      wings.position.y = -0.02;
      g.add(wings);
      animatedOrb = spearhead;
      break;
    }

    case 'royal_bow': {
      // Sculpted golden recurve arc with drawn emerald crystal arrow
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.12, 0.018, 8, 18, Math.PI * 1.15),
        highlightMat,
      );
      arc.rotation.z = -Math.PI * 0.58;
      arc.position.set(-0.02, 0.02, 0);
      g.add(arc);
      const arrowShaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 0.24, 6),
        gemMat,
      );
      arrowShaft.rotation.z = -Math.PI / 2;
      arrowShaft.position.set(0.02, 0.02, 0);
      g.add(arrowShaft);
      const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.075, 4), gemMat);
      arrowTip.rotation.z = -Math.PI / 2;
      arrowTip.position.set(0.15, 0.02, 0);
      g.add(arrowTip);
      animatedOrb = arrowTip;
      break;
    }

    case 'arcane_staff': {
      // Twin gilded arcane rings orbiting a faceted spinning cyan crystal
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 8, 22), highlightMat);
      ring1.rotation.x = 0.52;
      ring1.position.y = 0.03;
      g.add(ring1);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 8, 22), accentMat);
      ring2.rotation.y = Math.PI / 2;
      ring2.rotation.x = -0.52;
      ring2.position.y = 0.03;
      g.add(ring2);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), gemMat);
      crystal.scale.set(0.85, 1.32, 0.85);
      crystal.position.y = 0.03;
      g.add(crystal);
      animatedOrb = crystal;
      break;
    }
  }

  return { group: g, animatedOrb };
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
  crestStandardGroup: THREE.Group;
  crestAnimatedOrb: THREE.Object3D | null;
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
// PROCEDURAL RACK BUILDERS (HALL 1 UNIFIED WORKSHOP + HALL 2 UNIFIED ROYAL)
// ============================================================================

function addArchFrameSegment(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  radius: number,
  tube: number,
  rotY: number,
  mat: THREE.Material,
): void {
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 8, 18, Math.PI),
    mat,
  );
  arch.position.set(x, y, z);
  arch.rotation.y = rotY;
  arch.castShadow = true;
  parent.add(arch);
}

function buildSingleRackBay(
  bayLayout: StandaloneRackLayout,
  mats: ShopMaterials,
  softShadowMat: THREE.MeshBasicMaterial,
  padOuterGeo: THREE.CylinderGeometry,
  padInnerGeo: THREE.CylinderGeometry,
): RackBayRig {
  const cfg = RACK_VISUAL_CONFIGS[bayLayout.weaponId];
  const p = cfg.palette;
  const em = cfg.emblem;
  const isRoyal = cfg.tierStyle === 'hall2_royal';
  const rw = bayLayout.width;
  const rd = bayLayout.depth;

  const bayGroup = new THREE.Group();
  bayGroup.name = `standalone_rack_${bayLayout.padId}`;
  bayGroup.position.set(bayLayout.x, 0, bayLayout.z);
  bayGroup.rotation.y = bayLayout.rotY;
  bayGroup.visible = false;

  // Table structure group scales cleanly with rack level (Lv.1 -> Lv.2 -> Lv.3)
  // while keeping weapon slots & crest standard unscaled in sibling containers!
  const tableStructureGroup = new THREE.Group();
  tableStructureGroup.name = `rack_table_${bayLayout.padId}`;
  bayGroup.add(tableStructureGroup);

  const proceduralStructureGroup = new THREE.Group();
  proceduralStructureGroup.name = `rack_procedural_${bayLayout.padId}`;
  tableStructureGroup.add(proceduralStructureGroup);

  const glbOverrideGroup = new THREE.Group();
  glbOverrideGroup.name = `rack_glb_${bayLayout.padId}`;
  glbOverrideGroup.visible = false;
  tableStructureGroup.add(glbOverrideGroup);

  // Unified Hall-level PBR materials + procedural wood/marble/cloth textures
  const surfaceTex = isRoyal ? getRoyalMarbleTexture() : getOakPlankTexture();
  const clothTex = getClothWeaveTexture(isRoyal);
  const emblemTex = getWeaponEmblemTexture(bayLayout.weaponId);

  const topMat = new THREE.MeshStandardMaterial({
    color: p.woodTop,
    map: surfaceTex ?? undefined,
    roughness: isRoyal ? 0.3 : 0.58,
    metalness: isRoyal ? 0.24 : 0.04,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: p.woodFrame,
    map: surfaceTex ?? undefined,
    roughness: isRoyal ? 0.36 : 0.66,
    metalness: isRoyal ? 0.22 : 0.04,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: p.woodDark,
    roughness: isRoyal ? 0.42 : 0.72,
    metalness: isRoyal ? 0.24 : 0.05,
  });
  const clothMat = new THREE.MeshStandardMaterial({
    color: p.cloth,
    map: clothTex ?? undefined,
    roughness: isRoyal ? 0.7 : 0.88,
    metalness: isRoyal ? 0.1 : 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const hardwareMat = new THREE.MeshStandardMaterial({
    color: p.hardware,
    roughness: isRoyal ? 0.26 : 0.42,
    metalness: isRoyal ? 0.84 : 0.72,
  });
  const hardwareHighlightMat = new THREE.MeshStandardMaterial({
    color: p.hardwareHighlight,
    roughness: isRoyal ? 0.22 : 0.34,
    metalness: isRoyal ? 0.88 : 0.8,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: p.accentTrim,
    roughness: isRoyal ? 0.3 : 0.58,
    metalness: isRoyal ? 0.76 : 0.22,
  });

  // Per-factory signature accent materials (for emblem, ribbon, cloth hem & cradle cushion)
  const emblemAccentMat = new THREE.MeshStandardMaterial({
    color: em.accentHex,
    roughness: isRoyal ? 0.3 : 0.48,
    metalness: isRoyal ? 0.42 : 0.18,
    emissive: isRoyal && em.emissiveHex ? em.emissiveHex : 0x000000,
    emissiveIntensity: isRoyal ? 0.32 : 0,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: em.ribbonHex,
    roughness: isRoyal ? 0.56 : 0.8,
    metalness: isRoyal ? 0.14 : 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -1.5,
  });
  const clothBorderMat = new THREE.MeshStandardMaterial({
    color: p.clothBorder,
    roughness: isRoyal ? 0.34 : 0.74,
    metalness: isRoyal ? 0.35 : 0.08,
    emissive: isRoyal && p.auraEmissive ? p.auraEmissive : 0x000000,
    emissiveIntensity: isRoyal ? 0.35 : 0,
    polygonOffset: true,
    polygonOffsetFactor: -1.5,
    polygonOffsetUnits: -1.5,
  });
  const padOuterMat = new THREE.MeshStandardMaterial({
    color: p.pad,
    roughness: isRoyal ? 0.28 : 0.44,
    metalness: isRoyal ? 0.82 : 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const padInnerMat = new THREE.MeshStandardMaterial({
    color: em.ribbonHex,
    roughness: isRoyal ? 0.54 : 0.76,
    metalness: isRoyal ? 0.2 : 0.06,
    emissive: isRoyal && em.emissiveHex ? em.emissiveHex : 0x000000,
    emissiveIntensity: isRoyal ? 0.28 : 0,
    polygonOffset: true,
    polygonOffsetFactor: -2.2,
    polygonOffsetUnits: -2.2,
  });
  const plaqueFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: emblemTex ?? undefined,
    roughness: isRoyal ? 0.32 : 0.46,
    metalness: isRoyal ? 0.22 : 0.1,
    emissive: isRoyal && em.emissiveHex ? em.emissiveHex : 0x000000,
    emissiveIntensity: isRoyal ? 0.18 : 0,
  });

  // Soft ground contact shadow under rack (grounded at y = 0.012)
  const rShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(rw + 0.32, rd + 0.3),
    softShadowMat,
  );
  rShadow.rotation.x = -Math.PI / 2;
  rShadow.position.set(0, 0.012, 0.02);
  proceduralStructureGroup.add(rShadow);

  let auraRefs: RackAuraRefs | null = null;
  let crestGemMat = emblemAccentMat;

  // =========================================================================
  // 1. UNIFIED HALL ARCHITECTURAL CHASSIS
  // =========================================================================
  if (isRoyal) {
    // --- HALL 2: ROYAL OBSIDIAN-MARBLE & GILDED-GOLD ARMORY PEDESTAL ---
    const auraTex = getSharedAuraGlowTexture();
    const floorGlowMat = new THREE.MeshBasicMaterial({
      color: p.auraColor ?? em.accentHex,
      map: auraTex ?? undefined,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const floorGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(rw + 1.0, rd + 0.96),
      floorGlowMat,
    );
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.set(0, 0.018, 0);
    proceduralStructureGroup.add(floorGlow);

    // Tier 1 & Tier 2 stepped dark marble plinth flush at y = 0
    const plinthLower = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.02, 0.085, rd - 0.02),
      darkMat,
    );
    plinthLower.position.set(0, 0.0425, 0);
    plinthLower.castShadow = true;
    plinthLower.receiveShadow = true;
    proceduralStructureGroup.add(plinthLower);

    const plinthUpper = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.1, 0.065, rd - 0.1),
      frameMat,
    );
    plinthUpper.position.set(0, 0.115, 0);
    plinthUpper.castShadow = true;
    plinthUpper.receiveShadow = true;
    proceduralStructureGroup.add(plinthUpper);

    // Gilded royal gold plinth collar + silver hairline accent
    const goldBaseBand = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.05, 0.028, rd - 0.05),
      hardwareMat,
    );
    goldBaseBand.position.set(0, 0.155, 0);
    proceduralStructureGroup.add(goldBaseBand);

    const silverHairline = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.12, 0.016, rd - 0.12),
      trimMat,
    );
    silverHairline.position.set(0, 0.176, 0);
    proceduralStructureGroup.add(silverHairline);

    // Carved marble pedestal core body
    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.24, 0.62, rd - 0.24),
      frameMat,
    );
    cabinet.position.set(0, 0.49, 0);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    proceduralStructureGroup.add(cabinet);

    // Triple sculpted gothic alcove recesses + gilded colonnettes on front & back
    const alcoveXs = [-rw * 0.27, 0, rw * 0.27];
    for (const sz of [-1, 1]) {
      const faceZ = sz * ((rd - 0.24) * 0.5 + 0.008);
      for (const ax of alcoveXs) {
        const recess = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.42, 0.022),
          darkMat,
        );
        recess.position.set(ax, 0.48, faceZ);
        proceduralStructureGroup.add(recess);

        // Mini gilded arch header over each alcove
        const archLip = new THREE.Mesh(
          new THREE.BoxGeometry(0.47, 0.026, 0.032),
          hardwareMat,
        );
        archLip.position.set(ax, 0.695, faceZ + sz * 0.006);
        proceduralStructureGroup.add(archLip);
      }
      // Gilded divider colonnettes between alcoves
      for (const cx of [-rw * 0.135, rw * 0.135]) {
        const colonnette = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.026, 0.56, 8),
          hardwareMat,
        );
        colonnette.position.set(cx, 0.48, faceZ + sz * 0.01);
        proceduralStructureGroup.add(colonnette);
      }
    }

    // 4 Fluted octagonal stone corner pilasters with stepped gilded bases & capitals
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * (rw * 0.5 - 0.1);
        const pz = sz * (rd * 0.5 - 0.1);

        const pilaster = new THREE.Mesh(
          new THREE.CylinderGeometry(0.072, 0.08, 0.64, 8),
          darkMat,
        );
        pilaster.position.set(px, 0.48, pz);
        pilaster.castShadow = true;
        pilaster.receiveShadow = true;
        proceduralStructureGroup.add(pilaster);

        const pBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, 0.06, 0.16),
          hardwareMat,
        );
        pBase.position.set(px, 0.19, pz);
        proceduralStructureGroup.add(pBase);

        const pCap = new THREE.Mesh(
          new THREE.BoxGeometry(0.175, 0.068, 0.175),
          hardwareMat,
        );
        pCap.position.set(px, 0.785, pz);
        pCap.castShadow = true;
        proceduralStructureGroup.add(pCap);
      }
    }

    // Recessed luminous energy channel around the tabletop perimeter (tinted by weapon gem)
    const inlayMat = new THREE.MeshStandardMaterial({
      color: p.auraColor ?? em.accentHex,
      emissive: p.auraEmissive ?? em.emissiveHex ?? 0x0284c7,
      emissiveIntensity: 0.58,
      roughness: 0.2,
      metalness: 0.25,
    });
    for (const sz of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.14, 0.022, 0.026),
        inlayMat,
      );
      strip.position.set(0, 0.858, sz * (rd * 0.5 + 0.005));
      proceduralStructureGroup.add(strip);
    }
    for (const sx of [-1, 1]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.022, rd - 0.14),
        inlayMat,
      );
      strip.position.set(sx * (rw * 0.5 + 0.005), 0.858, 0);
      proceduralStructureGroup.add(strip);
    }

    const crystalMat = new THREE.MeshStandardMaterial({
      color: em.glowHex,
      emissive: p.auraEmissive ?? em.emissiveHex ?? 0x0284c7,
      emissiveIntensity: 0.72,
      roughness: 0.14,
      metalness: 0.28,
    });
    crestGemMat = crystalMat;

    auraRefs = {
      floorGlowMat,
      inlayMat,
      crystalMat,
      phaseOffset: bayLayout.bayIndex * 1.15,
    };
  } else {
    // --- HALL 1: HANDCRAFTED OAK & FORGED-IRON WORKSHOP DISPLAY TABLE ---
    // Lower slatted oak shelf (4 spaced planks on twin cross-bearers)
    for (const sx of [-1, 1]) {
      const bearer = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.055, rd - 0.22),
        darkMat,
      );
      bearer.position.set(sx * (rw * 0.5 - 0.16), 0.19, 0);
      bearer.castShadow = true;
      proceduralStructureGroup.add(bearer);
    }
    const slatCount = 4;
    const slatSpan = rd - 0.28;
    const slatStep = slatSpan / slatCount;
    for (let i = 0; i < slatCount; i++) {
      const zPos = -slatSpan * 0.5 + slatStep * (i + 0.5);
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.24, 0.036, slatStep * 0.76),
        frameMat,
      );
      slat.position.set(0, 0.228, zPos);
      slat.castShadow = true;
      slat.receiveShadow = true;
      proceduralStructureGroup.add(slat);
    }

    // Recessed walnut under-table apron box with vertical stiles
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.22, 0.23, rd - 0.22),
      frameMat,
    );
    apron.position.set(0, 0.695, 0);
    apron.castShadow = true;
    apron.receiveShadow = true;
    proceduralStructureGroup.add(apron);

    // Forged-iron reinforcing arches under the front & back apron edges
    for (const sz of [-1, 1]) {
      const zEdge = sz * (rd * 0.5 - 0.105);
      addArchFrameSegment(
        proceduralStructureGroup,
        -rw * 0.24,
        0.52,
        zEdge,
        0.19,
        0.017,
        0,
        hardwareMat,
      );
      addArchFrameSegment(
        proceduralStructureGroup,
        rw * 0.24,
        0.52,
        zEdge,
        0.19,
        0.017,
        0,
        hardwareMat,
      );
    }

    // 4 Heavy dark-oak corner legs with forged-iron floor shoes, upper collars & knee braces
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const lx = sx * (rw * 0.5 - 0.11);
        const lz = sz * (rd * 0.5 - 0.11);

        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.115, 0.82, 0.115),
          darkMat,
        );
        leg.position.set(lx, 0.41, lz);
        leg.castShadow = true;
        leg.receiveShadow = true;
        proceduralStructureGroup.add(leg);

        // Forged-iron floor boot resting flush at y = 0
        const shoe = new THREE.Mesh(
          new THREE.BoxGeometry(0.136, 0.095, 0.136),
          hardwareMat,
        );
        shoe.position.set(lx, 0.0475, lz);
        shoe.castShadow = true;
        proceduralStructureGroup.add(shoe);

        // Upper forged-iron leg collar + rivet stud
        const collar = new THREE.Mesh(
          new THREE.BoxGeometry(0.134, 0.042, 0.134),
          hardwareMat,
        );
        collar.position.set(lx, 0.75, lz);
        proceduralStructureGroup.add(collar);

        // Diagonal wooden knee brace along long X axis
        const brace = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.045, 0.052),
          darkMat,
        );
        brace.position.set(lx - sx * 0.12, 0.56, lz);
        brace.rotation.z = sx * 0.62;
        brace.castShadow = true;
        proceduralStructureGroup.add(brace);
      }
    }
  }

  // =========================================================================
  // 2. CHAMFERED TABLETOP SLAB, RIM MOLDING & WOVEN RUNNER (SHARED HEIGHT)
  // =========================================================================
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.095, rd), topMat);
  tableTop.position.set(0, 0.855, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  proceduralStructureGroup.add(tableTop);

  // Perimeter cornice / iron-edged lip molding
  const rimMat = isRoyal ? hardwareMat : trimMat;
  for (const sz of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(rw + 0.036, 0.034, 0.036),
      rimMat,
    );
    rail.position.set(0, 0.888, sz * (rd * 0.5));
    proceduralStructureGroup.add(rail);
  }
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.034, rd + 0.036),
      rimMat,
    );
    rail.position.set(sx * (rw * 0.5), 0.888, 0);
    proceduralStructureGroup.add(rail);
  }

  // Corner metal L-gussets + domed rivets on every rack (forged iron in Hall 1, gilded gold in Hall 2)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const gusset = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.044, 0.14),
        hardwareMat,
      );
      gusset.position.set(sx * (rw * 0.5 - 0.045), 0.892, sz * (rd * 0.5 - 0.045));
      proceduralStructureGroup.add(gusset);

      const rivet = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 6),
        hardwareHighlightMat,
      );
      rivet.scale.set(1, 0.55, 1);
      rivet.position.set(sx * (rw * 0.5 - 0.045), 0.918, sz * (rd * 0.5 - 0.045));
      proceduralStructureGroup.add(rivet);
    }
  }

  // Woven Linen / Royal Velvet Display Runner elevated cleanly above tabletop (ZERO Z-fighting)
  const velvetRunner = new THREE.Mesh(
    new THREE.BoxGeometry(rw - 0.22, 0.024, rd - 0.22),
    clothMat,
  );
  velvetRunner.position.set(0, 0.922, 0);
  velvetRunner.receiveShadow = true;
  proceduralStructureGroup.add(velvetRunner);

  // Factory-colored signature woven side ribbons running neatly along runner edges (visible at Lv.1+)
  for (const sz of [-1, 1]) {
    const sigStrip = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.24, 0.01, 0.034),
      ribbonMat,
    );
    sigStrip.position.set(0, 0.933, sz * ((rd - 0.22) * 0.5 - 0.026));
    proceduralStructureGroup.add(sigStrip);
  }

  // =========================================================================
  // 3. FRONT & BACK SCULPTED HERALDIC EMBLEM PLAQUES + DRAPED FACTORY PENNANTS
  // =========================================================================
  const plaqueY = isRoyal ? 0.49 : 0.67;
  const plaqueFaceOffsetZ = isRoyal ? (rd - 0.24) * 0.5 + 0.032 : (rd - 0.22) * 0.5 + 0.024;
  for (const sz of [-1, 1]) {
    const emblemMount = new THREE.Group();
    emblemMount.position.set(0, plaqueY, sz * plaqueFaceOffsetZ);
    if (sz < 0) emblemMount.rotation.y = Math.PI;

    // Draped factory-colored woven pennant behind the plaque
    const pennant = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, isRoyal ? 0.36 : 0.24, 0.014),
      ribbonMat,
    );
    pennant.position.set(0, isRoyal ? -0.06 : -0.07, -0.008);
    emblemMount.add(pennant);

    // Metallic frame (forged iron in Hall 1, gilded gold in Hall 2)
    const frameW = isRoyal ? 0.36 : 0.31;
    const frameH = isRoyal ? 0.36 : 0.31;
    const frameBack = new THREE.Mesh(
      new THREE.BoxGeometry(frameW, frameH, 0.024),
      hardwareMat,
    );
    frameBack.castShadow = true;
    emblemMount.add(frameBack);

    // Crisp painted high-contrast weapon icon plaque
    const iconPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW - 0.044, frameH - 0.044),
      plaqueFaceMat,
    );
    iconPlane.position.z = 0.014;
    emblemMount.add(iconPlane);

    // Corner rivets / gold studs flanking the plaque
    for (const rx of [-1, 1]) {
      const stud = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 6),
        hardwareHighlightMat,
      );
      stud.position.set(rx * (frameW * 0.5 + 0.032), 0, 0.004);
      emblemMount.add(stud);
    }

    proceduralStructureGroup.add(emblemMount);
  }

  // =========================================================================
  // 4. TIER 2 VISUAL EVOLUTION (Visible at Lv.2+):
  //    Hall 1: Riveted iron corner armor, forged side arch brackets & stitched border
  //    Hall 2: Ornate gilded gothic side arches, double pilaster rings & luminous velvet trim
  // =========================================================================
  const tier2DecorGroup = new THREE.Group();
  tier2DecorGroup.name = `rack_tier2_${bayLayout.padId}`;
  tier2DecorGroup.visible = false;
  proceduralStructureGroup.add(tier2DecorGroup);

  for (const sz of [-1, 1]) {
    const clothTrim = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.19, 0.014, 0.026),
      clothBorderMat,
    );
    clothTrim.position.set(0, 0.933, sz * ((rd - 0.22) * 0.5));
    tier2DecorGroup.add(clothTrim);

    const subMolding = new THREE.Mesh(
      new THREE.BoxGeometry(rw - 0.12, 0.032, 0.038),
      hardwareMat,
    );
    subMolding.position.set(0, 0.785, sz * (rd * 0.5 - 0.04));
    tier2DecorGroup.add(subMolding);
  }
  for (const sx of [-1, 1]) {
    const clothTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.014, rd - 0.19),
      clothBorderMat,
    );
    clothTrim.position.set(sx * ((rw - 0.22) * 0.5), 0.933, 0);
    tier2DecorGroup.add(clothTrim);

    // Sculpted side arch spanning each short end (forged iron in Hall 1, gilded gold in Hall 2)
    addArchFrameSegment(
      tier2DecorGroup,
      sx * (rw * 0.5 - 0.095),
      isRoyal ? 0.52 : 0.54,
      0,
      rd * 0.32,
      isRoyal ? 0.024 : 0.02,
      Math.PI / 2,
      hardwareMat,
    );
  }

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerCap = new THREE.Mesh(
        new THREE.BoxGeometry(0.17, 0.11, 0.17),
        hardwareMat,
      );
      cornerCap.position.set(sx * (rw * 0.5 - 0.05), 0.855, sz * (rd * 0.5 - 0.05));
      cornerCap.castShadow = true;
      tier2DecorGroup.add(cornerCap);

      const legBand = new THREE.Mesh(
        new THREE.BoxGeometry(0.155, 0.052, 0.155),
        hardwareHighlightMat,
      );
      legBand.position.set(sx * (rw * 0.5 - 0.105), isRoyal ? 0.48 : 0.36, sz * (rd * 0.5 - 0.105));
      tier2DecorGroup.add(legBand);
    }
  }

  // =========================================================================
  // 5. TIER 3 VISUAL EVOLUTION (Visible at Lv.3 MAX):
  //    Hall 1: Forged-iron finial corner posts, raised perimeter iron guard rail & heavy side arches
  //    Hall 2: Crowned gilded corner crystal lanterns, royal gallery rail & glowing alcove runes
  // =========================================================================
  const tier3DecorGroup = new THREE.Group();
  tier3DecorGroup.name = `rack_tier3_${bayLayout.padId}`;
  tier3DecorGroup.visible = false;
  proceduralStructureGroup.add(tier3DecorGroup);

  if (isRoyal && auraRefs) {
    // 4 Crowned gilded-gold corner crystal lanterns
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = sx * (rw * 0.5 - 0.06);
        const cz = sz * (rd * 0.5 - 0.06);
        const chalice = new THREE.Mesh(
          new THREE.CylinderGeometry(0.058, 0.072, 0.1, 6),
          hardwareMat,
        );
        chalice.position.set(cx, 0.945, cz);
        chalice.castShadow = true;
        tier3DecorGroup.add(chalice);

        const collarRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.056, 0.012, 6, 12),
          hardwareHighlightMat,
        );
        collarRing.rotation.x = Math.PI / 2;
        collarRing.position.set(cx, 0.992, cz);
        tier3DecorGroup.add(collarRing);

        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.056, 0),
          auraRefs.crystalMat,
        );
        crystal.scale.set(0.86, 1.42, 0.86);
        crystal.position.set(cx, 1.055, cz);
        crystal.castShadow = true;
        tier3DecorGroup.add(crystal);
      }
    }

    // Raised gilded royal gallery rail & glowing carved rune bar across alcoves
    for (const sz of [-1, 1]) {
      const topGalleryBar = new THREE.Mesh(
        new THREE.BoxGeometry(rw + 0.044, 0.032, 0.034),
        hardwareHighlightMat,
      );
      topGalleryBar.position.set(0, 0.96, sz * (rd * 0.5));
      tier3DecorGroup.add(topGalleryBar);

      const runeBar = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.5, 0.028, 0.026),
        auraRefs.inlayMat,
      );
      runeBar.position.set(0, 0.28, sz * ((rd - 0.2) * 0.5 + 0.014));
      tier3DecorGroup.add(runeBar);
    }
    for (const sx of [-1, 1]) {
      const topGalleryBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.034, 0.032, rd + 0.044),
        hardwareHighlightMat,
      );
      topGalleryBar.position.set(sx * (rw * 0.5), 0.96, 0);
      tier3DecorGroup.add(topGalleryBar);
    }
  } else {
    // Hall 1 Lv.3: Forged-iron finial corner posts, raised iron perimeter guard rail & heavy braces
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const fx = sx * (rw * 0.5 - 0.06);
        const fz = sz * (rd * 0.5 - 0.06);
        const finialBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.088, 0.075, 0.088),
          hardwareMat,
        );
        finialBase.position.set(fx, 0.935, fz);
        finialBase.castShadow = true;
        tier3DecorGroup.add(finialBase);

        const pyramidCap = new THREE.Mesh(
          new THREE.ConeGeometry(0.062, 0.065, 4),
          hardwareHighlightMat,
        );
        pyramidCap.rotation.y = Math.PI / 4;
        pyramidCap.position.set(fx, 1.005, fz);
        tier3DecorGroup.add(pyramidCap);
      }
    }

    for (const sz of [-1, 1]) {
      const ironRail = new THREE.Mesh(
        new THREE.BoxGeometry(rw + 0.038, 0.032, 0.034),
        hardwareMat,
      );
      ironRail.position.set(0, 0.952, sz * (rd * 0.5));
      tier3DecorGroup.add(ironRail);

      // Lower forged-iron structural tie-bar
      const braceBar = new THREE.Mesh(
        new THREE.BoxGeometry(rw - 0.32, 0.032, 0.032),
        hardwareMat,
      );
      braceBar.position.set(0, 0.44, sz * ((rd - 0.2) * 0.5 + 0.014));
      tier3DecorGroup.add(braceBar);
    }
    for (const sx of [-1, 1]) {
      const ironRail = new THREE.Mesh(
        new THREE.BoxGeometry(0.034, 0.032, rd + 0.038),
        hardwareMat,
      );
      ironRail.position.set(sx * (rw * 0.5), 0.952, 0);
      tier3DecorGroup.add(ironRail);
    }
  }

  // Apply Lv.1 initial compact tabletop dimensions
  const lv1Scale = getRackTableScaleForLevel(1);
  tableStructureGroup.scale.set(lv1Scale.sx, 1, lv1Scale.sz);

  // =========================================================================
  // 6. UNSCALED CORNER HERALDIC CREST STANDARD (INSTANT FACTORY RECOGNITION!)
  //    Always positioned on the camera-far corner & rotated to face the player,
  //    with ZERO distortion across Lv.1–Lv.3 and ZERO occlusion of weapons.
  // =========================================================================
  const crestStandardGroup = new THREE.Group();
  crestStandardGroup.name = `rack_crest_standard_${bayLayout.padId}`;
  const initCorner = getCrestStandardLocalCorner(bayLayout.orientation, rw, rd, 1);
  crestStandardGroup.position.set(initCorner.x, 0.9, initCorner.z);
  // Rotate so the crest shield faces directly toward the SE isometric camera!
  crestStandardGroup.rotation.y = ISOMETRIC_CAMERA_YAW_RAD - bayLayout.rotY;
  bayGroup.add(crestStandardGroup);

  // Pedestal base socket on the corner
  const postBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.072, 0.09, isRoyal ? 8 : 6),
    hardwareMat,
  );
  postBase.position.y = 0.045;
  postBase.castShadow = true;
  crestStandardGroup.add(postBase);

  // Slender architectural standard pole (wrought iron in Hall 1, fluted royal gold in Hall 2)
  const postPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.028, 0.72, isRoyal ? 10 : 6),
    hardwareMat,
  );
  postPole.position.y = 0.42;
  postPole.castShadow = true;
  crestStandardGroup.add(postPole);

  // Decorative collar ring below the shield plaque
  const poleRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.011, 6, 12),
    hardwareHighlightMat,
  );
  poleRing.rotation.x = Math.PI / 2;
  poleRing.position.y = 0.24;
  crestStandardGroup.add(poleRing);

  // Colored factory banneret collar band
  const banneret = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.14, 0.026),
    ribbonMat,
  );
  banneret.position.set(0, 0.24, -0.02);
  crestStandardGroup.add(banneret);

  // Framed double-sided Heraldic Weapon Emblem Shield (tilted slightly upward for crisp isometric legibility)
  const shieldHolder = new THREE.Group();
  shieldHolder.position.set(0, 0.5, 0.03);
  shieldHolder.rotation.x = -0.22;
  crestStandardGroup.add(shieldHolder);

  const shieldBorder = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.41, 0.032),
    hardwareMat,
  );
  shieldBorder.castShadow = true;
  shieldHolder.add(shieldBorder);

  // Outer factory-color trim frame around the shield
  const shieldAccentRim = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.44, 0.018),
    emblemAccentMat,
  );
  shieldAccentRim.position.z = -0.005;
  shieldHolder.add(shieldAccentRim);

  const frontIcon = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.36), plaqueFaceMat);
  frontIcon.position.z = 0.018;
  shieldHolder.add(frontIcon);

  const backIcon = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.36), plaqueFaceMat);
  backIcon.rotation.y = Math.PI;
  backIcon.position.z = -0.018;
  shieldHolder.add(backIcon);

  // Sculpted 3D geometric miniature weapon sigil crowning the standard
  const sigilResult = build3DWeaponSigil(
    bayLayout.weaponId,
    emblemAccentMat,
    hardwareMat,
    hardwareHighlightMat,
    crestGemMat,
  );
  sigilResult.group.position.set(0, 0.85, 0);
  crestStandardGroup.add(sigilResult.group);

  // Hidden dummy kept for back-compat interface parity
  const lockedOverlay = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  lockedOverlay.visible = false;

  // =========================================================================
  // 7. UNSCALED WEAPON DISPLAY SLOTS (2 -> 4 -> 6 CRADLES, FLUSH ALIGNED!)
  // =========================================================================
  const slotsContainer = new THREE.Group();
  slotsContainer.name = `rack_slots_${bayLayout.padId}`;
  bayGroup.add(slotsContainer);

  const slots: THREE.Group[] = [];
  const slotPads: THREE.Mesh[] = [];
  const initialPositions = getRackSlotPositions(6);

  for (let i = 0; i < 6; i++) {
    const [sx, sz] = initialPositions[i];

    // 2-piece precision weapon cradle: metallic outer collar + factory-colored cushion inset
    const pad = new THREE.Mesh(padOuterGeo, padOuterMat);
    pad.position.set(sx, RACK_PAD_SURFACE_Y, sz);
    pad.castShadow = true;
    pad.receiveShadow = true;
    pad.visible = false;

    const innerCushion = new THREE.Mesh(padInnerGeo, padInnerMat);
    innerCushion.position.y = 0.004;
    innerCushion.receiveShadow = true;
    pad.add(innerCushion);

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
    weaponHolder.add(proceduralWeapon);

    slotAnchor.add(weaponHolder);
    // Align fallback immediately so weapons sit 100% flush even before FBX resolves!
    alignWeaponMeshFlushOnSurface(weaponHolder, 0);
    attachWorld1WeaponToGroup(weaponHolder, proceduralWeapon, bayLayout.weaponId);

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
    crestStandardGroup,
    crestAnimatedOrb: sigilResult.animatedOrb,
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
    color: hallId === 2 ? 0x141628 : 0x3b2a1a,
    transparent: true,
    opacity: hallId === 2 ? 0.2 : 0.15,
    depthWrite: false,
  });
  const padOuterGeo = new THREE.CylinderGeometry(0.152, 0.178, 0.026, hallId === 2 ? 8 : 16);
  const padInnerGeo = new THREE.CylinderGeometry(0.118, 0.128, 0.022, hallId === 2 ? 8 : 16);

  const bays: Partial<Record<TycoonRackPadId, RackBayRig>> = {};
  const baysList: RackBayRig[] = [];

  for (const bayLayout of bayLayouts) {
    const rig = buildSingleRackBay(bayLayout, mats, softShadowMat, padOuterGeo, padInnerGeo);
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
    const primaryBuilt = weaponBays[0]?.lastBuilt ?? false;
    const secondaryBuilt = weaponBays.length > 1 && (weaponBays[1]?.lastBuilt ?? false);
    const useSecondary = secondaryBuilt && (!primaryBuilt || slotIndex >= safeCap);
    const targetBay = useSecondary ? weaponBays[1] : weaponBays[0];
    const localIdx = useSecondary && primaryBuilt ? slotIndex - safeCap : slotIndex;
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
          bay.crestStandardGroup.visible = built;

          // Real 3D Visual Evolution per Rack Level (Lv.1 -> Lv.2 -> Lv.3)
          const { sx, sz } = getRackTableScaleForLevel(level);
          bay.tableStructureGroup.scale.set(sx, 1, sz);
          bay.tier2DecorGroup.visible = built && level >= 2;
          bay.tier3DecorGroup.visible = built && level >= 3;

          // Keep unscaled Corner Crest Standard anchored neatly to the upgraded tabletop corner
          const corner = getCrestStandardLocalCorner(
            bay.layout.orientation,
            bay.layout.width,
            bay.layout.depth,
            level,
          );
          bay.crestStandardGroup.position.set(corner.x, 0.9, corner.z);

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

      if (bay.crestAnimatedOrb) {
        bay.crestAnimatedOrb.rotation.y += Math.min(dt, 0.05) * 1.35;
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
