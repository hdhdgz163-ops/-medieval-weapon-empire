import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  detectNearbyZone,
  getShopObstacles,
  GRAND_MARKET_GATE_POS,
  GRAND_MARKET_GATE_STAND_SPOT,
  resolveCircleObstacles,
  ROYAL_PORTAL_ACTIVATION_CENTER,
  ROYAL_PORTAL_OBSTACLES,
} from './pathfinding';
import {
  computeRoyalPortalProximity,
  RoyalPortalTransitionController,
} from './royalPortalGate';
import { WORLD1_VILLAGE_HOUSES } from './villageModels';
import { createInitialShopState, sanitizeLoadedState } from './economy';
import { migrateSaveToUnifiedLayout, SHOP_LAYOUT } from './shopLayoutConfig';
import { claimStarterBonus, createInitialTycoonExtension } from './tycoon';

function rectsOverlap(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
): boolean {
  return a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
}

test('Royal Portal Gate is relocated to an independent eastern landmark clear of Shop #1 and Drive-Thru', () => {
  // Moved well away from old cramped spot (18.45, 10.35)
  const distFromOld = Math.hypot(GRAND_MARKET_GATE_POS.x - 18.45, GRAND_MARKET_GATE_POS.z - 10.35);
  assert.ok(distFromOld >= 5.0, `Expected gate relocated >= 5m away, got ${distFromOld.toFixed(2)}m`);

  // Clear east of Hall 1 right wall (X = 19.2)
  assert.ok(GRAND_MARKET_GATE_POS.x >= SHOP_LAYOUT.walls.rightX + 4.5);

  // Clear south of HR Room annex (Z <= 0.2)
  assert.ok(GRAND_MARKET_GATE_POS.z >= SHOP_LAYOUT.hrRoom.maxZ + 5.0);

  // Far east of Army Drive-Thru road (X = -14.2)
  assert.ok(GRAND_MARKET_GATE_POS.x - SHOP_LAYOUT.armyDriveThru.roadX >= 35);
});

test('Royal Portal Gate pillars and rear wall are solid while center portal passage is walkable', () => {
  const tycoon = createInitialTycoonExtension();
  const obstacles = getShopObstacles(false, 1, false, tycoon.builtPads);
  for (const portalBox of ROYAL_PORTAL_OBSTACLES) {
    assert.ok(
      obstacles.some((o) => o.id === portalBox.id),
      `Expected obstacle ${portalBox.id} in getShopObstacles`,
    );
  }

  const radius = 0.36;
  // Left pillar center (22.35, 6.8) must push player out
  const leftResolved = resolveCircleObstacles(22.35, 6.8, radius, false, 1, false, tycoon.builtPads);
  const leftPillar = ROYAL_PORTAL_OBSTACLES.find((o) => o.id === 'royal_portal_pillar_left')!;
  const stillInsideLeft =
    leftResolved.x > leftPillar.minX &&
    leftResolved.x < leftPillar.maxX &&
    leftResolved.z > leftPillar.minZ &&
    leftResolved.z < leftPillar.maxZ;
  assert.equal(stillInsideLeft, false, 'Player should not penetrate left portal pillar');

  // Right pillar center (26.45, 6.8) must push player out
  const rightResolved = resolveCircleObstacles(26.45, 6.8, radius, false, 1, false, tycoon.builtPads);
  const rightPillar = ROYAL_PORTAL_OBSTACLES.find((o) => o.id === 'royal_portal_pillar_right')!;
  const stillInsideRight =
    rightResolved.x > rightPillar.minX &&
    rightResolved.x < rightPillar.maxX &&
    rightResolved.z > rightPillar.minZ &&
    rightResolved.z < rightPillar.maxZ;
  assert.equal(stillInsideRight, false, 'Player should not penetrate right portal pillar');

  // Walking along exterior promenade from Shop #1 doorway to Royal Portal steps and center opening succeeds
  const promenadeStep = resolveCircleObstacles(
    GRAND_MARKET_GATE_STAND_SPOT.x,
    GRAND_MARKET_GATE_STAND_SPOT.z,
    radius,
    false,
    1,
    false,
    tycoon.builtPads,
  );
  assert.ok(Math.hypot(promenadeStep.x - GRAND_MARKET_GATE_STAND_SPOT.x, promenadeStep.z - GRAND_MARKET_GATE_STAND_SPOT.z) < 0.05);

  const centerWalk = resolveCircleObstacles(
    ROYAL_PORTAL_ACTIVATION_CENTER.x,
    ROYAL_PORTAL_ACTIVATION_CENTER.z,
    radius,
    false,
    1,
    false,
    tycoon.builtPads,
  );
  assert.ok(
    Math.hypot(centerWalk.x - ROYAL_PORTAL_ACTIVATION_CENTER.x, centerWalk.z - ROYAL_PORTAL_ACTIVATION_CENTER.z) < 0.05,
    'Center portal opening must remain freely walkable',
  );
});

test('detectNearbyZone and computeRoyalPortalProximity accurately track portal approach and core crossing', () => {
  const lockedZone = detectNearbyZone({
    playerX: GRAND_MARKET_GATE_STAND_SPOT.x,
    playerZ: GRAND_MARKET_GATE_STAND_SPOT.z,
    shopTier: 1,
    officeUnlocked: false,
    officeUnlockCost: 100,
    playerCarrying: null,
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
    tycoonMode: true,
    stage1Completed: false,
    activeWorldStage: 'stage1',
  });
  assert.equal(lockedZone?.zone, 'grand_market_gate');
  assert.equal(lockedZone?.enabled, false);

  const unlockedAtCore = detectNearbyZone({
    playerX: ROYAL_PORTAL_ACTIVATION_CENTER.x,
    playerZ: ROYAL_PORTAL_ACTIVATION_CENTER.z,
    shopTier: 1,
    officeUnlocked: false,
    officeUnlockCost: 100,
    playerCarrying: null,
    hasWaitingCustomer: false,
    totalReadyCount: 0,
    canAffordOffice: false,
    tycoonMode: true,
    stage1Completed: true,
    activeWorldStage: 'stage1',
  });
  assert.equal(unlockedAtCore?.zone, 'grand_market_gate');
  assert.equal(unlockedAtCore?.enabled, true);

  const far = computeRoyalPortalProximity(10, 0);
  assert.equal(far.proximity01, 0);
  assert.equal(far.crossedCore, false);

  const approaching = computeRoyalPortalProximity(GRAND_MARKET_GATE_STAND_SPOT.x, GRAND_MARKET_GATE_STAND_SPOT.z);
  assert.ok(approaching.proximity01 > 0.35 && approaching.proximity01 < 1);
  assert.equal(approaching.crossedCore, false);

  const crossing = computeRoyalPortalProximity(ROYAL_PORTAL_ACTIVATION_CENTER.x, ROYAL_PORTAL_ACTIVATION_CENTER.z);
  assert.ok(crossing.proximity01 >= 0.95);
  assert.equal(crossing.crossedCore, true);
});

test('RoyalPortalTransitionController prevents double-triggering, invokes apex once, and never locks permanently', () => {
  const ctrl = new RoyalPortalTransitionController(0.8, 2.0);
  let apexCalls = 0;

  assert.equal(ctrl.isActive(), false);
  assert.equal(ctrl.trigger(() => { apexCalls += 1; }), true);
  // Duplicate trigger while active must be ignored
  assert.equal(ctrl.trigger(() => { apexCalls += 1; }), false);
  assert.equal(ctrl.isActive(), true);

  // Mid-animation progress ramps smoothly
  const mid = ctrl.step(0.08);
  assert.equal(mid.phase, 'entering');
  assert.ok(mid.progress01 > 0 && mid.progress01 < 1);
  assert.ok(mid.surgeBoost01 > 0);
  assert.equal(apexCalls, 0);

  // Advance across enterDurationSec (capped 0.1s per step)
  for (let i = 0; i < 10; i++) {
    ctrl.step(0.1);
  }
  assert.equal(apexCalls, 1, 'Apex callback must fire exactly once');
  assert.equal(ctrl.getPhase(), 'handing_off');

  // Even if complete() is never called, safety release guarantees player is never stuck
  for (let i = 0; i < 25; i++) {
    ctrl.step(0.1);
  }
  assert.equal(ctrl.isActive(), false, 'Controller must auto-release after maxHandoffSec');
  assert.equal(apexCalls, 1);

  // Explicit complete() resets immediately too
  assert.equal(ctrl.trigger(() => { apexCalls += 1; }), true);
  ctrl.complete();
  assert.equal(ctrl.isActive(), false);
});

test('Save compatibility preserves player position in the Royal Portal Plaza without wiping progress', () => {
  const state = createInitialShopState();
  state.gold = 9420;
  state.playerPos = { x: GRAND_MARKET_GATE_STAND_SPOT.x, z: GRAND_MARKET_GATE_STAND_SPOT.z, rotY: 0 };
  (state as unknown as Record<string, unknown>).layoutVersion = SHOP_LAYOUT.version;

  const sanitized = sanitizeLoadedState(state);
  migrateSaveToUnifiedLayout(sanitized);

  assert.equal(sanitized.gold, 9420);
  assert.ok(Math.abs(sanitized.playerPos.x - GRAND_MARKET_GATE_STAND_SPOT.x) < 0.01);
  assert.ok(Math.abs(sanitized.playerPos.z - GRAND_MARKET_GATE_STAND_SPOT.z) < 0.01);
});

test('World 1 perimeter expansion adds 5 varied medieval houses with zero overlap against shop, roads, or portal plaza', () => {
  assert.ok(
    WORLD1_VILLAGE_HOUSES.length >= 4 && WORLD1_VILLAGE_HOUSES.length <= 6,
    `Expected 4-6 houses, got ${WORLD1_VILLAGE_HOUSES.length}`,
  );
  assert.equal(WORLD1_VILLAGE_HOUSES.length, 5);

  // Ensure visual variety (not 5 identical clones)
  const storySet = new Set(WORLD1_VILLAGE_HOUSES.map((h) => h.stories));
  const roofSet = new Set(WORLD1_VILLAGE_HOUSES.map((h) => h.roofTone));
  const heightSet = new Set(WORLD1_VILLAGE_HOUSES.map((h) => h.height));
  assert.ok(storySet.size >= 2, 'Houses should include both 1-story and 2-story silhouettes');
  assert.ok(roofSet.size >= 3, 'Houses should vary roof colors/materials');
  assert.ok(heightSet.size >= 4, 'Houses should vary heights');

  const protectedZones = [
    { name: 'Hall 1', minX: 3.5, maxX: 19.6, minZ: -10.6, maxZ: 8.8 },
    { name: 'Hall 2 Expansion', minX: -11.4, maxX: 4.0, minZ: -10.6, maxZ: 8.8 },
    { name: 'HR Room Annex', minX: 19.0, maxX: 23.8, minZ: -7.2, maxZ: 0.6 },
    { name: 'Army Drive-Thru', minX: -17.8, maxX: -11.0, minZ: -29.0, maxZ: 16.0 },
    { name: 'Main Village Street', minX: -20.0, maxX: 40.0, minZ: 11.2, maxZ: 15.8 },
    { name: 'Royal Portal Plaza', minX: 20.2, maxX: 28.6, minZ: 4.6, maxZ: 13.8 },
  ];

  for (const h of WORLD1_VILLAGE_HOUSES) {
    const halfSpan = Math.max(h.width, h.depth) * 0.5 + 0.5;
    const houseBox = {
      minX: h.x - halfSpan,
      maxX: h.x + halfSpan,
      minZ: h.z - halfSpan,
      maxZ: h.z + halfSpan,
    };
    for (const zone of protectedZones) {
      assert.equal(
        rectsOverlap(houseBox, zone),
        false,
        `House ${h.id} at (${h.x}, ${h.z}) overlaps protected zone ${zone.name}`,
      );
    }
  }
});

test('Top green +50 reward HUD pill is removed while Rewards button and rewards logic remain intact', () => {
  const hudSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/GameHud.tsx'),
    'utf8',
  );
  assert.equal(
    hudSrc.includes('hud-claim-starter-pill'),
    false,
    'Top green +50 reward pill must be completely removed from GameHud.tsx',
  );
  assert.equal(
    hudSrc.includes('open-rewards-modal-btn'),
    true,
    'Rewards side button must remain intact in GameHud.tsx',
  );
  assert.equal(
    hudSrc.includes("onOpenTycoonModal('starter_daily')"),
    true,
    'Rewards modal trigger must remain intact in GameHud.tsx',
  );

  // Underlying starter bonus logic still grants +50 gold properly
  const shopState = createInitialShopState();
  const goldBefore = shopState.gold;
  const tycoon = createInitialTycoonExtension();
  const reward = claimStarterBonus(shopState, tycoon);
  assert.equal(reward, 50);
  assert.equal(shopState.gold, goldBefore + 50);
  assert.equal(tycoon.starterBonusClaimed, true);
});
