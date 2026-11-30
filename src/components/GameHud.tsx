import React, { useEffect, useRef, useState } from 'react';
import { BLACKSMITH_UNLOCK_COSTS, OFFICE_UNLOCK_COST } from '../game/economy';
import { STRINGS } from '../game/i18n';
import { GameSettings } from '../game/settings';
import { HudSnapshot, RackCategoryId } from '../game/types';
import { VirtualJoystick } from './VirtualJoystick';
import { AnvilSvg, CoinSvg, ShopDoorIcon, SwordSvg, UpgradeIcon, WeaponIcon } from './WeaponIcons';
import type { ManagementTab } from './ShopManagementSheet';

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  hudHidden: boolean;
  toast: { message: string; tone: 'gold' | 'craft' | 'upgrade' | 'warn' } | null;
  upgradedBannerTier: 2 | 3 | null;
  goldenRewardReveal: number | null;
  onToggleHudHidden: () => void;
  onToggleCameraMode: () => void;
  onToggleShopOpen: () => void;
  onUpgradeShopTier: () => void;
  onOpenManageShop: (tab?: ManagementTab) => void;
  onOpenOrders: (initialTab?: 'active' | 'board') => void;
  onOpenGoldenOffer: () => void;
  onJoystickChange: (dx: number, dy: number) => void;
  onPrimaryInteract: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  settings,
  hudHidden,
  toast,
  upgradedBannerTier,
  goldenRewardReveal,
  onToggleHudHidden,
  onToggleCameraMode,
  onToggleShopOpen,
  onUpgradeShopTier,
  onOpenManageShop,
  onOpenOrders,
  onOpenGoldenOffer,
  onJoystickChange,
  onPrimaryInteract,
  onPause,
}) => {
  const t = STRINGS[settings.language];
  const isFirstPerson = settings.cameraMode === 'first';

  // Door button 2-second hold tooltip state (never shown permanently)
  const [doorTooltipVisible, setDoorTooltipVisible] = useState(false);
  const doorHoldTimerRef = useRef<number | null>(null);
  const doorHideTimerRef = useRef<number | null>(null);
  const doorLongPressedRef = useRef(false);
  const doorPointerStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (doorHoldTimerRef.current) window.clearTimeout(doorHoldTimerRef.current);
      if (doorHideTimerRef.current) window.clearTimeout(doorHideTimerRef.current);
    };
  }, []);

  const clearDoorHoldTimer = () => {
    if (doorHoldTimerRef.current) {
      window.clearTimeout(doorHoldTimerRef.current);
      doorHoldTimerRef.current = null;
    }
  };

  const handleDoorPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    doorLongPressedRef.current = false;
    doorPointerStartRef.current = { x: e.clientX, y: e.clientY };
    clearDoorHoldTimer();
    doorHoldTimerRef.current = window.setTimeout(() => {
      doorLongPressedRef.current = true;
      setDoorTooltipVisible(true);
      if (doorHideTimerRef.current) window.clearTimeout(doorHideTimerRef.current);
      doorHideTimerRef.current = window.setTimeout(() => {
        setDoorTooltipVisible(false);
      }, 1700);
    }, 2000);
  };

  const handleDoorPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!doorPointerStartRef.current) return;
    if (
      Math.hypot(
        e.clientX - doorPointerStartRef.current.x,
        e.clientY - doorPointerStartRef.current.y,
      ) > 12
    ) {
      clearDoorHoldTimer();
    }
  };

  const handleDoorPointerEnd = () => {
    clearDoorHoldTimer();
    doorPointerStartRef.current = null;
  };

  const leadSmith = hud.blacksmiths[0];
  const leadCraft = leadSmith?.activeCraft ?? hud.activeCraft;
  const craftPercent = leadCraft
    ? Math.min(100, Math.round((leadCraft.elapsed / Math.max(0.01, leadCraft.duration)) * 100))
    : 0;

  const checkoutPercent = hud.checkoutProgress.active
    ? Math.min(
        100,
        Math.round(
          (hud.checkoutProgress.progress / Math.max(0.05, hud.checkoutProgress.duration)) * 100,
        ),
      )
    : 0;

  const getInteractInfo = (): { label: string; highlight: boolean } | null => {
    const zone = hud.nearbyZone;
    if (!zone) return null;

    switch (zone.zone) {
      case 'checkout':
        if (hud.waitingQueueCount > 0) {
          return { label: t.interactServeCustomer, highlight: true };
        }
        return { label: t.interactCheckoutEmpty, highlight: false };
      case 'smith_0':
      case 'smith_1':
      case 'smith_2': {
        const idx = zone.smithIndex ?? 0;
        const smith = hud.blacksmiths[idx];
        if (!smith.unlocked) {
          const cost = zone.cost ?? BLACKSMITH_UNLOCK_COSTS[idx];
          return { label: t.interactUnlockSmith(idx + 1, cost), highlight: zone.enabled };
        }
        return {
          label: smith.activeCraft
            ? t.interactHammerSmith(idx + 1)
            : t.interactOpenSmith(idx + 1),
          highlight: Boolean(smith.activeCraft),
        };
      }
      case 'forge_pickup': {
        const regularReady = Object.values(hud.readyBuffer).reduce((a, b) => a + b, 0);
        if (regularReady === 0 && hud.orderReadyBuffer.length > 0) {
          return { label: t.interactPickUpOrderReady, highlight: true };
        }
        return { label: t.interactPickUpReady, highlight: true };
      }
      case 'rack_swords':
      case 'rack_daggers':
      case 'rack_heavy': {
        const wId = zone.weaponId;
        if (wId && hud.playerCarrying === wId && !hud.playerCarryingOrderId) {
          return { label: t.interactPlaceOnRack(t.weapons[wId].name), highlight: true };
        }
        const catId: RackCategoryId =
          zone.zone === 'rack_swords'
            ? 'swords'
            : zone.zone === 'rack_daggers'
              ? 'daggers'
              : 'heavy';
        return { label: t.interactCraftCategory(t.categories[catId]), highlight: false };
      }
      case 'rack_wood_clearance': {
        const wId = zone.weaponId;
        if (wId && hud.playerCarrying === wId && !hud.playerCarryingOrderId) {
          return { label: t.interactPlaceOnRack(t.weapons[wId].name), highlight: true };
        }
        return {
          label: hud.shopTier >= 3 ? t.interactLegacyClearanceRack : t.interactWoodClearanceRack,
          highlight: false,
        };
      }
      case 'office_door':
        return { label: t.interactUnlockOffice(OFFICE_UNLOCK_COST), highlight: zone.enabled };
      case 'office_desk':
        return { label: t.interactOpenOffice, highlight: true };
      case 'order_board':
        return { label: t.interactOrderBoard, highlight: true };
      case 'order_collection':
        if (hud.playerCarrying && hud.playerCarryingOrderId) {
          return {
            label: t.interactPlaceOrderWeapon(t.weapons[hud.playerCarrying].name),
            highlight: true,
          };
        }
        return { label: t.interactOrderCollectionInspect, highlight: false };
      case 'special_customer':
        return { label: t.interactSpecialVisitor, highlight: true };
    }
  };

  const interactInfo = getInteractInfo();
  const doorAriaLabel = hud.shopOpen ? t.closeShopTooltip : t.openShopTooltip;

  if (hudHidden) {
    return (
      <div
        dir={t.dir}
        className="fixed inset-0 z-20 pointer-events-none safe-hud-padding flex justify-end items-start gap-1.5 p-2.5 sm:p-4"
      >
        {isFirstPerson && (
          <div
            data-testid="fp-reticle"
            className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
          >
            <div
              className={`w-2 h-2 rounded-full border transition-transform ${
                interactInfo
                  ? 'scale-125 bg-[#f3c45d] border-[#261a12] shadow-[0_0_8px_rgba(243,196,93,0.9)]'
                  : 'bg-white/80 border-[#18110d]/70'
              }`}
            />
          </div>
        )}
        <button
          type="button"
          tabIndex={-1}
          data-testid="camera-mode-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleCameraMode();
          }}
          aria-label={t.switchCameraAria}
          className={`pointer-events-auto min-h-[38px] px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold cursor-pointer opacity-90 hover:opacity-100 ${
            isFirstPerson ? 'btn-medieval-gold' : 'btn-medieval-bronze'
          }`}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
          <span>{isFirstPerson ? t.cameraFirstPerson : t.cameraThirdPerson}</span>
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-testid="toggle-hud-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleHudHidden();
          }}
          aria-label={t.showHudBtn}
          className="pointer-events-auto btn-medieval-bronze min-h-[38px] px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold cursor-pointer opacity-85 hover:opacity-100"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#f3c45d]" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>{t.showHudBtn}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-20 pointer-events-none safe-hud-padding flex flex-col justify-between p-2 sm:p-3.5"
    >
      {isFirstPerson && (
        <div
          data-testid="fp-reticle"
          className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
        >
          <div
            className={`w-2.5 h-2.5 rounded-full border transition-transform ${
              interactInfo
                ? 'scale-125 bg-[#f3c45d] border-[#261a12] shadow-[0_0_8px_rgba(243,196,93,0.9)]'
                : 'bg-white/80 border-[#18110d]/70'
            }`}
          />
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex items-start justify-between gap-2 w-full">
          {/* 6-Stat Compact Header */}
          <div
            data-testid="hud-top-bar"
            className="panel-medieval pointer-events-auto flex-1 min-w-0 max-w-full sm:max-w-fit rounded-2xl px-2.5 py-1.5 sm:px-3.5 sm:py-2"
          >
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-x-2 sm:gap-x-3.5 gap-y-1 text-center sm:text-start">
              {/* 1. Gold */}
              <div className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1.5 min-w-0">
                <CoinSvg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 hidden sm:block" />
                <div className="min-w-0">
                  <div className="text-[9px] sm:text-[10px] leading-none text-[#bba88a] truncate">
                    {t.goldLabel}
                  </div>
                  <div
                    data-testid="hud-gold"
                    className="text-xs sm:text-sm font-extrabold text-[#f3c45d] font-mono-num leading-tight"
                  >
                    {Math.round(hud.gold)}
                  </div>
                </div>
              </div>

              {/* 2. Profit */}
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] leading-none text-[#bba88a] truncate">
                  {t.profitLabel}
                </div>
                <div
                  data-testid="hud-profit"
                  className={`text-xs sm:text-sm font-bold font-mono-num leading-tight ${
                    hud.totalProfit >= 0 ? 'text-[#7fd18b]' : 'text-[#e58478]'
                  }`}
                >
                  {hud.totalProfit >= 0
                    ? `+${Math.round(hud.totalProfit)}`
                    : Math.round(hud.totalProfit)}
                </div>
              </div>

              {/* 3. Customers */}
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] leading-none text-[#bba88a] truncate">
                  {t.servedLabel}
                </div>
                <div
                  data-testid="hud-served"
                  className="text-xs sm:text-sm font-bold font-mono-num text-[#fdf5e6] leading-tight"
                >
                  {hud.customersServed}
                </div>
              </div>

              {/* 4. Orders */}
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] leading-none text-[#bba88a] truncate">
                  {t.ordersLabel}
                </div>
                <div
                  data-testid="hud-queue"
                  className={`text-xs sm:text-sm font-bold font-mono-num leading-tight ${
                    hud.waitingQueueCount > 0 ? 'text-[#f3c45d]' : 'text-[#fdf5e6]'
                  }`}
                >
                  {hud.waitingQueueCount}
                </div>
              </div>

              {/* 5. Blacksmith #1 Level */}
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] leading-none text-[#bba88a] truncate">
                  {t.smithsLabel}
                </div>
                <div
                  data-testid="hud-smiths"
                  className="text-xs sm:text-sm font-bold font-mono-num text-[#f3c45d] leading-tight"
                >
                  Lv.{leadSmith.level}
                </div>
              </div>

              {/* 6. Shop Level & Tier */}
              <div className="min-w-0">
                <div className="text-[9px] sm:text-[10px] leading-none text-[#bba88a] truncate">
                  {t.shopLevelLabel}
                </div>
                <div
                  data-testid="hud-shop-level"
                  className="text-xs sm:text-sm font-bold font-mono-num text-[#9ed0ff] leading-tight"
                >
                  Lv.{hud.shopLevel}
                </div>
              </div>
            </div>
          </div>

          {/* Fixed Corner Controls: Shop Door (icon-only + 2s hold tooltip) + Camera + Hide UI + Pause */}
          <div className="pointer-events-auto flex items-start gap-1.5 shrink-0">
            {/* Compact Square Shop Door Toggle Button (NO permanent label!) */}
            <div className="relative flex flex-col items-center">
              <button
                type="button"
                tabIndex={-1}
                data-testid="shop-door-btn"
                data-shop-open={hud.shopOpen ? 'true' : 'false'}
                aria-label={doorAriaLabel}
                aria-pressed={hud.shopOpen}
                onPointerDown={handleDoorPointerDown}
                onPointerMove={handleDoorPointerMove}
                onPointerUp={handleDoorPointerEnd}
                onPointerCancel={handleDoorPointerEnd}
                onPointerLeave={handleDoorPointerEnd}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (doorLongPressedRef.current) {
                    doorLongPressedRef.current = false;
                    return;
                  }
                  setDoorTooltipVisible(false);
                  onToggleShopOpen();
                }}
                className={`min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                  hud.shopOpen
                    ? 'btn-medieval-bronze border-[#7fd18b]/55'
                    : 'bg-[#4f221c] border border-[#e58478]/65 hover:bg-[#612a22]'
                }`}
              >
                <ShopDoorIcon open={hud.shopOpen} className="w-5 h-5" />
              </button>

              {doorTooltipVisible && (
                <div
                  role="tooltip"
                  data-testid="shop-door-tooltip"
                  className="pointer-events-none absolute top-full mt-1.5 z-40 px-2.5 py-1 rounded-lg border border-[#d9a243]/60 text-xs font-extrabold text-[#fdf5e6] whitespace-nowrap shadow-xl animate-modal-pop"
                  style={{ backgroundColor: 'rgba(20, 14, 10, 0.96)' }}
                >
                  {doorAriaLabel}
                </div>
              )}
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="camera-mode-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCameraMode();
              }}
              aria-label={t.switchCameraAria}
              className={`min-h-[38px] sm:min-h-[42px] px-2 sm:px-3 rounded-xl flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold cursor-pointer ${
                isFirstPerson ? 'btn-medieval-gold' : 'btn-medieval-bronze'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className={`w-4 h-4 shrink-0 ${isFirstPerson ? 'text-[#241811]' : 'text-[#f3c45d]'}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
              <span className="hidden sm:inline whitespace-nowrap">
                {isFirstPerson ? t.cameraFirstPerson : t.cameraThirdPerson}
              </span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="toggle-hud-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleHudHidden();
              }}
              aria-label={t.hideHudBtn}
              className="btn-medieval-bronze min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] px-2 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 text-[#e6d7be]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="pause-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label={t.pauseGame}
              className="btn-medieval-bronze min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] px-2 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#f3c45d]" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>
          </div>
        </div>

        {/* FLOATING CONTEXTUAL FEEDBACK + TIER 2/3 CELEBRATION + TIER UPGRADE CTAS */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-none">
          {upgradedBannerTier !== null && (
            <div
              data-testid={
                upgradedBannerTier >= 3 ? 'tier3-celebration-banner' : 'tier2-celebration-banner'
              }
              className="animate-modal-pop px-5 py-3 rounded-2xl border-2 border-[#f3c45d] text-center shadow-2xl max-w-md"
              style={{ backgroundColor: 'rgba(26, 18, 12, 0.96)' }}
            >
              <div className="text-base sm:text-lg font-extrabold text-[#f3c45d]">
                {upgradedBannerTier >= 3 ? t.tier3CelebrationTitle : t.tier2CelebrationTitle}
              </div>
              <div className="text-xs sm:text-sm text-[#fdf5e6] mt-0.5">
                {upgradedBannerTier >= 3 ? t.tier3CelebrationSubtitle : t.tier2CelebrationSubtitle}
              </div>
            </div>
          )}

          {hud.tier2Eligibility.eligible && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="upgrade-shop-tier2-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpgradeShopTier();
              }}
              className="pointer-events-auto btn-medieval-gold animate-gold-pulse min-h-[46px] px-5 py-2 rounded-2xl font-extrabold text-sm sm:text-base tracking-wide shadow-xl cursor-pointer flex items-center gap-2"
            >
              <AnvilSvg className="w-5 h-5 shrink-0 text-[#261a12]" />
              <span>{t.upgradeToTier2Btn}</span>
            </button>
          )}

          {hud.tier3Eligibility.eligible && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="upgrade-shop-tier3-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpgradeShopTier();
              }}
              className="pointer-events-auto btn-medieval-gold animate-gold-pulse min-h-[46px] px-5 py-2 rounded-2xl font-extrabold text-sm sm:text-base tracking-wide shadow-xl cursor-pointer flex items-center gap-2"
            >
              <AnvilSvg className="w-5 h-5 shrink-0 text-[#261a12]" />
              <span>{t.upgradeToTier3Btn}</span>
            </button>
          )}

          {hud.goldenOffer && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="golden-offer-banner-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenGoldenOffer();
              }}
              className="pointer-events-auto btn-medieval-gold animate-gold-pulse min-h-[40px] px-4 py-1.5 rounded-xl font-extrabold text-xs sm:text-sm shadow-xl cursor-pointer flex items-center gap-2"
            >
              <CoinSvg className="w-4 h-4 shrink-0 text-[#261a12]" />
              <span>{t.goldenBannerWaiting}</span>
            </button>
          )}

          {hud.incomingSpecialOffer && !hud.goldenOffer && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="visitor-offer-banner-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenOrders('active');
              }}
              className="pointer-events-auto px-3.5 py-1.5 rounded-xl border border-[#8ec7ff]/75 bg-[#16243a] text-[#d8ecff] font-extrabold text-xs sm:text-sm shadow-lg cursor-pointer"
            >
              {t.specialVisitorBannerTitle}
            </button>
          )}

          {goldenRewardReveal !== null && (
            <div
              data-testid="golden-reward-reveal"
              className="pointer-events-none animate-modal-pop animate-gold-pulse px-5 py-3 rounded-2xl border-2 border-[#ffd86b] shadow-2xl flex items-center gap-3"
              style={{ backgroundColor: 'rgba(34, 22, 10, 0.96)' }}
            >
              <div className="w-10 h-10 rounded-xl bg-[#f3c45d]/25 border border-[#ffd86b]/80 flex items-center justify-center shrink-0">
                <CoinSvg className="w-6 h-6 text-[#ffd95e]" />
              </div>
              <div className="flex flex-col text-start">
                <span className="text-xs sm:text-sm font-extrabold text-[#ffd95e]">
                  {t.goldenRevealTitle}
                </span>
                <span className="text-[11px] text-[#e6d7be]">{t.goldenRevealSubtitle}</span>
              </div>
              <div
                dir="ltr"
                data-testid="golden-reward-reveal-amount"
                className="text-lg sm:text-xl font-black text-[#ffe178] font-mono-num shrink-0"
              >
                +{goldenRewardReveal}
              </div>
            </div>
          )}

          {toast && upgradedBannerTier === null && goldenRewardReveal === null && (
            <div
              className={`animate-modal-pop px-3.5 py-1.5 rounded-xl border text-xs sm:text-sm font-bold shadow-lg ${
                toast.tone === 'gold'
                  ? 'border-[#f3c45d]/70 text-[#f7cb67]'
                  : toast.tone === 'craft'
                    ? 'border-[#8ab4d8]/60 text-[#d8ebfc]'
                    : toast.tone === 'upgrade'
                      ? 'border-[#7fd18b]/60 text-[#a8ebc1]'
                      : 'border-[#e58478]/70 text-[#f5b7af]'
              }`}
              style={{ backgroundColor: 'rgba(24, 17, 13, 0.94)' }}
            >
              {toast.message}
            </div>
          )}

          {hud.checkoutProgress.active && (
            <div
              data-testid="checkout-progress-bar"
              className="w-52 sm:w-64 px-3 py-1.5 rounded-xl border border-[#f3c45d]/65 shadow-lg"
              style={{ backgroundColor: 'rgba(24, 17, 13, 0.94)' }}
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#f3c45d] mb-1">
                <span>{t.checkoutProgressLabel}</span>
                <span className="font-mono-num">{checkoutPercent}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#120c08] overflow-hidden border border-[#d9a243]/30">
                <div
                  className="h-full bg-[#7fd18b] transition-all duration-75"
                  style={{ width: `${checkoutPercent}%` }}
                />
              </div>
            </div>
          )}

          {hud.playerCarrying && (
            <div
              className="px-3 py-1 rounded-xl border border-[#8ab4d8]/65 flex items-center gap-1.5 text-xs font-bold text-[#d8ebfc] shadow-md"
              style={{ backgroundColor: 'rgba(24, 17, 13, 0.94)' }}
            >
              <WeaponIcon weaponId={hud.playerCarrying} className="w-4 h-4 shrink-0" />
              <span>
                {t.carryingLabel}: {t.weapons[hud.playerCarrying].name}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM THUMB ZONE — responsive ergonomic layout (mobile 2-row dock, desktop 1-row band) */}
      <div className="flex flex-col gap-2 w-full">
        <div
          dir="ltr"
          className="flex items-end justify-between gap-2 w-full sm:grid sm:grid-cols-[auto_1fr_auto] sm:items-end sm:gap-4"
        >
          {/* Left: Virtual Joystick */}
          <div className="shrink-0">
            <VirtualJoystick
              onChange={onJoystickChange}
              size={settings.joystickSize}
              opacity={settings.joystickOpacity}
            />
          </div>

          {/* Center (Desktop inline dock; hidden on mobile and rendered cleanly below) */}
          <div
            dir={t.dir}
            className="hidden sm:flex pointer-events-auto flex-col items-center justify-end gap-1.5 min-w-0"
          >
            {isFirstPerson && settings.showHints && (
              <div
                className="pointer-events-none px-3 py-1 rounded-lg border border-[#d9a243]/35 text-xs text-[#e6d7be] text-center"
                style={{ backgroundColor: 'rgba(24, 17, 13, 0.88)' }}
              >
                {t.fpLookHint}
              </div>
            )}

            <div
              data-testid="hud-bottom-dock-desktop"
              className="panel-medieval rounded-2xl p-1.5 flex items-center gap-1.5"
            >
              <button
                type="button"
                tabIndex={-1}
                data-testid="quick-craft-dock-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenManageShop('craft');
                }}
                className="btn-medieval-bronze min-h-[46px] px-3.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                <SwordSvg className="w-4 h-4 shrink-0" />
                <span>{t.tabCraft}</span>
                {leadCraft && (
                  <span className="font-mono-num text-[11px] font-black text-[#f3c45d]">
                    {craftPercent}%
                  </span>
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="manage-shop-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenManageShop();
                }}
                className="btn-medieval-bronze min-h-[46px] px-4 py-1.5 rounded-xl flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 text-[#f3c45d] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 9l9-6 9 6" />
                  <path d="M5 10v10h14V10" />
                  <path d="M9 20v-6h6v6" />
                </svg>
                <span>{t.manageShopBtn}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="open-orders-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenOrders('active');
                }}
                className={`min-h-[46px] px-3.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  hud.activeOrders.some((o) => o.status === 'ready') ||
                  hud.incomingSpecialOffer
                    ? 'btn-medieval-gold'
                    : 'btn-medieval-bronze'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  aria-hidden="true"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="13" y2="17" />
                </svg>
                <span>{t.specialOrdersBtn}</span>
                <span
                  data-testid="hud-orders-count"
                  className="font-mono-num text-[11px] font-black opacity-90"
                >
                  {hud.activeOrders.length}/2
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="quick-upgrades-dock-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenManageShop('upgrades');
                }}
                className={`min-h-[46px] px-3.5 py-1.5 rounded-xl flex items-center gap-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  hud.tier2Eligibility.eligible || hud.tier3Eligibility.eligible
                    ? 'btn-medieval-gold'
                    : 'btn-medieval-bronze'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="w-4 h-4 text-[#f3c45d] shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 19V5" />
                  <polyline points="5 12 12 5 19 12" />
                  <path d="M5 19h14" />
                </svg>
                <span>{t.tabUpgrades}</span>
              </button>
            </div>
          </div>

          {/* Right: Contextual Primary Interact CTA */}
          <div
            dir={t.dir}
            className="shrink-0 min-w-[104px] sm:min-w-[140px] flex flex-col items-end justify-end gap-1.5"
          >
            {leadCraft && (
              <div
                className="sm:hidden px-2.5 py-1 rounded-xl border border-[#d9a243]/45 flex items-center gap-1.5 text-[11px] text-[#f5ead6] shadow"
                style={{ backgroundColor: 'rgba(24, 17, 13, 0.94)' }}
              >
                <AnvilSvg className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono-num font-bold text-[#f3c45d]">{craftPercent}%</span>
              </div>
            )}

            {interactInfo && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="interact-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPrimaryInteract();
                }}
                className={`pointer-events-auto animate-modal-pop min-w-[104px] sm:min-w-[140px] min-h-[52px] sm:min-h-[60px] px-3 sm:px-4 py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                  interactInfo.highlight ? 'btn-medieval-gold' : 'btn-medieval-bronze'
                }`}
              >
                <span className="text-xs sm:text-sm font-extrabold leading-tight text-center">
                  {interactInfo.label}
                </span>
                {settings.showHints && (
                  <span className="text-[10px] opacity-80 hidden sm:inline font-mono-num">
                    [{t.interactKeyHint}]
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Mobile Bottom Command Bar (4 roomy >=46px buttons across full width) */}
        <nav
          dir={t.dir}
          aria-label={t.manageShopBtn}
          data-testid="hud-bottom-dock-mobile"
          className="sm:hidden pointer-events-auto panel-medieval w-full rounded-2xl p-1.5 grid grid-cols-4 gap-1.5"
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="quick-craft-dock-btn-mobile"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenManageShop('craft');
            }}
            className="btn-medieval-bronze min-h-[46px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0"
          >
            <SwordSvg className="w-4 h-4 shrink-0" />
            <span className="text-[10px] font-extrabold leading-none truncate max-w-full">
              {t.tabCraft}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="manage-shop-btn-mobile"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenManageShop();
            }}
            className="btn-medieval-bronze min-h-[46px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-[#f3c45d] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 9l9-6 9 6" />
              <path d="M5 10v10h14V10" />
              <path d="M9 20v-6h6v6" />
            </svg>
            <span className="text-[10px] font-extrabold leading-none truncate max-w-full">
              {t.manageShopBtn}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="open-orders-btn-mobile"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenOrders('active');
            }}
            className={`min-h-[46px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 ${
              hud.activeOrders.some((o) => o.status === 'ready') ||
              hud.incomingSpecialOffer
                ? 'btn-medieval-gold'
                : 'btn-medieval-bronze'
            }`}
          >
            <div className="flex items-center gap-1">
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="16" y2="13" />
                <line x1="8" y1="17" x2="13" y2="17" />
              </svg>
              <span className="font-mono-num text-[10px] font-black">
                {hud.activeOrders.length}/2
              </span>
            </div>
            <span className="text-[10px] font-extrabold leading-none truncate max-w-full">
              {t.specialOrdersBtn}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="quick-upgrades-dock-btn-mobile"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenManageShop('upgrades');
            }}
            className={`min-h-[46px] px-1 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 ${
              hud.tier2Eligibility.eligible || hud.tier3Eligibility.eligible
                ? 'btn-medieval-gold'
                : 'btn-medieval-bronze'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-[#f3c45d] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 19V5" />
              <polyline points="5 12 12 5 19 12" />
              <path d="M5 19h14" />
            </svg>
            <span className="text-[10px] font-extrabold leading-none truncate max-w-full">
              {t.tabUpgrades}
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
};
