import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCustomerPersonalSpace,
  applyWorkerSeparationSteering,
  detectNearbyZone,
  FACTORY_WORKER_PICKUP_SLOTS,
  RACK_BROWSE_SLOTS,
  RACK_WORKER_DROP_SLOTS,
  WAYPOINTS,
  WORKER_IDLE_SLOTS,
} from './pathfinding';
import type { CustomerAgent } from './types';

function dist2D(a: { x: number; z: number }, b: { x: number; z: number }): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

test('Tycoon mode never triggers forge_pickup or order_collection near decorative barrels or hidden legacy benches', () => {
  const factoryCollectionSpot = { x: -5.4, z: -2.8 };
  const baseParams = {
    shopTier: 1 as const,
    officeUnlocked: false,
    officeUnlockCost: 300,
    playerCarrying: null,
    playerCarryingOrderId: null,
    hasWaitingCustomer: false,
    totalReadyCount: 4,
    canAffordOffice: true,
    blacksmithsUnlocked: [false, false, false] as [boolean, boolean, boolean],
    blacksmithUnlockCosts: [0, 350, 1200] as [number, number, number],
    gold: 1000,
    tycoonMode: true,
    factoryBuilt: true,
    factoryCollectionSpot,
    builtPads: {
      factory_wooden_sword: true,
      rack_wooden_sword: true,
      checkout_counter: true,
      hr_room: false,
    },
  };

  // Standing right next to the decorative barrels in the top-right corner
  assert.equal(
    detectNearbyZone({ ...baseParams, playerX: 6.4, playerZ: -7.1 }),
    null,
  );
  // Standing on the legacy hidden forge output pickup spot near the barrels
  assert.equal(
    detectNearbyZone({
      ...baseParams,
      playerX: WAYPOINTS.forgeOutputPickupSpot.x,
      playerZ: WAYPOINTS.forgeOutputPickupSpot.z,
    }),
    null,
  );
  // Standing on the legacy hidden order collection table
  assert.equal(
    detectNearbyZone({
      ...baseParams,
      playerX: WAYPOINTS.orderCollectionSpot.x,
      playerZ: WAYPOINTS.orderCollectionSpot.z,
    }),
    null,
  );
  // Standing right outside the Factory Collection Platform trigger radius (> 1.65m)
  assert.equal(
    detectNearbyZone({
      ...baseParams,
      playerX: factoryCollectionSpot.x + 2.1,
      playerZ: factoryCollectionSpot.z,
    }),
    null,
  );
  // Standing inside the actual Factory Collection Platform triggers forge_pickup
  const atFactory = detectNearbyZone({
    ...baseParams,
    playerX: factoryCollectionSpot.x + 0.3,
    playerZ: factoryCollectionSpot.z + 0.2,
  });
  assert.equal(atFactory?.zone, 'forge_pickup');

  // Factory not built yet or empty => no pickup trigger
  assert.equal(
    detectNearbyZone({
      ...baseParams,
      factoryBuilt: false,
      playerX: factoryCollectionSpot.x,
      playerZ: factoryCollectionSpot.z,
    }),
    null,
  );
  assert.equal(
    detectNearbyZone({
      ...baseParams,
      totalReadyCount: 0,
      playerX: factoryCollectionSpot.x,
      playerZ: factoryCollectionSpot.z,
    }),
    null,
  );
});

test('Dedicated employee standing slots have clean pairwise spacing and stay clear of customer browsing slots', () => {
  const slotGroups = [
    FACTORY_WORKER_PICKUP_SLOTS,
    RACK_WORKER_DROP_SLOTS,
    WORKER_IDLE_SLOTS,
  ];
  for (const group of slotGroups) {
    assert.equal(group.length, 4);
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const spacing = dist2D(group[i], group[j]);
        assert.ok(
          spacing >= 0.75,
          `Expected pairwise worker slot spacing >= 0.75, got ${spacing.toFixed(3)}`,
        );
      }
    }
  }

  for (const dropSlot of RACK_WORKER_DROP_SLOTS) {
    for (const browseSlot of RACK_BROWSE_SLOTS.swords) {
      const clearance = dist2D(dropSlot, browseSlot);
      assert.ok(
        clearance >= 0.8,
        `Expected rack worker drop slot clearance from customer browse slot >= 0.80, got ${clearance.toFixed(3)}`,
      );
    }
  }
});

test('Worker and customer separation steering pushes overlapping agents apart cleanly', () => {
  const workers = [
    { x: -5.4, z: -2.7 },
    { x: -5.38, z: -2.7 },
    { x: -5.36, z: -2.7 },
  ];
  for (let step = 0; step < 30; step++) {
    applyWorkerSeparationSteering(workers, 0.05, {
      playerPos: { x: 0, z: 0 },
      customerPositions: [],
      officeUnlocked: false,
      shopTier: 1,
      tycoonBuiltPads: {
        factory_wooden_sword: true,
        rack_wooden_sword: true,
        checkout_counter: true,
        hr_room: false,
      },
    });
  }
  for (let i = 0; i < workers.length; i++) {
    for (let j = i + 1; j < workers.length; j++) {
      const spacing = dist2D(workers[i], workers[j]);
      assert.ok(
        spacing >= 0.55,
        `Expected separated workers to be >= 0.55m apart, got ${spacing.toFixed(3)}`,
      );
    }
  }

  const customer: CustomerAgent = {
    id: 'cust-1',
    kind: 'regular',
    variant: 0,
    phase: 'browsing',
    targetWeapon: 'woodenSword',
    carryingWeapon: null,
    x: -3.9,
    z: 2.2,
    rotY: 0,
    walkCycle: 0,
    waypoints: [],
    queueSlot: -1,
    phaseTimer: 0,
    phaseDuration: 2,
    hasReservedCheckout: false,
    despawned: false,
  };
  const initialDist = dist2D(customer, { x: -4.05, z: 2.2 });
  for (let step = 0; step < 15; step++) {
    applyCustomerPersonalSpace([customer], 0.05, {
      workerPositions: [{ x: -4.05, z: 2.2 }],
      officeUnlocked: false,
      shopTier: 1,
    });
  }
  const finalDist = dist2D(customer, { x: -4.05, z: 2.2 });
  assert.ok(
    finalDist > initialDist + 0.25,
    `Expected customer to separate from adjacent worker (${initialDist.toFixed(2)} -> ${finalDist.toFixed(2)})`,
  );
});
