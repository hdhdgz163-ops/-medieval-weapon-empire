import React, { useState } from 'react';
import { isRealRewardedAdAvailable, showRealRewardedAd } from '../game/adProvider';
import { STRINGS } from '../game/i18n';
import { GoldenCheckoutOffer, LanguageCode } from '../game/types';
import { CoinSvg, WeaponIcon } from './WeaponIcons';

interface GoldenCustomerModalProps {
  offer: GoldenCheckoutOffer;
  language: LanguageCode;
  onResolveNormal: (txId: string) => void;
  onResolveTenX?: (txId: string) => void;
  onResolveAdReward: (txId: string, explicitRewardAmount?: number) => void;
  onAdFailed: () => void;
  onClose: () => void;
}

export const GoldenCustomerModal: React.FC<GoldenCustomerModalProps> = ({
  offer,
  language,
  onResolveNormal,
  onResolveTenX,
  onResolveAdReward,
  onAdFailed,
  onClose,
}) => {
  const t = STRINGS[language];
  const [busy, setBusy] = useState(false);
  const realSdkAvailable = isRealRewardedAdAvailable();
  const tenXPrice = offer.originalPrice * 10;

  const handleNormalSell = () => {
    if (busy) return;
    setBusy(true);
    onResolveNormal(offer.txId);
  };

  const handleTenXSell = () => {
    if (busy) return;
    setBusy(true);
    if (onResolveTenX) {
      onResolveTenX(offer.txId);
    } else {
      onResolveAdReward(offer.txId, tenXPrice);
    }
  };

  const handleRealAd = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await showRealRewardedAd('golden_customer');
      if (result === 'success') {
        onResolveAdReward(offer.txId);
      } else {
        setBusy(false);
        onAdFailed();
      }
    } catch {
      setBusy(false);
      onAdFailed();
    }
  };

  const handleSimulateSuccess = () => {
    if (busy) return;
    setBusy(true);
    onResolveAdReward(offer.txId);
  };

  const handleSimulateFail = () => {
    if (busy) return;
    onAdFailed();
  };

  return (
    <div
      dir={t.dir}
      data-testid="golden-customer-modal"
      className="fixed inset-0 z-[55] flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 7, 5, 0.78)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl border-2 border-[#f3c45d] shadow-2xl overflow-hidden animate-modal-pop"
        style={{ backgroundColor: 'rgba(24, 17, 12, 0.98)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#d9a243]/35 bg-[#332212]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#f3c45d]/20 border border-[#f3c45d]/70 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#ffd95e]" fill="currentColor">
                <path d="M3 18h18v2H3v-2zm0-2l2-9 4.5 4L12 5l2.5 6L19 7l2 9H3z" />
              </svg>
            </div>
            <div className="min-w-0">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f3c45d] text-[#24160c]">
                {t.goldenCustomerBadge}
              </span>
              <h2 className="text-base sm:text-lg font-extrabold text-[#fdf5e6] truncate">
                {t.goldenCustomerTitle}
              </h2>
            </div>
          </div>
          <button
            type="button"
            data-testid="golden-close-btn"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="w-9 h-9 rounded-xl btn-medieval-bronze flex items-center justify-center text-lg font-bold text-[#e6d7be] cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-4 flex flex-col gap-3.5">
          <p className="text-xs sm:text-sm text-[#d9c7aa] leading-relaxed">
            {t.goldenCustomerSubtitle}
          </p>

          {/* Requested Weapon Card */}
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[#d9a243]/35 bg-[#160f0a]">
            <div className="flex items-center gap-2.5 min-w-0">
              <WeaponIcon weaponId={offer.weaponId} className="w-8 h-8 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#fdf5e6] truncate">
                  {t.weapons[offer.weaponId].name}
                </div>
                <div className="text-[11px] text-[#bba88a]">
                  {t.sellPriceShort}: <span className="font-mono-num text-[#f3c45d]">{offer.originalPrice}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 text-sm font-extrabold text-[#f3c45d] font-mono-num shrink-0">
              <CoinSvg className="w-4 h-4" />
              <span>{offer.originalPrice}</span>
            </div>
          </div>

          {/* Option 1: Golden 10x Sell & Normal Sell */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="golden-tenx-sell-btn"
              disabled={busy}
              onClick={handleTenXSell}
              className="w-full min-h-[46px] px-3 py-2.5 rounded-xl btn-medieval-gold flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-60"
            >
              <CoinSvg className="w-4 h-4 shrink-0" />
              <span>{t.goldenTenXSellBtn(tenXPrice)}</span>
            </button>
            <button
              type="button"
              data-testid="golden-normal-sell-btn"
              disabled={busy}
              onClick={handleNormalSell}
              className="w-full min-h-[46px] px-3 py-2.5 rounded-xl btn-medieval-bronze flex items-center justify-center gap-1.5 text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-60"
            >
              <CoinSvg className="w-4 h-4 shrink-0" />
              <span>{t.goldenNormalSellBtn(offer.originalPrice)}</span>
            </button>
          </div>

          {/* Option 2: Real Ad SDK vs Explicit Preview Test Mode */}
          {realSdkAvailable ? (
            <button
              type="button"
              data-testid="golden-watch-ad-btn"
              disabled={busy}
              onClick={handleRealAd}
              className="w-full min-h-[50px] px-4 py-2.5 rounded-xl btn-medieval-gold flex items-center justify-center gap-2 text-sm sm:text-base font-extrabold cursor-pointer disabled:opacity-60"
            >
              <CoinSvg className="w-5 h-5 shrink-0" />
              <span>{t.goldenWatchAdBtn}</span>
            </button>
          ) : (
            <div
              data-testid="golden-preview-test-box"
              className="rounded-xl border border-[#f3c45d]/55 bg-[#2a1d11] p-3 flex flex-col gap-2"
            >
              <div className="text-xs font-extrabold text-[#f3c45d]">{t.goldenPreviewBoxTitle}</div>
              <p className="text-[11px] text-[#e6d7be] leading-snug">{t.goldenPreviewBoxDesc}</p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  data-testid="golden-sim-success-btn"
                  disabled={busy}
                  onClick={handleSimulateSuccess}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl btn-medieval-gold text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-60"
                >
                  {t.goldenSimulateSuccessBtn}
                </button>
                <button
                  type="button"
                  data-testid="golden-sim-fail-btn"
                  disabled={busy}
                  onClick={handleSimulateFail}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#e58478]/55 bg-[#3b1c18] hover:bg-[#4d241f] text-[#f5b7af] text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {t.goldenSimulateFailBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
