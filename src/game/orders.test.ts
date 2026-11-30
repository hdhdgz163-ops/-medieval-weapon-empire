import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceAllBlacksmiths,
  advanceBlacksmithCraftingDetailed,
  canStartOrQueueCraft,
  countCommittedWeaponStock,
  createInitialShopState,
  getCraftableWeaponsForTier,
  getDisplaySlotsPerWeapon,
  getEffectiveSellPrice,
  loadGameState,
  purchaseProductUpgrade,
  sanitizeLoadedState,
  saveGameState,
  WEAPONS,
} from './economy';
import {
  acceptSpecialOrder,
  assignStockToOrder,
  BOARD_ORDER_SLOTS,
  cancelSpecialOrder,
  canAcceptSpecialOrder,
  completeGoldenCheckout,
  countOrderInFlightWeapons,
  deliverSpecialOrder,
  depositWeaponToOrderCollection,
  ensureBoardOrders,
  generateRandomSpecialOrder,
  getRemainingToCraftForOrderItem,
  getTotalOrderCollectedItems,
  getGoldenTenXPrice,
  GOLDEN_PRICE_MULTIPLIER,
  GOLDEN_REWARD_MAX,
  GOLDEN_REWARD_MIN,
  GOLDEN_SPAWN_CHANCE,
  isOrderReadyToDeliver,
  MAX_ACTIVE_ORDERS,
  MIN_REGULAR_CUSTOMERS_BETWEEN_GOLDEN,
  pickNextOrderReadyForStocker,
  recordCustomerKindSpawned,
  rollGoldenRewardGold,
  shouldSpawnGoldenCustomer,
  startCraftForOrder,
  takeOrderReadyForStocker,
  tickActiveOrders,
} from './orders';
import {
  buildSpecialCustomerEnterPath,
  buildSpecialCustomerLeavePath,
  buildStockerOrderCollectionToOutputPath,
  buildStockerToOrderCollectionPath,
  detectNearbyZone,
  isPathCollisionFree,
  WAYPOINTS,
} from './pathfinding';

test('Golden Customer respects cooldown, never spawns consecutively, and replaces normal price cleanly on ad reward or 10x VIP sale', () => {
  const state = createInitialShopState();
  state.gold = 1000;

  // Cooldown: requires MIN_REGULAR_CUSTOMERS_BETWEEN_GOLDEN (3) regular customers before eligible
  assert.equal(MIN_REGULAR_CUSTOMERS_BETWEEN_GOLDEN, 3);
  assert.equal(shouldSpawnGoldenCustomer(state, false, 0.01), false);
  recordCustomerKindSpawned(state, 'regular'); // 1
  assert.equal(shouldSpawnGoldenCustomer(state, false, 0.01), false);
  recordCustomerKindSpawned(state, 'regular'); // 2
  assert.equal(shouldSpawnGoldenCustomer(state, false, 0.01), false);
  recordCustomerKindSpawned(state, 'regular'); // 3
  assert.equal(shouldSpawnGoldenCustomer(state, false, 0.01), true);

  // Blocked if probability roll is too high or another golden customer is already in shop
  assert.equal(shouldSpawnGoldenCustomer(state, false, GOLDEN_SPAWN_CHANCE + 0.01), false);
  assert.equal(shouldSpawnGoldenCustomer(state, true, 0.01), false);

  // Spawning golden resets regularSinceGolden to 0 -> cannot spawn next wave
  recordCustomerKindSpawned(state, 'golden');
  assert.equal(state.regularSinceGolden, 0);
  assert.equal(shouldSpawnGoldenCustomer(state, false, 0.0), false);

  // Reward bounds always stay within [800..1500]
  assert.equal(rollGoldenRewardGold(0), GOLDEN_REWARD_MIN);
  assert.equal(rollGoldenRewardGold(0.99999), GOLDEN_REWARD_MAX);
  for (let i = 0; i < 20; i++) {
    const rolled = rollGoldenRewardGold(i / 20);
    assert.ok(rolled >= 800 && rolled <= 1500);
  }

  // Ad reward mode REPLACES normal price (does NOT stack) and guards against double-claim
  const goldBeforeAd = state.gold;
  const adRes = completeGoldenCheckout(state, 'golden_tx_1', 'stoneSword', 'ad_reward', 1234);
  assert.equal(adRes.ok, true);
  assert.equal(adRes.payout, 1234);
  assert.equal(state.gold, goldBeforeAd + 1234);
  assert.equal(state.goldenSalesRevenue, 1234);
  assert.equal(state.customersServed, 1);
  assert.equal(state.weaponsSoldCount, 1);
  assert.equal(state.soldByWeapon.stoneSword, 1);

  const duplicateRes = completeGoldenCheckout(state, 'golden_tx_1', 'stoneSword', 'ad_reward', 1234);
  assert.equal(duplicateRes.ok, false);
  assert.equal(duplicateRes.reason, 'already_claimed');
  assert.equal(state.gold, goldBeforeAd + 1234);

  // Normal sell mode pays exact effective sell price (including product upgrade multiplier)
  purchaseProductUpgrade(state, 'woodenSword');
  const expectedNormalPrice = getEffectiveSellPrice('woodenSword', state);
  const goldBeforeNormal = state.gold;
  const normalRes = completeGoldenCheckout(state, 'golden_tx_2', 'woodenSword', 'normal');
  assert.equal(normalRes.ok, true);
  assert.equal(normalRes.payout, expectedNormalPrice);
  assert.equal(state.gold, goldBeforeNormal + expectedNormalPrice);

  // Golden 10x VIP sell mode pays exactly 10x the effective sell price and blocks duplicate claims
  assert.equal(GOLDEN_PRICE_MULTIPLIER, 10);
  const expectedTenX = getGoldenTenXPrice('woodenSword', state);
  assert.equal(expectedTenX, expectedNormalPrice * 10);
  const goldBeforeTenX = state.gold;
  const tenXRes = completeGoldenCheckout(state, 'golden_tx_3', 'woodenSword', 'golden_10x');
  assert.equal(tenXRes.ok, true);
  assert.equal(tenXRes.payout, expectedTenX);
  assert.equal(state.gold, goldBeforeTenX + expectedTenX);
  assert.equal(state.goldenSalesRevenue, 1234 + expectedNormalPrice + expectedTenX);
  assert.equal(state.soldByWeapon.woodenSword, 2);

  const dupTenX = completeGoldenCheckout(state, 'golden_tx_3', 'woodenSword', 'golden_10x');
  assert.equal(dupTenX.ok, false);
  assert.equal(dupTenX.reason, 'already_claimed');
  assert.equal(state.gold, goldBeforeTenX + expectedTenX);
});

test('Special Orders generate tier-craftable weapons and enforce MAX_ACTIVE_ORDERS = 2', () => {
  const tier1Craftable = new Set(getCraftableWeaponsForTier(1));
  const tier2Craftable = new Set(getCraftableWeaponsForTier(2));
  const tier3Craftable = new Set(getCraftableWeaponsForTier(3));

  for (let i = 0; i < 12; i++) {
    const o1 = generateRandomSpecialOrder(1);
    assert.ok(o1.items.length >= 1);
    for (const item of o1.items) {
      assert.equal(tier1Craftable.has(item.weaponId), true);
    }

    const o2 = generateRandomSpecialOrder(2);
    assert.ok(o2.items.length >= 1);
    for (const item of o2.items) {
      assert.equal(tier2Craftable.has(item.weaponId), true);
      assert.equal(WEAPONS[item.weaponId].material, 'stone');
    }

    const o3 = generateRandomSpecialOrder(3);
    assert.ok(o3.items.length >= 1);
    for (const item of o3.items) {
      assert.equal(tier3Craftable.has(item.weaponId), true);
      assert.equal(WEAPONS[item.weaponId].material, 'iron');
    }
  }

  const state = createInitialShopState();
  state.shopTier = 2;
  ensureBoardOrders(state);
  assert.equal(state.boardOrders.length, BOARD_ORDER_SLOTS);
  assert.equal(state.boardOrders.some((o) => o.timingKind === 'timed'), true);
  assert.equal(state.boardOrders.some((o) => o.timingKind === 'untimed'), true);

  // Accept 1st & 2nd order cleanly
  assert.equal(canAcceptSpecialOrder(state).ok, true);
  assert.equal(acceptSpecialOrder(state, state.boardOrders[0]).ok, true);
  assert.equal(state.activeOrders.length, 1);

  assert.equal(canAcceptSpecialOrder(state).ok, true);
  assert.equal(acceptSpecialOrder(state, state.boardOrders[0]).ok, true);
  assert.equal(state.activeOrders.length, MAX_ACTIVE_ORDERS);

  // Attempting a 3rd active order is strictly blocked
  assert.equal(canAcceptSpecialOrder(state).ok, false);
  assert.equal(canAcceptSpecialOrder(state).reason, 'max_orders');
  const third = generateRandomSpecialOrder(2);
  const thirdRes = acceptSpecialOrder(state, third);
  assert.equal(thirdRes.ok, false);
  assert.equal(thirdRes.reason, 'max_orders');
  assert.equal(state.activeOrders.length, 2);
});

test('Craft-for-Order routes finished items via orderReadyBuffer -> Stocker -> Order Collection -> Deliver', () => {
  const state = createInitialShopState();
  state.shopTier = 2;
  state.gold = 5000;
  state.inventory.stoneSword = 0;
  state.inventory.stoneAxe = 1;

  // Put regular racks at capacity for stoneAxe except 1 slot so we prove order crafting is isolated from rack capacity
  const maxPerRack = getDisplaySlotsPerWeapon(state);
  state.inventory.stoneSword = maxPerRack;
  assert.equal(canStartOrQueueCraft(state, 'stoneSword').reason, 'rack_full');

  const mixedOrder = {
    id: 'ord_test_mix',
    titleKey: 'order_guild_contract',
    archetype: 'merchant' as const,
    timingKind: 'untimed' as const,
    items: [
      { weaponId: 'stoneAxe' as const, required: 1, collected: 0 },
      { weaponId: 'stoneSword' as const, required: 2, collected: 0 },
    ],
    rewardGold: 620,
    durationSeconds: null,
    remainingSeconds: null,
    status: 'available' as const,
    rewardClaimed: false,
    createdAt: Date.now(),
  };

  assert.equal(acceptSpecialOrder(state, mixedOrder).ok, true);

  // Use Stock fulfills stoneAxe immediately (1/1)
  assert.equal(assignStockToOrder(state, 'ord_test_mix', 'stoneAxe'), true);
  assert.equal(state.inventory.stoneAxe, 0);
  assert.equal(state.activeOrders[0].items[0].collected, 1);

  // Craft for Order succeeds even when stoneSword rack is full, and does not count as regular committed stock
  assert.equal(startCraftForOrder(state, 'ord_test_mix', 'stoneSword'), true);
  assert.equal(startCraftForOrder(state, 'ord_test_mix', 'stoneSword'), true);
  // Attempting a 3rd craft beyond required (2) is rejected as fulfilled
  assert.equal(startCraftForOrder(state, 'ord_test_mix', 'stoneSword'), false);

  assert.equal(countCommittedWeaponStock(state, 'stoneSword'), maxPerRack);
  const activeOrd = state.activeOrders[0];
  assert.equal(countOrderInFlightWeapons(state, activeOrd.id, 'stoneSword').inCrafting, 2);
  assert.equal(getRemainingToCraftForOrderItem(state, activeOrd, 'stoneSword'), 0);

  // Complete both crafts -> must land in orderReadyBuffer, NOT regular readyBuffer
  const events1 = advanceBlacksmithCraftingDetailed(state, 0, 10);
  assert.equal(events1.some((e) => e.orderId === activeOrd.id && e.weaponId === 'stoneSword'), true);
  advanceAllBlacksmiths(state, 10);
  assert.equal(state.readyBuffer.stoneSword, 0);
  assert.equal(state.orderReadyBuffer.length, 2);

  // Stocker picks order items exclusively for Order Collection Zone
  for (let i = 0; i < 2; i++) {
    const peek = pickNextOrderReadyForStocker(state);
    assert.ok(peek !== null && peek.orderId === activeOrd.id);
    const taken = takeOrderReadyForStocker(state);
    assert.ok(taken !== null);
    assert.equal(depositWeaponToOrderCollection(state, taken.orderId, taken.weaponId), true);
  }
  assert.equal(state.orderReadyBuffer.length, 0);
  assert.equal(getTotalOrderCollectedItems(state).length, 3);
  assert.equal(isOrderReadyToDeliver(state.activeOrders[0]), true);
  assert.equal(state.activeOrders[0].status, 'ready');

  // Deliver Order pays rewardGold exactly once and frees slot
  const goldBeforeDeliver = state.gold;
  const deliverRes = deliverSpecialOrder(state, activeOrd.id);
  assert.equal(deliverRes.ok, true);
  assert.equal(deliverRes.rewardGold, 620);
  assert.equal(state.gold, goldBeforeDeliver + 620);
  assert.equal(state.activeOrders.length, 0);

  // Retrying delivery gives zero reward
  const retryRes = deliverSpecialOrder(state, activeOrd.id);
  assert.equal(retryRes.ok, false);
  assert.equal(state.gold, goldBeforeDeliver + 620);
});

test('Cancelling or expiring a Special Order returns items cleanly, refunds unstarted order crafts, and grants zero reward', () => {
  const state = createInitialShopState();
  state.shopTier = 2;
  state.gold = 3000;
  state.inventory.stoneDagger = 1;

  const timedOrder = {
    id: 'ord_timed_cancel',
    titleKey: 'order_watchtower_supply',
    archetype: 'warrior' as const,
    timingKind: 'timed' as const,
    items: [{ weaponId: 'stoneDagger' as const, required: 3, collected: 0 }],
    rewardGold: 260,
    durationSeconds: 30,
    remainingSeconds: 30,
    status: 'available' as const,
    rewardClaimed: false,
    createdAt: Date.now(),
  };

  assert.equal(acceptSpecialOrder(state, timedOrder).ok, true);
  assert.equal(assignStockToOrder(state, timedOrder.id, 'stoneDagger'), true); // 1 collected from stock
  assert.equal(startCraftForOrder(state, timedOrder.id, 'stoneDagger'), true); // activeCraft
  assert.equal(startCraftForOrder(state, timedOrder.id, 'stoneDagger'), true); // queued in craftQueueOrderIds

  const goldAfterStart = state.gold;
  // Cancel order: 0 reward, returns collected item (1) to inventory, refunds unstarted queued craft (stoneDagger cost)
  assert.equal(cancelSpecialOrder(state, timedOrder.id), true);
  assert.equal(state.activeOrders.length, 0);
  assert.equal(state.inventory.stoneDagger, 1);
  assert.equal(state.gold, goldAfterStart + WEAPONS.stoneDagger.craftCost);
  assert.deepEqual(state.blacksmiths[0].craftQueue, []);
  assert.equal(state.blacksmiths[0].activeCraft?.orderId, null);

  // Now test Timed Expiry vs Untimed persistence via tickActiveOrders
  const expOrder = { ...timedOrder, id: 'ord_exp', durationSeconds: 20, remainingSeconds: 20 };
  const untimedOrder = {
    id: 'ord_untimed',
    titleKey: 'order_duelist_kit',
    archetype: 'traveler' as const,
    timingKind: 'untimed' as const,
    items: [{ weaponId: 'stoneAxe' as const, required: 1, collected: 0 }],
    rewardGold: 180,
    durationSeconds: null,
    remainingSeconds: null,
    status: 'available' as const,
    rewardClaimed: false,
    createdAt: Date.now(),
  };

  assert.equal(acceptSpecialOrder(state, expOrder).ok, true);
  assert.equal(acceptSpecialOrder(state, untimedOrder).ok, true);
  state.orderReadyBuffer.push({ orderId: 'ord_exp', weaponId: 'stoneDagger' });
  const goldBeforeExpiry = state.gold;

  const midTick = tickActiveOrders(state, 10);
  assert.equal(midTick.failedOrders.length, 0);
  assert.equal(state.activeOrders[0].remainingSeconds, 10);

  const endTick = tickActiveOrders(state, 12);
  assert.equal(endTick.failedOrders.length, 1);
  assert.equal(endTick.failedOrders[0].id, 'ord_exp');
  assert.equal(state.activeOrders.length, 1);
  assert.equal(state.activeOrders[0].id, 'ord_untimed');
  assert.equal(state.orderReadyBuffer.length, 0);
  assert.equal(state.inventory.stoneDagger, 2); // returned orderReadyBuffer item back cleanly!
  assert.equal(state.gold, goldBeforeExpiry); // 0 reward on expiration
});

test('Special Orders, Golden Customer cooldown/claims, and orderReadyBuffer persist through save/load', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const state = createInitialShopState();
  state.shopTier = 2;
  state.gold = 4200;
  state.regularSinceGolden = 2;
  state.claimedGoldenTxIds = ['mtx_a', 'mtx_b'];
  ensureBoardOrders(state);

  const ord = {
    id: 'ord_persist',
    titleKey: 'order_vanguard_arsenal',
    archetype: 'warrior' as const,
    timingKind: 'timed' as const,
    items: [{ weaponId: 'stoneAxe' as const, required: 2, collected: 0 }],
    rewardGold: 340,
    durationSeconds: 100,
    remainingSeconds: 64,
    status: 'available' as const,
    rewardClaimed: false,
    createdAt: Date.now(),
  };
  assert.equal(acceptSpecialOrder(state, ord).ok, true);
  state.activeOrders[0].items[0].collected = 1;
  state.activeOrders[0].remainingSeconds = 64;
  state.orderReadyBuffer.push({ orderId: 'ord_persist', weaponId: 'stoneAxe' });

  saveGameState(state, mockStorage);
  const loaded = loadGameState(mockStorage);
  assert.equal(loaded.regularSinceGolden, 2);
  assert.deepEqual(loaded.claimedGoldenTxIds, ['mtx_a', 'mtx_b']);
  assert.equal(loaded.activeOrders.length, 1);
  assert.equal(loaded.activeOrders[0].id, 'ord_persist');
  assert.equal(loaded.activeOrders[0].items[0].collected, 1);
  assert.equal(loaded.activeOrders[0].remainingSeconds, 64);
  assert.equal(loaded.orderReadyBuffer.length, 1);
  assert.equal(loaded.boardOrders.length, state.boardOrders.length);

  // Sanitization drops orphan orderReadyBuffer entries pointing to missing orders
  const corrupted = sanitizeLoadedState({
    ...loaded,
    orderReadyBuffer: [
      { orderId: 'ord_persist', weaponId: 'stoneAxe' },
      { orderId: 'ord_ghost', weaponId: 'stoneSword' },
    ],
  });
  assert.equal(corrupted.orderReadyBuffer.length, 1);
});

test('Special Customer & Order paths avoid obstacles in Tier 1, Tier 2, & Tier 3 and zone detection isolates order carry from regular racks', () => {
  for (const tier of [1, 2, 3] as const) {
    for (const side of ['left', 'right', 'south'] as const) {
      const enter = buildSpecialCustomerEnterPath(side);
      assert.equal(
        isPathCollisionFree(enter, 0.2, false, tier),
        true,
        `Special enter collision tier=${tier}, side=${side}`,
      );
      const leave = [WAYPOINTS.specialCustomerWaitSpot, ...buildSpecialCustomerLeavePath(side)];
      assert.equal(
        isPathCollisionFree(leave, 0.2, false, tier),
        true,
        `Special leave collision tier=${tier}, side=${side}`,
      );
    }

    const toOrderCollection = [WAYPOINTS.forgeOutputPickupSpot, ...buildStockerToOrderCollectionPath()];
    assert.equal(
      isPathCollisionFree(toOrderCollection, 0.18, false, tier),
      true,
      `Stocker toOrderCollection collision tier=${tier}`,
    );

    const backToOutput = [WAYPOINTS.orderCollectionSpot, ...buildStockerOrderCollectionToOutputPath()];
    assert.equal(
      isPathCollisionFree(backToOutput, 0.18, false, tier),
      true,
      `Stocker orderCollectionToOutput collision tier=${tier}`,
    );
  }

  // Carrying an order-tagged stoneSword near swords rack must NOT prompt rack_swords
  const nearSwordRackWithOrder = detectNearbyZone({
    playerX: WAYPOINTS.rackSwordsSpot.x,
    playerZ: WAYPOINTS.rackSwordsSpot.z,
    shopTier: 2,
    officeUnlocked: false,
    officeUnlockCost: 120,
    playerCarrying: 'stoneSword',
    playerCarryingOrderId: 'ord_1',
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
  });
  assert.equal(nearSwordRackWithOrder, null);

  // Near Order Collection Zone with order-tagged weapon triggers order_collection prompt
  const nearOrderCollection = detectNearbyZone({
    playerX: WAYPOINTS.orderCollectionSpot.x,
    playerZ: WAYPOINTS.orderCollectionSpot.z,
    shopTier: 2,
    officeUnlocked: false,
    officeUnlockCost: 120,
    playerCarrying: 'stoneSword',
    playerCarryingOrderId: 'ord_1',
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
  });
  assert.equal(nearOrderCollection?.zone, 'order_collection');
  assert.equal(nearOrderCollection?.orderId, 'ord_1');

  // Near Order Board triggers order_board prompt
  const nearBoard = detectNearbyZone({
    playerX: WAYPOINTS.orderBoardSpot.x,
    playerZ: WAYPOINTS.orderBoardSpot.z,
    shopTier: 2,
    officeUnlocked: false,
    officeUnlockCost: 120,
    playerCarrying: null,
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
  });
  assert.equal(nearBoard?.zone, 'order_board');
});
