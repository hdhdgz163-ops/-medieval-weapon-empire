export type RewardedAdOutcome = 'success' | 'cancelled' | 'failed' | 'unavailable';

export interface ExternalRewardedAdProvider {
  isAvailable: () => boolean;
  showRewardedAd: (placement: string) => Promise<RewardedAdOutcome>;
}

declare global {
  interface Window {
    __rewardedAdProvider?: ExternalRewardedAdProvider;
  }
}

export function isRealRewardedAdAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const provider = window.__rewardedAdProvider;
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
  const provider = window.__rewardedAdProvider;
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
