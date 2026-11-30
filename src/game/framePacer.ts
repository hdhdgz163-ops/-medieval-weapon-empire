export const TARGET_FPS_OPTIONS = [30, 60, 90, 120] as const;

export type TargetFps = (typeof TARGET_FPS_OPTIONS)[number];

export const DEFAULT_TARGET_FPS: TargetFps = 60;

const STANDARD_REFRESH_BUCKETS = [60, 90, 120, 144, 165, 240] as const;
const MAX_REFRESH_SAMPLES = 40;
const MIN_REFRESH_SAMPLES = 12;
const VSYNC_TOLERANCE_MS = 1.5;

export interface DisplayFpsStatus {
  targetFps: TargetFps;
  detectedRefreshHz: number;
  effectiveMaxFps: number;
  limitedByDisplay: boolean;
  refreshDetected: boolean;
}

export function sanitizeTargetFps(raw: unknown): TargetFps {
  if (raw === 30 || raw === 60 || raw === 90 || raw === 120) {
    return raw;
  }
  return DEFAULT_TARGET_FPS;
}

/**
 * Estimates the active display's refresh rate (Hz) from hardware requestAnimationFrame deltas.
 * Filters tab pauses / outliers, takes the median frame interval, and snaps to standard display buckets.
 */
export function estimateDisplayRefreshHz(deltasMs: readonly number[]): number {
  const valid: number[] = [];
  for (let i = 0; i < deltasMs.length; i++) {
    const d = deltasMs[i];
    if (Number.isFinite(d) && d >= 3.5 && d <= 45) {
      valid.push(d);
    }
  }
  if (valid.length < 8) return 60;

  valid.sort((a, b) => a - b);
  const mid = Math.floor(valid.length / 2);
  const medianMs =
    valid.length % 2 === 0 ? (valid[mid - 1] + valid[mid]) * 0.5 : valid[mid];
  const rawHz = 1000 / medianMs;

  if (rawHz < 72) return 60;

  let closest: number = STANDARD_REFRESH_BUCKETS[0];
  let bestDiff = Math.abs(rawHz - closest);
  for (let i = 1; i < STANDARD_REFRESH_BUCKETS.length; i++) {
    const bucket = STANDARD_REFRESH_BUCKETS[i];
    const diff = Math.abs(rawHz - bucket);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = bucket;
    }
  }
  return closest;
}

/**
 * Frame-rate independent exponential smoothing factor:
 * stepping `n` sub-frames over total duration `T` converges to the exact same value
 * regardless of whether the game renders at 30, 60, 90, or 120 FPS.
 */
export function expSmoothingFactor(lambda: number, dt: number): number {
  if (dt <= 0 || lambda <= 0) return 0;
  return 1 - Math.exp(-lambda * dt);
}

/**
 * Drift-compensated frame pacer for 30 / 60 / 90 / 120 FPS targets on web browsers.
 *
 * - Passes every rAF through directly when `targetFps >= detectedRefreshHz` to avoid VSync beat-skipping.
 * - Uses a drift-compensated schedule with a small VSync tolerance when pacing below display refresh rate
 *   (e.g. 30 FPS on 60Hz/90Hz/120Hz or 60 FPS on 120Hz).
 * - Never alters graphics quality, textures, shadows, or geometry.
 */
export class FramePacer {
  private targetFps: TargetFps;
  private detectedRefreshHz = 60;
  private refreshDetected = false;
  private lastRafMs: number | null = null;
  private rafDeltas: number[] = [];
  private nextDueMs: number | null = null;

  constructor(initialTargetFps: TargetFps = DEFAULT_TARGET_FPS) {
    this.targetFps = sanitizeTargetFps(initialTargetFps);
  }

  public getTargetFps(): TargetFps {
    return this.targetFps;
  }

  public setTargetFps(fps: TargetFps): void {
    const next = sanitizeTargetFps(fps);
    if (next !== this.targetFps) {
      this.targetFps = next;
      this.nextDueMs = null;
    }
  }

  public setDisplayRefreshHz(hz: number): void {
    if (Number.isFinite(hz) && hz >= 30 && hz <= 360) {
      this.detectedRefreshHz = Math.round(hz);
      this.refreshDetected = true;
      this.nextDueMs = null;
    }
  }

  public resetTiming(): void {
    this.nextDueMs = null;
    this.lastRafMs = null;
  }

  public recordRafSample(nowMs: number): void {
    if (this.rafDeltas.length >= MAX_REFRESH_SAMPLES) return;
    if (this.lastRafMs !== null) {
      const delta = nowMs - this.lastRafMs;
      if (delta >= 3.5 && delta <= 45) {
        this.rafDeltas.push(delta);
        if (this.rafDeltas.length >= MIN_REFRESH_SAMPLES) {
          const estimated = estimateDisplayRefreshHz(this.rafDeltas);
          this.detectedRefreshHz = estimated;
          this.refreshDetected = true;
        }
      }
    }
    this.lastRafMs = nowMs;
  }

  public shouldRender(nowMs: number): boolean {
    // When target meets or exceeds display VSync, render every hardware rAF without artificial drops
    if (this.targetFps >= this.detectedRefreshHz - 2) {
      this.nextDueMs = null;
      return true;
    }

    const intervalMs = 1000 / this.targetFps;
    if (this.nextDueMs === null) {
      this.nextDueMs = nowMs + intervalMs;
      return true;
    }

    if (nowMs + VSYNC_TOLERANCE_MS >= this.nextDueMs) {
      this.nextDueMs += intervalMs;
      // Recover cleanly after tab backgrounding or long hitch without burst catch-up
      if (nowMs - this.nextDueMs > intervalMs) {
        this.nextDueMs = nowMs + intervalMs;
      }
      return true;
    }

    return false;
  }

  public getSoftwareIntervalMs(isPlaying: boolean): number {
    if (!isPlaying) return 80;
    const raw = Math.round(1000 / this.targetFps);
    // Keep software WebGL (CPU SwiftShader) responsive while honoring lower FPS caps like 30 FPS
    return Math.max(24, raw);
  }

  public getStatus(): DisplayFpsStatus {
    return {
      targetFps: this.targetFps,
      detectedRefreshHz: this.detectedRefreshHz,
      effectiveMaxFps: Math.min(this.targetFps, this.detectedRefreshHz),
      limitedByDisplay: this.targetFps > this.detectedRefreshHz + 2,
      refreshDetected: this.refreshDetected,
    };
  }
}

export function createFramePacer(initialTargetFps: TargetFps = DEFAULT_TARGET_FPS): FramePacer {
  return new FramePacer(initialTargetFps);
}
