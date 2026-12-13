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
        icon={<Crown className="h-4 w-4 fill-white" strokeWidth={2.5} />}
        onClose={onClose}
        variant="card"
        closeTestId="golden-close-btn"
        dialogTestId="golden-customer-modal"
        maxWidth="max-w-[356px]"
      >
        <p className="px-1 text-center text-[11.5px] font-extrabold leading-snug text-[#6b5c42]">
          {t.goldenCustomerSubtitle}
        </p>

        {/* Requested Weapon Card */}
        <div className="arow flex items-center justify-between gap-2 rounded-[14px] p-2">
          <div className="flex min-w-0 items-center gap-2">
            <IconTile tone="gold" size="md">
              <WeaponIcon weaponId={offer.weaponId} className="h-6 w-6" />
            </IconTile>
            <div className="min-w-0">
              <div className="truncate font-game text-[14px] font-extrabold text-[#26304d]">
                {t.weapons[offer.weaponId].name}
              </div>
              <div className="text-[10.5px] font-bold text-[#7a6d52]">
                {t.sellPriceShort}: <span dir="ltr" className="text-[#c97a00]">{offer.originalPrice}</span>
              </div>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff2cc] px-2 py-0.5 text-[12px] font-extrabold text-[#9a5c00]">
            <ArcadeCoin className="h-3.5 w-3.5" />
            <span dir="ltr">{formatCompact(offer.originalPrice)}</span>
          </span>
        </div>

        {/* High-Converting Rewarded Video CTA */}
        <button
          type="button"
          data-testid="golden-watch-ad-btn"
          disabled={busy}
          onClick={handleWatchAd}
          className="abtn abtn-green h-10 w-full !rounded-[12px] !border-2 font-game"
        >
          <Film className="h-4 w-4 text-white" strokeWidth={2.8} />
          <span className="txt-stroke-sm stroke-green text-[14px] font-extrabold">
            {t.goldenWatchAdBtn}
          </span>
        </button>

        {/* Golden 10x Sell & Normal Sell */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            data-testid="golden-tenx-sell-btn"
            disabled={busy}
            onClick={handleTenXSell}
            className="abtn abtn-orange h-9 !rounded-[11px] !border-2 px-2 font-game"
          >
            <ArcadeCoin className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap txt-stroke-sm stroke-orange text-[11.5px] font-extrabold">
              {t.goldenTenXSellBtn(tenXPrice)}
            </span>
          </button>

          <button
            type="button"
            data-testid="golden-normal-sell-btn"
            disabled={busy}
            onClick={handleNormalSell}
            className="abtn abtn-cream h-9 !rounded-[11px] !border-2 px-2 font-game"
          >
            <ArcadeCoin className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap text-[11.5px] font-extrabold text-[#5b627a]">
              {t.goldenNormalSellBtn(offer.originalPrice)}
            </span>
          </button>
        </div>
      </ArcadePopup>
    </div>
  );
};
