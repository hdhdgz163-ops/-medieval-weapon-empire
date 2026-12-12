import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  buildObstacleAwarePath,
  clampAgentCircleAgainstObstacles,
  CUSTOMER_WALK_SPEED,
  getShopObstacles,
  segmentIntersectsBox,
} from './pathfinding';
import {
  assignSmartEmployeeTask,
  ensureTycoonModeState,
  getWeaponFactoryInstance,
  pickBestTreasurerCashPile,
} from './tycoon';
import { createInitialShopState } from './economy';
import {
  alignWeaponMeshFlushOnSurface,
  configureCustomerHandWeaponPose,
  configureStackCarryWeaponPose,
  getWeaponShelfPresentation,
} from './world1AssetRegistry';
import { TYCOON_WEAPON_ORDER } from './weaponCatalog';
import { SHOP_LAYOUT } from './shopLayoutConfig';

test('buildObstacleAwarePath routes around racks and counters without cutting through them', () => {
  const obstacles = getShopObstacles(false, 1, false, {
    factory_wooden_sword: true,
    rack_wooden_sword: true,
    checkout_counter: true,
    factory_iron_sword: true,
    rack_iron_sword: true,
    factory_knight_shield: true,
    rack_knight_shield: true,
  });

  // Start south of Unified Counter #1 (customer side) and route behind it to Cashier #1 work spot
  const c1 = SHOP_LAYOUT.counters[1];
  const from = { x: c1.cashierX, z: c1.bounds.maxZ + 1.4 };
  const to = { ...c1.cashierStandSpot };
  const path = buildObstacleAwarePath(from, to, obstacles, {
    agentRadius: 0.34,
    hall2Open: false,
    officeUnlocked: false,
  });

  assert.ok(path.length >= 2, `Expected obstacle-avoiding detour around unified counter, got ${path.length} points`);
  const full = [from, ...path];
  const counterBox = obstacles.find((o) => o.id === 'unified_counter_1')!;
  assert.ok(counterBox, 'Expected unified_counter_1 obstacle');
  for (let i = 0; i < full.length - 1; i++) {
    assert.equal(
      segmentIntersectsBox(full[i], full[i + 1], counterBox, 0.12),
      false,
      `Segment ${i} (${full[i].x.toFixed(2)},${full[i].z.toFixed(2)}) -> (${full[i + 1].x.toFixed(2)},${full[i + 1].z.toFixed(2)}) cut through unified counter!`,
    );
  }
  const end = path[path.length - 1];
  assert.equal(end.x, to.x);
  assert.equal(end.z, to.z);

  // Cashier #1 standing spot must be completely clear of unified_counter_1 obstacle
  const clampedCashier = clampAgentCircleAgainstObstacles(to.x, to.z, 0.32, obstacles);
  assert.ok(
    Math.hypot(clampedCashier.x - to.x, clampedCashier.z - to.z) < 0.01,
    `Cashier #1 spot (${to.x}, ${to.z}) overlapped an obstacle -> pushed to (${clampedCashier.x}, ${clampedCashier.z})`,
  );
});

test('assignSmartEmployeeTask prevents factory/rack dogpiling via reservations and prioritizes waiting customers', () => {
  const state = createInitialShopState();
  const ext = ensureTycoonModeState(state);
  ext.builtPads.factory_wooden_sword = true;
  ext.builtPads.rack_wooden_sword = true;
  ext.builtPads.factory_iron_sword = true;
  ext.builtPads.rack_iron_sword = true;
  ext.builtPads.factory_knight_shield = true;
  ext.builtPads.rack_knight_shield = true;

  getWeaponFactoryInstance(ext, 'woodenSword').built = true;
  getWeaponFactoryInstance(ext, 'woodenSword').readyCount = 1;
  getWeaponFactoryInstance(ext, 'ironSword').built = true;
  getWeaponFactoryInstance(ext, 'ironSword').readyCount = 3;
  getWeaponFactoryInstance(ext, 'knightShield').built = true;
  getWeaponFactoryInstance(ext, 'knightShield').readyCount = 3;

  state.inventory.woodenSword = 0;
  state.inventory.ironSword = 0;
  state.inventory.knightShield = 0;

  // 1. If a customer is waiting at Wooden Sword rack, it wins top priority over higher-tier Iron Sword / Shield
  const urgentTask = assignSmartEmployeeTask(state, ext, [], 4, {}, {
    waitingCustomerCounts: { woodenSword: 2 },
  });
  assert.equal(urgentTask.action, 'pickup');
  assert.equal(urgentTask.weaponId, 'woodenSword');

  // 2. Once worker #1 reserves Wooden Sword (readyCount=1, claimed=1), worker #2 MUST NOT dogpile woodenSword!
  const secondTask = assignSmartEmployeeTask(state, ext, [], 4, { woodenSword: 1 }, {
    waitingCustomerCounts: { woodenSword: 2 },
  });
  assert.equal(secondTask.action, 'pickup');
  assert.notEqual(secondTask.weaponId, 'woodenSword');

  // 3. If incoming deliveries already cover a rack's full deficit (cap=2, onRack=0, reserved=2), workers skip it
  state.inventory.ironSword = 0;
  state.inventory.woodenSword = 4;
  state.inventory.knightShield = 4;
  const coveredTask = assignSmartEmployeeTask(state, ext, [], 2, {}, {
    reservedRackDeliveries: { ironSword: 2 },
  });
  assert.equal(coveredTask.action, 'idle');
});

test('pickBestTreasurerCashPile prioritizes largest gold pile and prevents oscillation', () => {
  const piles = [
    { id: 1 as const, gold: 45, x: 5.5, z: 4.0 },
    { id: 2 as const, gold: 420, x: -18.0, z: 5.0 },
    { id: 3 as const, gold: 180, x: -33.5, z: -0.5 },
  ];

  // Even standing right next to pile #1, Treasurer prioritizes the largest gold pile (#2 with 420g)
  const chosen = pickBestTreasurerCashPile(piles, 6.85, -1.65, null);
  assert.equal(chosen, 2);

  // When two piles are close in gold, stickiness keeps the current target so Treasurer does not oscillate
  const nearTie = [
    { id: 1 as const, gold: 100, x: 5.5, z: 4.0 },
    { id: 2 as const, gold: 105, x: -18.0, z: 5.0 },
  ];
  assert.equal(pickBestTreasurerCashPile(nearTie, 0, 0, 1), 1);

  // Empty piles return null
  assert.equal(
    pickBestTreasurerCashPile(
      [
        { id: 1, gold: 0, x: 0, z: 0 },
        { id: 2, gold: 0, x: 1, z: 1 },
      ],
      0,
      0,
      null,
    ),
    null,
  );
});

test('alignWeaponMeshFlushOnSurface elevates rotated shelf weapons so min.y sits cleanly at surfaceLocalY', () => {
  for (const wid of TYCOON_WEAPON_ORDER) {
    const parent = new THREE.Group();
    const container = new THREE.Group();
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.0, 0.12),
      new THREE.MeshBasicMaterial(),
    );
    container.add(boxMesh);

    const pres = getWeaponShelfPresentation(wid);
    container.scale.setScalar(pres.scale);
    container.rotation.set(pres.rotX, pres.rotY, pres.rotZ);
    parent.add(container);

    alignWeaponMeshFlushOnSurface(container, 0.016);
    parent.updateMatrixWorld(true);
    const measured = new THREE.Box3().setFromObject(container);
    assert.ok(
      Math.abs(measured.min.y - 0.016) < 0.005,
      `Weapon ${wid} bottom (${measured.min.y.toFixed(4)}) did not align flush to surfaceLocalY=0.016`,
    );

    // Also verify carry & customer hand pose helpers leave finite transforms
    const carryWrap = new THREE.Group();
    configureStackCarryWeaponPose(wid, carryWrap, 2);
    assert.ok(Number.isFinite(carryWrap.position.y) && carryWrap.position.y > 0.2);

    const handWrap = new THREE.Group();
    configureCustomerHandWeaponPose(wid, handWrap);
    assert.ok(handWrap.scale.x > 0.5 && Number.isFinite(handWrap.rotation.x));
  }
});

test('CUSTOMER_WALK_SPEED matches base delivery staff speed and customer A* routes clear all racks & counters across Hall 1 and Hall 2', () => {
  assert.equal(CUSTOMER_WALK_SPEED, 2.45);

  const obstacles = getShopObstacles(false, 1, false, {
    factory_wooden_sword: true,
    rack_wooden_sword: true,
    checkout_counter: true,
    factory_iron_sword: true,
    rack_iron_sword: true,
    factory_knight_shield: true,
    rack_knight_shield: true,
    extra_rack_hall_1: true,
    hall_2_expansion: true,
    checkout_counter_2: true,
    factory_battle_axe: true,
    rack_battle_axe: true,
    factory_royal_bow: true,
    rack_royal_bow: true,
    factory_arcane_staff: true,
    rack_arcane_staff: true,
    extra_rack_hall_2: true,
    army_drive_thru: true,
  });

  const customerRoutes: Array<{ label: string; from: { x: number; z: number }; to: { x: number; z: number } }> = [
    {
      label: 'foyer -> woodenSword rack',
      from: { ...SHOP_LAYOUT.entrance.foyerInside },
      to: { ...SHOP_LAYOUT.counters[1].bays[0].customerFrontSpot },
    },
    {
      label: 'ironSword rack -> checkout 1',
      from: { ...SHOP_LAYOUT.counters[1].bays[1].customerFrontSpot },
      to: { ...SHOP_LAYOUT.counters[1].queueSlots[0] },
    },
    {
      label: 'foyer -> Hall 2 battleAxe rack',
      from: { ...SHOP_LAYOUT.entrance.foyerInside },
      to: { ...SHOP_LAYOUT.counters[2].bays[0].customerFrontSpot },
    },
    {
      label: 'Hall 2 arcaneStaff rack -> checkout 2',
      from: { ...SHOP_LAYOUT.counters[2].bays[2].customerFrontSpot },
      to: { ...SHOP_LAYOUT.counters[2].queueSlots[0] },
    },
    {
      label: 'checkout 1 -> foyer exit',
      from: { ...SHOP_LAYOUT.counters[1].queueSlots[0] },
      to: { ...SHOP_LAYOUT.entrance.foyerInside },
    },
  ];

  for (const route of customerRoutes) {
    const waypoints = buildObstacleAwarePath(route.from, route.to, obstacles, {
      agentRadius: 0.4,
      hall2Open: true,
      officeUnlocked: false,
    });
    assert.ok(waypoints.length >= 1, `Expected valid waypoints for ${route.label}`);
    const full = [route.from, ...waypoints];
    for (let i = 0; i < full.length - 1; i++) {
      for (const box of obstacles) {
        assert.equal(
          segmentIntersectsBox(full[i], full[i + 1], box, 0.14),
          false,
          `Customer route "${route.label}" segment ${i} cut through obstacle "${box.id}"`,
        );
      }
    }
  }
});

test('configureStackCarryWeaponPose keeps every carried weapon strictly centered at x=0, z=0 on the back spine', () => {
  for (const wid of TYCOON_WEAPON_ORDER) {
    for (let idx = 0; idx < 12; idx++) {
      const wrap = new THREE.Group();
      configureStackCarryWeaponPose(wid, wrap, idx);
      assert.equal(wrap.position.x, 0, `${wid} stack[${idx}] drifted off X=0 center`);
      assert.equal(wrap.position.z, 0, `${wid} stack[${idx}] drifted off Z=0 center`);
      if (idx > 0) {
        const prev = new THREE.Group();
        configureStackCarryWeaponPose(wid, prev, idx - 1);
        assert.ok(wrap.position.y > prev.position.y, `${wid} stack[${idx}] must stack upward`);
      }
    }
  }
});

