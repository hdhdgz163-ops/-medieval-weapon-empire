import type { ShopSaveState, WeaponId } from './types';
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
export const ARMY_DRIVE_THRU_PAD_POS = { x: -33.4, z: -3.0 } as const;
export const ARMY_WINDOW_CENTER = { x: -35.2, z: -3.0 } as const;
export const ARMY_COUNTER_POS = { x: -34.25, z: -3.0 } as const;
export const ARMY_CASHIER_STAND_SPOT = { x: -33.35, z: -3.0 } as const;
export const ARMY_SUPPLY_RACK_POS = { x: -34.05, z: -6.0 } as const;
export const ARMY_SUPPLY_RACK_STAND_SPOT = { x: -32.45, z: -6.0 } as const;
export const ARMY_CASH_PILE_POS = { x: -33.55, z: -0.45 } as const;

export const ARMY_ROAD_X = -38.2;
export const ARMY_CART_SPAWN_Z = -19.5;
export const ARMY_CART_WINDOW_Z = -3.0;
export const ARMY_CART_EXIT_Z = 13.0;
export const ARMY_CART_QUEUE_Z: readonly [number, number, number] = [-3.0, -8.2, -13.4];
export const ARMY_MAX_QUEUE = 3;
export const ARMY_CART_SPEED = 4.6;
export const ARMY_CART_SPAWN_INTERVAL_SEC = 10.5;

/** +40% bulk bonus paid by the Royal Army on completed Drive-Thru orders */
export const ARMY_BULK_BONUS_MULTIPLIER = 1.4;
export const ARMY_ORDER_MIN_QTY = 3;
export const ARMY_ORDER_MAX_QTY = 5;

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

export interface ArmyCartOrder {
  id: string;
  weaponId: TycoonWeaponId;
  requestedQty: number;
  deliveredQty: number;
  unitPrice: number;
  totalPayout: number;
  phase: ArmyCartPhase;
  queueIndex: number; // 0 = at window, 1..2 = queued behind, -1 = leaving
  posZ: number;
  wheelAngle: number;
  payoutGranted: boolean;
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
  };
}

export function createInitialExtraDisplayShelvesState(): ExtraDisplayShelvesState {
  return {
    hall1: { level: 1, stock: [] },
    hall2: { level: 1, stock: [] },
  };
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
    ad.supplyStock = ad.supplyStock.filter((w): w is TycoonWeaponId => isTycoonWeaponId(w)).slice(0, maxSupply);
  }
  if (typeof ad.cashPileGold !== 'number' || !Number.isFinite(ad.cashPileGold) || ad.cashPileGold < 0) {
    ad.cashPileGold = 0;
  }
  if (!Array.isArray(ad.carts)) {
    ad.carts = [];
  } else {
    let writeIdx = 0;
    for (let i = 0; i < ad.carts.length && writeIdx < ARMY_MAX_QUEUE + 1; i++) {
      const c = ad.carts[i];
      if (!c || !isTycoonWeaponId(c.weaponId)) continue;
      c.requestedQty = Math.max(1, Math.floor(c.requestedQty || ARMY_ORDER_MIN_QTY));
      c.deliveredQty = Math.max(0, Math.min(c.requestedQty, Math.floor(c.deliveredQty || 0)));
      c.unitPrice = Math.max(1, Math.round(c.unitPrice || WEAPON_CATALOG[c.weaponId].baseSellPrice));
      c.totalPayout = Math.max(
        1,
        Math.round(
          c.totalPayout || computeArmyBulkPayout(WEAPON_CATALOG[c.weaponId].baseSellPrice, c.requestedQty),
        ),
      );
      if (!Number.isFinite(c.posZ)) c.posZ = ARMY_CART_WINDOW_Z;
      if (!Number.isFinite(c.wheelAngle)) c.wheelAngle = 0;
      c.payoutGranted = Boolean(c.payoutGranted);
      ad.carts[writeIdx++] = c;
    }
    ad.carts.length = writeIdx;
  }
  if (typeof ad.spawnTimer !== 'number' || !Number.isFinite(ad.spawnTimer)) {
    ad.spawnTimer = 2.0;
  }
  if (typeof ad.completedOrders !== 'number' || !Number.isFinite(ad.completedOrders)) {
    ad.completedOrders = 0;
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

export function computeArmyBulkPayout(unitSellPrice: number, quantity: number): number {
  return Math.round(Math.max(1, unitSellPrice) * Math.max(1, quantity) * ARMY_BULK_BONUS_MULTIPLIER);
}

export function getUnlockedArmyOrderWeapons(ext: ArmyExpansionTycoonSlice): TycoonWeaponId[] {
  const built = TYCOON_WEAPON_ORDER.filter((wid) => {
    const cfg = WEAPON_CATALOG[wid];
    return Boolean(ext.builtPads?.[cfg.factoryPadId]);
  });
  return built.length > 0 ? built : ['woodenSword'];
}

export function createArmyCartOrder(
  state: Pick<ShopSaveState, 'productLevels'>,
  ext: ArmyExpansionTycoonSlice,
  queueIndex: number,
  rng: () => number = Math.random,
  forcedWeaponId?: TycoonWeaponId,
): ArmyCartOrder {
  const ad = ensureArmyDriveThruState(ext);
  const unlocked = getUnlockedArmyOrderWeapons(ext);
  const pickedWeapon =
    forcedWeaponId && unlocked.includes(forcedWeaponId)
      ? forcedWeaponId
      : unlocked[Math.floor(Math.min(0.9999, Math.max(0, rng())) * unlocked.length)];
  const span = ARMY_ORDER_MAX_QTY - ARMY_ORDER_MIN_QTY + 1;
  const qty = ARMY_ORDER_MIN_QTY + Math.floor(Math.min(0.9999, Math.max(0, rng())) * span);
  const unitPrice = getTycoonWeaponSellPrice(pickedWeapon, state);
  const totalPayout = computeArmyBulkPayout(unitPrice, qty);
  const seq = ad.nextCartSeq++;

  return {
    id: `army_cart_${seq}`,
    weaponId: pickedWeapon,
    requestedQty: qty,
    deliveredQty: 0,
    unitPrice,
    totalPayout,
    phase: 'entering',
    queueIndex,
    posZ: ARMY_CART_SPAWN_Z,
    wheelAngle: 0,
    payoutGranted: false,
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
 * Prefers depositing a weapon requested by the front Army Cart if carried.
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
  const priorityWeapon = preferredWeaponId ?? frontCart?.weaponId ?? null;

  if (priorityWeapon) {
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
}

function finalizeCartDelivery(
  state: ShopSaveState,
  ad: ArmyDriveThruState,
  cart: ArmyCartOrder,
): ArmyDeliveryOutcome {
  cart.deliveredQty = Math.min(cart.requestedQty, cart.deliveredQty + 1);
  if (cart.deliveredQty >= cart.requestedQty && !cart.payoutGranted) {
    cart.payoutGranted = true;
    cart.phase = 'leaving';
    cart.queueIndex = -1;
    ad.cashPileGold += cart.totalPayout;
    ad.completedOrders += 1;
    ad.totalArmyRevenue += cart.totalPayout;
    state.totalRevenue += cart.totalPayout;
    state.totalProfit += cart.totalPayout;
    state.regularSalesRevenue += cart.totalPayout;
    state.customersServed += 1;
    state.weaponsSoldCount += cart.requestedQty;
    state.soldByWeapon[cart.weaponId] = (state.soldByWeapon[cart.weaponId] ?? 0) + cart.requestedQty;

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

    const xpEarned = Math.round(getTycoonWeaponSaleXp(cart.weaponId) * cart.requestedQty * 1.25);
    return {
      delivered: true,
      completedOrder: true,
      weaponId: cart.weaponId,
      payoutGold: cart.totalPayout,
      xpEarned,
      cartId: cart.id,
    };
  }

  return {
    delivered: true,
    completedOrder: false,
    weaponId: cart.weaponId,
    payoutGold: 0,
    xpEarned: 0,
    cartId: cart.id,
  };
}

/**
 * Direct delivery from Player's carried stack to the waiting front Army Cart.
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
  if (!cart || cart.deliveredQty >= cart.requestedQty) return empty;

  const idx = currentStack.lastIndexOf(cart.weaponId);
  if (idx === -1) return empty;
  currentStack.splice(idx, 1);
  return finalizeCartDelivery(state, ad, cart);
}

/**
 * Automated delivery by Employee #7 (Army Window Cashier) from the Military Supply Rack
 * directly to the waiting front Army Cart.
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
  if (!cart || cart.deliveredQty >= cart.requestedQty) return empty;

  let deliveredAny = false;
  let lastOutcome = empty;
  const attempts = Math.max(1, Math.floor(maxUnitsPerHandoff));

  for (let i = 0; i < attempts; i++) {
    if (cart.deliveredQty >= cart.requestedQty || cart.phase !== 'waiting') break;
    const idx = ad.supplyStock.lastIndexOf(cart.weaponId);
    if (idx === -1) break;
    ad.supplyStock.splice(idx, 1);
    deliveredAny = true;
    lastOutcome = finalizeCartDelivery(state, ad, cart);
    if (lastOutcome.completedOrder) break;
  }

  return deliveredAny ? lastOutcome : empty;
}

export interface ArmyDriveThruTickResult {
  spawnedCartId: string | null;
  arrivedCartId: string | null;
  departedCartId: string | null;
}

/**
 * Ticks Army Cart spawning (up to 3 queued carts) and smooth travel along the exterior road.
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
  };
  if (!ext.builtPads?.army_drive_thru || dt <= 0) return result;
  const ad = ensureArmyDriveThruState(ext);

  // 1. Spawn up to 3 active queued/waiting carts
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

  // 2. Move carts smoothly along the north->south military road
  const remainingCarts: ArmyCartOrder[] = [];
  for (const cart of ad.carts) {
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
    }
    remainingCarts.push(cart);
  }
  ad.carts = remainingCarts;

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
