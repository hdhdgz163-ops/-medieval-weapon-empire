import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_RACK_WEAPON_IDS,
  HALL_1_ARCHITECTURE_PALETTE,
  HALL_2_ARCHITECTURE_PALETTE,
  RACK_EMBLEM_CONFIGS,
  RACK_GLB_ASSETS,
  RACK_VISUAL_CONFIGS,
  computeRackAuraPulse,
  getCrestStandardLocalCorner,
  getRackGlbConfig,
  getRackSlotPositions,
  getRackTableScaleForLevel,
  getRackVisualConfig,
  registerRackGlbAsset,
  resolveRackGlbUrl,
} from './racksSystem';
import {
  SHOP_LAYOUT,
  getAllStandaloneRackLayouts,
  getStandaloneRackLayoutsForWeapon,
} from './shopLayoutConfig';
import {
  TYCOON_BUILD_PADS,
  createInitialTycoonExtension,
  resolveRackSlotForInventoryIndex,
  resolveTargetRackSlotForCustomer,
  resolveTargetRackSlotForDeposit,
} from './tycoon';
import { TYCOON_WEAPON_ORDER } from './weaponCatalog';

test('Every factory has strictly 2 racks (6 in Hall 1 + 6 in Hall 2 = 12 total) with orientation-matched build pads', () => {
  assert.equal(SHOP_LAYOUT.counters[1].bays.length, 6);
  assert.equal(SHOP_LAYOUT.counters[2].bays.length, 6);
  assert.equal(getAllStandaloneRackLayouts().length, 12);

  for (const wid of TYCOON_WEAPON_ORDER) {
    const racks = getStandaloneRackLayoutsForWeapon(wid);
    assert.equal(racks.length, 2, `Factory ${wid} must have strictly 2 racks`);
    assert.deepEqual(
      racks.map((r) => r.rackSlot).sort(),
      [1, 2],
      `Factory ${wid} must own rackSlot 1 and rackSlot 2`,
    );

    for (const rack of racks) {
      const pad = TYCOON_BUILD_PADS[rack.padId];
      assert.ok(pad, `Missing TYCOON_BUILD_PADS entry for ${rack.padId}`);
      if (rack.orientation === 'wall_east' || rack.orientation === 'wall_west') {
        assert.ok(pad.depth > pad.width, `Vertical wall rack pad ${rack.padId} must have depth > width`);
      } else {
        assert.ok(pad.width > pad.depth, `Horizontal rack pad ${rack.padId} must have width > depth`);
      }
    }
  }
});

test('RACK_VISUAL_CONFIGS enforces unified architectural design per hall and unique emblems per factory', () => {
  assert.deepEqual(ALL_RACK_WEAPON_IDS, TYCOON_WEAPON_ORDER);
  assert.equal(ALL_RACK_WEAPON_IDS.length, 6);

  const hall1Ids = ['woodenSword', 'ironSword', 'knightShield'] as const;
  const hall2Ids = ['battleAxe', 'royalBow', 'arcaneStaff'] as const;

  for (const wid of hall1Ids) {
    const cfg = getRackVisualConfig(wid);
    assert.equal(cfg.hall, 1);
    assert.equal(cfg.tierStyle, 'hall1_workshop');
    assert.deepEqual(
      cfg.architecture,
      HALL_1_ARCHITECTURE_PALETTE,
      `Hall 1 rack ${wid} must share the unified Hall 1 workshop architecture palette`,
    );
    assert.equal(cfg.palette.auraColor, null, `Hall 1 rack ${wid} must not have glowing floor aura`);
    assert.equal(cfg.palette.auraEmissive, null);
  }

  for (const wid of hall2Ids) {
    const cfg = getRackVisualConfig(wid);
    assert.equal(cfg.hall, 2);
    assert.equal(cfg.tierStyle, 'hall2_royal');
    assert.deepEqual(
      cfg.architecture,
      HALL_2_ARCHITECTURE_PALETTE,
      `Hall 2 rack ${wid} must share the unified Hall 2 royal architecture palette`,
    );
    assert.ok(cfg.palette.auraColor !== null, `Hall 2 rack ${wid} must have a royal aura tint`);
    assert.ok(cfg.palette.auraEmissive !== null, `Hall 2 rack ${wid} must have an emissive inlay tint`);
  }

  // Hall 1 and Hall 2 architectural palettes must be visually distinct
  assert.notEqual(HALL_1_ARCHITECTURE_PALETTE.woodTop, HALL_2_ARCHITECTURE_PALETTE.woodTop);
  assert.notEqual(HALL_1_ARCHITECTURE_PALETTE.hardware, HALL_2_ARCHITECTURE_PALETTE.hardware);
  assert.notEqual(HALL_1_ARCHITECTURE_PALETTE.cloth, HALL_2_ARCHITECTURE_PALETTE.cloth);

  // Every factory must have a unique visual sigil and unique signature accent color
  const sigils = new Set(TYCOON_WEAPON_ORDER.map((w) => RACK_EMBLEM_CONFIGS[w].sigilKind));
  const accents = new Set(TYCOON_WEAPON_ORDER.map((w) => RACK_EMBLEM_CONFIGS[w].accentHex));
  assert.equal(sigils.size, 6, 'All 6 factories must have distinct 3D weapon sigils');
  assert.equal(accents.size, 6, 'All 6 factories must have distinct emblem accent colors');
});

test('RACK_GLB_ASSETS defaults to procedural fallback (null) and cleanly registers/resolves future .glb URLs', () => {
  for (const wid of TYCOON_WEAPON_ORDER) {
    assert.equal(getRackGlbConfig(wid).glbPath, null);
  }
  assert.equal(resolveRackGlbUrl(null), null);
  assert.equal(resolveRackGlbUrl('   '), null);

  const rawGithubUrl = resolveRackGlbUrl('racks/wooden_rack.glb');
  assert.ok(
    rawGithubUrl?.startsWith('https://raw.githubusercontent.com/') &&
      rawGithubUrl.endsWith('/racks/wooden_rack.glb'),
    `Expected GitHub raw URL, got ${rawGithubUrl}`,
  );
  assert.equal(
    resolveRackGlbUrl('https://cdn.example.com/custom_rack.glb'),
    'https://cdn.example.com/custom_rack.glb',
  );

  registerRackGlbAsset('arcaneStaff', { glbPath: 'racks/arcane_rack.glb', scale: 1.05 });
  assert.equal(RACK_GLB_ASSETS.arcaneStaff.glbPath, 'racks/arcane_rack.glb');
  assert.equal(RACK_GLB_ASSETS.arcaneStaff.scale, 1.05);
  registerRackGlbAsset('arcaneStaff', { glbPath: null, scale: 1 });
  assert.equal(RACK_GLB_ASSETS.arcaneStaff.glbPath, null);
});

test('Rack slot spacing, level scaling, crest corners, and Hall 2 subtle aura pulse stay cleanly bounded', () => {
  assert.equal(getRackSlotPositions(2).length, 2);
  assert.equal(getRackSlotPositions(4).length, 4);
  assert.equal(getRackSlotPositions(6).length, 6);

  const s1 = getRackTableScaleForLevel(1);
  const s2 = getRackTableScaleForLevel(2);
  const s3 = getRackTableScaleForLevel(3);
  assert.ok(s1.sx < s2.sx && s2.sx < s3.sx);
  assert.ok(s1.sz < s2.sz && s2.sz < s3.sz);

  // Verify every slot fits comfortably inside its tabletop at Lv.1, Lv.2, and Lv.3
  for (const [lv, cap] of [
    [1, 2],
    [2, 4],
    [3, 6],
  ] as const) {
    const scale = getRackTableScaleForLevel(lv);
    const halfX = 2.4 * scale.sx * 0.5;
    const halfZ = 1.08 * scale.sz * 0.5;
    for (const [sx, sz] of getRackSlotPositions(cap)) {
      assert.ok(
        Math.abs(sx) <= halfX - 0.35 && Math.abs(sz) <= halfZ - 0.25,
        `Lv.${lv} slot (${sx}, ${sz}) must sit well inside tabletop (${halfX.toFixed(2)} x ${halfZ.toFixed(2)})`,
      );
    }
    const corner = getCrestStandardLocalCorner('center', 2.4, 1.08, lv);
    assert.ok(Math.abs(corner.x) > 0.75 && Math.abs(corner.z) > 0.35);
  }

  for (let t = 0; t <= 10; t += 0.5) {
    const pulse = computeRackAuraPulse(t, 0.7);
    assert.ok(pulse.floorOpacity >= 0.2 && pulse.floorOpacity <= 0.4);
    assert.ok(pulse.inlayEmissive >= 0.45 && pulse.inlayEmissive <= 0.82);
    assert.ok(pulse.crystalEmissive >= 0.6 && pulse.crystalEmissive <= 1.0);
  }
});

test('All 12 racks maintain clean walkways without touching Cashier queues, Entrance Foyer, or each other at Lv.3', () => {
  const allRacks = getAllStandaloneRackLayouts();
  const hall2Bays = SHOP_LAYOUT.counters[2].bays;
  const pSpear = hall2Bays.find((b) => b.padId === 'rack_battle_axe')!;
  const pBow = hall2Bays.find((b) => b.padId === 'rack_royal_bow')!;
  const pStaff = hall2Bays.find((b) => b.padId === 'rack_arcane_staff')!;
  const sSpear = hall2Bays.find((b) => b.padId === 'rack_battle_axe_2')!;
  const sBow = hall2Bays.find((b) => b.padId === 'rack_royal_bow_2')!;
  const sStaff = hall2Bays.find((b) => b.padId === 'rack_arcane_staff_2')!;

  assert.ok(pSpear.x > pBow.x && pBow.x > pStaff.x);
  assert.ok(sSpear.x > sBow.x && sBow.x > sStaff.x);

  // Confirm ZERO overlap between any rack's obstacle / interaction spots and Cashier #1 / #2 queues
  for (const cid of [1, 2] as const) {
    const counter = SHOP_LAYOUT.counters[cid];
    for (const rack of counter.bays) {
      for (const q of counter.queueSlots) {
        const overlapsQueue =
          q.x >= rack.obstacle.minX - 0.8 &&
          q.x <= rack.obstacle.maxX + 0.8 &&
          q.z >= rack.obstacle.minZ - 0.8 &&
          q.z <= rack.obstacle.maxZ + 0.8;
        assert.equal(
          overlapsQueue,
          false,
          `Hall ${cid} rack ${rack.padId} is too close to Cashier #${cid} queue slot (${q.x}, ${q.z})`,
        );
        assert.ok(
          Math.hypot(rack.standSpot.x - q.x, rack.standSpot.z - q.z) >= 1.2,
          `Rack ${rack.padId} standSpot must stay >= 1.2m clear of Cashier #${cid} queue`,
        );
      }
    }
  }

  // Confirm generous spacing between every pair of racks (even at Lv.3 scale) and zero spot collisions
  for (let i = 0; i < allRacks.length; i++) {
    const a = allRacks[i];
    // Foyer clearance in Hall 1
    if (a.counterId === 1) {
      const distFoyer = Math.hypot(
        a.x - SHOP_LAYOUT.entrance.foyerInside.x,
        a.z - SHOP_LAYOUT.entrance.foyerInside.z,
      );
      assert.ok(distFoyer >= 2.2, `Hall 1 rack ${a.padId} must leave Entrance Foyer wide open`);
    }
    for (let j = i + 1; j < allRacks.length; j++) {
      const b = allRacks[j];
      const gapX = Math.max(a.obstacle.minX - b.obstacle.maxX, b.obstacle.minX - a.obstacle.maxX);
      const gapZ = Math.max(a.obstacle.minZ - b.obstacle.maxZ, b.obstacle.minZ - a.obstacle.maxZ);
      const clearance = Math.max(gapX, gapZ);
      assert.ok(
        clearance >= 1.0,
        `Racks ${a.padId} and ${b.padId} must maintain >= 1.0m walkway clearance (got ${clearance.toFixed(2)}m)`,
      );
      assert.ok(
        Math.hypot(a.customerFrontSpot.x - b.standSpot.x, a.customerFrontSpot.z - b.standSpot.z) >= 1.1,
        `Racks ${a.padId} customerFrontSpot and ${b.padId} standSpot must not crowd each other`,
      );
    }
  }
});

test('Dual-rack staff deposit and customer selection helpers route cleanly across Rack #1 and Rack #2', () => {
  const ext = createInitialTycoonExtension();
  ext.builtPads.rack_wooden_sword = true;
  ext.builtPads.rack_wooden_sword_2 = false;
  ext.rackLevels!.woodenSword = 2; // 4 per rack

  // Only Rack #1 built -> always targets slot 1
  assert.equal(resolveTargetRackSlotForDeposit(ext, 'woodenSword', 2, 0), 1);
  assert.equal(resolveTargetRackSlotForCustomer(ext, 'woodenSword', 2, 0.1), 1);

  // Build Rack #2 -> capacity becomes 8 (4 on Rack #1 + 4 on Rack #2)
  ext.builtPads.rack_wooden_sword_2 = true;

  // Deposit: routes to Rack #1 while inventory + incoming < 4, then overflow straight to Rack #2
  assert.equal(resolveTargetRackSlotForDeposit(ext, 'woodenSword', 2, 0), 1);
  assert.equal(resolveTargetRackSlotForDeposit(ext, 'woodenSword', 2, 2), 2);
  assert.equal(resolveTargetRackSlotForDeposit(ext, 'woodenSword', 4, 0), 2);

  // Inventory index mapping matches Rack #1 (0..3) and Rack #2 (4..7)
  assert.equal(resolveRackSlotForInventoryIndex(ext, 'woodenSword', 0), 1);
  assert.equal(resolveRackSlotForInventoryIndex(ext, 'woodenSword', 3), 1);
  assert.equal(resolveRackSlotForInventoryIndex(ext, 'woodenSword', 4), 2);
  assert.equal(resolveRackSlotForInventoryIndex(ext, 'woodenSword', 7), 2);

  // Customer: when inventory is 1..4 (only Rack #1 has visible weapons), always goes to Rack #1
  assert.equal(resolveTargetRackSlotForCustomer(ext, 'woodenSword', 3, 0.1), 1);
  // Once inventory > 4 (both racks visibly stocked), splits traffic across Rack #1 and Rack #2
  assert.equal(resolveTargetRackSlotForCustomer(ext, 'woodenSword', 6, 0.2), 2);
  assert.equal(resolveTargetRackSlotForCustomer(ext, 'woodenSword', 6, 0.8), 1);
});
