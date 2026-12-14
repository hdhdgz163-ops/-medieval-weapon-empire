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

export type CharacterGlbClipName = 'idle' | 'walk' | 'run' | 'attack' | 'special' | 'pickup';

export interface UpperBodyBoneTargets {
  upperArmL?: THREE.Quaternion;
  lowerArmL?: THREE.Quaternion;
  upperArmR?: THREE.Quaternion;
  lowerArmR?: THREE.Quaternion;
}

export interface UpperBodyPoseRig {
  torso?: THREE.Object3D;
  head?: THREE.Object3D;
  upperArmL?: THREE.Object3D;
  lowerArmL?: THREE.Object3D;
  upperArmR?: THREE.Object3D;
  lowerArmR?: THREE.Object3D;
  /** Parent-to-root quaternions captured at bind pose for fast root-space overlays */
  torsoParentToRoot?: THREE.Quaternion;
  headParentToRoot?: THREE.Quaternion;
  upperArmLParentToRoot?: THREE.Quaternion;
  upperArmRParentToRoot?: THREE.Quaternion;
  /** Precomputed local bone target quaternions */
  carryPose: UpperBodyBoneTargets;
  reachPose: UpperBodyBoneTargets;
  holdRightPose: UpperBodyBoneTargets;
  /** Runtime smoothed blend weights (zero allocations per frame) */
  carryBlend: number;
  reachBlend: number;
  holdRightBlend: number;
  workBlend: number;
  torsoPitch: number;
  torsoRoll: number;
  headYaw: number;
}

export interface UpperBodyPoseParams {
  /** 0..1 two-arm carry cradle weight (used by staff carrying stacks in front) */
  carryWeight?: number;
  /** 0..1 forward reach/pickup/place weight */
  reachWeight?: number;
  /** 0..1 single right-arm weapon hold weight (used by customers) */
  holdRightWeight?: number;
  /** 0..1 active cashier/paying gesture weight */
  workWeight?: number;
  /** Desired torso forward/back pitch in radians (+ leans forward, - leans back) */
  torsoPitch?: number;
  /** Desired torso side roll/banking in radians */
  torsoRoll?: number;
  /** Desired head yaw in radians (browsing look-around) */
  headYaw?: number;
  /** Current walk cycle phase for subtle carry arm breathing/bob */
  walkCycle?: number;
  /** Elapsed clock seconds for idle/work gestures */
  elapsed?: number;
  /** True when the character is walking */
  isMoving?: boolean;
}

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
  upperBodyPose?: UpperBodyPoseRig;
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
        sharedAtlasPromise = null;
        resolve(null);
      },
    );
  });

  return sharedAtlasPromise;
}

export function clearFailedCharacterGlbCache(characterId?: CharacterGlbId): void {
  if (!sharedAtlasTexture) {
    sharedAtlasPromise = null;
  }
  if (characterId) {
    if (!assetCache.has(characterId)) {
      pendingLoads.delete(characterId);
    }
    return;
  }
  for (const id of ALL_CHARACTER_GLB_IDS) {
    if (!assetCache.has(id)) {
      pendingLoads.delete(id);
    }
  }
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
    .then(([gltf, atlasTex]) => {
      if (!gltf?.scene) {
        pendingLoads.delete(characterId);
        return null;
      }
      const clips = new Map<string, THREE.AnimationClip>();
      for (const clip of gltf.animations) {
        clips.set(clip.name.toLowerCase(), clip);
      }
      // Pre-prepare shared material for this character so first render has zero shader/material hiccup
      getSharedCharacterMaterial(characterId, atlasTex);
      const entry: CachedCharacterAsset = { gltf, clips };
      assetCache.set(characterId, entry);
      return entry;
    })
    .catch(() => {
      pendingLoads.delete(characterId);
      return null;
    });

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

export function hideProceduralBodyMeshes(rig: GlbAnimatedRig): void {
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

  // Hide procedural fallback silhouette immediately so it never flashes while GLB loads
  hideProceduralBodyMeshes(rig);

  const scaleMult = options?.scaleMultiplier ?? 1;

  void Promise.all([loadCharacterGlbAsset(characterId), loadUnifiedCharacterTexture()]).then(
    ([asset, atlasTex]) => {
      if (!asset || rig.glbModelKey !== characterId) return;

      if (rig.glbRoot) {
        rig.group.remove(rig.glbRoot);
        rig.glbRoot = undefined;
      }

      const clonedScene = SkeletonUtils.clone(asset.gltf.scene) as THREE.Group;
      clonedScene.userData.sharedAssetTemplate = true;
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

const _tmpRootQuat = new THREE.Quaternion();
const _tmpParentQuat = new THREE.Quaternion();
const _tmpRelInvQuat = new THREE.Quaternion();
const _tmpDeltaQuat = new THREE.Quaternion();
const _tmpLocalDelta = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler(0, 0, 0, 'XYZ');

function computeRootSpaceLocalDelta(
  parentToRoot: THREE.Quaternion,
  eulerX: number,
  eulerY: number,
  eulerZ: number,
  out: THREE.Quaternion,
): THREE.Quaternion {
  _tmpEuler.set(eulerX, eulerY, eulerZ, 'XYZ');
  _tmpDeltaQuat.setFromEuler(_tmpEuler);
  _tmpRelInvQuat.copy(parentToRoot).invert();
  return out.copy(parentToRoot).multiply(_tmpDeltaQuat).multiply(_tmpRelInvQuat);
}

function captureBoneTargetWithRootDelta(
  bone: THREE.Object3D | undefined,
  modelRoot: THREE.Object3D,
  eulerX: number,
  eulerY: number,
  eulerZ: number,
): THREE.Quaternion | undefined {
  if (!bone || !bone.parent) return undefined;
  modelRoot.updateMatrixWorld(true);
  modelRoot.getWorldQuaternion(_tmpRootQuat);
  bone.parent.getWorldQuaternion(_tmpParentQuat);
  const rel = _tmpParentQuat.clone().invert().multiply(_tmpRootQuat);
  const delta = computeRootSpaceLocalDelta(rel, eulerX, eulerY, eulerZ, new THREE.Quaternion());
  return delta.multiply(bone.quaternion);
}

function captureParentToRoot(
  bone: THREE.Object3D | undefined,
  modelRoot: THREE.Object3D,
): THREE.Quaternion | undefined {
  if (!bone || !bone.parent) return undefined;
  modelRoot.updateMatrixWorld(true);
  modelRoot.getWorldQuaternion(_tmpRootQuat);
  bone.parent.getWorldQuaternion(_tmpParentQuat);
  return _tmpParentQuat.clone().invert().multiply(_tmpRootQuat);
}

/**
 * Captures upper-body skeleton bones (Torso, Head, UpperArm/LowerArm L/R) once on model load
 * and precomputes root-space carry, pickup/place reach, and right-hand hold poses.
 * Legs/Hips are never modified, so walk/run clips stay 100% intact.
 */
export function captureUpperBodyPoseRig(modelRoot: THREE.Object3D): UpperBodyPoseRig {
  let torso: THREE.Object3D | undefined;
  let head: THREE.Object3D | undefined;
  let upperArmL: THREE.Object3D | undefined;
  let lowerArmL: THREE.Object3D | undefined;
  let upperArmR: THREE.Object3D | undefined;
  let lowerArmR: THREE.Object3D | undefined;

  modelRoot.traverse((o) => {
    const n = o.name || '';
    if (!n || /_end$/i.test(n)) return;
    if (!torso && /^(torso|chest|spine2?|upperbody)$/i.test(n)) torso = o;
    else if (!head && /^(head|neck)$/i.test(n)) head = o;
    else if (!upperArmL && /^(upperarm\.?l|arm\.?l|leftarm)$/i.test(n)) upperArmL = o;
    else if (!lowerArmL && /^(lowerarm\.?l|forearm\.?l|leftforearm)$/i.test(n)) lowerArmL = o;
    else if (!upperArmR && /^(upperarm\.?r|arm\.?r|rightarm)$/i.test(n)) upperArmR = o;
    else if (!lowerArmR && /^(lowerarm\.?r|forearm\.?r|rightforearm)$/i.test(n)) lowerArmR = o;
  });

  // Fallback loose matching if strict names weren't found
  if (!torso || !upperArmL || !upperArmR) {
    modelRoot.traverse((o) => {
      const n = o.name || '';
      if (!n || /_end$/i.test(n)) return;
      if (!torso && /torso|chest|spine/i.test(n)) torso = o;
      if (!head && /head/i.test(n)) head = o;
      if (!upperArmL && /upperarm.*l/i.test(n)) upperArmL = o;
      if (!lowerArmL && /lowerarm.*l/i.test(n)) lowerArmL = o;
      if (!upperArmR && /upperarm.*r/i.test(n)) upperArmR = o;
      if (!lowerArmR && /lowerarm.*r/i.test(n)) lowerArmR = o;
    });
  }

  modelRoot.updateMatrixWorld(true);

  const torsoParentToRoot = captureParentToRoot(torso, modelRoot);
  const headParentToRoot = captureParentToRoot(head, modelRoot);
  const upperArmLParentToRoot = captureParentToRoot(upperArmL, modelRoot);
  const upperArmRParentToRoot = captureParentToRoot(upperArmR, modelRoot);

  // Two-arm cradle carry pose (hands cleanly in front of chest supporting the weapon stack)
  const carryPose: UpperBodyBoneTargets = {
    upperArmL: captureBoneTargetWithRootDelta(upperArmL, modelRoot, -0.48, -0.18, -0.18),
    lowerArmL: captureBoneTargetWithRootDelta(lowerArmL, modelRoot, -0.78, -0.16, 0),
    upperArmR: captureBoneTargetWithRootDelta(upperArmR, modelRoot, -0.48, 0.18, 0.18),
    lowerArmR: captureBoneTargetWithRootDelta(lowerArmR, modelRoot, -0.78, 0.16, 0),
  };

  // Forward reach pose (picking up from factory tray or placing on display rack)
  const reachPose: UpperBodyBoneTargets = {
    upperArmL: captureBoneTargetWithRootDelta(upperArmL, modelRoot, -0.92, -0.1, -0.08),
    lowerArmL: captureBoneTargetWithRootDelta(lowerArmL, modelRoot, -0.26, -0.06, 0),
    upperArmR: captureBoneTargetWithRootDelta(upperArmR, modelRoot, -0.92, 0.1, 0.08),
    lowerArmR: captureBoneTargetWithRootDelta(lowerArmR, modelRoot, -0.26, 0.06, 0),
  };

  // Natural customer right-arm carry pose (left arm stays free to swing with walk clip)
  const holdRightPose: UpperBodyBoneTargets = {
    upperArmR: captureBoneTargetWithRootDelta(upperArmR, modelRoot, -0.34, 0.08, 0.12),
    lowerArmR: captureBoneTargetWithRootDelta(lowerArmR, modelRoot, -0.52, 0.06, 0),
  };

  return {
    torso,
    head,
    upperArmL,
    lowerArmL,
    upperArmR,
    lowerArmR,
    torsoParentToRoot,
    headParentToRoot,
    upperArmLParentToRoot,
    upperArmRParentToRoot,
    carryPose,
    reachPose,
    holdRightPose,
    carryBlend: 0,
    reachBlend: 0,
    holdRightBlend: 0,
    workBlend: 0,
    torsoPitch: 0,
    torsoRoll: 0,
    headYaw: 0,
  };
}

/** Smooth shortest-angle exponential yaw interpolation (prevents abrupt 90° snaps on turns). */
export function smoothYawAngle(
  current: number,
  target: number,
  rate: number,
  dt: number,
): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const alpha = 1 - Math.exp(-Math.max(0.1, rate) * Math.max(0, dt));
  return current + diff * alpha;
}

/**
 * Applies smooth upper-body carry/reach/hold/work bone poses AFTER mixer.update(dt).
 * Lower-body/leg bones are never altered so walking and running remain smooth and unbroken.
 */
export function applyUpperBodyPoseLayer(
  rig: GlbAnimatedRig,
  dt: number,
  params: UpperBodyPoseParams,
): void {
  const pose = rig.upperBodyPose;
  if (!pose) return;

  const safeDt = Math.max(0, Math.min(0.1, dt));
  const fastAlpha = 1 - Math.exp(-13 * safeDt);
  const smoothAlpha = 1 - Math.exp(-9 * safeDt);

  const targetCarry = Math.max(0, Math.min(1, params.carryWeight ?? 0));
  const targetReach = Math.max(0, Math.min(1, params.reachWeight ?? 0));
  const targetHoldR = Math.max(0, Math.min(1, params.holdRightWeight ?? 0));
  const targetWork = Math.max(0, Math.min(1, params.workWeight ?? 0));

  pose.carryBlend += (targetCarry - pose.carryBlend) * fastAlpha;
  pose.reachBlend += (targetReach - pose.reachBlend) * (1 - Math.exp(-18 * safeDt));
  pose.holdRightBlend += (targetHoldR - pose.holdRightBlend) * fastAlpha;
  pose.workBlend += (targetWork - pose.workBlend) * smoothAlpha;

  const desiredTorsoPitch =
    (params.torsoPitch ?? 0) +
    pose.reachBlend * 0.22 -
    pose.carryBlend * 0.05 +
    pose.workBlend * (0.06 + Math.sin((params.elapsed ?? 0) * 6.5) * 0.045);
  const desiredTorsoRoll = params.torsoRoll ?? 0;
  const desiredHeadYaw = params.headYaw ?? 0;

  pose.torsoPitch += (desiredTorsoPitch - pose.torsoPitch) * smoothAlpha;
  pose.torsoRoll += (desiredTorsoRoll - pose.torsoRoll) * smoothAlpha;
  pose.headYaw += (desiredHeadYaw - pose.headYaw) * smoothAlpha;

  const walkCycle = params.walkCycle ?? 0;
  const elapsed = params.elapsed ?? 0;
  const strideBob = params.isMoving ? Math.sin(walkCycle * 2) * 0.045 : Math.sin(elapsed * 2.4) * 0.018;

  // 1. Two-arm carry cradle (smoothly blended over walk/idle arm swing)
  if (pose.carryBlend > 0.005) {
    const w = pose.carryBlend;
    if (pose.upperArmL && pose.carryPose.upperArmL) {
      pose.upperArmL.quaternion.slerp(pose.carryPose.upperArmL, w);
    }
    if (pose.lowerArmL && pose.carryPose.lowerArmL) {
      pose.lowerArmL.quaternion.slerp(pose.carryPose.lowerArmL, w);
    }
    if (pose.upperArmR && pose.carryPose.upperArmR) {
      pose.upperArmR.quaternion.slerp(pose.carryPose.upperArmR, w);
    }
    if (pose.lowerArmR && pose.carryPose.lowerArmR) {
      pose.lowerArmR.quaternion.slerp(pose.carryPose.lowerArmR, w);
    }
    // Gentle organic carry arm bounce synced to footsteps
    if (pose.upperArmL && pose.upperArmLParentToRoot) {
      computeRootSpaceLocalDelta(pose.upperArmLParentToRoot, strideBob * w, 0, 0, _tmpLocalDelta);
      pose.upperArmL.quaternion.premultiply(_tmpLocalDelta);
    }
    if (pose.upperArmR && pose.upperArmRParentToRoot) {
      computeRootSpaceLocalDelta(pose.upperArmRParentToRoot, strideBob * w, 0, 0, _tmpLocalDelta);
      pose.upperArmR.quaternion.premultiply(_tmpLocalDelta);
    }
  }

  // 2. Customer single right-arm weapon hold
  if (pose.holdRightBlend > 0.005) {
    const w = pose.holdRightBlend * (1 - pose.carryBlend * 0.7);
    if (w > 0.005) {
      if (pose.upperArmR && pose.holdRightPose.upperArmR) {
        pose.upperArmR.quaternion.slerp(pose.holdRightPose.upperArmR, w);
      }
      if (pose.lowerArmR && pose.holdRightPose.lowerArmR) {
        pose.lowerArmR.quaternion.slerp(pose.holdRightPose.lowerArmR, w);
      }
    }
  }

  // 3. Pickup / Place forward reach overlay (layered cleanly on arms)
  if (pose.reachBlend > 0.005) {
    const w = pose.reachBlend;
    if (pose.upperArmL && pose.reachPose.upperArmL) {
      pose.upperArmL.quaternion.slerp(pose.reachPose.upperArmL, w * 0.92);
    }
    if (pose.lowerArmL && pose.reachPose.lowerArmL) {
      pose.lowerArmL.quaternion.slerp(pose.reachPose.lowerArmL, w * 0.88);
    }
    if (pose.upperArmR && pose.reachPose.upperArmR) {
      pose.upperArmR.quaternion.slerp(pose.reachPose.upperArmR, w * 0.92);
    }
    if (pose.lowerArmR && pose.reachPose.lowerArmR) {
      pose.lowerArmR.quaternion.slerp(pose.reachPose.lowerArmR, w * 0.88);
    }
  }

  // 4. Active Cashier / Paying subtle rhythmic hand gesture
  if (pose.workBlend > 0.005 && pose.upperArmR && pose.upperArmRParentToRoot) {
    const w = pose.workBlend * (1 - pose.reachBlend);
    if (w > 0.005) {
      const gesturePitch = (-0.42 + Math.sin(elapsed * 7.5) * 0.16) * w;
      const gestureYaw = Math.cos(elapsed * 5.2) * 0.12 * w;
      computeRootSpaceLocalDelta(pose.upperArmRParentToRoot, gesturePitch, gestureYaw, 0, _tmpLocalDelta);
      pose.upperArmR.quaternion.premultiply(_tmpLocalDelta);
    }
  }

  // 5. Torso pitch & turn-banking roll overlay
  if (
    pose.torso &&
    pose.torsoParentToRoot &&
    (Math.abs(pose.torsoPitch) > 0.003 || Math.abs(pose.torsoRoll) > 0.003)
  ) {
    computeRootSpaceLocalDelta(
      pose.torsoParentToRoot,
      pose.torsoPitch,
      0,
      pose.torsoRoll,
      _tmpLocalDelta,
    );
    pose.torso.quaternion.premultiply(_tmpLocalDelta);
  }

  // 6. Subtle head look-around (e.g., customer browsing a weapon rack)
  if (pose.head && pose.headParentToRoot && Math.abs(pose.headYaw) > 0.003) {
    computeRootSpaceLocalDelta(pose.headParentToRoot, 0, pose.headYaw, 0, _tmpLocalDelta);
    pose.head.quaternion.premultiply(_tmpLocalDelta);
  }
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
    : targetClip === 'pickup' && rig.glbActions.special
      ? 'special'
      : rig.glbActions.walk && (targetClip === 'run' || targetClip === 'walk')
        ? 'walk'
        : 'idle';

  const clampedScale = Math.max(0.55, Math.min(1.85, timeScale));
  const fadeSec = resolvedClip === 'pickup' ? 0.1 : 0.16;

  if (rig.activeGlbClip !== resolvedClip) {
    const prevAction = rig.activeGlbClip ? rig.glbActions[rig.activeGlbClip] : undefined;
    const nextAction = rig.glbActions[resolvedClip];
    if (nextAction) {
      nextAction.reset();
      nextAction.setEffectiveWeight(1);
      nextAction.setEffectiveTimeScale(clampedScale);
      nextAction.play();
      if (prevAction && prevAction !== nextAction) {
        prevAction.crossFadeTo(nextAction, fadeSec, false);
      }
      rig.activeGlbClip = resolvedClip;
    }
  } else {
    const currentAction = rig.glbActions[resolvedClip];
    if (currentAction) {
      currentAction.setEffectiveTimeScale(clampedScale);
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
    targetClip === 'walk' || targetClip === 'run'
      ? Math.max(0.65, Math.min(1.55, walkSpeedMultiplier * 1.02))
      : targetClip === 'pickup'
        ? 1.55
        : targetClip === 'attack'
          ? Math.max(0.9, Math.min(1.6, walkSpeedMultiplier))
          : 1;
  return updateCharacterGlbClip(rig, dt, targetClip, scale);
}
