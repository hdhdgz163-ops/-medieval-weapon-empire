import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildLocalWorld1AssetUrl,
  computeCustomerHeightScale,
  CUSTOMER_GLTF_POOL,
  pickCustomerGltfName,
  shortenSpearVertexY,
  SPEAR_COLLAR_WORLD_Y,
  UNIFIED_STAFF_GLTF,
  WORLD1_ACCENT_FILES,
  WORLD1_WEAPON_FILES,
} from './world1AssetRegistry';

test('World 1 weapon mapping uses exact verified GitHub repository FBX models for all 6 Stage-1 weapons', () => {
  assert.equal(WORLD1_WEAPON_FILES.woodenSword.primary, 'Sword.fbx');
  assert.equal(WORLD1_WEAPON_FILES.ironSword.primary, 'Sword_big.fbx');
  assert.equal(WORLD1_WEAPON_FILES.knightShield.primary, 'Shield_Heater_2.fbx');
  assert.equal(WORLD1_WEAPON_FILES.battleAxe.primary, 'Spear.fbx');
  assert.equal(WORLD1_WEAPON_FILES.royalBow.primary, 'Bow_Golden.fbx');
  assert.equal(WORLD1_WEAPON_FILES.royalBow.secondary, 'Arrow_Golden.fbx');
  assert.equal(WORLD1_WEAPON_FILES.arcaneStaff.primary, 'Staff.fbx');

  assert.equal(WORLD1_ACCENT_FILES.crown, 'Crown.fbx');
  assert.equal(WORLD1_ACCENT_FILES.coin, 'Coin.fbx');
  assert.equal(WORLD1_ACCENT_FILES.playerBody, 'KnightCharacter.fbx');
  assert.equal(WORLD1_ACCENT_FILES.playerShoulders, 'ShoulderPads.fbx');
  assert.equal(WORLD1_ACCENT_FILES.playerHelmet, 'KnightHelmet.fbx');
});

test('shortenSpearVertexY shortens shaft below collar while preserving spearhead vertices 100% undistorted', () => {
  // Spearhead vertices (Y >= 565) stay completely unchanged
  assert.equal(shortenSpearVertexY(565), 565);
  assert.equal(shortenSpearVertexY(680), 680);
  assert.equal(shortenSpearVertexY(756), 756);

  // Shaft vertices (Y < 565) shorten proportionally toward collar
  const buttShortened = shortenSpearVertexY(-216);
  const originalShaftLen = SPEAR_COLLAR_WORLD_Y - -216;
  const shortenedShaftLen = SPEAR_COLLAR_WORLD_Y - buttShortened;
  assert.ok(shortenedShaftLen < originalShaftLen * 0.5, 'Shaft should be shortened cleanly');
  assert.ok(shortenedShaftLen > originalShaftLen * 0.35, 'Shaft should remain balanced, not stubby');
});

test('Staff uses 1 unified RPG GLTF and Customers randomly cycle the remaining 5 RPG GLTFs including Wizard.gltf', () => {
  assert.equal(UNIFIED_STAFF_GLTF, 'Monk.gltf');
  assert.equal(CUSTOMER_GLTF_POOL.length, 5);
  assert.ok(CUSTOMER_GLTF_POOL.includes('Wizard.gltf'));
  assert.equal(CUSTOMER_GLTF_POOL.includes(UNIFIED_STAFF_GLTF), false);

  const seen = new Set<string>();
  for (let i = 0; i < 10; i++) {
    seen.add(pickCustomerGltfName(i));
  }
  assert.equal(seen.size, 5);
});

test('Customer height diversity stays strictly within ±7% (0.93 to 1.07)', () => {
  assert.ok(Math.abs(computeCustomerHeightScale(0) - 0.93) < 1e-6);
  assert.ok(Math.abs(computeCustomerHeightScale(0.5) - 1.0) < 1e-6);
  assert.ok(Math.abs(computeCustomerHeightScale(1) - 1.07) < 1e-6);
});

test('buildLocalWorld1AssetUrl resolves local same-origin asset paths cleanly', () => {
  assert.equal(buildLocalWorld1AssetUrl('Sword_big.fbx'), '/Sword_big.fbx');
  assert.equal(buildLocalWorld1AssetUrl('/Ranger.gltf'), '/Ranger.gltf');
  assert.equal(buildLocalWorld1AssetUrl('models/My Sword.fbx'), '/models/My%20Sword.fbx');
});
