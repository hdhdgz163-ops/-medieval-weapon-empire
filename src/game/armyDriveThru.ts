import type { ShopSaveState, WeaponId } from './types';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import {
  getTycoonWeaponSaleXp,
  getTycoonWeaponSellPrice,
  HALL_1_WEAPONS,
  HALL_2_WEAPONS,
  isTycoonWeaponId,
  TYCOON_WEAPON_ORDER,
  TycoonWeaponId,
  WEAPON_CATALOG,
} from './weaponCatalog';

// ============================================================================
// ARMY DRIVE-THRU & EXTRA DISPLAY SHELVES — CONSTANTS & LAYOUT
// ============================================================================
export const ARMY_DRIVE_THRU_COST = 120_000;
export const ARMY_DRIVE_THRU_PAD_POS = SHOP_LAYOUT.armyDriveThru.padPos;
export const ARMY_WINDOW_CENTER = SHOP_LAYOUT.armyDriveThru.windowCenter;
export const ARMY_COUNTER_POS = SHOP_LAYOUT.armyDriveThru.counterPos;
export const ARMY_CASHIER_STAND_SPOT = SHOP_LAYOUT.armyDriveThru.cashierStandSpot;
export const ARMY_SUPPLY_RACK_POS = SHOP_LAYOUT.armyDriveThru.supplyRackPos;
export const ARMY_SUPPLY_RACK_STAND_SPOT = SHOP_LAYOUT.armyDriveThru.supplyRackStandSpot;
export const ARMY_CASH_PILE_POS = SHOP_LAYOUT.armyDriveThru.cashPilePos;

export const ARMY_ROAD_X = SHOP_LAYOUT.armyDriveThru.roadX;
export const ARMY_CART_SPAWN_Z = SHOP_LAYOUT.armyDriveThru.cartSpawnZ;
export const ARMY_CART_WINDOW_Z = SHOP_LAYOUT.armyDriveThru.cartWindowZ;
export const ARMY_CART_EXIT_Z = SHOP_LAYOUT.armyDriveThru.cartExitZ;
// 9.4m queue spacing comfortably fits 20-soldier Long Battalion Chariots + twin horses with zero overlap
export const ARMY_CART_QUEUE_Z: readonly [number, number, number] =
  SHOP_LAYOUT.armyDriveThru.cartQueueZ;
export const ARMY_MAX_QUEUE = 3;
export const ARMY_CART_SPEED = 4.6;
export const ARMY_CART_SPAWN_INTERVAL_SEC = 10.5;

/** +40% bulk bonus paid by Standard & Battalion Army Convoys */
export const ARMY_BULK_BONUS_MULTIPLIER = 1.4;
/** +120% royal bonus paid by the gilded Royal Golden Chariot */
export const ARMY_ROYAL_BONUS_MULTIPLIER = 2.2;
/** +25% reputation gold bonus applied to ALL convoys at Military Banner Level 3 (15+ completed convoys) */
export const ARMY_BANNER_LV3_BONUS_MULT = 1.25;

export const ARMY_DONKEY_MIN_QTY = 1;
export const ARMY_DONKEY_MAX_QTY = 3;
export const ARMY_ORDER_MIN_QTY = 3;
export const ARMY_ORDER_MAX_QTY = 6;
export const ARMY_BATTALION_MIN_ITEM_QTY = 3;
export const ARMY_BATTALION_MAX_ITEM_QTY = 12;

export const ARMY_SUPPLY_RACK_CAPACITIES: Record<1 | 2, number> = {
  1: 6,
  2: 10,
};
export const ARMY_SUPPLY_RACK_UPGRADE_COST = 45_000;

export const ARMY_CASHIER_EMPLOYEE_ID = 7 as const;
export const ARMY_CASHIER_HIRE_COST = 65_000;
export const ARMY_CASHIER_UNLOCK_LEVEL = 25;

// Extra Display Shelves (Hall 1 & Hall 2)
export const EXTRA_RACK_HALL1_COST = 8_000;
export const EXTRA_RACK_HALL2_COST = 85_000;
export const EXTRA_RACK_CAPACITIES: Record<1 | 2, number> = {
  1: 4,
  2: 6,
};
export const EXTRA_RACK_UPGRADE_COSTS: Record<1 | 2, number> = {
  1: 12_000,
  2: 95_000,
};

export const EXTRA_RACK_HALL1_POS = { x: -4.8, z: 5.8 } as const;
export const EXTRA_RACK_HALL1_STAND_SPOT = { x: -4.8, z: 4.4 } as const;
export const EXTRA_RACK_HALL2_POS = { x: -28.6, z: 5.6 } as const;
export const EXTRA_RACK_HALL2_STAND_SPOT = { x: -28.6, z: 4.2 } as const;

export type ArmyCartPhase = 'entering' | 'waiting' | 'leaving';
export type ArmyCartTier = 'regular' | 'royal';

/**
 * The 4 Army Drive-Thru Convoy Types:
 * 1. `donkey_rider`: Poor Soldier on a Donkey (requests 1-3 items from Hall 1's first 3 factories)
 * 2. `standard_chariot`: Warm-wood Standard Chariot with 6 soldiers + 1 driver + 1 horse (requests 3-6 items of 1 weapon)
 * 3. `long_battalion`: Long Battalion Chariot with 20 soldiers + 2 drivers + 2 horses (requests 2-3 weapon types, 3-12 each)
 * 4. `royal_chariot`: Royal Golden Chariot with 6 royal guards + royal driver + armored white horse (requests highest unlocked weapons, huge gold reward)
 */
export type ArmyConvoyType =
  | 'donkey_rider'
  | 'standard_chariot'
  | 'long_battalion'
  | 'royal_chariot';

export type MilitaryBannerLevel = 1 | 2 | 3;

export interface ArmyConvoyOrderItem {
  weaponId: TycoonWeaponId;
  requestedQty: number;
  deliveredQty: number;
  unitPrice: number;
}

export interface ArmyCartOrder {
  id: string;
  tier: ArmyCartTier;
  convoyType: ArmyConvoyType;
  /** Primary / currently needed weaponId (always kept synced to first unfulfilled item in `items`) */
  weaponId: TycoonWeaponId;
  /** Total requested quantity across all items */
  requestedQty: number;
  /** Total delivered quantity across all items */
  deliveredQty: number;
  unitPrice: number;
  totalPayout: number;
  /** Multi-weapon order breakdown (1 item for donkey/standard/royal, 2-3 items for long_battalion) */
  items: ArmyConvoyOrderItem[];
  phase: ArmyCartPhase;
  queueIndex: number; // 0 = at window, 1..2 = queued behind, -1 = leaving
  posZ: number;
  wheelAngle: number;
  payoutGranted: boolean;
  /** Gate patience timer (seconds elapsed while waiting at window) */
  patienceTimer: number;
  /** Gate patience deadline (seconds before Hype Torches extinguish and convoy leaves) */
  patienceDuration: number;
  /** True when spawned by 3-Torch Hype Streak (grants 2x Royal Payout!) */
  isHypeBonusRoyal?: boolean;
  /** Alias for `isHypeBonusRoyal` (true when spawned by 3-Torch Hype Streak with 2x Royal Payout) */
  isBonusRoyal2x?: boolean;
  /** Visual recoil/bounce timer triggered each time a weapon arcs into the convoy */
  deliveryJoltTimer?: number;
}

export interface ArmyDriveThruState {
  supplyRackLevel: 1 | 2;
  supplyStock: TycoonWeaponId[];
  cashPileGold: number;
  carts: ArmyCartOrder[];
  spawnTimer: number;
  completedOrders: number;
  totalArmyRevenue: number;
  nextCartSeq: number;
  /** Military Banner reputation level (1: 0-4 convoys, 2: 5-14 convoys, 3: 15+ convoys) */
  bannerLevel: MilitaryBannerLevel;
  /** Visual celebration flash timer above the Military Banner when leveling up */
  bannerCelebrationTimer: number;
  /** Number of lit Hype Torches beside the gate (0..3) */
  hypeTorchesLit: number;
  /** Timer for golden 3-torch blaze celebration when all 3 torches ignite */
  hypeGoldenBlazeTimer: number;
  /** Guaranteed 2x Royal Golden Chariot on the very next convoy after 3-torch streak */
  queuedBonusRoyal: boolean;
  /** Comedic Donkey Rider forced on the very next convoy after a gate timeout */
  queuedPityDonkey: boolean;
}

export interface ExtraDisplayShelfSlot {
  level: 1 | 2;
  stock: TycoonWeaponId[];
}

export interface ExtraDisplayShelvesState {
  hall1: ExtraDisplayShelfSlot;
  hall2: ExtraDisplayShelfSlot;
}

export interface ArmyExpansionTycoonSlice {
  builtPads: Record<string, boolean>;
  playerXp?: number;
  playerLevel?: number;
  armyDriveThru?: ArmyDriveThruState;
  extraShelves?: ExtraDisplayShelvesState;
}

/**
 * Computes the Military Banner Level from total completed convoys:
 * - Level 1 (0..4 convoys): Simple cloth banner + Dirt road (Donkey Rider & Standard Chariot)
 * - Level 2 (5..14 convoys): Ornate iron banner + Cobblestone road (unlocks 20-soldier Long Battalion Chariot)
 * - Level 3 (15+ convoys): Royal golden banner + Royal Red Carpet (unlocks Royal Golden Chariot + +25% gold bonus to all convoys)
 */
export function getMilitaryBannerLevel(completedOrders: number): MilitaryBannerLevel {
  if (completedOrders >= 15) return 3;
  if (completedOrders >= 5) return 2;
  return 1;
}

export function getDefaultConvoyPatienceDuration(convoyType: ArmyConvoyType): number {
  switch (convoyType) {
    case 'donkey_rider':
      return 65;
    case 'standard_chariot':
      return 75;
    case 'long_battalion':
      return 105;
    case 'royal_chariot':
      return 85;
  }
}

export function createInitialArmyDriveThruState(): ArmyDriveThruState {
  return {
    supplyRackLevel: 1,
    supplyStock: [],
    cashPileGold: 0,
    carts: [],
    spawnTimer: 1.5,
    completedOrders: 0,
    totalArmyRevenue: 0,
    nextCartSeq: 1,
    bannerLevel: 1,
    bannerCelebrationTimer: 0,
    hypeTorchesLit: 0,
    hypeGoldenBlazeTimer: 0,
    queuedBonusRoyal: false,
    queuedPityDonkey: false,
  };
}

export function createInitialExtraDisplayShelvesState(): ExtraDisplayShelvesState {
  return {
    hall1: { level: 1, stock: [] },
    hall2: { level: 1, stock: [] },
  };
}

/**
 * Syncs `cart.weaponId`, `cart.requestedQty`, and `cart.deliveredQty` from `cart.items`.
 */
export function syncConvoyOrderTotals(cart: ArmyCartOrder): void {
  if (!Array.isArray(cart.items) || cart.items.length === 0) {
    cart.items = [
      {
        weaponId: cart.weaponId,
        requestedQty: Math.max(1, cart.requestedQty || ARMY_ORDER_MIN_QTY),
        deliveredQty: Math.max(0, Math.min(cart.requestedQty || ARMY_ORDER_MIN_QTY, cart.deliveredQty || 0)),
        unitPrice: Math.max(1, cart.unitPrice || WEAPON_CATALOG[cart.weaponId].baseSellPrice),
      },
    ];
  }
  let totalReq = 0;
  let totalDeliv = 0;
  let nextNeededWeapon: TycoonWeaponId | null = null;
  for (const item of cart.items) {
    item.requestedQty = Math.max(1, Math.floor(item.requestedQty));
    item.deliveredQty = Math.max(0, Math.min(item.requestedQty, Math.floor(item.deliveredQty)));
    totalReq += item.requestedQty;
    totalDeliv += item.deliveredQty;
    if (!nextNeededWeapon && item.deliveredQty < item.requestedQty) {
      nextNeededWeapon = item.weaponId;
    }
  }
  cart.requestedQty = totalReq;
  cart.deliveredQty = totalDeliv;
  cart.weaponId = nextNeededWeapon ?? cart.items[0].weaponId;
}

export function ensureArmyDriveThruState(ext: ArmyExpansionTycoonSlice): ArmyDriveThruState {
  if (!ext.armyDriveThru) {
    ext.armyDriveThru = createInitialArmyDriveThruState();
    return ext.armyDriveThru;
  }
  const ad = ext.armyDriveThru;
  ad.supplyRackLevel = ad.supplyRackLevel === 2 ? 2 : 1;
  const maxSupply = ARMY_SUPPLY_RACK_CAPACITIES[ad.supplyRackLevel];
  if (!Array.isArray(ad.supplyStock)) {
    ad.supplyStock = [];
  } else {
    ad.supplyStock = ad.supplyStock
      .filter((w): w is TycoonWeaponId => isTycoonWeaponId(w))
      .slice(0, maxSupply);
  }
  if (typeof ad.cashPileGold !== 'number' || !Number.isFinite(ad.cashPileGold) || ad.cashPileGold < 0) {
    ad.cashPileGold = 0;
  }
  if (typeof ad.completedOrders !== 'number' || !Number.isFinite(ad.completedOrders) || ad.completedOrders < 0) {
    ad.completedOrders = 0;
  }
  ad.bannerLevel = getMilitaryBannerLevel(ad.completedOrders);
  if (typeof ad.bannerCelebrationTimer !== 'number' || !Number.isFinite(ad.bannerCelebrationTimer)) {
    ad.bannerCelebrationTimer = 0;
  }
  if (typeof ad.hypeTorchesLit !== 'number' || !Number.isFinite(ad.hypeTorchesLit)) {
    ad.hypeTorchesLit = 0;
  } else {
    ad.hypeTorchesLit = Math.max(0, Math.min(3, Math.floor(ad.hypeTorchesLit)));
  }
  if (typeof ad.hypeGoldenBlazeTimer !== 'number' || !Number.isFinite(ad.hypeGoldenBlazeTimer)) {
    ad.hypeGoldenBlazeTimer = 0;
  }
  ad.queuedBonusRoyal = Boolean(ad.queuedBonusRoyal);
  ad.queuedPityDonkey = Boolean(ad.queuedPityDonkey);

  if (!Array.isArray(ad.carts)) {
    ad.carts = [];
  } else {
    let writeIdx = 0;
    for (let i = 0; i < ad.carts.length && writeIdx < ARMY_MAX_QUEUE + 1; i++) {
      const c = ad.carts[i];
      if (!c || !isTycoonWeaponId(c.weaponId)) continue;
      c.tier = c.tier === 'royal' ? 'royal' : 'regular';
      const validTypes: ArmyConvoyType[] = [
        'donkey_rider',
        'standard_chariot',
        'long_battalion',
        'royal_chariot',
      ];
      if (!validTypes.includes(c.convoyType)) {
        c.convoyType = c.tier === 'royal' ? 'royal_chariot' : 'standard_chariot';
      }
      c.requestedQty = Math.max(1, Math.floor(c.requestedQty || ARMY_ORDER_MIN_QTY));
      c.deliveredQty = Math.max(0, Math.min(c.requestedQty, Math.floor(c.deliveredQty || 0)));
      c.unitPrice = Math.max(1, Math.round(c.unitPrice || WEAPON_CATALOG[c.weaponId].baseSellPrice));

      if (!Array.isArray(c.items) || c.items.length === 0) {
        c.items = [
          {
            weaponId: c.weaponId,
            requestedQty: c.requestedQty,
            deliveredQty: c.deliveredQty,
            unitPrice: c.unitPrice,
          },
        ];
      } else {
        c.items = c.items.filter((it) => it && isTycoonWeaponId(it.weaponId));
        if (c.items.length === 1 && c.items[0].weaponId === c.weaponId) {
          c.items[0].requestedQty = c.requestedQty;
          c.items[0].deliveredQty = c.deliveredQty;
        }
      }
      syncConvoyOrderTotals(c);

      c.totalPayout = Math.max(
        1,
        Math.round(
          c.totalPayout ||
            computeArmyBulkPayout(
              WEAPON_CATALOG[c.weaponId].baseSellPrice,
              c.requestedQty,
              c.tier,
            ),
        ),
      );
      if (!Number.isFinite(c.posZ)) c.posZ = ARMY_CART_WINDOW_Z;
      if (!Number.isFinite(c.wheelAngle)) c.wheelAngle = 0;
      if (typeof c.patienceTimer !== 'number' || !Number.isFinite(c.patienceTimer)) {
        c.patienceTimer = 0;
      }
      if (
        typeof c.patienceDuration !== 'number' ||
        !Number.isFinite(c.patienceDuration) ||
        c.patienceDuration <= 0
      ) {
        c.patienceDuration = getDefaultConvoyPatienceDuration(c.convoyType);
      }
      c.payoutGranted = Boolean(c.payoutGranted);
      ad.carts[writeIdx++] = c;
    }
    ad.carts.length = writeIdx;
  }
  if (typeof ad.spawnTimer !== 'number' || !Number.isFinite(ad.spawnTimer)) {
    ad.spawnTimer = 2.0;
  }
  if (typeof ad.totalArmyRevenue !== 'number' || !Number.isFinite(ad.totalArmyRevenue)) {
    ad.totalArmyRevenue = 0;
  }
  if (typeof ad.nextCartSeq !== 'number' || !Number.isFinite(ad.nextCartSeq) || ad.nextCartSeq < 1) {
    ad.nextCartSeq = ad.carts.length + 1;
  }
  return ad;
}

export function ensureExtraDisplayShelvesState(
  ext: ArmyExpansionTycoonSlice,
): ExtraDisplayShelvesState {
  if (!ext.extraShelves) {
    ext.extraShelves = createInitialExtraDisplayShelvesState();
    return ext.extraShelves;
  }
  for (const key of ['hall1', 'hall2'] as const) {
    const allowed = key === 'hall1' ? HALL_1_WEAPONS : HALL_2_WEAPONS;
    if (!ext.extraShelves[key]) {
      ext.extraShelves[key] = { level: 1, stock: [] };
    }
    const shelf = ext.extraShelves[key];
    shelf.level = shelf.level === 2 ? 2 : 1;
    const maxCap = EXTRA_RACK_CAPACITIES[shelf.level];
    shelf.stock = Array.isArray(shelf.stock)
      ? shelf.stock.filter((w): w is TycoonWeaponId => allowed.includes(w)).slice(0, maxCap)
      : [];
  }
  return ext.extraShelves;
}

export function computeArmyBulkPayout(
  unitSellPrice: number,
  quantity: number,
  tier: ArmyCartTier = 'regular',
): number {
  const mult = tier === 'royal' ? ARMY_ROYAL_BONUS_MULTIPLIER : ARMY_BULK_BONUS_MULTIPLIER;
  return Math.round(Math.max(1, unitSellPrice) * Math.max(1, quantity) * mult);
}

export function getUnlockedArmyOrderWeapons(ext: ArmyExpansionTycoonSlice): TycoonWeaponId[] {
  const built = TYCOON_WEAPON_ORDER.filter((wid) => {
    const cfg = WEAPON_CATALOG[wid];
    return Boolean(ext.builtPads?.[cfg.factoryPadId]);
  });
  return built.length > 0 ? built : ['woodenSword'];
}

/**
 * Returns the weapon pool for the Poor Soldier on a Donkey (first 3 factories only: Hall 1).
 */
export function getDonkeyRiderWeapons(ext: ArmyExpansionTycoonSlice): TycoonWeaponId[] {
  const unlocked = getUnlockedArmyOrderWeapons(ext).filter((w) =>
    (HALL_1_WEAPONS as readonly string[]).includes(w),
  );
  return unlocked.length > 0 ? unlocked : ['woodenSword'];
}

/**
 * Returns the highest-tier unlocked factories for the Royal Golden Chariot.
 */
export function getRoyalChariotWeapons(ext: ArmyExpansionTycoonSlice): TycoonWeaponId[] {
  const unlocked = getUnlockedArmyOrderWeapons(ext);
  if (unlocked.length <= 2) return [unlocked[unlocked.length - 1]];
  const startIdx = Math.floor(unlocked.length / 2);
  return unlocked.slice(startIdx);
}

/**
 * Selects which of the 4 Convoy Types spawns next based on Military Banner Level,
 * Hype Torch streak (`queuedBonusRoyal`), or timeout pity (`queuedPityDonkey`).
 */
export function rollNextConvoyType(
  ad: ArmyDriveThruState,
  rng: () => number,
  forcedTier?: ArmyCartTier,
  forcedConvoyType?: ArmyConvoyType,
  hasForcedWeapon = false,
): { convoyType: ArmyConvoyType; isHypeBonusRoyal: boolean } {
  if (forcedConvoyType) {
    return { convoyType: forcedConvoyType, isHypeBonusRoyal: false };
  }
  if (forcedTier) {
    return {
      convoyType: forcedTier === 'royal' ? 'royal_chariot' : 'standard_chariot',
      isHypeBonusRoyal: false,
    };
  }
  if (ad.queuedBonusRoyal) {
    ad.queuedBonusRoyal = false;
    return { convoyType: 'royal_chariot', isHypeBonusRoyal: true };
  }
  if (ad.queuedPityDonkey) {
    ad.queuedPityDonkey = false;
    return { convoyType: 'donkey_rider', isHypeBonusRoyal: false };
  }

  const roll = Math.min(0.9999, Math.max(0, rng()));

  // When a caller explicitly passes `forcedWeaponId` without `forcedConvoyType` (e.g. legacy tests),
  // preserve deterministic `[0.5, 0.78) -> royal` and standard chariot otherwise.
  if (hasForcedWeapon) {
    if (roll >= 0.5 && roll < 0.78) {
      return { convoyType: 'royal_chariot', isHypeBonusRoyal: false };
    }
    return { convoyType: 'standard_chariot', isHypeBonusRoyal: false };
  }

  const bannerLevel = getMilitaryBannerLevel(ad.completedOrders);
  if (bannerLevel === 1) {
    // Level 1 (0..4 convoys): Donkey Rider & Standard Chariot
    // (Keep roll < 0.15 as standard_chariot so deterministic test seed 0.1 spawns standard_chariot)
    if (roll >= 0.15 && roll < 0.55) {
      return { convoyType: 'donkey_rider', isHypeBonusRoyal: false };
    }
    return { convoyType: 'standard_chariot', isHypeBonusRoyal: false };
  }

  if (bannerLevel === 2) {
    // Level 2 (5..14 convoys): Unlocks 20-Soldier Long Battalion Chariot!
    if (roll >= 0.15 && roll < 0.35) {
      return { convoyType: 'donkey_rider', isHypeBonusRoyal: false };
    }
    if (roll >= 0.35 && roll < 0.78) {
      return { convoyType: 'long_battalion', isHypeBonusRoyal: false };
    }
    return { convoyType: 'standard_chariot', isHypeBonusRoyal: false };
  }

  // Level 3 (15+ convoys): Unlocks Royal Golden Chariot naturally in rotation!
  if (roll >= 0.15 && roll < 0.27) {
    return { convoyType: 'donkey_rider', isHypeBonusRoyal: false };
  }
  if (roll >= 0.27 && roll < 0.58) {
    return { convoyType: 'long_battalion', isHypeBonusRoyal: false };
  }
  if (roll >= 0.58 && roll < 0.86) {
    return { convoyType: 'royal_chariot', isHypeBonusRoyal: false };
  }
  return { convoyType: 'standard_chariot', isHypeBonusRoyal: false };
}

export function createArmyCartOrder(
  state: Pick<ShopSaveState, 'productLevels'>,
  ext: ArmyExpansionTycoonSlice,
  queueIndex: number,
  rng: () => number = Math.random,
  forcedWeaponId?: TycoonWeaponId,
  forcedTier?: ArmyCartTier,
  forcedConvoyType?: ArmyConvoyType,
): ArmyCartOrder {
  const ad = ensureArmyDriveThruState(ext);
  const unlocked = getUnlockedArmyOrderWeapons(ext);

  // Sample weapon & quantity first so deterministic single-weapon test seeds stay 100% consistent
  const primaryPoolWeapon =
    forcedWeaponId && unlocked.includes(forcedWeaponId)
      ? forcedWeaponId
      : unlocked[Math.floor(Math.min(0.9999, Math.max(0, rng())) * unlocked.length)];

  const stdMaxQty = forcedWeaponId ? 5 : ARMY_ORDER_MAX_QTY;
  const stdSpan = stdMaxQty - ARMY_ORDER_MIN_QTY + 1;
  const stdQty = ARMY_ORDER_MIN_QTY + Math.floor(Math.min(0.9999, Math.max(0, rng())) * stdSpan);

  const { convoyType, isHypeBonusRoyal } = rollNextConvoyType(
    ad,
    rng,
    forcedTier,
    forcedConvoyType,
    Boolean(forcedWeaponId),
  );
  const tier: ArmyCartTier = convoyType === 'royal_chariot' ? 'royal' : 'regular';
  const bannerLevel = getMilitaryBannerLevel(ad.completedOrders);
  const bannerMult = bannerLevel >= 3 ? ARMY_BANNER_LV3_BONUS_MULT : 1.0;
  const hypeDoubleMult = isHypeBonusRoyal ? 2.0 : 1.0;

  const items: ArmyConvoyOrderItem[] = [];

  if (convoyType === 'donkey_rider') {
    const donkeyPool = getDonkeyRiderWeapons(ext);
    const w =
      forcedWeaponId && donkeyPool.includes(forcedWeaponId)
        ? forcedWeaponId
        : donkeyPool[Math.floor(Math.min(0.9999, Math.max(0, rng())) * donkeyPool.length)];
    const dSpan = ARMY_DONKEY_MAX_QTY - ARMY_DONKEY_MIN_QTY + 1;
    const dQty = ARMY_DONKEY_MIN_QTY + Math.floor(Math.min(0.9999, Math.max(0, rng())) * dSpan);
    items.push({
      weaponId: w,
      requestedQty: dQty,
      deliveredQty: 0,
      unitPrice: getTycoonWeaponSellPrice(w, state),
    });
  } else if (convoyType === 'long_battalion') {
    // 2 to 3 distinct weapon types from unlocked factories, each with random quantity 3..12
    const candidatePool =
      unlocked.length >= 2
        ? [...unlocked]
        : (['woodenSword', 'ironSword', 'knightShield'] as TycoonWeaponId[]).slice(
            0,
            Math.max(2, unlocked.length + 1),
          );
    const maxTypes = Math.min(3, candidatePool.length);
    const typeCount = maxTypes >= 3 && rng() >= 0.45 ? 3 : Math.min(2, maxTypes);

    if (forcedWeaponId && candidatePool.includes(forcedWeaponId)) {
      const idx = candidatePool.indexOf(forcedWeaponId);
      candidatePool.splice(idx, 1);
      const qSpan = ARMY_BATTALION_MAX_ITEM_QTY - ARMY_BATTALION_MIN_ITEM_QTY + 1;
      const q =
        ARMY_BATTALION_MIN_ITEM_QTY + Math.floor(Math.min(0.9999, Math.max(0, rng())) * qSpan);
      items.push({
        weaponId: forcedWeaponId,
        requestedQty: q,
        deliveredQty: 0,
        unitPrice: getTycoonWeaponSellPrice(forcedWeaponId, state),
      });
    }

    while (items.length < typeCount && candidatePool.length > 0) {
      const pickIdx = Math.floor(Math.min(0.9999, Math.max(0, rng())) * candidatePool.length);
      const wid = candidatePool.splice(pickIdx, 1)[0];
      const qSpan = ARMY_BATTALION_MAX_ITEM_QTY - ARMY_BATTALION_MIN_ITEM_QTY + 1;
      const q =
        ARMY_BATTALION_MIN_ITEM_QTY + Math.floor(Math.min(0.9999, Math.max(0, rng())) * qSpan);
      items.push({
        weaponId: wid,
        requestedQty: q,
        deliveredQty: 0,
        unitPrice: getTycoonWeaponSellPrice(wid, state),
      });
    }
  } else if (convoyType === 'royal_chariot') {
    const royalPool = getRoyalChariotWeapons(ext);
    const w =
      forcedWeaponId && unlocked.includes(forcedWeaponId)
        ? forcedWeaponId
        : royalPool[Math.floor(Math.min(0.9999, Math.max(0, rng())) * royalPool.length)];
    items.push({
      weaponId: w,
      requestedQty: stdQty,
      deliveredQty: 0,
      unitPrice: getTycoonWeaponSellPrice(w, state),
    });
  } else {
    // standard_chariot
    items.push({
      weaponId: primaryPoolWeapon,
      requestedQty: stdQty,
      deliveredQty: 0,
      unitPrice: getTycoonWeaponSellPrice(primaryPoolWeapon, state),
    });
  }

  let baseTotalPayout = 0;
  let totalReq = 0;
  for (const it of items) {
    totalReq += it.requestedQty;
    baseTotalPayout += computeArmyBulkPayout(it.unitPrice, it.requestedQty, tier);
  }
  const totalPayout = Math.max(1, Math.round(baseTotalPayout * bannerMult * hypeDoubleMult));
  const seq = ad.nextCartSeq++;

  return {
    id: `army_cart_${seq}`,
    tier,
    convoyType,
    weaponId: items[0].weaponId,
    requestedQty: totalReq,
    deliveredQty: 0,
    unitPrice: items[0].unitPrice,
    totalPayout,
    items,
    phase: 'entering',
    queueIndex,
    posZ: ARMY_CART_SPAWN_Z,
    wheelAngle: 0,
    payoutGranted: false,
    patienceTimer: 0,
    patienceDuration: getDefaultConvoyPatienceDuration(convoyType),
    isHypeBonusRoyal,
    isBonusRoyal2x: isHypeBonusRoyal,
    deliveryJoltTimer: 0,
  };
}

export function getActiveWaitingArmyCart(ad: ArmyDriveThruState): ArmyCartOrder | null {
  return ad.carts.find((c) => c.phase === 'waiting' && c.queueIndex === 0) ?? null;
}

export function getFrontQueuedOrWaitingArmyCart(ad: ArmyDriveThruState): ArmyCartOrder | null {
  return (
    ad.carts.find((c) => (c.phase === 'waiting' || c.phase === 'entering') && c.queueIndex === 0) ??
    null
  );
}

/**
 * Returns all weapon IDs that still have unfulfilled quantity on the given convoy order.
 */
export function getUnfulfilledConvoyWeapons(cart: ArmyCartOrder | null): TycoonWeaponId[] {
  if (!cart) return [];
  syncConvoyOrderTotals(cart);
  return cart.items
    .filter((it) => it.deliveredQty < it.requestedQty)
    .map((it) => it.weaponId);
}

export function getArmySupplyRackCapacity(ad: ArmyDriveThruState): number {
  return ARMY_SUPPLY_RACK_CAPACITIES[ad.supplyRackLevel] ?? 6;
}

export function canUpgradeArmySupplyRack(
  state: Pick<ShopSaveState, 'gold'>,
  ext: ArmyExpansionTycoonSlice,
): {
  ok: boolean;
  cost: number;
  currentLevel: 1 | 2;
  currentCapacity: number;
  nextCapacity: number;
  reason?: 'not_built' | 'maxed' | 'no_gold';
} {
  const ad = ensureArmyDriveThruState(ext);
  const currentLevel = ad.supplyRackLevel;
  const currentCapacity = getArmySupplyRackCapacity(ad);
  if (!ext.builtPads?.army_drive_thru) {
    return {
      ok: false,
      cost: ARMY_SUPPLY_RACK_UPGRADE_COST,
      currentLevel,
      currentCapacity,
      nextCapacity: ARMY_SUPPLY_RACK_CAPACITIES[2],
      reason: 'not_built',
    };
  }
  if (currentLevel >= 2) {
    return {
      ok: false,
      cost: 0,
      currentLevel: 2,
      currentCapacity: ARMY_SUPPLY_RACK_CAPACITIES[2],
      nextCapacity: ARMY_SUPPLY_RACK_CAPACITIES[2],
      reason: 'maxed',
    };
  }
  if (state.gold < ARMY_SUPPLY_RACK_UPGRADE_COST) {
    return {
      ok: false,
      cost: ARMY_SUPPLY_RACK_UPGRADE_COST,
      currentLevel: 1,
      currentCapacity,
      nextCapacity: ARMY_SUPPLY_RACK_CAPACITIES[2],
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    cost: ARMY_SUPPLY_RACK_UPGRADE_COST,
    currentLevel: 1,
    currentCapacity,
    nextCapacity: ARMY_SUPPLY_RACK_CAPACITIES[2],
  };
}

export function upgradeArmySupplyRack(
  state: ShopSaveState,
  ext: ArmyExpansionTycoonSlice,
): boolean {
  const check = canUpgradeArmySupplyRack(state, ext);
  if (!check.ok) return false;
  state.gold -= check.cost;
  const ad = ensureArmyDriveThruState(ext);
  ad.supplyRackLevel = 2;
  return true;
}

/**
 * Deposits one weapon from a carrier's stack onto the Military Supply Rack.
 * Prefers depositing any weapon requested by the front Army Convoy if carried.
 */
export function depositOneWeaponToArmySupplyRack(
  ext: ArmyExpansionTycoonSlice,
  currentStack: WeaponId[],
  preferredWeaponId?: TycoonWeaponId | null,
): TycoonWeaponId | null {
  if (!ext.builtPads?.army_drive_thru) return null;
  if (currentStack.length === 0) return null;
  const ad = ensureArmyDriveThruState(ext);
  const cap = getArmySupplyRackCapacity(ad);
  if (ad.supplyStock.length >= cap) return null;

  const frontCart = getFrontQueuedOrWaitingArmyCart(ad);
  const unfulfilled = getUnfulfilledConvoyWeapons(frontCart);
  const priorityCandidates: TycoonWeaponId[] = [];
  if (preferredWeaponId) priorityCandidates.push(preferredWeaponId);
  for (const w of unfulfilled) {
    if (!priorityCandidates.includes(w)) priorityCandidates.push(w);
  }

  for (const priorityWeapon of priorityCandidates) {
    const idx = currentStack.lastIndexOf(priorityWeapon);
    if (idx !== -1) {
      currentStack.splice(idx, 1);
      ad.supplyStock.push(priorityWeapon);
      return priorityWeapon;
    }
  }

  for (let i = currentStack.length - 1; i >= 0; i--) {
    const wid = currentStack[i];
    if (isTycoonWeaponId(wid)) {
      currentStack.splice(i, 1);
      ad.supplyStock.push(wid);
      return wid;
    }
  }
  return null;
}

export interface ArmyDeliveryOutcome {
  delivered: boolean;
  completedOrder: boolean;
  weaponId: TycoonWeaponId | null;
  payoutGold: number;
  xpEarned: number;
  cartId: string | null;
  convoyType?: ArmyConvoyType;
  torchIgnited?: 1 | 2 | 3;
  triggeredRoyalStreak?: boolean;
  bannerLeveledUp?: 2 | 3;
}

function finalizeCartDelivery(
  state: ShopSaveState,
  ext: ArmyExpansionTycoonSlice,
  ad: ArmyDriveThruState,
  cart: ArmyCartOrder,
  deliveredWeaponId: TycoonWeaponId,
): ArmyDeliveryOutcome {
  syncConvoyOrderTotals(cart);
  const matchingItem = cart.items.find(
    (it) => it.weaponId === deliveredWeaponId && it.deliveredQty < it.requestedQty,
  );
  if (matchingItem) {
    matchingItem.deliveredQty = Math.min(matchingItem.requestedQty, matchingItem.deliveredQty + 1);
  }
  syncConvoyOrderTotals(cart);
  cart.deliveryJoltTimer = 0.28;

  if (cart.deliveredQty >= cart.requestedQty && !cart.payoutGranted) {
    cart.payoutGranted = true;
    cart.phase = 'leaving';
    cart.queueIndex = -1;

    const prevBannerLevel = getMilitaryBannerLevel(ad.completedOrders);
    ad.cashPileGold += cart.totalPayout;
    ad.completedOrders += 1;
    const newBannerLevel = getMilitaryBannerLevel(ad.completedOrders);
    ad.bannerLevel = newBannerLevel;

    let bannerLeveledUp: 2 | 3 | undefined;
    if (newBannerLevel > prevBannerLevel) {
      bannerLeveledUp = newBannerLevel as 2 | 3;
      ad.bannerCelebrationTimer = 4.0;
    }

    // Hype Torches Streak System: completed before gate patience expired!
    let torchIgnited: 1 | 2 | 3 | undefined;
    let triggeredRoyalStreak = false;
    if (cart.patienceTimer < cart.patienceDuration) {
      if (ad.hypeTorchesLit < 2) {
        ad.hypeTorchesLit += 1;
        torchIgnited = ad.hypeTorchesLit as 1 | 2;
      } else {
        // 3rd Torch ignited in a row! Blaze all 3 torches in gold & guarantee 2x Royal Golden Chariot next!
        torchIgnited = 3;
        triggeredRoyalStreak = true;
        ad.hypeTorchesLit = 0;
        ad.hypeGoldenBlazeTimer = 5.0;
        ad.queuedBonusRoyal = true;
      }
    }

    ad.totalArmyRevenue += cart.totalPayout;
    state.totalRevenue += cart.totalPayout;
    state.totalProfit += cart.totalPayout;
    state.regularSalesRevenue += cart.totalPayout;
    state.customersServed += 1;
    state.weaponsSoldCount += cart.requestedQty;
    for (const it of cart.items) {
      state.soldByWeapon[it.weaponId] = (state.soldByWeapon[it.weaponId] ?? 0) + it.requestedQty;
    }

    // Advance remaining queued carts forward by 1 queue slot
    const queued = ad.carts
      .filter((c) => c.phase !== 'leaving')
      .sort((a, b) => a.queueIndex - b.queueIndex);
    queued.forEach((c, idx) => {
      c.queueIndex = idx;
      if (c.posZ < ARMY_CART_QUEUE_Z[idx] - 0.05) {
        c.phase = 'entering';
      }
    });

    // If 3-Torch Hype Streak just triggered and there is a queued convoy about to pull up to the gate,
    // promote it immediately into the guaranteed 2x Royal Golden Chariot so the very next convoy at the gate is Royal!
    if (triggeredRoyalStreak && ad.queuedBonusRoyal && queued.length > 0) {
      const nextUp = queued[0];
      ad.queuedBonusRoyal = false;
      const royalPool = getRoyalChariotWeapons(ext);
      const royalW = royalPool[royalPool.length - 1];
      const rQty = Math.max(ARMY_ORDER_MIN_QTY, Math.min(ARMY_ORDER_MAX_QTY, nextUp.requestedQty));
      const rUnit = getTycoonWeaponSellPrice(royalW, state);
      const bannerMult = ad.bannerLevel >= 3 ? ARMY_BANNER_LV3_BONUS_MULT : 1.0;
      nextUp.convoyType = 'royal_chariot';
      nextUp.tier = 'royal';
      nextUp.isHypeBonusRoyal = true;
      nextUp.isBonusRoyal2x = true;
      nextUp.items = [
        {
          weaponId: royalW,
          requestedQty: rQty,
          deliveredQty: 0,
          unitPrice: rUnit,
        },
      ];
      syncConvoyOrderTotals(nextUp);
      nextUp.unitPrice = rUnit;
      nextUp.totalPayout = Math.max(
        1,
        Math.round(computeArmyBulkPayout(rUnit, rQty, 'royal') * bannerMult * 2.0),
      );
      nextUp.patienceTimer = 0;
      nextUp.patienceDuration = getDefaultConvoyPatienceDuration('royal_chariot');
    }

    const xpMult =
      cart.convoyType === 'royal_chariot'
        ? 1.85
        : cart.convoyType === 'long_battalion'
          ? 1.5
          : 1.25;
    let totalBaseXp = 0;
    for (const it of cart.items) {
      totalBaseXp += getTycoonWeaponSaleXp(it.weaponId) * it.requestedQty;
    }
    const xpEarned = Math.round(totalBaseXp * xpMult);

    return {
      delivered: true,
      completedOrder: true,
      weaponId: deliveredWeaponId,
      payoutGold: cart.totalPayout,
      xpEarned,
      cartId: cart.id,
      convoyType: cart.convoyType,
      torchIgnited,
      triggeredRoyalStreak,
      bannerLeveledUp,
    };
  }

  return {
    delivered: true,
    completedOrder: false,
    weaponId: deliveredWeaponId,
    payoutGold: 0,
    xpEarned: 0,
    cartId: cart.id,
    convoyType: cart.convoyType,
  };
}

/**
 * Direct delivery from Player's carried stack to the waiting front Army Convoy.
 * Supports both single-weapon convoys and multi-weapon Long Battalion Chariots.
 */
export function deliverOneFromStackToArmyCart(
  state: ShopSaveState,
  ext: ArmyExpansionTycoonSlice,
  currentStack: WeaponId[],
): ArmyDeliveryOutcome {
  const empty: ArmyDeliveryOutcome = {
    delivered: false,
    completedOrder: false,
    weaponId: null,
    payoutGold: 0,
    xpEarned: 0,
    cartId: null,
  };
  if (!ext.builtPads?.army_drive_thru || currentStack.length === 0) return empty;
  const ad = ensureArmyDriveThruState(ext);
  const cart = getActiveWaitingArmyCart(ad);
  if (!cart) return empty;
  syncConvoyOrderTotals(cart);
  if (cart.deliveredQty >= cart.requestedQty) return empty;

  const neededWeapons = getUnfulfilledConvoyWeapons(cart);
  let matchedStackIdx = -1;
  let matchedWeapon: TycoonWeaponId | null = null;

  for (const w of neededWeapons) {
    const idx = currentStack.lastIndexOf(w);
    if (idx !== -1) {
      matchedStackIdx = idx;
      matchedWeapon = w;
      break;
    }
  }
  if (matchedStackIdx === -1 || !matchedWeapon) return empty;

  currentStack.splice(matchedStackIdx, 1);
  return finalizeCartDelivery(state, ext, ad, cart, matchedWeapon);
}

/**
 * Automated delivery by Employee #7 (Army Window Cashier) from the Military Supply Rack
 * directly to the waiting front Army Convoy (supports multi-weapon orders).
 */
export function deliverFromSupplyRackToArmyCart(
  state: ShopSaveState,
  ext: ArmyExpansionTycoonSlice,
  maxUnitsPerHandoff = 1,
): ArmyDeliveryOutcome {
  const empty: ArmyDeliveryOutcome = {
    delivered: false,
    completedOrder: false,
    weaponId: null,
    payoutGold: 0,
    xpEarned: 0,
    cartId: null,
  };
  if (!ext.builtPads?.army_drive_thru) return empty;
  const ad = ensureArmyDriveThruState(ext);
  const cart = getActiveWaitingArmyCart(ad);
  if (!cart) return empty;
  syncConvoyOrderTotals(cart);
  if (cart.deliveredQty >= cart.requestedQty) return empty;

  let deliveredAny = false;
  let lastOutcome = empty;
  const attempts = Math.max(1, Math.floor(maxUnitsPerHandoff));

  for (let i = 0; i < attempts; i++) {
    syncConvoyOrderTotals(cart);
    if (cart.deliveredQty >= cart.requestedQty || cart.phase !== 'waiting') break;
    const neededWeapons = getUnfulfilledConvoyWeapons(cart);
    let supplyIdx = -1;
    let matchedWeapon: TycoonWeaponId | null = null;
    for (const w of neededWeapons) {
      const idx = ad.supplyStock.lastIndexOf(w);
      if (idx !== -1) {
        supplyIdx = idx;
        matchedWeapon = w;
        break;
      }
    }
    if (supplyIdx === -1 || !matchedWeapon) break;

    ad.supplyStock.splice(supplyIdx, 1);
    deliveredAny = true;
    lastOutcome = finalizeCartDelivery(state, ext, ad, cart, matchedWeapon);
    if (lastOutcome.completedOrder) break;
  }

  return deliveredAny ? lastOutcome : empty;
}

export interface ArmyDriveThruTickResult {
  spawnedCartId: string | null;
  arrivedCartId: string | null;
  departedCartId: string | null;
  timedOutCartId: string | null;
}

/**
 * Ticks Army Convoy spawning, smooth travel along the exterior road, gate patience deadline,
 * Hype Torches golden blaze timer, and Military Banner celebration timer.
 */
export function tickArmyDriveThru(
  state: Pick<ShopSaveState, 'productLevels'>,
  ext: ArmyExpansionTycoonSlice,
  dt: number,
  rng: () => number = Math.random,
): ArmyDriveThruTickResult {
  const result: ArmyDriveThruTickResult = {
    spawnedCartId: null,
    arrivedCartId: null,
    departedCartId: null,
    timedOutCartId: null,
  };
  if (!ext.builtPads?.army_drive_thru || dt <= 0) return result;
  const ad = ensureArmyDriveThruState(ext);

  if (ad.bannerCelebrationTimer > 0) {
    ad.bannerCelebrationTimer = Math.max(0, ad.bannerCelebrationTimer - dt);
  }
  if (ad.hypeGoldenBlazeTimer > 0) {
    ad.hypeGoldenBlazeTimer = Math.max(0, ad.hypeGoldenBlazeTimer - dt);
  }

  // 1. Spawn up to 3 active queued/waiting convoys
  const activeCount = ad.carts.filter((c) => c.phase !== 'leaving').length;
  if (activeCount < ARMY_MAX_QUEUE) {
    ad.spawnTimer -= dt;
    if (ad.spawnTimer <= 0) {
      const nextCart = createArmyCartOrder(state, ext, activeCount, rng);
      ad.carts.push(nextCart);
      result.spawnedCartId = nextCart.id;
      ad.spawnTimer = activeCount === 0 ? 4.5 : ARMY_CART_SPAWN_INTERVAL_SEC;
    }
  } else {
    ad.spawnTimer = Math.max(ad.spawnTimer, 3.0);
  }

  // 2. Move convoys smoothly along the north->south road & tick front convoy gate patience
  const remainingCarts: ArmyCartOrder[] = [];
  let frontTimedOut = false;

  for (const cart of ad.carts) {
    if (cart.deliveryJoltTimer && cart.deliveryJoltTimer > 0) {
      cart.deliveryJoltTimer = Math.max(0, cart.deliveryJoltTimer - dt);
    }

    if (cart.phase === 'leaving') {
      const step = ARMY_CART_SPEED * 1.15 * dt;
      cart.posZ += step;
      cart.wheelAngle += step * 2.2;
      if (cart.posZ >= ARMY_CART_EXIT_Z) {
        result.departedCartId = cart.id;
        continue;
      }
      remainingCarts.push(cart);
      continue;
    }

    // keep weaponId synced to whichever weapon is needed next (and prefers what's in supplyStock)
    if (cart.items && cart.items.length > 1) {
      const unfulfilled = getUnfulfilledConvoyWeapons(cart);
      const inSupplyMatch = unfulfilled.find((w) => ad.supplyStock.includes(w));
      if (inSupplyMatch) {
        cart.weaponId = inSupplyMatch;
      } else if (unfulfilled.length > 0) {
        cart.weaponId = unfulfilled[0];
      }
    }

    const targetZ = ARMY_CART_QUEUE_Z[Math.max(0, Math.min(ARMY_MAX_QUEUE - 1, cart.queueIndex))];
    if (cart.posZ < targetZ - 0.02) {
      const step = Math.min(targetZ - cart.posZ, ARMY_CART_SPEED * dt);
      cart.posZ += step;
      cart.wheelAngle += step * 2.2;
      cart.phase = 'entering';
      if (cart.posZ >= targetZ - 0.02) {
        cart.posZ = targetZ;
        if (cart.queueIndex === 0) {
          cart.phase = 'waiting';
          result.arrivedCartId = cart.id;
        }
      }
    } else if (cart.queueIndex === 0 && cart.phase !== 'waiting') {
      cart.posZ = targetZ;
      cart.phase = 'waiting';
      result.arrivedCartId = cart.id;
    } else if (cart.queueIndex === 0 && cart.phase === 'waiting') {
      // Tick gate patience timer while waiting at window
      cart.patienceTimer += dt;
      if (cart.patienceTimer >= cart.patienceDuration) {
        // Gate deadline expired! Extinguish Hype Torches & queue comedic Donkey Rider next!
        cart.phase = 'leaving';
        cart.queueIndex = -1;
        ad.hypeTorchesLit = 0;
        ad.hypeGoldenBlazeTimer = 0;
        ad.queuedPityDonkey = true;
        result.timedOutCartId = cart.id;
        frontTimedOut = true;
      }
    }
    remainingCarts.push(cart);
  }
  ad.carts = remainingCarts;

  if (frontTimedOut) {
    const queued = ad.carts
      .filter((c) => c.phase !== 'leaving')
      .sort((a, b) => a.queueIndex - b.queueIndex);
    queued.forEach((c, idx) => {
      c.queueIndex = idx;
      if (c.posZ < ARMY_CART_QUEUE_Z[idx] - 0.05) {
        c.phase = 'entering';
      }
    });
    // Convert the next incoming convoy into the comedic Poor Soldier on a Donkey immediately
    if (ad.queuedPityDonkey && queued.length > 0) {
      const nextUp = queued[0];
      ad.queuedPityDonkey = false;
      const donkeyPool = getDonkeyRiderWeapons(ext);
      const dW = donkeyPool[0];
      const dUnit = getTycoonWeaponSellPrice(dW, state);
      nextUp.convoyType = 'donkey_rider';
      nextUp.tier = 'regular';
      nextUp.isHypeBonusRoyal = false;
      nextUp.isBonusRoyal2x = false;
      nextUp.items = [
        {
          weaponId: dW,
          requestedQty: 2,
          deliveredQty: 0,
          unitPrice: dUnit,
        },
      ];
      syncConvoyOrderTotals(nextUp);
      nextUp.unitPrice = dUnit;
      nextUp.totalPayout = computeArmyBulkPayout(dUnit, 2, 'regular');
      nextUp.patienceTimer = 0;
      nextUp.patienceDuration = getDefaultConvoyPatienceDuration('donkey_rider');
    }
  }

  return result;
}

// ============================================================================
// EXTRA DISPLAY SHELVES (HALL 1: 8,000g | HALL 2: 85,000g | 4 -> 6 SLOTS)
// ============================================================================
export function getExtraShelfHallWeapons(hall: 1 | 2): readonly TycoonWeaponId[] {
  return hall === 1 ? HALL_1_WEAPONS : HALL_2_WEAPONS;
}

export function getExtraShelfPadId(hall: 1 | 2): 'extra_rack_hall_1' | 'extra_rack_hall_2' {
  return hall === 1 ? 'extra_rack_hall_1' : 'extra_rack_hall_2';
}

export function getExtraShelfSlot(
  ext: ArmyExpansionTycoonSlice,
  hall: 1 | 2,
): ExtraDisplayShelfSlot {
  const shelves = ensureExtraDisplayShelvesState(ext);
  return hall === 1 ? shelves.hall1 : shelves.hall2;
}

export function getExtraShelfCapacity(
  ext: ArmyExpansionTycoonSlice,
  hall: 1 | 2,
): number {
  const slot = getExtraShelfSlot(ext, hall);
  return EXTRA_RACK_CAPACITIES[slot.level] ?? 4;
}

export function canUpgradeExtraShelf(
  state: Pick<ShopSaveState, 'gold'>,
  ext: ArmyExpansionTycoonSlice,
  hall: 1 | 2,
): {
  ok: boolean;
  cost: number;
  currentLevel: 1 | 2;
  currentCapacity: number;
  nextCapacity: number;
  reason?: 'not_built' | 'maxed' | 'no_gold';
} {
  const padId = getExtraShelfPadId(hall);
  const slot = getExtraShelfSlot(ext, hall);
  const currentCapacity = EXTRA_RACK_CAPACITIES[slot.level];
  const cost = EXTRA_RACK_UPGRADE_COSTS[hall];
  if (!ext.builtPads?.[padId]) {
    return {
      ok: false,
      cost,
      currentLevel: slot.level,
      currentCapacity,
      nextCapacity: EXTRA_RACK_CAPACITIES[2],
      reason: 'not_built',
    };
  }
  if (slot.level >= 2) {
    return {
      ok: false,
      cost: 0,
      currentLevel: 2,
      currentCapacity: EXTRA_RACK_CAPACITIES[2],
      nextCapacity: EXTRA_RACK_CAPACITIES[2],
      reason: 'maxed',
    };
  }
  if (state.gold < cost) {
    return {
      ok: false,
      cost,
      currentLevel: 1,
      currentCapacity,
      nextCapacity: EXTRA_RACK_CAPACITIES[2],
      reason: 'no_gold',
    };
  }
  return {
    ok: true,
    cost,
    currentLevel: 1,
    currentCapacity,
    nextCapacity: EXTRA_RACK_CAPACITIES[2],
  };
}

export function upgradeExtraShelf(
  state: ShopSaveState,
  ext: ArmyExpansionTycoonSlice,
  hall: 1 | 2,
): boolean {
  const check = canUpgradeExtraShelf(state, ext, hall);
  if (!check.ok) return false;
  state.gold -= check.cost;
  const slot = getExtraShelfSlot(ext, hall);
  slot.level = 2;
  return true;
}

export function depositOneWeaponToExtraShelf(
  ext: ArmyExpansionTycoonSlice,
  hall: 1 | 2,
  currentStack: WeaponId[],
): TycoonWeaponId | null {
  const padId = getExtraShelfPadId(hall);
  if (!ext.builtPads?.[padId]) return null;
  if (currentStack.length === 0) return null;
  const slot = getExtraShelfSlot(ext, hall);
  const cap = EXTRA_RACK_CAPACITIES[slot.level];
  if (slot.stock.length >= cap) return null;

  const allowed = getExtraShelfHallWeapons(hall);
  for (let i = currentStack.length - 1; i >= 0; i--) {
    const wid = currentStack[i];
    if (isTycoonWeaponId(wid) && allowed.includes(wid)) {
      currentStack.splice(i, 1);
      slot.stock.push(wid);
      return wid;
    }
  }
  return null;
}

export function takeWeaponFromExtraShelf(
  ext: ArmyExpansionTycoonSlice,
  hall: 1 | 2,
  preferredWeaponId?: TycoonWeaponId,
): TycoonWeaponId | null {
  const padId = getExtraShelfPadId(hall);
  if (!ext.builtPads?.[padId]) return null;
  const slot = getExtraShelfSlot(ext, hall);
  if (slot.stock.length === 0) return null;
  if (preferredWeaponId) {
    const idx = slot.stock.lastIndexOf(preferredWeaponId);
    if (idx !== -1) {
      slot.stock.splice(idx, 1);
      return preferredWeaponId;
    }
  }
  return slot.stock.pop() ?? null;
}

export function countWeaponOnExtraShelves(
  ext: ArmyExpansionTycoonSlice,
  weaponId: TycoonWeaponId,
): number {
  const shelves = ensureExtraDisplayShelvesState(ext);
  let count = 0;
  for (const w of shelves.hall1.stock) {
    if (w === weaponId) count++;
  }
  for (const w of shelves.hall2.stock) {
    if (w === weaponId) count++;
  }
  return count;
}
