import {
  ALL_CHARACTER_GLB_IDS,
  CharacterGlbId,
  clearFailedCharacterGlbCache,
  loadCharacterGlbAsset,
  loadUnifiedCharacterTexture,
} from './characterGlbLoader';
import {
  clearFailedEnvGlbCache,
  loadLocalEnvironmentGlb,
  loadSharedEnvColormap,
} from './grandMarketArena';
import {
  getWorld1WeaponTemplate,
  loadCachedFbx,
  loadCachedGltf,
  UNIFIED_STAFF_GLTF,
  WORLD1_ACCENT_FILES,
  WORLD1_WEAPON_FILES,
} from './world1AssetRegistry';
import type { TycoonWeaponId } from './weaponCatalog';

export type AssetScopeId = 'world1_stage1' | 'grand_market' | 'world_map';

export type AssetLoadStatus = 'pending' | 'loading' | 'loaded' | 'failed';

export type AssetKind = 'glb' | 'texture' | 'material' | 'remote_optional';

export interface AssetTaskSpec {
  id: string;
  labelAr: string;
  labelEn: string;
  kind: AssetKind;
  required: boolean;
  /** Must resolve `true` ONLY after the asset is fully loaded AND prepared (never on request start). */
  load: () => Promise<boolean>;
  /** Optional cleanup hook invoked before retrying a failed asset. */
  resetOnRetry?: () => void;
}

export interface AssetTaskState {
  id: string;
  labelAr: string;
  labelEn: string;
  kind: AssetKind;
  required: boolean;
  status: AssetLoadStatus;
  error?: string;
}

export interface AssetLoadProgressSnapshot {
  scope: AssetScopeId;
  totalCount: number;
  loadedCount: number;
  failedCount: number;
  requiredTotal: number;
  requiredLoaded: number;
  requiredFailed: number;
  /** Strictly reflects real completed assets (0..1); never inflated by timer. */
  realProgress01: number;
  realPercent: number;
  allEssentialReady: boolean;
  hasEssentialError: boolean;
  activeLabelAr: string;
  activeLabelEn: string;
  failedAssets: AssetTaskState[];
  tasks: AssetTaskState[];
}

export interface LoadingGateEvaluation {
  canEnterGame: boolean;
  waitingForMinTime: boolean;
  waitingForAssets: boolean;
  hasError: boolean;
  remainingMinMs: number;
  /** Honest progress: never exceeds real asset progress while assets are still loading. */
  displayProgress01: number;
  displayPercent: number;
}

/** Mandatory minimum loading screen display duration (7 seconds). */
export const MIN_LOADING_SCREEN_MS = 7000;

/**
 * Pure gate evaluator enforcing BOTH:
 * 1) Real completion of all essential assets with zero essential failures
 * 2) Minimum display time (7 seconds for initial load; continues longer if assets are not yet ready)
 */
export function evaluateLoadingGate(params: {
  snapshot: AssetLoadProgressSnapshot;
  elapsedMs: number;
  minDurationMs?: number;
}): LoadingGateEvaluation {
  const minDurationMs = Math.max(0, params.minDurationMs ?? MIN_LOADING_SCREEN_MS);
  const elapsedMs = Math.max(0, params.elapsedMs);
  const { snapshot } = params;

  const hasError = snapshot.hasEssentialError;
  const waitingForAssets = !snapshot.allEssentialReady;
  const remainingMinMs = Math.max(0, minDurationMs - elapsedMs);
  const waitingForMinTime = !hasError && snapshot.allEssentialReady && remainingMinMs > 0;
  const canEnterGame = !hasError && snapshot.allEssentialReady && remainingMinMs <= 0;

  let displayProgress01 = snapshot.realProgress01;
  if (hasError) {
    displayProgress01 = snapshot.realProgress01;
  } else if (waitingForAssets) {
    // Strictly cap visual bar at real loaded ratio (max 0.99 until all essential assets finish)
    displayProgress01 = Math.min(0.99, snapshot.realProgress01);
  } else if (waitingForMinTime && minDurationMs > 0) {
    // All real assets loaded early: show smooth final preparation while respecting 7s floor
    const timeRatio = Math.min(1, elapsedMs / minDurationMs);
    displayProgress01 = Math.min(0.99, 0.72 + timeRatio * 0.27);
  } else {
    displayProgress01 = 1;
  }

  return {
    canEnterGame,
    waitingForMinTime,
    waitingForAssets,
    hasError,
    remainingMinMs,
    displayProgress01,
    displayPercent: Math.round(displayProgress01 * 100),
  };
}

/**
 * Essential World 1 (Stage 1) local character GLBs — intentionally excludes
 * Grand Market architecture and World 2 / Desert assets.
 */
export const WORLD1_ESSENTIAL_CHARACTER_GLBS: readonly CharacterGlbId[] = [
  'KnightCaptain',
  'Footman',
  'Scout',
  'Archer',
  'HeavyWarrior',
  'King',
] as const;

/** Essential Grand Market GLBs — loaded ONLY when entering/preloading the Grand Market. */
export const GRAND_MARKET_ESSENTIAL_ENV_GLBS: readonly string[] = [
  'fountain-round-detail.glb',
  'wall.glb',
  'building-sample-house-a.glb',
  'building-sample-house-b.glb',
  'building-sample-house-c.glb',
  'building-sample-tower-a.glb',
  'building-sample-tower-c.glb',
  'building-sample-tower-d.glb',
  'stall-red.glb',
  'stall-green.glb',
  'tent_detailedOpen.glb',
  'cart-high.glb',
  'lantern.glb',
  'banner-green.glb',
  'banner-red.glb',
  'chest.glb',
  'barrel.glb',
  'tree_oak.glb',
] as const;

/** Desert / World 2 preview GLBs — strictly isolated to the World Map diorama scope. */
export const WORLD_MAP_DESERT_PREVIEW_GLBS: readonly string[] = [
  'tree_palmTall.glb',
  'tree_palmBend.glb',
  'cactus_tall.glb',
  'cactus_short.glb',
  'statue_obelisk.glb',
  'statue_columnDamaged.glb',
] as const;

export function buildScopeAssetTasks(scope: AssetScopeId): AssetTaskSpec[] {
  if (scope === 'world1_stage1') {
    const tasks: AssetTaskSpec[] = [
      {
        id: 'tex:character_atlas',
        labelAr: 'خامة الشخصيات الأساسية',
        labelEn: 'Core Character Atlas Texture',
        kind: 'texture',
        required: true,
        load: async () => Boolean(await loadUnifiedCharacterTexture()),
        resetOnRetry: () => clearFailedCharacterGlbCache(),
      },
      {
        id: 'tex:env_colormap',
        labelAr: 'خامة البيئة والمباني',
        labelEn: 'Environment Colormap Texture',
        kind: 'texture',
        required: true,
        load: async () => Boolean(await loadSharedEnvColormap()),
        resetOnRetry: () => clearFailedEnvGlbCache(),
      },
    ];

    for (const charId of WORLD1_ESSENTIAL_CHARACTER_GLBS) {
      tasks.push({
        id: `glb:char:${charId}`,
        labelAr: `مجسم شخصية (${charId})`,
        labelEn: `Character Model (${charId})`,
        kind: 'glb',
        required: true,
        load: async () => Boolean(await loadCharacterGlbAsset(charId)),
        resetOnRetry: () => clearFailedCharacterGlbCache(charId),
      });
    }

    // Courtyard Grand Market entrance gate props (lightweight, part of Stage 1 courtyard)
    for (const gateGlb of ['pillar-stone.glb', 'banner-red.glb', 'lantern.glb'] as const) {
      tasks.push({
        id: `glb:env:${gateGlb}`,
        labelAr: `مجسم بوابة الساحة (${gateGlb})`,
        labelEn: `Courtyard Gate Prop (${gateGlb})`,
        kind: 'glb',
        required: true,
        load: async () => Boolean(await loadLocalEnvironmentGlb(gateGlb)),
        resetOnRetry: () => clearFailedEnvGlbCache(gateGlb),
      });
    }

    // Optional remote World 1 weapon/knight enhancements (non-blocking if offline; local GLBs guarantee no procedural fallback)
    tasks.push({
      id: 'remote:world1_player_knight',
      labelAr: 'درع اللاعب الملكي',
      labelEn: 'Royal Player Armor',
      kind: 'remote_optional',
      required: false,
      load: async () => {
        const [body, shoulders, helmet] = await Promise.all([
          loadCachedFbx(WORLD1_ACCENT_FILES.playerBody),
          loadCachedFbx(WORLD1_ACCENT_FILES.playerShoulders),
          loadCachedFbx(WORLD1_ACCENT_FILES.playerHelmet),
        ]);
        return Boolean(body || shoulders || helmet);
      },
    });

    tasks.push({
      id: 'remote:world1_staff_gltf',
      labelAr: 'مجسمات موظفي المتجر',
      labelEn: 'Shop Staff Models',
      kind: 'remote_optional',
      required: false,
      load: async () => Boolean(await loadCachedGltf(UNIFIED_STAFF_GLTF)),
    });

    for (const weaponId of Object.keys(WORLD1_WEAPON_FILES) as TycoonWeaponId[]) {
      tasks.push({
        id: `remote:weapon:${weaponId}`,
        labelAr: `مجسم سلاح (${weaponId})`,
        labelEn: `Weapon Model (${weaponId})`,
        kind: 'remote_optional',
        required: false,
        load: async () => Boolean(await getWorld1WeaponTemplate(weaponId)),
      });
    }

    return tasks;
  }

  if (scope === 'grand_market') {
    const tasks: AssetTaskSpec[] = [
      {
        id: 'tex:env_colormap',
        labelAr: 'خامة مباني السوق الكبير',
        labelEn: 'Grand Market Colormap',
        kind: 'texture',
        required: true,
        load: async () => Boolean(await loadSharedEnvColormap()),
        resetOnRetry: () => clearFailedEnvGlbCache(),
      },
      {
        id: 'tex:character_atlas',
        labelAr: 'خامة شخصيات المملكة',
        labelEn: 'Kingdom Character Atlas',
        kind: 'texture',
        required: true,
        load: async () => Boolean(await loadUnifiedCharacterTexture()),
        resetOnRetry: () => clearFailedCharacterGlbCache(),
      },
    ];

    for (const fileName of GRAND_MARKET_ESSENTIAL_ENV_GLBS) {
      tasks.push({
        id: `glb:gm:${fileName}`,
        labelAr: `مجسم السوق الكبير (${fileName})`,
        labelEn: `Grand Market Asset (${fileName})`,
        kind: 'glb',
        required: true,
        load: async () => Boolean(await loadLocalEnvironmentGlb(fileName)),
        resetOnRetry: () => clearFailedEnvGlbCache(fileName),
      });
    }

    for (const charId of ['King', 'HeavyWarrior', 'Archer', 'KnightCaptain'] as const) {
      tasks.push({
        id: `glb:char:${charId}`,
        labelAr: `شخصية السوق الكبير (${charId})`,
        labelEn: `Grand Market Character (${charId})`,
        kind: 'glb',
        required: true,
        load: async () => Boolean(await loadCharacterGlbAsset(charId)),
        resetOnRetry: () => clearFailedCharacterGlbCache(charId),
      });
    }

    return tasks;
  }

  // 'world_map' scope — loads World Map preview assets including Desert teaser ONLY when map opens
  const mapTasks: AssetTaskSpec[] = [
    {
      id: 'tex:env_colormap',
      labelAr: 'خامة خريطة العوالم',
      labelEn: 'World Map Colormap',
      kind: 'texture',
      required: true,
      load: async () => Boolean(await loadSharedEnvColormap()),
      resetOnRetry: () => clearFailedEnvGlbCache(),
    },
  ];
  for (const fileName of [
    'building-sample-house-a.glb',
    'building-sample-house-c.glb',
    'building-sample-tower-c.glb',
    'wall.glb',
    'windmill.glb',
    'bridge_stone.glb',
    ...WORLD_MAP_DESERT_PREVIEW_GLBS,
  ]) {
    mapTasks.push({
      id: `glb:map:${fileName}`,
      labelAr: `معلم الخريطة (${fileName})`,
      labelEn: `Map Landmark (${fileName})`,
      kind: 'glb',
      required: true,
      load: async () => Boolean(await loadLocalEnvironmentGlb(fileName)),
      resetOnRetry: () => clearFailedEnvGlbCache(fileName),
    });
  }
  return mapTasks;
}

type ProgressListener = (snapshot: AssetLoadProgressSnapshot) => void;

/**
 * Central Asset Loading Manager.
 * - Tracks real completion of GLBs, textures, and materials (never counts request start as loaded).
 * - Deduplicates scope runs while allowing targeted retry of failed essential assets.
 * - Keeps World 1, Grand Market, and World Map/Desert scopes cleanly separated.
 */
export class CentralAssetLoader {
  private readonly scope: AssetScopeId;
  private readonly specs: AssetTaskSpec[];
  private readonly states: Map<string, AssetTaskState> = new Map();
  private readonly listeners = new Set<ProgressListener>();
  private inFlightPromise: Promise<AssetLoadProgressSnapshot> | null = null;
  private materialPrepDone = false;

  constructor(scope: AssetScopeId, customSpecs?: AssetTaskSpec[]) {
    this.scope = scope;
    this.specs = customSpecs ?? buildScopeAssetTasks(scope);
    for (const spec of this.specs) {
      this.states.set(spec.id, {
        id: spec.id,
        labelAr: spec.labelAr,
        labelEn: spec.labelEn,
        kind: spec.kind,
        required: spec.required,
        status: 'pending',
      });
    }
  }

  public markMaterialsPrepared(): void {
    this.materialPrepDone = true;
    this.emit();
  }

  public isMaterialsPrepared(): boolean {
    return this.materialPrepDone;
  }

  public subscribe(listener: ProgressListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getSnapshot(): AssetLoadProgressSnapshot {
    const tasks = Array.from(this.states.values()).map((t) => ({ ...t }));
    const requiredTasks = tasks.filter((t) => t.required);
    const trackedForProgress = requiredTasks.length > 0 ? requiredTasks : tasks;

    const totalCount = trackedForProgress.length;
    const loadedCount = trackedForProgress.filter((t) => t.status === 'loaded').length;
    const failedCount = trackedForProgress.filter((t) => t.status === 'failed').length;

    const requiredTotal = requiredTasks.length;
    const requiredLoaded = requiredTasks.filter((t) => t.status === 'loaded').length;
    const requiredFailed = requiredTasks.filter((t) => t.status === 'failed').length;

    const realProgress01 = totalCount > 0 ? loadedCount / totalCount : 1;
    const failedAssets = requiredTasks.filter((t) => t.status === 'failed');
    const loadingTask =
      requiredTasks.find((t) => t.status === 'loading') ??
      requiredTasks.find((t) => t.status === 'pending') ??
      tasks.find((t) => t.status === 'loading');

    const allEssentialReady = requiredFailed === 0 && requiredLoaded === requiredTotal;

    const activeLabelAr =
      failedAssets.length > 0
        ? `تعذّر تحميل: ${failedAssets[0].labelAr}`
        : allEssentialReady
          ? 'تجهيز المشهد والمواد ثلاثية الأبعاد...'
          : loadingTask?.labelAr ?? 'جاري تحميل الأصول الأساسية...';

    const activeLabelEn =
      failedAssets.length > 0
        ? `Failed to load: ${failedAssets[0].labelEn}`
        : allEssentialReady
          ? 'Preparing 3D scene and materials...'
          : loadingTask?.labelEn ?? 'Loading essential assets...';

    return {
      scope: this.scope,
      totalCount,
      loadedCount,
      failedCount,
      requiredTotal,
      requiredLoaded,
      requiredFailed,
      realProgress01,
      realPercent: Math.round(realProgress01 * 100),
      allEssentialReady,
      hasEssentialError: requiredFailed > 0,
      activeLabelAr,
      activeLabelEn,
      failedAssets,
      tasks,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    for (const listener of this.listeners) {
      listener(snap);
    }
  }

  private async runTask(spec: AssetTaskSpec): Promise<void> {
    const entry = this.states.get(spec.id);
    if (!entry || entry.status === 'loaded') return;

    // Request starts -> status is 'loading' (NOT 'loaded'!)
    entry.status = 'loading';
    entry.error = undefined;
    this.emit();

    try {
      const ok = await spec.load();
      if (ok) {
        entry.status = 'loaded';
        entry.error = undefined;
      } else {
        entry.status = 'failed';
        entry.error = `Asset returned empty result (${spec.id})`;
      }
    } catch (err) {
      entry.status = 'failed';
      entry.error = err instanceof Error ? err.message : String(err);
    }
    this.emit();
  }

  /**
   * Loads all pending tasks in this scope concurrently (bounded concurrency to protect mobile memory).
   */
  public loadAll(maxConcurrency = 4): Promise<AssetLoadProgressSnapshot> {
    if (this.inFlightPromise) return this.inFlightPromise;

    const pendingSpecs = this.specs.filter((s) => {
      const st = this.states.get(s.id);
      return st && st.status === 'pending';
    });

    if (pendingSpecs.length === 0) {
      return Promise.resolve(this.getSnapshot());
    }

    const run = async (): Promise<AssetLoadProgressSnapshot> => {
      // Run required tasks first, then optional enhancements
      const ordered = [
        ...pendingSpecs.filter((s) => s.required),
        ...pendingSpecs.filter((s) => !s.required),
      ];
      let cursor = 0;
      const workerCount = Math.max(1, Math.min(maxConcurrency, ordered.length));
      const workers = Array.from({ length: workerCount }, async () => {
        while (cursor < ordered.length) {
          const spec = ordered[cursor++];
          await this.runTask(spec);
        }
      });
      await Promise.all(workers);
      return this.getSnapshot();
    };

    this.inFlightPromise = run().finally(() => {
      this.inFlightPromise = null;
    });
    return this.inFlightPromise;
  }

  /**
   * Resets ONLY failed tasks (invoking their cache clear hook) and retries loading them.
   */
  public retryFailed(maxConcurrency = 4): Promise<AssetLoadProgressSnapshot> {
    for (const spec of this.specs) {
      const st = this.states.get(spec.id);
      if (st && st.status === 'failed') {
        spec.resetOnRetry?.();
        st.status = 'pending';
        st.error = undefined;
      }
    }
    this.emit();
    return this.loadAll(maxConcurrency);
  }
}

/** Registry keeping one shared CentralAssetLoader instance per scope. */
const scopeLoaders = new Map<AssetScopeId, CentralAssetLoader>();

export function getScopeAssetLoader(scope: AssetScopeId): CentralAssetLoader {
  let loader = scopeLoaders.get(scope);
  if (!loader) {
    loader = new CentralAssetLoader(scope);
    scopeLoaders.set(scope, loader);
  }
  return loader;
}

export function resetAllScopeAssetLoadersForTests(): void {
  scopeLoaders.clear();
}

export { ALL_CHARACTER_GLB_IDS };
