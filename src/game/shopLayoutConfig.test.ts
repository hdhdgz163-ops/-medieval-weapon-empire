import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOP_LAYOUT,
  SHOP_LAYOUT_VERSION,
  clampCameraTargetToShopBounds,
  getUnifiedCounterBayLayout,
  getUnifiedCounterForWeapon,
  getUnifiedCounterUnloadZoneAt,
  isPointInRectXZ,
  migrateSaveToUnifiedLayout,
} from './shopLayoutConfig';
import { createInitialShopState, loadGameState, saveGameState } from './economy';
import { ensureTycoonModeState, resetToEmptyTycoonShop } from './tycoon';
import { getShopObstacles } from './pathfinding';
import { TYCOON_WEAPON_ORDER } from './weaponCatalog';
import {
  DUAL_CONVEYOR_LANE_OFFSET_X,
  getDualConveyorPathPoint,
} from './tycoonHall2AndFactories';
import { computePopInBounce } from './factoryVfxSystem';

test('SHOP_LAYOUT single source of truth has non-overlapping compact factories and wide breathing aisle', () => {
  const factories = TYCOON_WEAPON_ORDER.map((wid) => SHOP_LAYOUT.factories[wid]);

  // All 6 factories sit along the same back wall with clear horizontal spacing
  for (let i = 0; i < factories.length; i++) {
    for (let j = i + 1; j < factories.length; j++) {
      const a = factories[i].obstacle;
      const b = factories[j].obstacle;
      const overlapX = a.minX < b.maxX && a.maxX > b.minX;
      assert.equal(overlapX, false, `Factories ${factories[i].weaponId} and ${factories[j].weaponId} must not overlap`);
    }
  }

  // Wide unobstructed breathing room between factory collection front and unified counter back
  const factoryFrontMaxZ = Math.max(...factories.map((f) => f.obstacle.maxZ));
  const counterBackZ = SHOP_LAYOUT.counters[1].bounds.minZ;
  const corridorWidth = counterBackZ - factoryFrontMaxZ;
  assert.ok(corridorWidth >= 4.0, `Expected wide breathing corridor >= 4.0m, got ${corridorWidth.toFixed(2)}m`);

  // Player spawn is cleanly inside Hall 1 breathing aisle and outside all counters
  assert.equal(
    isPointInRectXZ(SHOP_LAYOUT.playerSpawn.x, SHOP_LAYOUT.playerSpawn.z, SHOP_LAYOUT.counters[1].bounds, 0.4),
    false,
  );
});

test('Standalone Cashiers #1/#2 and 12 Distributed Display Racks (6 per Hall) have clean non-overlapping geometry + straight queues', () => {
  assert.equal(SHOP_LAYOUT.counters[1].bays.length, 6);
  assert.equal(SHOP_LAYOUT.counters[2].bays.length, 6);
  const allRacks = [
    ...SHOP_LAYOUT.counters[1].bays,
    ...SHOP_LAYOUT.counters[2].bays,
  ];
  assert.equal(allRacks.length, 12);

  // All 12 standalone display racks sit inside their hall's customer plaza and never overlap each other or cashiers
  for (let i = 0; i < allRacks.length; i++) {
    const rack = allRacks[i];
    const hallBounds = rack.counterId === 1 ? SHOP_LAYOUT.hall1 : SHOP_LAYOUT.hall2;
    assert.ok(
      rack.obstacle.minX >= hallBounds.minX + 0.05 && rack.obstacle.maxX <= hallBounds.maxX - 0.05,
      `Rack ${rack.padId} must lie cleanly inside Hall ${rack.counterId} X bounds`,
    );
    assert.ok(
      rack.obstacle.minZ > SHOP_LAYOUT.floorZones.dividerZ + 0.6 &&
        rack.obstacle.maxZ <= hallBounds.maxZ - 0.05,
      `Rack ${rack.padId} must sit inside the Customer Plaza Z bounds`,
    );

    if (rack.orientation === 'wall_east') {
      assert.ok(rack.standSpot.x < rack.obstacle.minX, `East-wall rack ${rack.padId} standSpot must face west into hall`);
    } else if (rack.orientation === 'wall_west') {
      assert.ok(rack.standSpot.x > rack.obstacle.maxX, `West-wall rack ${rack.padId} standSpot must face east into hall`);
    } else if (rack.orientation === 'wall_south') {
      assert.ok(rack.standSpot.z < rack.obstacle.minZ, `South-wall rack ${rack.padId} standSpot must face north into hall`);
    } else {
      assert.ok(rack.standSpot.z < rack.obstacle.minZ, `Center rack ${rack.padId} standSpot must be north of rack`);
      assert.ok(rack.customerFrontSpot.z > rack.obstacle.maxZ, `Center rack ${rack.padId} customerFrontSpot must be south of rack`);
    }

    for (let j = i + 1; j < allRacks.length; j++) {
      const other = allRacks[j];
      const overlapX = rack.obstacle.minX < other.obstacle.maxX && rack.obstacle.maxX > other.obstacle.minX;
      const overlapZ = rack.obstacle.minZ < other.obstacle.maxZ && rack.obstacle.maxZ > other.obstacle.minZ;
      assert.equal(overlapX && overlapZ, false, `Racks ${rack.padId} and ${other.padId} must not overlap`);
    }
  }

  // Compact entrance door sits completely inside Starter Wing (Hall 1) with clean margin beside golden divider
  assert.ok(
    SHOP_LAYOUT.entrance.openingMinX >= SHOP_LAYOUT.walls.dividingX + 0.8,
    'Main entrance door must keep a clear margin right of the golden divider line',
  );
  assert.ok(SHOP_LAYOUT.entrance.openingWidth <= 2.4, 'Main entrance door must be compact');

  // Straight queues directly in front of each standalone cashier
  for (const cid of [1, 2] as const) {
    const counter = SHOP_LAYOUT.counters[cid];
    assert.equal(counter.queueSlots.length, 5);
    for (let i = 0; i < counter.queueSlots.length; i++) {
      assert.equal(counter.queueSlots[i].x, counter.cashierX);
      assert.ok(counter.queueSlots[i].z > counter.bounds.maxZ);
      if (i > 0) {
        assert.ok(counter.queueSlots[i].z > counter.queueSlots[i - 1].z);
      }
    }
  }
});

test('Smart auto-unload detection triggers cleanly near Hall 1 and Hall 2 standalone racks', () => {
  const bay1 = getUnifiedCounterBayLayout('woodenSword', 1);
  assert.equal(getUnifiedCounterUnloadZoneAt(bay1.standSpot.x, bay1.standSpot.z), 1);

  const bay2 = getUnifiedCounterBayLayout('arcaneStaff', 1);
  assert.equal(getUnifiedCounterUnloadZoneAt(bay2.standSpot.x, bay2.standSpot.z), 2);

  // Far in factory back corridor must NOT trigger rack unload
  assert.equal(getUnifiedCounterUnloadZoneAt(SHOP_LAYOUT.playerSpawn.x, SHOP_LAYOUT.playerSpawn.z), null);
});

test('Fixed isometric camera clamps target cleanly inside active shop bounds', () => {
  const hall1Clamped = clampCameraTargetToShopBounds(50, -50, {
    hall2Open: false,
    armyDriveThruOpen: false,
  });
  assert.equal(hall1Clamped.x, SHOP_LAYOUT.camera.boundsHall1.maxX);
  assert.equal(hall1Clamped.z, SHOP_LAYOUT.camera.boundsHall1.minZ);

  const hall2Clamped = clampCameraTargetToShopBounds(50, 50, {
    hall2Open: true,
    armyDriveThruOpen: true,
  });
  assert.equal(hall2Clamped.x, SHOP_LAYOUT.camera.boundsHall2.maxX);
  assert.equal(hall2Clamped.z, SHOP_LAYOUT.camera.boundsHall2.maxZ);

  const armyLeftClamped = clampCameraTargetToShopBounds(-40, 0, {
    hall2Open: true,
    armyDriveThruOpen: true,
  });
  assert.equal(armyLeftClamped.x, SHOP_LAYOUT.camera.driveThruMinX);
});

test('Legacy save migration preserves all progress while resetting stale coordinates onto unified layout', () => {
  const state = createInitialShopState();
  const ext = ensureTycoonModeState(state);
  // Simulate a legacy v1 save from the old left-expanding layout
  delete state.layoutVersion;
  state.gold = 245_000;
  state.playerPos = { x: -24.5, z: -12.0 };
  ext.playerXp = 35_000;
  ext.builtPads.factory_wooden_sword = true;
  ext.builtPads.rack_wooden_sword = true;
  ext.builtPads.checkout_counter = true;
  ext.builtPads.hall_2_expansion = true;
  ext.builtPads.army_drive_thru = true;
  ext.employees[1].hired = true;
  ext.employees[7].hired = true;
  if (ext.armyDriveThru) {
    ext.armyDriveThru.bannerLevel = 3;
    ext.armyDriveThru.completedOrders = 28;
  }

  const migrated = migrateSaveToUnifiedLayout(state);
  assert.equal(migrated, true);
  assert.equal(state.layoutVersion, SHOP_LAYOUT_VERSION);
  assert.deepEqual(state.playerPos, {
    x: SHOP_LAYOUT.playerSpawn.x,
    z: SHOP_LAYOUT.playerSpawn.z,
    rotY: 0,
  });
  // Verify 100% of progress is intact
  assert.equal(state.gold, 245_000);
  assert.equal(ext.playerXp, 35_000);
  assert.equal(ext.builtPads.hall_2_expansion, true);
  assert.equal(ext.builtPads.army_drive_thru, true);
  assert.equal(ext.employees[1].hired, true);
  assert.equal(ext.employees[7].hired, true);
  assert.equal(ext.armyDriveThru?.bannerLevel, 3);
  assert.equal(ext.armyDriveThru?.completedOrders, 28);

  // Second run is a no-op
  assert.equal(migrateSaveToUnifiedLayout(state), false);
});

test('New Game / Reset and loadGameState both boot cleanly on unified layout with zero legacy rack obstacles', () => {
  const mem = new Map<string, string>();
  const storage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };

  const state = createInitialShopState();
  const ext = resetToEmptyTycoonShop(state);
  assert.equal(state.layoutVersion, SHOP_LAYOUT_VERSION);
  assert.equal(state.playerPos.x, SHOP_LAYOUT.playerSpawn.x);
  assert.equal(state.playerPos.z, SHOP_LAYOUT.playerSpawn.z);

  saveGameState(state, storage);
  const reloaded = loadGameState(storage);
  assert.equal(reloaded.layoutVersion, SHOP_LAYOUT_VERSION);

  const obstacles = getShopObstacles(false, 1, false, ext.builtPads);
  const ids = new Set(obstacles.map((o) => o.id));
  // Level 1 starts completely empty with ZERO pre-built display racks and HR Room doorway locked until unlocked
  assert.equal(ext.builtPads.rack_wooden_sword, false);
  assert.equal(ids.has('rack_wooden_sword'), false);
  assert.equal(ids.has('hr_door_locked'), true);
  assert.equal(ids.has('rack_swords'), false);
  assert.equal(ids.has('extra_rack_hall_1'), false);
  assert.equal(ids.has('extra_rack_hall_2'), false);
});

test('Hall 2 factories are ordered strictly Right-to-Left from Hall 1 divider toward Drive-Thru', () => {
  const spearX = SHOP_LAYOUT.factories.battleAxe.factoryX;
  const bowX = SHOP_LAYOUT.factories.royalBow.factoryX;
  const arcaneX = SHOP_LAYOUT.factories.arcaneStaff.factoryX;
  const dividerX = SHOP_LAYOUT.walls.dividingX;

  // All 3 sit inside Hall 2 (left of the divider at X = 4.0)
  assert.ok(spearX < dividerX, 'Spear Forge must sit inside Hall 2');
  assert.ok(bowX < dividerX, 'Bow Workshop must sit inside Hall 2');
  assert.ok(arcaneX < dividerX, 'Arcane Reactor must sit inside Hall 2');

  // Strict Right-to-Left order: Spear (right, closest to divider) > Bow (center) > Arcane (left, closest to Drive-Thru)
  assert.equal(spearX, 0.4);
  assert.equal(bowX, -3.6);
  assert.equal(arcaneX, -7.6);
  assert.ok(spearX > bowX && bowX > arcaneX, 'Expected battleAxe > royalBow > arcaneStaff');

  // Build pads & pickup spots automatically inherit the same Right-to-Left ordering
  assert.equal(SHOP_LAYOUT.factories.battleAxe.padPos.x, spearX);
  assert.equal(SHOP_LAYOUT.factories.royalBow.padPos.x, bowX);
  assert.equal(SHOP_LAYOUT.factories.arcaneStaff.padPos.x, arcaneX);

  // Hall 2 Primary & Secondary racks also run strictly Right-to-Left matching factories
  const h2SpearRack = getUnifiedCounterBayLayout('battleAxe', 1);
  const h2BowRack = getUnifiedCounterBayLayout('royalBow', 1);
  const h2StaffRack = getUnifiedCounterBayLayout('arcaneStaff', 1);
  assert.ok(h2SpearRack.x > h2BowRack.x && h2BowRack.x > h2StaffRack.x);

  const h2SpearRack2 = getUnifiedCounterBayLayout('battleAxe', 2);
  const h2BowRack2 = getUnifiedCounterBayLayout('royalBow', 2);
  const h2StaffRack2 = getUnifiedCounterBayLayout('arcaneStaff', 2);
  assert.ok(h2SpearRack2.x > h2BowRack2.x && h2BowRack2.x > h2StaffRack2.x);
});

test('Straight parallel Dual-Line conveyor path and elastic Pop-In Bounce math are accurate', () => {
  const fx = -7.6;
  const mz = -8.0;
  const cz = -5.7;

  const p1Start = getDualConveyorPathPoint(-1, 0, fx, mz, cz);
  const p1Mid = getDualConveyorPathPoint(-1, 0.5, fx, mz, cz);
  const p1End = getDualConveyorPathPoint(-1, 1, fx, mz, cz);
  const p2Mid = getDualConveyorPathPoint(1, 0.5, fx, mz, cz);

  // Strictly straight parallel lanes with zero U-wrap curvature
  assert.ok(Math.abs(p1Start.x - (fx - DUAL_CONVEYOR_LANE_OFFSET_X)) < 1e-6);
  assert.ok(Math.abs(p1Mid.x - p1Start.x) < 1e-6);
  assert.ok(Math.abs(p1End.x - p1Start.x) < 1e-6);
  assert.ok(Math.abs(p2Mid.x - (fx + DUAL_CONVEYOR_LANE_OFFSET_X)) < 1e-6);
  assert.equal(p1Mid.yaw, 0);
  assert.equal(p2Mid.yaw, 0);
  assert.ok(p1Start.z < p1Mid.z && p1Mid.z < p1End.z, 'Belt must move monotonically forward along +Z');

  // Elastic Pop-In Bounce overshoots cleanly mid-curve and settles to exact rest at t = 1
  const popStart = computePopInBounce(0);
  const popOvershoot = computePopInBounce(0.55);
  const popEnd = computePopInBounce(1);
  assert.ok(popStart.scale < 0.2, 'Pop-in must start tiny');
  assert.ok(popOvershoot.scale > 1.05, `Expected elastic overshoot > 1.05, got ${popOvershoot.scale}`);
  assert.equal(popEnd.scale, 1);
  assert.equal(popEnd.yLift, 0);
});
