import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import type { CharacterRig, StaffRig } from './models';
import type { SpecialCustomerArchetype, StaffRole } from './types';

export type CharacterGlbId =
  | 'King'
  | 'KnightCaptain'
  | 'HeavyWarrior'
  | 'Footman'
  | 'Archer'
  | 'Scout'
  | 'Peasant'
  | 'Priestess';

export type CharacterGlbClipName = 'idle' | 'walk' | 'run' | 'attack' | 'special';

export interface GlbAnimatedRig {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  body: THREE.Group;
  carryMount: THREE.Group;
  glbModelKey?: CharacterGlbId;
  glbRoot?: THREE.Group;
  mixer?: THREE.AnimationMixer;
  glbActions?: Partial<Record<CharacterGlbClipName, THREE.AnimationAction>>;
  activeGlbClip?: CharacterGlbClipName;
}

/**
 * Regular Customer Character Pool:
 * Strictly excludes the Player-exclusive `KnightCaptain`, the VIP-exclusive `King`,
 * and the Staff-reserved `Scout` so customers never share the Player's or workers' silhouette.
 */
export const REGULAR_CUSTOMER_GLB_POOL: readonly CharacterGlbId[] = [
  'Footman',
  'Archer',
  'HeavyWarrior',
  'Priestess',
  'Peasant',
] as const;

export const ALL_CHARACTER_GLB_IDS: readonly CharacterGlbId[] = [
  'King',
  'KnightCaptain',
  'HeavyWarrior',
  'Footman',
  'Archer',
  'Scout',
  'Peasant',
  'Priestess',
] as const;

export const VIP_CUSTOMER_GLB_ID: CharacterGlbId = 'King';

/**
 * Dedicated 3D GLB character mapping for blacksmiths (Player-exclusive KnightCaptain is never reused):
 */
export const BLACKSMITH_GLB_BY_ID: Record<0 | 1 | 2, CharacterGlbId> = {
  0: 'HeavyWarrior',
  1: 'Footman',
  2: 'Peasant',
};

export const STAFF_ROLE_GLB_MAP: Record<StaffRole, CharacterGlbId> = {
  cashier: 'Footman',
  stocker: 'Scout',
  producer: 'Scout',
};

export const PLAYER_CHARACTER_GLB_ID: CharacterGlbId = 'KnightCaptain';
export const PLAYER_GLB_SCALE_MULTIPLIER = 1.12;

export const CHARACTER_GLB_FILE_PATHS: Record<CharacterGlbId, string> = {
  King: '/assets/aistudio/King.glb',
  KnightCaptain: '/assets/aistudio/KnightCaptain.glb',
  HeavyWarrior: '/assets/aistudio/HeavyWarrior.glb',
  Footman: '/assets/aistudio/Footman.glb',
  Archer: '/assets/aistudio/Archer.glb',
  Scout: '/assets/aistudio/Scout.glb',
  Peasant: '/assets/aistudio/Peasant.glb',
  Priestess: '/assets/aistudio/Priestess.glb',
};

export const CHARACTER_UNIFIED_TEXTURE_PATH = '/assets/aistudio/Texture001.png';

/**
 * Skinned bind-pose measurements across all 8 uploaded Gobkit GLBs:
 * - Every character shares the same head bone world height (`0.0692` units)
 *   and foot bottom `minY` (`-0.00036` to `-0.00086` units).
 * - Scaling uniformly by `UNIFIED_REGULAR_GLB_SCALE = 8.4` yields a natural
 *   character body height of `~1.30 - 1.48` meters (matching the shop counters,
 *   weapon racks, and doorways), while `King.glb` uses `UNIFIED_VIP_KING_GLB_SCALE = 8.9`
 *   for a commanding royal presence (`~1.55` meters to crown tip).
 */
export const UNIFIED_REGULAR_GLB_SCALE = 8.4;
export const UNIFIED_VIP_KING_GLB_SCALE = 8.9;
export const SHOP_FLOOR_SURFACE_Y = 0.03;

export const CHARACTER_BIND_MIN_Y: Record<CharacterGlbId, number> = {
  King: -0.00036,
  KnightCaptain: -0.00086,
  HeavyWarrior: -0.00074,
  Footman: -0.00074,
  Archer: -0.00074,
  Scout: -0.00074,
  Peasant: -0.00066,
  Priestess: -0.00069,
};

export function pickRegularCustomerGlbId(variantIndex: number): CharacterGlbId {
  const safeIndex = Math.abs(Math.floor(variantIndex)) % REGULAR_CUSTOMER_GLB_POOL.length;
  return REGULAR_CUSTOMER_GLB_POOL[safeIndex];
}

export function pickSpecialCustomerGlbId(archetype: SpecialCustomerArchetype): CharacterGlbId {
  switch (archetype) {
    case 'warrior':
      return 'HeavyWarrior';
    case 'traveler':
      return 'Archer';
    case 'merchant':
    default:
      return 'Priestess';
  }
}

export function getBlacksmithGlbId(smithId: 0 | 1 | 2): CharacterGlbId {
  return BLACKSMITH_GLB_BY_ID[smithId] ?? 'HeavyWarrior';
}

export function getStaffRoleGlbId(role: StaffRole): CharacterGlbId {
  return STAFF_ROLE_GLB_MAP[role];
}

export function computeNormalizedCharacterPlacement(
  characterId: CharacterGlbId,
  floorY: number = SHOP_FLOOR_SURFACE_Y,
  scaleMultiplier: number = 1,
): { scale: number; positionY: number } {
  const baseScale =
    characterId === VIP_CUSTOMER_GLB_ID ? UNIFIED_VIP_KING_GLB_SCALE : UNIFIED_REGULAR_GLB_SCALE;
  const scale = baseScale * scaleMultiplier;
  const minY = CHARACTER_BIND_MIN_Y[characterId] ?? -0.0007;
  // Offset Y so the lowest vertex of the character's boots sits flush on floorY (no floating or sinking)
  const positionY = floorY - minY * scale;
  return { scale, positionY };
}

interface CachedCharacterAsset {
  gltf: GLTF;
  clips: Map<string, THREE.AnimationClip>;
}

const assetCache = new Map<CharacterGlbId, CachedCharacterAsset>();
const pendingLoads = new Map<CharacterGlbId, Promise<CachedCharacterAsset | null>>();
let sharedAtlasTexture: THREE.Texture | null = null;
let sharedAtlasPromise: Promise<THREE.Texture | null> | null = null;
const sharedMaterialByCharacter = new Map<CharacterGlbId, THREE.MeshStandardMaterial>();

function canUseBrowserLoaders(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

export function loadUnifiedCharacterTexture(): Promise<THREE.Texture | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  if (sharedAtlasTexture) return Promise.resolve(sharedAtlasTexture);
  if (sharedAtlasPromise) return sharedAtlasPromise;

  const loader = new THREE.TextureLoader();
  sharedAtlasPromise = new Promise((resolve) => {
    loader.load(
      CHARACTER_UNIFIED_TEXTURE_PATH,
      (tex) => {
        // glTF UV convention requires flipY = false and SRGBColorSpace for color maps
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestMipmapLinearFilter;
        tex.needsUpdate = true;
        sharedAtlasTexture = tex;
        resolve(tex);
      },
      undefined,
      () => {
        resolve(null);
      },
    );
  });

  return sharedAtlasPromise;
}

export function loadCharacterGlbAsset(
  characterId: CharacterGlbId,
): Promise<CachedCharacterAsset | null> {
  if (!canUseBrowserLoaders()) return Promise.resolve(null);
  const existing = assetCache.get(characterId);
  if (existing) return Promise.resolve(existing);
  const inFlight = pendingLoads.get(characterId);
  if (inFlight) return inFlight;

  const loader = new GLTFLoader();
  const primaryPath = CHARACTER_GLB_FILE_PATHS[characterId];
  const fallbackPath =
    characterId === 'Peasant' ? '/assets/aistudio/PeasantMilitia.glb' : primaryPath;

  const loadFromUrl = (url: string): Promise<GLTF> =>
    new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });

  const promise = Promise.all([
    loadFromUrl(primaryPath).catch(() =>
      fallbackPath !== primaryPath ? loadFromUrl(fallbackPath) : Promise.reject(),
    ),
    loadUnifiedCharacterTexture(),
  ])
    .then(([gltf]) => {
      const clips = new Map<string, THREE.AnimationClip>();
      for (const clip of gltf.animations) {
        clips.set(clip.name.toLowerCase(), clip);
      }
      const entry: CachedCharacterAsset = { gltf, clips };
      assetCache.set(characterId, entry);
      return entry;
    })
    .catch(() => null);

  pendingLoads.set(characterId, promise);
  return promise;
}

export function preloadAllCharacterGlbAssets(): void {
  if (!canUseBrowserLoaders()) return;
  void loadUnifiedCharacterTexture();
  for (const id of ALL_CHARACTER_GLB_IDS) {
    void loadCharacterGlbAsset(id);
  }
}

function getSharedCharacterMaterial(
  characterId: CharacterGlbId,
  texToUse: THREE.Texture | null,
): THREE.MeshStandardMaterial {
  const cached = sharedMaterialByCharacter.get(characterId);
  if (cached) {
    if (texToUse && cached.map !== texToUse) {
      cached.map = texToUse;
      cached.needsUpdate = true;
    }
    return cached;
  }
  const mat = new THREE.MeshStandardMaterial({
    map: texToUse,
    roughness: characterId === 'King' ? 0.45 : characterId === 'HeavyWarrior' || characterId === 'KnightCaptain' ? 0.56 : 0.68,
    metalness: characterId === 'King' ? 0.22 : characterId === 'HeavyWarrior' || characterId === 'KnightCaptain' ? 0.16 : 0.08,
  });
  sharedMaterialByCharacter.set(characterId, mat);
  return mat;
}

function hideProceduralBodyMeshes(rig: GlbAnimatedRig): void {
  rig.leftLeg.visible = false;
  rig.rightLeg.visible = false;
  for (const child of rig.body.children) {
    if (child === rig.carryMount) {
      // Keep carryMount visible so carried weapons on customers, stocker, and player render cleanly
      child.visible = true;
    } else if (child === rig.rightArm) {
      // Hide procedural sleeve/hand meshes on rightArm while keeping carryMount if parented there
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

export function attachCharacterGlbToRig(
  rig: CharacterRig | StaffRig,
  characterId: CharacterGlbId,
  options?: { scaleMultiplier?: number },
): void {
  rig.glbModelKey = characterId;
  if (!canUseBrowserLoaders()) return;

  const scaleMult = options?.scaleMultiplier ?? 1;

  void Promise.all([loadCharacterGlbAsset(characterId), loadUnifiedCharacterTexture()]).then(
    ([asset, atlasTex]) => {
      if (!asset || rig.glbModelKey !== characterId) return;

      if (rig.glbRoot) {
        rig.group.remove(rig.glbRoot);
        rig.glbRoot = undefined;
      }

      const clonedScene = SkeletonUtils.clone(asset.gltf.scene) as THREE.Group;
      const { scale, positionY } = computeNormalizedCharacterPlacement(
        characterId,
        SHOP_FLOOR_SURFACE_Y,
        scaleMult,
      );
      clonedScene.scale.setScalar(scale);
      clonedScene.position.set(0, positionY, 0);

      clonedScene.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;

        const prevMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const stdMat = prevMat as THREE.MeshStandardMaterial | undefined;
        const texToUse = atlasTex ?? stdMat?.map ?? null;
        if (texToUse) {
          texToUse.flipY = false;
          texToUse.colorSpace = THREE.SRGBColorSpace;
        }

        mesh.material = getSharedCharacterMaterial(characterId, texToUse);
      });

      rig.group.add(clonedScene);
      rig.glbRoot = clonedScene;
      hideProceduralBodyMeshes(rig);

      const mixer = new THREE.AnimationMixer(clonedScene);
      rig.mixer = mixer;
      const idleClip = asset.clips.get('idle');
      const walkClip = asset.clips.get('walk');
      const runClip = asset.clips.get('run');
      const attackClip = asset.clips.get('attack');
      const specialClip = asset.clips.get('special');

      const actions: NonNullable<GlbAnimatedRig['glbActions']> = {};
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
      if (attackClip) {
        actions.attack = mixer.clipAction(attackClip);
      }
      if (specialClip) {
        actions.special = mixer.clipAction(specialClip);
      }

      rig.glbActions = actions;
      rig.activeGlbClip = 'idle';
    },
  );
}

export function updateCharacterGlbClip(
  rig: GlbAnimatedRig,
  dt: number,
  targetClip: CharacterGlbClipName,
  timeScale: number = 1,
): boolean {
  if (!rig.mixer || !rig.glbActions) return false;

  const resolvedClip: CharacterGlbClipName = rig.glbActions[targetClip]
    ? targetClip
    : rig.glbActions.walk && (targetClip === 'run' || targetClip === 'walk')
      ? 'walk'
      : 'idle';

  if (rig.activeGlbClip !== resolvedClip) {
    const prevAction = rig.activeGlbClip ? rig.glbActions[rig.activeGlbClip] : undefined;
    const nextAction = rig.glbActions[resolvedClip];
    if (nextAction) {
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      nextAction.setEffectiveTimeScale(Math.max(0.65, Math.min(1.85, timeScale)));
      nextAction.play();
      if (prevAction && prevAction !== nextAction) {
        prevAction.crossFadeTo(nextAction, 0.18, false);
      }
      rig.activeGlbClip = resolvedClip;
    }
  } else {
    const currentAction = rig.glbActions[resolvedClip];
    if (currentAction) {
      currentAction.setEffectiveTimeScale(Math.max(0.65, Math.min(1.85, timeScale)));
    }
  }

  rig.mixer.update(dt);
  return true;
}

export function updateCharacterGlbAnimation(
  rig: GlbAnimatedRig,
  dt: number,
  isMoving: boolean,
  walkSpeedMultiplier: number = 1,
  overrideClip?: CharacterGlbClipName,
): boolean {
  const targetClip: CharacterGlbClipName =
    overrideClip ?? (isMoving ? 'walk' : 'idle');
  const scale =
    targetClip === 'walk'
      ? Math.max(0.85, Math.min(1.45, walkSpeedMultiplier * 1.08))
      : targetClip === 'attack'
        ? Math.max(0.9, Math.min(1.6, walkSpeedMultiplier))
        : 1;
  return updateCharacterGlbClip(rig, dt, targetClip, scale);
}
