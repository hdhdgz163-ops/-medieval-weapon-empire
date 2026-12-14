import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createInitialShopState,
  loadGameState,
  sanitizeLoadedState,
  saveGameState,
} from './economy';
import {
  GRAND_MARKET_FOUNTAIN_CIRCLE,
  resolveGrandMarketObstacles,
} from './grandMarketArena';
import {
  detectNearbyZone,
  GRAND_MARKET_GATE_STAND_SPOT,
} from './pathfinding';
import {
  canTravelToWorldStage,
  ensureTycoonModeState,
  evaluateAndLatchStage1Completion,
  getWorld1Stage1CompletionProgress,
  PLAYER_LEVEL_XP_TABLE,
  STAGE1_COMPLETION_TARGET_LEVEL,
  TycoonPadId,
} from './tycoon';
import {
  getWorldMapTerrainHeight,
  WORLD_MAP_NODE_COORDS,
} from './worldMapStage';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem(key: string): string | null {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string): void {
      store.set(key, value);
    },
  };
}

function fulfillAllStage1Requirements(state = createInitialShopState()) {
  const ext = ensureTycoonModeState(state);
  const allRequiredPads: TycoonPadId[] = [
    'factory_wooden_sword',
    'rack_wooden_sword',
    'factory_iron_sword',
    'rack_iron_sword',
    'factory_knight_shield',
    'rack_knight_shield',
    'checkout_counter',
    'hr_room',
    'rack_wooden_sword_2',
    'rack_iron_sword_2',
    'rack_knight_shield_2',
    'hall_2_expansion',
    'factory_battle_axe',
    'rack_battle_axe',
    'checkout_counter_2',
    'factory_royal_bow',
    'rack_royal_bow',
    'factory_arcane_staff',
    'rack_arcane_staff',
  ];
  for (const padId of allRequiredPads) {
    ext.builtPads[padId] = true;
  }
  if (ext.factories) {
    for (const wid of Object.keys(ext.factories) as Array<keyof typeof ext.factories>) {
      ext.factories[wid].built = true;
      ext.factories[wid].level = 3;
    }
  }
  if (ext.rackLevels) {
    ext.rackLevels.woodenSword = 3;
    ext.rackLevels.ironSword = 3;
  }
  ext.playerLevel = STAGE1_COMPLETION_TARGET_LEVEL;
  ext.playerXp = PLAYER_LEVEL_XP_TABLE[STAGE1_COMPLETION_TARGET_LEVEL];
  return { state, ext };
}

test('Fresh shop begins at 0% Stage 1 progress with Grand Market locked', () => {
  const state = createInitialShopState();
  const ext = ensureTycoonModeState(state);

  const snap = getWorld1Stage1CompletionProgress(ext);
  assert.equal(snap.completed, false);
  assert.equal(snap.percent, 0);
  assert.equal(snap.progress01, 0);
  assert.equal(ext.world1Stage1Completed, false);
  assert.equal(ext.activeWorldStage, 'stage1');
  assert.equal(canTravelToWorldStage(ext, 'stage1'), true);
  assert.equal(canTravelToWorldStage(ext, 'stage2_market'), false);
});

test('Stage 1 progress rises monotonically and caps at 99% until every milestone is done', () => {
  const state = createInitialShopState();
  const ext = ensureTycoonModeState(state);

  const p0 = getWorld1Stage1CompletionProgress(ext).progress01;

  ext.builtPads.factory_wooden_sword = true;
  ext.builtPads.rack_wooden_sword = true;
  ext.builtPads.checkout_counter = true;
  const p1 = getWorld1Stage1CompletionProgress(ext).progress01;
  assert.ok(p1 > p0, `expected p1 (${p1}) > p0 (${p0})`);

  // Fulfill everything EXCEPT reaching target level 32
  const { ext: almostExt } = fulfillAllStage1Requirements();
  almostExt.playerLevel = STAGE1_COMPLETION_TARGET_LEVEL - 1;
  almostExt.playerXp = PLAYER_LEVEL_XP_TABLE[STAGE1_COMPLETION_TARGET_LEVEL - 1];

  const almostSnap = getWorld1Stage1CompletionProgress(almostExt);
  assert.equal(almostSnap.completed, false);
  assert.ok(almostSnap.percent >= 90 && almostSnap.percent <= 99);
  assert.ok(almostSnap.progress01 <= 0.99);

  const evalRes = evaluateAndLatchStage1Completion(almostExt);
  assert.equal(evalRes.completedNow, false);
  assert.equal(almostExt.world1Stage1Completed, false);
});

test('Completing all Stage 1 milestones reaches 100%, latches completion once, and unlocks Grand Market', () => {
  const { ext } = fulfillAllStage1Requirements();

  const firstEval = evaluateAndLatchStage1Completion(ext);
  assert.equal(firstEval.completedNow, true);
  assert.equal(firstEval.snapshot.completed, true);
  assert.equal(firstEval.snapshot.percent, 100);
  assert.equal(firstEval.snapshot.progress01, 1);
  assert.equal(ext.world1Stage1Completed, true);
  assert.equal(canTravelToWorldStage(ext, 'stage2_market'), true);

  // Subsequent evaluations must NOT fire completedNow a second time
  const secondEval = evaluateAndLatchStage1Completion(ext);
  assert.equal(secondEval.completedNow, false);
  assert.equal(secondEval.snapshot.completed, true);
  assert.equal(secondEval.snapshot.percent, 100);
});

test('Courtyard Grand Market gate proximity zone enables only after Stage 1 completion and hides in Stage 2', () => {
  const baseParams = {
    playerX: GRAND_MARKET_GATE_STAND_SPOT.x,
    playerZ: GRAND_MARKET_GATE_STAND_SPOT.z,
    shopTier: 1 as const,
    officeUnlocked: false,
    officeUnlockCost: 150,
    playerCarrying: null,
    playerCarryingOrderId: null,
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
    blacksmithsUnlocked: [true, false, false] as [boolean, boolean, boolean],
    blacksmithUnlockCosts: [0, 350, 900] as [number, number, number],
    gold: 500,
    tycoonMode: true,
    factoryBuilt: true,
    stage1Completed: false,
    activeWorldStage: 'stage1' as const,
  };

  const lockedZone = detectNearbyZone(baseParams);
  assert.ok(lockedZone);
  assert.equal(lockedZone.zone, 'grand_market_gate');
  assert.equal(lockedZone.enabled, false);

  const unlockedZone = detectNearbyZone({ ...baseParams, stage1Completed: true });
  assert.ok(unlockedZone);
  assert.equal(unlockedZone.zone, 'grand_market_gate');
  assert.equal(unlockedZone.enabled, true);

  const hiddenInStage2 = detectNearbyZone({
    ...baseParams,
    stage1Completed: true,
    activeWorldStage: 'stage2_market',
  });
  assert.equal(hiddenInStage2, null);
});

test('Save/load round-trip and legacy save migration preserve completion, world stage, and separate Stage 1/2 positions', () => {
  // 1. Legacy save missing all new world-map/completion fields
  const legacyRaw = JSON.parse(JSON.stringify(createInitialShopState()));
  ensureTycoonModeState(legacyRaw);
  delete legacyRaw.tycoon.world1Stage1Completed;
  delete legacyRaw.tycoon.world1CoronationShown;
  delete legacyRaw.tycoon.world1MapBadgeDismissed;
  delete legacyRaw.tycoon.activeWorldStage;
  delete legacyRaw.tycoon.grandMarketVisited;
  delete legacyRaw.tycoon.stage2PlayerPos;

  const migrated = sanitizeLoadedState(legacyRaw);
  const migratedTycoon = ensureTycoonModeState(migrated);
  assert.equal(migratedTycoon.world1Stage1Completed, false);
  assert.equal(migratedTycoon.world1CoronationShown, false);
  assert.equal(migratedTycoon.world1MapBadgeDismissed, false);
  assert.equal(migratedTycoon.activeWorldStage, 'stage1');
  assert.equal(migratedTycoon.grandMarketVisited, false);
  assert.ok(migratedTycoon.stage2PlayerPos);

  // 2. Round-trip with completed Stage 1 and active Stage 2 Grand Market
  const { state, ext } = fulfillAllStage1Requirements();
  evaluateAndLatchStage1Completion(ext);
  ext.world1CoronationShown = true;
  ext.world1MapBadgeDismissed = true;
  ext.activeWorldStage = 'stage2_market';
  ext.grandMarketVisited = true;
  ext.stage2PlayerPos = { x: 4.5, z: 3.25, rotY: 1.5 };
  state.playerPos = { x: 5.5, z: 2.25, rotY: 0.4 };

  const storage = createMemoryStorage();
  saveGameState(state, storage);
  const reloaded = loadGameState(storage);
  const reloadedTycoon = ensureTycoonModeState(reloaded);

  assert.equal(reloadedTycoon.world1Stage1Completed, true);
  assert.equal(reloadedTycoon.world1CoronationShown, true);
  assert.equal(reloadedTycoon.world1MapBadgeDismissed, true);
  assert.equal(reloadedTycoon.activeWorldStage, 'stage2_market');
  assert.equal(reloadedTycoon.grandMarketVisited, true);
  assert.deepEqual(reloadedTycoon.stage2PlayerPos, { x: 4.5, z: 3.25, rotY: 1.5 });
  assert.equal(reloaded.playerPos.x, 5.5);
  assert.equal(reloaded.playerPos.z, 2.25);

  // 3. Corrupted save forcing stage2_market without completion falls back safely to stage1
  const badState = createInitialShopState();
  const badExt = ensureTycoonModeState(badState);
  badExt.world1Stage1Completed = false;
  badExt.activeWorldStage = 'stage2_market';
  ensureTycoonModeState(badState);
  assert.equal(badState.tycoon?.activeWorldStage, 'stage1');
});

test('Grand Market arena collision bounds and World Map terrain heights remain valid and finite', () => {
  // Clamp extreme coordinates inside Grand Market plaza
  const clamped = resolveGrandMarketObstacles(99, -99, 0.36);
  assert.ok(clamped.x <= 13.2 && clamped.x >= -13.2);
  assert.ok(clamped.z <= 10.6 && clamped.z >= -11.4);

  // Push cleanly outside central royal fountain
  const pushed = resolveGrandMarketObstacles(
    GRAND_MARKET_FOUNTAIN_CIRCLE.x + 0.2,
    GRAND_MARKET_FOUNTAIN_CIRCLE.z + 0.1,
    0.36,
  );
  const distFromFountain = Math.hypot(
    pushed.x - GRAND_MARKET_FOUNTAIN_CIRCLE.x,
    pushed.z - GRAND_MARKET_FOUNTAIN_CIRCLE.z,
  );
  assert.ok(
    distFromFountain >= GRAND_MARKET_FOUNTAIN_CIRCLE.radius + 0.35,
    `expected distance ${distFromFountain} outside fountain`,
  );

  // World Map terrain height across all biomes and stage pedestals
  for (const node of Object.values(WORLD_MAP_NODE_COORDS)) {
    const h = getWorldMapTerrainHeight(node.x, node.z);
    assert.ok(Number.isFinite(h), `terrain height at (${node.x}, ${node.z}) must be finite`);
  }
  for (const [x, z] of [
    [-25, 0],
    [-8, 1],
    [0, 0],
    [15, 2],
    [28, -5],
  ]) {
    const h = getWorldMapTerrainHeight(x, z);
    assert.ok(Number.isFinite(h));
  }
});
