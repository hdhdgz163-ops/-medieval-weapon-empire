import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_RACK_WEAPON_IDS,
  RACK_GLB_ASSETS,
  RACK_VISUAL_CONFIGS,
  computeRackAuraPulse,
  getRackGlbConfig,
  getRackSlotPositions,
  getRackTableScaleForLevel,
  getRackVisualConfig,
  isBrightGoldOrYellowHex,
  registerRackGlbAsset,
  resolveRackGlbUrl,
} from './racksSystem';
import { SHOP_LAYOUT } from './shopLayoutConfig';
import { TYCOON_WEAPON_ORDER } from './weaponCatalog';

test('RACK_VISUAL_CONFIGS defines all 6 weapon lines with strict Hall 1 modest vs Hall 2 obsidian/blue/violet progression and ZERO bright gold/yellow', () => {
  assert.deepEqual(ALL_RACK_WEAPON_IDS, TYCOON_WEAPON_ORDER);
  assert.equal(ALL_RACK_WEAPON_IDS.length, 6);

  const hall1Ids = ['woodenSword', 'ironSword', 'knightShield'] as const;
  const hall2Ids = ['battleAxe', 'royalBow', 'arcaneStaff'] as const;

  for (const wid of hall1Ids) {
    const cfg = getRackVisualConfig(wid);
    assert.equal(cfg.hall, 1);
    assert.equal(cfg.tierStyle, 'modest_workshop');
    assert.equal(cfg.palette.auraColor, null, `Hall 1 rack ${wid} must not have glowing aura`);
    assert.equal(cfg.palette.auraEmissive, null);
  }

  for (const wid of hall2Ids) {
    const cfg = getRackVisualConfig(wid);
    assert.equal(cfg.hall, 2);
    assert.equal(cfg.tierStyle, 'obsidian_arcane');
    assert.ok(cfg.palette.auraColor !== null, `Hall 2 rack ${wid} must have a subtle aura color`);
    assert.ok(cfg.palette.auraEmissive !== null, `Hall 2 rack ${wid} must have an emissive inlay tint`);
    // Obsidian tabletop must be dark cool slate/obsidian (not brown/gold)
    const topR = (cfg.palette.woodTop >> 16) & 0xff;
    const topB = cfg.palette.woodTop & 0xff;
    assert.ok(topR < 65 && topB > topR, `Hall 2 rack ${wid} tabletop must be dark obsidian-slate`);
  }

  // Verify ZERO exaggerated yellow/gold hex across every color channel of all 6 racks
  for (const wid of TYCOON_WEAPON_ORDER) {
    const pal = RACK_VISUAL_CONFIGS[wid].palette;
    const hexValues = [
      pal.woodTop,
      pal.woodFrame,
      pal.woodDark,
      pal.cloth,
      pal.clothBorder,
      pal.hardware,
      pal.pad,
      pal.accentTrim,
      ...(pal.auraColor !== null ? [pal.auraColor] : []),
      ...(pal.auraEmissive !== null ? [pal.auraEmissive] : []),
    ];
    for (const hex of hexValues) {
      assert.equal(
        isBrightGoldOrYellowHex(hex),
        false,
        `Rack ${wid} contains forbidden bright yellow/gold hex 0x${hex.toString(16)}`,
      );
    }
  }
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

  // Test runtime registration hook and clean restore
  registerRackGlbAsset('arcaneStaff', { glbPath: 'racks/arcane_rack.glb', scale: 1.05 });
  assert.equal(RACK_GLB_ASSETS.arcaneStaff.glbPath, 'racks/arcane_rack.glb');
  assert.equal(RACK_GLB_ASSETS.arcaneStaff.scale, 1.05);
  registerRackGlbAsset('arcaneStaff', { glbPath: null, scale: 1 });
  assert.equal(RACK_GLB_ASSETS.arcaneStaff.glbPath, null);
});

test('Rack slot spacing, level scaling, and Hall 2 subtle aura pulse stay cleanly bounded', () => {
  assert.equal(getRackSlotPositions(2).length, 2);
  assert.equal(getRackSlotPositions(4).length, 4);
  assert.equal(getRackSlotPositions(6).length, 6);

  const s1 = getRackTableScaleForLevel(1);
  const s2 = getRackTableScaleForLevel(2);
  const s3 = getRackTableScaleForLevel(3);
  assert.ok(s1.sx < s2.sx && s2.sx < s3.sx);
  assert.ok(s1.sz < s2.sz && s2.sz < s3.sz);

  // Aura pulse stays subtle & balanced (never glaring)
  for (let t = 0; t <= 10; t += 0.5) {
    const pulse = computeRackAuraPulse(t, 0.7);
    assert.ok(pulse.floorOpacity >= 0.22 && pulse.floorOpacity <= 0.4, `Floor aura opacity ${pulse.floorOpacity} must stay subtle`);
    assert.ok(pulse.inlayEmissive >= 0.45 && pulse.inlayEmissive <= 0.82, `Inlay emissive ${pulse.inlayEmissive} must stay balanced`);
    assert.ok(pulse.crystalEmissive >= 0.6 && pulse.crystalEmissive <= 1.0, `Crystal emissive ${pulse.crystalEmissive} must stay balanced`);
  }
});

test('Hall 2 Primary and Secondary racks align strictly Right-to-Left matching Hall 2 factories without touching Cashier #2 queue', () => {
  const hall2Bays = SHOP_LAYOUT.counters[2].bays;
  const pSpear = hall2Bays.find((b) => b.padId === 'rack_battle_axe')!;
  const pBow = hall2Bays.find((b) => b.padId === 'rack_royal_bow')!;
  const pStaff = hall2Bays.find((b) => b.padId === 'rack_arcane_staff')!;

  const sSpear = hall2Bays.find((b) => b.padId === 'rack_battle_axe_2')!;
  const sBow = hall2Bays.find((b) => b.padId === 'rack_royal_bow_2')!;
  const sStaff = hall2Bays.find((b) => b.padId === 'rack_arcane_staff_2')!;

  assert.ok(
    pSpear.x > pBow.x && pBow.x > pStaff.x,
    `Expected Hall 2 primary racks Right-to-Left (Spear ${pSpear.x} > Bow ${pBow.x} > Staff ${pStaff.x})`,
  );
  assert.ok(
    sSpear.x > sBow.x && sBow.x > sStaff.x,
    `Expected Hall 2 secondary racks Right-to-Left (Spear2 ${sSpear.x} > Bow2 ${sBow.x} > Staff2 ${sStaff.x})`,
  );

  // Confirm none of Hall 2's 6 racks obstruct Cashier #2 or its 5-slot customer queue
  const cashier2 = SHOP_LAYOUT.counters[2];
  for (const rack of hall2Bays) {
    for (const q of cashier2.queueSlots) {
      const overlapsQueue =
        q.x >= rack.obstacle.minX - 0.55 &&
        q.x <= rack.obstacle.maxX + 0.55 &&
        q.z >= rack.obstacle.minZ - 0.55 &&
        q.z <= rack.obstacle.maxZ + 0.55;
      assert.equal(
        overlapsQueue,
        false,
        `Hall 2 rack ${rack.padId} must not overlap Cashier #2 queue slot (${q.x}, ${q.z})`,
      );
    }
  }
});
