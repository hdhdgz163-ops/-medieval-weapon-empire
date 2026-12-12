import React, { useEffect, useState } from 'react';
import { Crown, Film, Gift, ShieldOff, Sparkles, Volume2, X, Zap } from 'lucide-react';
import { AD_PACING, ADMOB_CONFIG, InterstitialPlacementId, RewardedPlacementId } from '../game/adProvider';
import { ArcadeCoin } from './ArcadeUI';

export interface ActiveAdRequest {
  kind: 'rewarded' | 'interstitial';
  placement: RewardedPlacementId | InterstitialPlacementId;
  rewardTitle?: string;
  rewardSubtext?: string;
  onComplete: () => void;
  onCancel?: () => void;
}

interface AdOverlayModalProps {
  request: ActiveAdRequest;
  onOpenVipShop?: () => void;
}

export const AdOverlayModal: React.FC<AdOverlayModalProps> = ({ request, onOpenVipShop }) => {
  const isRewarded = request.kind === 'rewarded';
  const totalSec = isRewarded
    ? AD_PACING.simRewardedDurationSec
    : AD_PACING.simInterstitialDurationSec;
  const skipUnlockAfter = isRewarded ? totalSec : AD_PACING.simInterstitialSkipAfterSec;

  const [elapsedMs, setElapsedMs] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    setElapsedMs(0);
    setConfirmExit(false);
    const start = Date.now();
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - start);
    }, 100);
    return () => window.clearInterval(id);
  }, [request]);

  const elapsedSec = elapsedMs / 1000;
  const remainingSec = Math.max(0, Math.ceil(totalSec - elapsedSec));
  const progressPct = Math.min(100, (elapsedSec / totalSec) * 100);
  const canClaimOrClose = elapsedSec >= skipUnlockAfter;

  const handleTopCloseClick = () => {
    if (canClaimOrClose) {
      request.onComplete();
      return;
    }
    if (isRewarded) {
      setConfirmExit(true);
    }
  };

  return (
    <div
      dir="rtl"
      data-testid={isRewarded ? 'ad-rewarded-overlay' : 'ad-interstitial-overlay'}
      className="anim-fade-in fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#0b1021]/95 p-4 font-game"
    >
      <div className="relative flex w-full max-w-[400px] flex-col overflow-hidden rounded-[26px] border-[3px] border-[#ffffff]/25 bg-gradient-to-b from-[#1a264d] via-[#131c38] to-[#0d1329] shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        {/* Top Ad Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#0d142b]/90 px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#ffc21a] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1d2747]">
              Ad
            </span>
            <span className="text-[12px] font-extrabold text-white/90">
              {isRewarded ? 'إعلان بمكافأة اختياري' : 'استراحة إعلانية'}
            </span>
          </div>

          <button
            type="button"
            data-testid="ad-overlay-close-btn"
            disabled={!isRewarded && !canClaimOrClose}
            onClick={handleTopCloseClick}
            className={`flex h-8 min-w-[32px] items-center justify-center gap-1 rounded-full px-2.5 text-[12px] font-extrabold transition ${
              canClaimOrClose
                ? 'cursor-pointer bg-[#3fbb33] text-white hover:brightness-110'
                : isRewarded
                  ? 'cursor-pointer bg-white/15 text-white/80 hover:bg-white/25'
                  : 'cursor-not-allowed bg-white/10 text-white/60'
            }`}
          >
            {canClaimOrClose ? (
              <>
                <X className="h-4 w-4" strokeWidth={3.2} />
                <span>{isRewarded ? 'استلام' : 'تخطي'}</span>
              </>
            ) : (
              <span dir="ltr" className="tabular-nums">
                {remainingSec}s
              </span>
            )}
          </button>
        </div>

        {/* Visual Ad Showcase Area (Replaced seamlessly by native AdMob SDK on Google Play) */}
        <div className="relative flex flex-col items-center px-5 py-6 text-center">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#2f73e6]/25 to-transparent" />

          <div className="relative mb-3 flex h-18 w-18 items-center justify-center rounded-[22px] border-[3px] border-white/80 bg-gradient-to-b from-[#ffd84d] to-[#f48a12] shadow-[0_6px_0_#a14f00,0_12px_26px_rgba(0,0,0,0.45)]">
            {isRewarded ? (
              <Gift className="h-9 w-9 text-white drop-shadow-[0_2px_0_#a14f00]" strokeWidth={2.6} />
            ) : (
              <Film className="h-9 w-9 text-white drop-shadow-[0_2px_0_#a14f00]" strokeWidth={2.6} />
            )}
            <span className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#2f73e6] text-white">
              <Volume2 className="h-3.5 w-3.5" />
            </span>
          </div>

          <h3 className="txt-stroke text-[21px] font-extrabold leading-tight">
            {isRewarded ? (request.rewardTitle ?? 'مكافأة الإعلان جاهزة!') : 'إعلان ترويجي — Google AdMob'}
          </h3>
          <p className="mt-1.5 text-[12px] font-bold text-[#c5d1ef]">
            {isRewarded
              ? (request.rewardSubtext ?? 'أكمل المشاهدة للحصول على مكافأتك فوراً')
              : 'سيتم عرض إعلان AdMob الحقيقي هنا تلقائياً عند نشر اللعبة على Google Play'}
          </p>

          {/* Animated Progress Bar */}
          <div className="mt-5 w-full">
            <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-[#9cb0df]">
              <span>{canClaimOrClose ? 'اكتمل العرض ✓' : 'جارٍ عرض الإعلان...'}</span>
              <span dir="ltr" className="tabular-nums">
                {Math.round(progressPct)}%
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border-2 border-white/20 bg-[#0b1021]">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  isRewarded
                    ? 'bg-gradient-to-r from-[#ffd84d] via-[#8ef060] to-[#3fbb33]'
                    : 'bg-gradient-to-r from-[#6cb6ff] to-[#2f73e6]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Primary Action once countdown finishes */}
          <div className="mt-5 flex w-full flex-col gap-2">
            {canClaimOrClose ? (
              <button
                type="button"
                data-testid="ad-claim-complete-btn"
                onClick={request.onComplete}
                className="abtn abtn-green h-12 w-full font-game"
              >
                <Sparkles className="h-5 w-5 text-white" strokeWidth={2.8} />
                <span className="txt-stroke-sm stroke-green text-[16px] font-extrabold">
                  {isRewarded ? 'استلام المكافأة الآن!' : 'العودة إلى اللعبة'}
                </span>
              </button>
            ) : (
              <div className="flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 text-[13px] font-extrabold text-white/75">
                <Zap className="h-4 w-4 text-[#ffd84d]" />
                <span>
                  {isRewarded
                    ? `المكافأة خلال ${remainingSec} ثوانٍ...`
                    : `يمكن التخطي خلال ${Math.max(1, Math.ceil(skipUnlockAfter - elapsedSec))} ثوانٍ...`}
                </span>
              </div>
            )}

            {/* Classic Pizza-Ready VIP Conversion Funnel inside Interstitials */}
            {!isRewarded && onOpenVipShop && (
              <button
                type="button"
                data-testid="ad-interstitial-remove-ads-btn"
                onClick={() => {
                  request.onComplete();
                  onOpenVipShop();
                }}
                className="abtn abtn-gold h-10 w-full font-game"
              >
                <Crown className="h-4 w-4 text-white" strokeWidth={2.8} />
                <span className="txt-stroke-sm stroke-gold text-[13px] font-extrabold">
                  إزالة الإعلانات الإجبارية ({ADMOB_CONFIG.removeAdsPriceDisplay})
                </span>
              </button>
            )}
          </div>

          <div dir="ltr" className="mt-3 text-[9px] font-bold tracking-wide text-white/35">
            AdMob Unit: {isRewarded ? ADMOB_CONFIG.rewardedAdUnitId : ADMOB_CONFIG.interstitialAdUnitId}
          </div>
        </div>

        {/* Early Exit Warning Confirmation for Rewarded Ads */}
        {confirmExit && isRewarded && !canClaimOrClose && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0a1020]/90 p-5">
            <div className="apanel-body w-full max-w-[300px] rounded-[22px] p-4 text-center">
              <div className="font-game text-[17px] font-extrabold text-[#26304d]">
                إغلاق الإعلان؟
              </div>
              <p className="mt-1 text-[12px] font-bold text-[#6b5c42]">
                إذا أغلقت الإعلان الآن لن تحصل على المكافأة!
              </p>
              <div className="mt-3.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="abtn abtn-green h-10 flex-1 font-game"
                >
                  <span className="txt-stroke-sm stroke-green text-[13px] font-extrabold">متابعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => request.onCancel?.()}
                  className="abtn abtn-red h-10 flex-1 font-game"
                >
                  <span className="txt-stroke-sm stroke-red text-[13px] font-extrabold">خروج</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/** Fixed bottom 54px Banner Ad Bar (identical placement to Pizza Ready bottom banner). */
export const AdBannerBar: React.FC<{
  visible: boolean;
  onOpenVipShop: () => void;
}> = ({ visible, onOpenVipShop }) => {
  if (!visible) return null;
  return (
    <div
      dir="rtl"
      data-testid="ad-bottom-banner"
      className="fixed inset-x-0 bottom-0 z-30 flex h-[54px] items-center justify-between gap-2 border-t-2 border-[#1d2747] bg-white px-2.5 shadow-[0_-4px_14px_rgba(10,14,30,0.22)] font-game"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#1a4596] bg-gradient-to-b from-[#6cb6ff] to-[#2f73e6] text-white shadow-[0_2px_0_#1a4596]">
          <ArcadeCoin className="h-5 w-5" />
        </span>
        <div className="min-w-0 leading-tight">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-[#ffc21a] px-1 text-[9px] font-extrabold text-[#1d2747]">
              Ad
            </span>
            <span className="truncate text-[12px] font-extrabold text-[#1d2747]">
              مساحة إعلان Google AdMob Banner
            </span>
          </div>
          <div className="truncate text-[10px] font-bold text-[#6b728c]">
            يظهر هنا إعلان البانر تلقائياً عند الربط بمتجر Google Play
          </div>
        </div>
      </div>

      <button
        type="button"
        data-testid="banner-remove-ads-btn"
        onClick={onOpenVipShop}
        className="abtn abtn-blue h-8 shrink-0 !rounded-full !border-2 px-3 font-game"
      >
        <ShieldOff className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
        <span className="txt-stroke-sm stroke-blue text-[11px] font-extrabold">إزالة</span>
      </button>
    </div>
  );
};

/** Friendly 3-second warning pill before a forced interstitial plays ("استراحة إعلانية..."). */
export const AdBreakWarningToast: React.FC<{ secondsLeft: number }> = ({ secondsLeft }) => {
  if (secondsLeft <= 0) return null;
  return (
    <div
      dir="rtl"
      data-testid="ad-break-warning-toast"
      className="pointer-events-none fixed inset-x-0 top-16 z-[70] flex justify-center px-4 font-game"
    >
      <div className="anim-panel-in flex items-center gap-2 rounded-full border-[3px] border-[#1d2747] bg-gradient-to-b from-[#ffe27a] to-[#f48a12] px-4 py-1.5 shadow-[0_4px_0_#1d2747,0_10px_24px_rgba(0,0,0,0.35)]">
        <Film className="h-4 w-4 text-white drop-shadow-[0_1px_0_#8a4300]" strokeWidth={2.8} />
        <span className="txt-stroke-sm stroke-orange text-[13px] font-extrabold">
          استراحة إعلانية بعد {secondsLeft}...
        </span>
      </div>
    </div>
  );
};
