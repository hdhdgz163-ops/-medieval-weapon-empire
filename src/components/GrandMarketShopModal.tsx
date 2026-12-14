import React from 'react';
import { Coins, Crown, Factory, Lock, Sparkles, Store } from 'lucide-react';
import {
  getMarketFactoryStats,
  getMarketShopBlueprint,
  GrandMarketWorldState,
  MarketFactoryId,
  MarketShopId,
} from '../game/grandMarketWorld';
import { ArcadePopup, BuyButton, UpgradeRow } from './ArcadeUI';

interface GrandMarketShopModalProps {
  visible: boolean;
  shopId: MarketShopId | null;
  world?: GrandMarketWorldState;
  gold: number;
  language: 'ar' | 'en';
  onFactoryAction: (shopId: MarketShopId, factoryId: MarketFactoryId) => void;
  onSellStock: (shopId: MarketShopId) => void;
  onUnlockShop: (shopId: MarketShopId) => void;
  onClose: () => void;
}

/**
 * Compact bottom-sheet popup for any Modular Grand Market shop:
 * - Shows independent factory lines (Shop #1 starts with 3 factories).
 * - Shows independent shop stock & revenue without touching Stage 1 economy.
 * - Allows unlocking future modular shop plots seamlessly without rebuilding the map.
 */
export const GrandMarketShopModal: React.FC<GrandMarketShopModalProps> = ({
  visible,
  shopId,
  world,
  gold,
  language,
  onFactoryAction,
  onSellStock,
  onUnlockShop,
  onClose,
}) => {
  if (!visible || !shopId || !world) return null;
  const shop = world.shops[shopId];
  const bp = getMarketShopBlueprint(shopId);
  if (!shop || !bp) return null;

  const isAr = language === 'ar';
  const totalReady = Object.values(shop.factories).reduce((sum, f) => sum + (f.built ? f.readyCount : 0), 0);
  const estimatedSale = bp.factories.reduce((sum, fBp) => {
    const f = shop.factories[fBp.id];
    if (!f || !f.built || f.readyCount <= 0) return sum;
    const stats = getMarketFactoryStats(fBp, f, shop);
    return sum + f.readyCount * stats.unitPrice;
  }, 0);

  return (
    <ArcadePopup
      title={isAr ? bp.nameAr : bp.nameEn}
      tone={shop.unlocked ? 'gold' : 'blue'}
      icon={<Store className="h-4 w-4" strokeWidth={2.8} />}
      gold={gold}
      onClose={onClose}
      closeTestId="grand-market-shop-close"
      dialogTestId={`grand-market-shop-modal-${shop.id}`}
    >
      {/* Shop summary banner */}
      <div className="arow flex items-center justify-between gap-2 rounded-[14px] px-2.5 py-2">
        <div className="min-w-0 flex-1">
          <div className="text-[12.5px] font-extrabold text-[#1e2747]">
            {isAr ? bp.subtitleAr : bp.subtitleEn}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10.5px] font-bold text-[#5b647d]">
            <span>
              {isAr
                ? `إيراد المتجر: ${shop.economy.totalRevenue.toLocaleString('en-US')}`
                : `Shop Revenue: ${shop.economy.totalRevenue.toLocaleString('en-US')}`}
            </span>
            <span>•</span>
            <span>
              {isAr
                ? `المبيعات: ${shop.economy.itemsSold}`
                : `Sold: ${shop.economy.itemsSold}`}
            </span>
          </div>
        </div>
        {shop.unlocked && (
          <button
            type="button"
            data-testid="grand-market-sell-btn"
            disabled={totalReady <= 0}
            onClick={() => onSellStock(shop.id)}
            className={`abtn ${totalReady > 0 ? 'abtn-green' : 'abtn-gray'} h-9 shrink-0 !rounded-[11px] !border-2 px-2.5`}
          >
            <Coins className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
            <span className="txt-stroke-sm stroke-green text-[12px] font-extrabold whitespace-nowrap">
              {totalReady > 0
                ? isAr
                  ? `بيع (${totalReady}) +${estimatedSale.toLocaleString('en-US')}`
                  : `Sell (${totalReady}) +${estimatedSale.toLocaleString('en-US')}`
                : isAr
                  ? 'المخزون 0'
                  : 'Stock 0'}
            </span>
          </button>
        )}
      </div>

      {/* Locked Future Modular Shop Plot */}
      {!shop.unlocked ? (
        <div className="arow flex flex-col items-center gap-2 rounded-[14px] px-3 py-3 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#1d2747] bg-[#e6ecf6] text-[#2f5fc4]">
            <Lock className="h-5 w-5" strokeWidth={2.8} />
          </div>
          <p className="text-[12px] font-bold text-[#4a536c]">
            {isAr
              ? 'قطعة متجر مستقلة داخل السوق الكبير — افتحها لتوسيع إمبراطوريتك بمصانع واقتصاد مستقل.'
              : 'Independent modular shop plot — unlock to expand your empire with its own factories and economy.'}
          </p>
          <BuyButton
            testId={`unlock-market-shop-${shop.id}`}
            state={gold >= bp.unlockCost ? 'ok' : 'no_gold'}
            cost={bp.unlockCost}
            label={isAr ? 'فتح المتجر' : 'Unlock Shop'}
            tone="gold"
            wide
            onClick={() => onUnlockShop(shop.id)}
          />
        </div>
      ) : (
        /* Unlocked Shop Factories (Shop #1 has 3 independent factories) */
        <div className="space-y-1.5">
          {bp.factories.map((fBp) => {
            const fState = shop.factories[fBp.id];
            if (!fState) return null;
            const stats = getMarketFactoryStats(fBp, fState, shop);
            const buyState = stats.isMaxLevel
              ? 'max'
              : gold >= stats.nextCost
                ? 'ok'
                : 'no_gold';
            return (
              <UpgradeRow
                key={fBp.id}
                testId={`gm-factory-row-${fBp.id}`}
                icon={
                  fState.built ? (
                    <Factory className="h-4 w-4 text-white" strokeWidth={2.8} />
                  ) : (
                    <Sparkles className="h-4 w-4 text-white" strokeWidth={2.8} />
                  )
                }
                iconTone={fState.built ? 'orange' : 'blue'}
                title={isAr ? fBp.nameAr : fBp.nameEn}
                badge={
                  <span className="rounded-md bg-[#f4ead6] px-1.5 py-[1px] text-[10px] font-extrabold text-[#6b4d12]">
                    {fState.built ? `Lv.${fState.level}` : isAr ? 'جديد' : 'New'}
                  </span>
                }
                pips={fState.built ? { level: fState.level, max: 5, tone: 'orange' } : undefined}
                progress01={
                  fState.built
                    ? Math.min(1, fState.readyCount / Math.max(1, stats.bufferCapacity))
                    : 0
                }
                stats={
                  <span className="inline-flex flex-wrap items-center gap-1.5 text-[10.5px] font-extrabold text-[#525b73]">
                    <span>
                      {isAr
                        ? `جاهز: ${fState.readyCount}/${stats.bufferCapacity}`
                        : `Ready: ${fState.readyCount}/${stats.bufferCapacity}`}
                    </span>
                    <span>•</span>
                    <span>
                      {isAr
                        ? `السعر: ${stats.unitPrice}`
                        : `Price: ${stats.unitPrice}`}
                    </span>
                  </span>
                }
                action={
                  <BuyButton
                    testId={`gm-factory-btn-${fBp.id}`}
                    state={buyState}
                    cost={stats.nextCost}
                    label={!fState.built ? (isAr ? 'بناء' : 'Build') : undefined}
                    maxLabel={isAr ? 'الأقصى' : 'MAX'}
                    tone={fState.built ? 'green' : 'gold'}
                    onClick={() => onFactoryAction(shop.id, fBp.id)}
                  />
                }
              />
            );
          })}
        </div>
      )}

      <div className="flex items-center justify-center gap-1 pt-0.5 text-[10.5px] font-bold text-[#6e768e]">
        <Crown className="h-3.5 w-3.5 text-[#d99316]" />
        <span>
          {isAr
            ? 'بيانات هذا المتجر ومصانعه مستقلة تماماً عن المتجر الأول'
            : 'This shop’s factories and economy are fully isolated from Stage 1'}
        </span>
      </div>
    </ArcadePopup>
  );
};
