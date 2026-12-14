import {
  BlacksmithSlotState,
  BlacksmithVisualTier,
  CraftJob,
  CustomerBuyerProfile,
  CustomerKind,
  OrderItemRequirement,
  OrderReadyEntry,
  OrderStatus,
  OrderTimingKind,
  RackCategoryId,
  ShopSaveState,
  ShopTier,
  ShopTierDef,
  SpecialCustomerArchetype,
  SpecialOrder,
  StaffDef,
  StaffRole,
  Tier2UpgradeEligibility,
  UpgradeDef,
  UpgradeId,
  WeaponDef,
  WeaponId,
  WeaponMaterial,
  WeaponVisualTier,
} from './types';
import {
  SHOP_LAYOUT,
  SHOP_LAYOUT_VERSION,
  migrateSaveToUnifiedLayout,
} from './shopLayoutConfig';

export const SAVE_STORAGE_KEY = 'fantasy_weapon_shop_tycoon_save_v1';
export const SAVE_VERSION = 4;
export const MAX_CRAFT_QUEUE = 3;
export const MAX_REGISTER_LEVEL = 5;
export const MAX_BLACKSMITHS = 3;
export const MAX_BLACKSMITH_LEVEL = 12;
export const MAX_PRODUCT_LEVEL = 5;
export const OFFICE_UNLOCK_COST = 120;
export const SALARY_CYCLE_SECONDS = 25;

export const MAX_IMPLEMENTED_SHOP_TIER: ShopTier = 3;

export const TIER2_REQ_BLACKSMITH_LEVEL = 10;
export const TIER2_REQ_CASHIER_LEVEL = 3;
export const TIER2_REQ_SHOP_LEVEL = 5;

export const TIER3_REQ_BLACKSMITH_LEVEL = 12;
export const TIER3_REQ_CASHIER_LEVEL = 4;
export const TIER3_REQ_SHOP_LEVEL = 8;

export const SHOP_TIER_DEFS: Record<ShopTier, ShopTierDef> = {
  1: { tier: 1, implemented: true, materialKey: 'wood', maxBlacksmiths: 1 },
  2: { tier: 2, implemented: true, materialKey: 'stone', maxBlacksmiths: 1 },
  3: { tier: 3, implemented: true, materialKey: 'iron', maxBlacksmiths: 2 },
  4: { tier: 4, implemented: false, materialKey: 'royal', maxBlacksmiths: 3 },
};

export const BLACKSMITH_UNLOCK_COSTS: [number, number, number] = [0, 650, 1450];

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  woodenDagger: {
    id: 'woodenDagger',
    category: 'daggers',
    material: 'wood',
    unlockTier: 1,
    craftCost: 3,
    sellPrice: 12,
    baseCraftSeconds: 1.5,
  },
  woodenSword: {
    id: 'woodenSword',
    category: 'swords',
    material: 'wood',
    unlockTier: 1,
    craftCost: 4,
    sellPrice: 15,
    baseCraftSeconds: 1.9,
  },
  stoneDagger: {
    id: 'stoneDagger',
    category: 'daggers',
    material: 'stone',
    unlockTier: 2,
    craftCost: 18,
    sellPrice: 50,
    baseCraftSeconds: 2.2,
  },
  stoneAxe: {
    id: 'stoneAxe',
    category: 'heavy',
    material: 'stone',
    unlockTier: 2,
    craftCost: 38,
    sellPrice: 100,
    baseCraftSeconds: 2.8,
  },
  stoneWarhammer: {
    id: 'stoneWarhammer',
    category: 'heavy',
    material: 'stone',
    unlockTier: 2,
    craftCost: 58,
    sellPrice: 150,
    baseCraftSeconds: 3.3,
  },
  stoneSword: {
    id: 'stoneSword',
    category: 'swords',
    material: 'stone',
    unlockTier: 2,
    craftCost: 78,
    sellPrice: 200,
    baseCraftSeconds: 3.8,
  },
  ironDagger: {
    id: 'ironDagger',
    category: 'daggers',
    material: 'iron',
    unlockTier: 3,
    craftCost: 200,
    sellPrice: 500,
    baseCraftSeconds: 2.5,
  },
  ironAxe: {
    id: 'ironAxe',
    category: 'heavy',
    material: 'iron',
    unlockTier: 3,
    craftCost: 400,
    sellPrice: 750,
    baseCraftSeconds: 3.1,
  },
  ironWarhammer: {
    id: 'ironWarhammer',
    category: 'heavy',
    material: 'iron',
    unlockTier: 3,
    craftCost: 350,
    sellPrice: 1000,
    baseCraftSeconds: 3.6,
  },
  ironSword: {
    id: 'ironSword',
    category: 'swords',
    material: 'iron',
    unlockTier: 3,
    craftCost: 850,
    sellPrice: 1500,
    baseCraftSeconds: 4.1,
  },
  ironSickle: {
    id: 'ironSickle',
    category: 'swords',
    material: 'iron',
    unlockTier: 3,
    craftCost: 1000,
    sellPrice: 3000,
    baseCraftSeconds: 4.8,
  },
  knightShield: {
    id: 'knightShield',
    category: 'heavy',
    material: 'iron',
    unlockTier: 4,
    craftCost: 35,
    sellPrice: 110,
    baseCraftSeconds: 6.0,
  },
  battleAxe: {
    id: 'battleAxe',
    category: 'heavy',
    material: 'iron',
    unlockTier: 4,
    craftCost: 85,
    sellPrice: 260,
    baseCraftSeconds: 6.5,
  },
  royalBow: {
    id: 'royalBow',
    category: 'daggers',
    material: 'wood',
    unlockTier: 4,
    craftCost: 180,
    sellPrice: 550,
    baseCraftSeconds: 7.0,
  },
  arcaneStaff: {
    id: 'arcaneStaff',
    category: 'swords',
    material: 'iron',
    unlockTier: 4,
    craftCost: 400,
    sellPrice: 1200,
    baseCraftSeconds: 7.5,
  },
};

export const WEAPON_ORDER: WeaponId[] = [
  'woodenDagger',
  'woodenSword',
  'stoneDagger',
  'stoneAxe',
  'stoneWarhammer',
  'stoneSword',
  'ironDagger',
  'ironAxe',
  'ironWarhammer',
  'ironSword',
  'ironSickle',
  'knightShield',
  'battleAxe',
  'royalBow',
  'arcaneStaff',
];

export const RACK_CATEGORIES: Record<RackCategoryId, WeaponId[]> = {
  swords: ['woodenSword', 'stoneSword', 'ironSword', 'ironSickle', 'arcaneStaff'],
  daggers: ['woodenDagger', 'stoneDagger', 'ironDagger', 'royalBow'],
  heavy: ['stoneAxe', 'stoneWarhammer', 'ironAxe', 'ironWarhammer', 'knightShield', 'battleAxe'],
};

export const RACK_CATEGORY_ORDER: RackCategoryId[] = ['swords', 'daggers', 'heavy'];

export function isWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && value in WEAPONS;
}

export function isWeaponUnlockedForTier(weaponId: WeaponId, shopTier: ShopTier): boolean {
  return WEAPONS[weaponId].unlockTier <= shopTier;
}

export function getUnlockedWeaponsForTier(shopTier: ShopTier): WeaponId[] {
  return WEAPON_ORDER.filter((id) => isWeaponUnlockedForTier(id, shopTier));
}

export function isWeaponCraftableForTier(weaponId: WeaponId, shopTier: ShopTier): boolean {
  if (shopTier === 1) {
    return WEAPONS[weaponId].material === 'wood';
  }
  if (shopTier === 2) {
    return WEAPONS[weaponId].material === 'stone' && isWeaponUnlockedForTier(weaponId, shopTier);
  }
  return WEAPONS[weaponId].material === 'iron' && isWeaponUnlockedForTier(weaponId, shopTier);
}

export function getCraftableWeaponsForTier(shopTier: ShopTier): WeaponId[] {
  return WEAPON_ORDER.filter((id) => isWeaponCraftableForTier(id, shopTier));
}

export function canPlaceWeaponOnRackType(weaponId: WeaponId, rackType: WeaponMaterial): boolean {
  return WEAPONS[weaponId].material === rackType;
}

export function getRackTypeForShopTier(shopTier: ShopTier): WeaponMaterial {
  if (shopTier >= 3) return 'iron';
  if (shopTier >= 2) return 'stone';
  return 'wood';
}

export function getActiveRackCategoriesForTier(shopTier: ShopTier): RackCategoryId[] {
  return RACK_CATEGORY_ORDER.filter((cat) =>
    RACK_CATEGORIES[cat].some((wId) => isWeaponUnlockedForTier(wId, shopTier)),
  );
}

export function getVisibleBlacksmithCount(shopTier: ShopTier): 1 | 2 | 3 {
  return SHOP_TIER_DEFS[shopTier]?.maxBlacksmiths ?? 1;
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  craftSpeed: {
    id: 'craftSpeed',
    baseCost: 55,
    costMultiplier: 1.48,
    maxLevel: 6,
  },
  displayCapacity: {
    id: 'displayCapacity',
    baseCost: 65,
    costMultiplier: 1.55,
    maxLevel: 5,
  },
  serviceSpeed: {
    id: 'serviceSpeed',
    baseCost: 50,
    costMultiplier: 1.48,
    maxLevel: 6,
  },
};

export const UPGRADE_ORDER: UpgradeId[] = ['craftSpeed', 'displayCapacity', 'serviceSpeed'];

export const STAFF_DEFS: Record<StaffRole, StaffDef> = {
  cashier: {
    role: 'cashier',
    hireCost: 90,
    salaryPerCycle: 6,
    upgradeBaseCost: 85,
    upgradeCostMultiplier: 1.42,
    maxLevel: 5,
  },
  producer: {
    role: 'producer',
    hireCost: 130,
    salaryPerCycle: 8,
    upgradeBaseCost: 105,
    upgradeCostMultiplier: 1.48,
    maxLevel: 5,
  },
  stocker: {
    role: 'stocker',
    hireCost: 105,
    salaryPerCycle: 6,
    upgradeBaseCost: 90,
    upgradeCostMultiplier: 1.45,
    maxLevel: 5,
  },
};

export const STAFF_ORDER: StaffRole[] = ['cashier', 'producer', 'stocker'];

export function createZeroWeaponMap(fill = 0): Record<WeaponId, number> {
  return {
    woodenDagger: fill,
    woodenSword: fill,
    stoneDagger: fill,
    stoneAxe: fill,
    stoneWarhammer: fill,
    stoneSword: fill,
    ironDagger: fill,
    ironAxe: fill,
    ironWarhammer: fill,
    ironSword: fill,
    ironSickle: fill,
    knightShield: fill,
    battleAxe: fill,
    royalBow: fill,
    arcaneStaff: fill,
  };
}

export function createInitialShopState(): ShopSaveState {
  const inventory = createZeroWeaponMap(0);
  inventory.woodenSword = 1;
  inventory.woodenDagger = 1;

  return {
    version: SAVE_VERSION,
    layoutVersion: SHOP_LAYOUT_VERSION,
    shopTier: 1,
    shopOpen: true,
    gold: 5000,
    totalRevenue: 0,
    totalProfit: 0,
    totalCraftSpent: 0,
    totalSalariesPaid: 0,
    customersServed: 0,
    weaponsSoldCount: 0,
    customersLeftWithoutBuying: 0,
    regularSalesRevenue: 0,
    goldenSalesRevenue: 0,
    soldByWeapon: createZeroWeaponMap(0),
    inventory,
    readyBuffer: createZeroWeaponMap(0),
    orderReadyBuffer: [],
    productLevels: createZeroWeaponMap(1),
    upgrades: {
      craftSpeed: 1,
      displayCapacity: 1,
      serviceSpeed: 1,
    },
    registerLevel: 1,
    officeUnlocked: false,
    staff: {
      cashier: { hired: false, level: 1, autoActive: true },
      producer: { hired: false, level: 1, autoActive: true },
      stocker: { hired: false, level: 1, autoActive: true },
    },
    blacksmiths: [
      {
        id: 0,
        unlocked: true,
        level: 1,
        autoActive: true,
        preferredWeapon: 'auto',
        activeCraft: null,
        craftQueue: [],
        craftQueueOrderIds: [],
      },
      {
        id: 1,
        unlocked: false,
        level: 1,
        autoActive: true,
        preferredWeapon: 'auto',
        activeCraft: null,
        craftQueue: [],
        craftQueueOrderIds: [],
      },
      {
        id: 2,
        unlocked: false,
        level: 1,
        autoActive: true,
        preferredWeapon: 'auto',
        activeCraft: null,
        craftQueue: [],
        craftQueueOrderIds: [],
      },
    ],
    activeCraft: null,
    craftQueue: [],
    activeOrders: [],
    boardOrders: [],
    claimedGoldenTxIds: [],
    regularSinceGolden: 0,
    playerPos: {
      x: SHOP_LAYOUT.playerSpawn.x,
      z: SHOP_LAYOUT.playerSpawn.z,
      rotY: 0,
    },
    language: 'ar',
    muted: false,
  };
}

export function syncLegacyCraftFields(state: ShopSaveState) {
  state.activeCraft = state.blacksmiths[0].activeCraft;
  state.craftQueue = state.blacksmiths[0].craftQueue;
}

export function getShopLevel(
  state: Pick<ShopSaveState, 'upgrades' | 'registerLevel' | 'officeUnlocked' | 'blacksmiths' | 'shopTier'>,
): number {
  const visibleSmiths = getVisibleBlacksmithCount(state.shopTier ?? 1);
  const unlockedSmithCount = state.blacksmiths
    .slice(0, visibleSmiths)
    .filter((b) => b.unlocked).length;
  return (
    1 +
    (state.upgrades.craftSpeed - 1) +
    (state.upgrades.displayCapacity - 1) +
    (state.upgrades.serviceSpeed - 1) +
    (state.registerLevel - 1) +
    Math.max(0, unlockedSmithCount - 1) +
    (state.officeUnlocked ? 1 : 0)
  );
}

export function getTier2UpgradeEligibility(
  state: Pick<ShopSaveState, 'shopTier' | 'blacksmiths' | 'staff' | 'upgrades' | 'registerLevel' | 'officeUnlocked'>,
): Tier2UpgradeEligibility {
  const blacksmithLevel = state.blacksmiths[0]?.level ?? 1;
  const cashierHired = Boolean(state.staff.cashier?.hired);
  const cashierLevel = cashierHired ? state.staff.cashier.level : 0;
  const shopLevel = getShopLevel(state);

  const blacksmithMet = blacksmithLevel >= TIER2_REQ_BLACKSMITH_LEVEL;
  const cashierMet = cashierHired && cashierLevel >= TIER2_REQ_CASHIER_LEVEL;
  const shopLevelMet = shopLevel >= TIER2_REQ_SHOP_LEVEL;
  const alreadyUpgraded = state.shopTier >= 2;

  return {
    eligible: state.shopTier === 1 && blacksmithMet && cashierMet && shopLevelMet,
    alreadyUpgraded,
    blacksmithLevel,
    blacksmithRequired: TIER2_REQ_BLACKSMITH_LEVEL,
    blacksmithMet,
    cashierHired,
    cashierLevel,
    cashierRequired: TIER2_REQ_CASHIER_LEVEL,
    cashierMet,
    shopLevel,
    shopLevelRequired: TIER2_REQ_SHOP_LEVEL,
    shopLevelMet,
  };
}

export function getTier3UpgradeEligibility(
  state: Pick<ShopSaveState, 'shopTier' | 'blacksmiths' | 'staff' | 'upgrades' | 'registerLevel' | 'officeUnlocked'>,
): Tier2UpgradeEligibility {
  const blacksmithLevel = state.blacksmiths[0]?.level ?? 1;
  const cashierHired = Boolean(state.staff.cashier?.hired);
  const cashierLevel = cashierHired ? state.staff.cashier.level : 0;
  const shopLevel = getShopLevel(state);

  const blacksmithMet = blacksmithLevel >= TIER3_REQ_BLACKSMITH_LEVEL;
  const cashierMet = cashierHired && cashierLevel >= TIER3_REQ_CASHIER_LEVEL;
  const shopLevelMet = shopLevel >= TIER3_REQ_SHOP_LEVEL;
  const alreadyUpgraded = state.shopTier >= 3;

  return {
    eligible: state.shopTier === 2 && blacksmithMet && cashierMet && shopLevelMet,
    alreadyUpgraded,
    blacksmithLevel,
    blacksmithRequired: TIER3_REQ_BLACKSMITH_LEVEL,
    blacksmithMet,
    cashierHired,
    cashierLevel,
    cashierRequired: TIER3_REQ_CASHIER_LEVEL,
    cashierMet,
    shopLevel,
    shopLevelRequired: TIER3_REQ_SHOP_LEVEL,
    shopLevelMet,
  };
}

export function canUpgradeShopTier(state: ShopSaveState): boolean {
  if (state.shopTier === 1) return getTier2UpgradeEligibility(state).eligible;
  if (state.shopTier === 2) return getTier3UpgradeEligibility(state).eligible;
  return false;
}

export function purchaseShopTierUpgrade(state: ShopSaveState): boolean {
  if (!canUpgradeShopTier(state)) return false;
  const targetTier: ShopTier = state.shopTier === 1 ? 2 : 3;
  state.shopTier = targetTier;

  // In Tier 3 Iron Empire, unlock the 2nd Blacksmith automatically while keeping Blacksmith #1 intact
  if (targetTier >= 3 && state.blacksmiths[1]) {
    state.blacksmiths[1].unlocked = true;
    state.blacksmiths[1].level = Math.max(1, state.blacksmiths[1].level);
    state.blacksmiths[1].autoActive = true;
  }

  // Cancel unstarted discontinued queue items cleanly & switch outdated specialties to auto;
  // preserve existing stock in inventory, readyBuffer, and any already-started activeCraft.
  for (const smith of state.blacksmiths) {
    if (smith.preferredWeapon !== 'auto' && !isWeaponCraftableForTier(smith.preferredWeapon, targetTier)) {
      smith.preferredWeapon = 'auto';
    }
    if (smith.craftQueue.length > 0) {
      const kept: WeaponId[] = [];
      const keptOrderIds: Array<string | null> = [];
      const orderIds = smith.craftQueueOrderIds ?? [];
      for (let i = 0; i < smith.craftQueue.length; i++) {
        const queued = smith.craftQueue[i];
        if (isWeaponCraftableForTier(queued, targetTier)) {
          kept.push(queued);
          keptOrderIds.push(orderIds[i] ?? null);
        } else {
          const refund = WEAPONS[queued].craftCost;
          state.gold += refund;
          state.totalCraftSpent = Math.max(0, state.totalCraftSpent - refund);
          state.totalProfit += refund;
        }
      }
      smith.craftQueue = kept;
      smith.craftQueueOrderIds = keptOrderIds;
    }
  }
  syncLegacyCraftFields(state);
  return true;
}

export function getDisplaySlotsPerWeapon(state: Pick<ShopSaveState, 'upgrades'>): number {
  return 1 + Math.max(1, state.upgrades.displayCapacity);
}

export function getTotalDisplayCapacity(state: Pick<ShopSaveState, 'upgrades' | 'shopTier'>): number {
  const unlockedCount = getUnlockedWeaponsForTier(state.shopTier ?? 1).length;
  return getDisplaySlotsPerWeapon(state) * unlockedCount;
}

export function getBlacksmithVisualTier(level: number, shopTier: ShopTier = 1): BlacksmithVisualTier {
  const safe = Math.max(1, Math.round(level));
  if (shopTier === 1) return 1;
  if (safe >= 12) return 4;
  if (safe >= 10) return 3;
  if (safe >= 4) return 2;
  return 1;
}

export function getWeaponVisualTier(level: number): WeaponVisualTier {
  const safe = Math.max(1, Math.round(level));
  if (safe >= 4) return 4;
  if (safe === 3) return 3;
  if (safe === 2) return 2;
  return 1;
}

export function getBlacksmithUnlockCost(smithIndex: 0 | 1 | 2): number {
  return BLACKSMITH_UNLOCK_COSTS[smithIndex];
}

export function getBlacksmithUpgradeCost(smithIndex: 0 | 1 | 2, currentLevel: number): number {
  if (smithIndex === 0) {
    if (currentLevel < 10) {
      return Math.round(25 * Math.pow(1.24, Math.max(0, currentLevel - 1)));
    }
    return Math.round(220 * Math.pow(1.38, Math.max(0, currentLevel - 10)));
  }
  const baseByBay = smithIndex === 1 ? 140 : 210;
  return Math.round(baseByBay * Math.pow(1.45, Math.max(0, currentLevel - 1)));
}

export function getBlacksmithSpeedMultiplier(
  smithLevel: number,
  state: Pick<ShopSaveState, 'upgrades'> & Partial<Pick<ShopSaveState, 'staff'>>,
): number {
  const globalCraft = 1 + 0.25 * (Math.max(1, state.upgrades.craftSpeed) - 1);
  const smithBonus = 1 + 0.16 * (Math.max(1, smithLevel) - 1);
  const worker = state.staff?.producer;
  const workerBonus = worker?.hired ? 1 + 0.35 + 0.25 * (Math.max(1, worker.level) - 1) : 1;
  return Number((globalCraft * smithBonus * workerBonus).toFixed(3));
}

export function getCraftSpeedMultiplier(
  state: Pick<ShopSaveState, 'upgrades'> &
    Partial<Pick<ShopSaveState, 'staff' | 'blacksmiths'>>,
): number {
  const smith0Level = state.blacksmiths?.[0]?.level ?? 1;
  return getBlacksmithSpeedMultiplier(smith0Level, state);
}

export function getEffectiveCraftDuration(
  weaponId: WeaponId,
  state: Pick<ShopSaveState, 'upgrades'> &
    Partial<Pick<ShopSaveState, 'staff' | 'blacksmiths'>>,
  smithIndex: 0 | 1 | 2 = 0,
): number {
  const base = WEAPONS[weaponId].baseCraftSeconds;
  const smithLevel = state.blacksmiths?.[smithIndex]?.level ?? 1;
  const mult = getBlacksmithSpeedMultiplier(smithLevel, state);
  return Math.max(0.35, Number((base / mult).toFixed(2)));
}

export function getEffectiveSellPrice(
  weaponId: WeaponId,
  state: Partial<Pick<ShopSaveState, 'productLevels'>>,
): number {
  const lvl = Math.max(1, state.productLevels?.[weaponId] ?? 1);
  return Math.round(WEAPONS[weaponId].sellPrice * (1 + 0.2 * (lvl - 1)));
}

export function getProductUpgradeCost(weaponId: WeaponId, currentLevel: number): number {
  const base = Math.max(35, Math.round(WEAPONS[weaponId].sellPrice * 2.2));
  return Math.round(base * Math.pow(1.6, Math.max(0, currentLevel - 1)));
}

export function canUpgradeProduct(
  state: Pick<ShopSaveState, 'gold' | 'productLevels' | 'shopTier'>,
  weaponId: WeaponId,
): { ok: boolean; cost: number; reason?: 'locked' | 'maxed' | 'no_gold' } {
  if (!isWeaponUnlockedForTier(weaponId, state.shopTier ?? 1)) {
    return { ok: false, cost: 0, reason: 'locked' };
  }
  const level = state.productLevels[weaponId] ?? 1;
  if (level >= MAX_PRODUCT_LEVEL) {
    return { ok: false, cost: 0, reason: 'maxed' };
  }
  const cost = getProductUpgradeCost(weaponId, level);
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function purchaseProductUpgrade(state: ShopSaveState, weaponId: WeaponId): boolean {
  const check = canUpgradeProduct(state, weaponId);
  if (!check.ok) return false;
  state.gold -= check.cost;
  state.productLevels[weaponId] = (state.productLevels[weaponId] ?? 1) + 1;
  return true;
}

export function canUnlockBlacksmith(
  state: Pick<ShopSaveState, 'gold' | 'blacksmiths' | 'shopTier'>,
  smithIndex: 0 | 1 | 2,
): { ok: boolean; cost: number; reason?: 'tier_locked' | 'already_unlocked' | 'no_gold' } {
  if (smithIndex + 1 > getVisibleBlacksmithCount(state.shopTier ?? 1)) {
    return { ok: false, cost: 0, reason: 'tier_locked' };
  }
  const smith = state.blacksmiths[smithIndex];
  if (smith.unlocked) {
    return { ok: false, cost: 0, reason: 'already_unlocked' };
  }
  const cost = getBlacksmithUnlockCost(smithIndex);
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function unlockBlacksmith(state: ShopSaveState, smithIndex: 0 | 1 | 2): boolean {
  const check = canUnlockBlacksmith(state, smithIndex);
  if (!check.ok) return false;
  state.gold -= check.cost;
  state.blacksmiths[smithIndex].unlocked = true;
  state.blacksmiths[smithIndex].level = Math.max(1, state.blacksmiths[smithIndex].level);
  return true;
}

export function canUpgradeBlacksmith(
  state: Pick<ShopSaveState, 'gold' | 'blacksmiths' | 'shopTier'>,
  smithIndex: 0 | 1 | 2,
): { ok: boolean; cost: number; reason?: 'locked' | 'maxed' | 'no_gold' } {
  if (smithIndex + 1 > getVisibleBlacksmithCount(state.shopTier ?? 1)) {
    return { ok: false, cost: 0, reason: 'locked' };
  }
  const smith = state.blacksmiths[smithIndex];
  if (!smith.unlocked) {
    return { ok: false, cost: getBlacksmithUnlockCost(smithIndex), reason: 'locked' };
  }
  if (smith.level >= MAX_BLACKSMITH_LEVEL) {
    return { ok: false, cost: 0, reason: 'maxed' };
  }
  const cost = getBlacksmithUpgradeCost(smithIndex, smith.level);
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function upgradeBlacksmith(state: ShopSaveState, smithIndex: 0 | 1 | 2): boolean {
  const check = canUpgradeBlacksmith(state, smithIndex);
  if (!check.ok) return false;
  state.gold -= check.cost;
  const smith = state.blacksmiths[smithIndex];
  smith.level += 1;

  if (smith.activeCraft) {
    const progress =
      smith.activeCraft.duration > 0 ? smith.activeCraft.elapsed / smith.activeCraft.duration : 0;
    const newDuration = getEffectiveCraftDuration(smith.activeCraft.weaponId, state, smithIndex);
    smith.activeCraft.duration = newDuration;
    smith.activeCraft.elapsed = progress * newDuration;
  }
  syncLegacyCraftFields(state);
  return true;
}

export function getRegisterSpeedMultiplier(registerLevel: number): number {
  return 1 + 0.35 * (Math.max(1, registerLevel) - 1);
}

export function getRegisterUpgradeCost(currentLevel: number): number {
  return Math.round(60 * Math.pow(1.52, Math.max(0, currentLevel - 1)));
}

export function canUpgradeRegister(
  state: Pick<ShopSaveState, 'gold' | 'registerLevel'>,
): { ok: boolean; cost: number; reason?: 'maxed' | 'no_gold' } {
  if (state.registerLevel >= MAX_REGISTER_LEVEL) {
    return { ok: false, cost: 0, reason: 'maxed' };
  }
  const cost = getRegisterUpgradeCost(state.registerLevel);
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function purchaseRegisterUpgrade(state: ShopSaveState): boolean {
  const check = canUpgradeRegister(state);
  if (!check.ok) return false;
  state.gold -= check.cost;
  state.registerLevel += 1;
  return true;
}

export function getServiceSpeedMultiplier(state: Pick<ShopSaveState, 'upgrades'>): number {
  return 1 + 0.3 * (Math.max(1, state.upgrades.serviceSpeed) - 1);
}

export function getEffectiveCheckoutDuration(
  state: Pick<ShopSaveState, 'upgrades'> &
    Partial<Pick<ShopSaveState, 'registerLevel' | 'staff'>>,
  byCashier = false,
): number {
  const baseSeconds = 2.1;
  const serviceMult = getServiceSpeedMultiplier(state);
  const regMult = getRegisterSpeedMultiplier(state.registerLevel ?? 1);
  const cashierLevel = state.staff?.cashier?.hired ? state.staff.cashier.level : 1;
  const cashierMult = byCashier ? 1 + 0.25 * (Math.max(1, cashierLevel) - 1) : 1;
  const totalMult = serviceMult * regMult * cashierMult;
  return Math.max(0.32, Number((baseSeconds / totalMult).toFixed(2)));
}

export function getCustomerSpawnInterval(
  state: Pick<ShopSaveState, 'upgrades' | 'blacksmiths' | 'shopTier'>,
): number {
  const baseInterval = state.shopTier >= 3 ? 3.2 : state.shopTier >= 2 ? 3.6 : 4.1;
  const speedBonus = 1 + 0.14 * (Math.max(1, state.upgrades.serviceSpeed) - 1);
  const tierBonus = state.shopTier >= 3 ? 1.24 : state.shopTier >= 2 ? 1.15 : 1;
  return Math.max(1.5, Number((baseInterval / (speedBonus * tierBonus)).toFixed(2)));
}

export function getMaxConcurrentCustomers(
  state: Pick<ShopSaveState, 'upgrades' | 'blacksmiths' | 'shopTier'>,
): number {
  const tierBonus = state.shopTier >= 3 ? 3 : state.shopTier >= 2 ? 2 : 0;
  return Math.min(8, 3 + Math.floor((state.upgrades.displayCapacity - 1) / 2) + tierBonus);
}

export function getUpgradeCost(upgradeId: UpgradeId, currentLevel: number): number {
  const def = UPGRADES[upgradeId];
  return Math.round(def.baseCost * Math.pow(def.costMultiplier, Math.max(0, currentLevel - 1)));
}

export function countCommittedWeaponStock(state: ShopSaveState, weaponId: WeaponId): number {
  let count = (state.inventory[weaponId] ?? 0) + (state.readyBuffer?.[weaponId] ?? 0);
  const visibleCount = getVisibleBlacksmithCount(state.shopTier ?? 1);
  if (state.blacksmiths) {
    for (let i = 0; i < visibleCount; i++) {
      const smith = state.blacksmiths[i];
      if (!smith?.unlocked) continue;
      if (smith.activeCraft?.weaponId === weaponId && !smith.activeCraft.orderId) count += 1;
      const orderIds = smith.craftQueueOrderIds ?? [];
      for (let q = 0; q < smith.craftQueue.length; q++) {
        if (smith.craftQueue[q] === weaponId && !orderIds[q]) count += 1;
      }
    }
  } else {
    if (state.activeCraft?.weaponId === weaponId && !state.activeCraft.orderId) count += 1;
    for (const queued of state.craftQueue ?? []) {
      if (queued === weaponId) count += 1;
    }
  }
  return count;
}

export function selectBestSmithForWeapon(state: ShopSaveState): 0 | 1 | 2 | null {
  const visibleCount = getVisibleBlacksmithCount(state.shopTier ?? 1);
  const unlocked = state.blacksmiths.slice(0, visibleCount).filter((b) => b.unlocked);
  if (unlocked.length === 0) return null;

  const idle = unlocked
    .filter((b) => !b.activeCraft)
    .sort((a, b) => b.level - a.level || a.id - b.id);
  if (idle.length > 0) return idle[0].id;

  const withSpace = unlocked
    .filter((b) => b.craftQueue.length < MAX_CRAFT_QUEUE)
    .sort((a, b) => a.craftQueue.length - b.craftQueue.length || b.level - a.level);
  if (withSpace.length > 0) return withSpace[0].id;

  return null;
}

export function canCraftOnBlacksmith(
  state: Pick<ShopSaveState, 'gold' | 'blacksmiths' | 'shopTier' | 'inventory' | 'readyBuffer' | 'upgrades' | 'activeCraft' | 'craftQueue'>,
  smithIndex: 0 | 1 | 2,
  weaponId: WeaponId,
): { ok: boolean; reason?: 'locked' | 'tier_locked' | 'discontinued' | 'no_gold' | 'rack_full' | 'queue_full' } {
  if (smithIndex + 1 > getVisibleBlacksmithCount(state.shopTier ?? 1)) {
    return { ok: false, reason: 'locked' };
  }
  const smith = state.blacksmiths[smithIndex];
  if (!smith.unlocked) {
    return { ok: false, reason: 'locked' };
  }
  if (!isWeaponUnlockedForTier(weaponId, state.shopTier ?? 1)) {
    return { ok: false, reason: 'tier_locked' };
  }
  if (!isWeaponCraftableForTier(weaponId, state.shopTier ?? 1)) {
    return { ok: false, reason: 'discontinued' };
  }
  const def = WEAPONS[weaponId];
  if (state.gold < def.craftCost) {
    return { ok: false, reason: 'no_gold' };
  }
  const maxSlots = getDisplaySlotsPerWeapon(state);
  if (countCommittedWeaponStock(state as ShopSaveState, weaponId) >= maxSlots) {
    return { ok: false, reason: 'rack_full' };
  }
  if (smith.activeCraft && smith.craftQueue.length >= MAX_CRAFT_QUEUE) {
    return { ok: false, reason: 'queue_full' };
  }
  return { ok: true };
}

export function canStartOrQueueCraft(
  state: ShopSaveState,
  weaponId: WeaponId,
): { ok: boolean; reason?: 'tier_locked' | 'discontinued' | 'no_gold' | 'rack_full' | 'queue_full' } {
  if (!isWeaponUnlockedForTier(weaponId, state.shopTier ?? 1)) {
    return { ok: false, reason: 'tier_locked' };
  }
  if (!isWeaponCraftableForTier(weaponId, state.shopTier ?? 1)) {
    return { ok: false, reason: 'discontinued' };
  }
  const def = WEAPONS[weaponId];
  if (state.gold < def.craftCost) {
    return { ok: false, reason: 'no_gold' };
  }
  const maxSlots = getDisplaySlotsPerWeapon(state);
  if (countCommittedWeaponStock(state, weaponId) >= maxSlots) {
    return { ok: false, reason: 'rack_full' };
  }
  const targetIdx = selectBestSmithForWeapon(state);
  if (targetIdx === null) {
    return { ok: false, reason: 'queue_full' };
  }
  return { ok: true };
}

export function createCraftJob(
  weaponId: WeaponId,
  state: ShopSaveState,
  smithIndex: 0 | 1 | 2,
  orderId: string | null = null,
): CraftJob {
  return {
    id: `craft_s${smithIndex}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    weaponId,
    elapsed: 0,
    duration: getEffectiveCraftDuration(weaponId, state, smithIndex),
    orderId: orderId ?? null,
  };
}

export function startCraftOnBlacksmith(
  state: ShopSaveState,
  smithIndex: 0 | 1 | 2,
  weaponId: WeaponId,
): boolean {
  const check = canCraftOnBlacksmith(state, smithIndex, weaponId);
  if (!check.ok) return false;

  const def = WEAPONS[weaponId];
  state.gold -= def.craftCost;
  state.totalCraftSpent += def.craftCost;
  state.totalProfit -= def.craftCost;

  const smith = state.blacksmiths[smithIndex];
  if (!smith.activeCraft) {
    smith.activeCraft = createCraftJob(weaponId, state, smithIndex, null);
  } else {
    smith.craftQueue.push(weaponId);
    if (!smith.craftQueueOrderIds) smith.craftQueueOrderIds = [];
    smith.craftQueueOrderIds.push(null);
  }
  syncLegacyCraftFields(state);
  return true;
}

export function startOrQueueCraft(state: ShopSaveState, weaponId: WeaponId): boolean {
  const targetIdx = selectBestSmithForWeapon(state);
  if (targetIdx === null) return false;
  return startCraftOnBlacksmith(state, targetIdx, weaponId);
}

export interface CraftCompletionEvent {
  smithIndex: 0 | 1 | 2;
  weaponId: WeaponId;
  orderId: string | null;
}

function doesOrderStillNeedReadySlot(
  state: ShopSaveState,
  orderId: string,
  weaponId: WeaponId,
): boolean {
  const order = (state.activeOrders ?? []).find((o) => o.id === orderId);
  if (!order || (order.status !== 'active' && order.status !== 'ready')) return false;
  const reqItem = order.items.find((it) => it.weaponId === weaponId);
  if (!reqItem) return false;
  const inReady = (state.orderReadyBuffer ?? []).filter(
    (e) => e.orderId === orderId && e.weaponId === weaponId,
  ).length;
  return reqItem.collected + inReady < reqItem.required;
}

export function advanceBlacksmithCrafting(
  state: ShopSaveState,
  smithIndex: 0 | 1 | 2,
  dt: number,
  options: { toReadyBuffer?: boolean } = {},
): WeaponId[] {
  return advanceBlacksmithCraftingDetailed(state, smithIndex, dt, options).map((e) => e.weaponId);
}

export function advanceBlacksmithCraftingDetailed(
  state: ShopSaveState,
  smithIndex: 0 | 1 | 2,
  dt: number,
  options: { toReadyBuffer?: boolean } = {},
): CraftCompletionEvent[] {
  const toReadyBuffer = options.toReadyBuffer ?? true;
  const completed: CraftCompletionEvent[] = [];
  if (smithIndex + 1 > getVisibleBlacksmithCount(state.shopTier ?? 1)) {
    return completed;
  }
  const smith = state.blacksmiths[smithIndex];
  if (!smith.unlocked) return completed;

  if (!smith.activeCraft) {
    if (smith.craftQueue.length > 0) {
      const nextWeapon = smith.craftQueue.shift()!;
      const nextOrderId = smith.craftQueueOrderIds?.shift() ?? null;
      smith.activeCraft = createCraftJob(nextWeapon, state, smithIndex, nextOrderId);
      syncLegacyCraftFields(state);
    }
    return completed;
  }

  let remainingDt = dt;
  while (remainingDt > 0 && smith.activeCraft) {
    const needed = smith.activeCraft.duration - smith.activeCraft.elapsed;
    if (remainingDt >= needed) {
      remainingDt -= needed;
      const doneWeapon = smith.activeCraft.weaponId;
      const doneOrderId = smith.activeCraft.orderId ?? null;
      const maxSlots = getDisplaySlotsPerWeapon(state);

      let placedAsOrder = false;
      if (doneOrderId && doesOrderStillNeedReadySlot(state, doneOrderId, doneWeapon)) {
        if (!state.orderReadyBuffer) state.orderReadyBuffer = [];
        state.orderReadyBuffer.push({ orderId: doneOrderId, weaponId: doneWeapon });
        placedAsOrder = true;
      }

      if (!placedAsOrder) {
        if (toReadyBuffer) {
          if (state.inventory[doneWeapon] + state.readyBuffer[doneWeapon] < maxSlots) {
            state.readyBuffer[doneWeapon] += 1;
          } else if (doneOrderId) {
            const refund = WEAPONS[doneWeapon].craftCost;
            state.gold += refund;
            state.totalCraftSpent = Math.max(0, state.totalCraftSpent - refund);
            state.totalProfit += refund;
          }
        } else if (state.inventory[doneWeapon] < maxSlots) {
          state.inventory[doneWeapon] += 1;
        }
      }

      completed.push({
        smithIndex,
        weaponId: doneWeapon,
        orderId: placedAsOrder ? doneOrderId : null,
      });

      if (smith.craftQueue.length > 0) {
        const nextWeapon = smith.craftQueue.shift()!;
        const nextOrderId = smith.craftQueueOrderIds?.shift() ?? null;
        smith.activeCraft = createCraftJob(nextWeapon, state, smithIndex, nextOrderId);
      } else {
        smith.activeCraft = null;
      }
    } else {
      smith.activeCraft.elapsed += remainingDt;
      remainingDt = 0;
    }
  }
  syncLegacyCraftFields(state);
  return completed;
}

export function advanceAllBlacksmiths(
  state: ShopSaveState,
  dt: number,
  options: { toReadyBuffer?: boolean } = {},
): CraftCompletionEvent[] {
  const events: CraftCompletionEvent[] = [];
  const visibleCount = getVisibleBlacksmithCount(state.shopTier ?? 1);
  for (let i = 0; i < visibleCount; i++) {
    const smith = state.blacksmiths[i];
    if (!smith.unlocked) continue;
    const done = advanceBlacksmithCraftingDetailed(state, smith.id, dt, options);
    events.push(...done);
  }
  return events;
}

export function advanceCrafting(
  state: ShopSaveState,
  dt: number,
  options: { toReadyBuffer?: boolean } = {},
): WeaponId[] {
  return advanceAllBlacksmiths(state, dt, options).map((ev) => ev.weaponId);
}

export function getTotalReadyCount(
  state: Pick<ShopSaveState, 'readyBuffer'> &
    Partial<Pick<ShopSaveState, 'shopTier' | 'orderReadyBuffer'>>,
): number {
  let total = 0;
  const tier = state.shopTier ?? 1;
  for (const id of getUnlockedWeaponsForTier(tier)) {
    total += state.readyBuffer[id] ?? 0;
  }
  total += state.orderReadyBuffer?.length ?? 0;
  return total;
}

export function canPlaceWeaponOnRack(
  state: Pick<ShopSaveState, 'shopTier' | 'inventory' | 'upgrades'>,
  weaponId: WeaponId,
  targetRackType?: WeaponMaterial,
): boolean {
  const tier = state.shopTier ?? 1;
  if (!isWeaponUnlockedForTier(weaponId, tier)) return false;
  if (targetRackType && !canPlaceWeaponOnRackType(weaponId, targetRackType)) {
    return false;
  }
  if (!targetRackType && tier === 1 && WEAPONS[weaponId].material !== 'wood') {
    return false;
  }
  const maxSlots = getDisplaySlotsPerWeapon(state);
  return (state.inventory[weaponId] ?? 0) < maxSlots;
}

export function getStockerTargetWeapons(state: Pick<ShopSaveState, 'shopTier'>): WeaponId[] {
  return getCraftableWeaponsForTier(state.shopTier ?? 1);
}

export function pickNextReadyWeaponForStocker(
  state: Pick<ShopSaveState, 'shopTier' | 'readyBuffer' | 'inventory' | 'upgrades'>,
): WeaponId | null {
  const tier = state.shopTier ?? 1;
  const targetRackType: WeaponMaterial = getRackTypeForShopTier(tier);
  for (const wId of getStockerTargetWeapons(state)) {
    if ((state.readyBuffer[wId] ?? 0) > 0 && canPlaceWeaponOnRack(state, wId, targetRackType)) {
      return wId;
    }
  }
  return null;
}

export function takeReadyWeaponForStocker(state: ShopSaveState): WeaponId | null {
  const next = pickNextReadyWeaponForStocker(state);
  if (!next) return null;
  state.readyBuffer[next] -= 1;
  return next;
}

export function takeReadyWeapon(
  state: ShopSaveState,
  preferred?: WeaponId,
): WeaponId | null {
  if (preferred && isWeaponUnlockedForTier(preferred, state.shopTier) && state.readyBuffer[preferred] > 0) {
    state.readyBuffer[preferred] -= 1;
    return preferred;
  }
  // In Tier 2+, prioritize stone weapons before any leftover wooden weapons on the pickup bench
  const prioritized =
    state.shopTier >= 2
      ? [
          ...getCraftableWeaponsForTier(state.shopTier),
          ...getUnlockedWeaponsForTier(state.shopTier).filter(
            (w) => !isWeaponCraftableForTier(w, state.shopTier),
          ),
        ]
      : getUnlockedWeaponsForTier(state.shopTier);

  for (const w of prioritized) {
    if (state.readyBuffer[w] > 0) {
      state.readyBuffer[w] -= 1;
      return w;
    }
  }
  return null;
}

export function placeWeaponOnRack(
  state: ShopSaveState,
  weaponId: WeaponId,
  targetRackType?: WeaponMaterial,
): boolean {
  if (!canPlaceWeaponOnRack(state, weaponId, targetRackType)) return false;
  state.inventory[weaponId] += 1;
  return true;
}

export function canPurchaseUpgrade(
  state: Pick<ShopSaveState, 'gold' | 'upgrades'>,
  upgradeId: UpgradeId,
): { ok: boolean; cost: number; reason?: 'maxed' | 'no_gold' } {
  const def = UPGRADES[upgradeId];
  const level = state.upgrades[upgradeId];
  if (level >= def.maxLevel) {
    return { ok: false, cost: 0, reason: 'maxed' };
  }
  const cost = getUpgradeCost(upgradeId, level);
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function purchaseUpgrade(state: ShopSaveState, upgradeId: UpgradeId): boolean {
  const check = canPurchaseUpgrade(state, upgradeId);
  if (!check.ok) return false;

  state.gold -= check.cost;
  state.upgrades[upgradeId] += 1;

  if (upgradeId === 'craftSpeed') {
    for (const smith of state.blacksmiths) {
      if (smith.activeCraft) {
        const progress =
          smith.activeCraft.duration > 0
            ? smith.activeCraft.elapsed / smith.activeCraft.duration
            : 0;
        const newDuration = getEffectiveCraftDuration(smith.activeCraft.weaponId, state, smith.id);
        smith.activeCraft.duration = newDuration;
        smith.activeCraft.elapsed = progress * newDuration;
      }
    }
    syncLegacyCraftFields(state);
  }
  return true;
}

export function canUnlockOffice(
  state: Pick<ShopSaveState, 'gold' | 'officeUnlocked'>,
): { ok: boolean; cost: number; reason?: 'already_unlocked' | 'no_gold' } {
  if (state.officeUnlocked) {
    return { ok: false, cost: 0, reason: 'already_unlocked' };
  }
  if (state.gold < OFFICE_UNLOCK_COST) {
    return { ok: false, cost: OFFICE_UNLOCK_COST, reason: 'no_gold' };
  }
  return { ok: true, cost: OFFICE_UNLOCK_COST };
}

export function unlockOffice(state: ShopSaveState): boolean {
  const check = canUnlockOffice(state);
  if (!check.ok) return false;
  state.gold -= check.cost;
  state.officeUnlocked = true;
  return true;
}

export function getStaffUpgradeCost(role: StaffRole, currentLevel: number): number {
  const def = STAFF_DEFS[role];
  return Math.round(def.upgradeBaseCost * Math.pow(def.upgradeCostMultiplier, Math.max(0, currentLevel - 1)));
}

export function canHireStaff(
  state: Pick<ShopSaveState, 'gold' | 'officeUnlocked' | 'staff'>,
  role: StaffRole,
): { ok: boolean; cost: number; reason?: 'office_locked' | 'already_hired' | 'no_gold' } {
  const cost = STAFF_DEFS[role].hireCost;
  if (!state.officeUnlocked) {
    return { ok: false, cost, reason: 'office_locked' };
  }
  if (state.staff[role].hired) {
    return { ok: false, cost: 0, reason: 'already_hired' };
  }
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function hireStaff(state: ShopSaveState, role: StaffRole): boolean {
  const check = canHireStaff(state, role);
  if (!check.ok) return false;
  state.gold -= check.cost;
  state.staff[role].hired = true;
  state.staff[role].level = 1;
  state.staff[role].autoActive = true;

  if (role === 'producer') {
    for (const smith of state.blacksmiths) {
      if (smith.activeCraft) {
        const progress =
          smith.activeCraft.duration > 0
            ? smith.activeCraft.elapsed / smith.activeCraft.duration
            : 0;
        const newDuration = getEffectiveCraftDuration(smith.activeCraft.weaponId, state, smith.id);
        smith.activeCraft.duration = newDuration;
        smith.activeCraft.elapsed = progress * newDuration;
      }
    }
    syncLegacyCraftFields(state);
  }
  return true;
}

export function canUpgradeStaff(
  state: Pick<ShopSaveState, 'gold' | 'officeUnlocked' | 'staff'>,
  role: StaffRole,
): { ok: boolean; cost: number; reason?: 'not_hired' | 'maxed' | 'no_gold' } {
  const member = state.staff[role];
  if (!member.hired) {
    return { ok: false, cost: STAFF_DEFS[role].hireCost, reason: 'not_hired' };
  }
  if (member.level >= STAFF_DEFS[role].maxLevel) {
    return { ok: false, cost: 0, reason: 'maxed' };
  }
  const cost = getStaffUpgradeCost(role, member.level);
  if (state.gold < cost) {
    return { ok: false, cost, reason: 'no_gold' };
  }
  return { ok: true, cost };
}

export function upgradeStaff(state: ShopSaveState, role: StaffRole): boolean {
  const check = canUpgradeStaff(state, role);
  if (!check.ok) return false;
  state.gold -= check.cost;
  state.staff[role].level += 1;

  if (role === 'producer') {
    for (const smith of state.blacksmiths) {
      if (smith.activeCraft) {
        const progress =
          smith.activeCraft.duration > 0
            ? smith.activeCraft.elapsed / smith.activeCraft.duration
            : 0;
        const newDuration = getEffectiveCraftDuration(smith.activeCraft.weaponId, state, smith.id);
        smith.activeCraft.duration = newDuration;
        smith.activeCraft.elapsed = progress * newDuration;
      }
    }
    syncLegacyCraftFields(state);
  }
  return true;
}

export function getTotalSalaryPerCycle(state: Pick<ShopSaveState, 'staff'>): number {
  let total = 0;
  for (const role of STAFF_ORDER) {
    if (state.staff[role].hired) {
      total += STAFF_DEFS[role].salaryPerCycle;
    }
  }
  return total;
}

export function applySalaryCycle(state: ShopSaveState): number {
  const due = getTotalSalaryPerCycle(state);
  if (due <= 0) return 0;
  const paid = Math.min(state.gold, due);
  state.gold -= paid;
  state.totalSalariesPaid += paid;
  state.totalProfit -= paid;
  return paid;
}

export function getStockerWalkSpeed(state: Pick<ShopSaveState, 'staff'>): number {
  const lvl = state.staff.stocker.hired ? state.staff.stocker.level : 1;
  return 3.1 + 0.65 * (Math.max(1, lvl) - 1);
}

export function pickAutoCraftWeaponForSmith(
  state: ShopSaveState,
  smithIndex: 0 | 1 | 2,
): WeaponId | null {
  if (smithIndex + 1 > getVisibleBlacksmithCount(state.shopTier ?? 1)) return null;
  const smith = state.blacksmiths[smithIndex];
  if (!smith.unlocked || !smith.autoActive) return null;
  if (smith.activeCraft || smith.craftQueue.length > 0) return null;

  if (
    smith.preferredWeapon !== 'auto' &&
    isWeaponCraftableForTier(smith.preferredWeapon, state.shopTier) &&
    canCraftOnBlacksmith(state, smithIndex, smith.preferredWeapon).ok
  ) {
    return smith.preferredWeapon;
  }

  const craftable = getCraftableWeaponsForTier(state.shopTier);
  const sorted = [...craftable].sort((a, b) => {
    const stockDiff = countCommittedWeaponStock(state, a) - countCommittedWeaponStock(state, b);
    if (stockDiff !== 0) return stockDiff;
    return WEAPONS[b].sellPrice - WEAPONS[a].sellPrice;
  });
  for (const w of sorted) {
    if (canCraftOnBlacksmith(state, smithIndex, w).ok) {
      return w;
    }
  }
  return null;
}

export function pickAutoCraftWeaponForProducer(state: ShopSaveState): WeaponId | null {
  if (!state.staff.producer.hired || !state.staff.producer.autoActive) return null;
  const visibleCount = getVisibleBlacksmithCount(state.shopTier ?? 1);
  for (let i = 0; i < visibleCount; i++) {
    const smith = state.blacksmiths[i];
    if (!smith.unlocked) continue;
    const picked = pickAutoCraftWeaponForSmith(state, smith.id);
    if (picked) return picked;
  }
  return null;
}

export function completeWeaponSale(state: ShopSaveState, weaponId: WeaponId): number {
  const price = getEffectiveSellPrice(weaponId, state);
  state.gold += price;
  state.totalRevenue += price;
  state.totalProfit += price;
  state.customersServed += 1;
  state.weaponsSoldCount += 1;
  state.regularSalesRevenue = (state.regularSalesRevenue ?? 0) + price;
  if (!state.soldByWeapon) {
    state.soldByWeapon = createZeroWeaponMap(0);
  }
  state.soldByWeapon[weaponId] = (state.soldByWeapon[weaponId] ?? 0) + 1;
  return price;
}

export function completeCustomerCartSale(
  state: ShopSaveState,
  weapons: WeaponId[],
): { soldWeapon: WeaponId; soldWeapons: WeaponId[]; earned: number } | null {
  const validWeapons = weapons.filter((w) => Boolean(w));
  if (validWeapons.length === 0) return null;

  if (!state.soldByWeapon) {
    state.soldByWeapon = createZeroWeaponMap(0);
  }

  let totalEarned = 0;
  for (const wId of validWeapons) {
    const price = getEffectiveSellPrice(wId, state);
    totalEarned += price;
    state.soldByWeapon[wId] = (state.soldByWeapon[wId] ?? 0) + 1;
  }

  state.gold += totalEarned;
  state.totalRevenue += totalEarned;
  state.totalProfit += totalEarned;
  state.regularSalesRevenue = (state.regularSalesRevenue ?? 0) + totalEarned;
  state.customersServed += 1;
  state.weaponsSoldCount += validWeapons.length;

  return {
    soldWeapon: validWeapons[0],
    soldWeapons: validWeapons,
    earned: totalEarned,
  };
}

export function recordCustomerLeftWithoutBuying(state: ShopSaveState): void {
  state.customersLeftWithoutBuying = (state.customersLeftWithoutBuying ?? 0) + 1;
}

export function getTopSellingWeapon(
  state: Partial<Pick<ShopSaveState, 'soldByWeapon'>>,
): { weaponId: WeaponId; count: number } | null {
  if (!state.soldByWeapon) return null;
  let bestWeapon: WeaponId | null = null;
  let bestCount = 0;
  for (const wId of WEAPON_ORDER) {
    const count = state.soldByWeapon[wId] ?? 0;
    if (count > bestCount) {
      bestCount = count;
      bestWeapon = wId;
    }
  }
  return bestWeapon ? { weaponId: bestWeapon, count: bestCount } : null;
}

export interface CustomerProfileRoll {
  buyerProfile: CustomerBuyerProfile;
  walkSpeedMultiplier: number;
  desiredQuantity: number;
  maxBrowseRacks: number;
  browseDurationSeconds: number;
}

export function rollCustomerBuyerProfile(
  kind: CustomerKind,
  totalStock: number,
  rand: () => number = Math.random,
): CustomerProfileRoll {
  if (kind === 'golden') {
    return {
      buyerProfile: 'collector',
      walkSpeedMultiplier: 1.0,
      desiredQuantity: 1,
      maxBrowseRacks: 1,
      browseDurationSeconds: 1.05,
    };
  }

  const r = rand();
  let buyerProfile: CustomerBuyerProfile = 'direct';
  if (r < 0.45) {
    buyerProfile = 'direct';
  } else if (r < 0.72) {
    buyerProfile = 'browser';
  } else if (r < 0.88) {
    buyerProfile = 'bulk';
  } else {
    buyerProfile = 'collector';
  }

  const speedJitter = (rand() - 0.5) * 0.16;
  const baseSpeed =
    buyerProfile === 'direct'
      ? 1.06
      : buyerProfile === 'browser'
        ? 0.94
        : buyerProfile === 'bulk'
          ? 0.98
          : 1.02;
  const walkSpeedMultiplier = Number(Math.max(0.88, Math.min(1.16, baseSpeed + speedJitter)).toFixed(2));

  const canBuyMulti =
    totalStock >= 2 &&
    (buyerProfile === 'bulk' || (buyerProfile === 'collector' && totalStock >= 3 && rand() < 0.45));
  const desiredQuantity = canBuyMulti ? 2 : 1;
  const maxBrowseRacks = buyerProfile === 'browser' ? 2 : 1;
  const browseDurationSeconds =
    buyerProfile === 'direct'
      ? 0.72
      : buyerProfile === 'browser'
        ? 1.15
        : buyerProfile === 'bulk'
          ? 0.95
          : 1.05;

  return {
    buyerProfile,
    walkSpeedMultiplier,
    desiredQuantity,
    maxBrowseRacks,
    browseDurationSeconds,
  };
}

export function pickWeaponForCustomerProfile(
  state: ShopSaveState,
  profile: CustomerBuyerProfile,
  options?: {
    excludeCategories?: RackCategoryId[];
    excludeWeapons?: WeaponId[];
    randomValue?: number;
  },
): WeaponId | null {
  const excludeCats = new Set(options?.excludeCategories ?? []);
  const excludeWeps = new Set(options?.excludeWeapons ?? []);
  const randVal = options?.randomValue ?? Math.random();

  const available = getUnlockedWeaponsForTier(state.shopTier).filter((id) => {
    if ((state.inventory[id] ?? 0) <= 0) return false;
    if (excludeWeps.has(id)) return false;
    if (excludeCats.has(WEAPONS[id].category)) return false;
    return true;
  });

  if (available.length === 0) return null;

  if (profile === 'collector') {
    const preferredMat = getRackTypeForShopTier(state.shopTier);
    const highTierPool = available.filter((id) => WEAPONS[id].material === preferredMat);
    const pool = highTierPool.length > 0 ? highTierPool : available;
    const sorted = [...pool].sort(
      (a, b) => getEffectiveSellPrice(b, state) - getEffectiveSellPrice(a, state),
    );
    const topSlice = sorted.slice(0, Math.min(2, sorted.length));
    const idx = Math.min(topSlice.length - 1, Math.floor(randVal * topSlice.length));
    return topSlice[idx];
  }

  if (profile === 'bulk') {
    const abundant = available.filter((id) => (state.inventory[id] ?? 0) >= 2);
    const pool = abundant.length > 0 ? abundant : available;
    const idx = Math.min(pool.length - 1, Math.floor(randVal * pool.length));
    return pool[idx];
  }

  const idx = Math.min(available.length - 1, Math.floor(randVal * available.length));
  return available[idx];
}

export function getTotalDisplayedStock(
  state: Pick<ShopSaveState, 'inventory'> & Partial<Pick<ShopSaveState, 'shopTier'>>,
): number {
  let total = 0;
  const tier = state.shopTier ?? 1;
  for (const id of getUnlockedWeaponsForTier(tier)) {
    total += state.inventory[id] ?? 0;
  }
  return total;
}

export function pickAvailableWeaponForCustomer(
  state: ShopSaveState,
  randomValue: number = Math.random(),
): WeaponId | null {
  const available = getUnlockedWeaponsForTier(state.shopTier).filter((id) => state.inventory[id] > 0);
  if (available.length === 0) return null;
  const idx = Math.min(available.length - 1, Math.floor(randomValue * available.length));
  return available[idx];
}

export function reserveWeaponFromRack(state: ShopSaveState, weaponId: WeaponId): boolean {
  if (state.inventory[weaponId] <= 0) return false;
  state.inventory[weaponId] -= 1;
  return true;
}

export function sanitizeLoadedState(raw: unknown): ShopSaveState {
  const fallback = createInitialShopState();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const safeNum = (v: unknown, def: number, min = 0) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, v) : def;

  const rawTier = typeof obj.shopTier === 'number' ? Math.round(obj.shopTier) : 1;
  const shopTier: ShopTier = rawTier >= 3 ? 3 : rawTier >= 2 ? 2 : 1;
  const shopOpen = obj.shopOpen === undefined ? true : Boolean(obj.shopOpen);

  const invRaw = (obj.inventory && typeof obj.inventory === 'object' ? obj.inventory : {}) as Record<string, unknown>;
  const bufRaw = (obj.readyBuffer && typeof obj.readyBuffer === 'object' ? obj.readyBuffer : {}) as Record<string, unknown>;
  const prodRaw = (obj.productLevels && typeof obj.productLevels === 'object' ? obj.productLevels : {}) as Record<string, unknown>;
  const upgRaw = (obj.upgrades && typeof obj.upgrades === 'object' ? obj.upgrades : {}) as Record<string, unknown>;
  const staffRaw = (obj.staff && typeof obj.staff === 'object' ? obj.staff : {}) as Record<string, unknown>;

  const upgrades: Record<UpgradeId, number> = {
    craftSpeed: Math.min(UPGRADES.craftSpeed.maxLevel, Math.max(1, Math.round(safeNum(upgRaw.craftSpeed, 1, 1)))),
    displayCapacity: Math.min(UPGRADES.displayCapacity.maxLevel, Math.max(1, Math.round(safeNum(upgRaw.displayCapacity, 1, 1)))),
    serviceSpeed: Math.min(UPGRADES.serviceSpeed.maxLevel, Math.max(1, Math.round(safeNum(upgRaw.serviceSpeed, 1, 1)))),
  };

  const sanitizeStaffMember = (role: StaffRole) => {
    const m = (staffRaw[role] && typeof staffRaw[role] === 'object' ? staffRaw[role] : {}) as Record<string, unknown>;
    return {
      hired: Boolean(m.hired),
      level: Math.min(STAFF_DEFS[role].maxLevel, Math.max(1, Math.round(safeNum(m.level, 1, 1)))),
      autoActive: m.autoActive === undefined ? true : Boolean(m.autoActive),
    };
  };

  const staff: Record<StaffRole, { hired: boolean; level: number; autoActive: boolean }> = {
    cashier: sanitizeStaffMember('cashier'),
    producer: sanitizeStaffMember('producer'),
    stocker: sanitizeStaffMember('stocker'),
  };

  const registerLevel = Math.min(
    MAX_REGISTER_LEVEL,
    Math.max(1, Math.round(safeNum(obj.registerLevel, 1, 1))),
  );
  const officeUnlocked = Boolean(obj.officeUnlocked);

  // Migrate legacy pre-redesign weapon IDs safely
  const legacyWeaponAlias: Record<string, WeaponId> = {
    sword: 'woodenSword',
    dagger: 'woodenDagger',
    scimitar: 'woodenSword',
    axe: shopTier >= 2 ? 'stoneAxe' : 'woodenSword',
    warhammer: shopTier >= 2 ? 'stoneWarhammer' : 'woodenSword',
    mace: shopTier >= 2 ? 'stoneWarhammer' : 'woodenDagger',
    spear: shopTier >= 2 ? 'stoneSword' : 'woodenSword',
    halberd: shopTier >= 2 ? 'stoneAxe' : 'woodenSword',
    greatsword: shopTier >= 2 ? 'stoneSword' : 'woodenSword',
    bow: 'woodenDagger',
    crossbow: shopTier >= 2 ? 'stoneDagger' : 'woodenDagger',
    arrows: 'woodenDagger',
  };

  const resolveWeaponKey = (key: unknown): WeaponId | null => {
    if (isWeaponId(key)) return key;
    if (typeof key === 'string' && key in legacyWeaponAlias) {
      const mapped = legacyWeaponAlias[key];
      return isWeaponUnlockedForTier(mapped, shopTier) ? mapped : 'woodenSword';
    }
    return null;
  };

  const isTycoonSave = Boolean(
    obj.tycoon &&
      typeof obj.tycoon === 'object' &&
      (obj.tycoon as Record<string, unknown>).tycoonModeInitialized,
  );
  const maxPerRack = getDisplaySlotsPerWeapon({ upgrades });
  const inventory = createZeroWeaponMap(0);
  const readyBuffer = createZeroWeaponMap(0);
  const productLevels = createZeroWeaponMap(1);

  for (const wId of WEAPON_ORDER) {
    if (isTycoonSave) {
      // Preserve Tycoon built-rack stock across all 6 Stage-1 lines; ensureTycoonModeState clamps to actual rack capacity
      inventory[wId] = Math.min(24, Math.round(safeNum(invRaw[wId], 0, 0)));
      readyBuffer[wId] = Math.min(24, Math.round(safeNum(bufRaw[wId], 0, 0)));
    } else {
      inventory[wId] = isWeaponUnlockedForTier(wId, shopTier)
        ? Math.min(
            maxPerRack,
            Math.round(safeNum(invRaw[wId], fallback.inventory[wId], 0)),
          )
        : 0;
      readyBuffer[wId] = isWeaponUnlockedForTier(wId, shopTier)
        ? Math.min(maxPerRack, Math.round(safeNum(bufRaw[wId], 0, 0)))
        : 0;
    }
    productLevels[wId] = Math.min(
      MAX_PRODUCT_LEVEL,
      Math.max(1, Math.round(safeNum(prodRaw[wId], 1, 1))),
    );
  }

  // Ensure legacy saves preserve starter stock on racks if none of the new keys existed
  if (obj.version !== SAVE_VERSION && getTotalDisplayedStock({ inventory, shopTier }) === 0) {
    inventory.woodenSword = 1;
    inventory.woodenDagger = 1;
  }

  const sanitizeSmith = (
    idx: 0 | 1 | 2,
    rawSmith: unknown,
    legacyActive: unknown,
    legacyQueue: unknown,
  ): BlacksmithSlotState => {
    const s = (rawSmith && typeof rawSmith === 'object' ? rawSmith : {}) as Record<string, unknown>;
    const unlocked = idx === 0 ? true : idx === 1 ? shopTier >= 3 || Boolean(s.unlocked) : Boolean(s.unlocked);
    const level = Math.min(MAX_BLACKSMITH_LEVEL, Math.max(1, Math.round(safeNum(s.level, 1, 1))));
    const autoActive = s.autoActive === undefined ? true : Boolean(s.autoActive);
    const preferredRaw = resolveWeaponKey(s.preferredWeapon);
    const preferredWeapon: WeaponId | 'auto' =
      preferredRaw && isWeaponCraftableForTier(preferredRaw, shopTier) ? preferredRaw : 'auto';

    const acSource = s.activeCraft ?? (idx === 0 ? legacyActive : null);
    let activeCraft: CraftJob | null = null;
    if (acSource && typeof acSource === 'object') {
      const ac = acSource as Record<string, unknown>;
      const resolvedWeapon = resolveWeaponKey(ac.weaponId);
      if (resolvedWeapon && isWeaponUnlockedForTier(resolvedWeapon, shopTier)) {
        const tempSmith: BlacksmithSlotState = {
          id: idx,
          unlocked,
          level,
          autoActive,
          preferredWeapon,
          activeCraft: null,
          craftQueue: [],
        };
        const tempList: [BlacksmithSlotState, BlacksmithSlotState, BlacksmithSlotState] = [
          idx === 0 ? tempSmith : fallback.blacksmiths[0],
          idx === 1 ? tempSmith : fallback.blacksmiths[1],
          idx === 2 ? tempSmith : fallback.blacksmiths[2],
        ];
        const duration = getEffectiveCraftDuration(
          resolvedWeapon,
          { upgrades, staff, blacksmiths: tempList },
          idx,
        );
        activeCraft = {
          id: typeof ac.id === 'string' ? ac.id : `craft_restored_${idx}`,
          weaponId: resolvedWeapon,
          duration,
          elapsed: Math.min(duration, safeNum(ac.elapsed, 0, 0)),
          orderId: typeof ac.orderId === 'string' ? ac.orderId : null,
        };
      }
    }

    const qSource = s.craftQueue ?? (idx === 0 ? legacyQueue : []);
    const qOrderSource = Array.isArray(s.craftQueueOrderIds) ? s.craftQueueOrderIds : [];
    const craftQueue: WeaponId[] = [];
    const craftQueueOrderIds: Array<string | null> = [];
    if (Array.isArray(qSource)) {
      for (let i = 0; i < qSource.length; i++) {
        const rawItem = qSource[i];
        const w = resolveWeaponKey(rawItem);
        if (!w) continue;
        if (isWeaponCraftableForTier(w, shopTier)) {
          if (craftQueue.length < MAX_CRAFT_QUEUE) {
            craftQueue.push(w);
            craftQueueOrderIds.push(typeof qOrderSource[i] === 'string' ? (qOrderSource[i] as string) : null);
          }
        } else if (isWeaponUnlockedForTier(w, shopTier)) {
          cancelledQueueRefund += WEAPONS[w].craftCost;
        }
      }
    }

    return {
      id: idx,
      unlocked,
      level,
      autoActive,
      preferredWeapon,
      activeCraft,
      craftQueue,
      craftQueueOrderIds,
    };
  };

  let cancelledQueueRefund = 0;
  const smithArr = Array.isArray(obj.blacksmiths) ? obj.blacksmiths : [];
  const blacksmiths: [BlacksmithSlotState, BlacksmithSlotState, BlacksmithSlotState] = [
    sanitizeSmith(0, smithArr[0], obj.activeCraft, obj.craftQueue),
    sanitizeSmith(1, smithArr[1], null, []),
    sanitizeSmith(2, smithArr[2], null, []),
  ];

  const sanitizeOrder = (rawOrder: unknown, allowActiveStatus: boolean): SpecialOrder | null => {
    if (!rawOrder || typeof rawOrder !== 'object') return null;
    const o = rawOrder as Record<string, unknown>;
    if (typeof o.id !== 'string' || !o.id) return null;
    const archRaw = o.archetype;
    const archetype: SpecialCustomerArchetype =
      archRaw === 'merchant' || archRaw === 'traveler' || archRaw === 'warrior' ? archRaw : 'merchant';
    const timingKind: OrderTimingKind = o.timingKind === 'timed' ? 'timed' : 'untimed';
    const rawItems = Array.isArray(o.items) ? o.items : [];
    const items: OrderItemRequirement[] = [];
    for (const ri of rawItems) {
      if (!ri || typeof ri !== 'object') continue;
      const itemObj = ri as Record<string, unknown>;
      const wId = resolveWeaponKey(itemObj.weaponId);
      if (!wId || !isWeaponUnlockedForTier(wId, shopTier)) continue;
      const required = Math.max(1, Math.min(8, Math.round(safeNum(itemObj.required, 1, 1))));
      const collected = Math.max(0, Math.min(required, Math.round(safeNum(itemObj.collected, 0, 0))));
      items.push({ weaponId: wId, required, collected });
    }
    if (items.length === 0) return null;

    const rawStatus = o.status;
    let status: OrderStatus = allowActiveStatus ? 'active' : 'available';
    if (
      rawStatus === 'available' ||
      rawStatus === 'active' ||
      rawStatus === 'ready' ||
      rawStatus === 'completed' ||
      rawStatus === 'failed' ||
      rawStatus === 'cancelled'
    ) {
      status = rawStatus;
    }
    const allDone = items.every((it) => it.collected >= it.required);
    if (allowActiveStatus && allDone && status === 'active') status = 'ready';

    const durationSeconds =
      timingKind === 'timed' ? Math.max(20, Math.round(safeNum(o.durationSeconds, 90, 20))) : null;
    const remainingSeconds =
      timingKind === 'timed'
        ? Math.max(0, Number(safeNum(o.remainingSeconds, durationSeconds ?? 90, 0).toFixed(2)))
        : null;

    return {
      id: o.id,
      titleKey: typeof o.titleKey === 'string' && o.titleKey ? o.titleKey : 'order_custom',
      archetype,
      timingKind,
      items,
      rewardGold: Math.max(20, Math.round(safeNum(o.rewardGold, 120, 20))),
      durationSeconds,
      remainingSeconds,
      status,
      rewardClaimed: Boolean(o.rewardClaimed),
      createdAt: Math.round(safeNum(o.createdAt, Date.now(), 0)),
    };
  };

  const activeOrders: SpecialOrder[] = [];
  if (Array.isArray(obj.activeOrders)) {
    for (const ro of obj.activeOrders) {
      if (activeOrders.length >= 2) break;
      const clean = sanitizeOrder(ro, true);
      if (clean && !clean.rewardClaimed && (clean.status === 'active' || clean.status === 'ready')) {
        activeOrders.push(clean);
      }
    }
  }
  const activeOrderIds = new Set(activeOrders.map((o) => o.id));

  const boardOrders: SpecialOrder[] = [];
  if (Array.isArray(obj.boardOrders)) {
    for (const ro of obj.boardOrders) {
      if (boardOrders.length >= 4) break;
      const clean = sanitizeOrder(ro, false);
      if (clean && !activeOrderIds.has(clean.id)) {
        clean.status = 'available';
        boardOrders.push(clean);
      }
    }
  }

  const orderReadyBuffer: OrderReadyEntry[] = [];
  if (Array.isArray(obj.orderReadyBuffer)) {
    for (const re of obj.orderReadyBuffer) {
      if (!re || typeof re !== 'object') continue;
      const e = re as Record<string, unknown>;
      const w = resolveWeaponKey(e.weaponId);
      if (typeof e.orderId === 'string' && activeOrderIds.has(e.orderId) && w) {
        orderReadyBuffer.push({ orderId: e.orderId, weaponId: w });
      }
    }
  }

  const claimedGoldenTxIds: string[] = Array.isArray(obj.claimedGoldenTxIds)
    ? obj.claimedGoldenTxIds.filter((v): v is string => typeof v === 'string').slice(-100)
    : [];
  const regularSinceGolden = Math.max(0, Math.round(safeNum(obj.regularSinceGolden, 0, 0)));

  const pRaw = (obj.playerPos && typeof obj.playerPos === 'object' ? obj.playerPos : {}) as Record<string, unknown>;
  const px =
    typeof pRaw.x === 'number' && Number.isFinite(pRaw.x)
      ? Math.max(-11.0, Math.min(28.0, pRaw.x))
      : SHOP_LAYOUT.playerSpawn.x;
  const pz =
    typeof pRaw.z === 'number' && Number.isFinite(pRaw.z)
      ? Math.max(-10.0, Math.min(14.2, pRaw.z))
      : SHOP_LAYOUT.playerSpawn.z;
  const pRotY = typeof pRaw.rotY === 'number' && Number.isFinite(pRaw.rotY) ? pRaw.rotY : 0;

  const baseGold = Math.round(safeNum(obj.gold, fallback.gold, 0));
  const baseCraftSpent = Math.round(safeNum(obj.totalCraftSpent, 0, 0));
  const baseProfit =
    typeof obj.totalProfit === 'number' && Number.isFinite(obj.totalProfit)
      ? Math.round(obj.totalProfit)
      : 0;

  const soldRaw = (obj.soldByWeapon && typeof obj.soldByWeapon === 'object' ? obj.soldByWeapon : {}) as Record<string, unknown>;
  const soldByWeapon = createZeroWeaponMap(0);
  for (const wId of WEAPON_ORDER) {
    soldByWeapon[wId] = Math.round(safeNum(soldRaw[wId], 0, 0));
  }

  const sanitized: ShopSaveState = {
    version: SAVE_VERSION,
    layoutVersion:
      typeof obj.layoutVersion === 'number' && Number.isFinite(obj.layoutVersion)
        ? Math.floor(obj.layoutVersion)
        : undefined,
    shopTier,
    shopOpen,
    gold: baseGold + cancelledQueueRefund,
    totalRevenue: Math.round(safeNum(obj.totalRevenue, 0, 0)),
    totalProfit: baseProfit + cancelledQueueRefund,
    totalCraftSpent: Math.max(0, baseCraftSpent - cancelledQueueRefund),
    totalSalariesPaid: Math.round(safeNum(obj.totalSalariesPaid, 0, 0)),
    customersServed: Math.round(safeNum(obj.customersServed, 0, 0)),
    weaponsSoldCount: Math.round(safeNum(obj.weaponsSoldCount, 0, 0)),
    customersLeftWithoutBuying: Math.round(safeNum(obj.customersLeftWithoutBuying, 0, 0)),
    regularSalesRevenue: Math.round(safeNum(obj.regularSalesRevenue, 0, 0)),
    goldenSalesRevenue: Math.round(safeNum(obj.goldenSalesRevenue, 0, 0)),
    soldByWeapon,
    inventory,
    readyBuffer,
    orderReadyBuffer,
    productLevels,
    upgrades,
    registerLevel,
    officeUnlocked,
    staff,
    blacksmiths,
    activeCraft: blacksmiths[0].activeCraft,
    craftQueue: blacksmiths[0].craftQueue,
    activeOrders,
    boardOrders,
    claimedGoldenTxIds,
    regularSinceGolden,
    playerPos: { x: px, z: pz, rotY: pRotY },
    language: obj.language === 'en' ? 'en' : 'ar',
    muted: Boolean(obj.muted),
    tycoon:
      obj.tycoon && typeof obj.tycoon === 'object'
        ? (obj.tycoon as ShopSaveState['tycoon'])
        : undefined,
  };
  return sanitized;
}

export function saveGameState(state: ShopSaveState, storage?: Pick<Storage, 'setItem'>): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.setItem(SAVE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function loadGameState(storage?: Pick<Storage, 'getItem'>): ShopSaveState {
  try {
    const usingBrowserStorage = !storage && typeof window !== 'undefined';
    const target = storage ?? (usingBrowserStorage ? window.localStorage : undefined);
    const raw = target?.getItem(SAVE_STORAGE_KEY);
    const state = raw ? sanitizeLoadedState(JSON.parse(raw)) : createInitialShopState();
    const migrated = migrateSaveToUnifiedLayout(state);
    if (usingBrowserStorage) {
      const bonusKey = 'fantasy_weapon_shop_tycoon_bonus_7m_v1';
      if (!window.localStorage.getItem(bonusKey)) {
        state.gold = Math.max(state.gold, 7_000_000);
        window.localStorage.setItem(bonusKey, '1');
        saveGameState(state, window.localStorage);
      } else if (migrated) {
        saveGameState(state, window.localStorage);
      }
    }
    return state;
  } catch {
    return createInitialShopState();
  }
}

export function clearGameState(storage?: Pick<Storage, 'removeItem'>): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
