import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeForgeFlickerIntensity,
  getTierLightingConfig,
  WORKSHOP_SHADOW_FRUSTUM,
} from './lightingRig';

test('getTierLightingConfig provides balanced, non-clipping presets across all 3 tiers', () => {
  const t1 = getTierLightingConfig(1);
  const t2 = getTierLightingConfig(2);
  const t3 = getTierLightingConfig(3);

  for (const cfg of [t1, t2, t3]) {
    assert.ok(cfg.exposure >= 0.98 && cfg.exposure <= 1.15, `tier ${cfg.tier} exposure safe`);
    assert.ok(cfg.key.intensity >= 1.8 && cfg.key.intensity <= 2.6);
    assert.ok(cfg.hemi.intensity >= 0.5 && cfg.hemi.intensity <= 1.05);
    // Physical inverse-square falloff (decay = 2) so hearth light attenuates naturally with distance
    assert.equal(cfg.forgeBay0.decay, 2.0);
    assert.equal(cfg.forgeBay1.decay, 2.0);
    assert.ok(cfg.forgeBay0.distance >= 6.0 && cfg.forgeBay0.distance <= 9.0);
  }

  // Iron workshop has strongest metallic reflection environment & active dual-bay forge lights
  assert.ok(t3.environmentIntensity > t2.environmentIntensity);
  assert.ok(t2.environmentIntensity > t1.environmentIntensity);
  assert.ok(t3.forgeBay0.baseIntensity > t2.forgeBay0.baseIntensity);
  assert.ok(t3.forgeBay1.baseIntensity > 0);
  assert.equal(t1.forgeBay1.baseIntensity, 0);
  assert.equal(t2.forgeBay1.baseIntensity, 0);
});

test('WORKSHOP_SHADOW_FRUSTUM covers the entire workshop hall, forge wing, and office cleanly', () => {
  const [tx, , tz] = WORKSHOP_SHADOW_FRUSTUM.target;
  const minX = tx + WORKSHOP_SHADOW_FRUSTUM.left;
  const maxX = tx + WORKSHOP_SHADOW_FRUSTUM.right;
  const minZ = tz + WORKSHOP_SHADOW_FRUSTUM.bottom;
  const maxZ = tz + WORKSHOP_SHADOW_FRUSTUM.top;

  assert.ok(minX <= -10.5 && maxX >= 12.0, `X span [${minX}, ${maxX}] covers shop + office`);
  assert.ok(minZ <= -10.5 && maxZ >= 9.0, `Z span [${minZ}, ${maxZ}] covers forge + entrance`);
  assert.ok(WORKSHOP_SHADOW_FRUSTUM.near >= 4 && WORKSHOP_SHADOW_FRUSTUM.far <= 90, 'tight shadow depth range');
  assert.ok(WORKSHOP_SHADOW_FRUSTUM.bias <= -0.0004 && WORKSHOP_SHADOW_FRUSTUM.normalBias >= 0.025);
});

test('computeForgeFlickerIntensity oscillates smoothly around base intensity without dipping too dark or spiking', () => {
  assert.equal(computeForgeFlickerIntensity(0, 1.5), 0);
  const base = 16.0;
  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < 120; i++) {
    const v = computeForgeFlickerIntensity(base, i * 0.08, 0.7);
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  assert.ok(minVal >= base * 0.82 && minVal < base, `minVal=${minVal}`);
  assert.ok(maxVal > base && maxVal <= base * 1.15, `maxVal=${maxVal}`);
});
