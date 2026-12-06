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
  ARMY_CART_WINDOW_Z,
  ARMY_CASHIER_HIRE_COST,
  ARMY_DRIVE_THRU_COST,
  ARMY_MAX_QUEUE,
  ARMY_ORDER_MAX_QTY,
  ARMY_ORDER_MIN_QTY,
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
    assert.equal(EMPLOYEE_IDS.length, 7);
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

  it('supports Hall 1 & Hall 2 Extra Display Shelves (8k & 85k, 4 -> 6 upgrade, hall weapon filter)', () => {
    const state = createInitialShopState();
    const tycoon = ensureTycoonModeState(state);
    state.gold = 300_000;
    tycoon.playerLevel = 30;
    tycoon.playerXp = PLAYER_LEVEL_XP_TABLE[30];
    tycoon.builtPads.rack_iron_sword = true;
    tycoon.builtPads.hall_2_expansion = true;
    tycoon.builtPads.rack_battle_axe = true;

    assert.equal(TYCOON_BUILD_PADS.extra_rack_hall_1.cost, EXTRA_RACK_HALL1_COST);
    assert.equal(TYCOON_BUILD_PADS.extra_rack_hall_2.cost, EXTRA_RACK_HALL2_COST);
    assert.equal(buildTycoonPad(state, tycoon, 'extra_rack_hall_1'), true);
    assert.equal(buildTycoonPad(state, tycoon, 'extra_rack_hall_2'), true);

    assert.equal(getExtraShelfCapacity(tycoon, 1), EXTRA_RACK_CAPACITIES[1]);
    assert.equal(getExtraShelfCapacity(tycoon, 2), EXTRA_RACK_CAPACITIES[1]);

    // Hall 1 shelf rejects Hall 2 weapon, accepts Hall 1 weapon
    const mixedStack: Array<'battleAxe' | 'ironSword'> = ['battleAxe', 'ironSword'];
    assert.equal(depositOneWeaponToExtraShelf(tycoon, 1, mixedStack), 'ironSword');
    assert.equal(depositOneWeaponToExtraShelf(tycoon, 1, mixedStack), null);
    // Hall 2 shelf accepts remaining battleAxe
    assert.equal(depositOneWeaponToExtraShelf(tycoon, 2, mixedStack), 'battleAxe');
    assert.equal(takeWeaponFromExtraShelf(tycoon, 1, 'ironSword'), 'ironSword');
    assert.equal(takeWeaponFromExtraShelf(tycoon, 2, 'battleAxe'), 'battleAxe');

    // Upgrade both shelves 4 -> 6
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
});
