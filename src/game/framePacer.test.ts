import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFramePacer,
  DEFAULT_TARGET_FPS,
  estimateDisplayRefreshHz,
  expSmoothingFactor,
  sanitizeTargetFps,
  TARGET_FPS_OPTIONS,
} from './framePacer';

test('sanitizeTargetFps accepts only 30, 60, 90, 120 and falls back to 60', () => {
  assert.deepEqual([...TARGET_FPS_OPTIONS], [30, 60, 90, 120]);
  assert.equal(DEFAULT_TARGET_FPS, 60);
  assert.equal(sanitizeTargetFps(30), 30);
  assert.equal(sanitizeTargetFps(60), 60);
  assert.equal(sanitizeTargetFps(90), 90);
  assert.equal(sanitizeTargetFps(120), 120);
  assert.equal(sanitizeTargetFps(45), 60);
  assert.equal(sanitizeTargetFps(240), 60);
  assert.equal(sanitizeTargetFps('90'), 60);
  assert.equal(sanitizeTargetFps(null), 60);
});

test('estimateDisplayRefreshHz detects 60Hz, 90Hz, 120Hz, and 144Hz displays cleanly while ignoring pauses', () => {
  const makeDeltas = (hz: number, count = 20) =>
    Array.from({ length: count }, (_, i) => 1000 / hz + (i % 2 === 0 ? 0.15 : -0.15));

  assert.equal(estimateDisplayRefreshHz(makeDeltas(60)), 60);
  assert.equal(estimateDisplayRefreshHz(makeDeltas(90)), 90);
  assert.equal(estimateDisplayRefreshHz(makeDeltas(120)), 120);
  assert.equal(estimateDisplayRefreshHz(makeDeltas(144)), 144);

  // Outliers (tab-switch pauses, 0ms duplicates) do not skew detection
  const noisy120 = [500, 0.5, ...makeDeltas(120, 16), 180, 900];
  assert.equal(estimateDisplayRefreshHz(noisy120), 120);

  // Insufficient samples default safely to 60Hz
  assert.equal(estimateDisplayRefreshHz([8.33, 8.33, 8.33]), 60);
});

test('FramePacer paces 30 FPS accurately on 60Hz and 120Hz displays without beat-skipping', () => {
  // 30 FPS on 60Hz display -> should render ~30 frames in 1 second
  const pacer60 = createFramePacer(30);
  pacer60.setDisplayRefreshHz(60);
  let rendered60 = 0;
  for (let i = 0; i < 60; i++) {
    if (pacer60.shouldRender(i * (1000 / 60))) rendered60++;
  }
  assert.equal(rendered60, 30);

  // 30 FPS on 120Hz display -> should render ~30 frames in 1 second
  const pacer120 = createFramePacer(30);
  pacer120.setDisplayRefreshHz(120);
  let rendered120 = 0;
  for (let i = 0; i < 120; i++) {
    if (pacer120.shouldRender(i * (1000 / 120))) rendered120++;
  }
  assert.equal(rendered120, 30);
});

test('FramePacer paces 60 and 90 FPS accurately on 120Hz displays and passes through at VSync limit', () => {
  // 60 FPS on 120Hz -> 60 frames in 1 second
  const p60 = createFramePacer(60);
  p60.setDisplayRefreshHz(120);
  let count60 = 0;
  for (let i = 0; i < 120; i++) {
    if (p60.shouldRender(i * (1000 / 120))) count60++;
  }
  assert.equal(count60, 60);

  // 90 FPS on 120Hz -> ~90 frames in 1 second (within +/-2 of 90 due to discrete 120Hz VSync quantization)
  const p90 = createFramePacer(90);
  p90.setDisplayRefreshHz(120);
  let count90 = 0;
  for (let i = 0; i < 120; i++) {
    if (p90.shouldRender(i * (1000 / 120))) count90++;
  }
  assert.ok(count90 >= 88 && count90 <= 92, `Expected ~90 frames on 120Hz, got ${count90}`);

  // 60 FPS on 60Hz -> passes through every frame (no VSync beat-skipping drops)
  const pSync = createFramePacer(60);
  pSync.setDisplayRefreshHz(60);
  let countSync = 0;
  for (let i = 0; i < 60; i++) {
    if (pSync.shouldRender(i * (1000 / 60))) countSync++;
  }
  assert.equal(countSync, 60);
});

test('FramePacer honestly reports display refresh rate caps when target exceeds screen Hz', () => {
  const pacer = createFramePacer(120);
  for (let i = 0; i < 20; i++) {
    pacer.recordRafSample(i * 16.67);
  }
  const st60 = pacer.getStatus();
  assert.equal(st60.refreshDetected, true);
  assert.equal(st60.detectedRefreshHz, 60);
  assert.equal(st60.limitedByDisplay, true);
  assert.equal(st60.effectiveMaxFps, 60);

  pacer.setTargetFps(60);
  assert.equal(pacer.getStatus().limitedByDisplay, false);

  const pacer120 = createFramePacer(120);
  for (let i = 0; i < 20; i++) {
    pacer120.recordRafSample(i * 8.333);
  }
  const st120 = pacer120.getStatus();
  assert.equal(st120.detectedRefreshHz, 120);
  assert.equal(st120.limitedByDisplay, false);
  assert.equal(st120.effectiveMaxFps, 120);
});

test('expSmoothingFactor produces identical convergence across 30, 60, 90, and 120 FPS', () => {
  const simulate = (fps: number, lambda: number, totalSec: number) => {
    const steps = Math.round(fps * totalSec);
    const dt = totalSec / steps;
    let value = 0;
    for (let i = 0; i < steps; i++) {
      const alpha = expSmoothingFactor(lambda, dt);
      value += (1 - value) * alpha;
    }
    return value;
  };

  const v30 = simulate(30, 14, 0.25);
  const v60 = simulate(60, 14, 0.25);
  const v90 = simulate(90, 14, 0.25);
  const v120 = simulate(120, 14, 0.25);

  assert.ok(Math.abs(v30 - v60) < 1e-12);
  assert.ok(Math.abs(v60 - v90) < 1e-12);
  assert.ok(Math.abs(v90 - v120) < 1e-12);
});
