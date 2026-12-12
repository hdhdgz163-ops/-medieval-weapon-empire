export type RewardedAdOutcome = 'success' | 'cancelled' | 'failed' | 'unavailable';

export type RewardedPlacementId =
  | 'income_2x'
  | 'speed_turbo'
  | 'free_cash_drop'
  | 'offline_2x'
  | 'daily_2x'
  | 'golden_customer';

export type InterstitialPlacementId =
  | 'modal_close_break'
  | 'shop_milestone_break'
  | 'manual_preview';

export interface ExternalRewardedAdProvider {
  isAvailable: () => boolean;
  showRewardedAd: (placement: string) => Promise<RewardedAdOutcome>;
}

/**
 * Full native AdMob / Capacitor / Android WebView bridge contract.
 * When packaging for Google Play (e.g. Capacitor + @capacitor-community/admob),
 * attach `window.__adMobBridge` with these methods and real AdMob unit IDs below.
 */
export interface ExternalFullAdProvider extends ExternalRewardedAdProvider {
  showInterstitial?: (placement: string) => Promise<'shown' | 'skipped' | 'failed'>;
  showBanner?: (adUnitId: string) => void;
  hideBanner?: () => void;
  purchaseRemoveAds?: (sku: string) => Promise<boolean>;
}

declare global {
  interface Window {
    __rewardedAdProvider?: ExternalRewardedAdProvider;
    __adMobBridge?: ExternalFullAdProvider;
  }
}

/**
 * Google Play AdMob configuration.
 * Currently uses official Google AdMob TEST unit IDs so testing never risks policy strikes.
 * Replace these 3 IDs with your live AdMob IDs right before releasing on Google Play.
 */
export const ADMOB_CONFIG = {
  bannerAdUnitId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialAdUnitId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedAdUnitId: 'ca-app-pub-3940256099942544/5224354917',
  removeAdsProductSku: 'medieval_weapon_empire_remove_ads_vip',
  removeAdsPriceDisplay: '$2.99',
} as const;

/** Hybrid-casual pacing rules modeled after high-retention idle-arcade games (Pizza Ready style). */
export const AD_PACING = {
  /** First-session grace window before any forced interstitial can appear (seconds). */
  interstitialInitialGraceSec: 75,
  /** Minimum interval between forced interstitials (seconds). */
  interstitialCooldownSec: 110,
  /** Friendly countdown toast shown before an interstitial triggers (seconds). */
  interstitialWarningSec: 3,
  /** 2x Income boost duration granted per rewarded video (seconds). */
  incomeBoostDurationSec: 180,
  /** +40% Speed turbo duration granted per rewarded video (seconds). */
  speedBoostDurationSec: 120,
  /** Speed boost multiplier when active. */
  speedBoostMultiplier: 1.4,
  /** Income boost multiplier when active. */
  incomeBoostMultiplier: 2,
  /** Cooldown between free cash drop rewarded ads (seconds). */
  freeCashCooldownSec: 45,
  /** Simulated preview ad durations (seconds) when running in browser without native AdMob SDK. */
  simRewardedDurationSec: 5,
  simInterstitialDurationSec: 4,
  simInterstitialSkipAfterSec: 3,
} as const;

export interface AdMonetizationState {
  adsRemoved: boolean;
  income2xEndsAt: number;
  speedTurboEndsAt: number;
  lastFreeCashAt: number;
  lastInterstitialAt: number;
  rewardedViewsCount: number;
  interstitialViewsCount: number;
}

const AD_STATE_STORAGE_KEY = 'mwe_ad_monetization_v1';

export function createDefaultAdState(): AdMonetizationState {
  return {
    adsRemoved: false,
    income2xEndsAt: 0,
    speedTurboEndsAt: 0,
    lastFreeCashAt: 0,
    lastInterstitialAt: 0,
    rewardedViewsCount: 0,
    interstitialViewsCount: 0,
  };
}

export function loadAdMonetizationState(): AdMonetizationState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultAdState();
  }
  try {
    const raw = window.localStorage.getItem(AD_STATE_STORAGE_KEY);
    if (!raw) return createDefaultAdState();
    const parsed = JSON.parse(raw) as Partial<AdMonetizationState>;
    return {
      adsRemoved: Boolean(parsed.adsRemoved),
      income2xEndsAt: Number.isFinite(parsed.income2xEndsAt) ? Number(parsed.income2xEndsAt) : 0,
      speedTurboEndsAt: Number.isFinite(parsed.speedTurboEndsAt) ? Number(parsed.speedTurboEndsAt) : 0,
      lastFreeCashAt: Number.isFinite(parsed.lastFreeCashAt) ? Number(parsed.lastFreeCashAt) : 0,
      lastInterstitialAt: Number.isFinite(parsed.lastInterstitialAt) ? Number(parsed.lastInterstitialAt) : 0,
      rewardedViewsCount: Number.isFinite(parsed.rewardedViewsCount) ? Math.max(0, Math.floor(Number(parsed.rewardedViewsCount))) : 0,
      interstitialViewsCount: Number.isFinite(parsed.interstitialViewsCount) ? Math.max(0, Math.floor(Number(parsed.interstitialViewsCount))) : 0,
    };
  } catch {
    return createDefaultAdState();
  }
}

export function saveAdMonetizationState(state: AdMonetizationState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(AD_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in private browsing
  }
}

/** Dynamic instant cash reward scaling smoothly with player level & unlocked factories. */
export function computeFreeCashAdReward(playerLevel: number, builtFactoryCount: number): number {
  const safeLevel = Math.max(1, Math.floor(playerLevel));
  const safeFactories = Math.max(1, Math.floor(builtFactoryCount));
  const raw = 250 + safeLevel * 140 + safeFactories * safeFactories * 180;
  return Math.round(raw / 50) * 50;
}

/** Remaining whole seconds for a timestamp-based boost or cooldown. */
export function getRemainingSeconds(endsAtMs: number, nowMs = Date.now()): number {
  if (!Number.isFinite(endsAtMs) || endsAtMs <= nowMs) return 0;
  return Math.ceil((endsAtMs - nowMs) / 1000);
}

/** Formats remaining seconds as MM:SS for compact HUD badges. */
export function formatBoostTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

/** Checks whether a timed forced interstitial is eligible right now. */
export function canTriggerInterstitial(
  adState: AdMonetizationState,
  sessionStartedAtMs: number,
  nowMs = Date.now(),
): boolean {
  if (adState.adsRemoved) return false;
  const elapsedSessionSec = (nowMs - sessionStartedAtMs) / 1000;
  if (elapsedSessionSec < AD_PACING.interstitialInitialGraceSec) return false;
  if (adState.lastInterstitialAt > 0) {
    const sinceLastSec = (nowMs - adState.lastInterstitialAt) / 1000;
    if (sinceLastSec < AD_PACING.interstitialCooldownSec) return false;
  }
  return true;
}

export function isRealRewardedAdAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const provider = window.__adMobBridge ?? window.__rewardedAdProvider;
  if (!provider || typeof provider.isAvailable !== 'function') return false;
  try {
    return Boolean(provider.isAvailable());
  } catch {
    return false;
  }
}

export async function showRealRewardedAd(placement = 'golden_customer'): Promise<RewardedAdOutcome> {
  if (!isRealRewardedAdAvailable()) {
    return 'unavailable';
  }
  const provider = window.__adMobBridge ?? window.__rewardedAdProvider;
  if (!provider || typeof provider.showRewardedAd !== 'function') {
    return 'unavailable';
  }
  try {
    const result = await provider.showRewardedAd(placement);
    if (result === 'success' || result === 'cancelled' || result === 'failed') {
      return result;
    }
    return 'failed';
  } catch {
    return 'failed';
  }
}

export async function showRealInterstitialAd(
  placement: InterstitialPlacementId = 'modal_close_break',
): Promise<'shown' | 'skipped' | 'unavailable'> {
  if (typeof window === 'undefined') return 'unavailable';
  const bridge = window.__adMobBridge;
  if (!bridge || typeof bridge.showInterstitial !== 'function') {
    return 'unavailable';
  }
  try {
    const result = await bridge.showInterstitial(placement);
    return result === 'shown' ? 'shown' : 'skipped';
  } catch {
    return 'skipped';
  }
}

export async function triggerNativeRemoveAdsPurchase(): Promise<boolean | 'unavailable'> {
  if (typeof window === 'undefined') return 'unavailable';
  const bridge = window.__adMobBridge;
  if (!bridge || typeof bridge.purchaseRemoveAds !== 'function') {
    return 'unavailable';
  }
  try {
    return Boolean(await bridge.purchaseRemoveAds(ADMOB_CONFIG.removeAdsProductSku));
  } catch {
    return false;
  }
}

export function syncNativeBannerVisibility(shouldShow: boolean): void {
  if (typeof window === 'undefined') return;
  const bridge = window.__adMobBridge;
  if (!bridge) return;
  try {
    if (shouldShow) {
      bridge.showBanner?.(ADMOB_CONFIG.bannerAdUnitId);
    } else {
      bridge.hideBanner?.();
    }
  } catch {
    // Ignore native bridge errors in web preview
  }
}
