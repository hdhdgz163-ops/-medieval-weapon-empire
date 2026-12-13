import React from 'react';
import { Check, Coins, Crown, Film, ShieldOff, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import {
  ADMOB_CONFIG,
  AdMonetizationState,
  formatBoostTimer,
  getRemainingSeconds,
} from '../game/adProvider';
import {
  ArcadeCoin,
  ArcadePopup,
  formatCompact,
  IconTile,
  UpgradeRow,
} from './ArcadeUI';

interface AdShopModalProps {
  gold: number;
  adState: AdMonetizationState;
  freeCashReward: number;
  nowMs: number;
  onWatchIncome2x: () => void;
  onWatchSpeedTurbo: () => void;
  onWatchFreeCash: () => void;
  onToggleRemoveAdsVip: () => void;
  onTestInterstitial: () => void;
  onClose: () => void;
}

export const AdShopModal: React.FC<AdShopModalProps> = ({
  gold,
  adState,
  freeCashReward,
  nowMs,
  onWatchIncome2x,
  onWatchSpeedTurbo,
  onWatchFreeCash,
  onToggleRemoveAdsVip,
  onTestInterstitial,
  onClose,
}) => {
  const income2xRem = getRemainingSeconds(adState.income2xEndsAt, nowMs);
  const speedRem = getRemainingSeconds(adState.speedTurboEndsAt, nowMs);
  const freeCashCdRem = getRemainingSeconds(adState.lastFreeCashAt + 45_000, nowMs);

  return (
    <ArcadePopup
      title="متجر العروض"
      tone="purple"
      icon={<ShoppingBag className="h-4 w-4" strokeWidth={2.8} />}
      gold={gold}
      onClose={onClose}
      variant="sheet"
      maxWidth="max-w-[392px]"
    >
      {/* 1. VIP No-Ads Pack Hero Card (Google Play IAP Ready) */}
      <div
        data-testid="vip-no-ads-card"
        className="relative overflow-hidden rounded-[15px] border-2 border-[#9a6400] bg-gradient-to-b from-[#fff3c4] via-[#ffe691] to-[#ffd257] p-2 shadow-[0_3px_0_#9a6400]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <IconTile tone="gold" size="md">
              <Crown className="h-5 w-5 fill-white" strokeWidth={2.4} />
            </IconTile>
            <div className="min-w-0">
              <div className="font-game text-[13.5px] font-extrabold leading-tight text-[#26304d]">
                باقة VIP — بدون إعلانات
              </div>
              <p className="mt-0.5 text-[10.5px] font-bold leading-snug text-[#6b4d12]">
                إزالة الإعلانات الإجبارية والبانر السفلي نهائياً
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="purchase-remove-ads-btn"
            onClick={onToggleRemoveAdsVip}
            className={`abtn h-9 min-w-[82px] shrink-0 !rounded-[10px] !border-2 px-2.5 font-game ${
              adState.adsRemoved ? 'abtn-green' : 'abtn-orange'
            }`}
          >
            {adState.adsRemoved ? (
              <>
                <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} />
                <span className="whitespace-nowrap txt-stroke-sm stroke-green text-[12px] font-extrabold">مُفعّل</span>
              </>
            ) : (
              <>
                <ShieldOff className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
                <span dir="ltr" className="whitespace-nowrap txt-stroke-sm stroke-orange text-[13px] font-extrabold">
                  {ADMOB_CONFIG.removeAdsPriceDisplay}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Section Title: Optional Rewarded Ads */}
      <div className="flex items-center justify-between px-1 pt-0.5">
        <span className="flex items-center gap-1 font-game text-[11px] font-extrabold text-[#6b5c42]">
          <Film className="h-3.5 w-3.5 text-[#7e4ee0]" />
          معززات مجانية (بمشاهدة إعلان)
        </span>
        <span className="rounded-full bg-[#efe4cc] px-2 py-0.5 text-[9.5px] font-extrabold text-[#6b5c42]">
          شاهدت {adState.rewardedViewsCount}
        </span>
      </div>

      {/* 2. Rewarded Ad: 2x Income Boost (3 minutes) */}
      <UpgradeRow
        testId="ad-offer-income-2x"
        icon={<Coins className="h-5 w-5" strokeWidth={2.6} />}
        iconTone="gold"
        title="أرباح مضاعفة ×2"
        badge={
          income2xRem > 0 ? (
            <span dir="ltr" className="rounded-full bg-[#e3f9dc] px-1.5 py-[1px] text-[9.5px] font-extrabold text-[#237a1f] tabular-nums">
              {formatBoostTimer(income2xRem)}
            </span>
          ) : null
        }
        stats={
          <span className="rounded-md bg-[#fff2cc] px-1.5 py-[1px] text-[10.5px] font-extrabold text-[#9a5c00]">
            مضاعفة المبيعات لمدة 3 دقائق
          </span>
        }
        action={
          <button
            type="button"
            data-testid="watch-income-2x-btn"
            onClick={onWatchIncome2x}
            className="abtn abtn-green h-9 min-w-[84px] !rounded-[10px] !border-2 px-2 font-game"
          >
            <Film className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
            <span className="whitespace-nowrap txt-stroke-sm stroke-green text-[12px] font-extrabold">
              {income2xRem > 0 ? 'تمديد' : 'مجاني'}
            </span>
          </button>
        }
      />

      {/* 3. Rewarded Ad: Speed Turbo +40% (2 minutes) */}
      <UpgradeRow
        testId="ad-offer-speed-turbo"
        icon={<Zap className="h-5 w-5 fill-white" strokeWidth={2.4} />}
        iconTone="blue"
        title="توربو السرعة +40%"
        badge={
          speedRem > 0 ? (
            <span dir="ltr" className="rounded-full bg-[#eef5ff] px-1.5 py-[1px] text-[9.5px] font-extrabold text-[#1a4596] tabular-nums">
              {formatBoostTimer(speedRem)}
            </span>
          ) : null
        }
        stats={
          <span className="rounded-md bg-[#eef5ff] px-1.5 py-[1px] text-[10.5px] font-extrabold text-[#1a4596]">
            حركة سريعة لمدة دقيقتين
          </span>
        }
        action={
          <button
            type="button"
            data-testid="watch-speed-turbo-btn"
            onClick={onWatchSpeedTurbo}
            className="abtn abtn-blue h-9 min-w-[84px] !rounded-[10px] !border-2 px-2 font-game"
          >
            <Film className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
            <span className="whitespace-nowrap txt-stroke-sm stroke-blue text-[12px] font-extrabold">
              {speedRem > 0 ? 'تمديد' : 'مجاني'}
            </span>
          </button>
        }
      />

      {/* 4. Rewarded Ad: Instant Scaled Free Cash Drop */}
      <UpgradeRow
        testId="ad-offer-free-cash"
        icon={<Sparkles className="h-5 w-5" strokeWidth={2.6} />}
        iconTone="green"
        title="كيس ذهب فوري"
        stats={
          <span className="inline-flex items-center gap-1 rounded-md bg-[#e3f9dc] px-1.5 py-[1px] text-[10.5px] font-extrabold text-[#237a1f]">
            <ArcadeCoin className="h-3.5 w-3.5" />
            <span dir="ltr">+{formatCompact(freeCashReward)}</span>
          </span>
        }
        action={
          <button
            type="button"
            data-testid="watch-free-cash-btn"
            disabled={freeCashCdRem > 0}
            onClick={onWatchFreeCash}
            className={`abtn h-9 min-w-[84px] !rounded-[10px] !border-2 px-2 font-game ${
              freeCashCdRem > 0 ? 'abtn-gray' : 'abtn-orange'
            }`}
          >
            {freeCashCdRem > 0 ? (
              <span dir="ltr" className="whitespace-nowrap txt-stroke-sm stroke-gray text-[12px] font-extrabold tabular-nums">
                {formatBoostTimer(freeCashCdRem)}
              </span>
            ) : (
              <>
                <Film className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
                <span className="whitespace-nowrap txt-stroke-sm stroke-orange text-[12px] font-extrabold">احصل</span>
              </>
            )}
          </button>
        }
      />

      {/* Dev / Owner quick test button for Interstitial Forced Ad */}
      <div className="flex items-center justify-between gap-2 rounded-[12px] border border-dashed border-[#d8c7a4] bg-[#f6efe0] px-2.5 py-1.5">
        <div className="text-[10.5px] font-extrabold text-[#6b5c42]">
          إعلانات إجبارية: <span dir="ltr" className="text-[#26304d]">{adState.interstitialViewsCount}</span>
        </div>
        <button
          type="button"
          data-testid="test-interstitial-ad-btn"
          onClick={onTestInterstitial}
          className="abtn abtn-purple h-7 !rounded-[9px] !border-2 px-2 font-game"
        >
          <span className="whitespace-nowrap txt-stroke-sm stroke-purple text-[10.5px] font-extrabold">تجربة إعلان</span>
        </button>
      </div>
    </ArcadePopup>
  );
};
