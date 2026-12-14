import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { buildRawGitHubUrl, DEFAULT_GITHUB_GLB_REPO } from './githubGlbLoader';
import {
  attachCharacterGlbToRig,
  captureUpperBodyPoseRig,
  type CharacterGlbClipName,
  type GlbAnimatedRig,
  pickRegularCustomerGlbId,
  PLAYER_CHARACTER_GLB_ID,
  VIP_CUSTOMER_GLB_ID,
} from './characterGlbLoader';
import type { CharacterRig, StaffRig } from './models';
import type { TycoonWeaponId } from './weaponCatalog';
import type { WeaponId } from './types';

export type World1StaffRole =
  | 'cashier'
  | 'producer'
  | 'stocker'
  | 'treasurer'
  | 'armyCashier';

export type RpgGltfCharacterName =
  | 'Monk.gltf'
  | 'Wizard.gltf'
  | 'Warrior.gltf'
  | 'Ranger.gltf'
  | 'Rogue.gltf'
  | 'Cleric.gltf';

/** Unified RPG character model for all shop staff (clean hands, no built-in weapon clutter) */
export const UNIFIED_STAFF_GLTF: RpgGltfCharacterName = 'Monk.gltf';

/** Remaining 5 RPG character models distributed randomly across shop customers (includes Wizard.gltf) */
export const CUSTOMER_GLTF_POOL: readonly RpgGltfCharacterName[] = [
  'Wizard.gltf',
  'Warrior.gltf',
  'Ranger.gltf',
  'Rogue.gltf',
  'Cleric.gltf',
] as const;

export const WORLD1_WEAPON_FILES: Record<
  TycoonWeaponId,
  { primary: string; secondary?: string }
> = {
  woodenSword: { primary: 'Sword.fbx' },
  ironSword: { primary: 'Sword_big.fbx' },
  knightShield: { primary: 'Shield_Heater_2.fbx' },
  battleAxe: { primary: 'Spear.fbx' }, // Weapon #4: Royal Spear (الرمح الملكي)
  royalBow: { primary: 'Bow_Golden.fbx', secondary: 'Arrow_Golden.fbx' },
  arcaneStaff: { primary: 'Staff.fbx' },
};

export const WORLD1_ACCENT_FILES = {
  crown: 'Crown.fbx',
  coin: 'Coin.fbx',
  playerBody: 'KnightCharacter.fbx',
  playerShoulders: 'ShoulderPads.fbx',
  /** Red-plumed knight helmet (verified material slots: Silver, Red, DarkEyes, DarkerSilver) */
  playerHelmet: 'KnightHelmet.fbx',
} as const;

/** Target normalized bounding heights in meters matching existing racks, trays & hands */
export const WORLD1_WEAPON_TARGET_SIZES: Record<TycoonWeaponId, number> = {
  woodenSword: 0.96,
  ironSword: 1.02,
  knightShield: 0.74,
  battleAxe: 1.06, // Royal Spear (shortened shaft, undistorted gold head)
  royalBow: 0.88,
  arcaneStaff: 1.02,
};

/** Spear shaft compression threshold in FBX world Y units (spearhead starts at Y=565..756) */
export const SPEAR_COLLAR_WORLD_Y = 565;
export const SPEAR_SHAFT_LENGTH_RATIO = 0.42;

/** Customer subtle clothing tint variations (multiply against embedded texture cleanly) */
export const CUSTOMER_TINT_PALETTE: readonly number[] = [
  0xffffff, // Original crisp colors
  0xffe8d6, // Warm parchment
  0xdbeafe, // Soft sky
  0xdcfce7, // Sage mint
  0xfce7f3, // Rose tint
  0xfef3c7, // Sunlit gold
  0xe0e7ff, // Periwinkle
  0xf3e8ff, // Lavender
] as const;

export function pickCustomerGltfName(seed: number): RpgGltfCharacterName {
  const idx = Math.abs(Math.floor(seed)) % CUSTOMER_GLTF_POOL.length;
  return CUSTOMER_GLTF_POOL[idx];
}

/** Deterministic or random ±7% customer height variation (0.93 .. 1.07) */
export function computeCustomerHeightScale(rand01: number): number {
  const clamped = Math.max(0, Math.min(1, rand01));
  return 0.93 + clamped * 0.14;
}

/**
 * Pure vertex-compression transform for Spear.fbx:
 * Compresses ONLY shaft vertices below `collarY` by `shaftRatio`, leaving every
 * spearhead vertex (`y >= collarY`) 100% undistorted at native proportions.
 */
export function shortenSpearVertexY(
  y: number,
  collarY = SPEAR_COLLAR_WORLD_Y,
  shaftRatio = SPEAR_SHAFT_LENGTH_RATIO,
): number {
  if (y >= collarY) return y;
  return collarY - (collarY - y) * shaftRatio;
}

// ============================================================================
// SINGLE-LOAD CACHE & SHARED LOADERS (FBX + GLTF)
// ============================================================================

function canUseBrowserLoaders(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

const fbxCache = new Map<string, Promise<THREE.Group | null>>();
const gltfCache = new Map<string, Promise<GLTF | null>>();
const weaponTemplateCache = new Map<TycoonWeaponId, Promise<THREE.Group | null>>();
const resolvedWeaponTemplates = new Map<TycoonWeaponId, THREE.Group>();
let coinTemplatePromise: Promise<THREE.Group | null> | null = null;
let resolvedCoinTemplate: THREE.Group | null = null;
let crownTemplatePromise: Promise<THREE.Group | null> | null = null;
let resolvedCrownTemplate: THREE.Group | null = null;

const loadErrorLog: Array<{ path: string; url: string; reason: string }> = [];
const loadedSuccessSet = new Set<string>();

/** Active spinning blue magic orbs from cloned Staff.fbx instances */
const activeArcaneOrbs = new Set<THREE.Object3D>();
/** Active floating role emblems above Cashiers/Treasurer */
const activeStaffBadges = new Set<THREE.Object3D>();

let sharedFbxLoader: FBXLoader | null = null;
let sharedGltfLoader: GLTFLoader | null = null;

function getFbxLoader(): FBXLoader {
  if (!sharedFbxLoader) {
    sharedFbxLoader = new FBXLoader();
    sharedFbxLoader.setCrossOrigin('anonymous');
  }
  return sharedFbxLoader;
}

function getGltfLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
    sharedGltfLoader.setCrossOrigin('anonymous');
  }
  return sharedGltfLoader;
}

export function buildLocalWorld1AssetUrl(repoPath: string): string {
  const cleanPath = repoPath.replace(/^\/+/, '');
  const encodedPath = cleanPath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `/${encodedPath}`;
}

export function loadCachedFbx(repoPath: string): Promise<THREE.Group | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  const existing = fbxCache.get(repoPath);
  if (existing) return existing;

  const localUrl = buildLocalWorld1AssetUrl(repoPath);
  const rawUrl = buildRawGitHubUrl(repoPath, DEFAULT_GITHUB_GLB_REPO);
  const loader = getFbxLoader();
  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      localUrl,
      (group) => {
        loadedSuccessSet.add(repoPath);
        resolve(group);
      },
      undefined,
      () => {
        // Secondary fallback to remote raw GitHub URL if asset is not present locally
        loader.load(
          rawUrl,
          (group) => {
            loadedSuccessSet.add(repoPath);
            resolve(group);
          },
          undefined,
          (err) => {
            const reason = err instanceof Error ? err.message : String(err);
            console.warn(`[World1Assets] Fallback to procedural mesh for FBX (${repoPath}): ${reason}`);
            loadErrorLog.push({ path: repoPath, url: rawUrl, reason });
            resolve(null);
          },
        );
      },
    );
  });

  fbxCache.set(repoPath, promise);
  return promise;
}

export function loadCachedGltf(repoPath: string): Promise<GLTF | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  const existing = gltfCache.get(repoPath);
  if (existing) return existing;

  const localUrl = buildLocalWorld1AssetUrl(repoPath);
  const rawUrl = buildRawGitHubUrl(repoPath, DEFAULT_GITHUB_GLB_REPO);
  const loader = getGltfLoader();
  const promise = new Promise<GLTF | null>((resolve) => {
    loader.load(
      localUrl,
      (gltf) => {
        loadedSuccessSet.add(repoPath);
        resolve(gltf);
      },
      undefined,
      () => {
        // Secondary fallback to remote raw GitHub URL if asset is not present locally
        loader.load(
          rawUrl,
          (gltf) => {
            loadedSuccessSet.add(repoPath);
            resolve(gltf);
          },
          undefined,
          (err) => {
            const reason = err instanceof Error ? err.message : String(err);
            console.warn(`[World1Assets] Fallback to procedural rig for GLTF (${repoPath}): ${reason}`);
            loadErrorLog.push({ path: repoPath, url: rawUrl, reason });
            resolve(null);
          },
        );
      },
    );
  });

  gltfCache.set(repoPath, promise);
  return promise;
}

// ============================================================================
// MATERIAL CONVERSION & NORMALIZATION HELPERS
// ============================================================================

function toStandardMaterial(
  srcMat: THREE.Material,
  override?: {
    color?: number;
    roughness?: number;
    metalness?: number;
    emissive?: number;
    emissiveIntensity?: number;
  },
): THREE.MeshStandardMaterial {
  const anySrc = srcMat as THREE.MeshPhongMaterial & THREE.MeshStandardMaterial;
  const nameLower = (srcMat.name || '').toLowerCase();

  let colorHex = anySrc.color ? anySrc.color.getHex() : 0xcccccc;
  let roughness = 0.65;
  let metalness = 0.1;

  // Infer clean PBR defaults from material name (especially for Blender Principled FBXs that export white diffuse)
  if (nameLower.includes('lightsteel')) {
    if (colorHex === 0xffffff || colorHex === 0x767d8a) colorHex = 0xc5d0dc;
    roughness = 0.28;
    metalness = 0.82;
  } else if (nameLower.includes('darksteel') || nameLower.includes('darkersilver')) {
    if (colorHex === 0xffffff || colorHex === 0x444439) colorHex = 0x5c6776;
    roughness = 0.36;
    metalness = 0.78;
  } else if (nameLower.includes('steel') || nameLower.includes('silver') || nameLower.includes('metal')) {
    if (colorHex === 0xffffff || colorHex === 0x23283a) colorHex = 0x9aa6b6;
    roughness = 0.32;
    metalness = 0.78;
  } else if (nameLower.includes('gold')) {
    colorHex = 0xf3c342;
    roughness = 0.24;
    metalness = 0.86;
  } else if (nameLower.includes('darkwood')) {
    colorHex = 0x5d361a;
    roughness = 0.88;
    metalness = 0.02;
  } else if (nameLower.includes('lightwood') || nameLower.includes('lighterwood')) {
    colorHex = 0x9c6637;
    roughness = 0.86;
    metalness = 0.02;
  } else if (nameLower.includes('wood')) {
    colorHex = 0x7d4c26;
    roughness = 0.86;
    metalness = 0.02;
  } else if (nameLower.includes('red')) {
    colorHex = 0xc92534;
    roughness = 0.56;
    metalness = 0.06;
  } else if (nameLower.includes('darkeyes') || nameLower.includes('black')) {
    colorHex = 0x161b26;
    roughness = 0.45;
    metalness = 0.25;
  } else if (nameLower.includes('white')) {
    colorHex = 0xe8e4da;
    roughness = 0.78;
    metalness = 0.02;
  } else if (nameLower.includes('armor')) {
    colorHex = 0x4b5568;
    roughness = 0.38;
    metalness = 0.72;
  } else if (nameLower.includes('skin')) {
    colorHex = 0xe8b98c;
    roughness = 0.72;
    metalness = 0.02;
  } else if (nameLower.includes('boots')) {
    colorHex = 0x3b2618;
    roughness = 0.72;
    metalness = 0.06;
  } else if (nameLower.includes('grey') || nameLower.includes('gray')) {
    roughness = 0.38;
    metalness = 0.72;
  }

  const map = anySrc.map ?? null;
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
  }

  const mat = new THREE.MeshStandardMaterial({
    name: srcMat.name,
    color: override?.color ?? colorHex,
    map,
    roughness: override?.roughness ?? roughness,
    metalness: override?.metalness ?? metalness,
    emissive: override?.emissive ?? 0x000000,
    emissiveIntensity: override?.emissiveIntensity ?? 0,
  });
  return mat;
}

/**
 * Normalizes a Group so its maximum bounding extent equals `targetMaxDim`,
 * centered on X/Z and vertically centered around Y=0 (matching existing procedural weapon pivots!).
 */
function normalizeWeaponPivotCenter(
  model: THREE.Object3D,
  targetMaxDim: number,
  extraRotationEuler?: THREE.Euler,
): THREE.Group {
  const pivot = new THREE.Group();
  const holder = new THREE.Group();
  holder.add(model);
  if (extraRotationEuler) {
    holder.rotation.copy(extraRotationEuler);
  }
  pivot.add(holder);

  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
    const scale = targetMaxDim / maxDim;
    holder.scale.multiplyScalar(scale);

    pivot.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(holder);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    holder.position.sub(scaledCenter);
  }

  return pivot;
}

/**
 * Normalizes a prop Group so its maximum extent equals `targetMaxDim`, centered on X/Z
 * and resting with its bottom flush at `y = 0`.
 */
function normalizePropGrounded(
  model: THREE.Object3D,
  targetMaxDim: number,
  extraRotationEuler?: THREE.Euler,
): THREE.Group {
  const pivot = new THREE.Group();
  const holder = new THREE.Group();
  holder.add(model);
  if (extraRotationEuler) {
    holder.rotation.copy(extraRotationEuler);
  }
  pivot.add(holder);

  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
    holder.scale.multiplyScalar(targetMaxDim / maxDim);

    pivot.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(holder);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    holder.position.x -= scaledCenter.x;
    holder.position.z -= scaledCenter.z;
    holder.position.y -= scaledBox.min.y;
  }

  return pivot;
}

function enableShadows(root: THREE.Object3D): void {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
}

// ============================================================================
// 6 STAGE-1 WEAPON TEMPLATES (CACHED ONCE, CLONED PER INSTANCE)
// ============================================================================

async function buildWeaponTemplate(weaponId: TycoonWeaponId): Promise<THREE.Group | null> {
  const targetSize = WORLD1_WEAPON_TARGET_SIZES[weaponId];

  if (weaponId === 'woodenSword') {
    const raw = await loadCachedFbx(WORLD1_WEAPON_FILES.woodenSword.primary);
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) => {
        const lower = (m.name || '').toLowerCase();
        // Turn metallic blade & guard into authentic matte carved wood (metalness: 0, high roughness)
        if (lower.includes('lightsteel')) {
          return toStandardMaterial(m, { color: 0xbd8852, roughness: 0.9, metalness: 0 });
        }
        if (lower.includes('darksteel')) {
          return toStandardMaterial(m, { color: 0x7a4e26, roughness: 0.92, metalness: 0 });
        }
        if (lower.includes('steel')) {
          return toStandardMaterial(m, { color: 0xa6703d, roughness: 0.9, metalness: 0 });
        }
        if (lower.includes('darkwood')) {
          return toStandardMaterial(m, { color: 0x543218, roughness: 0.92, metalness: 0 });
        }
        return toStandardMaterial(m, { color: 0x86562d, roughness: 0.9, metalness: 0 });
      });
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    enableShadows(clone);
    return normalizeWeaponPivotCenter(clone, targetSize);
  }

  if (weaponId === 'ironSword') {
    const raw = await loadCachedFbx(WORLD1_WEAPON_FILES.ironSword.primary);
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) => {
        const lower = (m.name || '').toLowerCase();
        if (lower.includes('lightsteel')) {
          return toStandardMaterial(m, { color: 0xcbd5e1, roughness: 0.24, metalness: 0.85 });
        }
        if (lower.includes('darksteel')) {
          return toStandardMaterial(m, { color: 0x4b5563, roughness: 0.36, metalness: 0.78 });
        }
        if (lower.includes('steel')) {
          return toStandardMaterial(m, { color: 0x9aa6b5, roughness: 0.28, metalness: 0.82 });
        }
        return toStandardMaterial(m);
      });
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    enableShadows(clone);
    return normalizeWeaponPivotCenter(clone, targetSize);
  }

  if (weaponId === 'knightShield') {
    // Simple wooden rectangular/heater shield with iron rim & NO center iron cross (Shield_Heater_2.fbx)
    const raw = await loadCachedFbx(WORLD1_WEAPON_FILES.knightShield.primary);
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) => {
        const lower = (m.name || '').toLowerCase();
        if (lower.includes('lightwood')) {
          return toStandardMaterial(m, { color: 0x9c6234, roughness: 0.84, metalness: 0.03 });
        }
        if (lower.includes('darkwood')) {
          return toStandardMaterial(m, { color: 0x6b3e1d, roughness: 0.88, metalness: 0.03 });
        }
        if (lower.includes('lightsteel') || lower.includes('steel')) {
          return toStandardMaterial(m, { color: 0x6c7787, roughness: 0.34, metalness: 0.76 });
        }
        return toStandardMaterial(m);
      });
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    enableShadows(clone);
    return normalizeWeaponPivotCenter(clone, targetSize);
  }

  if (weaponId === 'battleAxe') {
    // Royal Spear (Spear.fbx): shorten shaft WITHOUT distorting spearhead + shiny gold blade!
    const raw = await loadCachedFbx(WORLD1_WEAPON_FILES.battleAxe.primary);
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.updateMatrixWorld(true);

    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;

      // Bake shortened shaft vertices cleanly in world-Y space so spearhead stays 100% undistorted
      const geom = mesh.geometry.clone();
      const posAttr = geom.attributes.position;
      const invMat = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
      const v = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i++) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
        const compressedY = shortenSpearVertexY(v.y, SPEAR_COLLAR_WORLD_Y, SPEAR_SHAFT_LENGTH_RATIO);
        if (compressedY !== v.y) {
          v.y = compressedY;
          v.applyMatrix4(invMat);
          posAttr.setXYZ(i, v.x, v.y, v.z);
        }
      }
      posAttr.needsUpdate = true;
      geom.computeBoundingBox();
      geom.computeBoundingSphere();
      mesh.geometry = geom;

      // Recolor iron spearhead (Steel & LightSteel) into bright gleaming Royal Gold
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) => {
        const lower = (m.name || '').toLowerCase();
        if (lower.includes('lightsteel')) {
          return toStandardMaterial(m, { color: 0xffe074, roughness: 0.18, metalness: 0.88 });
        }
        if (lower.includes('steel')) {
          return toStandardMaterial(m, { color: 0xf0be38, roughness: 0.24, metalness: 0.86 });
        }
        return toStandardMaterial(m);
      });
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    enableShadows(clone);
    return normalizeWeaponPivotCenter(clone, targetSize);
  }

  if (weaponId === 'royalBow') {
    const [rawBow, rawArrow] = await Promise.all([
      loadCachedFbx(WORLD1_WEAPON_FILES.royalBow.primary),
      WORLD1_WEAPON_FILES.royalBow.secondary
        ? loadCachedFbx(WORLD1_WEAPON_FILES.royalBow.secondary)
        : Promise.resolve(null),
    ]);
    if (!rawBow) return null;

    const combo = new THREE.Group();
    const bowClone = rawBow.clone(true);
    bowClone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) => {
        const lower = (m.name || '').toLowerCase();
        if (lower.includes('gold')) {
          return toStandardMaterial(m, { color: 0xf4c43e, roughness: 0.22, metalness: 0.86 });
        }
        return toStandardMaterial(m);
      });
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    combo.add(bowClone);

    if (rawArrow) {
      const arrowClone = rawArrow.clone(true);
      arrowClone.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const mapped = mats.map((m) => {
          const lower = (m.name || '').toLowerCase();
          if (lower.includes('gold')) {
            return toStandardMaterial(m, { color: 0xf8cf56, roughness: 0.22, metalness: 0.86 });
          }
          return toStandardMaterial(m);
        });
        mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
      });
      // Nock arrow horizontally across bowstring pointing outward (-X front of Bow_Golden.fbx)
      arrowClone.rotation.z = Math.PI / 2;
      arrowClone.position.set(-14, 0, 5);
      combo.add(arrowClone);
    }

    enableShadows(combo);
    return normalizeWeaponPivotCenter(combo, targetSize);
  }

  if (weaponId === 'arcaneStaff') {
    // Staff.fbx: keep wooden body as-is, split Gem (mat[1]) into glowing rotating blue magic orb!
    const raw = await loadCachedFbx(WORLD1_WEAPON_FILES.arcaneStaff.primary);
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.updateMatrixWorld(true);

    const assembled = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({
      name: 'StaffWood',
      color: 0x7c4c24,
      roughness: 0.84,
      metalness: 0.04,
    });
    const blueOrbMat = new THREE.MeshStandardMaterial({
      name: 'ArcaneBlueOrb',
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.75,
      roughness: 0.14,
      metalness: 0.18,
    });

    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const srcGeo = mesh.geometry;
      const posAttr = srcGeo.attributes.position;
      const normAttr = srcGeo.attributes.normal;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const gemMatIdx = mats.findIndex((m) => (m.name || '').toLowerCase().includes('gem'));

      if (gemMatIdx >= 0 && srcGeo.groups.length > 0 && !srcGeo.index) {
        const woodPositions: number[] = [];
        const woodNormals: number[] = [];
        const gemPositions: number[] = [];
        const gemNormals: number[] = [];
        const v = new THREE.Vector3();
        const n = new THREE.Vector3();
        const normMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);

        for (const gr of srcGeo.groups) {
          const isGem = gr.materialIndex === gemMatIdx;
          const dstPos = isGem ? gemPositions : woodPositions;
          const dstNorm = isGem ? gemNormals : woodNormals;
          for (let i = gr.start; i < gr.start + gr.count; i++) {
            v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
            dstPos.push(v.x, v.y, v.z);
            if (normAttr) {
              n.fromBufferAttribute(normAttr, i).applyMatrix3(normMat).normalize();
              dstNorm.push(n.x, n.y, n.z);
            }
          }
        }

        if (woodPositions.length > 0) {
          const woodGeo = new THREE.BufferGeometry();
          woodGeo.setAttribute('position', new THREE.Float32BufferAttribute(woodPositions, 3));
          if (woodNormals.length === woodPositions.length) {
            woodGeo.setAttribute('normal', new THREE.Float32BufferAttribute(woodNormals, 3));
          } else {
            woodGeo.computeVertexNormals();
          }
          const woodMesh = new THREE.Mesh(woodGeo, woodMat);
          woodMesh.castShadow = true;
          woodMesh.receiveShadow = true;
          assembled.add(woodMesh);
        }

        if (gemPositions.length > 0) {
          // Center gem vertices around local origin so the orb spins smoothly in place inside the cradle!
          let cx = 0;
          let cy = 0;
          let cz = 0;
          const count = gemPositions.length / 3;
          for (let i = 0; i < gemPositions.length; i += 3) {
            cx += gemPositions[i];
            cy += gemPositions[i + 1];
            cz += gemPositions[i + 2];
          }
          cx /= count;
          cy /= count;
          cz /= count;
          for (let i = 0; i < gemPositions.length; i += 3) {
            gemPositions[i] -= cx;
            gemPositions[i + 1] -= cy;
            gemPositions[i + 2] -= cz;
          }

          const gemGeo = new THREE.BufferGeometry();
          gemGeo.setAttribute('position', new THREE.Float32BufferAttribute(gemPositions, 3));
          if (gemNormals.length === gemPositions.length) {
            gemGeo.setAttribute('normal', new THREE.Float32BufferAttribute(gemNormals, 3));
          } else {
            gemGeo.computeVertexNormals();
          }
          const orbMesh = new THREE.Mesh(gemGeo, blueOrbMat);
          orbMesh.position.set(cx, cy, cz);
          orbMesh.userData.arcaneOrbSpinner = true;
          orbMesh.userData.dynamic = true;
          assembled.add(orbMesh);
        }
      } else {
        // Fallback if mesh structure differs: recolor Gem slot directly + attach subtle spinning arcane halo
        const mapped = mats.map((m, idx) => (idx === gemMatIdx ? blueOrbMat : woodMat));
        mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
        assembled.add(mesh.clone());
      }
    });

    enableShadows(assembled);
    return normalizeWeaponPivotCenter(assembled, targetSize);
  }

  return null;
}

export function getWorld1WeaponTemplate(weaponId: TycoonWeaponId): Promise<THREE.Group | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  const existing = weaponTemplateCache.get(weaponId);
  if (existing) return existing;
  const p = buildWeaponTemplate(weaponId).then((tpl) => {
    if (tpl) resolvedWeaponTemplates.set(weaponId, tpl);
    return tpl;
  });
  weaponTemplateCache.set(weaponId, p);
  return p;
}

function registerArcaneSpinners(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (o.userData?.arcaneOrbSpinner) {
      o.matrixAutoUpdate = true;
      o.userData.dynamic = true;
      activeArcaneOrbs.add(o);
    }
  });
}

export interface WeaponShelfPresentation {
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

export function getWeaponShelfPresentation(weaponId: TycoonWeaponId): WeaponShelfPresentation {
  switch (weaponId) {
    case 'woodenSword':
      return { scale: 1.14, rotX: -0.24, rotY: 0.34, rotZ: -0.2 };
    case 'ironSword':
      return { scale: 1.18, rotX: -0.24, rotY: 0.34, rotZ: -0.2 };
    case 'knightShield':
      return { scale: 1.06, rotX: -0.24, rotY: 0.24, rotZ: 0 };
    case 'battleAxe':
      return { scale: 1.24, rotX: -0.22, rotY: 0.32, rotZ: -0.24 };
    case 'royalBow':
      return { scale: 1.18, rotX: -0.16, rotY: 0.38, rotZ: 0.14 };
    case 'arcaneStaff':
      return { scale: 1.22, rotX: -0.18, rotY: 0.28, rotZ: -0.14 };
  }
}

/**
 * Configures a weapon wrapper inside the Player / Delivery Staff front-chest carry stack
 * so single or multi-item stacks sit neatly across the forearms in front of the chest
 * with fixed vertical spacing and zero torso/helmet clipping.
 */
export function configureStackCarryWeaponPose(
  weaponId: WeaponId,
  wrapper: THREE.Group,
  stackIndex: number,
): void {
  const isShield = weaponId === 'knightShield';
  const isBow = weaponId === 'royalBow';
  const baseScale = isShield ? 0.68 : isBow ? 0.72 : 0.74;
  wrapper.scale.setScalar(baseScale);

  const layerY = stackIndex * 0.105;
  const altYaw = (stackIndex % 2 === 0 ? 1 : -1) * 0.035;

  // Strictly centered at x = 0, z = 0 so every weapon in the stack aligns symmetrically down the middle of the back
  if (isShield) {
    wrapper.position.set(0, layerY + 0.015, 0);
    wrapper.rotation.set(Math.PI / 2, altYaw, 0);
  } else if (isBow) {
    wrapper.position.set(0, layerY + 0.015, 0);
    wrapper.rotation.set(Math.PI / 2, 0.08 + altYaw, Math.PI / 2);
  } else {
    wrapper.position.set(0, layerY, 0);
    wrapper.rotation.set(Math.PI / 2, altYaw, Math.PI / 2);
  }
}

/**
 * Configures a purchased weapon mounted on a customer's right-hand anchor (`Weapon.R` bone)
 * with natural grip orientation per weapon type:
 * - Swords / Spear / Staff: grip inside palm, blade/head angled forward-up
 * - Shield: mounted cleanly along outer right forearm
 * - Royal Bow: held upright vertically with nocked arrow pointing forward
 */
export function configureCustomerHandWeaponPose(
  weaponId: WeaponId,
  wrapper: THREE.Group,
): void {
  if (weaponId === 'knightShield') {
    wrapper.scale.setScalar(0.76);
    wrapper.position.set(-0.09, 0.04, 0.06);
    wrapper.rotation.set(0.08, -Math.PI / 2, 0);
  } else if (weaponId === 'royalBow') {
    wrapper.scale.setScalar(0.82);
    wrapper.position.set(-0.02, 0.06, 0.08);
    wrapper.rotation.set(0.12, -Math.PI / 2, 0);
  } else if (weaponId === 'arcaneStaff') {
    wrapper.scale.setScalar(0.86);
    wrapper.position.set(0, 0.22, 0.07);
    wrapper.rotation.set(0.24, 0, -0.06);
  } else if (weaponId === 'battleAxe') {
    // Royal Spear held near middle-lower shaft, golden spearhead forward-up
    wrapper.scale.setScalar(0.86);
    wrapper.position.set(0, 0.18, 0.12);
    wrapper.rotation.set(0.64, 0, -0.08);
  } else {
    // Wooden & Iron Swords: handle in palm, blade extending forward-up
    wrapper.scale.setScalar(0.78);
    wrapper.position.set(0, 0.26, 0.09);
    wrapper.rotation.set(0.56, 0, -0.08);
  }
}

/**
 * Computes exact Box3 bounds of `weaponContainer` in its parent's local coordinate space
 * (accounting for current scale & presentation rotation) and elevates `weaponContainer.position.y`
 * so its lowest vertex (`min.y`) rests cleanly at `surfaceLocalY` without sinking into rack wood.
 */
export function alignWeaponMeshFlushOnSurface(
  weaponContainer: THREE.Object3D,
  surfaceLocalY = 0.015,
): void {
  weaponContainer.userData.flushSurfaceY = surfaceLocalY;
  weaponContainer.position.y = 0;
  weaponContainer.updateMatrixWorld(true);

  const prevParent = weaponContainer.parent;
  const invParent = prevParent ? prevParent.matrixWorld.clone().invert() : new THREE.Matrix4();
  const box = new THREE.Box3();
  const v = new THREE.Vector3();
  let found = false;

  weaponContainer.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.visible || !mesh.geometry) return;
    // Ignore hidden procedural fallback meshes once real GitHub FBX is mounted
    let cur: THREE.Object3D | null = mesh;
    while (cur && cur !== weaponContainer) {
      if (!cur.visible) return;
      cur = cur.parent;
    }
    const geo = mesh.geometry;
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (!geo.boundingBox || geo.boundingBox.isEmpty()) return;
    const toLocal = invParent.clone().multiply(mesh.matrixWorld);
    const b = geo.boundingBox;
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let iz = 0; iz < 2; iz++) {
          v.set(
            ix === 0 ? b.min.x : b.max.x,
            iy === 0 ? b.min.y : b.max.y,
            iz === 0 ? b.min.z : b.max.z,
          ).applyMatrix4(toLocal);
          box.expandByPoint(v);
          found = true;
        }
      }
    }
  });

  if (found && Number.isFinite(box.min.y)) {
    weaponContainer.position.y = surfaceLocalY - box.min.y;
    weaponContainer.updateMatrixWorld(true);
  }
}

/**
 * Wraps a procedural fallback weapon mesh inside a container and seamlessly swaps in
 * the cached, auto-normalized GitHub 3D weapon clone once ready.
 */
export function attachWorld1WeaponToGroup(
  container: THREE.Group,
  fallbackGroup: THREE.Group,
  weaponId: TycoonWeaponId,
): void {
  if (!canUseBrowserLoaders()) return;

  const mountTemplate = (tpl: THREE.Group) => {
    const cloned = tpl.clone(true);
    cloned.userData.dynamic = true;
    registerArcaneSpinners(cloned);
    fallbackGroup.visible = false;
    container.add(cloned);
    if (typeof container.userData.flushSurfaceY === 'number') {
      alignWeaponMeshFlushOnSurface(container, container.userData.flushSurfaceY);
    }
  };

  const immediate = resolvedWeaponTemplates.get(weaponId);
  if (immediate) {
    mountTemplate(immediate);
    return;
  }

  void getWorld1WeaponTemplate(weaponId).then((tpl) => {
    if (!tpl) return;
    mountTemplate(tpl);
  });
}

// ============================================================================
// COIN.FBX & CROWN.FBX TEMPLATES (SHOP ACCENTS)
// ============================================================================

export function getWorld1CoinTemplate(): Promise<THREE.Group | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  if (coinTemplatePromise) return coinTemplatePromise;

  coinTemplatePromise = loadCachedFbx(WORLD1_ACCENT_FILES.coin).then((raw) => {
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) =>
        toStandardMaterial(m, {
          color: 0xf7c53b,
          emissive: 0x5c3c04,
          emissiveIntensity: 0.22,
          roughness: 0.24,
          metalness: 0.86,
        }),
      );
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    enableShadows(clone);
    // Rotate Coin.fbx flat on XZ plane (its face is originally XY) so stacked coins lie flat cleanly
    const tpl = normalizePropGrounded(clone, 0.24, new THREE.Euler(Math.PI / 2, 0, 0));
    resolvedCoinTemplate = tpl;
    return tpl;
  });

  return coinTemplatePromise;
}

export function attachWorld1CoinToGroup(
  container: THREE.Group,
  fallbackGroup: THREE.Group,
  options?: { stackCount?: number; scale?: number },
): void {
  if (!canUseBrowserLoaders()) return;
  const stackCount = options?.stackCount ?? 1;
  const scale = options?.scale ?? 1;

  const mountCoins = (tpl: THREE.Group) => {
    const coinGroup = new THREE.Group();
    coinGroup.scale.setScalar(scale);
    for (let i = 0; i < stackCount; i++) {
      const coin = tpl.clone(true);
      const jitterX = stackCount > 1 ? (i % 2 === 0 ? 1 : -1) * 0.012 * i : 0;
      const jitterZ = stackCount > 1 ? (i % 3 === 0 ? -1 : 1) * 0.01 * i : 0;
      coin.position.set(jitterX, i * 0.056, jitterZ);
      coin.rotation.y = i * 0.55;
      coinGroup.add(coin);
    }
    fallbackGroup.visible = false;
    container.add(coinGroup);
  };

  if (resolvedCoinTemplate) {
    mountCoins(resolvedCoinTemplate);
    return;
  }

  void getWorld1CoinTemplate().then((tpl) => {
    if (!tpl) return;
    mountCoins(tpl);
  });
}

export function getWorld1CrownTemplate(): Promise<THREE.Group | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  if (crownTemplatePromise) return crownTemplatePromise;

  crownTemplatePromise = loadCachedFbx(WORLD1_ACCENT_FILES.crown).then((raw) => {
    if (!raw) return null;
    const clone = raw.clone(true);
    clone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) =>
        toStandardMaterial(m, {
          color: 0xfad04c,
          emissive: 0x6b4706,
          emissiveIntensity: 0.28,
          roughness: 0.2,
          metalness: 0.9,
        }),
      );
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });
    enableShadows(clone);
    const tpl = normalizePropGrounded(clone, 0.44);
    resolvedCrownTemplate = tpl;
    return tpl;
  });

  return crownTemplatePromise;
}

export function attachWorld1CrownToGroup(
  floatingCrownGroup: THREE.Group,
  fallbackChildren: THREE.Object3D[],
): void {
  if (!canUseBrowserLoaders()) return;

  const mountCrown = (tpl: THREE.Group) => {
    const crown = tpl.clone(true);
    for (const c of fallbackChildren) {
      c.visible = false;
    }
    floatingCrownGroup.add(crown);
  };

  if (resolvedCrownTemplate) {
    mountCrown(resolvedCrownTemplate);
    return;
  }

  void getWorld1CrownTemplate().then((tpl) => {
    if (!tpl) return;
    mountCrown(tpl);
  });
}

// ============================================================================
// CHARACTER SYSTEM:
// 1. PLAYER: KnightCharacter.fbx + ShoulderPads.fbx + KnightHelmet.fbx (Head Bone)
// 2. STAFF: Unified Monk.gltf + subtle role tint + Cashier floating gold emblem
// 3. CUSTOMERS: 5 RPG GLTFs (Wizard, Warrior, Ranger, Rogue, Cleric) + tint + ±7% height
// ============================================================================

function hideProceduralCharacterBody(rig: GlbAnimatedRig): void {
  rig.leftLeg.visible = false;
  rig.rightLeg.visible = false;
  for (const child of rig.body.children) {
    if (child === rig.carryMount) {
      child.visible = true;
    } else if (child === rig.rightArm) {
      for (const armChild of rig.rightArm.children) {
        if (armChild !== rig.carryMount) {
          armChild.visible = false;
        }
      }
    } else {
      child.visible = false;
    }
  }
}

function findAnimationClip(
  clips: THREE.AnimationClip[],
  patterns: RegExp[],
): THREE.AnimationClip | undefined {
  for (const pat of patterns) {
    const exact = clips.find((c) => pat.test(c.name));
    if (exact) return exact;
  }
  return undefined;
}

function bindRigAnimations(
  rig: GlbAnimatedRig,
  modelRoot: THREE.Object3D,
  clips: THREE.AnimationClip[],
): void {
  rig.upperBodyPose = captureUpperBodyPoseRig(modelRoot);

  const mixer = new THREE.AnimationMixer(modelRoot);
  rig.mixer = mixer;

  const idleClip = findAnimationClip(clips, [
    /^idle$/i,
    /\|idle$/i,
    /idle(?!.*attack|.*sword|.*weapon)/i,
    /idle/i,
  ]);
  const walkClip = findAnimationClip(clips, [
    /^walk$/i,
    /\|walking$/i,
    /walk/i,
    /^run$/i,
    /\|run$/i,
  ]);
  const runClip = findAnimationClip(clips, [
    /^run$/i,
    /\|run$/i,
    /run(?!.*attack|.*sword|.*weapon)/i,
    /walk/i,
  ]);
  const pickupClip = findAnimationClip(clips, [
    /^pickup$/i,
    /\|pickup$/i,
    /pick.?up/i,
  ]);
  const attackClip = findAnimationClip(clips, [
    /^attack$/i,
    /sword_attack/i,
    /dagger_attack/i,
    /staff_attack/i,
    /run_swordattack/i,
    /^punch$/i,
    /attack/i,
  ]);
  const specialClip = findAnimationClip(clips, [
    /^idle_weapon$/i,
    /^idle_attacking$/i,
    /^attacking_idle$/i,
    /^spell1$/i,
    /^punch$/i,
    /^attack$/i,
  ]);

  const actions: Partial<Record<CharacterGlbClipName, THREE.AnimationAction>> = {};
  if (idleClip) {
    actions.idle = mixer.clipAction(idleClip);
    actions.idle.play();
  }
  if (walkClip) {
    actions.walk = mixer.clipAction(walkClip);
  }
  if (runClip) {
    actions.run = mixer.clipAction(runClip);
  }
  if (pickupClip) {
    actions.pickup = mixer.clipAction(pickupClip);
    actions.pickup.setLoop(THREE.LoopOnce, 1);
    actions.pickup.clampWhenFinished = true;
  }
  if (attackClip) {
    actions.attack = mixer.clipAction(attackClip);
  }
  if (specialClip) {
    actions.special = mixer.clipAction(specialClip);
  }
  rig.glbActions = actions;
  rig.activeGlbClip = 'idle';
}

function prepareHelmetMesh(rawHelmet: THREE.Group, targetDomeWidth = 0.43): THREE.Group {
  const clone = rawHelmet.clone(true);
  clone.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const mapped = mats.map((m) => {
      const lower = (m.name || '').toLowerCase();
      if (lower.includes('red')) {
        return toStandardMaterial(m, { color: 0xd62432, roughness: 0.48, metalness: 0.08 });
      }
      if (lower.includes('darkeyes')) {
        return toStandardMaterial(m, { color: 0x111622, roughness: 0.4, metalness: 0.3 });
      }
      if (lower.includes('darkersilver')) {
        return toStandardMaterial(m, { color: 0x768394, roughness: 0.34, metalness: 0.82 });
      }
      return toStandardMaterial(m, { color: 0xcad4e0, roughness: 0.28, metalness: 0.85 });
    });
    mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
  });
  enableShadows(clone);

  // Measure ONLY the steel dome + visor (excluding the trailing Red plume) so the dome centers
  // symmetrically around the Knight's head instead of being shifted forward by the plume tail!
  clone.updateMatrixWorld(true);
  const domeBox = new THREE.Box3();
  const v = new THREE.Vector3();
  clone.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geo = mesh.geometry;
    const posAttr = geo.attributes.position;
    if (!posAttr) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const idxAttr = geo.index;
    const groups =
      geo.groups.length > 0
        ? geo.groups
        : [{ start: 0, count: idxAttr ? idxAttr.count : posAttr.count, materialIndex: 0 }];

    for (const gr of groups) {
      const matName = (mats[gr.materialIndex ?? 0]?.name || '').toLowerCase();
      if (matName.includes('red')) continue;
      for (let i = gr.start; i < gr.start + gr.count; i++) {
        const vi = idxAttr ? idxAttr.getX(i) : i;
        v.fromBufferAttribute(posAttr, vi).applyMatrix4(mesh.matrixWorld);
        domeBox.expandByPoint(v);
      }
    }
  });

  if (domeBox.isEmpty()) {
    domeBox.setFromObject(clone);
  }

  const domeSize = new THREE.Vector3();
  const domeCenter = new THREE.Vector3();
  domeBox.getSize(domeSize);
  domeBox.getCenter(domeCenter);

  const horizSpan = Math.max(domeSize.x, domeSize.z, 0.001);
  const scale = targetDomeWidth / horizSpan;
  clone.scale.setScalar(scale);
  // Place exact steel dome center at (0, 0, 0)
  clone.position.set(
    -domeCenter.x * scale,
    -domeCenter.y * scale,
    -domeCenter.z * scale,
  );

  const inner = new THREE.Group();
  inner.add(clone);
  // Rotate 180° around Y so visor faces forward (+Z) and red plume sweeps backward (-Z)
  inner.rotation.y = Math.PI;

  const wrapper = new THREE.Group();
  wrapper.add(inner);
  return wrapper;
}

function prepareShoulderPadsMesh(rawPads: THREE.Group, targetWorldWidth = 0.68): THREE.Group {
  const clone = rawPads.clone(true);
  clone.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const mapped = mats.map((m) =>
      toStandardMaterial(m, { color: 0x9aa6b8, roughness: 0.3, metalness: 0.82 }),
    );
    mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
  });
  enableShadows(clone);

  // Normalize ShoulderPads.fbx into exact meter units centered around (0, 0, 0)
  clone.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(clone);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const maxHoriz = Math.max(rawSize.x, rawSize.z, 0.001);
  const scale = targetWorldWidth / maxHoriz;
  clone.scale.setScalar(scale);
  clone.position.set(-rawCenter.x * scale, -rawCenter.y * scale, -rawCenter.z * scale);

  const wrapper = new THREE.Group();
  wrapper.add(clone);
  return wrapper;
}

/**
 * Attaches KnightCharacter.fbx + ShoulderPads.fbx + red-plumed KnightHelmet.fbx (bound to Head bone)
 * to the Player rig with full FBX Idle & Walking animations.
 */
export function attachWorld1PlayerKnight(rig: GlbAnimatedRig): void {
  if (!canUseBrowserLoaders()) return;

  // Never flash procedural fallback character while 3D character asset loads
  hideProceduralCharacterBody(rig);

  void Promise.all([
    loadCachedFbx(WORLD1_ACCENT_FILES.playerBody),
    loadCachedFbx(WORLD1_ACCENT_FILES.playerShoulders),
    loadCachedFbx(WORLD1_ACCENT_FILES.playerHelmet),
  ]).then(([knightRaw, shouldersRaw, helmetRaw]) => {
    if (!knightRaw) {
      // Fall back to preloaded local KnightCaptain GLB so procedural body never appears
      rig.group.scale.set(1, 1, 1);
      attachCharacterGlbToRig(rig as StaffRig, PLAYER_CHARACTER_GLB_ID, {
        scaleMultiplier: 1.08,
      });
      return;
    }

    if (rig.glbRoot) {
      rig.group.remove(rig.glbRoot);
      rig.glbRoot = undefined;
    }

    // Reset any procedural non-uniform stretch on playerRig.group so FBX Knight has clean proportions
    rig.group.scale.set(1, 1, 1);

    const knightClone = SkeletonUtils.clone(knightRaw) as THREE.Group;
    knightClone.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mapped = mats.map((m) => {
        const lower = (m.name || '').toLowerCase();
        if (lower.includes('armor')) {
          return toStandardMaterial(m, { color: 0x4e596c, roughness: 0.34, metalness: 0.78 });
        }
        if (lower.includes('boots')) {
          return toStandardMaterial(m, { color: 0x3b271a, roughness: 0.68, metalness: 0.1 });
        }
        return toStandardMaterial(m);
      });
      mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
    });

    // Normalize KnightCharacter.fbx height (~558.7 FBX units -> ~1.62m standing height on shop floor)
    knightClone.updateMatrixWorld(true);
    const kBox = new THREE.Box3().setFromObject(knightClone);
    const kSize = new THREE.Vector3();
    kBox.getSize(kSize);
    const scale = 1.62 / Math.max(kSize.y, 0.001);
    knightClone.scale.setScalar(scale);
    knightClone.position.set(0, 0.03 - kBox.min.y * scale, 0);
    knightClone.updateMatrixWorld(true);

    const kWorldBox = new THREE.Box3().setFromObject(knightClone);

    // Find Head, Torso, and Shoulder bones for exact world-to-bone-local armor mounting
    let headBone: THREE.Bone | null = null;
    let torsoBone: THREE.Bone | null = null;
    let shoulderLBone: THREE.Bone | null = null;
    let shoulderRBone: THREE.Bone | null = null;
    knightClone.traverse((o) => {
      if ((o as THREE.Bone).isBone) {
        const b = o as THREE.Bone;
        if (b.name === 'Head' || (!headBone && /head/i.test(b.name) && !/_end/i.test(b.name))) {
          headBone = b;
        }
        if (b.name === 'Torso' || (!torsoBone && /torso|chest|spine/i.test(b.name))) {
          torsoBone = b;
        }
        if (/shoulder.*l|upperarm.*l/i.test(b.name) && !shoulderLBone) {
          shoulderLBone = b;
        }
        if (/shoulder.*r|upperarm.*r/i.test(b.name) && !shoulderRBone) {
          shoulderRBone = b;
        }
      }
    });

    if (helmetRaw && headBone) {
      const hb = headBone as THREE.Bone;
      const headWorldPos = new THREE.Vector3();
      const headWorldScale = new THREE.Vector3();
      const headWorldQuat = new THREE.Quaternion();
      hb.getWorldPosition(headWorldPos);
      hb.getWorldScale(headWorldScale);
      hb.getWorldQuaternion(headWorldQuat);

      // Dome width 0.49m (height ~0.69m) completely & symmetrically encloses the 0.35m Knight head from every angle
      const helmet = prepareHelmetMesh(helmetRaw, 0.49);
      const invScale = 1 / Math.max(headWorldScale.y, 1e-6);
      helmet.scale.setScalar(invScale);
      helmet.quaternion.copy(headWorldQuat).invert();

      // Seat helmet dome center snugly over the Knight's head (y + 0.195m, z - 0.018m) with zero skin exposure
      const desiredHelmetWorld = new THREE.Vector3(
        headWorldPos.x,
        headWorldPos.y + 0.195,
        headWorldPos.z - 0.018,
      );
      helmet.position.copy(hb.worldToLocal(desiredHelmetWorld));
      hb.add(helmet);
      rig.group.userData.helmetAttachedToBone = hb.name;
    }

    if (shouldersRaw && torsoBone) {
      const tb = torsoBone as THREE.Bone;
      const torsoWorldPos = new THREE.Vector3();
      const torsoWorldScale = new THREE.Vector3();
      const torsoWorldQuat = new THREE.Quaternion();
      tb.getWorldPosition(torsoWorldPos);
      tb.getWorldScale(torsoWorldScale);
      tb.getWorldQuaternion(torsoWorldQuat);

      // Compute exact shoulder midpoint and span from ShoulderL/R bones when available
      let desiredShoulderWorld = new THREE.Vector3(
        torsoWorldPos.x,
        kWorldBox.min.y + 1.15,
        torsoWorldPos.z,
      );
      let targetWidth = 0.72;
      if (shoulderLBone && shoulderRBone) {
        const sL = new THREE.Vector3();
        const sR = new THREE.Vector3();
        (shoulderLBone as THREE.Bone).getWorldPosition(sL);
        (shoulderRBone as THREE.Bone).getWorldPosition(sR);
        desiredShoulderWorld = sL.clone().add(sR).multiplyScalar(0.5);
        desiredShoulderWorld.y += 0.02;
        const span = sL.distanceTo(sR);
        if (span > 0.12 && span < 1.2) {
          targetWidth = Math.max(0.62, Math.min(0.86, span * 2.15));
        }
      }

      const pads = prepareShoulderPadsMesh(shouldersRaw, targetWidth);
      const invScale = 1 / Math.max(torsoWorldScale.y, 1e-6);
      pads.scale.setScalar(invScale);
      pads.quaternion.copy(torsoWorldQuat).invert();
      pads.position.copy(tb.worldToLocal(desiredShoulderWorld));
      tb.add(pads);
      rig.group.userData.shoulderPadsAttached = true;
    }

    rig.group.add(knightClone);
    rig.glbRoot = knightClone;
    rig.group.userData.world1Model = WORLD1_ACCENT_FILES.playerBody;
    // Center carryMount dead-center on the middle of the Player Knight's back (zero rightward drift)
    rig.carryMount.position.set(0, 0.42, -0.38);
    rig.carryMount.rotation.set(0, 0, 0);
    rig.carryMount.scale.setScalar(1);
    hideProceduralCharacterBody(rig);
    bindRigAnimations(rig, knightClone, knightRaw.animations ?? []);
  });
}

function createCashierFloatingEmblem(isArmy: boolean): THREE.Group {
  const emblem = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: isArmy ? 0xf59e0b : 0xfacc15,
    emissive: isArmy ? 0x7c2d12 : 0x713f12,
    emissiveIntensity: 0.35,
    roughness: 0.24,
    metalness: 0.88,
  });
  const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), goldMat);
  coin.rotation.x = Math.PI / 2;
  emblem.add(coin);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.155, 0.022, 8, 18),
    new THREE.MeshStandardMaterial({
      color: isArmy ? 0xdc2626 : 0xfef08a,
      roughness: 0.3,
      metalness: 0.72,
    }),
  );
  emblem.add(rim);

  emblem.position.set(0, 1.98, 0);
  emblem.userData.dynamic = true;
  activeStaffBadges.add(emblem);
  return emblem;
}

/**
 * Attaches the unified RPG Staff character (`Monk.gltf`) using `SkeletonUtils.clone()`,
 * with subtle uniform tint distinction between Cashiers and Transporters + floating emblem above Cashiers.
 */
export function attachWorld1StaffCharacter(
  rig: GlbAnimatedRig,
  role: World1StaffRole,
): void {
  if (!canUseBrowserLoaders()) return;

  // Never show procedural fallback staff during loading
  hideProceduralCharacterBody(rig);

  void loadCachedGltf(UNIFIED_STAFF_GLTF).then((gltf) => {
    if (!gltf) {
      rig.group.scale.set(1, 1, 1);
      const localStaffGlb =
        role === 'cashier' || role === 'armyCashier' ? 'Footman' : 'Scout';
      attachCharacterGlbToRig(rig as StaffRig, localStaffGlb);
      return;
    }

    if (rig.glbRoot) {
      rig.group.remove(rig.glbRoot);
      rig.glbRoot = undefined;
    }

    // Reset non-uniform procedural scale so Monk.gltf renders cleanly
    rig.group.scale.set(1, 1, 1);

    const cloned = SkeletonUtils.clone(gltf.scene) as THREE.Group;

    // Subtle role color tint so Cashiers, Transporters, and Treasurer are effortlessly distinguishable
    const tintHex =
      role === 'cashier'
        ? 0xffe4b8 // Warm gilded merchant tint
        : role === 'armyCashier'
          ? 0xffc8c8 // Royal army crimson tint
          : role === 'treasurer'
            ? 0xd9f99d // Golden emerald collector tint
            : 0xdbeafe; // Cool crisp blue delivery crew tint

    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const tinted = mats.map((m) => {
        const c = m.clone();
        const std = c as THREE.MeshStandardMaterial;
        if ('color' in std && std.color) std.color.multiply(new THREE.Color(tintHex));
        if ('map' in std && std.map) std.map.colorSpace = THREE.SRGBColorSpace;
        if (std.isMeshStandardMaterial) {
          std.roughness = Math.max(0.55, std.roughness ?? 0.75);
        }
        return c;
      });
      mesh.material = Array.isArray(mesh.material) ? tinted : tinted[0];
    });

    // Normalize Monk.gltf height to ~1.48m flush on floor
    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = 1.48 / Math.max(size.y, 0.001);
    cloned.scale.setScalar(scale);
    cloned.position.set(0, 0.03 - box.min.y * scale, 0);

    const wrapper = new THREE.Group();
    wrapper.add(cloned);

    if (role === 'cashier' || role === 'armyCashier' || role === 'treasurer') {
      wrapper.add(createCashierFloatingEmblem(role === 'armyCashier'));
    }

    rig.group.add(wrapper);
    rig.glbRoot = wrapper;
    rig.group.userData.world1Model = UNIFIED_STAFF_GLTF;
    rig.group.userData.world1Role = role;
    // Center carryMount cleanly in front of Monk's chest for organized multi-weapon stacks
    rig.carryMount.position.set(0, 0.48, 0.35);
    rig.carryMount.rotation.set(0, 0, 0);
    rig.carryMount.scale.setScalar(1);
    hideProceduralCharacterBody(rig);
    bindRigAnimations(rig, cloned, gltf.animations ?? []);
  });
}

/**
 * Attaches one of the 5 RPG Customer `.gltf` characters (Wizard, Warrior, Ranger, Rogue, Cleric)
 * using `SkeletonUtils.clone()`, with subtle clothing tint variation and ±7% height diversity.
 */
export function attachWorld1CustomerCharacter(
  rig: GlbAnimatedRig,
  options: {
    seed: number;
    isGoldenVip?: boolean;
  },
): void {
  if (!canUseBrowserLoaders()) return;

  // Never show procedural fallback customer while 3D model loads
  hideProceduralCharacterBody(rig);

  const gltfName = pickCustomerGltfName(options.seed);
  // Deterministic pseudo-randoms derived from seed + slight jitter for huge crowd variety
  const randA = ((Math.sin(options.seed * 12.9898 + 78.233) * 43758.5453) % 1 + 1) % 1;
  const randB = ((Math.sin(options.seed * 39.346 + 11.135) * 24634.6345) % 1 + 1) % 1;
  const heightMult = options.isGoldenVip ? 1.07 : computeCustomerHeightScale(randA);
  const tintHex = options.isGoldenVip
    ? 0xffea9f
    : CUSTOMER_TINT_PALETTE[Math.floor(randB * CUSTOMER_TINT_PALETTE.length)];

  void loadCachedGltf(gltfName).then((gltf) => {
    if (!gltf) {
      rig.group.scale.set(1, 1, 1);
      const localCustomerGlb = options.isGoldenVip
        ? VIP_CUSTOMER_GLB_ID
        : pickRegularCustomerGlbId(options.seed);
      attachCharacterGlbToRig(rig as CharacterRig, localCustomerGlb, {
        scaleMultiplier: heightMult,
      });
      return;
    }

    if (rig.glbRoot) {
      rig.group.remove(rig.glbRoot);
      rig.glbRoot = undefined;
    }

    rig.group.scale.set(1, 1, 1);

    const cloned = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    const tintColor = new THREE.Color(tintHex);

    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const tinted = mats.map((m) => {
        const c = m.clone();
        const std = c as THREE.MeshStandardMaterial;
        if ('color' in std && std.color) std.color.multiply(tintColor);
        if ('map' in std && std.map) std.map.colorSpace = THREE.SRGBColorSpace;
        if (options.isGoldenVip && std.isMeshStandardMaterial && std.emissive) {
          std.emissive.setHex(0x523904);
          std.emissiveIntensity = 0.22;
        }
        return c;
      });
      mesh.material = Array.isArray(mesh.material) ? tinted : tinted[0];
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetHeight = 1.48 * heightMult;
    const scale = targetHeight / Math.max(size.y, 0.001);
    cloned.scale.setScalar(scale);
    cloned.position.set(0, 0.03 - box.min.y * scale, 0);
    cloned.updateMatrixWorld(true);

    // Bind a meter-normalized right-hand weapon anchor to `Weapon.R` (verified present on all 5 RPG GLTFs)
    let rightHandBone: THREE.Object3D | null = null;
    cloned.traverse((o) => {
      if (o.name === 'Weapon.R') {
        rightHandBone = o;
      } else if (!rightHandBone && /weapon\.?r|hand\.?r|lowerarm\.?r/i.test(o.name)) {
        rightHandBone = o;
      }
    });

    if (rightHandBone) {
      const rh = rightHandBone as THREE.Object3D;
      const ws = new THREE.Vector3();
      const wq = new THREE.Quaternion();
      rh.getWorldScale(ws);
      rh.getWorldQuaternion(wq);

      const rightHandAnchor = new THREE.Group();
      rightHandAnchor.name = 'CustomerRightHandAnchor';
      rightHandAnchor.scale.setScalar(1 / Math.max(ws.y, 1e-6));
      rightHandAnchor.quaternion.copy(wq).invert();
      rh.add(rightHandAnchor);
      rig.group.userData.rightHandAnchor = rightHandAnchor;

      // Migrate any weapon already mounted on carryMount before async GLTF finished loading
      const existingPrimary = rig.carryMount.children.find(
        (c) => c.userData?.customerPrimaryWeapon === true,
      );
      if (existingPrimary) {
        rig.carryMount.remove(existingPrimary);
        rightHandAnchor.add(existingPrimary);
      }
    }

    // Keep fallback carryMount cleanly positioned at customer's right side for extra stacked items
    rig.carryMount.position.set(-0.28, 0.44, 0.24);
    rig.carryMount.rotation.set(0, 0, 0);
    rig.carryMount.scale.setScalar(1);

    rig.group.add(cloned);
    rig.glbRoot = cloned;
    rig.group.userData.world1Model = gltfName;
    rig.group.userData.world1HeightMult = Number(heightMult.toFixed(3));
    hideProceduralCharacterBody(rig);
    bindRigAnimations(rig, cloned, gltf.animations ?? []);
  });
}

const seatedWarriorMaterialCache = new Map<string, THREE.Material[]>();

/**
 * Attaches a lightweight seated repository RPG warrior/guard (`Warrior.gltf`, `Ranger.gltf`,
 * `Rogue.gltf`, `Cleric.gltf`) onto a cart bench or driver seat.
 * Uses cached GLTFs + `SkeletonUtils.clone()` with shared materials and NO per-frame AnimationMixer
 * to preserve locked 90 FPS performance across pooled Army Carts and Royal Carriages.
 */
export function attachSeatedArmyWarrior(
  seatGroup: THREE.Group,
  options: {
    modelName: RpgGltfCharacterName;
    isRoyalGuard?: boolean;
    isDriver?: boolean;
    targetHeight?: number;
  },
): void {
  if (!canUseBrowserLoaders()) return;

  const isRoyalGuard = Boolean(options.isRoyalGuard);
  const isDriver = Boolean(options.isDriver);
  const targetHeight = options.targetHeight ?? 1.24;
  const matCacheKey = `${options.modelName}_${isRoyalGuard ? 'royal' : 'army'}`;

  void loadCachedGltf(options.modelName).then((gltf) => {
    if (!gltf) return;

    const cloned = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    let meshIdx = 0;

    cloned.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const slotKey = `${matCacheKey}_${meshIdx++}`;
      let cachedMats = seatedWarriorMaterialCache.get(slotKey);
      if (!cachedMats) {
        const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const tintColor = isRoyalGuard ? new THREE.Color(0xffe8a8) : new THREE.Color(0xdbe3ee);
        cachedMats = srcMats.map((m) => {
          const c = m.clone();
          const std = c as THREE.MeshStandardMaterial;
          if ('color' in std && std.color) std.color.multiply(tintColor);
          if ('map' in std && std.map) std.map.colorSpace = THREE.SRGBColorSpace;
          if (isRoyalGuard && std.isMeshStandardMaterial) {
            std.metalness = Math.max(std.metalness ?? 0, 0.35);
            std.roughness = Math.min(std.roughness ?? 0.7, 0.48);
            if (std.emissive) {
              std.emissive.setHex(0x4a3406);
              std.emissiveIntensity = 0.16;
            }
          }
          return c;
        });
        seatedWarriorMaterialCache.set(slotKey, cachedMats);
      }
      mesh.material = Array.isArray(mesh.material) ? cachedMats : cachedMats[0];
    });

    // Apply clean static seated posture directly on skeleton bones (0ms per-frame cost)
    cloned.traverse((o) => {
      const bone = o as THREE.Bone;
      if (!bone.isBone) return;
      const n = bone.name;
      if (/upperleg|thigh|upleg/i.test(n)) {
        bone.rotation.x -= 1.28;
      } else if (/lowerleg|shin|calf/i.test(n)) {
        bone.rotation.x += 1.28;
      } else if (isDriver && /upperarm|arm\.?[lr]$/i.test(n)) {
        bone.rotation.x -= 0.72;
      } else if (isDriver && /lowerarm|forearm/i.test(n)) {
        bone.rotation.x -= 0.35;
      } else if (!isDriver && /upperarm|arm\.?[lr]$/i.test(n)) {
        // Relaxed seated arms resting neatly inward beside torso
        bone.rotation.x -= 0.22;
      }
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    box.getSize(size);
    const scale = targetHeight / Math.max(size.y, 0.001);
    cloned.scale.setScalar(scale);

    // Seat hip cleanly atop seatGroup origin (y = 0 = wooden bench surface, feet rest inside cart bed)
    const seatDropOffset = targetHeight * 0.32;
    cloned.position.set(0, -box.min.y * scale - seatDropOffset, 0);

    // Hide fallback silhouette once GLTF mounts
    for (const child of seatGroup.children) {
      if (child.userData?.seatedFallback) {
        child.visible = false;
      }
    }
    seatGroup.add(cloned);
  });
}

// ============================================================================
// PRELOAD + PER-FRAME ANIMATION TICK + DIAGNOSTICS
// ============================================================================

export function preloadAllWorld1Assets(): void {
  if (!canUseBrowserLoaders()) return;

  // Preload all 6 Stage-1 weapons
  (Object.keys(WORLD1_WEAPON_FILES) as TycoonWeaponId[]).forEach((wid) => {
    void getWorld1WeaponTemplate(wid);
  });

  // Preload Coin & Crown
  void getWorld1CoinTemplate();
  void getWorld1CrownTemplate();

  // Preload Player Knight + armor
  void loadCachedFbx(WORLD1_ACCENT_FILES.playerBody);
  void loadCachedFbx(WORLD1_ACCENT_FILES.playerShoulders);
  void loadCachedFbx(WORLD1_ACCENT_FILES.playerHelmet);

  // Preload Unified Staff + all 5 Customer GLTFs
  void loadCachedGltf(UNIFIED_STAFF_GLTF);
  for (const name of CUSTOMER_GLTF_POOL) {
    void loadCachedGltf(name);
  }
}

/**
 * Smoothly animates all mounted Magic Staff blue orbs and Cashier floating emblems.
 */
export function tickWorld1AnimatedProps(dt: number, elapsed: number): void {
  const clampedDt = Math.min(dt, 0.05);
  for (const orb of activeArcaneOrbs) {
    if (!orb.parent) {
      activeArcaneOrbs.delete(orb);
      continue;
    }
    orb.rotation.y += clampedDt * 2.1;
    orb.rotation.x += clampedDt * 0.85;
  }

  for (const badge of activeStaffBadges) {
    if (!badge.parent) {
      activeStaffBadges.delete(badge);
      continue;
    }
    badge.rotation.y = elapsed * 1.85;
    badge.position.y = 1.96 + Math.sin(elapsed * 3.1) * 0.05;
  }
}

export function getWorld1AssetDiagnostics() {
  return {
    loadedCount: loadedSuccessSet.size,
    loadedFiles: Array.from(loadedSuccessSet).sort(),
    resolvedWeapons: Array.from(resolvedWeaponTemplates.keys()),
    coinReady: Boolean(resolvedCoinTemplate),
    crownReady: Boolean(resolvedCrownTemplate),
    activeArcaneOrbCount: activeArcaneOrbs.size,
    activeStaffBadgeCount: activeStaffBadges.size,
    errorCount: loadErrorLog.length,
    errors: [...loadErrorLog],
  };
}
