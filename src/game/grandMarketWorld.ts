import type { Point2D } from './pathfinding';

export type MarketShopId =
  | 'market_shop_1'
  | 'market_shop_2'
  | 'market_shop_3'
  | (string & {});

export type MarketFactoryId =
  | 'gm_steel_greatsword'
  | 'gm_royal_crossbow'
  | 'gm_dragon_halberd'
  | (string & {});

export interface MarketFactoryBlueprint {
  id: MarketFactoryId;
  nameAr: string;
  nameEn: string;
  buildCost: number;
  baseUpgradeCost: number;
  baseProductionSeconds: number;
  baseUnitPrice: number;
  baseBufferCapacity: number;
  /** Offset relative to parent shop plot center */
  localOffset: Point2D;
  visualWeaponId: 'ironSword' | 'royalBow' | 'battleAxe' | 'arcaneStaff' | 'knightShield';
}

export interface MarketShopBlueprint {
  id: MarketShopId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
  unlockedByDefault: boolean;
  unlockCost: number;
  /** Center of the shop building in Grand Market local coordinates */
  plotPosition: Point2D;
  /** Facing yaw in radians */
  rotY: number;
  /** Clear player entry trigger point */
  entryPoint: Point2D;
  /** Clear player exit/return-to-street point */
  exitPoint: Point2D;
  /** Ideal camera target for showcasing this shop */
  showcaseTarget: Point2D;
  /** GLB asset used for the shop facade */
  buildingGlb: string;
  /** Initial factory slots belonging strictly to this shop */
  factories: readonly MarketFactoryBlueprint[];
}

export interface MarketFactoryState {
  id: MarketFactoryId;
  built: boolean;
  level: number; // 1..5
  readyCount: number;
  elapsed: number;
}

export interface MarketShopUpgradesState {
  displayCapacityLevel: number; // 1..5
  craftSpeedLevel: number; // 1..5
  merchantLevel: number; // 1..5
}

export interface MarketShopEconomyState {
  marketGold: number;
  totalRevenue: number;
  itemsSold: number;
}

/**
 * Fully independent state for a single modular shop inside the Grand Market.
 * Kept strictly isolated from Stage 1 workshop state and other Grand Market shops.
 */
export interface MarketShopState {
  id: MarketShopId;
  unlocked: boolean;
  factories: Record<string, MarketFactoryState>;
  upgrades: MarketShopUpgradesState;
  inventory: Record<string, number>;
  economy: MarketShopEconomyState;
  entryPoint: Point2D;
  exitPoint: Point2D;
}

export interface GrandMarketWorldState {
  version: number;
  /** Persisted once-only flag so the intro cinematic never repeats after reload or re-entry */
  introCinematicSeen: boolean;
  /** Guiding mission «اذهب إلى المتجر» active after cinematic until player reaches Shop #1 */
  goToShopQuestActive: boolean;
  goToShopQuestCompleted: boolean;
  /** Active shop ID currently opened or visited inside the Grand Market */
  activeShopId: MarketShopId | null;
  /** Modular shop registry keyed by independent shop ID */
  shops: Record<string, MarketShopState>;
}

export const GRAND_MARKET_WORLD_SCHEMA_VERSION = 1;

/** Middle of the Grand Market royal street where the player spawns on first arrival */
export const GRAND_MARKET_STREET_SPAWN_LOCAL = {
  x: 0,
  z: 6.2,
  rotY: Math.PI,
} as const;

/**
 * Modular Shop Blueprints for the Grand Market.
 * - `market_shop_1` starts unlocked with EXACTLY 3 factories.
 * - `market_shop_2` and `market_shop_3` are modular future plots that can be
 *   unlocked or extended via `registerModularMarketShop` without rebuilding the map.
 */
export const SHOP1_FACTORY_BLUEPRINTS: readonly MarketFactoryBlueprint[] = [
  {
    id: 'gm_steel_greatsword',
    nameAr: 'مصنع السيف الملكي العظيم',
    nameEn: 'Royal Greatsword Forge',
    buildCost: 0, // Built & ready as starter factory #1 inside Shop 1
    baseUpgradeCost: 450,
    baseProductionSeconds: 4.5,
    baseUnitPrice: 140,
    baseBufferCapacity: 6,
    localOffset: { x: -2.1, z: -1.4 },
    visualWeaponId: 'ironSword',
  },
  {
    id: 'gm_royal_crossbow',
    nameAr: 'مصنع النشّاب الملكي',
    nameEn: 'Royal Crossbow Works',
    buildCost: 600,
    baseUpgradeCost: 750,
    baseProductionSeconds: 5.5,
    baseUnitPrice: 210,
    baseBufferCapacity: 6,
    localOffset: { x: 0, z: -1.6 },
    visualWeaponId: 'royalBow',
  },
  {
    id: 'gm_dragon_halberd',
    nameAr: 'مصنع الرمح الذهبي',
    nameEn: 'Golden Halberd Foundry',
    buildCost: 1200,
    baseUpgradeCost: 1250,
    baseProductionSeconds: 6.5,
    baseUnitPrice: 320,
    baseBufferCapacity: 6,
    localOffset: { x: 2.1, z: -1.4 },
    visualWeaponId: 'battleAxe',
  },
] as const;

export const GRAND_MARKET_SHOP_BLUEPRINTS: readonly MarketShopBlueprint[] = [
  {
    id: 'market_shop_1',
    nameAr: 'متجر التاج الملكي',
    nameEn: 'Royal Crown Armory',
    subtitleAr: 'المتجر الأول في السوق الكبير — ٣ مصانع ملكية',
    subtitleEn: 'First Grand Market Shop — 3 Royal Factories',
    unlockedByDefault: true,
    unlockCost: 0,
    plotPosition: { x: -7.4, z: -4.2 },
    rotY: Math.PI * 0.25,
    entryPoint: { x: -5.3, z: -2.2 },
    exitPoint: { x: -3.2, z: -0.6 },
    showcaseTarget: { x: -6.8, z: -3.6 },
    buildingGlb: 'building-sample-house-a.glb',
    factories: SHOP1_FACTORY_BLUEPRINTS,
  },
  {
    id: 'market_shop_2',
    nameAr: 'دار الدروع الملكية',
    nameEn: 'Royal Armor Guild',
    subtitleAr: 'قطعة متجر قابلة للفتح — جناح الدروع الشرقية',
    subtitleEn: 'Unlockable Modular Shop — East Armor Wing',
    unlockedByDefault: false,
    unlockCost: 25000,
    plotPosition: { x: 7.4, z: -4.2 },
    rotY: -Math.PI * 0.25,
    entryPoint: { x: 5.3, z: -2.2 },
    exitPoint: { x: 3.2, z: -0.6 },
    showcaseTarget: { x: 6.8, z: -3.6 },
    buildingGlb: 'building-sample-house-b.glb',
    factories: [
      {
        id: 'gm_aegis_shield',
        nameAr: 'مصنع درع الإيجيس',
        nameEn: 'Aegis Shield Forge',
        buildCost: 1800,
        baseUpgradeCost: 1600,
        baseProductionSeconds: 6.0,
        baseUnitPrice: 420,
        baseBufferCapacity: 6,
        localOffset: { x: 0, z: -1.4 },
        visualWeaponId: 'knightShield',
      },
    ],
  },
  {
    id: 'market_shop_3',
    nameAr: 'قاعة الآثار المسحورة',
    nameEn: 'Enchanted Relics Hall',
    subtitleAr: 'قطعة متجر مستقبلية — صولجانات وأسلحة أسطورية',
    subtitleEn: 'Future Modular Shop — Legendary Relics',
    unlockedByDefault: false,
    unlockCost: 60000,
    plotPosition: { x: 7.4, z: 3.6 },
    rotY: -Math.PI * 0.75,
    entryPoint: { x: 5.3, z: 2.2 },
    exitPoint: { x: 3.2, z: 1.4 },
    showcaseTarget: { x: 6.8, z: 3.2 },
    buildingGlb: 'building-sample-house-c.glb',
    factories: [
      {
        id: 'gm_astral_staff',
        nameAr: 'مصنع الصولجان النجمي',
        nameEn: 'Astral Staff Sanctum',
        buildCost: 3500,
        baseUpgradeCost: 2800,
        baseProductionSeconds: 7.0,
        baseUnitPrice: 680,
        baseBufferCapacity: 6,
        localOffset: { x: 0, z: -1.4 },
        visualWeaponId: 'arcaneStaff',
      },
    ],
  },
] as const;

export function getMarketShopBlueprint(
  shopId: MarketShopId,
  extraBlueprints: readonly MarketShopBlueprint[] = [],
): MarketShopBlueprint | undefined {
  return (
    GRAND_MARKET_SHOP_BLUEPRINTS.find((b) => b.id === shopId) ??
    extraBlueprints.find((b) => b.id === shopId)
  );
}

export function createInitialMarketShopState(blueprint: MarketShopBlueprint): MarketShopState {
  const factories: Record<string, MarketFactoryState> = {};
  const inventory: Record<string, number> = {};
  for (const f of blueprint.factories) {
    factories[f.id] = {
      id: f.id,
      built: blueprint.unlockedByDefault && f.buildCost === 0,
      level: 1,
      readyCount: 0,
      elapsed: 0,
    };
    inventory[f.id] = 0;
  }

  return {
    id: blueprint.id,
    unlocked: blueprint.unlockedByDefault,
    factories,
    upgrades: {
      displayCapacityLevel: 1,
      craftSpeedLevel: 1,
      merchantLevel: 1,
    },
    inventory,
    economy: {
      marketGold: 0,
      totalRevenue: 0,
      itemsSold: 0,
    },
    entryPoint: { ...blueprint.entryPoint },
    exitPoint: { ...blueprint.exitPoint },
  };
}

export function createInitialGrandMarketWorldState(): GrandMarketWorldState {
  const shops: Record<string, MarketShopState> = {};
  for (const bp of GRAND_MARKET_SHOP_BLUEPRINTS) {
    shops[bp.id] = createInitialMarketShopState(bp);
  }
  return {
    version: GRAND_MARKET_WORLD_SCHEMA_VERSION,
    introCinematicSeen: false,
    goToShopQuestActive: false,
    goToShopQuestCompleted: false,
    activeShopId: null,
    shops,
  };
}

/**
 * Safely migrates and normalizes `GrandMarketWorldState` from legacy or partial saves
 * without resetting unlocked shops, factories, inventory, or market earnings.
 */
export function sanitizeGrandMarketWorldState(raw?: Partial<GrandMarketWorldState>): GrandMarketWorldState {
  const defaults = createInitialGrandMarketWorldState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const sanitizedShops: Record<string, MarketShopState> = {};
  const rawShops = raw.shops && typeof raw.shops === 'object' ? raw.shops : {};

  // First merge all known blueprints while preserving saved shop progress
  for (const bp of GRAND_MARKET_SHOP_BLUEPRINTS) {
    const base = createInitialMarketShopState(bp);
    const saved = rawShops[bp.id];
    if (saved && typeof saved === 'object') {
      base.unlocked = bp.unlockedByDefault ? true : Boolean(saved.unlocked);

      if (saved.factories && typeof saved.factories === 'object') {
        for (const fBp of bp.factories) {
          const sf = saved.factories[fBp.id];
          if (sf && typeof sf === 'object') {
            base.factories[fBp.id] = {
              id: fBp.id,
              built: Boolean(sf.built) || (bp.unlockedByDefault && fBp.buildCost === 0),
              level: Math.max(1, Math.min(5, Math.floor(Number(sf.level) || 1))),
              readyCount: Math.max(0, Math.floor(Number(sf.readyCount) || 0)),
              elapsed: Math.max(0, Number(sf.elapsed) || 0),
            };
          }
        }
      }

      if (saved.upgrades && typeof saved.upgrades === 'object') {
        base.upgrades = {
          displayCapacityLevel: Math.max(1, Math.min(5, Math.floor(Number(saved.upgrades.displayCapacityLevel) || 1))),
          craftSpeedLevel: Math.max(1, Math.min(5, Math.floor(Number(saved.upgrades.craftSpeedLevel) || 1))),
          merchantLevel: Math.max(1, Math.min(5, Math.floor(Number(saved.upgrades.merchantLevel) || 1))),
        };
      }

      if (saved.inventory && typeof saved.inventory === 'object') {
        for (const [k, v] of Object.entries(saved.inventory)) {
          base.inventory[k] = Math.max(0, Math.floor(Number(v) || 0));
        }
      }

      if (saved.economy && typeof saved.economy === 'object') {
        base.economy = {
          marketGold: Math.max(0, Math.floor(Number(saved.economy.marketGold) || 0)),
          totalRevenue: Math.max(0, Math.floor(Number(saved.economy.totalRevenue) || 0)),
          itemsSold: Math.max(0, Math.floor(Number(saved.economy.itemsSold) || 0)),
        };
      }
    }
    sanitizedShops[bp.id] = base;
  }

  // Preserve any future dynamically registered shops already stored in save data
  for (const [shopId, saved] of Object.entries(rawShops)) {
    if (sanitizedShops[shopId] || !saved || typeof saved !== 'object') continue;
    sanitizedShops[shopId] = {
      id: shopId,
      unlocked: Boolean(saved.unlocked),
      factories: saved.factories && typeof saved.factories === 'object' ? { ...saved.factories } : {},
      upgrades: {
        displayCapacityLevel: Math.max(1, Math.min(5, Math.floor(Number(saved.upgrades?.displayCapacityLevel) || 1))),
        craftSpeedLevel: Math.max(1, Math.min(5, Math.floor(Number(saved.upgrades?.craftSpeedLevel) || 1))),
        merchantLevel: Math.max(1, Math.min(5, Math.floor(Number(saved.upgrades?.merchantLevel) || 1))),
      },
      inventory: saved.inventory && typeof saved.inventory === 'object' ? { ...saved.inventory } : {},
      economy: {
        marketGold: Math.max(0, Math.floor(Number(saved.economy?.marketGold) || 0)),
        totalRevenue: Math.max(0, Math.floor(Number(saved.economy?.totalRevenue) || 0)),
        itemsSold: Math.max(0, Math.floor(Number(saved.economy?.itemsSold) || 0)),
      },
      entryPoint: saved.entryPoint ? { x: Number(saved.entryPoint.x) || 0, z: Number(saved.entryPoint.z) || 0 } : { x: 0, z: 0 },
      exitPoint: saved.exitPoint ? { x: Number(saved.exitPoint.x) || 0, z: Number(saved.exitPoint.z) || 0 } : { x: 0, z: 2 },
    };
  }

  const introSeen = Boolean(raw.introCinematicSeen);
  const questCompleted = Boolean(raw.goToShopQuestCompleted);
  const questActive = questCompleted ? false : Boolean(raw.goToShopQuestActive);

  return {
    version: GRAND_MARKET_WORLD_SCHEMA_VERSION,
    introCinematicSeen: introSeen,
    goToShopQuestActive: questActive,
    goToShopQuestCompleted: questCompleted,
    activeShopId: typeof raw.activeShopId === 'string' && sanitizedShops[raw.activeShopId] ? raw.activeShopId : null,
    shops: sanitizedShops,
  };
}

/**
 * Modular extension API: registers a brand-new future shop into an existing
 * GrandMarketWorldState without rebuilding the map or mutating existing shops.
 */
export function registerModularMarketShop(
  world: GrandMarketWorldState,
  blueprint: MarketShopBlueprint,
): MarketShopState {
  if (world.shops[blueprint.id]) {
    return world.shops[blueprint.id];
  }
  const created = createInitialMarketShopState(blueprint);
  world.shops[blueprint.id] = created;
  return created;
}

export function unlockGrandMarketShop(
  world: GrandMarketWorldState,
  shopId: MarketShopId,
  goldWallet: { gold: number },
  extraBlueprints: readonly MarketShopBlueprint[] = [],
): { ok: boolean; cost: number; reason?: 'not_found' | 'already_unlocked' | 'no_gold' } {
  const shop = world.shops[shopId];
  const bp = getMarketShopBlueprint(shopId, extraBlueprints);
  if (!shop || !bp) {
    return { ok: false, cost: 0, reason: 'not_found' };
  }
  if (shop.unlocked) {
    return { ok: false, cost: 0, reason: 'already_unlocked' };
  }
  if (goldWallet.gold < bp.unlockCost) {
    return { ok: false, cost: bp.unlockCost, reason: 'no_gold' };
  }
  goldWallet.gold -= bp.unlockCost;
  shop.unlocked = true;
  // Auto-build any zero-cost starter factory inside the newly unlocked shop
  for (const fBp of bp.factories) {
    if (fBp.buildCost === 0 && shop.factories[fBp.id]) {
      shop.factories[fBp.id].built = true;
    }
  }
  return { ok: true, cost: bp.unlockCost };
}

export function getMarketFactoryStats(
  blueprint: MarketFactoryBlueprint,
  factory: MarketFactoryState,
  shop: MarketShopState,
): {
  productionSeconds: number;
  bufferCapacity: number;
  unitPrice: number;
  nextCost: number;
  isMaxLevel: boolean;
} {
  const lv = Math.max(1, Math.min(5, factory.level));
  const speedMult = 1 + (shop.upgrades.craftSpeedLevel - 1) * 0.14;
  const productionSeconds = Math.max(
    1.1,
    (blueprint.baseProductionSeconds * Math.pow(0.84, lv - 1)) / speedMult,
  );
  const bufferCapacity =
    blueprint.baseBufferCapacity + (lv - 1) * 2 + (shop.upgrades.displayCapacityLevel - 1) * 2;
  const merchantMult = 1 + (shop.upgrades.merchantLevel - 1) * 0.18;
  const unitPrice = Math.round(blueprint.baseUnitPrice * (1 + (lv - 1) * 0.35) * merchantMult);
  const isMaxLevel = factory.built && lv >= 5;
  const nextCost = !factory.built
    ? blueprint.buildCost
    : isMaxLevel
      ? 0
      : Math.round(blueprint.baseUpgradeCost * Math.pow(1.65, lv - 1));

  return {
    productionSeconds,
    bufferCapacity,
    unitPrice,
    nextCost,
    isMaxLevel,
  };
}

/**
 * Ticks production strictly for unlocked Grand Market shops without touching Stage 1 state.
 */
export function tickGrandMarketShops(
  world: GrandMarketWorldState,
  dt: number,
  extraBlueprints: readonly MarketShopBlueprint[] = [],
): number {
  const safeDt = Math.max(0, Math.min(dt, 1.0));
  let totalProduced = 0;

  for (const shop of Object.values(world.shops)) {
    if (!shop.unlocked) continue;
    const bp = getMarketShopBlueprint(shop.id, extraBlueprints);
    if (!bp) continue;

    for (const fBp of bp.factories) {
      const f = shop.factories[fBp.id];
      if (!f || !f.built) continue;
      const stats = getMarketFactoryStats(fBp, f, shop);
      if (f.readyCount >= stats.bufferCapacity) {
        f.elapsed = 0;
        continue;
      }
      f.elapsed += safeDt;
      while (f.elapsed >= stats.productionSeconds && f.readyCount < stats.bufferCapacity) {
        f.elapsed -= stats.productionSeconds;
        f.readyCount += 1;
        shop.inventory[fBp.id] = (shop.inventory[fBp.id] ?? 0) + 1;
        totalProduced += 1;
      }
    }
  }

  return totalProduced;
}

export function buildOrUpgradeMarketFactory(
  world: GrandMarketWorldState,
  shopId: MarketShopId,
  factoryId: MarketFactoryId,
  goldWallet: { gold: number },
  extraBlueprints: readonly MarketShopBlueprint[] = [],
): { ok: boolean; cost: number; action?: 'built' | 'upgraded'; reason?: 'locked' | 'not_found' | 'max' | 'no_gold' } {
  const shop = world.shops[shopId];
  const bp = getMarketShopBlueprint(shopId, extraBlueprints);
  if (!shop || !bp) return { ok: false, cost: 0, reason: 'not_found' };
  if (!shop.unlocked) return { ok: false, cost: 0, reason: 'locked' };
  const fBp = bp.factories.find((x) => x.id === factoryId);
  const f = shop.factories[factoryId];
  if (!fBp || !f) return { ok: false, cost: 0, reason: 'not_found' };

  const stats = getMarketFactoryStats(fBp, f, shop);
  if (stats.isMaxLevel) return { ok: false, cost: 0, reason: 'max' };
  if (goldWallet.gold < stats.nextCost) {
    return { ok: false, cost: stats.nextCost, reason: 'no_gold' };
  }

  goldWallet.gold -= stats.nextCost;
  if (!f.built) {
    f.built = true;
    f.level = 1;
    f.elapsed = 0;
    return { ok: true, cost: stats.nextCost, action: 'built' };
  }
  f.level = Math.min(5, f.level + 1);
  return { ok: true, cost: stats.nextCost, action: 'upgraded' };
}

/**
 * Sells ready stock inside a specific Grand Market shop, recording revenue in
 * that shop's independent economy AND crediting the player's shared gold wallet if supplied.
 */
export function sellGrandMarketShopStock(
  world: GrandMarketWorldState,
  shopId: MarketShopId,
  goldWallet?: { gold: number },
  extraBlueprints: readonly MarketShopBlueprint[] = [],
): { itemsSold: number; revenue: number } {
  const shop = world.shops[shopId];
  const bp = getMarketShopBlueprint(shopId, extraBlueprints);
  if (!shop || !bp || !shop.unlocked) return { itemsSold: 0, revenue: 0 };

  let itemsSold = 0;
  let revenue = 0;
  for (const fBp of bp.factories) {
    const f = shop.factories[fBp.id];
    if (!f || !f.built || f.readyCount <= 0) continue;
    const stats = getMarketFactoryStats(fBp, f, shop);
    const count = f.readyCount;
    f.readyCount = 0;
    shop.inventory[fBp.id] = 0;
    itemsSold += count;
    revenue += count * stats.unitPrice;
  }

  if (itemsSold > 0) {
    shop.economy.itemsSold += itemsSold;
    shop.economy.totalRevenue += revenue;
    shop.economy.marketGold += revenue;
    if (goldWallet) {
      goldWallet.gold += revenue;
    }
  }
  return { itemsSold, revenue };
}

export function cloneGrandMarketWorldState(world: GrandMarketWorldState): GrandMarketWorldState {
  const shops: Record<string, MarketShopState> = {};
  for (const [id, shop] of Object.entries(world.shops)) {
    const factories: Record<string, MarketFactoryState> = {};
    for (const [fid, f] of Object.entries(shop.factories)) {
      factories[fid] = { ...f };
    }
    shops[id] = {
      id: shop.id,
      unlocked: shop.unlocked,
      factories,
      upgrades: { ...shop.upgrades },
      inventory: { ...shop.inventory },
      economy: { ...shop.economy },
      entryPoint: { ...shop.entryPoint },
      exitPoint: { ...shop.exitPoint },
    };
  }
  return {
    version: world.version,
    introCinematicSeen: world.introCinematicSeen,
    goToShopQuestActive: world.goToShopQuestActive,
    goToShopQuestCompleted: world.goToShopQuestCompleted,
    activeShopId: world.activeShopId,
    shops,
  };
}

// ============================================================================
// ONE-TIME GRAND MARKET INTRO CINEMATIC STATE MACHINE
// ============================================================================

export type GrandMarketCinematicPhase =
  | 'idle'
  | 'hold_player'
  | 'pan_to_shop1'
  | 'showcase_shop1'
  | 'return_to_player'
  | 'completed';

export interface GrandMarketCinematicStepResult {
  active: boolean;
  controlsDisabled: boolean;
  phase: GrandMarketCinematicPhase;
  cameraTargetLocal: Point2D;
  finishedNow: boolean;
}

const CINEMATIC_PHASE_DURATIONS = {
  hold_player: 0.7,
  pan_to_shop1: 2.0,
  showcase_shop1: 1.6,
  return_to_player: 1.7,
} as const;

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

export function shouldStartGrandMarketIntroCinematic(world: GrandMarketWorldState): boolean {
  return !world.introCinematicSeen;
}

export function checkGrandMarketGoToShopQuestArrival(
  world: GrandMarketWorldState,
  localX: number,
  localZ: number,
  arrivalRadius = 2.6,
): boolean {
  if (!world.goToShopQuestActive || world.goToShopQuestCompleted) return false;
  const shop1 = world.shops.market_shop_1;
  if (!shop1) return false;
  const dist = Math.hypot(localX - shop1.entryPoint.x, localZ - shop1.entryPoint.z);
  if (dist <= arrivalRadius) {
    world.goToShopQuestCompleted = true;
    world.goToShopQuestActive = false;
    return true;
  }
  return false;
}

export class GrandMarketIntroCinematic {
  private phase: GrandMarketCinematicPhase = 'idle';
  private phaseElapsed = 0;
  private startPos: Point2D = { ...GRAND_MARKET_STREET_SPAWN_LOCAL };
  private shopShowcasePos: Point2D = { ...GRAND_MARKET_SHOP_BLUEPRINTS[0].showcaseTarget };
  private currentTarget: Point2D = { ...GRAND_MARKET_STREET_SPAWN_LOCAL };

  public isActive(): boolean {
    return (
      this.phase === 'hold_player' ||
      this.phase === 'pan_to_shop1' ||
      this.phase === 'showcase_shop1' ||
      this.phase === 'return_to_player'
    );
  }

  public getPhase(): GrandMarketCinematicPhase {
    return this.phase;
  }

  public start(playerLocalPos: Point2D, shopShowcasePos?: Point2D): void {
    this.startPos = { x: playerLocalPos.x, z: playerLocalPos.z };
    this.shopShowcasePos = shopShowcasePos
      ? { x: shopShowcasePos.x, z: shopShowcasePos.z }
      : { ...GRAND_MARKET_SHOP_BLUEPRINTS[0].showcaseTarget };
    this.currentTarget = { ...this.startPos };
    this.phase = 'hold_player';
    this.phaseElapsed = 0;
  }

  public cancel(): void {
    this.phase = 'idle';
    this.phaseElapsed = 0;
  }

  public step(
    dt: number,
    playerLocalPos: Point2D,
    world: GrandMarketWorldState,
  ): GrandMarketCinematicStepResult {
    if (!this.isActive()) {
      return {
        active: false,
        controlsDisabled: false,
        phase: this.phase,
        cameraTargetLocal: { x: playerLocalPos.x, z: playerLocalPos.z },
        finishedNow: false,
      };
    }

    this.phaseElapsed += Math.max(0, Math.min(dt, 0.25));
    let finishedNow = false;

    if (this.phase === 'hold_player') {
      this.currentTarget = { x: playerLocalPos.x, z: playerLocalPos.z };
      if (this.phaseElapsed >= CINEMATIC_PHASE_DURATIONS.hold_player) {
        this.phase = 'pan_to_shop1';
        this.phaseElapsed = 0;
      }
    } else if (this.phase === 'pan_to_shop1') {
      const t = easeInOutCubic(this.phaseElapsed / CINEMATIC_PHASE_DURATIONS.pan_to_shop1);
      this.currentTarget = {
        x: this.startPos.x + (this.shopShowcasePos.x - this.startPos.x) * t,
        z: this.startPos.z + (this.shopShowcasePos.z - this.startPos.z) * t,
      };
      if (this.phaseElapsed >= CINEMATIC_PHASE_DURATIONS.pan_to_shop1) {
        this.phase = 'showcase_shop1';
        this.phaseElapsed = 0;
      }
    } else if (this.phase === 'showcase_shop1') {
      const drift = Math.sin((this.phaseElapsed / CINEMATIC_PHASE_DURATIONS.showcase_shop1) * Math.PI) * 0.35;
      this.currentTarget = {
        x: this.shopShowcasePos.x + drift,
        z: this.shopShowcasePos.z,
      };
      if (this.phaseElapsed >= CINEMATIC_PHASE_DURATIONS.showcase_shop1) {
        this.phase = 'return_to_player';
        this.phaseElapsed = 0;
      }
    } else if (this.phase === 'return_to_player') {
      const t = easeInOutCubic(this.phaseElapsed / CINEMATIC_PHASE_DURATIONS.return_to_player);
      this.currentTarget = {
        x: this.shopShowcasePos.x + (playerLocalPos.x - this.shopShowcasePos.x) * t,
        z: this.shopShowcasePos.z + (playerLocalPos.z - this.shopShowcasePos.z) * t,
      };
      if (this.phaseElapsed >= CINEMATIC_PHASE_DURATIONS.return_to_player) {
        this.phase = 'completed';
        this.phaseElapsed = 0;
        this.currentTarget = { x: playerLocalPos.x, z: playerLocalPos.z };
        world.introCinematicSeen = true;
        if (!world.goToShopQuestCompleted) {
          world.goToShopQuestActive = true;
        }
        finishedNow = true;
      }
    }

    const stillActive = this.isActive();
    return {
      active: stillActive,
      controlsDisabled: stillActive,
      phase: this.phase,
      cameraTargetLocal: { ...this.currentTarget },
      finishedNow,
    };
  }
}
