import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialShopState } from './economy';
import {
  resolveCircleObstacles,
  selectBestCheckoutCounter,
} from './pathfinding';
import {
  assignSmartEmployeeTask,
  buildTycoonPad,
  canUpgradeWeaponFactory,
  createInitialTycoonExtension,
  depositMatchingWeaponFromStackToRack,
  FACTORY_LEVEL_TABLE,
  getBuiltFactoryWeaponIds,
  getHighestTierBuiltWeapon,
  getWeaponFactoryInstance,
  getWeaponFactoryStats,
  isPadVisibleForPurchase,
  pickupFromWeaponFactoryToStack,
  PLAYER_LEVEL_XP_TABLE,
  tickAllTycoonFactories,
  upgradeWeaponFactory,
} from './tycoon';
import { WeaponId } from './types';
import {
  CASHIER_2_COST,
  getTycoonWeaponSellPrice,
  HALL_2_EXPANSION_COST,
  HALL_2_UNLOCK_LEVEL,
  TYCOON_WEAPON_ORDER,
  WEAPON_CATALOG,
} from './weaponCatalog';

type TycoonExt = ReturnType<typeof createInitialTycoonExtension>;

function setTestPlayerLevel(ext: TycoonExt, level: number): void {
  ext.playerXp = PLAYER_LEVEL_XP_TABLE[level] ?? 0;
  ext.playerLevel = level;
}

test('6-weapon catalog matches exact re-priced economy, Lv.1..5 production timers, rack costs, and mechanical dual-line costs', () => {
  const state = createInitialShopState();
  assert.deepEqual([...TYCOON_WEAPON_ORDER], [
    'woodenSword',
    'ironSword',
    'knightShield',
    'battleAxe',
    'royalBow',
    'arcaneStaff',
  ]);

  assert.equal(WEAPON_CATALOG.woodenSword.factoryPadCost, 50);
  assert.equal(WEAPON_CATALOG.woodenSword.rackPadCost, 40);
  assert.equal(getTycoonWeaponSellPrice('woodenSword', state), 50);
  assert.deepEqual(
    ([1, 2, 3, 4, 5] as const).map((lv) => getWeaponFactoryStats('woodenSword', lv).productionSeconds),
    [8, 7, 5, 4, 3],
  );
  assert.deepEqual(
    ([1, 2, 3, 4] as const).map((lv) => getWeaponFactoryStats('woodenSword', lv).upgradeCost),
    [120, 300, 650, 1400],
  );
  assert.deepEqual([...WEAPON_CATALOG.woodenSword.rackUpgradeCosts], [150, 450]);
  assert.equal(WEAPON_CATALOG.woodenSword.mechanicalUpgradeCost, 2500);

  assert.equal(WEAPON_CATALOG.ironSword.unlockLevel, 5);
  assert.equal(WEAPON_CATALOG.ironSword.factoryPadCost, 1000);
  assert.equal(WEAPON_CATALOG.ironSword.rackPadCost, 250);
  assert.equal(getTycoonWeaponSellPrice('ironSword', state), 220);
  assert.deepEqual(
    ([1, 2, 3, 4, 5] as const).map((lv) => getWeaponFactoryStats('ironSword', lv).productionSeconds),
    [12, 10, 8, 6.5, 5],
  );
  assert.deepEqual(
    ([1, 2, 3, 4] as const).map((lv) => getWeaponFactoryStats('ironSword', lv).upgradeCost),
    [1500, 3200, 6500, 12000],
  );
  assert.deepEqual([...WEAPON_CATALOG.ironSword.rackUpgradeCosts], [1200, 3500]);
  assert.equal(WEAPON_CATALOG.ironSword.mechanicalUpgradeCost, 18000);

  assert.equal(WEAPON_CATALOG.knightShield.unlockLevel, 12);
  assert.equal(WEAPON_CATALOG.knightShield.factoryPadCost, 5000);
  assert.equal(WEAPON_CATALOG.knightShield.rackPadCost, 900);
  assert.equal(getTycoonWeaponSellPrice('knightShield', state), 750);
  assert.deepEqual(
    ([1, 2, 3, 4, 5] as const).map((lv) => getWeaponFactoryStats('knightShield', lv).productionSeconds),
    [16, 14, 10, 8, 6.5],
  );
  assert.deepEqual(
    ([1, 2, 3, 4] as const).map((lv) => getWeaponFactoryStats('knightShield', lv).upgradeCost),
    [7500, 15000, 28000, 50000],
  );
  assert.deepEqual([...WEAPON_CATALOG.knightShield.rackUpgradeCosts], [5500, 16000]);
  assert.equal(WEAPON_CATALOG.knightShield.mechanicalUpgradeCost, 75000);

  assert.equal(HALL_2_UNLOCK_LEVEL, 25);
  assert.equal(HALL_2_EXPANSION_COST, 10000);
  assert.equal(CASHIER_2_COST, 15000);

  assert.equal(WEAPON_CATALOG.battleAxe.factoryPadCost, 20000);
  assert.equal(WEAPON_CATALOG.battleAxe.rackPadCost, 6000);
  assert.equal(getTycoonWeaponSellPrice('battleAxe', state), 2400);
  assert.deepEqual(
    ([1, 2, 3, 4, 5] as const).map((lv) => getWeaponFactoryStats('battleAxe', lv).productionSeconds),
    [18, 16, 13.5, 10, 8],
  );
  assert.deepEqual(
    ([1, 2, 3, 4] as const).map((lv) => getWeaponFactoryStats('battleAxe', lv).upgradeCost),
    [28000, 52000, 95000, 160000],
  );
  assert.deepEqual([...WEAPON_CATALOG.battleAxe.rackUpgradeCosts], [22000, 60000]);
  assert.equal(WEAPON_CATALOG.battleAxe.mechanicalUpgradeCost, 240000);

  assert.equal(WEAPON_CATALOG.royalBow.unlockLevel, 34);
  assert.equal(WEAPON_CATALOG.royalBow.factoryPadCost, 75000);
  assert.equal(WEAPON_CATALOG.royalBow.rackPadCost, 15000);
  assert.equal(getTycoonWeaponSellPrice('royalBow', state), 6500);
  assert.deepEqual(
    ([1, 2, 3, 4, 5] as const).map((lv) => getWeaponFactoryStats('royalBow', lv).productionSeconds),
    [24, 18, 14, 10, 6],
  );
  assert.deepEqual(
    ([1, 2, 3, 4] as const).map((lv) => getWeaponFactoryStats('royalBow', lv).upgradeCost),
    [95000, 160000, 270000, 420000],
  );
  assert.deepEqual([...WEAPON_CATALOG.royalBow.rackUpgradeCosts], [65000, 170000]);
  assert.equal(WEAPON_CATALOG.royalBow.mechanicalUpgradeCost, 600000);

  assert.equal(WEAPON_CATALOG.arcaneStaff.unlockLevel, 42);
  assert.equal(WEAPON_CATALOG.arcaneStaff.factoryPadCost, 180000);
  assert.equal(WEAPON_CATALOG.arcaneStaff.rackPadCost, 35000);
  assert.equal(getTycoonWeaponSellPrice('arcaneStaff', state), 18000);
  assert.deepEqual(
    ([1, 2, 3, 4, 5] as const).map((lv) => getWeaponFactoryStats('arcaneStaff', lv).productionSeconds),
    [28, 24, 20, 16, 12],
  );
  assert.deepEqual(
    ([1, 2, 3, 4] as const).map((lv) => getWeaponFactoryStats('arcaneStaff', lv).upgradeCost),
    [240000, 400000, 680000, 1100000],
  );
  assert.deepEqual([...WEAPON_CATALOG.arcaneStaff.rackUpgradeCosts], [150000, 380000]);
  assert.equal(WEAPON_CATALOG.arcaneStaff.mechanicalUpgradeCost, 1500000);

  // Verify Wooden Sword #1 Lv.1..5 table matches FACTORY_LEVEL_TABLE 100%
  for (const lv of [1, 2, 3, 4, 5] as const) {
    const s = getWeaponFactoryStats('woodenSword', lv);
    assert.equal(s.productionSeconds, FACTORY_LEVEL_TABLE[lv].productionSeconds);
    assert.equal(s.bufferCapacity, FACTORY_LEVEL_TABLE[lv].bufferCapacity);
    assert.equal(s.upgradeCost, FACTORY_LEVEL_TABLE[lv].upgradeCost);
  }
});

test('Progressive Surprise Reveal keeps all future pads & Hall 2 completely hidden until prerequisites & levels are met', () => {
  const state = createInitialShopState();
  state.gold = 2_000_000;
  const ext = createInitialTycoonExtension();
  setTestPlayerLevel(ext, 1);

  // Fresh start: ONLY factory_wooden_sword is visible; zero future spoilers!
  assert.equal(isPadVisibleForPurchase(ext, 'factory_wooden_sword'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'rack_wooden_sword'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_iron_sword'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_knight_shield'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'hall_2_expansion'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_battle_axe'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'checkout_counter_2'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_royal_bow'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_arcane_staff'), false);
  assert.deepEqual(getBuiltFactoryWeaponIds(ext), []);

  // Build #1 Wooden Sword line (factory + rack) at Level 1 -> Iron Sword still hidden until Level 5!
  assert.equal(buildTycoonPad(state, ext, 'factory_wooden_sword'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_wooden_sword'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_iron_sword'), false);

  // Reach Level 5 -> Iron Sword factory pad pops in!
  setTestPlayerLevel(ext, 5);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_iron_sword'), true);
  assert.equal(buildTycoonPad(state, ext, 'factory_iron_sword'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'rack_iron_sword'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_iron_sword'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_knight_shield'), false);

  // Reach Level 12 -> Knight Shield factory pops in!
  setTestPlayerLevel(ext, 12);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_knight_shield'), true);
  assert.equal(buildTycoonPad(state, ext, 'factory_knight_shield'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_knight_shield'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'hall_2_expansion'), false);

  // Reach Level 25 with all 3 Hall 1 lines built -> Golden Hall 2 Expansion pad pops in!
  setTestPlayerLevel(ext, 25);
  assert.equal(isPadVisibleForPurchase(ext, 'hall_2_expansion'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_battle_axe'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'checkout_counter_2'), false);

  // Build Hall 2 Expansion -> Battle Axe factory appears immediately!
  assert.equal(buildTycoonPad(state, ext, 'hall_2_expansion'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_battle_axe'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_royal_bow'), false);

  // Build Battle Axe line -> Cashier #2 appears, and at Level 34 Royal Bow pops in!
  assert.equal(buildTycoonPad(state, ext, 'factory_battle_axe'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'checkout_counter_2'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_battle_axe'), true);
  assert.equal(buildTycoonPad(state, ext, 'checkout_counter_2'), true);
  setTestPlayerLevel(ext, 34);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_royal_bow'), true);
  assert.equal(buildTycoonPad(state, ext, 'factory_royal_bow'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_royal_bow'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_arcane_staff'), false);

  // Reach Level 42 -> Arcane Staff pops in!
  setTestPlayerLevel(ext, 42);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_arcane_staff'), true);
  assert.equal(buildTycoonPad(state, ext, 'factory_arcane_staff'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_arcane_staff'), true);

  // Golden VIP highest tier built weapon tracks the top built line
  assert.equal(getHighestTierBuiltWeapon(ext), 'arcaneStaff');
  assert.equal(getBuiltFactoryWeaponIds(ext).length, 6);
});

test('Mixed carry stack selectively deposits ONLY the matching weapon onto its rack', () => {
  const state = createInitialShopState();
  state.gold = 500_000;
  const ext = createInitialTycoonExtension();
  setTestPlayerLevel(ext, 25);

  buildTycoonPad(state, ext, 'factory_wooden_sword');
  buildTycoonPad(state, ext, 'rack_wooden_sword');
  buildTycoonPad(state, ext, 'factory_iron_sword');
  buildTycoonPad(state, ext, 'rack_iron_sword');
  buildTycoonPad(state, ext, 'factory_knight_shield');
  buildTycoonPad(state, ext, 'rack_knight_shield');

  // Seed 2 ready items in each factory
  getWeaponFactoryInstance(ext, 'woodenSword').readyCount = 2;
  getWeaponFactoryInstance(ext, 'ironSword').readyCount = 2;
  getWeaponFactoryInstance(ext, 'knightShield').readyCount = 2;

  const stack: WeaponId[] = [];
  assert.equal(pickupFromWeaponFactoryToStack(state, ext, 'woodenSword', stack, 1), 1);
  assert.equal(pickupFromWeaponFactoryToStack(state, ext, 'ironSword', stack, 2), 1);
  assert.equal(pickupFromWeaponFactoryToStack(state, ext, 'knightShield', stack, 3), 1);
  assert.deepEqual(stack, ['woodenSword', 'ironSword', 'knightShield']);

  // Standing at Iron Sword rack deposits ONLY ironSword and preserves the other 2 items
  const beforeWoodenInv = state.inventory.woodenSword;
  const beforeIronInv = state.inventory.ironSword;
  const beforeShieldInv = state.inventory.knightShield;
  assert.equal(depositMatchingWeaponFromStackToRack(state, ext, 'ironSword', stack, 6), true);
  assert.equal(state.inventory.ironSword, beforeIronInv + 1);
  assert.equal(state.inventory.woodenSword, beforeWoodenInv);
  assert.equal(state.inventory.knightShield, beforeShieldInv);
  assert.deepEqual(stack, ['woodenSword', 'knightShield']);

  // Second attempt at Iron Sword rack does nothing since no ironSword remains in stack
  assert.equal(depositMatchingWeaponFromStackToRack(state, ext, 'ironSword', stack, 6), false);
});

test('Independent factory upgrades work per weapon line & smart HR employees distribute across lines', () => {
  const state = createInitialShopState();
  state.gold = 500_000;
  const ext = createInitialTycoonExtension();
  setTestPlayerLevel(ext, 50);

  buildTycoonPad(state, ext, 'factory_wooden_sword');
  buildTycoonPad(state, ext, 'rack_wooden_sword');
  buildTycoonPad(state, ext, 'factory_iron_sword');
  buildTycoonPad(state, ext, 'rack_iron_sword');
  buildTycoonPad(state, ext, 'factory_knight_shield');
  buildTycoonPad(state, ext, 'rack_knight_shield');

  // Upgrade Iron Sword factory independently without changing Wooden Sword factory level
  assert.equal(canUpgradeWeaponFactory(state, ext, 'ironSword').ok, true);
  assert.equal(upgradeWeaponFactory(state, ext, 'ironSword'), true);
  assert.equal(getWeaponFactoryInstance(ext, 'ironSword').level, 2);
  assert.equal(getWeaponFactoryInstance(ext, 'woodenSword').level, 1);

  // Produce weapons via tickAllTycoonFactories (17.5s covers Knight Shield Lv.1 at 16s)
  for (let i = 0; i < 175; i++) {
    tickAllTycoonFactories(state, ext, 0.1);
  }
  assert.ok(getWeaponFactoryInstance(ext, 'woodenSword').readyCount >= 1);
  assert.ok(getWeaponFactoryInstance(ext, 'ironSword').readyCount >= 1);
  assert.ok(getWeaponFactoryInstance(ext, 'knightShield').readyCount >= 1);

  // Wooden Sword rack is already stocked; Iron Sword & Knight Shield racks are empty
  state.inventory.woodenSword = 4;
  state.inventory.ironSword = 0;
  state.inventory.knightShield = 0;

  const claimed: Record<string, number> = {};
  const task1 = assignSmartEmployeeTask(state, ext, [], 6, claimed);
  assert.equal(task1.action, 'pickup');
  assert.ok(task1.weaponId === 'knightShield' || task1.weaponId === 'ironSword');
  claimed[task1.weaponId!] = 1;

  const task2 = assignSmartEmployeeTask(state, ext, [], 6, claimed);
  assert.equal(task2.action, 'pickup');
  // Second worker spreads to a DIFFERENT line instead of crowding the first worker!
  assert.notEqual(task2.weaponId, task1.weaponId);
});

test('Hall 2 West dividing wall opens collision bounds and Cashier #2 splits customer queues', () => {
  const closedPads = { hall_2_expansion: false };
  const blocked = resolveCircleObstacles(-15.0, 2.0, 0.36, false, 1, false, closedPads);
  assert.ok(blocked.x >= -13.3, `Expected Hall 2 blocked before expansion, got x=${blocked.x}`);

  const openPads = { hall_2_expansion: true };
  const insideHall2 = resolveCircleObstacles(-24.5, 2.0, 0.36, false, 1, false, openPads);
  assert.ok(
    Math.abs(insideHall2.x - -24.5) < 0.05,
    `Expected free movement inside Hall 2 after expansion, got x=${insideHall2.x}`,
  );

  // Customer in Hall 2 picks Cashier #2 when built, or Cashier #1 when not built
  assert.equal(selectBestCheckoutCounter(-20, 1, false, 0, 0), 1);
  assert.equal(selectBestCheckoutCounter(-20, 1, true, 0, 0), 2);
  // Customer in Hall 1 picks Cashier #1 when queues are equal
  assert.equal(selectBestCheckoutCounter(0, 1, true, 0, 0), 1);
});
