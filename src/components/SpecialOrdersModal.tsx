import React, { useEffect, useState } from 'react';
import { isWeaponCraftableForTier, WEAPONS } from '../game/economy';
import { STRINGS } from '../game/i18n';
import {
  countOrderInFlightWeapons,
  getRemainingToCraftForOrderItem,
  isOrderReadyToDeliver,
  MAX_ACTIVE_ORDERS,
} from '../game/orders';
import { HudSnapshot, LanguageCode, SpecialOrder, WeaponId } from '../game/types';
import { CoinSvg, WeaponIcon } from './WeaponIcons';

interface SpecialOrdersModalProps {
  hud: HudSnapshot;
  language: LanguageCode;
  initialTab?: 'active' | 'board';
  onAcceptVisitor: () => void;
  onDeclineVisitor: () => void;
  onAcceptBoardOrder: (orderId: string) => void;
  onRefreshBoard: () => void;
  onAssignStock: (orderId: string, weaponId: WeaponId) => void;
  onCraftForOrder: (orderId: string, weaponId: WeaponId) => void;
  onDeliverOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  onClose: () => void;
}

export const SpecialOrdersModal: React.FC<SpecialOrdersModalProps> = ({
  hud,
  language,
  initialTab = 'active',
  onAcceptVisitor,
  onDeclineVisitor,
  onAcceptBoardOrder,
  onRefreshBoard,
  onAssignStock,
  onCraftForOrder,
  onDeliverOrder,
  onCancelOrder,
  onClose,
}) => {
  const t = STRINGS[language];
  const [tab, setTab] = useState<'active' | 'board'>(initialTab);
  const [cancelConfirmOrderId, setCancelConfirmOrderId] = useState<string | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const atLimit = hud.activeOrders.length >= MAX_ACTIVE_ORDERS;
  const visitor = hud.incomingSpecialOffer;

  const renderOrderRequirements = (order: SpecialOrder, interactive: boolean) => {
    return (
      <div className="flex flex-col gap-2">
        {order.items.map((item) => {
          const weaponDef = WEAPONS[item.weaponId];
          const remaining = Math.max(0, item.required - item.collected);
          const inStock = hud.inventory[item.weaponId] ?? 0;
          const inFlight = interactive
            ? countOrderInFlightWeapons(
                {
                  orderReadyBuffer: hud.orderReadyBuffer,
                  blacksmiths: hud.blacksmiths,
                  shopTier: hud.shopTier,
                },
                order.id,
                item.weaponId,
              ).totalInFlight
            : 0;
          const remainingToCraft = interactive
            ? getRemainingToCraftForOrderItem(
                {
                  orderReadyBuffer: hud.orderReadyBuffer,
                  blacksmiths: hud.blacksmiths,
                  shopTier: hud.shopTier,
                },
                order,
                item.weaponId,
              )
            : 0;
          const craftable = isWeaponCraftableForTier(item.weaponId, hud.shopTier);
          const canAffordCraft = hud.gold >= weaponDef.craftCost;
          const pct = Math.min(100, Math.round((item.collected / Math.max(1, item.required)) * 100));

          return (
            <div
              key={item.weaponId}
              className="rounded-xl border border-[#d9a243]/25 bg-[#150e0a] p-2.5 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <WeaponIcon weaponId={item.weaponId} className="w-6 h-6 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-[#fdf5e6] truncate">
                    {t.weapons[item.weaponId].name}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {inFlight > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#23394d] text-[#9ed0ff] font-bold">
                      +{inFlight} {t.craftingNow}
                    </span>
                  )}
                  <span
                    className={`text-xs font-extrabold font-mono-num ${
                      remaining === 0 ? 'text-[#7fd18b]' : 'text-[#f3c45d]'
                    }`}
                  >
                    {item.collected}/{item.required}
                  </span>
                </div>
              </div>

              {interactive && (
                <>
                  <div className="h-1.5 w-full rounded-full bg-[#0d0806] overflow-hidden border border-[#d9a243]/20">
                    <div
                      className={`h-full transition-all ${remaining === 0 ? 'bg-[#7fd18b]' : 'bg-[#f3c45d]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {remaining > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        data-testid={`order-use-stock-${order.id}-${item.weaponId}`}
                        disabled={inStock <= 0}
                        onClick={() => onAssignStock(order.id, item.weaponId)}
                        className="flex-1 min-w-[100px] min-h-[44px] px-2.5 py-1.5 rounded-lg btn-medieval-bronze text-xs font-bold cursor-pointer disabled:opacity-40"
                      >
                        {t.specialUseStockBtn} ({inStock})
                      </button>
                      <button
                        type="button"
                        data-testid={`order-craft-${order.id}-${item.weaponId}`}
                        disabled={!craftable || !canAffordCraft || remainingToCraft <= 0}
                        onClick={() => onCraftForOrder(order.id, item.weaponId)}
                        className="flex-1 min-w-[110px] min-h-[44px] px-2.5 py-1.5 rounded-lg btn-medieval-gold text-xs font-extrabold cursor-pointer disabled:opacity-40"
                      >
                        {t.specialCraftBtn} ({weaponDef.craftCost}g)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div
      dir={t.dir}
      data-testid="special-orders-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 7, 5, 0.78)' }}
    >
      <div
        className="w-full max-w-xl max-h-[88dvh] rounded-2xl border-2 border-[#d9a243]/70 shadow-2xl flex flex-col overflow-hidden animate-modal-pop"
        style={{ backgroundColor: 'rgba(22, 16, 12, 0.98)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#d9a243]/30 bg-[#2a1d13] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#d9a243]/20 border border-[#d9a243]/60 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#f3c45d]" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="13" y2="17" />
              </svg>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#fdf5e6] truncate">
              {t.specialOrdersTitle}
            </h2>
          </div>
          <button
            type="button"
            data-testid="orders-close-btn"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl btn-medieval-bronze flex items-center justify-center text-xl font-bold text-[#e6d7be] cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>

        {/* Incoming Special Customer Offer Banner */}
        {visitor && (
          <div
            data-testid="visitor-offer-banner"
            className="mx-3 mt-3 p-3 rounded-xl border-2 border-[#8ec7ff]/65 bg-[#162235] flex flex-col gap-2 shrink-0"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-extrabold text-[#8ec7ff]">
                  {t.specialVisitorBannerTitle} · {t.specialArchetypes[visitor.archetype]}
                </span>
                <span className="text-sm font-extrabold text-[#fdf5e6] truncate">
                  {t.specialOrderTitles[visitor.titleKey] ?? visitor.titleKey}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    visitor.timingKind === 'timed'
                      ? 'bg-[#4f2d19] text-[#f7cb67]'
                      : 'bg-[#1d3f2a] text-[#9ef0b5]'
                  }`}
                >
                  {visitor.timingKind === 'timed' && visitor.durationSeconds
                    ? t.specialTimedLabel(visitor.durationSeconds)
                    : t.specialUntimedLabel}
                </span>
                <span dir="ltr" className="flex items-center gap-1 text-xs font-extrabold text-[#f3c45d] font-mono-num">
                  <CoinSvg className="w-3.5 h-3.5" />
                  +{visitor.rewardGold}
                </span>
              </div>
            </div>

            {renderOrderRequirements(visitor, false)}

            {atLimit && (
              <div className="text-[11px] font-bold text-[#f5b7af] bg-[#3d1c18] px-2.5 py-1.5 rounded-lg border border-[#e58478]/50">
                {t.specialMaxActiveWarning}
              </div>
            )}

            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                data-testid="visitor-accept-btn"
                onClick={onAcceptVisitor}
                className="flex-1 min-h-[44px] px-3 py-2 rounded-xl btn-medieval-gold text-xs font-extrabold cursor-pointer"
              >
                {t.specialAcceptBtn}
              </button>
              <button
                type="button"
                data-testid="visitor-decline-btn"
                onClick={onDeclineVisitor}
                className="min-h-[44px] px-3 py-2 rounded-xl btn-medieval-bronze text-xs font-bold cursor-pointer"
              >
                {t.specialDeclineBtn}
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex items-center gap-2 px-3 pt-3 shrink-0">
          <button
            type="button"
            data-testid="orders-tab-active"
            onClick={() => setTab('active')}
            className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
              tab === 'active' ? 'btn-medieval-gold' : 'btn-medieval-bronze'
            }`}
          >
            {t.specialTabActive} ({hud.activeOrders.length}/{MAX_ACTIVE_ORDERS})
          </button>
          <button
            type="button"
            data-testid="orders-tab-board"
            onClick={() => setTab('board')}
            className={`flex-1 min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
              tab === 'board' ? 'btn-medieval-gold' : 'btn-medieval-bronze'
            }`}
          >
            {t.specialTabBoard} ({hud.boardOrders.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
          {tab === 'active' ? (
            hud.activeOrders.length === 0 ? (
              <div className="rounded-xl border border-[#d9a243]/25 bg-[#150e0a] p-5 text-center flex flex-col items-center gap-3">
                <p className="text-xs sm:text-sm text-[#bba88a]">{t.specialNoActiveOrders}</p>
                <button
                  type="button"
                  onClick={() => setTab('board')}
                  className="px-4 py-2 rounded-xl btn-medieval-gold text-xs font-extrabold cursor-pointer"
                >
                  {t.specialTabBoard}
                </button>
              </div>
            ) : (
              hud.activeOrders.map((order) => {
                const readyToDeliver = isOrderReadyToDeliver(order);
                const confirmingCancel = cancelConfirmOrderId === order.id;

                return (
                  <div
                    key={order.id}
                    data-testid={`active-order-card-${order.id}`}
                    className="rounded-2xl border border-[#d9a243]/45 bg-[#1d140e] p-3 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#332418] text-[#e6d7be]">
                            {t.specialArchetypes[order.archetype]}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono-num ${
                              order.timingKind === 'timed'
                                ? (order.remainingSeconds ?? 0) <= 20
                                  ? 'bg-[#5c1e18] text-[#ffb0a6]'
                                  : 'bg-[#4f2d19] text-[#f7cb67]'
                                : 'bg-[#1d3f2a] text-[#9ef0b5]'
                            }`}
                          >
                            {order.timingKind === 'timed'
                              ? t.specialTimedLabel(Math.max(0, Math.ceil(order.remainingSeconds ?? 0)))
                              : t.specialUntimedLabel}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold text-[#fdf5e6] mt-1 truncate">
                          {t.specialOrderTitles[order.titleKey] ?? order.titleKey}
                        </h3>
                      </div>

                      <div className="flex flex-col items-end shrink-0">
                        <span className="text-[10px] text-[#bba88a]">{t.specialRewardLabel}</span>
                        <div dir="ltr" className="flex items-center gap-1 text-sm sm:text-base font-extrabold text-[#f3c45d] font-mono-num">
                          <CoinSvg className="w-4 h-4" />
                          <span>+{order.rewardGold}</span>
                        </div>
                      </div>
                    </div>

                    {renderOrderRequirements(order, true)}

                    {confirmingCancel ? (
                      <div
                        data-testid={`cancel-confirm-box-${order.id}`}
                        className="rounded-xl border border-[#e58478]/65 bg-[#381915] p-3 flex flex-col gap-2"
                      >
                        <div className="text-xs font-extrabold text-[#ffb8ae]">
                          {t.specialCancelConfirmTitle}
                        </div>
                        <p className="text-[11px] text-[#f5d0cb] leading-snug">
                          {t.specialCancelConfirmBody}
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-testid={`order-cancel-confirm-btn-${order.id}`}
                            onClick={() => {
                              setCancelConfirmOrderId(null);
                              onCancelOrder(order.id);
                            }}
                            className="flex-1 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#9c2b20] hover:bg-[#b53326] text-white text-xs font-extrabold cursor-pointer"
                          >
                            {t.specialCancelConfirmYes}
                          </button>
                          <button
                            type="button"
                            onClick={() => setCancelConfirmOrderId(null)}
                            className="min-h-[36px] px-3 py-1.5 rounded-lg btn-medieval-bronze text-xs font-bold cursor-pointer"
                          >
                            {t.confirmCancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          data-testid={`order-deliver-btn-${order.id}`}
                          disabled={!readyToDeliver}
                          onClick={() => onDeliverOrder(order.id)}
                          className={`flex-1 min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-40 ${
                            readyToDeliver ? 'btn-medieval-gold animate-gold-pulse' : 'btn-medieval-bronze'
                          }`}
                        >
                          {readyToDeliver ? `${t.specialDeliverBtn} (+${order.rewardGold}g)` : t.specialDeliverBtn}
                        </button>
                        <button
                          type="button"
                          data-testid={`order-cancel-btn-${order.id}`}
                          onClick={() => setCancelConfirmOrderId(order.id)}
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-[#e58478]/50 bg-[#361b18] hover:bg-[#492520] text-[#f5b7af] text-xs font-bold cursor-pointer"
                        >
                          {t.specialCancelBtn}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                {atLimit ? (
                  <div
                    data-testid="board-max-warning"
                    className="flex-1 text-[11px] font-bold text-[#f5b7af] bg-[#3d1c18] px-2.5 py-1.5 rounded-lg border border-[#e58478]/50"
                  >
                    {t.specialMaxActiveWarning}
                  </div>
                ) : (
                  <div className="flex-1" />
                )}
                <button
                  type="button"
                  data-testid="board-refresh-btn"
                  onClick={onRefreshBoard}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl btn-medieval-bronze text-xs font-bold cursor-pointer shrink-0"
                >
                  {t.specialRefreshBoardBtn}
                </button>
              </div>

              {hud.boardOrders.length === 0 ? (
                <div className="rounded-xl border border-[#d9a243]/25 bg-[#150e0a] p-5 text-center text-xs text-[#bba88a]">
                  {t.specialNoBoardOrders}
                </div>
              ) : (
                hud.boardOrders.map((order) => (
                  <div
                    key={order.id}
                    data-testid={`board-order-card-${order.id}`}
                    className="rounded-2xl border border-[#d9a243]/40 bg-[#1d140e] p-3 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#332418] text-[#e6d7be]">
                            {t.specialArchetypes[order.archetype]}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full font-mono-num ${
                              order.timingKind === 'timed'
                                ? 'bg-[#4f2d19] text-[#f7cb67]'
                                : 'bg-[#1d3f2a] text-[#9ef0b5]'
                            }`}
                          >
                            {order.timingKind === 'timed' && order.durationSeconds
                              ? t.specialTimedLabel(order.durationSeconds)
                              : t.specialUntimedLabel}
                          </span>
                        </div>
                        <h3 className="text-sm font-extrabold text-[#fdf5e6] mt-1 truncate">
                          {t.specialOrderTitles[order.titleKey] ?? order.titleKey}
                        </h3>
                      </div>

                      <div dir="ltr" className="flex items-center gap-1 text-sm font-extrabold text-[#f3c45d] font-mono-num shrink-0">
                        <CoinSvg className="w-4 h-4" />
                        <span>+{order.rewardGold}</span>
                      </div>
                    </div>

                    {renderOrderRequirements(order, false)}

                    <button
                      type="button"
                      data-testid={`board-accept-btn-${order.id}`}
                      onClick={() => onAcceptBoardOrder(order.id)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl btn-medieval-gold text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      {t.specialAcceptBtn}
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
