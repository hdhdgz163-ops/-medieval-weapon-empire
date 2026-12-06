import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALL_CHARACTER_GLB_IDS,
  CHARACTER_GLB_FILE_PATHS,
  CHARACTER_UNIFIED_TEXTURE_PATH,
  CharacterGlbId,
  computeNormalizedCharacterPlacement,
  getBlacksmithGlbId,
  getStaffRoleGlbId,
  pickRegularCustomerGlbId,
  pickSpecialCustomerGlbId,
  PLAYER_CHARACTER_GLB_ID,
  REGULAR_CUSTOMER_GLB_POOL,
  SHOP_FLOOR_SURFACE_Y,
  UNIFIED_REGULAR_GLB_SCALE,
  UNIFIED_VIP_KING_GLB_SCALE,
  VIP_CUSTOMER_GLB_ID,
} from './characterGlbLoader';
import { createInitialShopState } from './economy';
import {
  completeGoldenCheckout,
  getGoldenTenXPrice,
  GOLDEN_PRICE_MULTIPLIER,
  shouldSpawnGoldenCustomer,
} from './orders';

test('All 8 character GLB files and unified Texture001.png exist in public/assets/aistudio', () => {
  assert.equal(ALL_CHARACTER_GLB_IDS.length, 8);

  for (const id of ALL_CHARACTER_GLB_IDS) {
    const relUrl = CHARACTER_GLB_FILE_PATHS[id];
    const diskPath = path.join(process.cwd(), 'public', relUrl);
    assert.ok(fs.existsSync(diskPath), `Expected GLB file to exist at ${diskPath}`);
    const stat = fs.statSync(diskPath);
    assert.ok(stat.size > 10_000, `Expected non-empty GLB binary for ${id}`);
  }

  const textureDiskPath = path.join(process.cwd(), 'public', CHARACTER_UNIFIED_TEXTURE_PATH);
  assert.ok(fs.existsSync(textureDiskPath), `Expected Texture001.png at ${textureDiskPath}`);
  assert.ok(fs.statSync(textureDiskPath).size > 10_000);
});

test('Regular customer pool diversifies across 5 real GLBs while King (VIP), KnightCaptain (Player), and Scout (Staff) are strictly exclusive', () => {
  assert.equal(VIP_CUSTOMER_GLB_ID, 'King');
  assert.equal(REGULAR_CUSTOMER_GLB_POOL.includes('King'), false);
  assert.equal(REGULAR_CUSTOMER_GLB_POOL.includes('KnightCaptain'), false);
  assert.equal(REGULAR_CUSTOMER_GLB_POOL.includes('Scout'), false);
  assert.equal(REGULAR_CUSTOMER_GLB_POOL.length, 5);

  const pickedSet = new Set<CharacterGlbId>();
  for (let i = 0; i < 5; i++) {
    pickedSet.add(pickRegularCustomerGlbId(i));
  }
  assert.equal(pickedSet.size, 5);
  for (const expected of [
    'Footman',
    'Archer',
    'HeavyWarrior',
    'Priestess',
    'Peasant',
  ] as const) {
    assert.ok(pickedSet.has(expected), `Expected regular customer pool to include ${expected}`);
  }

  assert.equal(pickSpecialCustomerGlbId('warrior'), 'HeavyWarrior');
  assert.equal(pickSpecialCustomerGlbId('traveler'), 'Archer');
  assert.equal(pickSpecialCustomerGlbId('merchant'), 'Priestess');
});

test('Staff, player, and blacksmith 3D GLB assignments keep KnightCaptain strictly exclusive to the Player', () => {
  assert.equal(getBlacksmithGlbId(0), 'HeavyWarrior', 'Blacksmith #1 must use HeavyWarrior.glb');
  assert.equal(getBlacksmithGlbId(1), 'Footman', 'Blacksmith #2 must not reuse Player KnightCaptain');
  assert.equal(getBlacksmithGlbId(2), 'Peasant', 'Blacksmith #3 must use Peasant.glb');
  assert.equal(getStaffRoleGlbId('stocker'), 'Scout', 'Delivery stocker must use Scout.glb');
  assert.equal(getStaffRoleGlbId('producer'), 'Scout', 'Delivery worker must share unified Scout.glb');
  assert.equal(getStaffRoleGlbId('cashier'), 'Footman');
  assert.equal(PLAYER_CHARACTER_GLB_ID, 'KnightCaptain');
});

test('Unified character scale and floor grounding keep feet flush on the shop floor without floating or sinking', () => {
  for (const id of ALL_CHARACTER_GLB_IDS) {
    const placement = computeNormalizedCharacterPlacement(id, SHOP_FLOOR_SURFACE_Y);
    if (id === 'King') {
      assert.equal(placement.scale, UNIFIED_VIP_KING_GLB_SCALE);
    } else {
      assert.equal(placement.scale, UNIFIED_REGULAR_GLB_SCALE);
    }
    assert.ok(
      placement.positionY >= SHOP_FLOOR_SURFACE_Y &&
        placement.positionY <= SHOP_FLOOR_SURFACE_Y + 0.02,
      `Expected grounded Y placement for ${id}, got ${placement.positionY}`,
    );
  }

  const playerPlacement = computeNormalizedCharacterPlacement(
    PLAYER_CHARACTER_GLB_ID,
    SHOP_FLOOR_SURFACE_Y,
    1.12,
  );
  assert.ok(playerPlacement.scale > UNIFIED_REGULAR_GLB_SCALE * 1.11);
});

test('King VIP customer rarity and 10x weapon price payout work end-to-end', () => {
  const state = createInitialShopState();
  state.regularSinceGolden = 1;
  assert.equal(
    shouldSpawnGoldenCustomer(state, false, 0.05),
    false,
    'VIP King should not spawn before minimum regular customer cooldown',
  );

  state.regularSinceGolden = 4;
  assert.equal(
    shouldSpawnGoldenCustomer(state, false, 0.1),
    true,
    'VIP King should spawn when cooldown is met and roll succeeds',
  );

  assert.equal(GOLDEN_PRICE_MULTIPLIER, 10);
  const expectedTenX = getGoldenTenXPrice('woodenSword', state);
  const startGold = state.gold;
  const res = completeGoldenCheckout(state, 'king_vip_tx_1', 'woodenSword', 'golden_10x');
  assert.equal(res.ok, true);
  assert.equal(res.payout, expectedTenX);
  assert.equal(state.gold, startGold + expectedTenX);
});
