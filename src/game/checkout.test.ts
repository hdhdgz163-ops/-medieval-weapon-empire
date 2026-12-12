import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialShopState,
  getEffectiveSellPrice,
  getTopSellingWeapon,
  pickWeaponForCustomerProfile,
  recordCustomerLeftWithoutBuying,
  reserveWeaponFromRack,
  rollCustomerBuyerProfile,
} from './economy';
import {
  applyCustomerPersonalSpace,
  buildEnterAndBrowsePath,
  buildRackToRackPath,
  CHECKOUT_QUEUE_SLOTS,
  detectNearbyZone,
  isPathCollisionFree,
  RACK_BROWSE_SLOTS,
  selectFreeRackBrowseSlot,
} from './pathfinding';
import { CustomerAgent } from './types';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import {
  beginOrAdvanceManualCheckout,
  completeCheckoutSaleForAgent,
  isCheckoutQueueFull,
  isPointNearCheckoutCounter,
  MAX_CHECKOUT_QUEUE_CAPACITY,
  repackCheckoutQueue,
  selectFreeQueueSlot,
  selectFrontCheckoutCustomer,
} from './checkout';

function makeCustomer(overrides: Partial<CustomerAgent> = {}): CustomerAgent {
  return {
    id: `cust_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'regular',
    variant: 0,
    phase: 'waiting_checkout',
    targetWeapon: 'woodenSword',
    carryingWeapon: 'woodenSword',
    x: CHECKOUT_QUEUE_SLOTS[0].x,
    z: CHECKOUT_QUEUE_SLOTS[0].z,
    rotY: Math.PI / 2,
    walkCycle: 0,
    waypoints: [],
    queueSlot: 0,
    phaseTimer: 0,
    phaseDuration: 2.1,
    hasReservedCheckout: false,
    despawned: false,
    ...overrides,
  };
}

test('Checkout proximity covers all walkable sides of the counter without leaking across the shop', () => {
  const c1 = SHOP_LAYOUT.counters[1];
  assert.equal(isPointNearCheckoutCounter(c1.cashierX, c1.bounds.maxZ + 0.9), true, 'Customer front side');
  assert.equal(isPointNearCheckoutCounter(c1.cashierStandSpot.x, c1.cashierStandSpot.z), true, 'Cashier back side');
  assert.equal(isPointNearCheckoutCounter(c1.cashierX - 1.25, c1.centerZ), true, 'West side of cashier');
  assert.equal(isPointNearCheckoutCounter(c1.cashierX + 1.25, c1.centerZ), true, 'East side of cashier');
  assert.equal(isPointNearCheckoutCounter(-9.0, -7.0), false, 'Far back corner should not trigger checkout');
  assert.equal(isPointNearCheckoutCounter(-9.0, 6.5), false, 'Far front-left should not trigger checkout');

  const backZone = detectNearbyZone({
    playerX: c1.cashierStandSpot.x,
    playerZ: c1.cashierStandSpot.z,
    officeUnlocked: false,
    officeUnlockCost: 120,
    playerCarrying: null,
    hasWaitingCustomer: true,
    totalReadyCount: 0,
    canAffordOffice: true,
  });
  assert.equal(backZone?.zone, 'checkout');
});

test('Queue slots avoid collisions during walking_to_checkout and repack smoothly', () => {
  const walking0 = makeCustomer({ id: 'c0', phase: 'walking_to_checkout', queueSlot: 0 });
  const slotForSecond = selectFreeQueueSlot([walking0]);
  assert.equal(slotForSecond, 1);

  const waitingSecond = makeCustomer({
    id: 'c1',
    phase: 'waiting_checkout',
    queueSlot: 1,
    x: CHECKOUT_QUEUE_SLOTS[1].x,
    z: CHECKOUT_QUEUE_SLOTS[1].z,
  });
  repackCheckoutQueue([waitingSecond]);
  assert.equal(waitingSecond.queueSlot, 0);
  assert.equal(waitingSecond.waypoints.length, 1);
  assert.deepEqual(waitingSecond.waypoints[0], CHECKOUT_QUEUE_SLOTS[0]);
});

test('Manual checkout without cashier works even when waiting customer holds slot > 0 and never pays twice', () => {
  const state = createInitialShopState();
  state.staff.cashier.hired = false;
  const startGold = state.gold;

  // Empty queue -> no sale
  const emptyRes = beginOrAdvanceManualCheckout({
    state,
    playerNearCheckout: true,
    frontAgent: undefined,
  });
  assert.equal(emptyRes.outcome, 'no_customer');
  assert.equal(state.gold, startGold);

  // Customer arrived at queue while another walker had slot 0
  const walker = makeCustomer({ id: 'w', phase: 'walking_to_checkout', queueSlot: 0 });
  const waiter = makeCustomer({
    id: 'wait',
    phase: 'waiting_checkout',
    queueSlot: 1,
    carryingWeapon: 'woodenSword',
  });
  const front = selectFrontCheckoutCustomer([{ agent: walker }, { agent: waiter }]);
  assert.equal(front?.agent.id, 'wait');

  // Out of range fails cleanly
  const farRes = beginOrAdvanceManualCheckout({
    state,
    playerNearCheckout: false,
    frontAgent: front?.agent,
  });
  assert.equal(farRes.outcome, 'out_of_range');
  assert.equal(waiter.phase, 'waiting_checkout');

  // In range starts manual paying
  const startRes = beginOrAdvanceManualCheckout({
    state,
    playerNearCheckout: true,
    frontAgent: front?.agent,
  });
  assert.equal(startRes.outcome, 'started_paying');
  assert.equal(waiter.phase, 'paying');

  // Extra tap advances progress slightly without resetting
  const advRes = beginOrAdvanceManualCheckout({
    state,
    playerNearCheckout: true,
    frontAgent: front?.agent,
  });
  assert.equal(advRes.outcome, 'advanced_paying');
  assert.equal(waiter.phaseTimer, 0.25);

  // Atomic sale completion awards exact price once
  const expectedPrice = getEffectiveSellPrice('woodenSword', state);
  const sale1 = completeCheckoutSaleForAgent(state, waiter);
  assert.deepEqual(sale1, {
    soldWeapon: 'woodenSword',
    soldWeapons: ['woodenSword'],
    earned: expectedPrice,
  });
  assert.equal(state.gold, startGold + expectedPrice);
  assert.equal(state.customersServed, 1);
  assert.equal(state.weaponsSoldCount, 1);
  assert.equal(state.regularSalesRevenue, expectedPrice);
  assert.equal(state.soldByWeapon.woodenSword, 1);

  // Attempting to pay again (even if carryingWeapon is artificially re-populated) is blocked by paymentCompleted guard
  waiter.carryingWeapon = 'woodenSword';
  const sale2 = completeCheckoutSaleForAgent(state, waiter);
  assert.equal(sale2, null);
  assert.equal(state.gold, startGold + expectedPrice);
  assert.equal(state.customersServed, 1);
});

test('Multi-item bulk customer cart checkout accounts for all items, updates topSellingWeapon, and increments customersServed once', () => {
  const state = createInitialShopState();
  state.inventory.woodenSword = 2;
  state.inventory.woodenDagger = 2;
  const startGold = state.gold;

  assert.equal(reserveWeaponFromRack(state, 'woodenSword'), true);
  assert.equal(reserveWeaponFromRack(state, 'woodenDagger'), true);
  assert.equal(state.inventory.woodenSword, 1);
  assert.equal(state.inventory.woodenDagger, 1);

  const bulkCustomer = makeCustomer({
    id: 'bulk_1',
    buyerProfile: 'bulk',
    carryingWeapon: 'woodenSword',
    carryingWeapons: ['woodenSword', 'woodenDagger'],
  });

  const expectedTotal =
    getEffectiveSellPrice('woodenSword', state) + getEffectiveSellPrice('woodenDagger', state);
  const sale = completeCheckoutSaleForAgent(state, bulkCustomer);
  assert.deepEqual(sale, {
    soldWeapon: 'woodenSword',
    soldWeapons: ['woodenSword', 'woodenDagger'],
    earned: expectedTotal,
  });

  assert.equal(state.gold, startGold + expectedTotal);
  assert.equal(state.totalRevenue, expectedTotal);
  assert.equal(state.regularSalesRevenue, expectedTotal);
  assert.equal(state.customersServed, 1);
  assert.equal(state.weaponsSoldCount, 2);
  assert.equal(state.soldByWeapon.woodenSword, 1);
  assert.equal(state.soldByWeapon.woodenDagger, 1);

  // Sell one more woodenSword and verify topSellingWeapon identifies woodenSword (count: 2)
  const secondCustomer = makeCustomer({
    id: 'c_2',
    carryingWeapon: 'woodenSword',
    carryingWeapons: ['woodenSword'],
  });
  completeCheckoutSaleForAgent(state, secondCustomer);
  assert.deepEqual(getTopSellingWeapon(state), { weaponId: 'woodenSword', count: 2 });
});

test('Customer profiles, out-of-stock empty-handed departure, distributed rack slots, and personal-space separation work across all tiers', () => {
  const state = createInitialShopState();
  state.shopTier = 3;
  state.inventory.ironSword = 2;
  state.inventory.ironSickle = 1;
  state.inventory.woodenDagger = 1;

  // Collector profile prioritizes high-tier iron weapons over leftover wood stock
  const collectorPick = pickWeaponForCustomerProfile(state, 'collector', { randomValue: 0 });
  assert.equal(collectorPick, 'ironSickle');

  // Bulk profile prioritizes weapons with stock >= 2
  const bulkPick = pickWeaponForCustomerProfile(state, 'bulk', { randomValue: 0 });
  assert.equal(bulkPick, 'ironSword');

  // Roll profile produces valid walkSpeedMultiplier and desiredQuantity bounded by stock
  const rolledBulk = rollCustomerBuyerProfile('regular', 4, () => 0.8);
  assert.equal(rolledBulk.buyerProfile, 'bulk');
  assert.equal(rolledBulk.desiredQuantity, 2);
  assert.ok(rolledBulk.walkSpeedMultiplier >= 0.88 && rolledBulk.walkSpeedMultiplier <= 1.16);

  // When stock runs out before customer picks up, reserveWeaponFromRack fails and customer leaves empty-handed
  state.inventory.ironSword = 0;
  state.inventory.ironSickle = 0;
  state.inventory.woodenDagger = 0;
  state.inventory.woodenSword = 0;
  assert.equal(reserveWeaponFromRack(state, 'ironSword'), false);
  assert.equal(pickWeaponForCustomerProfile(state, 'direct'), null);
  recordCustomerLeftWithoutBuying(state);
  assert.equal(state.customersLeftWithoutBuying, 1);

  // Distributed rack browse slots prevent multiple customers from targeting the exact same spot
  const cA = makeCustomer({
    id: 'a',
    phase: 'browsing',
    targetWeapon: 'ironSword',
    rackSlotIndex: 0,
  });
  const cB = makeCustomer({
    id: 'b',
    phase: 'entering',
    targetWeapon: 'ironSword',
    rackSlotIndex: 1,
  });
  const nextSlot = selectFreeRackBrowseSlot('ironSword', 3, [cA, cB]);
  assert.equal(nextSlot, 2);

  // All rack browse slots (0, 1, 2) and rack-to-rack comparison paths are collision-free
  for (let slot = 0; slot < RACK_BROWSE_SLOTS.swords.length; slot++) {
    const enterPath = buildEnterAndBrowsePath('south', 'ironSword', 3, slot);
    assert.equal(isPathCollisionFree(enterPath, 0.18, false, 3, true), true);
  }
  const rackToRack = [
    RACK_BROWSE_SLOTS.swords[1],
    ...buildRackToRackPath('ironSword', 'ironAxe', 3, 2),
  ];
  assert.equal(isPathCollisionFree(rackToRack, 0.18, false, 3, true), true);

  // Personal-space steering separates two overlapping customers while keeping them inside allowed customer zones
  const over1 = makeCustomer({
    id: 'ov1',
    phase: 'browsing',
    x: -5.3,
    z: 2.7,
  });
  const over2 = makeCustomer({
    id: 'ov2',
    phase: 'browsing',
    x: -5.3,
    z: 2.7,
  });
  applyCustomerPersonalSpace([over1, over2], 0.1, {
    playerPos: { x: -5.1, z: 2.7 },
    shopTier: 3,
    officeUnlocked: true,
    hasWoodClearance: true,
  });
  const sepDist = Math.hypot(over1.x - over2.x, over1.z - over2.z);
  assert.ok(sepDist > 0.01, 'Overlapping customers are pushed apart');
  assert.ok(over1.z >= -5.1 && over1.x <= 6.7, 'Customer stays out of forge and office');

  // Queue capacity full check
  const fullQueue = Array.from({ length: MAX_CHECKOUT_QUEUE_CAPACITY }, (_, idx) =>
    makeCustomer({ id: `q_${idx}`, phase: 'waiting_checkout', queueSlot: idx }),
  );
  assert.equal(isCheckoutQueueFull(fullQueue), true);
  assert.equal(isCheckoutQueueFull(fullQueue.slice(0, MAX_CHECKOUT_QUEUE_CAPACITY - 1)), false);
});

