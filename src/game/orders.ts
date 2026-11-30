import {
  createCraftJob,
  getCraftableWeaponsForTier,
  getDisplaySlotsPerWeapon,
  getEffectiveSellPrice,
  getVisibleBlacksmithCount,
  isWeaponCraftableForTier,
  isWeaponUnlockedForTier,
  MAX_CRAFT_QUEUE,
  selectBestSmithForWeapon,
  syncLegacyCraftFields,
  WEAPONS,
} from './economy';
import {
  CustomerKind,
  OrderItemRequirement,
  OrderReadyEntry,
  OrderTimingKind,
  ShopSaveState,
  ShopTier,
  SpecialCustomerArchetype,
  SpecialOrder,
  WeaponId,
} from './types';

export const GOLDEN_REWARD_MIN = 800;
export const GOLDEN_REWARD_MAX = 1500;
export const GOLDEN_PRICE_MULTIPLIER = 10;
export const MIN_REGULAR_CUSTOMERS_BETWEEN_GOLDEN = 3;
export const GOLDEN_SPAWN_CHANCE = 0.22;

export const MAX_ACTIVE_ORDERS = 2;
export const BOARD_ORDER_SLOTS = 3;

const ORDER_TITLE_KEYS_BY_ARCHETYPE: Record<SpecialCustomerArchetype, string[]> = {
  merchant: ['order_caravan_escort', 'order_guild_contract'],
  traveler: ['order_road_expedition', 'order_duelist_kit'],
  warrior: ['order_watchtower_supply', 'order_vanguard_arsenal'],
};

// ============================================================================
// GOLDEN CUSTOMER LOGIC
// ============================================================================

export function shouldSpawnGoldenCustomer(
  state: Pick<ShopSaveState, 'regularSinceGolden'>,
  hasActiveGoldenInShop: boolean,
  randomValue: number = Math.random(),
): boolean {
  if (hasActiveGoldenInShop) return false;
  if ((state.regularSinceGolden ?? 0) < MIN_REGULAR_CUSTOMERS_BETWEEN_GOLDEN) {
    return false;
  }
  return randomValue < GOLDEN_SPAWN_CHANCE;
}

export function recordCustomerKindSpawned(state: ShopSaveState, kind: CustomerKind): void {
  if (kind === 'golden') {
    state.regularSinceGolden = 0;
  } else if (kind === 'regular') {
    state.regularSinceGolden = (state.regularSinceGolden ?? 0) + 1;
  }
}

export function rollGoldenRewardGold(randomValue: number = Math.random()): number {
  const clamped = Math.max(0, Math.min(0.999999, randomValue));
  return GOLDEN_REWARD_MIN + Math.floor(clamped * (GOLDEN_REWARD_MAX - GOLDEN_REWARD_MIN + 1));
}

export function getGoldenTenXPrice(
  weaponId: WeaponId,
  state: Partial<Pick<ShopSaveState, 'productLevels'>>,
): number {
  return getEffectiveSellPrice(weaponId, state) * GOLDEN_PRICE_MULTIPLIER;
}

export function completeGoldenCheckout(
  state: ShopSaveState,
  txId: string,
  weaponId: WeaponId,
  mode: 'normal' | 'ad_reward' | 'golden_10x',
  adRewardAmount?: number,
): { ok: boolean; payout: number; reason?: 'already_claimed' } {
  if (!state.claimedGoldenTxIds) state.claimedGoldenTxIds = [];
  if (state.claimedGoldenTxIds.includes(txId)) {
    return { ok: false, payout: 0, reason: 'already_claimed' };
  }

  const payout =
    mode === 'golden_10x'
      ? getGoldenTenXPrice(weaponId, state)
      : mode === 'ad_reward'
        ? Math.max(
            GOLDEN_REWARD_MIN,
            Math.min(GOLDEN_REWARD_MAX, Math.round(adRewardAmount ?? rollGoldenRewardGold())),
          )
        : getEffectiveSellPrice(weaponId, state);

  state.claimedGoldenTxIds.push(txId);
  if (state.claimedGoldenTxIds.length > 100) {
    state.claimedGoldenTxIds = state.claimedGoldenTxIds.slice(-100);
  }

  state.gold += payout;
  state.totalRevenue += payout;
  state.totalProfit += payout;
  state.goldenSalesRevenue = (state.goldenSalesRevenue ?? 0) + payout;
  state.customersServed += 1;
  state.weaponsSoldCount += 1;
  if (state.soldByWeapon) {
    state.soldByWeapon[weaponId] = (state.soldByWeapon[weaponId] ?? 0) + 1;
  }

  return { ok: true, payout };
}

// ============================================================================
// SPECIAL ORDERS GENERATION & LIFECYCLE
// ============================================================================

export function generateRandomSpecialOrder(
  shopTier: ShopTier,
  options: {
    archetype?: SpecialCustomerArchetype;
    timingKind?: OrderTimingKind;
    randomFn?: () => number;
  } = {},
): SpecialOrder {
  const rand = options.randomFn ?? Math.random;
  const craftable = getCraftableWeaponsForTier(shopTier);
  const pool = craftable.length > 0 ? craftable : (['woodenSword', 'woodenDagger'] as WeaponId[]);

  const archetypes: SpecialCustomerArchetype[] = ['merchant', 'traveler', 'warrior'];
  const archetype =
    options.archetype ?? archetypes[Math.min(2, Math.floor(rand() * archetypes.length))];
  const timingKind: OrderTimingKind =
    options.timingKind ?? (rand() < 0.55 ? 'timed' : 'untimed');

  const titleList = ORDER_TITLE_KEYS_BY_ARCHETYPE[archetype];
  const titleKey = titleList[Math.min(titleList.length - 1, Math.floor(rand() * titleList.length))];

  // Pick 1..2 distinct craftable weapon types for this tier (up to 3 in Tier 2 mixed orders)
  const maxVariety = Math.min(pool.length, shopTier >= 2 ? 3 : 2);
  const varietyCount =
    pool.length >= 2 && rand() < 0.65
      ? maxVariety >= 3 && rand() < 0.35
        ? 3
        : 2
      : 1;

  const shuffled = [...pool].sort(() => rand() - 0.5);
  const chosenWeapons = shuffled.slice(0, varietyCount);

  const items: OrderItemRequirement[] = chosenWeapons.map((wId) => {
    const qty =
      varietyCount === 1
        ? 2 + Math.floor(rand() * 3) // 2..4 of single weapon
        : 1 + Math.floor(rand() * 2); // 1..2 per type in mixed order
    return {
      weaponId: wId,
      required: qty,
      collected: 0,
    };
  });

  const totalQty = items.reduce((sum, it) => sum + it.required, 0);
  const baseValue = items.reduce((sum, it) => sum + WEAPONS[it.weaponId].sellPrice * it.required, 0);
  const mult = (timingKind === 'timed' ? 1.72 : 1.48) + rand() * 0.2;
  const rewardGold = Math.max(45, Math.round((baseValue * mult) / 5) * 5);

  const durationSeconds =
    timingKind === 'timed'
      ? Math.max(70, Math.min(165, 50 + totalQty * 22))
      : null;

  return {
    id: `ord_${Date.now()}_${Math.floor(rand() * 100000).toString(36)}`,
    titleKey,
    archetype,
    timingKind,
    items,
    rewardGold,
    durationSeconds,
    remainingSeconds: durationSeconds,
    status: 'available',
    rewardClaimed: false,
    createdAt: Date.now(),
  };
}

export function ensureBoardOrders(
  state: ShopSaveState,
  targetCount = BOARD_ORDER_SLOTS,
  randomFn: () => number = Math.random,
): void {
  if (!state.boardOrders) state.boardOrders = [];
  // Drop board orders containing weapons no longer craftable in current tier
  state.boardOrders = state.boardOrders.filter((ord) =>
    ord.items.every((it) => isWeaponCraftableForTier(it.weaponId, state.shopTier)),
  );
  while (state.boardOrders.length < targetCount) {
    // Ensure mix of timed & untimed when seeding board
    const hasTimed = state.boardOrders.some((o) => o.timingKind === 'timed');
    const hasUntimed = state.boardOrders.some((o) => o.timingKind === 'untimed');
    const forcedTiming: OrderTimingKind | undefined = !hasTimed
      ? 'timed'
      : !hasUntimed
        ? 'untimed'
        : undefined;
    state.boardOrders.push(
      generateRandomSpecialOrder(state.shopTier, {
        timingKind: forcedTiming,
        randomFn,
      }),
    );
  }
}

export function refreshOrderStatuses(state: ShopSaveState): void {
  if (!state.activeOrders) state.activeOrders = [];
  for (const order of state.activeOrders) {
    if (order.status === 'active' || order.status === 'ready') {
      order.status = isOrderReadyToDeliver(order) ? 'ready' : 'active';
    }
  }
}

export function canAcceptSpecialOrder(
  state: Pick<ShopSaveState, 'activeOrders'>,
): { ok: boolean; reason?: 'max_orders' } {
  if ((state.activeOrders?.length ?? 0) >= MAX_ACTIVE_ORDERS) {
    return { ok: false, reason: 'max_orders' };
  }
  return { ok: true };
}

export function acceptSpecialOrder(
  state: ShopSaveState,
  order: SpecialOrder,
): { ok: boolean; reason?: 'max_orders' | 'duplicate' } {
  if (!state.activeOrders) state.activeOrders = [];
  if (state.activeOrders.some((o) => o.id === order.id)) {
    return { ok: false, reason: 'duplicate' };
  }
  if (state.activeOrders.length >= MAX_ACTIVE_ORDERS) {
    return { ok: false, reason: 'max_orders' };
  }

  const activated: SpecialOrder = {
    ...order,
    items: order.items.map((it) => ({ ...it, collected: 0 })),
    remainingSeconds: order.timingKind === 'timed' ? order.durationSeconds ?? 90 : null,
    status: 'active',
    rewardClaimed: false,
  };
  state.activeOrders.push(activated);
  if (state.boardOrders) {
    state.boardOrders = state.boardOrders.filter((o) => o.id !== order.id);
  }
  return { ok: true };
}

export function isOrderReadyToDeliver(order: SpecialOrder): boolean {
  return (
    !order.rewardClaimed &&
    (order.status === 'active' || order.status === 'ready') &&
    order.items.length > 0 &&
    order.items.every((it) => it.collected >= it.required)
  );
}

export function countOrderInFlightWeapons(
  state: Pick<ShopSaveState, 'orderReadyBuffer' | 'blacksmiths' | 'shopTier'>,
  orderId: string,
  weaponId: WeaponId,
): { inReadyBuffer: number; inCrafting: number; totalInFlight: number } {
  const inReadyBuffer = (state.orderReadyBuffer ?? []).filter(
    (e) => e.orderId === orderId && e.weaponId === weaponId,
  ).length;

  let inCrafting = 0;
  const visible = getVisibleBlacksmithCount(state.shopTier ?? 1);
  for (let i = 0; i < visible; i++) {
    const smith = state.blacksmiths[i];
    if (!smith?.unlocked) continue;
    if (smith.activeCraft?.orderId === orderId && smith.activeCraft.weaponId === weaponId) {
      inCrafting += 1;
    }
    const qOrderIds = smith.craftQueueOrderIds ?? [];
    for (let q = 0; q < smith.craftQueue.length; q++) {
      if (qOrderIds[q] === orderId && smith.craftQueue[q] === weaponId) {
        inCrafting += 1;
      }
    }
  }
  return { inReadyBuffer, inCrafting, totalInFlight: inReadyBuffer + inCrafting };
}

export function getRemainingToCraftForOrderItem(
  state: Pick<ShopSaveState, 'orderReadyBuffer' | 'blacksmiths' | 'shopTier'>,
  order: SpecialOrder,
  weaponId: WeaponId,
): number {
  const item = order.items.find((it) => it.weaponId === weaponId);
  if (!item) return 0;
  const { totalInFlight } = countOrderInFlightWeapons(state, order.id, weaponId);
  return Math.max(0, item.required - item.collected - totalInFlight);
}

export function canAssignStockToOrder(
  state: ShopSaveState,
  orderId: string,
  weaponId: WeaponId,
): boolean {
  const order = (state.activeOrders ?? []).find((o) => o.id === orderId);
  if (!order || (order.status !== 'active' && order.status !== 'ready')) return false;
  const item = order.items.find((it) => it.weaponId === weaponId);
  if (!item || item.collected >= item.required) return false;
  return (state.inventory[weaponId] ?? 0) > 0;
}

export function assignStockToOrder(
  state: ShopSaveState,
  orderId: string,
  weaponId: WeaponId,
): boolean {
  if (!canAssignStockToOrder(state, orderId, weaponId)) return false;
  const order = state.activeOrders.find((o) => o.id === orderId)!;
  const item = order.items.find((it) => it.weaponId === weaponId)!;
  state.inventory[weaponId] -= 1;
  item.collected += 1;
  refreshOrderStatuses(state);
  return true;
}

export function canCraftForOrder(
  state: ShopSaveState,
  orderId: string,
  weaponId: WeaponId,
  smithIndex?: 0 | 1 | 2,
): {
  ok: boolean;
  reason?:
    | 'not_active'
    | 'fulfilled'
    | 'discontinued'
    | 'tier_locked'
    | 'no_gold'
    | 'queue_full'
    | 'locked';
} {
  const order = (state.activeOrders ?? []).find((o) => o.id === orderId);
  if (!order || (order.status !== 'active' && order.status !== 'ready')) {
    return { ok: false, reason: 'not_active' };
  }
  if (!isWeaponUnlockedForTier(weaponId, state.shopTier)) {
    return { ok: false, reason: 'tier_locked' };
  }
  if (!isWeaponCraftableForTier(weaponId, state.shopTier)) {
    return { ok: false, reason: 'discontinued' };
  }
  if (getRemainingToCraftForOrderItem(state, order, weaponId) <= 0) {
    return { ok: false, reason: 'fulfilled' };
  }
  if (state.gold < WEAPONS[weaponId].craftCost) {
    return { ok: false, reason: 'no_gold' };
  }

  if (smithIndex !== undefined) {
    if (smithIndex + 1 > getVisibleBlacksmithCount(state.shopTier)) {
      return { ok: false, reason: 'locked' };
    }
    const smith = state.blacksmiths[smithIndex];
    if (!smith.unlocked) return { ok: false, reason: 'locked' };
    if (smith.activeCraft && smith.craftQueue.length >= MAX_CRAFT_QUEUE) {
      return { ok: false, reason: 'queue_full' };
    }
  } else if (selectBestSmithForWeapon(state) === null) {
    return { ok: false, reason: 'queue_full' };
  }
  return { ok: true };
}

export function startCraftForOrder(
  state: ShopSaveState,
  orderId: string,
  weaponId: WeaponId,
  smithIndex?: 0 | 1 | 2,
): boolean {
  const check = canCraftForOrder(state, orderId, weaponId, smithIndex);
  if (!check.ok) return false;
  const targetIdx = smithIndex ?? selectBestSmithForWeapon(state);
  if (targetIdx === null) return false;

  const cost = WEAPONS[weaponId].craftCost;
  state.gold -= cost;
  state.totalCraftSpent += cost;
  state.totalProfit -= cost;

  const smith = state.blacksmiths[targetIdx];
  if (!smith.activeCraft) {
    smith.activeCraft = createCraftJob(weaponId, state, targetIdx, orderId);
  } else {
    smith.craftQueue.push(weaponId);
    if (!smith.craftQueueOrderIds) smith.craftQueueOrderIds = [];
    smith.craftQueueOrderIds.push(orderId);
  }
  syncLegacyCraftFields(state);
  return true;
}

export function pickNextOrderReadyForStocker(state: ShopSaveState): OrderReadyEntry | null {
  if (!state.orderReadyBuffer || state.orderReadyBuffer.length === 0) return null;
  for (const entry of state.orderReadyBuffer) {
    const order = (state.activeOrders ?? []).find((o) => o.id === entry.orderId);
    if (!order || (order.status !== 'active' && order.status !== 'ready')) continue;
    const item = order.items.find((it) => it.weaponId === entry.weaponId);
    if (item && item.collected < item.required) {
      return { ...entry };
    }
  }
  return null;
}

export function takeOrderReadyForStocker(state: ShopSaveState): OrderReadyEntry | null {
  if (!state.orderReadyBuffer || state.orderReadyBuffer.length === 0) return null;
  const idx = state.orderReadyBuffer.findIndex((entry) => {
    const order = (state.activeOrders ?? []).find((o) => o.id === entry.orderId);
    if (!order || (order.status !== 'active' && order.status !== 'ready')) return false;
    const item = order.items.find((it) => it.weaponId === entry.weaponId);
    return Boolean(item && item.collected < item.required);
  });
  if (idx === -1) return null;
  const [picked] = state.orderReadyBuffer.splice(idx, 1);
  return picked;
}

export function depositWeaponToOrderCollection(
  state: ShopSaveState,
  orderId: string,
  weaponId: WeaponId,
): boolean {
  const order = (state.activeOrders ?? []).find((o) => o.id === orderId);
  if (!order || (order.status !== 'active' && order.status !== 'ready')) {
    return false;
  }
  const item = order.items.find((it) => it.weaponId === weaponId);
  if (!item || item.collected >= item.required) {
    return false;
  }
  item.collected += 1;
  refreshOrderStatuses(state);
  return true;
}

export function getTotalOrderCollectedItems(state: Pick<ShopSaveState, 'activeOrders'>): WeaponId[] {
  const list: WeaponId[] = [];
  for (const ord of state.activeOrders ?? []) {
    for (const item of ord.items) {
      for (let i = 0; i < item.collected; i++) {
        list.push(item.weaponId);
      }
    }
  }
  return list;
}

function returnWeaponUnitsToShop(state: ShopSaveState, weaponId: WeaponId, count: number): void {
  if (count <= 0) return;
  const maxSlots = getDisplaySlotsPerWeapon(state);
  let remaining = count;

  if (isWeaponUnlockedForTier(weaponId, state.shopTier)) {
    const invSpace = Math.max(0, maxSlots - (state.inventory[weaponId] ?? 0));
    const toInv = Math.min(remaining, invSpace);
    state.inventory[weaponId] = (state.inventory[weaponId] ?? 0) + toInv;
    remaining -= toInv;

    const totalCommitted = (state.inventory[weaponId] ?? 0) + (state.readyBuffer[weaponId] ?? 0);
    const bufSpace = Math.max(0, maxSlots - totalCommitted);
    const toBuf = Math.min(remaining, bufSpace);
    state.readyBuffer[weaponId] = (state.readyBuffer[weaponId] ?? 0) + toBuf;
    remaining -= toBuf;
  }

  // If rack and bench are completely full, convert excess safely into material salvage cost
  if (remaining > 0) {
    const refund = remaining * WEAPONS[weaponId].craftCost;
    state.gold += refund;
    state.totalProfit += refund;
  }
}

function releaseOrderResourcesToShop(state: ShopSaveState, order: SpecialOrder): void {
  // 1. Return already collected items to normal display stock / ready buffer
  for (const item of order.items) {
    if (item.collected > 0) {
      returnWeaponUnitsToShop(state, item.weaponId, item.collected);
      item.collected = 0;
    }
  }

  // 2. Return any order-ready bench items belonging to this order back to shop stock
  if (state.orderReadyBuffer && state.orderReadyBuffer.length > 0) {
    const kept: OrderReadyEntry[] = [];
    for (const entry of state.orderReadyBuffer) {
      if (entry.orderId === order.id) {
        returnWeaponUnitsToShop(state, entry.weaponId, 1);
      } else {
        kept.push(entry);
      }
    }
    state.orderReadyBuffer = kept;
  }

  // 3. Cancel unstarted queued crafts tagged with this order (refunding cost); detach activeCraft safely
  for (const smith of state.blacksmiths) {
    if (smith.activeCraft?.orderId === order.id) {
      smith.activeCraft.orderId = null;
    }
    if (smith.craftQueue.length > 0) {
      const keptQ: WeaponId[] = [];
      const keptOrderIds: Array<string | null> = [];
      const qOrderIds = smith.craftQueueOrderIds ?? [];
      for (let i = 0; i < smith.craftQueue.length; i++) {
        if (qOrderIds[i] === order.id) {
          const refund = WEAPONS[smith.craftQueue[i]].craftCost;
          state.gold += refund;
          state.totalCraftSpent = Math.max(0, state.totalCraftSpent - refund);
          state.totalProfit += refund;
        } else {
          keptQ.push(smith.craftQueue[i]);
          keptOrderIds.push(qOrderIds[i] ?? null);
        }
      }
      smith.craftQueue = keptQ;
      smith.craftQueueOrderIds = keptOrderIds;
    }
  }
  syncLegacyCraftFields(state);
}

export function cancelSpecialOrder(state: ShopSaveState, orderId: string): boolean {
  if (!state.activeOrders) return false;
  const idx = state.activeOrders.findIndex((o) => o.id === orderId);
  if (idx === -1) return false;
  const [removed] = state.activeOrders.splice(idx, 1);
  removed.status = 'cancelled';
  releaseOrderResourcesToShop(state, removed);
  ensureBoardOrders(state);
  return true;
}

export function tickActiveOrders(
  state: ShopSaveState,
  dt: number,
): { failedOrders: SpecialOrder[] } {
  const failedOrders: SpecialOrder[] = [];
  if (!state.activeOrders || state.activeOrders.length === 0) {
    return { failedOrders };
  }

  const remainingActive: SpecialOrder[] = [];
  for (const order of state.activeOrders) {
    if (order.timingKind === 'timed' && order.remainingSeconds !== null) {
      order.remainingSeconds = Math.max(0, order.remainingSeconds - dt);
      if (order.remainingSeconds <= 0) {
        order.status = 'failed';
        releaseOrderResourcesToShop(state, order);
        failedOrders.push(order);
        continue;
      }
    }
    remainingActive.push(order);
  }
  state.activeOrders = remainingActive;
  if (failedOrders.length > 0) {
    ensureBoardOrders(state);
  }
  return { failedOrders };
}

export function deliverSpecialOrder(
  state: ShopSaveState,
  orderId: string,
): { ok: boolean; rewardGold: number; reason?: 'not_found' | 'already_claimed' | 'incomplete' } {
  if (!state.activeOrders) return { ok: false, rewardGold: 0, reason: 'not_found' };
  const idx = state.activeOrders.findIndex((o) => o.id === orderId);
  if (idx === -1) return { ok: false, rewardGold: 0, reason: 'not_found' };

  const order = state.activeOrders[idx];
  if (order.rewardClaimed) {
    return { ok: false, rewardGold: 0, reason: 'already_claimed' };
  }
  if (!isOrderReadyToDeliver(order)) {
    return { ok: false, rewardGold: 0, reason: 'incomplete' };
  }

  order.rewardClaimed = true;
  order.status = 'completed';
  state.gold += order.rewardGold;
  state.totalRevenue += order.rewardGold;
  state.totalProfit += order.rewardGold;

  state.activeOrders.splice(idx, 1);
  ensureBoardOrders(state);
  return { ok: true, rewardGold: order.rewardGold };
}
