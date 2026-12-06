import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceAllBlacksmiths,
  advanceCrafting,
  applySalaryCycle,
  canHireStaff,
  canPlaceWeaponOnRackType,
  canPurchaseUpgrade,
  canStartOrQueueCraft,
  canUnlockBlacksmith,
  canUnlockOffice,
  canUpgradeRegister,
  canUpgradeShopTier,
  completeWeaponSale,
  createInitialShopState,
  getActiveRackCategoriesForTier,
  getBlacksmithVisualTier,
  getCraftableWeaponsForTier,
  getDisplaySlotsPerWeapon,
  getEffectiveCheckoutDuration,
  getEffectiveCraftDuration,
  getEffectiveSellPrice,
  getShopLevel,
  getTier2UpgradeEligibility,
  getTier3UpgradeEligibility,
  getTotalDisplayedStock,
  getTotalDisplayCapacity,
  getTotalSalaryPerCycle,
  getUnlockedWeaponsForTier,
  getUpgradeCost,
  getVisibleBlacksmithCount,
  getWeaponVisualTier,
  hireStaff,
  isWeaponCraftableForTier,
  isWeaponUnlockedForTier,
  loadGameState,
  MAX_IMPLEMENTED_SHOP_TIER,
  OFFICE_UNLOCK_COST,
  pickAutoCraftWeaponForSmith,
  pickNextReadyWeaponForStocker,
  placeWeaponOnRack,
  purchaseProductUpgrade,
  purchaseRegisterUpgrade,
  purchaseShopTierUpgrade,
  purchaseUpgrade,
  RACK_CATEGORIES,
  RACK_CATEGORY_ORDER,
  reserveWeaponFromRack,
  sanitizeLoadedState,
  SAVE_VERSION,
  saveGameState,
  STAFF_DEFS,
  startCraftOnBlacksmith,
  startOrQueueCraft,
  takeReadyWeapon,
  takeReadyWeaponForStocker,
  TIER2_REQ_BLACKSMITH_LEVEL,
  TIER2_REQ_CASHIER_LEVEL,
  TIER2_REQ_SHOP_LEVEL,
  TIER3_REQ_BLACKSMITH_LEVEL,
  TIER3_REQ_CASHIER_LEVEL,
  TIER3_REQ_SHOP_LEVEL,
  unlockOffice,
  upgradeBlacksmith,
  upgradeStaff,
  WEAPON_ORDER,
  WEAPONS,
} from './economy';
import {
  advanceAgentAlongPath,
  buildBrowseToCheckoutPath,
  buildEnterAndBrowsePath,
  buildLeaveShopPath,
  buildStockerToOutputPath,
  buildStockerToRackPath,
  CHECKOUT_QUEUE_SLOTS,
  detectNearbyZone,
  FUTURE_SMITH_BAYS_OBSTACLES,
  getRackStandWaypoint,
  isClearanceWeaponForTier,
  isPathCollisionFree,
  LOCKED_OFFICE_DOOR_BOX,
  resolveCircleObstacles,
  SMITH_BAY_POSITIONS,
  TIER2_HEAVY_RACK_OBSTACLE,
  TIER2_THRONE_OBSTACLE,
  WAYPOINTS,
} from './pathfinding';
import {
  DEFAULT_GAME_SETTINGS,
  loadSettings,
  resetDefaultSettings,
  sanitizeSettings,
  saveSettings,
} from './settings';

test('initial Tier 1 Wooden Shop state has 2 unlocked wooden weapons, 1 visible blacksmith, open door, and zero staff', () => {
  const state = createInitialShopState();
  assert.equal(SAVE_VERSION, 4);
  assert.equal(MAX_IMPLEMENTED_SHOP_TIER, 3);
  assert.equal(WEAPON_ORDER.length, 15);
  assert.deepEqual(RACK_CATEGORY_ORDER, ['swords', 'daggers', 'heavy']);
  assert.equal(
    RACK_CATEGORY_ORDER.reduce((sum, cat) => sum + RACK_CATEGORIES[cat].length, 0),
    15,
  );

  assert.equal(state.version, SAVE_VERSION);
  assert.equal(state.shopTier, 1);
  assert.equal(state.shopOpen, true);
  assert.equal(state.gold, 5000);

  // Exact Tier 1 pricing & unlocks
  assert.deepEqual(getUnlockedWeaponsForTier(1), ['woodenDagger', 'woodenSword']);
  assert.deepEqual(getActiveRackCategoriesForTier(1), ['swords', 'daggers']);
  assert.equal(WEAPONS.woodenDagger.sellPrice, 12);
  assert.equal(WEAPONS.woodenSword.sellPrice, 15);
  assert.equal(WEAPONS.stoneDagger.sellPrice, 50);
  assert.equal(WEAPONS.stoneAxe.sellPrice, 100);
  assert.equal(WEAPONS.stoneWarhammer.sellPrice, 150);
  assert.equal(WEAPONS.stoneSword.sellPrice, 200);

  assert.equal(getTotalDisplayedStock(state), 2);
  assert.equal(getDisplaySlotsPerWeapon(state), 2);
  assert.equal(getTotalDisplayCapacity(state), 4);
  assert.equal(getVisibleBlacksmithCount(1), 1);
  assert.equal(getVisibleBlacksmithCount(2), 1);
  assert.equal(getVisibleBlacksmithCount(3), 2);
  assert.equal(state.blacksmiths[0].unlocked, true);
  assert.equal(state.blacksmiths[1].unlocked, false);
  assert.equal(state.blacksmiths[2].unlocked, false);
  assert.equal(getBlacksmithVisualTier(state.blacksmiths[0].level, 1), 1);
  assert.equal(getShopLevel(state), 1);
  assert.equal(state.staff.cashier.hired, false);
  assert.equal(getTotalSalaryPerCycle(state), 0);
});

test('Tier 1 gates stone weapons and extra blacksmith bays cleanly', () => {
  const state = createInitialShopState();
  state.gold = 5000;

  assert.equal(isWeaponUnlockedForTier('woodenDagger', 1), true);
  assert.equal(isWeaponUnlockedForTier('woodenSword', 1), true);
  assert.equal(isWeaponUnlockedForTier('stoneSword', 1), false);

  const craftStone = canStartOrQueueCraft(state, 'stoneSword');
  assert.equal(craftStone.ok, false);
  assert.equal(craftStone.reason, 'tier_locked');

  const smith1Check = canUnlockBlacksmith(state, 1);
  assert.equal(smith1Check.ok, false);
  assert.equal(smith1Check.reason, 'tier_locked');
});

test('crafting Tier 1 wooden weapons puts item into readyBuffer and stocks onto matching wooden rack', () => {
  const state = createInitialShopState();
  const started = startOrQueueCraft(state, 'woodenDagger');
  assert.equal(started, true);
  assert.equal(state.gold, 5000 - WEAPONS.woodenDagger.craftCost);
  assert.equal(state.inventory.woodenDagger, 1);
  assert.ok(state.blacksmiths[0].activeCraft !== null);

  const duration = state.blacksmiths[0].activeCraft.duration;
  assert.deepEqual(advanceCrafting(state, duration * 0.5), []);
  assert.equal(state.readyBuffer.woodenDagger, 0);

  assert.deepEqual(advanceCrafting(state, duration * 0.6), ['woodenDagger']);
  assert.equal(state.readyBuffer.woodenDagger, 1);
  assert.equal(state.blacksmiths[0].activeCraft, null);

  const picked = takeReadyWeapon(state, 'woodenDagger');
  assert.equal(picked, 'woodenDagger');
  assert.equal(state.readyBuffer.woodenDagger, 0);
  assert.equal(placeWeaponOnRack(state, 'woodenDagger'), true);
  assert.equal(state.inventory.woodenDagger, 2);
});

test('Tier 2 upgrade requires Blacksmith Lv10, Cashier Lv3, and Shop Lv5, then unlocks Stone Shop & 4 stone weapons while keeping 1 blacksmith', () => {
  const state = createInitialShopState();
  state.gold = 10000;

  // Initial eligibility check -> all 3 false
  const initialElig = getTier2UpgradeEligibility(state);
  assert.equal(initialElig.eligible, false);
  assert.equal(initialElig.blacksmithMet, false);
  assert.equal(initialElig.cashierMet, false);
  assert.equal(initialElig.shopLevelMet, false);
  assert.equal(purchaseShopTierUpgrade(state), false);

  // Condition 1: Upgrade Blacksmith #1 to Lv 10
  for (let i = 1; i < TIER2_REQ_BLACKSMITH_LEVEL; i++) {
    assert.equal(upgradeBlacksmith(state, 0), true);
  }
  assert.equal(state.blacksmiths[0].level, 10);
  assert.equal(getTier2UpgradeEligibility(state).blacksmithMet, true);
  assert.equal(canUpgradeShopTier(state), false);

  // Condition 2: Unlock office + hire Cashier + upgrade Cashier to Lv 3
  assert.equal(unlockOffice(state), true); // Shop Lv -> 2
  assert.equal(hireStaff(state, 'cashier'), true);
  for (let i = 1; i < TIER2_REQ_CASHIER_LEVEL; i++) {
    assert.equal(upgradeStaff(state, 'cashier'), true);
  }
  assert.equal(state.staff.cashier.level, 3);
  assert.equal(getTier2UpgradeEligibility(state).cashierMet, true);
  assert.equal(canUpgradeShopTier(state), false);

  // Condition 3: Reach Shop Level 5 via register & global upgrades
  assert.equal(purchaseRegisterUpgrade(state), true); // Lv 3
  assert.equal(purchaseUpgrade(state, 'craftSpeed'), true); // Lv 4
  assert.equal(purchaseUpgrade(state, 'displayCapacity'), true); // Lv 5
  assert.ok(getShopLevel(state) >= TIER2_REQ_SHOP_LEVEL);

  const readyElig = getTier2UpgradeEligibility(state);
  assert.equal(readyElig.blacksmithMet, true);
  assert.equal(readyElig.cashierMet, true);
  assert.equal(readyElig.shopLevelMet, true);
  assert.equal(readyElig.eligible, true);

  // Perform Tier 2 upgrade
  assert.equal(purchaseShopTierUpgrade(state), true);
  assert.equal(state.shopTier, 2);
  assert.equal(canUpgradeShopTier(state), false);
  assert.equal(getTier2UpgradeEligibility(state).alreadyUpgraded, true);

  // Preserves Blacksmith #1 level and keeps only 1 blacksmith in Tier 2
  assert.equal(state.blacksmiths[0].level, 10);
  assert.equal(getVisibleBlacksmithCount(2), 1);
  assert.equal(getBlacksmithVisualTier(state.blacksmiths[0].level, 2), 3);

  // Unlocks all 6 weapons + 3 rack categories
  assert.equal(getUnlockedWeaponsForTier(2).length, 6);
  assert.deepEqual(getActiveRackCategoriesForTier(2), ['swords', 'daggers', 'heavy']);
  assert.equal(startCraftOnBlacksmith(state, 0, 'stoneWarhammer'), true);
  const completed = advanceAllBlacksmiths(state, 10);
  assert.equal(completed.some((e) => e.weaponId === 'stoneWarhammer'), true);
  assert.equal(takeReadyWeapon(state, 'stoneWarhammer'), 'stoneWarhammer');
  assert.equal(placeWeaponOnRack(state, 'stoneWarhammer'), true);
  assert.equal(reserveWeaponFromRack(state, 'stoneWarhammer'), true);
  const sale = completeWeaponSale(state, 'stoneWarhammer');
  assert.equal(sale, 150);

  // Auto-pick chooses unlocked Tier 2 weapon
  state.blacksmiths[0].preferredWeapon = 'stoneSword';
  assert.equal(pickAutoCraftWeaponForSmith(state, 0), 'stoneSword');
});

test('product upgrades increase sell price by +20% per level and apply on sale', () => {
  assert.equal(getWeaponVisualTier(1), 1);
  assert.equal(getWeaponVisualTier(2), 2);
  assert.equal(getWeaponVisualTier(3), 3);
  assert.equal(getWeaponVisualTier(4), 4);
  assert.equal(getWeaponVisualTier(5), 4);

  const state = createInitialShopState();
  state.gold = 500;
  const basePrice = getEffectiveSellPrice('woodenSword', state);
  assert.equal(basePrice, 15);

  assert.equal(purchaseProductUpgrade(state, 'woodenSword'), true);
  assert.equal(state.productLevels.woodenSword, 2);
  const lv2Price = getEffectiveSellPrice('woodenSword', state);
  assert.equal(lv2Price, Math.round(15 * 1.2));

  assert.equal(reserveWeaponFromRack(state, 'woodenSword'), true);
  const goldBefore = state.gold;
  assert.equal(completeWeaponSale(state, 'woodenSword'), lv2Price);
  assert.equal(state.gold, goldBefore + lv2Price);
});

test('cannot craft when committed display capacity is full or gold is insufficient', () => {
  const state = createInitialShopState();
  // woodenSword starts at 1/2 slots; queuing 1 fills committed capacity to 2/2
  assert.equal(startOrQueueCraft(state, 'woodenSword'), true);
  const fullCheck = canStartOrQueueCraft(state, 'woodenSword');
  assert.equal(fullCheck.ok, false);
  assert.equal(fullCheck.reason, 'rack_full');

  state.gold = 1;
  const poorCheck = canStartOrQueueCraft(state, 'woodenDagger');
  assert.equal(poorCheck.ok, false);
  assert.equal(poorCheck.reason, 'no_gold');
});

test('cash register, global upgrades, and office staff salaries apply accurately', () => {
  const state = createInitialShopState();
  const baseCheckout = getEffectiveCheckoutDuration(state, false);
  const baseCraft = getEffectiveCraftDuration('woodenSword', state);
  const baseSlots = getDisplaySlotsPerWeapon(state);

  state.gold = 50;
  assert.equal(canUpgradeRegister(state).ok, false);
  assert.equal(canUnlockOffice(state).ok, false);
  assert.equal(canHireStaff(state, 'cashier').reason, 'office_locked');

  state.gold = 1000;
  assert.equal(purchaseRegisterUpgrade(state), true);
  assert.ok(getEffectiveCheckoutDuration(state, false) < baseCheckout);

  assert.equal(purchaseUpgrade(state, 'craftSpeed'), true);
  assert.ok(getEffectiveCraftDuration('woodenSword', state) < baseCraft);

  assert.equal(purchaseUpgrade(state, 'displayCapacity'), true);
  assert.equal(getDisplaySlotsPerWeapon(state), baseSlots + 1);

  assert.equal(purchaseUpgrade(state, 'serviceSpeed'), true);
  assert.ok(getUpgradeCost('craftSpeed', 2) > getUpgradeCost('craftSpeed', 1));
  assert.equal(canPurchaseUpgrade({ ...state, gold: 0 }, 'craftSpeed').reason, 'no_gold');

  assert.equal(unlockOffice(state), true);
  assert.equal(hireStaff(state, 'cashier'), true);
  assert.equal(hireStaff(state, 'producer'), true);
  assert.equal(
    getTotalSalaryPerCycle(state),
    STAFF_DEFS.cashier.salaryPerCycle + STAFF_DEFS.producer.salaryPerCycle,
  );
  const cashierBefore = getEffectiveCheckoutDuration(state, true);
  assert.equal(upgradeStaff(state, 'cashier'), true);
  assert.ok(getEffectiveCheckoutDuration(state, true) < cashierBefore);

  const goldBeforeSalary = state.gold;
  const paid = applySalaryCycle(state);
  assert.equal(paid, getTotalSalaryPerCycle(state));
  assert.equal(state.gold, goldBeforeSalary - paid);
});

test('saveGameState, loadGameState, and legacy v3 save migration preserve progression cleanly', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  const state = createInitialShopState();
  state.shopTier = 2;
  state.shopOpen = false;
  state.gold = 920;
  state.upgrades.displayCapacity = 3;
  state.inventory.stoneWarhammer = 2;
  state.readyBuffer.stoneAxe = 1;
  state.productLevels.stoneSword = 3;
  state.customersServed = 14;
  state.registerLevel = 3;
  state.officeUnlocked = true;
  state.staff.cashier = { hired: true, level: 3, autoActive: true };
  state.blacksmiths[0].level = 10;
  state.blacksmiths[0].preferredWeapon = 'stoneAxe';
  state.playerPos = { x: 9.2, z: -2.2 };
  saveGameState(state, mockStorage);

  const loaded = loadGameState(mockStorage);
  assert.equal(loaded.shopTier, 2);
  assert.equal(loaded.shopOpen, false);
  assert.equal(loaded.gold, 920);
  assert.equal(loaded.inventory.stoneWarhammer, 2);
  assert.equal(loaded.readyBuffer.stoneAxe, 1);
  assert.equal(loaded.productLevels.stoneSword, 3);
  assert.equal(loaded.blacksmiths[0].level, 10);
  assert.equal(loaded.blacksmiths[0].preferredWeapon, 'stoneAxe');

  // Legacy v3 save migration ensures Tier 1 defaults safely
  const v3Legacy = {
    version: 3,
    gold: 400,
    inventory: { sword: 2, greatsword: 1 },
    readyBuffer: { bow: 1 },
    blacksmiths: [{ id: 0, unlocked: true, level: 4, activeCraft: { id: 'c1', weaponId: 'dagger', elapsed: 0.4, duration: 2.0 }, craftQueue: ['sword'] }],
  };
  const migrated = sanitizeLoadedState(v3Legacy);
  assert.equal(migrated.version, SAVE_VERSION);
  assert.equal(migrated.shopTier, 1);
  assert.equal(migrated.shopOpen, true);
  assert.ok(getTotalDisplayedStock(migrated) >= 2);
  assert.equal(migrated.blacksmiths[0].activeCraft?.weaponId, 'woodenDagger');
  assert.deepEqual(migrated.blacksmiths[0].craftQueue, ['woodenSword']);
});

test('tier-aware obstacles and zone detection block furniture/throne and support all 3 rack zones', () => {
  // Locked office door blocks entry
  const blocked = resolveCircleObstacles(7.55, -0.4, 0.36, false, 1);
  assert.ok(blocked.x <= LOCKED_OFFICE_DOOR_BOX.minX - 0.35);

  // Unlocked office allows entry
  const insideOffice = resolveCircleObstacles(9.6, -0.4, 0.36, true, 1);
  assert.ok(insideOffice.x > 8.8);

  // Tier 2 Heavy Rack obstacle only blocks in Tier 2
  const centerHeavy = {
    x: (TIER2_HEAVY_RACK_OBSTACLE.minX + TIER2_HEAVY_RACK_OBSTACLE.maxX) * 0.5,
    z: (TIER2_HEAVY_RACK_OBSTACLE.minZ + TIER2_HEAVY_RACK_OBSTACLE.maxZ) * 0.5,
  };
  const tier1Walk = resolveCircleObstacles(centerHeavy.x, centerHeavy.z, 0.36, false, 1);
  assert.ok(Math.hypot(tier1Walk.x - centerHeavy.x, tier1Walk.z - centerHeavy.z) < 0.05);

  const tier2Push = resolveCircleObstacles(centerHeavy.x, centerHeavy.z, 0.36, false, 2);
  const insideHeavy =
    tier2Push.x > TIER2_HEAVY_RACK_OBSTACLE.minX &&
    tier2Push.x < TIER2_HEAVY_RACK_OBSTACLE.maxX &&
    tier2Push.z > TIER2_HEAVY_RACK_OBSTACLE.minZ &&
    tier2Push.z < TIER2_HEAVY_RACK_OBSTACLE.maxZ;
  assert.equal(insideHeavy, false);

  // Tier 2 Decorative Stone Throne behind counter prevents player clipping
  const throneCenter = {
    x: (TIER2_THRONE_OBSTACLE.minX + TIER2_THRONE_OBSTACLE.maxX) * 0.5,
    z: (TIER2_THRONE_OBSTACLE.minZ + TIER2_THRONE_OBSTACLE.maxZ) * 0.5,
  };
  const thronePush = resolveCircleObstacles(throneCenter.x, throneCenter.z, 0.36, false, 2);
  const insideThrone =
    thronePush.x > TIER2_THRONE_OBSTACLE.minX &&
    thronePush.x < TIER2_THRONE_OBSTACLE.maxX &&
    thronePush.z > TIER2_THRONE_OBSTACLE.minZ &&
    thronePush.z < TIER2_THRONE_OBSTACLE.maxZ;
  assert.equal(insideThrone, false);

  // Hidden future blacksmith bays (#1 & #2) are NOT interactive in Tier 1 or Tier 2
  const hiddenBayPrompt = detectNearbyZone({
    playerX: SMITH_BAY_POSITIONS[1].standSpot.x,
    playerZ: SMITH_BAY_POSITIONS[1].standSpot.z,
    shopTier: 2,
    officeUnlocked: false,
    officeUnlockCost: OFFICE_UNLOCK_COST,
    playerCarrying: null,
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
  });
  assert.equal(hiddenBayPrompt, null);

  // Daggers rack prompt
  const daggerPrompt = detectNearbyZone({
    playerX: WAYPOINTS.rackDaggersSpot.x,
    playerZ: WAYPOINTS.rackDaggersSpot.z,
    shopTier: 1,
    officeUnlocked: false,
    officeUnlockCost: OFFICE_UNLOCK_COST,
    playerCarrying: 'woodenDagger',
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
  });
  assert.equal(daggerPrompt?.zone, 'rack_daggers');
  assert.equal(daggerPrompt?.weaponId, 'woodenDagger');

  // Tier 2 heavy rack prompt
  const heavyPrompt = detectNearbyZone({
    playerX: WAYPOINTS.rackHeavySpot.x,
    playerZ: WAYPOINTS.rackHeavySpot.z,
    shopTier: 2,
    officeUnlocked: false,
    officeUnlockCost: OFFICE_UNLOCK_COST,
    playerCarrying: 'stoneAxe',
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
  });
  assert.equal(heavyPrompt?.zone, 'rack_heavy');
  assert.equal(heavyPrompt?.weaponId, 'stoneAxe');
});

test('all customer and stocker routes across all 6 weapons avoid obstacles in both Tier 1 and Tier 2', () => {
  for (const tier of [1, 2] as const) {
    const unlocked = getUnlockedWeaponsForTier(tier);
    for (const side of ['left', 'right', 'south'] as const) {
      for (const weapon of unlocked) {
        const enterPath = buildEnterAndBrowsePath(side, weapon);
        assert.equal(
          isPathCollisionFree(enterPath, 0.2, false, tier),
          true,
          `Enter path collision tier=${tier}, side=${side}, weapon=${weapon}`,
        );

        for (let slotIdx = 0; slotIdx < CHECKOUT_QUEUE_SLOTS.length; slotIdx++) {
          const toCheckout = [
            enterPath[enterPath.length - 1],
            ...buildBrowseToCheckoutPath(weapon, slotIdx),
          ];
          assert.equal(
            isPathCollisionFree(toCheckout, 0.18, false, tier),
            true,
            `Checkout path collision tier=${tier}, weapon=${weapon}, slot=${slotIdx}`,
          );
        }
      }

      const leavePath = [WAYPOINTS.checkoutCounterSpot, ...buildLeaveShopPath(side)];
      assert.equal(
        isPathCollisionFree(leavePath, 0.2, false, tier),
        true,
        `Leave path collision tier=${tier}, exit=${side}`,
      );
    }

    for (const weapon of unlocked) {
      const toRack = [WAYPOINTS.forgeOutputPickupSpot, ...buildStockerToRackPath(weapon)];
      assert.equal(
        isPathCollisionFree(toRack, 0.18, false, tier),
        true,
        `Stocker toRack tier=${tier}, weapon=${weapon}`,
      );

      const rackSpot = toRack[toRack.length - 1];
      const toOut = [rackSpot, ...buildStockerToOutputPath(weapon)];
      assert.equal(
        isPathCollisionFree(toOut, 0.18, false, tier),
        true,
        `Stocker toOutput tier=${tier}, weapon=${weapon}`,
      );
    }
  }
});

test('advanceAgentAlongPath reaches final category rack waypoint smoothly', () => {
  const path = buildEnterAndBrowsePath('south', 'stoneWarhammer');
  const agent = {
    x: path[0].x,
    z: path[0].z,
    rotY: 0,
    walkCycle: 0,
    waypoints: path.slice(1),
  };

  let arrived = false;
  for (let i = 0; i < 300; i++) {
    arrived = advanceAgentAlongPath(agent, 2.8, 0.05);
    if (arrived) break;
  }
  const targetSpot = getRackStandWaypoint('stoneWarhammer');
  assert.equal(arrived, true);
  assert.ok(Math.abs(agent.x - targetSpot.x) < 0.01);
  assert.ok(Math.abs(agent.z - targetSpot.z) < 0.01);
});

test('settings sanitization, storage persistence, and default restoration behave deterministically', () => {
  const sanitized = sanitizeSettings({
    musicVolume: 9.5,
    sfxVolume: -0.4,
    muted: true,
    graphicsQuality: 'ultra-invalid',
    targetFps: 75,
    joystickSize: 'huge-invalid',
    joystickOpacity: 0.1,
    moveSensitivity: 5.0,
    showHints: false,
    language: 'en',
    cameraMode: 'invalid-cam',
  });
  assert.equal(sanitized.musicVolume, 1);
  assert.equal(sanitized.sfxVolume, 0);
  assert.equal(sanitized.muted, true);
  assert.equal(sanitized.graphicsQuality, DEFAULT_GAME_SETTINGS.graphicsQuality);
  assert.equal(sanitized.targetFps, DEFAULT_GAME_SETTINGS.targetFps);
  assert.equal(sanitized.joystickSize, DEFAULT_GAME_SETTINGS.joystickSize);
  assert.equal(sanitized.joystickOpacity, 0.4);
  assert.equal(sanitized.moveSensitivity, 1.4);
  assert.equal(sanitized.showHints, false);
  assert.equal(sanitized.language, 'en');
  assert.equal(sanitized.cameraMode, 'third');
  assert.equal(sanitizeSettings({ cameraMode: 'first' }).cameraMode, 'first');
  assert.equal(sanitizeSettings({ targetFps: 30 }).targetFps, 30);
  assert.equal(sanitizeSettings({ targetFps: 90 }).targetFps, 90);
  assert.equal(sanitizeSettings({ targetFps: 120 }).targetFps, 120);

  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };

  saveSettings(
    {
      ...DEFAULT_GAME_SETTINGS,
      musicVolume: 0.72,
      graphicsQuality: 'high',
      targetFps: 120,
      joystickSize: 'large',
      language: 'en',
      cameraMode: 'first',
    },
    mockStorage,
  );
  const reloaded = loadSettings(mockStorage);
  assert.equal(reloaded.musicVolume, 0.72);
  assert.equal(reloaded.graphicsQuality, 'high');
  assert.equal(reloaded.targetFps, 120);
  assert.equal(reloaded.joystickSize, 'large');
  assert.equal(reloaded.language, 'en');
  assert.equal(reloaded.cameraMode, 'first');

  const restored = resetDefaultSettings('en', mockStorage);
  assert.equal(restored.musicVolume, DEFAULT_GAME_SETTINGS.musicVolume);
  assert.equal(restored.graphicsQuality, DEFAULT_GAME_SETTINGS.graphicsQuality);
  assert.equal(restored.targetFps, DEFAULT_GAME_SETTINGS.targetFps);
  assert.equal(restored.joystickSize, DEFAULT_GAME_SETTINGS.joystickSize);
  assert.equal(restored.cameraMode, 'third');
  assert.equal(restored.language, 'en');
  assert.equal(loadSettings(mockStorage).language, 'en');

  // Corrupt JSON falls back cleanly
  store.set('medieval_weapon_empire_settings_v1', '{broken json');
  assert.deepEqual(loadSettings(mockStorage), DEFAULT_GAME_SETTINGS);
});

test('Tier 2 stops wooden crafting, cancels unstarted wood queue orders cleanly, and preserves existing wood stock', () => {
  const state = createInitialShopState();
  state.gold = 10000;
  for (let i = 1; i < TIER2_REQ_BLACKSMITH_LEVEL; i++) {
    upgradeBlacksmith(state, 0);
  }
  unlockOffice(state);
  hireStaff(state, 'cashier');
  for (let i = 1; i < TIER2_REQ_CASHIER_LEVEL; i++) {
    upgradeStaff(state, 'cashier');
  }
  purchaseRegisterUpgrade(state);
  purchaseUpgrade(state, 'craftSpeed');
  purchaseUpgrade(state, 'displayCapacity');

  // Set wooden inventory, readyBuffer, an in-progress activeCraft, and an unstarted queued wood order
  state.inventory.woodenSword = 1;
  state.readyBuffer.woodenDagger = 1;
  state.blacksmiths[0].preferredWeapon = 'woodenDagger';
  assert.equal(startCraftOnBlacksmith(state, 0, 'woodenSword'), true); // activeCraft
  assert.equal(startCraftOnBlacksmith(state, 0, 'woodenDagger'), true); // unstarted in craftQueue
  const goldBeforeUpgrade = state.gold;

  assert.equal(purchaseShopTierUpgrade(state), true);
  assert.equal(state.shopTier, 2);

  // Unstarted queued wooden order cancelled + refunded; active in-progress craft preserved; stock preserved
  assert.deepEqual(state.blacksmiths[0].craftQueue, []);
  assert.equal(state.gold, goldBeforeUpgrade + WEAPONS.woodenDagger.craftCost);
  assert.equal(state.blacksmiths[0].preferredWeapon, 'auto');
  assert.equal(state.blacksmiths[0].activeCraft?.weaponId, 'woodenSword');
  assert.equal(state.inventory.woodenSword, 1);
  assert.equal(state.readyBuffer.woodenDagger, 1);

  // In Tier 2, wooden weapons are discontinued for new crafting (manual & auto)
  assert.deepEqual(getCraftableWeaponsForTier(2), [
    'stoneDagger',
    'stoneAxe',
    'stoneWarhammer',
    'stoneSword',
  ]);
  assert.equal(isWeaponCraftableForTier('woodenSword', 2), false);
  assert.equal(isWeaponCraftableForTier('woodenDagger', 2), false);
  const woodCheck = canStartOrQueueCraft(state, 'woodenSword');
  assert.equal(woodCheck.ok, false);
  assert.equal(woodCheck.reason, 'discontinued');

  // Finish the already-started active craft, then verify auto-pick selects stone weapons ONLY
  advanceAllBlacksmiths(state, 10);
  assert.equal(state.readyBuffer.woodenSword, 1);
  const autoChoice = pickAutoCraftWeaponForSmith(state, 0);
  assert.ok(autoChoice !== null && WEAPONS[autoChoice].material === 'stone');

  // Loading an existing Tier 2 save with unstarted wooden craftQueue refunds & clears queue while keeping activeCraft & stock
  const savedTier2WithWoodQueue = sanitizeLoadedState({
    version: 4,
    shopTier: 2,
    gold: 5000,
    totalCraftSpent: 10,
    totalProfit: -10,
    inventory: { woodenSword: 1, woodenDagger: 1 },
    readyBuffer: { woodenDagger: 1 },
    blacksmiths: [
      {
        id: 0,
        unlocked: true,
        level: 10,
        preferredWeapon: 'woodenSword',
        activeCraft: { id: 'in_flight', weaponId: 'woodenSword', elapsed: 0.2, duration: 1.0 },
        craftQueue: ['woodenDagger', 'stoneAxe'],
      },
    ],
  });
  assert.equal(savedTier2WithWoodQueue.gold, 5000 + WEAPONS.woodenDagger.craftCost);
  assert.deepEqual(savedTier2WithWoodQueue.blacksmiths[0].craftQueue, ['stoneAxe']);
  assert.equal(savedTier2WithWoodQueue.blacksmiths[0].preferredWeapon, 'auto');
  assert.equal(savedTier2WithWoodQueue.blacksmiths[0].activeCraft?.weaponId, 'woodenSword');
  assert.equal(savedTier2WithWoodQueue.inventory.woodenSword, 1);
  assert.equal(savedTier2WithWoodQueue.readyBuffer.woodenDagger, 1);
});

test('stocker prioritizes stone weapons in Tier 2, waits idle when only wood or full racks exist, and enforces wood vs stone rack separation', () => {
  const state = createInitialShopState();
  state.shopTier = 2;
  state.gold = 5000;

  // Rack material separation checks
  assert.equal(canPlaceWeaponOnRackType('woodenSword', 'stone'), false);
  assert.equal(canPlaceWeaponOnRackType('stoneSword', 'wood'), false);
  assert.equal(placeWeaponOnRack(state, 'woodenSword', 'stone'), false);
  assert.equal(placeWeaponOnRack(state, 'stoneSword', 'wood'), false);
  assert.equal(placeWeaponOnRack(state, 'stoneSword', 'stone'), true);
  assert.equal(placeWeaponOnRack(state, 'woodenDagger', 'wood'), true);

  // Stocker ignores leftover wooden weapons on output bench (anti-loop idle behavior)
  state.readyBuffer.woodenSword = 2;
  state.readyBuffer.woodenDagger = 1;
  assert.equal(pickNextReadyWeaponForStocker(state), null);
  assert.equal(takeReadyWeaponForStocker(state), null);
  assert.equal(state.readyBuffer.woodenSword, 2);
  assert.equal(state.readyBuffer.woodenDagger, 1);

  // When a stone weapon becomes ready, stocker picks the stone weapon and ignores wooden ones
  state.readyBuffer.stoneAxe = 1;
  assert.equal(pickNextReadyWeaponForStocker(state), 'stoneAxe');
  assert.equal(takeReadyWeaponForStocker(state), 'stoneAxe');
  assert.equal(state.readyBuffer.stoneAxe, 0);
  assert.equal(state.readyBuffer.woodenSword, 2);
  assert.equal(placeWeaponOnRack(state, 'stoneAxe', 'stone'), true);
  assert.equal(state.inventory.stoneAxe, 1);

  // When stone rack for that weapon is full, stocker does not pick it up or loop
  const maxSlots = getDisplaySlotsPerWeapon(state);
  state.inventory.stoneAxe = maxSlots;
  state.readyBuffer.stoneAxe = 1;
  assert.equal(pickNextReadyWeaponForStocker(state), null);
  assert.equal(takeReadyWeaponForStocker(state), null);
});

test('Tier 2 wooden clearance rack paths avoid all obstacles cleanly', () => {
  for (const side of ['left', 'right', 'south'] as const) {
    for (const woodWeapon of ['woodenSword', 'woodenDagger'] as const) {
      const enterPath = buildEnterAndBrowsePath(side, woodWeapon, 2);
      assert.equal(
        isPathCollisionFree(enterPath, 0.2, false, 2, true),
        true,
        `Tier 2 wood clearance enter path collision side=${side}, weapon=${woodWeapon}`,
      );
      for (let slotIdx = 0; slotIdx < CHECKOUT_QUEUE_SLOTS.length; slotIdx++) {
        const toCheckout = [
          enterPath[enterPath.length - 1],
          ...buildBrowseToCheckoutPath(woodWeapon, slotIdx, 2),
        ];
        assert.equal(
          isPathCollisionFree(toCheckout, 0.18, false, 2, true),
          true,
          `Tier 2 wood clearance checkout path collision weapon=${woodWeapon}, slot=${slotIdx}`,
        );
      }
    }
  }
});

test('Tier 3 Iron weapons define exact craft costs and sell prices', () => {
  assert.equal(WEAPONS.ironDagger.craftCost, 200);
  assert.equal(WEAPONS.ironDagger.sellPrice, 500);
  assert.equal(WEAPONS.ironAxe.craftCost, 400);
  assert.equal(WEAPONS.ironAxe.sellPrice, 750);
  assert.equal(WEAPONS.ironWarhammer.craftCost, 350);
  assert.equal(WEAPONS.ironWarhammer.sellPrice, 1000);
  assert.equal(WEAPONS.ironSword.craftCost, 850);
  assert.equal(WEAPONS.ironSword.sellPrice, 1500);
  assert.equal(WEAPONS.ironSickle.craftCost, 1000);
  assert.equal(WEAPONS.ironSickle.sellPrice, 3000);
});

test('Tier 3 upgrade enforces Blacksmith Lv12, Cashier Lv4, Shop Lv8, unlocks Blacksmith #2, and enforces iron-only crafting & stocker priority', () => {
  const state = createInitialShopState();
  state.gold = 50000;

  // Reach Tier 2 first
  for (let i = 1; i < TIER2_REQ_BLACKSMITH_LEVEL; i++) upgradeBlacksmith(state, 0);
  unlockOffice(state);
  hireStaff(state, 'cashier');
  for (let i = 1; i < TIER2_REQ_CASHIER_LEVEL; i++) upgradeStaff(state, 'cashier');
  purchaseRegisterUpgrade(state);
  purchaseUpgrade(state, 'craftSpeed');
  purchaseUpgrade(state, 'displayCapacity');
  assert.equal(purchaseShopTierUpgrade(state), true);
  assert.equal(state.shopTier, 2);

  // Not yet eligible for Tier 3
  const preElig = getTier3UpgradeEligibility(state);
  assert.equal(preElig.eligible, false);
  assert.equal(preElig.blacksmithMet, false);
  assert.equal(preElig.cashierMet, false);
  assert.equal(preElig.shopLevelMet, false);
  assert.equal(purchaseShopTierUpgrade(state), false);

  // Meet Blacksmith Lv 12, Cashier Lv 4, and Shop Lv >= 8
  while (state.blacksmiths[0].level < TIER3_REQ_BLACKSMITH_LEVEL) {
    assert.equal(upgradeBlacksmith(state, 0), true);
  }
  while (state.staff.cashier.level < TIER3_REQ_CASHIER_LEVEL) {
    assert.equal(upgradeStaff(state, 'cashier'), true);
  }
  while (getShopLevel(state) < TIER3_REQ_SHOP_LEVEL) {
    if (!purchaseRegisterUpgrade(state)) {
      if (!purchaseUpgrade(state, 'serviceSpeed')) {
        purchaseUpgrade(state, 'craftSpeed');
      }
    }
  }

  const readyElig = getTier3UpgradeEligibility(state);
  assert.equal(readyElig.blacksmithMet, true);
  assert.equal(readyElig.cashierMet, true);
  assert.equal(readyElig.shopLevelMet, true);
  assert.equal(readyElig.eligible, true);
  assert.equal(canUpgradeShopTier(state), true);

  // Seed leftover wood/stone stock, in-progress stone craft, and unstarted stone queue item
  state.inventory.woodenSword = 1;
  state.inventory.stoneSword = 2;
  state.readyBuffer.stoneAxe = 1;
  state.blacksmiths[0].preferredWeapon = 'stoneSword';
  assert.equal(startCraftOnBlacksmith(state, 0, 'stoneDagger'), true); // activeCraft
  assert.equal(startCraftOnBlacksmith(state, 0, 'stoneAxe'), true); // unstarted queue
  const goldBeforeUpgrade = state.gold;

  // Upgrade Tier 2 -> Tier 3
  assert.equal(purchaseShopTierUpgrade(state), true);
  assert.equal(state.shopTier, 3);
  assert.equal(state.blacksmiths[1].unlocked, true);
  assert.equal(state.blacksmiths[1].level, 1);
  assert.equal(state.blacksmiths[1].autoActive, true);
  assert.equal(getVisibleBlacksmithCount(3), 2);

  // Unstarted stone queue refunded; activeCraft + legacy wood/stone stock preserved
  assert.deepEqual(state.blacksmiths[0].craftQueue, []);
  assert.equal(state.gold, goldBeforeUpgrade + WEAPONS.stoneAxe.craftCost);
  assert.equal(state.blacksmiths[0].preferredWeapon, 'auto');
  assert.equal(state.blacksmiths[0].activeCraft?.weaponId, 'stoneDagger');
  assert.equal(state.inventory.woodenSword, 1);
  assert.equal(state.inventory.stoneSword, 2);
  assert.equal(state.readyBuffer.stoneAxe, 1);

  // Tier 3 craftable list = iron weapons only
  assert.deepEqual(getCraftableWeaponsForTier(3), [
    'ironDagger',
    'ironAxe',
    'ironWarhammer',
    'ironSword',
    'ironSickle',
  ]);
  assert.equal(isWeaponCraftableForTier('stoneSword', 3), false);
  assert.equal(isWeaponCraftableForTier('woodenSword', 3), false);
  assert.equal(isWeaponCraftableForTier('ironSickle', 3), true);
  assert.equal(canStartOrQueueCraft(state, 'stoneSword').reason, 'discontinued');

  // Complete Smith 0's active stone craft, then craft two iron weapons in parallel across Smith 0 and Smith 1
  advanceAllBlacksmiths(state, 10);
  assert.equal(state.readyBuffer.stoneDagger, 1);
  assert.equal(startCraftOnBlacksmith(state, 0, 'ironSword'), true);
  assert.equal(startCraftOnBlacksmith(state, 1, 'ironSickle'), true);
  assert.equal(state.blacksmiths[0].activeCraft?.weaponId, 'ironSword');
  assert.equal(state.blacksmiths[1].activeCraft?.weaponId, 'ironSickle');

  const completed = advanceAllBlacksmiths(state, 10);
  assert.equal(completed.some((e) => e.smithIndex === 0 && e.weaponId === 'ironSword'), true);
  assert.equal(completed.some((e) => e.smithIndex === 1 && e.weaponId === 'ironSickle'), true);

  // Stocker ignores leftover wood & stone readyBuffer items in Tier 3, picking iron only
  state.readyBuffer.woodenDagger = 2;
  const picked1 = pickNextReadyWeaponForStocker(state);
  assert.ok(picked1 !== null && WEAPONS[picked1].material === 'iron');
  const taken1 = takeReadyWeaponForStocker(state);
  assert.ok(taken1 !== null && WEAPONS[taken1].material === 'iron');
  assert.equal(placeWeaponOnRack(state, taken1, 'iron'), true);

  const taken2 = takeReadyWeaponForStocker(state);
  assert.ok(taken2 !== null && WEAPONS[taken2].material === 'iron');
  assert.equal(placeWeaponOnRack(state, taken2, 'iron'), true);

  // With only wood & stone left in readyBuffer, stocker stays idle
  assert.equal(pickNextReadyWeaponForStocker(state), null);
  assert.equal(takeReadyWeaponForStocker(state), null);

  // Save/load roundtrip preserves Tier 3 & Blacksmith #2
  const sanitized = sanitizeLoadedState(JSON.parse(JSON.stringify(state)));
  assert.equal(sanitized.shopTier, 3);
  assert.equal(sanitized.blacksmiths[1].unlocked, true);
  assert.equal(sanitized.inventory[taken1], 1);
  assert.equal(sanitized.inventory[taken2], 1);
});

test('Tier 3 Bay 1 collision box, iron racks, and legacy wood/stone clearance routes are collision-free', () => {
  // Bay 1 blocks player in Tier 3
  const bay1Box = FUTURE_SMITH_BAYS_OBSTACLES[0];
  const bay1Center = {
    x: (bay1Box.minX + bay1Box.maxX) * 0.5,
    z: (bay1Box.minZ + bay1Box.maxZ) * 0.5,
  };
  const pushed = resolveCircleObstacles(bay1Center.x, bay1Center.z, 0.36, false, 3, true);
  const stillInside =
    pushed.x > bay1Box.minX &&
    pushed.x < bay1Box.maxX &&
    pushed.z > bay1Box.minZ &&
    pushed.z < bay1Box.maxZ;
  assert.equal(stillInside, false);

  // Bay 1 prompt becomes interactive in Tier 3
  const bay1Prompt = detectNearbyZone({
    playerX: SMITH_BAY_POSITIONS[1].standSpot.x,
    playerZ: SMITH_BAY_POSITIONS[1].standSpot.z,
    shopTier: 3,
    officeUnlocked: true,
    officeUnlockCost: OFFICE_UNLOCK_COST,
    playerCarrying: null,
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: true,
  });
  assert.equal(bay1Prompt?.zone, 'smith_1');

  // Clearance helper classifies wood & stone as clearance in Tier 3
  assert.equal(isClearanceWeaponForTier('woodenSword', 3), true);
  assert.equal(isClearanceWeaponForTier('stoneSword', 3), true);
  assert.equal(isClearanceWeaponForTier('ironSword', 3), false);

  // All 11 unlocked weapons (5 iron + 6 legacy wood/stone clearance) and stocker paths are collision-free in Tier 3
  const unlockedTier3 = getUnlockedWeaponsForTier(3);
  assert.equal(unlockedTier3.length, 11);
  for (const side of ['left', 'right', 'south'] as const) {
    for (const weapon of unlockedTier3) {
      const enterPath = buildEnterAndBrowsePath(side, weapon, 3);
      assert.equal(
        isPathCollisionFree(enterPath, 0.2, false, 3, true),
        true,
        `Tier 3 enter path collision side=${side}, weapon=${weapon}`,
      );
      for (let slotIdx = 0; slotIdx < CHECKOUT_QUEUE_SLOTS.length; slotIdx++) {
        const toCheckout = [
          enterPath[enterPath.length - 1],
          ...buildBrowseToCheckoutPath(weapon, slotIdx, 3),
        ];
        assert.equal(
          isPathCollisionFree(toCheckout, 0.18, false, 3, true),
          true,
          `Tier 3 checkout path collision weapon=${weapon}, slot=${slotIdx}`,
        );
      }
    }
    const leavePath = [WAYPOINTS.checkoutCounterSpot, ...buildLeaveShopPath(side)];
    assert.equal(
      isPathCollisionFree(leavePath, 0.2, false, 3, true),
      true,
      `Tier 3 leave path collision side=${side}`,
    );
  }

  for (const ironWeapon of getCraftableWeaponsForTier(3)) {
    const toRack = [WAYPOINTS.forgeOutputPickupSpot, ...buildStockerToRackPath(ironWeapon)];
    assert.equal(
      isPathCollisionFree(toRack, 0.18, false, 3, true),
      true,
      `Tier 3 stocker toRack collision weapon=${ironWeapon}`,
    );
    const toOut = [toRack[toRack.length - 1], ...buildStockerToOutputPath(ironWeapon)];
    assert.equal(
      isPathCollisionFree(toOut, 0.18, false, 3, true),
      true,
      `Tier 3 stocker toOutput collision weapon=${ironWeapon}`,
    );
  }
});


