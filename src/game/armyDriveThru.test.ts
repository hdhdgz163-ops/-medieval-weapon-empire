import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialShopState } from './economy';
import {
  buildTycoonPad,
  canBuildTycoonPad,
  canHireEmployee,
  canUpgradeEmployee,
  EMPLOYEE_HIRE_TABLE,
  EMPLOYEE_IDS,
  ensureTycoonModeState,
  getEmployeeDualStats,
  hireEmployee,
  isPadVisibleForPurchase,
  PLAYER_LEVEL_XP_TABLE,
  TYCOON_BUILD_PADS,
  upgradeEmployee,
} from './tycoon';
import {
  ARMY_BULK_BONUS_MULTIPLIER,
  ARMY_CART_QUEUE_Z,
  ARMY_CART_WINDOW_Z,
  ARMY_CASHIER_HIRE_COST,
  ARMY_DRIVE_THRU_COST,
  ARMY_MAX_QUEUE,
  ARMY_ORDER_MAX_QTY,
  ARMY_ORDER_MIN_QTY,
  ARMY_ROYAL_BONUS_MULTIPLIER,
  ARMY_SUPPLY_RACK_CAPACITIES,
  ARMY_SUPPLY_RACK_UPGRADE_COST,
  canUpgradeArmySupplyRack,
  canUpgradeExtraShelf,
  computeArmyBulkPayout,
  createArmyCartOrder,
  deliverFromSupplyRackToArmyCart,
  deliverOneFromStackToArmyCart,
  depositOneWeaponToArmySupplyRack,
  depositOneWeaponToExtraShelf,
  ensureArmyDriveThruState,
  ensureExtraDisplayShelvesState,
  EXTRA_RACK_CAPACITIES,
  EXTRA_RACK_HALL1_COST,
  EXTRA_RACK_HALL2_COST,
  EXTRA_RACK_UPGRADE_COSTS,
  getActiveWaitingArmyCart,
  getArmySupplyRackCapacity,
  getExtraShelfCapacity,
  getUnlockedArmyOrderWeapons,
  takeWeaponFromExtraShelf,
  tickArmyDriveThru,
  upgradeArmySupplyRack,
  upgradeExtraShelf,
} from './armyDriveThru';
import { WEAPON_CATALOG } from './weaponCatalog';

describe('Army Drive-Thru Expansion, Employee #7 & Extra Display Shelves', () => {
  it('enforces Army Drive-Thru progressive reveal after Hall 2 and exact 120,000 gold cost', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    state.gold = 500_000;
    tycoon.playerLevel = 30;
    tycoon.playerXp = PLAYER_LEVEL_XP_TABLE[30];

    assert.equal(TYCOON_BUILD_PADS.army_drive_thru.cost, ARMY_DRIVE_THRU_COST);
    assert.equal(ARMY_DRIVE_THRU_COST, 120_000);
    assert.equal(isPadVisibleForPurchase(tycoon, 'army_drive_thru'), false);
    assert.equal(canBuildTycoonPad(state, tycoon, 'army_drive_thru').ok, false);

    // Unlock Hall 2 prerequisite
    tycoon.builtPads.hall_2_expansion = true;
    assert.equal(isPadVisibleForPurchase(tycoon, 'army_drive_thru'), true);
    assert.equal(canBuildTycoonPad(state, tycoon, 'army_drive_thru').ok, true);

    const goldBefore = state.gold;
    assert.equal(buildTycoonPad(state, tycoon, 'army_drive_thru'), true);
    assert.equal(tycoon.builtPads.army_drive_thru, true);
    assert.equal(state.gold, goldBefore - 120_000);
  });

  it('spawns up to 3 Army Carts requesting 3-5 built weapons with +40% bulk bonus payout', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.army_drive_thru = true;
    tycoon.builtPads.factory_wooden_sword = true;
    tycoon.builtPads.factory_iron_sword = true;

    const unlocked = getUnlockedArmyOrderWeapons(tycoon);
    assert.deepEqual(unlocked, ['woodenSword', 'ironSword']);

    const order = createArmyCartOrder(state, tycoon, 0, () => 0.9, 'ironSword');
    assert.equal(order.weaponId, 'ironSword');
    assert.ok(order.requestedQty >= ARMY_ORDER_MIN_QTY && order.requestedQty <= ARMY_ORDER_MAX_QTY);
    const expectedPayout = Math.round(
      WEAPON_CATALOG.ironSword.baseSellPrice * order.requestedQty * ARMY_BULK_BONUS_MULTIPLIER,
    );
    assert.equal(order.totalPayout, expectedPayout);
    assert.equal(computeArmyBulkPayout(100, 4), 560);

    // Tick enough time for 3 carts to spawn and queue without exceeding ARMY_MAX_QUEUE
    const ad = ensureArmyDriveThruState(tycoon);
    ad.spawnTimer = 0.1;
    for (let i = 0; i < 600; i++) {
      tickArmyDriveThru(state, tycoon, 0.1, () => 0.1);
    }
    const activeCarts = ad.carts.filter((c) => c.phase !== 'leaving');
    assert.equal(activeCarts.length, ARMY_MAX_QUEUE);
    const front = getActiveWaitingArmyCart(ad);
    assert.ok(front, 'Front cart should arrive and wait at window');
    assert.equal(front.posZ, ARMY_CART_WINDOW_Z);
  });

  it('supports Military Supply Rack (6 -> 10 for 45,000g) and direct + automated Employee #7 delivery', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    state.gold = 200_000;
    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.army_drive_thru = true;
    tycoon.builtPads.factory_wooden_sword = true;

    const ad = ensureArmyDriveThruState(tycoon);
    assert.equal(getArmySupplyRackCapacity(ad), ARMY_SUPPLY_RACK_CAPACITIES[1]);
    assert.equal(getArmySupplyRackCapacity(ad), 6);

    // Put a waiting cart requesting 3 woodenSwords
    const cart = createArmyCartOrder(state, tycoon, 0, () => 0.0, 'woodenSword');
    cart.requestedQty = 3;
    cart.totalPayout = computeArmyBulkPayout(WEAPON_CATALOG.woodenSword.baseSellPrice, 3);
    cart.posZ = ARMY_CART_WINDOW_Z;
    cart.phase = 'waiting';
    ad.carts = [cart];

    // Deposit into Military Supply Rack
    const playerStack: Array<'woodenSword'> = ['woodenSword', 'woodenSword', 'woodenSword'];
    assert.equal(depositOneWeaponToArmySupplyRack(tycoon, playerStack), 'woodenSword');
    assert.equal(depositOneWeaponToArmySupplyRack(tycoon, playerStack), 'woodenSword');
    assert.equal(ad.supplyStock.length, 2);

    // Direct delivery of 1 unit from player stack
    const directOut = deliverOneFromStackToArmyCart(state, tycoon, playerStack);
    assert.equal(directOut.delivered, true);
    assert.equal(directOut.completedOrder, false);
    assert.equal(cart.deliveredQty, 1);

    // Employee #7 delivers remaining 2 units in one handoff (efficiency 2x) from Supply Rack
    const empOut = deliverFromSupplyRackToArmyCart(state, tycoon, 2);
    assert.equal(empOut.delivered, true);
    assert.equal(empOut.completedOrder, true);
    assert.equal(empOut.payoutGold, cart.totalPayout);
    assert.equal(ad.cashPileGold, cart.totalPayout);
    assert.equal(ad.supplyStock.length, 0);
    assert.equal(cart.phase, 'leaving');
    assert.equal(ad.completedOrders, 1);

    // Upgrade Military Supply Rack 6 -> 10 for 45,000 gold
    const check = canUpgradeArmySupplyRack(state, tycoon);
    assert.equal(check.ok, true);
    assert.equal(check.cost, ARMY_SUPPLY_RACK_UPGRADE_COST);
    assert.equal(upgradeArmySupplyRack(state, tycoon), true);
    assert.equal(getArmySupplyRackCapacity(ad), 10);
    assert.equal(state.gold, 200_000 - 45_000);
  });

  it('enforces Employee #7 HR rules (65,000g, pad_locked before Drive-Thru, Lv.45 Lv.2 speed lock)', () => {
    assert.equal(EMPLOYEE_IDS.length, 8);
    assert.equal(EMPLOYEE_HIRE_TABLE[7].hireCost, ARMY_CASHIER_HIRE_COST);
    assert.equal(ARMY_CASHIER_HIRE_COST, 65_000);

    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    state.gold = 500_000;
    tycoon.playerLevel = 30;
    tycoon.playerXp = PLAYER_LEVEL_XP_TABLE[30];

    // Locked until army_drive_thru is built
    const beforePad = canHireEmployee(state, tycoon, 7);
    assert.equal(beforePad.ok, false);
    assert.equal(beforePad.reason, 'pad_locked');

    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.army_drive_thru = true;
    assert.equal(canHireEmployee(state, tycoon, 7).ok, true);
    assert.equal(hireEmployee(state, tycoon, 7), true);
    assert.equal(tycoon.employees[7].hired, true);

    // Speed upgrade 1 (1.00 -> 1.10) allowed at Lv.30; Speed upgrade 2 (1.10 -> 1.20) locked until Lv.45
    assert.equal(upgradeEmployee(state, tycoon, 7, 'speed'), true);
    assert.equal(getEmployeeDualStats(7, tycoon.employees[7]).speed, 1.1);
    const speed2At30 = canUpgradeEmployee(state, tycoon, 7, 'speed');
    assert.equal(speed2At30.ok, false);
    assert.equal(speed2At30.reason, 'level_locked');
    assert.equal(speed2At30.requiredPlayerLevel, 45);

    tycoon.playerLevel = 45;
    tycoon.playerXp = PLAYER_LEVEL_XP_TABLE[45];
    assert.equal(upgradeEmployee(state, tycoon, 7, 'speed'), true);
    assert.equal(getEmployeeDualStats(7, tycoon.employees[7]).speed, 1.2);
  });

  it('retires legacy extra_rack_hall_1/2 pads in the 12-rack architecture while preserving extra-shelf helpers for legacy saves', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    state.gold = 300_000;
    tycoon.playerLevel = 30;
    tycoon.playerXp = PLAYER_LEVEL_XP_TABLE[30];
    tycoon.builtPads.rack_iron_sword = true;
    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.rack_battle_axe = true;

    // Legacy extra_rack pads are hidden/retired in the new 12-rack layout
    assert.equal(TYCOON_BUILD_PADS.extra_rack_hall_1.cost, EXTRA_RACK_HALL1_COST);
    assert.equal(TYCOON_BUILD_PADS.extra_rack_hall_2.cost, EXTRA_RACK_HALL2_COST);
    assert.equal(isPadVisibleForPurchase(tycoon, 'extra_rack_hall_1'), false);
    assert.equal(isPadVisibleForPurchase(tycoon, 'extra_rack_hall_2'), false);
    assert.equal(buildTycoonPad(state, tycoon, 'extra_rack_hall_1'), false);
    assert.equal(buildTycoonPad(state, tycoon, 'extra_rack_hall_2'), false);

    // Pure extra-shelf helper functions remain safe if invoked on legacy saves
    tycoon.builtPads.extra_rack_hall_1 = true;
    tycoon.builtPads.extra_rack_hall_2 = true;
    assert.equal(getExtraShelfCapacity(tycoon, 1), EXTRA_RACK_CAPACITIES[1]);
    assert.equal(getExtraShelfCapacity(tycoon, 2), EXTRA_RACK_CAPACITIES[1]);

    const mixedStack: Array<'battleAxe' | 'ironSword'> = ['battleAxe', 'ironSword'];
    assert.equal(depositOneWeaponToExtraShelf(tycoon, 1, mixedStack), 'ironSword');
    assert.equal(depositOneWeaponToExtraShelf(tycoon, 1, mixedStack), null);
    assert.equal(depositOneWeaponToExtraShelf(tycoon, 2, mixedStack), 'battleAxe');
    assert.equal(takeWeaponFromExtraShelf(tycoon, 1, 'ironSword'), 'ironSword');
    assert.equal(takeWeaponFromExtraShelf(tycoon, 2, 'battleAxe'), 'battleAxe');

    assert.equal(canUpgradeExtraShelf(state, tycoon, 1).cost, EXTRA_RACK_UPGRADE_COSTS[1]);
    assert.equal(canUpgradeExtraShelf(state, tycoon, 2).cost, EXTRA_RACK_UPGRADE_COSTS[2]);
    assert.equal(upgradeExtraShelf(state, tycoon, 1), true);
    assert.equal(upgradeExtraShelf(state, tycoon, 2), true);
    assert.equal(getExtraShelfCapacity(tycoon, 1), 6);
    assert.equal(getExtraShelfCapacity(tycoon, 2), 6);
  });

  it('safely migrates legacy saves missing Employee #7, Army Drive-Thru, and Extra Shelves', () => {
    const legacy = createInitialShopState();
    const tycoon = ensureTycoonModeState(legacy);
    legacy.gold = 99_999;
    // Simulate older persisted object missing new fields
    delete (tycoon as { armyDriveThru?: unknown }).armyDriveThru;
    delete (tycoon as { extraShelves?: unknown }).extraShelves;
    delete (tycoon.employees as Record<number, unknown>)[7];
    delete (tycoon.builtPads as Record<string, unknown>).army_drive_thru;

    const migrated = ensureTycoonModeState(legacy);
    assert.equal(legacy.gold, 99_999);
    assert.equal(migrated.employees[7].hired, false);
    assert.equal(migrated.builtPads.army_drive_thru, false);
    assert.equal(ensureArmyDriveThruState(migrated).supplyRackLevel, 1);
    assert.equal(ensureExtraDisplayShelvesState(migrated).hall1.level, 1);
    assert.equal(ensureExtraDisplayShelvesState(migrated).hall2.level, 1);
  });

  it('supports Royal Golden King Carriage with 2.2x royal payout, legacy tier migration, and >= 7m horse-cart queue spacing', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.army_drive_thru = true;
    tycoon.builtPads.factory_arcane_staff = true;

    // Queue spacing must comfortably fit longer Royal Carriage + pulling horse without overlap
    assert.ok(ARMY_CART_QUEUE_Z.length >= 3);
    for (let i = 1; i < ARMY_CART_QUEUE_Z.length; i++) {
      const gap = Math.abs(ARMY_CART_QUEUE_Z[i] - ARMY_CART_QUEUE_Z[i - 1]);
      assert.ok(gap >= 7.0, `Expected queue gap >= 7.0m, got ${gap}`);
    }

    // Regular vs Royal payout comparison
    const regularOrder = createArmyCartOrder(state, tycoon, 0, () => 0.1, 'arcaneStaff', 'regular');
    const royalOrder = createArmyCartOrder(state, tycoon, 0, () => 0.1, 'arcaneStaff', 'royal');
    assert.equal(regularOrder.tier, 'regular');
    assert.equal(royalOrder.tier, 'royal');
    assert.equal(royalOrder.requestedQty, regularOrder.requestedQty);
    assert.ok(
      royalOrder.totalPayout > regularOrder.totalPayout,
      'Royal Golden Carriage must reward higher gold than Regular Army Cart',
    );
    assert.equal(
      computeArmyBulkPayout(100, 4, 'royal'),
      Math.round(100 * 4 * ARMY_ROYAL_BONUS_MULTIPLIER),
    );

    // Random tier roll inside [0.5, 0.78) selects royal
    const rolledRoyal = createArmyCartOrder(state, tycoon, 0, () => 0.62, 'arcaneStaff');
    assert.equal(rolledRoyal.tier, 'royal');

    // Delivering a Royal Carriage credits the higher royal payout to cashPileGold
    const ad = ensureArmyDriveThruState(tycoon);
    royalOrder.posZ = ARMY_CART_WINDOW_Z;
    royalOrder.phase = 'waiting';
    ad.carts = [royalOrder];
    ad.supplyStock = Array.from({ length: royalOrder.requestedQty }, () => 'arcaneStaff');
    const res = deliverFromSupplyRackToArmyCart(state, tycoon, royalOrder.requestedQty);
    assert.equal(res.delivered, true);
    assert.equal(res.completedOrder, true);
    assert.equal(res.payoutGold, royalOrder.totalPayout);
    assert.equal(ad.cashPileGold, royalOrder.totalPayout);

    // Legacy cart missing `tier` field safely defaults to `'regular'`
    const legacyCart = { ...regularOrder } as unknown as Record<string, unknown>;
    delete legacyCart.tier;
    ad.carts = [legacyCart as unknown as typeof regularOrder];
    const ensured = ensureArmyDriveThruState(tycoon);
    assert.equal(ensured.carts[0].tier, 'regular');
  });

  it('supports all 4 Convoy Types (donkey_rider, standard_chariot, long_battalion 2-3 weapon types x 3-12, royal_chariot), Military Banner Lv.1-3, and 3 Hype Torches streak', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.army_drive_thru = true;
    tycoon.builtPads.factory_wooden_sword = true;
    tycoon.builtPads.factory_iron_sword = true;
    tycoon.builtPads.factory_knight_shield = true;
    tycoon.builtPads.factory_battle_axe = true;
    tycoon.builtPads.factory_royal_bow = true;
    tycoon.builtPads.factory_arcane_staff = true;

    const ad = ensureArmyDriveThruState(tycoon);

    // 1. Donkey Rider requests strictly from first 3 factories (Hall 1) with small quantity 1..3
    const donkeyOrder = createArmyCartOrder(
      state,
      tycoon,
      0,
      () => 0.4,
      undefined,
      undefined,
      'donkey_rider',
    );
    assert.equal(donkeyOrder.convoyType, 'donkey_rider');
    assert.equal(donkeyOrder.items.length, 1);
    assert.ok(
      ['woodenSword', 'ironSword', 'knightShield'].includes(donkeyOrder.items[0].weaponId),
      'Donkey Rider must only request from the first 3 factories',
    );
    assert.ok(donkeyOrder.requestedQty >= 1 && donkeyOrder.requestedQty <= 3);

    // 2. Long Battalion Chariot (20 soldiers) requests 2-3 weapon types simultaneously, 3-12 each
    let rngStep = 0;
    const seqRng = () => {
      rngStep = (rngStep + 1) % 7;
      return [0.85, 0.12, 0.48, 0.77, 0.31, 0.64, 0.92][rngStep];
    };
    const battalionOrder = createArmyCartOrder(
      state,
      tycoon,
      0,
      seqRng,
      undefined,
      undefined,
      'long_battalion',
    );
    assert.equal(battalionOrder.convoyType, 'long_battalion');
    assert.ok(
      battalionOrder.items.length >= 2 && battalionOrder.items.length <= 3,
      `Expected 2-3 weapon types in long_battalion, got ${battalionOrder.items.length}`,
    );
    for (const item of battalionOrder.items) {
      assert.ok(
        item.requestedQty >= 3 && item.requestedQty <= 12,
        `Expected item qty 3..12, got ${item.requestedQty}`,
      );
    }

    // 3. Military Banner Level 3 (15+ convoys) grants +25% gold bonus
    ad.completedOrders = 0;
    const lv1Standard = createArmyCartOrder(
      state,
      tycoon,
      0,
      () => 0.2,
      'ironSword',
      undefined,
      'standard_chariot',
    );
    ad.completedOrders = 15;
    const lv3Standard = createArmyCartOrder(
      state,
      tycoon,
      0,
      () => 0.2,
      'ironSword',
      undefined,
      'standard_chariot',
    );
    assert.equal(
      lv3Standard.totalPayout,
      Math.round(lv1Standard.totalPayout * 1.25),
      'Banner Level 3 must grant +25% bonus gold to convoys',
    );

    // 4. 3 Hype Torches Streak: completing 3 orders before timer expires ignites 1 -> 2 -> 3 and guarantees a 2x Royal Chariot next
    ad.hypeTorchesLit = 0;
    ad.queuedBonusRoyal = false;

    for (let streak = 1; streak <= 3; streak++) {
      const c = createArmyCartOrder(
        state,
        tycoon,
        0,
        () => 0.0,
        'woodenSword',
        undefined,
        'donkey_rider',
      );
      c.posZ = ARMY_CART_WINDOW_Z;
      c.phase = 'waiting';
      ad.carts = [c];
      const stack = Array.from({ length: c.requestedQty }, () => 'woodenSword' as const);
      let lastRes = deliverOneFromStackToArmyCart(state, tycoon, stack);
      while (!lastRes.completedOrder && stack.length > 0) {
        lastRes = deliverOneFromStackToArmyCart(state, tycoon, stack);
      }
      assert.equal(lastRes.completedOrder, true);
      assert.equal(lastRes.torchIgnited, streak as 1 | 2 | 3);
      if (streak < 3) {
        assert.equal(ad.hypeTorchesLit, streak);
      } else {
        assert.equal(lastRes.triggeredRoyalStreak, true);
        assert.equal(ad.hypeTorchesLit, 0);
        assert.equal(ad.queuedBonusRoyal, true);
      }
    }

    // Next spawned order automatically consumes queuedBonusRoyal and spawns a 2x Royal Chariot
    const bonusRoyal = createArmyCartOrder(state, tycoon, 0, () => 0.2);
    assert.equal(bonusRoyal.convoyType, 'royal_chariot');
    assert.equal(bonusRoyal.isBonusRoyal2x, true);
    assert.equal(ad.queuedBonusRoyal, false);

    // 5. Letting the gate patience timer expire resets lit torches to 0 and forces next convoy to be donkey_rider
    ad.hypeTorchesLit = 2;
    bonusRoyal.posZ = ARMY_CART_WINDOW_Z;
    bonusRoyal.phase = 'waiting';
    bonusRoyal.patienceTimer = bonusRoyal.patienceDuration - 0.05;
    ad.carts = [bonusRoyal];
    tickArmyDriveThru(state, tycoon, 0.2, () => 0.5);
    assert.equal(ad.hypeTorchesLit, 0);
    assert.equal(ad.queuedPityDonkey, true);

    const pityConvoy = createArmyCartOrder(state, tycoon, 0, () => 0.9);
    assert.equal(pityConvoy.convoyType, 'donkey_rider');
    assert.equal(ad.queuedPityDonkey, false);
  });
});

