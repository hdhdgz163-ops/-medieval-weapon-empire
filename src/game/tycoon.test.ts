import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialShopState } from './economy';
import {
  awardTycoonXp,
  buildTycoonPad,
  calculateOfflineEarnings,
  canBuildTycoonPad,
  canClaimDailyLoginReward,
  canClaimStarterBonus,
  canHireEmployee,
  canUpgradeEmployee,
  canUpgradeFactoryMechanical,
  canUpgradePlayerCarry,
  canUpgradePlayerSpeed,
  canUpgradeTycoonFactory,
  canUpgradeWeaponRack,
  claimDailyLoginReward,
  claimOfflineEarnings,
  claimStarterBonus,
  createInitialTycoonExtension,
  depositOneSwordFromStackToRack,
  disableSandboxTestBoost,
  EMPLOYEE_HIRE_TABLE,
  EMPLOYEE_IDS,
  EMPLOYEE_UPGRADE_COSTS_TABLE,
  EMPLOYEE_UPGRADE_STATS_TABLE,
  enableSandboxTestBoost,
  ensureTycoonModeState,
  FACTORY_LEVEL_TABLE,
  getEffectiveFactoryBufferCapacity,
  getEmployeeStats,
  getFactoryLane2ProductionSeconds,
  getFactoryStats,
  getPlayerCarryCapacity,
  getPlayerLevelFromXp,
  getPlayerSpeedMultiplier,
  getRackCapacityForWeapon,
  getTreasurerCollectionStats,
  getWeaponFactoryInstance,
  getWeaponRackLevel,
  getXpProgressForLevel,
  hireEmployee,
  isFactoryAtMaxBuffer,
  isPadVisibleForPurchase,
  isSandboxTestBoostActive,
  MAX_PLAYER_LEVEL,
  MECHANICAL_LANE2_SPEED_MULTIPLIER,
  pickupFactorySwordsToStack,
  PLAYER_CARRY_TIER_TABLE,
  PLAYER_LEVEL_XP_TABLE,
  PLAYER_SPEED_UPGRADE_TABLE,
  SANDBOX_TEST_GOLD,
  SANDBOX_TEST_LEVEL,
  SANDBOX_TEST_XP,
  TYCOON_BUILD_PADS,
  TYCOON_FIRST_FACTORY_COST,
  TYCOON_FIRST_LOGIN_BONUS,
  TYCOON_INITIAL_GOLD,
  tickTycoonFactory,
  tickWeaponFactory,
  upgradeEmployee,
  upgradeFactoryMechanical,
  upgradePlayerCarry,
  upgradePlayerSpeed,
  upgradeTycoonFactory,
  upgradeWeaponRack,
  XP_REWARD_FIRST_CHECKOUT,
  XP_REWARD_FIRST_FACTORY,
  XP_REWARD_FIRST_HR,
  XP_REWARD_FIRST_RACK,
  XP_REWARD_SALE,
} from './tycoon';

test('Section 2: Initial economy starts with 100 gold + 50 starter bonus = 150 gold, all racks locked, and zero soft-lock starter sequence (50 -> 75 -> 25)', () => {
  const state = createInitialShopState();
  state.gold = TYCOON_INITIAL_GOLD;
  state.inventory.woodenSword = 0;
  state.inventory.woodenDagger = 0;

  const ext = createInitialTycoonExtension(1_700_000_000_000);
  assert.equal(state.gold, 100);
  assert.equal(TYCOON_BUILD_PADS.factory_wooden_sword.cost, 50);
  assert.equal(TYCOON_BUILD_PADS.rack_wooden_sword.cost, 75);
  assert.equal(TYCOON_BUILD_PADS.checkout_counter.cost, 25);
  assert.equal(TYCOON_BUILD_PADS.hr_room.cost, 150);

  // Level 1 starts with ALL 12 display racks LOCKED, and ONLY the first factory pad visible
  assert.equal(ext.builtPads.rack_wooden_sword, false);
  assert.equal(ext.builtPads.rack_wooden_sword_2, false);
  assert.equal(isPadVisibleForPurchase(ext, 'factory_wooden_sword'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'rack_wooden_sword'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'checkout_counter'), false);
  assert.equal(isPadVisibleForPurchase(ext, 'hr_room'), false);

  // Claim starter bonus (+50) -> 150 gold; cannot claim twice
  assert.equal(canClaimStarterBonus(ext), true);
  const bonus = claimStarterBonus(state, ext, 1_700_000_000_000);
  assert.equal(bonus, TYCOON_FIRST_LOGIN_BONUS);
  assert.equal(state.gold, 150);
  assert.equal(canClaimStarterBonus(ext), false);
  assert.equal(claimStarterBonus(state, ext, 1_700_000_000_000), 0);

  // Step 1: Build first factory for 50 gold -> 100 gold remaining + 50 XP awarded once
  const canBuild = canBuildTycoonPad(state, ext, 'factory_wooden_sword');
  assert.equal(canBuild.ok, true);
  assert.equal(canBuild.cost, TYCOON_FIRST_FACTORY_COST);
  assert.equal(buildTycoonPad(state, ext, 'factory_wooden_sword'), true);
  assert.equal(state.gold, 100);
  assert.equal(ext.factory.built, true);
  assert.equal(ext.factory.level, 1);
  assert.equal(ext.playerXp, XP_REWARD_FIRST_FACTORY); // 50 XP
  assert.equal(ext.playerLevel, 1);

  // Step 2: Rack 1 unlocks immediately (75 gold) -> 25 gold left; Checkout stays hidden until Rack 1 is built
  assert.equal(isPadVisibleForPurchase(ext, 'rack_wooden_sword'), true);
  assert.equal(isPadVisibleForPurchase(ext, 'checkout_counter'), false);
  assert.equal(buildTycoonPad(state, ext, 'rack_wooden_sword'), true);
  assert.equal(state.gold, 25);
  assert.equal(ext.playerXp, 70);

  // Step 3: Build checkout counter for 25 gold -> 0 gold remaining (zero soft-lock!) + 20 XP (total 90 XP)
  assert.equal(isPadVisibleForPurchase(ext, 'checkout_counter'), true);
  assert.equal(buildTycoonPad(state, ext, 'checkout_counter'), true);
  assert.equal(state.gold, 0);
  assert.equal(ext.playerXp, 90);

  // Step 4: Earn 150 gold to build HR room -> 0 gold remaining + 30 XP (total 120 XP -> Level 2!)
  state.gold = 150;
  assert.equal(buildTycoonPad(state, ext, 'hr_room'), true);
  assert.equal(state.gold, 0);
  assert.equal(ext.playerXp, 120);
  assert.equal(ext.playerLevel, 2);
});

test('Section 3: Player Level & XP system (Level 1 to Level 50) matches exact cumulative table and XP rules', () => {
  const expectedXp: Record<number, number> = {
    1: 0, 2: 100, 3: 250, 4: 450, 5: 700, 6: 1000, 7: 1350, 8: 1750, 9: 2200, 10: 2700,
    11: 3250, 12: 3850, 13: 4500, 14: 5200, 15: 5950, 16: 6750, 17: 7600, 18: 8500, 19: 9450, 20: 10450,
    21: 11500, 22: 12600, 23: 13750, 24: 14950, 25: 16200, 26: 17500, 27: 18850, 28: 20250, 29: 21700, 30: 23200,
    31: 24750, 32: 26350, 33: 28000, 34: 29700, 35: 31450, 36: 33250, 37: 35100, 38: 37000, 39: 38950, 40: 40950,
    41: 43000, 42: 45100, 43: 47250, 44: 49450, 45: 51700, 46: 54000, 47: 56350, 48: 58750, 49: 61200, 50: 63700,
  };

  for (let lvl = 1; lvl <= MAX_PLAYER_LEVEL; lvl++) {
    assert.equal(PLAYER_LEVEL_XP_TABLE[lvl], expectedXp[lvl], `Mismatch at Level ${lvl}`);
    assert.equal(getPlayerLevelFromXp(expectedXp[lvl]), lvl);
    if (lvl > 1) {
      assert.equal(getPlayerLevelFromXp(expectedXp[lvl] - 1), lvl - 1);
    }
  }

  // Verify XP sources & that reaching a new level does NOT grant extra XP
  const ext = createInitialTycoonExtension();
  assert.equal(XP_REWARD_SALE, 20);
  assert.equal(XP_REWARD_FIRST_FACTORY, 50);
  assert.equal(XP_REWARD_FIRST_RACK, 20);
  assert.equal(XP_REWARD_FIRST_CHECKOUT, 20);
  assert.equal(XP_REWARD_FIRST_HR, 30);

  for (let i = 0; i < 5; i++) {
    awardTycoonXp(ext, XP_REWARD_SALE);
  }
  assert.equal(ext.playerXp, 100);
  assert.equal(ext.playerLevel, 2);

  const prog = getXpProgressForLevel(175); // Level 2 (100..250 -> 75/150 = 0.5)
  assert.equal(prog.level, 2);
  assert.equal(prog.xpIntoLevel, 75);
  assert.equal(prog.xpRequiredForNextLevel, 150);
  assert.equal(prog.progress01, 0.5);
});

test('Section 5 & 6: 8-employee HR roster locks expansion staff until Hall 2, supports Cashier #2, and links Speed directly to real speed without legacy Lv.45 lock', () => {
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[1], { id: 1, name: 'Cashier #1', unlockLevel: 1, hireCost: 180 });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[2], { id: 2, name: 'Delivery #1', unlockLevel: 3, hireCost: 320 });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[3], { id: 3, name: 'Delivery #2', unlockLevel: 15, hireCost: 2500, requiredPad: 'hall_2_expansion' });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[8], { id: 8, name: 'Cashier #2', unlockLevel: 16, hireCost: 4500, requiredPad: 'hall_2_expansion' });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[4], { id: 4, name: 'Delivery #3', unlockLevel: 20, hireCost: 8000, requiredPad: 'hall_2_expansion' });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[5], { id: 5, name: 'Delivery #4', unlockLevel: 26, hireCost: 18000, requiredPad: 'hall_2_expansion' });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[6], { id: 6, name: 'Treasurer', unlockLevel: 32, hireCost: 32000, requiredPad: 'hall_2_expansion' });
  assert.deepEqual(EMPLOYEE_HIRE_TABLE[7], { id: 7, name: 'Army Cashier', unlockLevel: 25, hireCost: 65000, requiredPad: 'army_drive_thru' });
  assert.deepEqual(EMPLOYEE_IDS, [1, 2, 3, 8, 4, 5, 6, 7]);

  // Hire costs strictly escalate across all 8 employees in display order
  for (let i = 0; i < EMPLOYEE_IDS.length - 1; i++) {
    const curCost = EMPLOYEE_HIRE_TABLE[EMPLOYEE_IDS[i]].hireCost;
    const nextCost = EMPLOYEE_HIRE_TABLE[EMPLOYEE_IDS[i + 1]].hireCost;
    assert.ok(nextCost > curCost, `Employee ${EMPLOYEE_IDS[i + 1]} hireCost (${nextCost}) must exceed Employee ${EMPLOYEE_IDS[i]} (${curCost})`);
  }

  const expectedStats = [
    { upgradeLevel: 0, speed: 1.0, carry: 2 },
    { upgradeLevel: 1, speed: 1.26, carry: 5 },
    { upgradeLevel: 2, speed: 1.56, carry: 8 },
  ];
  for (let u = 0; u <= 2; u++) {
    assert.deepEqual(EMPLOYEE_UPGRADE_STATS_TABLE[u as keyof typeof EMPLOYEE_UPGRADE_STATS_TABLE], expectedStats[u]);
  }

  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[1], [140, 480]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[2], [320, 1100]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[3], [2200, 5800]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[8], [3600, 9200]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[4], [6500, 16000]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[5], [16000, 38000]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[6], [26000, 62000]);
  assert.deepEqual(EMPLOYEE_UPGRADE_COSTS_TABLE[7], [45000, 95000]);

  const state = createInitialShopState();
  state.gold = 2_000_000;
  const ext = createInitialTycoonExtension();

  // In Hall 1 before expansion: ONLY Emp 1 (Lv.1) & Emp 2 (Lv.3) are ungated by expansion pads; 3,8,4,5,6,7 are pad_locked
  assert.equal(canHireEmployee(state, ext, 1).ok, true);
  assert.equal(canHireEmployee(state, ext, 2).reason, 'level_locked');
  for (const gatedId of [3, 8, 4, 5, 6, 7] as const) {
    assert.equal(canHireEmployee(state, ext, gatedId).reason, 'pad_locked');
  }
  assert.equal(hireEmployee(state, ext, 1), true);
  assert.equal(ext.employees[1].hired, true);
  assert.equal(ext.employees[1].speedLevel, 0);
  assert.equal(ext.employees[1].carryLevel, 0);

  // Employee 1 Speed Lv.1 & Lv.2 are directly purchasable with gold (no legacy Lv.45 challenge lock)
  assert.equal(canUpgradeEmployee(state, ext, 1, 'speed').ok, true);
  assert.equal(canUpgradeEmployee(state, ext, 1, 'speed').currentValue, 1.7);
  assert.equal(canUpgradeEmployee(state, ext, 1, 'speed').nextValue, 2.15);
  assert.equal(upgradeEmployee(state, ext, 1, 'speed'), true);
  assert.equal(ext.employees[1].speedLevel, 1);
  const lv2SpeedCheck = canUpgradeEmployee(state, ext, 1, 'speed');
  assert.equal(lv2SpeedCheck.ok, true);
  assert.equal(lv2SpeedCheck.currentValue, 2.15);
  assert.equal(lv2SpeedCheck.nextValue, 2.65);
  assert.equal(upgradeEmployee(state, ext, 1, 'speed'), true);
  assert.equal(ext.employees[1].speedLevel, 2);
  assert.equal(canUpgradeEmployee(state, ext, 1, 'speed').reason, 'maxed');

  // Carry track upgrades 1..2 independently
  for (let u = 1; u <= 2; u++) {
    const goldBefore = state.gold;
    const check = canUpgradeEmployee(state, ext, 1, 'carry');
    assert.equal(check.ok, true);
    assert.equal(check.cost, EMPLOYEE_UPGRADE_COSTS_TABLE[1][u - 1]);
    assert.equal(upgradeEmployee(state, ext, 1, 'carry'), true);
    assert.equal(ext.employees[1].carryLevel, u);
    assert.equal(state.gold, goldBefore - EMPLOYEE_UPGRADE_COSTS_TABLE[1][u - 1]);
  }
  assert.equal(canUpgradeEmployee(state, ext, 1, 'carry').reason, 'maxed');
  assert.deepEqual(getEmployeeStats(ext.employees[1]), { upgradeLevel: 2, speed: 1.56, carry: 8 });

  // Unlock Level 32+ & expansion pads -> all remaining employees can be hired and maxed
  awardTycoonXp(ext, PLAYER_LEVEL_XP_TABLE[45]);
  ext.builtPads.hall_2_expansion = true;
  ext.builtPads.army_drive_thru = true;
  for (const id of EMPLOYEE_IDS) {
    if (id > 1) {
      const goldBeforeHire = state.gold;
      assert.equal(hireEmployee(state, ext, id), true);
      assert.equal(ext.employees[id].hired, true);
      assert.equal(state.gold, goldBeforeHire - EMPLOYEE_HIRE_TABLE[id].hireCost);

      for (const track of ['speed', 'carry'] as const) {
        for (let u = 1; u <= 2; u++) {
          const gBefore = state.gold;
          const expectedCost = EMPLOYEE_UPGRADE_COSTS_TABLE[id][u - 1];
          assert.equal(canUpgradeEmployee(state, ext, id, track).cost, expectedCost);
          assert.equal(upgradeEmployee(state, ext, id, track), true);
          assert.equal(state.gold, gBefore - expectedCost);
        }
        assert.equal(canUpgradeEmployee(state, ext, id, track).reason, 'maxed');
      }
    }
  }
});

test('Section 6: Wooden Sword Factory 5 levels match exact production time, buffer capacity, costs, and player level requirements', () => {
  assert.equal(FACTORY_LEVEL_TABLE[1].requiredPlayerLevel, 1);
  assert.equal(FACTORY_LEVEL_TABLE[1].buildOrUpgradeCost, 50);
  assert.equal(FACTORY_LEVEL_TABLE[1].productionSeconds, 8);
  assert.equal(FACTORY_LEVEL_TABLE[1].bufferCapacity, 3);
  assert.equal(FACTORY_LEVEL_TABLE[1].upgradeCost, 120);

  assert.equal(FACTORY_LEVEL_TABLE[2].requiredPlayerLevel, 2);
  assert.equal(FACTORY_LEVEL_TABLE[2].buildOrUpgradeCost, 120);
  assert.equal(FACTORY_LEVEL_TABLE[2].productionSeconds, 7);
  assert.equal(FACTORY_LEVEL_TABLE[2].bufferCapacity, 4);
  assert.equal(FACTORY_LEVEL_TABLE[2].upgradeCost, 320);

  assert.equal(FACTORY_LEVEL_TABLE[3].requiredPlayerLevel, 5);
  assert.equal(FACTORY_LEVEL_TABLE[3].buildOrUpgradeCost, 320);
  assert.equal(FACTORY_LEVEL_TABLE[3].productionSeconds, 5);
  assert.equal(FACTORY_LEVEL_TABLE[3].bufferCapacity, 5);
  assert.equal(FACTORY_LEVEL_TABLE[3].upgradeCost, 700);

  assert.equal(FACTORY_LEVEL_TABLE[4].requiredPlayerLevel, 9);
  assert.equal(FACTORY_LEVEL_TABLE[4].buildOrUpgradeCost, 700);
  assert.equal(FACTORY_LEVEL_TABLE[4].productionSeconds, 4);
  assert.equal(FACTORY_LEVEL_TABLE[4].bufferCapacity, 5);
  assert.equal(FACTORY_LEVEL_TABLE[4].upgradeCost, 1500);

  assert.equal(FACTORY_LEVEL_TABLE[5].requiredPlayerLevel, 14);
  assert.equal(FACTORY_LEVEL_TABLE[5].buildOrUpgradeCost, 1500);
  assert.equal(FACTORY_LEVEL_TABLE[5].productionSeconds, 3);
  assert.equal(FACTORY_LEVEL_TABLE[5].bufferCapacity, 6);
  assert.equal(FACTORY_LEVEL_TABLE[5].upgradeCost, 0);

  const state = createInitialShopState();
  state.gold = 10000;
  const ext = createInitialTycoonExtension();
  buildTycoonPad(state, ext, 'factory_wooden_sword');

  // Cannot upgrade to Lv.2 at Player Level 1
  assert.equal(canUpgradeTycoonFactory(state, ext).reason, 'level_locked');
  assert.equal(upgradeTycoonFactory(state, ext), false);

  // Reach Player Level 14 and upgrade Lv.1 -> Lv.5 MAX
  awardTycoonXp(ext, PLAYER_LEVEL_XP_TABLE[14]);
  for (let expectedNext = 2; expectedNext <= 5; expectedNext++) {
    assert.equal(upgradeTycoonFactory(state, ext), true);
    assert.equal(ext.factory.level, expectedNext);
  }
  assert.equal(ext.factory.level, 5);
  assert.equal(upgradeTycoonFactory(state, ext), false);
});

test('Section 6: Wooden Sword Factory Lv.1 produces 1 sword in exact 8 seconds, moves along conveyor, and pauses at buffer capacity 3 (MAX)', () => {
  const state = createInitialShopState();
  state.gold = 200;
  const ext = createInitialTycoonExtension();
  buildTycoonPad(state, ext, 'factory_wooden_sword');

  const stats = getFactoryStats(1);
  assert.equal(stats.productionSeconds, 8);
  assert.equal(stats.bufferCapacity, 3);

  // Advance 7.2s (just before work phase ends at 8.0 - 0.72 = 7.28s)
  let res = tickTycoonFactory(state, ext, 7.2);
  assert.equal(res.spawnedOnConveyor, false);
  assert.equal(ext.factory.readyCount, 0);

  // Advance 0.1s -> spawns onto conveyor belt at 7.28s
  res = tickTycoonFactory(state, ext, 0.1);
  assert.equal(res.spawnedOnConveyor, true);
  assert.equal(ext.factory.conveyorActive, true);
  assert.equal(ext.factory.readyCount, 0);

  // Advance 0.75s -> arrives at collection tray right at 8.0s total!
  res = tickTycoonFactory(state, ext, 0.75);
  assert.equal(res.arrivedAtCollection, true);
  assert.equal(ext.factory.conveyorActive, false);
  assert.equal(ext.factory.readyCount, 1);

  // Advance two more full 8s cycles -> reaches 3/3 MAX and pauses cleanly
  for (let i = 0; i < 165; i++) {
    res = tickTycoonFactory(state, ext, 0.1);
  }
  assert.equal(ext.factory.readyCount, 3);
  assert.equal(isFactoryAtMaxBuffer(ext.factory), true);
  assert.equal(res.pausedAtMax, true);

  // Additional ticking never overflows or duplicates weapons
  res = tickTycoonFactory(state, ext, 12.0);
  assert.equal(ext.factory.readyCount, 3);
});

test('Section 7: Player Speed upgrades (3 levels) match exact speeds, costs, and Lv.48 endgame lock', () => {
  const expected = [
    { upgradeLevel: 0, speed: 1.0, cost: 0, requiredPlayerLevel: 1 },
    { upgradeLevel: 1, speed: 1.1, cost: 150, requiredPlayerLevel: 2 },
    { upgradeLevel: 2, speed: 1.2, cost: 650, requiredPlayerLevel: 10 },
    { upgradeLevel: 3, speed: 1.32, cost: 15000, requiredPlayerLevel: 48 },
  ];
  for (let u = 0; u <= 3; u++) {
    assert.deepEqual(PLAYER_SPEED_UPGRADE_TABLE[u as keyof typeof PLAYER_SPEED_UPGRADE_TABLE], expected[u]);
  }

  const state = createInitialShopState();
  state.gold = 50000;
  const ext = createInitialTycoonExtension();
  assert.equal(getPlayerSpeedMultiplier(ext.playerSpeedLevel), 1.0);

  // Upgrade 1 requires Level 2 -> blocked at Level 1
  assert.equal(canUpgradePlayerSpeed(state.gold, ext.playerSpeedLevel, ext.playerLevel).reason, 'level_locked');
  assert.equal(upgradePlayerSpeed(state, ext), false);

  // Grant Level 10 -> buy upgrades 1 & 2, then Upgrade 3 is locked until Level 48
  awardTycoonXp(ext, PLAYER_LEVEL_XP_TABLE[10]);
  assert.equal(upgradePlayerSpeed(state, ext), true);
  assert.equal(ext.playerSpeedLevel, 1);
  assert.equal(getPlayerSpeedMultiplier(ext.playerSpeedLevel), 1.1);
  assert.equal(upgradePlayerSpeed(state, ext), true);
  assert.equal(ext.playerSpeedLevel, 2);
  assert.equal(getPlayerSpeedMultiplier(ext.playerSpeedLevel), 1.2);

  const lv3Locked = canUpgradePlayerSpeed(state.gold, ext.playerSpeedLevel, ext.playerLevel);
  assert.equal(lv3Locked.ok, false);
  assert.equal(lv3Locked.reason, 'level_locked');
  assert.equal(lv3Locked.requiredPlayerLevel, 48);
  assert.equal(upgradePlayerSpeed(state, ext), false);

  // Unlock Level 48 -> buy final upgrade 3 (1.32x)
  awardTycoonXp(ext, PLAYER_LEVEL_XP_TABLE[48]);
  assert.equal(upgradePlayerSpeed(state, ext), true);
  assert.equal(ext.playerSpeedLevel, 3);
  assert.equal(getPlayerSpeedMultiplier(ext.playerSpeedLevel), 1.32);
  assert.equal(upgradePlayerSpeed(state, ext), false);
});

test('Section 8: Player carry capacity upgrades from 2 -> 5 -> 8 -> 12 with exact costs (120, 380, 950) and level requirements (1, 3, 8, 15)', () => {
  assert.deepEqual(PLAYER_CARRY_TIER_TABLE[1], { level: 1, upgradeNumber: 0, capacity: 2, requiredPlayerLevel: 1, cost: 0 });
  assert.deepEqual(PLAYER_CARRY_TIER_TABLE[2], { level: 2, upgradeNumber: 1, capacity: 5, requiredPlayerLevel: 3, cost: 120 });
  assert.deepEqual(PLAYER_CARRY_TIER_TABLE[3], { level: 3, upgradeNumber: 2, capacity: 8, requiredPlayerLevel: 8, cost: 380 });
  assert.deepEqual(PLAYER_CARRY_TIER_TABLE[4], { level: 4, upgradeNumber: 3, capacity: 12, requiredPlayerLevel: 15, cost: 950 });

  const state = createInitialShopState();
  state.gold = 5000;
  state.inventory.woodenSword = 0;
  const ext = createInitialTycoonExtension();
  buildTycoonPad(state, ext, 'factory_wooden_sword');
  buildTycoonPad(state, ext, 'rack_wooden_sword');

  assert.equal(getPlayerCarryCapacity(ext.playerCarryLevel), 2);

  // Blocked at Level 1 because Upgrade 1 requires Level 3
  assert.equal(canUpgradePlayerCarry(state.gold, ext.playerCarryLevel, ext.playerLevel).reason, 'level_locked');
  assert.equal(upgradePlayerCarry(state, ext), false);

  // Grant Level 15 so all 3 carry upgrades are unlocked
  awardTycoonXp(ext, PLAYER_LEVEL_XP_TABLE[15]);

  ext.factory.readyCount = 3;
  state.readyBuffer.woodenSword = 3;

  const stack: Array<'woodenSword'> = [];
  const picked = pickupFactorySwordsToStack(
    state,
    ext,
    stack,
    getPlayerCarryCapacity(ext.playerCarryLevel),
  );
  assert.equal(picked, 2);
  assert.equal(stack.length, 2);
  assert.equal(ext.factory.readyCount, 1);

  assert.equal(depositOneSwordFromStackToRack(state, ext, stack, 6), true);
  assert.equal(depositOneSwordFromStackToRack(state, ext, stack, 6), true);
  assert.equal(state.inventory.woodenSword, 2);

  // Upgrade player carry capacity: 2 -> 5 (120$) -> 8 (380$) -> 12 (950$)
  const goldBefore = state.gold;
  assert.equal(upgradePlayerCarry(state, ext), true);
  assert.equal(ext.playerCarryLevel, 2);
  assert.equal(getPlayerCarryCapacity(ext.playerCarryLevel), 5);
  assert.equal(state.gold, goldBefore - 120);

  assert.equal(upgradePlayerCarry(state, ext), true);
  assert.equal(ext.playerCarryLevel, 3);
  assert.equal(getPlayerCarryCapacity(ext.playerCarryLevel), 8);
  assert.equal(state.gold, goldBefore - 120 - 380);

  assert.equal(upgradePlayerCarry(state, ext), true);
  assert.equal(ext.playerCarryLevel, 4);
  assert.equal(getPlayerCarryCapacity(ext.playerCarryLevel), 12);
  assert.equal(state.gold, goldBefore - 120 - 380 - 950);

  assert.equal(upgradePlayerCarry(state, ext), false);
});

test('Daily Login and Offline Rewards calculate accurately and prevent double-claiming', () => {
  const state = createInitialShopState();
  state.gold = 150;
  const day1Ms = new Date('2026-05-10T10:00:00Z').getTime();
  const ext = createInitialTycoonExtension(day1Ms);

  claimStarterBonus(state, ext, day1Ms);
  assert.equal(canClaimDailyLoginReward(ext, day1Ms), false);
  assert.equal(claimDailyLoginReward(state, ext, day1Ms), 0);

  const day2Ms = new Date('2026-05-11T10:00:00Z').getTime();
  assert.equal(canClaimDailyLoginReward(ext, day2Ms), true);
  const dailyReward = claimDailyLoginReward(state, ext, day2Ms);
  assert.ok(dailyReward >= 75);
  assert.equal(canClaimDailyLoginReward(ext, day2Ms), false);

  buildTycoonPad(state, ext, 'factory_wooden_sword');
  buildTycoonPad(state, ext, 'rack_wooden_sword');
  buildTycoonPad(state, ext, 'checkout_counter');
  ext.lastActiveTimestampMs = day2Ms;

  const after30MinMs = day2Ms + 30 * 60 * 1000;
  const offline = calculateOfflineEarnings(state, ext, after30MinMs);
  assert.ok(offline.gold >= 15);
  assert.equal(offline.awaySeconds, 1800);

  ext.pendingOfflineGold = offline.gold;
  ext.pendingOfflineSeconds = offline.awaySeconds;
  const goldBefore = state.gold;
  const claimed = claimOfflineEarnings(state, ext, after30MinMs);
  assert.equal(claimed, offline.gold);
  assert.equal(state.gold, goldBefore + offline.gold);
  assert.equal(claimOfflineEarnings(state, ext, after30MinMs), 0);
});

test('Phase 2: Employee #6 (Treasurer) collection efficiency stats, real speed upgrades, and legacy save migration', () => {
  assert.deepEqual(getTreasurerCollectionStats(0), { pickupRadius: 1.5, suctionRate: 1.0 });
  assert.deepEqual(getTreasurerCollectionStats(1), { pickupRadius: 2.3, suctionRate: 1.45 });
  assert.deepEqual(getTreasurerCollectionStats(2), { pickupRadius: 3.2, suctionRate: 2.0 });

  // Simulate legacy save without employee 6
  const state = createInitialShopState();
  state.gold = 500_000;
  const legacyExt = createInitialTycoonExtension();
  delete (legacyExt.employees as Partial<typeof legacyExt.employees>)[6];
  state.tycoon = legacyExt;

  const migrated = ensureTycoonModeState(state);
  assert.ok(migrated.employees[6], 'Migration must create employee 6 entry');
  assert.equal(migrated.employees[6].hired, false);

  // Blocked by hall_2_expansion first, then by Player Level 32
  assert.equal(canHireEmployee(state, migrated, 6).reason, 'pad_locked');
  migrated.builtPads.hall_2_expansion = true;
  assert.equal(canHireEmployee(state, migrated, 6).reason, 'level_locked');

  // Unlock Level 32 -> hire Treasurer, both Speed Lv.1 & Lv.2 upgrade directly with gold (1.70 -> 2.15 -> 2.65 m/s)
  awardTycoonXp(migrated, PLAYER_LEVEL_XP_TABLE[32]);
  assert.equal(hireEmployee(state, migrated, 6), true);
  assert.equal(upgradeEmployee(state, migrated, 6, 'speed'), true);
  const speedLv2Check = canUpgradeEmployee(state, migrated, 6, 'speed');
  assert.equal(speedLv2Check.ok, true);
  assert.equal(speedLv2Check.currentValue, 2.15);
  assert.equal(speedLv2Check.nextValue, 2.65);
  assert.equal(upgradeEmployee(state, migrated, 6, 'speed'), true);
  assert.equal(canUpgradeEmployee(state, migrated, 6, 'speed').reason, 'maxed');

  // Collection efficiency (carry track) has 2 upgrades (1.5m -> 2.3m -> 3.2m)
  assert.equal(upgradeEmployee(state, migrated, 6, 'carry'), true);
  assert.equal(getTreasurerCollectionStats(migrated.employees[6].carryLevel ?? 0).pickupRadius, 2.3);
  assert.equal(upgradeEmployee(state, migrated, 6, 'carry'), true);
  assert.equal(getTreasurerCollectionStats(migrated.employees[6].carryLevel ?? 0).pickupRadius, 3.2);
  assert.equal(canUpgradeEmployee(state, migrated, 6, 'carry').reason, 'maxed');
});

test('Phase 5: Per-weapon Display Rack upgrades (2 -> 4 -> 6) and Mechanical Dual-Line Factory (+28% Lane 2, cap 8, safe pause/resume)', () => {
  const state = createInitialShopState();
  state.gold = 50_000;
  const ext = createInitialTycoonExtension();
  awardTycoonXp(ext, PLAYER_LEVEL_XP_TABLE[25]);

  buildTycoonPad(state, ext, 'factory_wooden_sword');
  buildTycoonPad(state, ext, 'rack_wooden_sword');

  // Display Rack starts at Lv.1 = 2 weapons/rack, upgrades to 4 (160g) and 6 (480g); 2nd rack doubles total capacity (12)
  assert.equal(getWeaponRackLevel(ext, 'woodenSword'), 1);
  assert.equal(getRackCapacityForWeapon(ext, 'woodenSword'), 2);
  assert.equal(canUpgradeWeaponRack(state, ext, 'woodenSword').cost, 160);
  assert.equal(upgradeWeaponRack(state, ext, 'woodenSword'), true);
  assert.equal(getRackCapacityForWeapon(ext, 'woodenSword'), 4);
  assert.equal(canUpgradeWeaponRack(state, ext, 'woodenSword').cost, 480);
  assert.equal(upgradeWeaponRack(state, ext, 'woodenSword'), true);
  assert.equal(getRackCapacityForWeapon(ext, 'woodenSword'), 6);
  assert.equal(canUpgradeWeaponRack(state, ext, 'woodenSword').reason, 'maxed');
  ext.builtPads.rack_wooden_sword_2 = true;
  assert.equal(getRackCapacityForWeapon(ext, 'woodenSword'), 12);

  // Mechanical Dual-Line is strictly locked before Factory Lv.5!
  assert.equal(canUpgradeFactoryMechanical(state, ext, 'woodenSword').reason, 'needs_level_5');
  assert.equal(upgradeFactoryMechanical(state, ext, 'woodenSword'), false);

  // Upgrade Factory Lv.1 -> Lv.5 while preserving in-flight belt state
  const f = getWeaponFactoryInstance(ext, 'woodenSword');
  f.conveyorActive = true;
  f.conveyorProgress = 0.5;
  assert.equal(upgradeTycoonFactory(state, ext), true); // Lv.2
  assert.equal(f.conveyorActive, true);
  assert.equal(f.conveyorProgress, 0.5);
  assert.equal(upgradeTycoonFactory(state, ext), true); // Lv.3
  assert.equal(upgradeTycoonFactory(state, ext), true); // Lv.4
  assert.equal(upgradeTycoonFactory(state, ext), true); // Lv.5
  assert.equal(f.level, 5);
  assert.equal(getEffectiveFactoryBufferCapacity(f), 6);

  // Now Mechanical Dual-Line unlocks for 2,500 gold and boosts capacity to 8!
  const mechCheck = canUpgradeFactoryMechanical(state, ext, 'woodenSword');
  assert.equal(mechCheck.ok, true);
  assert.equal(mechCheck.cost, 2500);
  assert.equal(upgradeFactoryMechanical(state, ext, 'woodenSword'), true);
  assert.equal(f.mechanicalDual, true);
  assert.equal(getEffectiveFactoryBufferCapacity(f), 8);
  assert.equal(canUpgradeFactoryMechanical(state, ext, 'woodenSword').reason, 'already_upgraded');

  // Verify Lane 2 is 28% faster than Lane 1 (3.0 / 1.28 ≈ 2.34375s)
  const lane2Sec = getFactoryLane2ProductionSeconds('woodenSword');
  assert.ok(Math.abs(lane2Sec - 3.0 / MECHANICAL_LANE2_SPEED_MULTIPLIER) < 0.001);

  // Reset tray & timers and simulate Dual-Line filling to 8/8, pausing safely, and resuming after pickup
  f.readyCount = 0;
  f.elapsed = 0;
  f.conveyorActive = false;
  f.conveyorProgress = 0;
  f.lane2Elapsed = 0;
  f.lane2ConveyorActive = false;
  f.lane2ConveyorProgress = 0;
  state.readyBuffer.woodenSword = 0;

  let lane1Spawns = 0;
  let lane2Spawns = 0;
  for (let i = 0; i < 160; i++) {
    const r = tickWeaponFactory(state, ext, 'woodenSword', 0.1);
    if (r.spawnedOnConveyor) lane1Spawns++;
    if (r.spawnedOnLane2) lane2Spawns++;
  }
  assert.ok(lane1Spawns >= 2, `Expected Lane 1 spawns >= 2, got ${lane1Spawns}`);
  assert.ok(lane2Spawns >= 2, `Expected Lane 2 spawns >= 2, got ${lane2Spawns}`);
  assert.equal(f.readyCount, 8, 'Dual-Line factory must cap safely at 8 ready weapons');
  assert.equal(isFactoryAtMaxBuffer(f), true);

  // Tick extra while full: zero overflow or duplication
  tickWeaponFactory(state, ext, 'woodenSword', 5.0);
  assert.equal(f.readyCount, 8);

  // Pick up 2 weapons -> factory immediately resumes and refills back up to 8!
  const picked = pickupFactorySwordsToStack(state, ext, [], 2);
  assert.equal(picked, 2);
  assert.equal(f.readyCount, 6);
  for (let i = 0; i < 60; i++) {
    tickWeaponFactory(state, ext, 'woodenSword', 0.1);
  }
  assert.equal(f.readyCount, 8);
});

test('Phase 5: Backward-compatible save migration preserves legacy progress and safely initializes rackLevels & mechanicalDual', () => {
  const state = createInitialShopState();
  state.gold = 9_876;
  state.inventory.woodenSword = 4; // Legacy player had 4 swords on rack
  const legacyExt = createInitialTycoonExtension();
  legacyExt.builtPads.factory_wooden_sword = true;
  legacyExt.builtPads.rack_wooden_sword = true;
  legacyExt.factory.built = true;
  legacyExt.factory.level = 5;
  legacyExt.factory.readyCount = 12; // Legacy Lv.5 readyCount > new single-line cap 6
  delete legacyExt.rackLevels;
  state.tycoon = legacyExt;

  const migrated = ensureTycoonModeState(state);
  assert.equal(state.gold, 9_876, 'Legacy gold must remain untouched');
  assert.equal(migrated.builtPads.factory_wooden_sword, true);
  assert.equal(migrated.factories?.woodenSword.level, 5);
  assert.equal(migrated.factories?.woodenSword.readyCount, 6, 'Legacy readyCount safely clamped to cap');
  assert.equal(migrated.factories?.woodenSword.mechanicalDual, false);
  // Because legacy player already had 4 swords on rack, migration promotes rack to Lv.2 (cap 4) so zero weapons are lost!
  assert.equal(getWeaponRackLevel(migrated, 'woodenSword'), 2);
  assert.equal(getRackCapacityForWeapon(migrated, 'woodenSword'), 4);
  assert.equal(state.inventory.woodenSword, 4);
});

test('Sandbox / Test Boost: ON backs up gold & level/XP only, sets 10M gold + Lv.50 without auto-buying anything; OFF restores gold & level/XP while preserving manual builds/upgrades', () => {
  const state = createInitialShopState();
  const ext = ensureTycoonModeState(state);
  state.gold = 345;
  awardTycoonXp(ext, 500); // Level 4 (450 <= 500 < 700)
  const realXpBefore = ext.playerXp;
  const realLevelBefore = ext.playerLevel;
  assert.equal(realLevelBefore, 4);
  assert.equal(ext.builtPads.factory_wooden_sword, false);
  assert.equal(ext.employees[1].hired, false);
  assert.equal(isSandboxTestBoostActive(ext), false);

  // 1. Enable Sandbox ON
  const enabled = enableSandboxTestBoost(state, ext);
  assert.equal(enabled, true);
  assert.equal(isSandboxTestBoostActive(ext), true);
  assert.equal(state.gold, SANDBOX_TEST_GOLD);
  assert.equal(state.gold, 10_000_000);
  assert.equal(ext.playerLevel, SANDBOX_TEST_LEVEL);
  assert.equal(ext.playerLevel, 50);
  assert.equal(ext.playerXp, SANDBOX_TEST_XP);

  // Must NOT auto-buy, build, or upgrade any factory, rack, employee, or pad
  assert.equal(ext.builtPads.factory_wooden_sword, false);
  assert.equal(ext.builtPads.rack_wooden_sword, false);
  assert.equal(ext.builtPads.checkout_counter, false);
  assert.equal(ext.builtPads.hr_room, false);
  assert.equal(ext.factory.built, false);
  assert.equal(ext.factory.level, 1);
  assert.equal(ext.playerCarryLevel, 1);
  assert.equal(ext.playerSpeedLevel, 0);
  assert.equal(ext.employees[1].hired, false);

  // Calling enable again when already ON must NOT overwrite the backup
  state.gold = 9_999_500;
  assert.equal(enableSandboxTestBoost(state, ext), false);
  assert.equal(ext.sandboxBoostBackup?.gold, 345);
  assert.equal(ext.sandboxBoostBackup?.playerXp, realXpBefore);

  // 2. Player manually builds & hires during Sandbox mode
  assert.equal(buildTycoonPad(state, ext, 'factory_wooden_sword'), true);
  assert.equal(buildTycoonPad(state, ext, 'rack_wooden_sword'), true);
  assert.equal(buildTycoonPad(state, ext, 'checkout_counter'), true);
  assert.equal(buildTycoonPad(state, ext, 'hr_room'), true);
  assert.equal(hireEmployee(state, ext, 1), true);
  assert.equal(upgradePlayerCarry(state, ext), true);

  // Ensure reload/migration keeps backup intact while ON
  const migratedWhileOn = ensureTycoonModeState(state);
  assert.equal(isSandboxTestBoostActive(migratedWhileOn), true);
  assert.equal(migratedWhileOn.sandboxBoostBackup?.gold, 345);

  // 3. Turn Sandbox OFF -> restores ONLY saved gold & XP/level; keeps manual shop progress!
  const disabled = disableSandboxTestBoost(state, ext);
  assert.equal(disabled, true);
  assert.equal(isSandboxTestBoostActive(ext), false);
  assert.equal(state.gold, 345);
  assert.equal(ext.playerXp, realXpBefore);
  assert.equal(ext.playerLevel, realLevelBefore);

  // Manual builds/hires/upgrades made during Sandbox MUST remain intact!
  assert.equal(ext.builtPads.factory_wooden_sword, true);
  assert.equal(ext.builtPads.rack_wooden_sword, true);
  assert.equal(ext.builtPads.checkout_counter, true);
  assert.equal(ext.builtPads.hr_room, true);
  assert.equal(ext.employees[1].hired, true);
  assert.equal(ext.playerCarryLevel, 2);

  // Turning OFF when already OFF is a no-op
  assert.equal(disableSandboxTestBoost(state, ext), false);
});


