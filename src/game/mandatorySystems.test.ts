import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildScopeAssetTasks,
  CentralAssetLoader,
  evaluateLoadingGate,
  GRAND_MARKET_ESSENTIAL_ENV_GLBS,
  MIN_LOADING_SCREEN_MS,
  WORLD1_ESSENTIAL_CHARACTER_GLBS,
  WORLD_MAP_DESERT_PREVIEW_GLBS,
} from './assetLoadingSystem';
import { CHARACTER_GLB_FILE_PATHS } from './characterGlbLoader';
import {
  createInitialShopState,
  loadGameState,
  sanitizeLoadedState,
  saveGameState,
} from './economy';
import {
  buildOrUpgradeMarketFactory,
  checkGrandMarketGoToShopQuestArrival,
  createInitialGrandMarketWorldState,
  GRAND_MARKET_SHOP_BLUEPRINTS,
  GRAND_MARKET_STREET_SPAWN_LOCAL,
  GrandMarketIntroCinematic,
  MarketShopBlueprint,
  registerModularMarketShop,
  sellGrandMarketShopStock,
  shouldStartGrandMarketIntroCinematic,
  tickGrandMarketShops,
  unlockGrandMarketShop,
} from './grandMarketWorld';
import {
  ensureGrandMarketWorldState,
  ensureTycoonModeState,
  evaluateAndLatchStage1Completion,
  PLAYER_LEVEL_XP_TABLE,
  STAGE1_COMPLETION_TARGET_LEVEL,
} from './tycoon';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

// ============================================================================
// A. REAL CENTRAL ASSET LOADING SYSTEM + 7-SECOND MINIMUM + RETRY + SCOPING
// ============================================================================

test('A1: All referenced essential local GLB and texture files exist on disk under public/assets/aistudio', () => {
  const publicDir = path.resolve(process.cwd(), 'public');
  assert.ok(fs.existsSync(path.join(publicDir, 'assets/aistudio/Texture001.png')));
  assert.ok(fs.existsSync(path.join(publicDir, 'assets/aistudio/colormap.png')));

  for (const charId of WORLD1_ESSENTIAL_CHARACTER_GLBS) {
    const rel = CHARACTER_GLB_FILE_PATHS[charId].replace(/^\//, '');
    assert.ok(
      fs.existsSync(path.join(publicDir, rel)),
      `Missing essential character GLB on disk: ${rel}`,
    );
  }
  for (const glb of GRAND_MARKET_ESSENTIAL_ENV_GLBS) {
    assert.ok(
      fs.existsSync(path.join(publicDir, 'assets/aistudio', glb)),
      `Missing Grand Market GLB on disk: ${glb}`,
    );
  }
  for (const glb of WORLD_MAP_DESERT_PREVIEW_GLBS) {
    assert.ok(
      fs.existsSync(path.join(publicDir, 'assets/aistudio', glb)),
      `Missing World Map Desert preview GLB on disk: ${glb}`,
    );
  }
});

test('A2: CentralAssetLoader never marks an asset loaded when request starts; tracks real completion, 7s minimum floor, and waits beyond 7s if still loading', async () => {
  let resolveA!: (v: boolean) => void;
  let resolveB!: (v: boolean) => void;
  const pA = new Promise<boolean>((r) => {
    resolveA = r;
  });
  const pB = new Promise<boolean>((r) => {
    resolveB = r;
  });

  const loader = new CentralAssetLoader('world1_stage1', [
    { id: 'asset_a', labelAr: 'أصل أ', labelEn: 'Asset A', kind: 'glb', required: true, load: () => pA },
    { id: 'asset_b', labelAr: 'أصل ب', labelEn: 'Asset B', kind: 'texture', required: true, load: () => pB },
  ]);

  const loadPromise = loader.loadAll(2);
  // Immediately after starting, both requests are in-flight -> 0 loaded, NOT 100%!
  const midStart = loader.getSnapshot();
  assert.equal(midStart.loadedCount, 0);
  assert.equal(midStart.realProgress01, 0);
  assert.equal(midStart.allEssentialReady, false);

  // Even after 10 seconds, game MUST NOT enter while assets are still loading
  const gatePast7sStillLoading = evaluateLoadingGate({
    snapshot: midStart,
    elapsedMs: 10_000,
    minDurationMs: MIN_LOADING_SCREEN_MS,
  });
  assert.equal(gatePast7sStillLoading.canEnterGame, false);
  assert.equal(gatePast7sStillLoading.waitingForAssets, true);
  assert.equal(gatePast7sStillLoading.displayProgress01, 0);

  // Complete Asset A -> 50% real progress
  resolveA(true);
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 5));
  const halfSnap = loader.getSnapshot();
  assert.equal(halfSnap.loadedCount, 1);
  assert.equal(halfSnap.realPercent, 50);
  assert.equal(halfSnap.allEssentialReady, false);

  // Complete Asset B -> 100% real progress
  resolveB(true);
  const doneSnap = await loadPromise;
  assert.equal(doneSnap.loadedCount, 2);
  assert.equal(doneSnap.realPercent, 100);
  assert.equal(doneSnap.allEssentialReady, true);

  // At 3 seconds (< 7s minimum): still waits for 7s minimum floor
  assert.equal(MIN_LOADING_SCREEN_MS, 7000);
  const gateBefore7s = evaluateLoadingGate({
    snapshot: doneSnap,
    elapsedMs: 3000,
    minDurationMs: MIN_LOADING_SCREEN_MS,
  });
  assert.equal(gateBefore7s.canEnterGame, false);
  assert.equal(gateBefore7s.waitingForMinTime, true);

  // At 7 seconds with all assets ready -> allowed to enter game
  const gateAt7s = evaluateLoadingGate({
    snapshot: doneSnap,
    elapsedMs: 7000,
    minDurationMs: MIN_LOADING_SCREEN_MS,
  });
  assert.equal(gateAt7s.canEnterGame, true);
  assert.equal(gateAt7s.displayPercent, 100);
});

test('A3: Essential asset failure blocks game entry with error details and targeted Retry recovers cleanly', async () => {
  let attempts = 0;
  let resetCalled = 0;
  const loader = new CentralAssetLoader('world1_stage1', [
    {
      id: 'essential_ok',
      labelAr: 'خامة سليمة',
      labelEn: 'Good Texture',
      kind: 'texture',
      required: true,
      load: async () => true,
    },
    {
      id: 'essential_flaky',
      labelAr: 'مجسم الفارس',
      labelEn: 'Knight GLB',
      kind: 'glb',
      required: true,
      load: async () => {
        attempts += 1;
        return attempts >= 2;
      },
      resetOnRetry: () => {
        resetCalled += 1;
      },
    },
  ]);

  const failSnap = await loader.loadAll(2);
  assert.equal(failSnap.hasEssentialError, true);
  assert.equal(failSnap.allEssentialReady, false);
  assert.equal(failSnap.failedAssets.length, 1);
  assert.equal(failSnap.failedAssets[0].id, 'essential_flaky');

  const blockedGate = evaluateLoadingGate({
    snapshot: failSnap,
    elapsedMs: 9000,
    minDurationMs: MIN_LOADING_SCREEN_MS,
  });
  assert.equal(blockedGate.canEnterGame, false);
  assert.equal(blockedGate.hasError, true);

  // Retry failed essential asset -> succeeds without re-failing healthy asset
  const retrySnap = await loader.retryFailed(2);
  assert.equal(resetCalled, 1);
  assert.equal(retrySnap.hasEssentialError, false);
  assert.equal(retrySnap.allEssentialReady, true);
  assert.equal(retrySnap.requiredLoaded, 2);
});

test('A4: World 1 initial scope excludes World 2 Desert assets and Grand Market palace/buildings', () => {
  const world1Tasks = buildScopeAssetTasks('world1_stage1');
  const world1Ids = world1Tasks.map((t) => t.id);

  for (const desertGlb of WORLD_MAP_DESERT_PREVIEW_GLBS) {
    assert.equal(
      world1Ids.some((id) => id.includes(desertGlb)),
      false,
      `World 1 boot scope must NOT preload World 2 desert asset: ${desertGlb}`,
    );
  }
  assert.equal(
    world1Ids.some((id) => id.includes('fountain-round-detail.glb')),
    false,
    'World 1 boot scope must NOT preload Grand Market fountain',
  );

  // Grand Market scope includes Grand Market assets, still excludes Desert assets
  const gmTasks = buildScopeAssetTasks('grand_market');
  assert.ok(gmTasks.some((t) => t.id.includes('fountain-round-detail.glb')));
  assert.equal(
    gmTasks.some((t) => t.id.includes('cactus_tall.glb')),
    false,
    'Grand Market scope must NOT preload World 2 desert assets',
  );
});

// ============================================================================
// B. MODULAR GRAND MARKET WORLD ARCHITECTURE & STAGE 1 ECONOMY ISOLATION
// ============================================================================

test('B1: Grand Market Shop #1 starts unlocked with exactly 3 independent factories and clear entry/exit points', () => {
  const world = createInitialGrandMarketWorldState();
  const shop1 = world.shops.market_shop_1;
  assert.ok(shop1);
  assert.equal(shop1.id, 'market_shop_1');
  assert.equal(shop1.unlocked, true);

  const factoryIds = Object.keys(shop1.factories);
  assert.equal(factoryIds.length, 3, 'Shop #1 must start with exactly 3 factories');
  assert.equal(shop1.factories.gm_steel_greatsword.built, true);
  assert.equal(shop1.factories.gm_royal_crossbow.built, false);
  assert.equal(shop1.factories.gm_dragon_halberd.built, false);

  assert.ok(Number.isFinite(shop1.entryPoint.x) && Number.isFinite(shop1.entryPoint.z));
  assert.ok(Number.isFinite(shop1.exitPoint.x) && Number.isFinite(shop1.exitPoint.z));

  // Future modular shops exist in world registry as locked independent plots
  assert.equal(world.shops.market_shop_2.unlocked, false);
  assert.equal(world.shops.market_shop_3.unlocked, false);
});

test('B2: Grand Market Shop operations are strictly isolated from Stage 1 factories & inventory, and future shops can be added/unlocked without rebuilding the map', () => {
  const state = createInitialShopState();
  const ext = ensureTycoonModeState(state);
  state.gold = 50_000;
  state.inventory.woodenSword = 4;
  ext.factories!.woodenSword.built = true;
  ext.factories!.woodenSword.level = 2;

  const world = ensureGrandMarketWorldState(ext);

  // Build Factory #2 inside Shop #1 & produce + sell stock
  const buildRes = buildOrUpgradeMarketFactory(world, 'market_shop_1', 'gm_royal_crossbow', state);
  assert.equal(buildRes.ok, true);
  assert.equal(buildRes.action, 'built');
  assert.equal(world.shops.market_shop_1.factories.gm_royal_crossbow.built, true);

  // Tick Grand Market production (enough seconds for factory #1 and #2 to produce)
  let produced = 0;
  for (let i = 0; i < 12; i++) {
    produced += tickGrandMarketShops(world, 0.5);
  }
  assert.ok(produced > 0);
  const sale = sellGrandMarketShopStock(world, 'market_shop_1', state);
  assert.ok(sale.itemsSold > 0 && sale.revenue > 0);
  assert.equal(world.shops.market_shop_1.economy.totalRevenue, sale.revenue);

  // Stage 1 inventory & factory state remain 100% untouched!
  assert.equal(state.inventory.woodenSword, 4);
  assert.equal(ext.factories!.woodenSword.level, 2);
  assert.equal(ext.factories!.woodenSword.readyCount, 0);

  // Unlock existing modular future shop #2 without rebuilding map
  const unlock2 = unlockGrandMarketShop(world, 'market_shop_2', state);
  assert.equal(unlock2.ok, true);
  assert.equal(world.shops.market_shop_2.unlocked, true);
  assert.equal(world.shops.market_shop_1.economy.totalRevenue, sale.revenue);

  // Dynamically register a brand-new Shop #4 in the future without rebuilding map
  const futureShopBp: MarketShopBlueprint = {
    id: 'market_shop_4_alchemist',
    nameAr: 'معمل الإكسير الملكي',
    nameEn: 'Royal Elixir Atelier',
    subtitleAr: 'متجر مستقبلي إضافي',
    subtitleEn: 'Modular Expansion Shop',
    unlockedByDefault: false,
    unlockCost: 1000,
    plotPosition: { x: -7.4, z: 3.6 },
    rotY: Math.PI * 0.75,
    entryPoint: { x: -5.3, z: 2.2 },
    exitPoint: { x: -3.2, z: 1.4 },
    showcaseTarget: { x: -6.8, z: 3.2 },
    buildingGlb: 'building-sample-house-a.glb',
    factories: [],
  };
  registerModularMarketShop(world, futureShopBp);
  assert.ok(world.shops.market_shop_4_alchemist);
  assert.equal(world.shops.market_shop_4_alchemist.unlocked, false);

  const unlock4 = unlockGrandMarketShop(world, 'market_shop_4_alchemist', state, [futureShopBp]);
  assert.equal(unlock4.ok, true);
  assert.equal(world.shops.market_shop_4_alchemist.unlocked, true);
});

// ============================================================================
// C. ONE-TIME GRAND MARKET CINEMATIC INTRO + «اذهب إلى المتجر» QUEST
// ============================================================================

test('C1: Grand Market intro cinematic runs once on first entry, disables controls, pans to Shop #1, returns to player, activates «اذهب إلى المتجر», and never repeats', () => {
  const world = createInitialGrandMarketWorldState();
  assert.equal(shouldStartGrandMarketIntroCinematic(world), true);

  const cinematic = new GrandMarketIntroCinematic();
  const streetSpawn = { x: GRAND_MARKET_STREET_SPAWN_LOCAL.x, z: GRAND_MARKET_STREET_SPAWN_LOCAL.z };
  const shop1Showcase = GRAND_MARKET_SHOP_BLUEPRINTS[0].showcaseTarget;

  cinematic.start(streetSpawn, shop1Showcase);
  assert.equal(cinematic.isActive(), true);

  let sawPanToShop = false;
  let sawShowcase = false;
  let sawReturn = false;
  let finishedStep: ReturnType<GrandMarketIntroCinematic['step']> | null = null;

  for (let i = 0; i < 60; i++) {
    const res = cinematic.step(0.15, streetSpawn, world);
    if (res.phase === 'pan_to_shop1') {
      sawPanToShop = true;
      assert.equal(res.controlsDisabled, true);
    }
    if (res.phase === 'showcase_shop1') {
      sawShowcase = true;
      assert.equal(res.controlsDisabled, true);
      assert.ok(Math.abs(res.cameraTargetLocal.x - shop1Showcase.x) < 0.8);
    }
    if (res.phase === 'return_to_player') {
      sawReturn = true;
      assert.equal(res.controlsDisabled, true);
    }
    if (res.finishedNow) {
      finishedStep = res;
      break;
    }
  }

  assert.ok(sawPanToShop && sawShowcase && sawReturn, 'All cinematic phases must execute smoothly');
  assert.ok(finishedStep);
  assert.equal(finishedStep.active, false);
  assert.equal(finishedStep.controlsDisabled, false);
  assert.equal(world.introCinematicSeen, true);
  assert.equal(world.goToShopQuestActive, true);
  assert.equal(world.goToShopQuestCompleted, false);

  // Must NEVER repeat after first viewing
  assert.equal(shouldStartGrandMarketIntroCinematic(world), false);

  // Walking to Shop #1 entryPoint completes «اذهب إلى المتجر»
  const arrivedFar = checkGrandMarketGoToShopQuestArrival(world, 0, 6.2);
  assert.equal(arrivedFar, false);
  const arrivedAtShop1 = checkGrandMarketGoToShopQuestArrival(
    world,
    world.shops.market_shop_1.entryPoint.x,
    world.shops.market_shop_1.entryPoint.z,
  );
  assert.equal(arrivedAtShop1, true);
  assert.equal(world.goToShopQuestActive, false);
  assert.equal(world.goToShopQuestCompleted, true);
});

// ============================================================================
// E. SAVE COMPATIBILITY & MIGRATION (LEGACY + NEW GRAND MARKET FIELDS)
// ============================================================================

test('E1: Legacy saves migrate cleanly to include modular Grand Market without zeroing gold, upgrades, inventory, or Stage 1 progress', () => {
  const legacy = createInitialShopState();
  const legacyExt = ensureTycoonModeState(legacy);
  legacy.gold = 12_345;
  legacy.upgrades.craftSpeed = 2;
  legacyExt.playerXp = PLAYER_LEVEL_XP_TABLE[STAGE1_COMPLETION_TARGET_LEVEL];
  legacyExt.playerLevel = STAGE1_COMPLETION_TARGET_LEVEL;
  legacyExt.builtPads.factory_wooden_sword = true;
  legacyExt.builtPads.rack_wooden_sword = true;
  legacyExt.builtPads.factory_iron_sword = true;
  legacyExt.builtPads.rack_iron_sword = true;
  legacyExt.rackLevels!.ironSword = 2; // capacity 4
  legacy.inventory.woodenSword = 2;
  legacy.inventory.ironSword = 3;

  // Simulate old save without `grandMarket` property at all
  const rawLegacyJson = JSON.parse(JSON.stringify(legacy));
  delete rawLegacyJson.tycoon.grandMarket;

  const sanitized = sanitizeLoadedState(rawLegacyJson);
  const migratedExt = ensureTycoonModeState(sanitized);

  assert.equal(sanitized.gold, 12_345);
  assert.equal(sanitized.inventory.woodenSword, 2);
  assert.equal(sanitized.inventory.ironSword, 3);
  assert.equal(sanitized.upgrades.craftSpeed, 2);
  assert.equal(migratedExt.playerLevel, STAGE1_COMPLETION_TARGET_LEVEL);
  assert.equal(migratedExt.builtPads.factory_wooden_sword, true);
  assert.ok(migratedExt.grandMarket);
  assert.equal(migratedExt.grandMarket.introCinematicSeen, false);
  assert.equal(Object.keys(migratedExt.grandMarket.shops.market_shop_1.factories).length, 3);

  // Save/load round-trip preserves watched cinematic flag, shop progress, and unlocked modular shops
  migratedExt.world1Stage1Completed = true;
  evaluateAndLatchStage1Completion(migratedExt);
  migratedExt.grandMarket.introCinematicSeen = true;
  migratedExt.grandMarket.goToShopQuestCompleted = true;
  migratedExt.grandMarket.shops.market_shop_1.factories.gm_royal_crossbow.built = true;
  migratedExt.grandMarket.shops.market_shop_1.economy.totalRevenue = 4200;

  const storage = createMemoryStorage();
  saveGameState(sanitized, storage);
  const reloaded = loadGameState(storage);
  const reloadedExt = ensureTycoonModeState(reloaded);

  assert.equal(reloaded.gold, 12_345);
  assert.equal(reloadedExt.grandMarket?.introCinematicSeen, true);
  assert.equal(reloadedExt.grandMarket?.goToShopQuestCompleted, true);
  assert.equal(reloadedExt.grandMarket?.shops.market_shop_1.factories.gm_royal_crossbow.built, true);
  assert.equal(reloadedExt.grandMarket?.shops.market_shop_1.economy.totalRevenue, 4200);
});
