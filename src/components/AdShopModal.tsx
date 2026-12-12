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
      icon={<ShoppingBag className="h-5 w-5" strokeWidth={2.8} />}
      gold={gold}
      onClose={onClose}
      maxWidth="max-w-[408px]"
    >
      {/* 1. VIP No-Ads Pack Hero Card (Google Play IAP Ready) */}
      <div
        data-testid="vip-no-ads-card"
        className="relative overflow-hidden rounded-[18px] border-[2.5px] border-[#9a6400] bg-gradient-to-b from-[#fff3c4] via-[#ffe691] to-[#ffd257] p-3 shadow-[0_4px_0_#9a6400]"
      >
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconTile tone="gold" size="md">
              <Crown className="h-6 w-6 fill-white" strokeWidth={2.4} />
            </IconTile>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-game text-[15px] font-extrabold text-[#26304d]">
                  باقة VIP — بدون إعلانات
                </span>
              </div>
              <p className="mt-0.5 text-[11px] font-bold leading-snug text-[#6b4d12]">
                إزالة الإعلانات الإجبارية + إخفاء البانر السفلي نهائياً (تبقى المكافآت الاختيارية)
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="purchase-remove-ads-btn"
            onClick={onToggleRemoveAdsVip}
            className={`abtn h-11 min-w-[92px] shrink-0 px-3 font-game ${
              adState.adsRemoved ? 'abtn-green' : 'abtn-orange'
            }`}
          >
            {adState.adsRemoved ? (
              <>
                <Check className="h-4 w-4 text-white" strokeWidth={3.5} />
                <span className="txt-stroke-sm stroke-green text-[13px] font-extrabold">مُفعّل</span>
              </>
            ) : (
              <>
                <ShieldOff className="h-4 w-4 text-white" strokeWidth={2.8} />
                <span dir="ltr" className="txt-stroke-sm stroke-orange text-[15px] font-extrabold">
                  {ADMOB_CONFIG.removeAdsPriceDisplay}
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Section Title: Optional Rewarded Ads */}
      <div className="flex items-center justify-between px-1 pt-1">
        <span className="flex items-center gap-1 font-game text-[12px] font-extrabold text-[#6b5c42]">
          <Film className="h-3.5 w-3.5 text-[#7e4ee0]" />
          معززات مجانية (بمشاهدة إعلان)
        </span>
        <span className="rounded-full bg-[#efe4cc] px-2 py-0.5 text-[10px] font-extrabold text-[#6b5c42]">
          شاهدت {adState.rewardedViewsCount} إعلان
        </span>
      </div>

      {/* 2. Rewarded Ad: 2x Income Boost (3 minutes) */}
      <UpgradeRow
        testId="ad-offer-income-2x"
        icon={<Coins className="h-6 w-6" strokeWidth={2.6} />}
        iconTone="gold"
        title="أرباح مضاعفة ×2"
        badge={
          income2xRem > 0 ? (
            <span dir="ltr" className="rounded-full bg-[#e3f9dc] px-1.5 py-0.5 text-[10px] font-extrabold text-[#237a1f] tabular-nums">
              {formatBoostTimer(income2xRem)}
            </span>
          ) : null
        }
        stats={
          <span className="rounded-lg bg-[#fff2cc] px-2 py-0.5 text-[11px] font-extrabold text-[#9a5c00]">
            ضاعف كل مبيعات المتجر لمدة 3 دقائق
          </span>
        }
        action={
          <button
            type="button"
            data-testid="watch-income-2x-btn"
            onClick={onWatchIncome2x}
            className="abtn abtn-green h-11 min-w-[96px] px-2.5 font-game"
          >
            <Film className="h-4 w-4 text-white" strokeWidth={2.8} />
            <span className="txt-stroke-sm stroke-green text-[13px] font-extrabold">
              {income2xRem > 0 ? 'تمديد' : 'مجاني'}
            </span>
          </button>
        }
      />

      {/* 3. Rewarded Ad: Speed Turbo +40% (2 minutes) */}
      <UpgradeRow
        testId="ad-offer-speed-turbo"
        icon={<Zap className="h-6 w-6 fill-white" strokeWidth={2.4} />}
        iconTone="blue"
        title="توربو السرعة +40%"
        badge={
          speedRem > 0 ? (
            <span dir="ltr" className="rounded-full bg-[#eef5ff] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1a4596] tabular-nums">
              {formatBoostTimer(speedRem)}
            </span>
          ) : null
        }
        stats={
          <span className="rounded-lg bg-[#eef5ff] px-2 py-0.5 text-[11px] font-extrabold text-[#1a4596]">
            حركة فائقة السرعة لمدة دقيقتين
          </span>
        }
        action={
          <button
            type="button"
            data-testid="watch-speed-turbo-btn"
            onClick={onWatchSpeedTurbo}
            className="abtn abtn-blue h-11 min-w-[96px] px-2.5 font-game"
          >
            <Film className="h-4 w-4 text-white" strokeWidth={2.8} />
            <span className="txt-stroke-sm stroke-blue text-[13px] font-extrabold">
              {speedRem > 0 ? 'تمديد' : 'مجاني'}
            </span>
          </button>
        }
      />

      {/* 4. Rewarded Ad: Instant Scaled Free Cash Drop */}
      <UpgradeRow
        testId="ad-offer-free-cash"
        icon={<Sparkles className="h-6 w-6" strokeWidth={2.6} />}
        iconTone="green"
        title="كيس ذهب فوري"
        stats={
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#e3f9dc] px-2 py-0.5 text-[11px] font-extrabold text-[#237a1f]">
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
            className={`abtn h-11 min-w-[96px] px-2.5 font-game ${
              freeCashCdRem > 0 ? 'abtn-gray' : 'abtn-orange'
            }`}
          >
            {freeCashCdRem > 0 ? (
              <span dir="ltr" className="txt-stroke-sm stroke-gray text-[13px] font-extrabold tabular-nums">
                {formatBoostTimer(freeCashCdRem)}
              </span>
            ) : (
              <>
                <Film className="h-4 w-4 text-white" strokeWidth={2.8} />
                <span className="txt-stroke-sm stroke-orange text-[13px] font-extrabold">احصل</span>
              </>
            )}
          </button>
        }
      />

      {/* Dev / Owner quick test button for Interstitial Forced Ad */}
      <div className="flex items-center justify-between gap-2 rounded-[14px] border-2 border-dashed border-[#d8c7a4] bg-[#f6efe0] px-2.5 py-2">
        <div className="text-[11px] font-extrabold text-[#6b5c42]">
          إعلانات إجبارية عُرضت: <span dir="ltr" className="text-[#26304d]">{adState.interstitialViewsCount}</span>
        </div>
        <button
          type="button"
          data-testid="test-interstitial-ad-btn"
          onClick={onTestInterstitial}
          className="abtn abtn-purple h-8 !rounded-[10px] !border-2 px-2.5 font-game"
        >
          <span className="txt-stroke-sm stroke-purple text-[11px] font-extrabold">تجربة إعلان إجباري</span>
        </button>
      </div>
    </ArcadePopup>
  );
};
