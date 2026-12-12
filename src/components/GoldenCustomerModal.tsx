import React, { useState } from 'react';
import { Crown, Film } from 'lucide-react';
import { isRealRewardedAdAvailable, showRealRewardedAd } from '../game/adProvider';
import { STRINGS } from '../game/i18n';
import { GoldenCheckoutOffer, LanguageCode } from '../game/types';
import { ArcadeCoin, ArcadePopup, formatCompact, IconTile } from './ArcadeUI';
import { WeaponIcon } from './WeaponIcons';

interface GoldenCustomerModalProps {
  offer: GoldenCheckoutOffer;
  language: LanguageCode;
  onResolveNormal: (txId: string) => void;
  onResolveTenX?: (txId: string) => void;
  onResolveAdReward: (txId: string, explicitRewardAmount?: number) => void;
  onWatchRewardedAd?: (onSuccess: () => void) => void;
  onAdFailed: () => void;
  onClose: () => void;
}

export const GoldenCustomerModal: React.FC<GoldenCustomerModalProps> = ({
  offer,
  language,
  onResolveNormal,
  onResolveTenX,
  onResolveAdReward,
  onWatchRewardedAd,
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

  const handleWatchAd = async () => {
    if (busy) return;
    if (realSdkAvailable) {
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
      return;
    }

    if (onWatchRewardedAd) {
      onWatchRewardedAd(() => onResolveAdReward(offer.txId));
      return;
    }

    setBusy(true);
    onResolveAdReward(offer.txId);
  };

  return (
    <div dir={t.dir}>
      <ArcadePopup
        title={t.goldenCustomerTitle}
        tone="gold"
        icon={<Crown className="h-5 w-5 fill-white" strokeWidth={2.5} />}
        onClose={onClose}
        closeTestId="golden-close-btn"
        dialogTestId="golden-customer-modal"
        maxWidth="max-w-[380px]"
      >
        <p className="px-1 text-center text-[12px] font-extrabold leading-relaxed text-[#6b5c42]">
          {t.goldenCustomerSubtitle}
        </p>

        {/* Requested Weapon Card */}
        <div className="arow flex items-center justify-between gap-2.5 rounded-[16px] p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconTile tone="gold" size="md">
              <WeaponIcon weaponId={offer.weaponId} className="h-7 w-7" />
            </IconTile>
            <div className="min-w-0">
              <div className="truncate font-game text-[15px] font-extrabold text-[#26304d]">
                {t.weapons[offer.weaponId].name}
              </div>
              <div className="text-[11px] font-bold text-[#7a6d52]">
                {t.sellPriceShort}: <span dir="ltr" className="text-[#c97a00]">{offer.originalPrice}</span>
              </div>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff2cc] px-2.5 py-1 text-[13px] font-extrabold text-[#9a5c00]">
            <ArcadeCoin className="h-4 w-4" />
            <span dir="ltr">{formatCompact(offer.originalPrice)}</span>
          </span>
        </div>

        {/* High-Converting Rewarded Video CTA */}
        <button
          type="button"
          data-testid="golden-watch-ad-btn"
          disabled={busy}
          onClick={handleWatchAd}
          className="abtn abtn-green h-12 w-full font-game"
        >
          <Film className="h-5 w-5 text-white" strokeWidth={2.8} />
          <span className="txt-stroke-sm stroke-green text-[15px] font-extrabold">
            {t.goldenWatchAdBtn}
          </span>
        </button>

        {/* Golden 10x Sell & Normal Sell */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="golden-tenx-sell-btn"
            disabled={busy}
            onClick={handleTenXSell}
            className="abtn abtn-orange h-11 px-2 font-game"
          >
            <ArcadeCoin className="h-4 w-4" />
            <span className="txt-stroke-sm stroke-orange text-[12px] font-extrabold">
              {t.goldenTenXSellBtn(tenXPrice)}
            </span>
          </button>

          <button
            type="button"
            data-testid="golden-normal-sell-btn"
            disabled={busy}
            onClick={handleNormalSell}
            className="abtn abtn-cream h-11 px-2 font-game"
          >
            <ArcadeCoin className="h-4 w-4" />
            <span className="text-[12px] font-extrabold text-[#5b627a]">
              {t.goldenNormalSellBtn(offer.originalPrice)}
            </span>
          </button>
        </div>
      </ArcadePopup>
    </div>
  );
};
