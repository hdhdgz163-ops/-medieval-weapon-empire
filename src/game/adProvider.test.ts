import assert from 'node:assert/strict';
import test from 'node:test';
import {
  AD_PACING,
  canTriggerInterstitial,
  computeFreeCashAdReward,
  createDefaultAdState,
  formatBoostTimer,
  getRemainingSeconds,
} from './adProvider';

test('computeFreeCashAdReward scales smoothly with player level and built factories', () => {
  const early = computeFreeCashAdReward(1, 1);
  const mid = computeFreeCashAdReward(15, 3);
  const late = computeFreeCashAdReward(50, 6);
  assert.ok(early >= 250);
  assert.ok(mid > early);
  assert.ok(late > mid);
  assert.equal(early % 50, 0);
  assert.equal(late % 50, 0);
});

test('canTriggerInterstitial respects VIP No-Ads, grace window, and cooldown', () => {
  const sessionStart = 1_000_000;
  const base = createDefaultAdState();

  // Blocked inside initial grace window
  assert.equal(
    canTriggerInterstitial(base, sessionStart, sessionStart + (AD_PACING.interstitialInitialGraceSec - 5) * 1000),
    false,
  );

  // Allowed once initial grace passes
  const afterGrace = sessionStart + (AD_PACING.interstitialInitialGraceSec + 5) * 1000;
  assert.equal(canTriggerInterstitial(base, sessionStart, afterGrace), true);

  // Blocked during cooldown right after an interstitial
  const withRecent = { ...base, lastInterstitialAt: afterGrace };
  assert.equal(
    canTriggerInterstitial(withRecent, sessionStart, afterGrace + (AD_PACING.interstitialCooldownSec - 10) * 1000),
    false,
  );

  // Allowed after cooldown expires
  assert.equal(
    canTriggerInterstitial(withRecent, sessionStart, afterGrace + (AD_PACING.interstitialCooldownSec + 5) * 1000),
    true,
  );

  // Permanently skipped when VIP Remove Ads is owned
  const vip = { ...base, adsRemoved: true };
  assert.equal(canTriggerInterstitial(vip, sessionStart, afterGrace + 500_000), false);
});

test('getRemainingSeconds and formatBoostTimer format boost countdowns cleanly', () => {
  assert.equal(getRemainingSeconds(10_000, 15_000), 0);
  assert.equal(getRemainingSeconds(25_500, 10_000), 16);
  assert.equal(formatBoostTimer(180), '3:00');
  assert.equal(formatBoostTimer(65), '1:05');
  assert.equal(formatBoostTimer(0), '0:00');
});
