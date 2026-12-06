import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  Factory,
  Layers,
  Lock,
  Shield,
  Users,
} from 'lucide-react';
import { BLACKSMITH_UNLOCK_COSTS, OFFICE_UNLOCK_COST } from '../game/economy';
import { STRINGS } from '../game/i18n';
import { GameSettings } from '../game/settings';
import {
  formatLocalDateKey,
  getEffectiveFactoryBufferCapacity,
  getRackCapacityForWeapon,
  getXpProgressForLevel,
  isFactoryAtMaxBuffer,
} from '../game/tycoon';
import { HudSnapshot, RackCategoryId } from '../game/types';
import { VirtualJoystick } from './VirtualJoystick';
import { CoinSvg, ShopDoorIcon, SwordSvg, WeaponIcon } from './WeaponIcons';
import type { ManagementTab } from './ShopManagementSheet';
import type { TycoonModalType } from './TycoonModals';

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  hudHidden: boolean;
  activeTycoonModal?: TycoonModalType;
  upgradedBannerTier: 2 | 3 | null;
  goldFlyTrigger?: { id: number; amount: number; x: number; y: number } | null;
  onToggleHudHidden: () => void;
  onToggleCameraMode?: () => void;
  onToggleShopOpen: () => void;
  onUpgradeShopTier?: () => void;
  onOpenManageShop: (tab?: ManagementTab) => void;
  onOpenOrders: (initialTab?: 'active' | 'board') => void;
  onOpenGoldenOffer: () => void;
  onOpenTycoonModal?: (modal: Exclude<TycoonModalType, null>) => void;
  onCollectCashPile?: () => void;
  onJoystickChange: (dx: number, dy: number) => void;
  onPrimaryInteract: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  settings,
  hudHidden,
  activeTycoonModal = null,
  goldFlyTrigger = null,
  onToggleHudHidden,
  onToggleShopOpen,
  onOpenManageShop,
  onOpenOrders,
  onOpenGoldenOffer,
  onOpenTycoonModal,
  onCollectCashPile,
  onJoystickChange,
  onPrimaryInteract,
  onPause,
}) => {
  const t = STRINGS[settings.language];
  const tycoon = hud.tycoon;
  const woodFactory = tycoon?.factories?.woodenSword ?? tycoon?.factory;
  const factoryBufferCap = woodFactory ? getEffectiveFactoryBufferCapacity(woodFactory) : 3;
  const factoryIsMaxPaused = woodFactory ? isFactoryAtMaxBuffer(woodFactory) : false;
  const woodRackCap = tycoon ? getRackCapacityForWeapon(tycoon, 'woodenSword') : hud.maxPerWeapon;
  const carryStackCount = hud.playerCarryStack?.length ?? (hud.playerCarrying ? 1 : 0);
  const carryCap = hud.playerCarryCapacity ?? 2;
  const xpProgress = getXpProgressForLevel(tycoon?.playerXp ?? 0);
  const xpPercent = Math.round(xpProgress.progress01 * 100);

  // Track XP gain for smooth animated pulse on the top-left XP bar
  const prevXpRef = useRef<number>(tycoon?.playerXp ?? 0);
  const [xpGainPulse, setXpGainPulse] = useState(false);

  // Track 2D flying golden coins + scale-pop bounce on the HUD gold counter
  const goldPillRef = useRef<HTMLDivElement | null>(null);
  const [goldPopKey, setGoldPopKey] = useState(0);
  const [flyingHudCoins, setFlyingHudCoins] = useState<
    Array<{
      key: string;
      fromX: number;
      fromY: number;
      midX: number;
      midY: number;
      toX: number;
      toY: number;
      delayMs: number;
    }>
  >([]);

  useEffect(() => {
    const currentXp = tycoon?.playerXp ?? 0;
    if (currentXp > prevXpRef.current) {
      setXpGainPulse(true);
      const timer = window.setTimeout(() => setXpGainPulse(false), 550);
      prevXpRef.current = currentXp;
      return () => window.clearTimeout(timer);
    }
    prevXpRef.current = currentXp;
  }, [tycoon?.playerXp]);

  useEffect(() => {
    if (!goldFlyTrigger) return;
    const rect = goldPillRef.current?.getBoundingClientRect();
    const toX = rect ? rect.left + rect.width * 0.5 : 180;
    const toY = rect ? rect.top + rect.height * 0.5 : 32;
    const batch = Array.from({ length: 6 }, (_, idx) => {
      const jitterX = (idx - 2.5) * 14;
      const jitterY = ((idx % 3) - 1) * 10;
      const fromX = goldFlyTrigger.x + jitterX;
      const fromY = goldFlyTrigger.y + jitterY;
      const midX = (fromX + toX) * 0.5 + (idx % 2 === 0 ? -36 : 36);
      const midY = Math.min(fromY, toY) - 48 - (idx % 3) * 16;
      return {
        key: `${goldFlyTrigger.id}-${idx}`,
        fromX,
        fromY,
        midX,
        midY,
        toX,
        toY,
        delayMs: idx * 45,
      };
    });
    setFlyingHudCoins(batch);
    const popTimer = window.setTimeout(() => {
      setGoldPopKey((k) => k + 1);
    }, 360);
    const clearTimer = window.setTimeout(() => {
      setFlyingHudCoins([]);
    }, 950);
    return () => {
      window.clearTimeout(popTimer);
      window.clearTimeout(clearTimer);
    };
  }, [goldFlyTrigger]);

  const todayStr = formatLocalDateKey();
  const hasRewardAvailable =
    Boolean(tycoon) &&
    (!tycoon!.starterBonusClaimed ||
      tycoon!.lastDailyLoginDate !== todayStr ||
      tycoon!.pendingOfflineGold > 0);

  const hrUnlocked = Boolean(tycoon?.builtPads.hr_room);
  const factoryBuilt = Boolean(tycoon?.builtPads.factory_wooden_sword);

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
        if (wId && (hud.playerCarrying === wId || carryStackCount > 0) && !hud.playerCarryingOrderId) {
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
          label: t.interactWoodClearanceRack,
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

  const getNavButtonState = (
    modalKey: 'factory' | 'carry_build' | 'hr' | 'starter_daily',
    isLocked: boolean,
  ): 'active' | 'locked' | 'normal' => {
    if (activeTycoonModal === modalKey) return 'active';
    if (isLocked) return 'locked';
    return 'normal';
  };

  if (hudHidden) {
    return (
      <div
        dir={t.dir}
        className="fixed inset-0 z-20 pointer-events-none safe-hud-padding flex justify-end items-start gap-1.5 p-2.5 sm:p-4"
      >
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

  const factoryState = getNavButtonState('factory', !factoryBuilt);
  const upgradeState = getNavButtonState('carry_build', false);
  const hrState = getNavButtonState('hr', !hrUnlocked);
  const rewardState = getNavButtonState('starter_daily', false);

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-20 pointer-events-none safe-hud-padding flex flex-col justify-between p-2 sm:p-3"
    >
      {/* 2D Flying Golden Coins arcing into the top-left HUD Gold Counter */}
      {flyingHudCoins.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
          {flyingHudCoins.map((c) => (
            <div
              key={c.key}
              className="animate-hud-coin-fly fixed top-0 left-0 -ml-3 -mt-3"
              style={
                {
                  '--coin-from-x': `${c.fromX}px`,
                  '--coin-from-y': `${c.fromY}px`,
                  '--coin-mid-x': `${c.midX}px`,
                  '--coin-mid-y': `${c.midY}px`,
                  '--coin-to-x': `${c.toX}px`,
                  '--coin-to-y': `${c.toY}px`,
                  animationDelay: `${c.delayMs}ms`,
                } as React.CSSProperties
              }
            >
              <CoinSvg className="w-6 h-6 drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
            </div>
          ))}
        </div>
      )}

      {/* SECTION 3: TOP BAR (LTR so Top-Left HUD is always anchored in the Top-Left corner) */}
      <div className="flex flex-col gap-1.5 w-full">
        <div dir="ltr" className="flex items-start justify-between gap-2 w-full">
          {/* Top-Left Compact Modern Cartoon Tycoon HUD (Calm Slate-Navy & Matte Gold) */}
          <div
            data-testid="hud-top-bar"
            className="pointer-events-auto flex flex-wrap items-center gap-2 sm:gap-2.5 rounded-2xl bg-[#1E2538]/95 px-2.5 py-1.5 sm:px-3 sm:py-2 border-2 border-[#E0B354]/70 shadow-[0_8px_22px_rgba(10,13,22,0.5)]"
          >
            {/* 1. Player Avatar + LEVEL X + Animated XP Progress Bar */}
            <div
              data-testid="hud-player-level-card"
              className="flex items-center gap-2 pr-2 border-r border-[#333E5A]"
            >
              <div className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border-2 border-[#E0B354]/80 bg-gradient-to-b from-[#3A5A8C] to-[#263C63] text-[#F5EFE2] shadow-md shrink-0">
                <Shield className="h-5 w-5 text-[#E8C87A] drop-shadow" />
                <span className="absolute -bottom-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-md bg-[#E0B354] px-1 text-[9px] font-black text-[#1A1F2E] border border-[#1E2538]">
                  {xpProgress.level}
                </span>
              </div>
              <div className="flex flex-col min-w-[98px] sm:min-w-[120px]">
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    data-testid="hud-player-level"
                    className="text-xs sm:text-sm font-black tracking-wide text-[#F5EFE2] leading-none"
                  >
                    المستوى {xpProgress.level}
                  </span>
                  <span
                    data-testid="hud-player-xp"
                    className="text-[10px] sm:text-[11px] font-extrabold text-[#E0B354] font-mono-num leading-none"
                  >
                    {xpProgress.isMaxLevel
                      ? 'أقصى'
                      : `${xpProgress.xpIntoLevel}/${xpProgress.xpRequiredForNextLevel}`}
                  </span>
                </div>
                <div
                  className={`mt-1.5 h-2.5 w-full rounded-full bg-[#131826] overflow-hidden border transition-all duration-200 ${
                    xpGainPulse
                      ? 'border-[#2EB872] shadow-[0_0_8px_rgba(46,184,114,0.65)] scale-[1.02]'
                      : 'border-[#333E5A]'
                  }`}
                >
                  <div
                    data-testid="hud-player-xp-bar"
                    className="h-full bg-gradient-to-r from-[#2EB872] via-[#5AC784] to-[#E0B354] transition-all duration-300 ease-out"
                    style={{ width: `${xpPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Current Money Balance (Gold Coins) with scale-pop bounce */}
            <div
              ref={goldPillRef}
              key={goldPopKey > 0 ? `gold-pop-${goldPopKey}` : 'gold-static'}
              className={`flex items-center gap-1.5 rounded-xl bg-[#141928] border border-[#E0B354]/45 px-2.5 py-1 ${
                goldPopKey > 0 ? 'animate-hud-gold-pop' : ''
              }`}
            >
              <CoinSvg className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <div
                data-testid="hud-gold"
                className="text-sm sm:text-base font-black text-[#E8C87A] font-mono-num leading-tight"
              >
                {Math.round(hud.gold).toLocaleString('en-US')}
              </div>
            </div>

            {/* 3. Live Carry Counter (e.g. 2/5) */}
            <div
              className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 transition-colors ${
                carryStackCount >= carryCap
                  ? 'bg-[#E0B354]/18 border-[#E0B354]/70'
                  : carryStackCount > 0
                    ? 'bg-[#3D689E]/25 border-[#6E9ED6]/65'
                    : 'bg-[#141928] border-[#333E5A]'
              }`}
            >
              <SwordSvg className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span
                data-testid="hud-carry-stack"
                className={`text-xs sm:text-sm font-black font-mono-num leading-tight ${
                  carryStackCount >= carryCap
                    ? 'text-[#E8C87A]'
                    : carryStackCount > 0
                      ? 'text-[#9CC3ED]'
                      : 'text-[#DCD4C6]'
                }`}
              >
                {carryStackCount}/{carryCap}
              </span>
            </div>

            {/* 4. Compact Factory & Rack Status */}
            <div className="hidden md:flex items-center gap-2 pl-1 border-l border-[#333E5A] text-xs font-black font-mono-num">
              <span
                data-testid="hud-factory-status"
                className={factoryIsMaxPaused ? 'text-[#E07A7A]' : 'text-[#6AD19B]'}
              >
                {tycoon?.builtPads.factory_wooden_sword && woodFactory
                  ? factoryIsMaxPaused
                    ? 'ممتلئ'
                    : `م${woodFactory.level}${woodFactory.mechanicalDual ? '⚙' : ''} (${woodFactory.readyCount}/${factoryBufferCap})`
                  : '0/0'}
              </span>
              <span className="text-[#4B5878]">•</span>
              <span data-testid="hud-rack-stock" className="text-[#DCD4C6]">
                {hud.inventory.woodenSword ?? 0}/{woodRackCap}
              </span>
            </div>
          </div>

          {/* Top-Right Controls */}
          <div className="pointer-events-auto flex items-start gap-1.5 shrink-0">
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
                className={`min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] rounded-xl flex items-center justify-center cursor-pointer transition active:scale-95 ${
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
              data-testid="toggle-hud-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleHudHidden();
              }}
              aria-label={t.hideHudBtn}
              className="btn-medieval-bronze min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] px-2 rounded-xl flex items-center justify-center cursor-pointer active:scale-95"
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
              className="btn-medieval-bronze min-w-[38px] min-h-[38px] sm:min-w-[42px] sm:min-h-[42px] px-2 rounded-xl flex items-center justify-center cursor-pointer active:scale-95"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 text-[#f3c45d]" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>
          </div>
        </div>

        {/* QUICK ACTION PILLS (Zero Text Toasts & Zero Center Reward Bubbles) */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-none">
          {tycoon &&
            (!tycoon.starterBonusClaimed ||
              (tycoon.cashPileGold ?? 0) + (tycoon.cashPile2Gold ?? 0) > 0) && (
              <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
                {!tycoon.starterBonusClaimed && onOpenTycoonModal && (
                  <button
                    type="button"
                    data-testid="hud-claim-starter-pill"
                    onClick={() => onOpenTycoonModal('starter_daily')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-xl bg-gradient-to-b from-[#3AC47D] to-[#2EB872] text-[#141A29] text-xs font-black border-2 border-[#96E2BA]/70 shadow-md cursor-pointer transition active:scale-95"
                  >
                    <span>مكافأة</span>
                    <span dir="ltr" className="font-mono-num">+50</span>
                    <CoinSvg className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
                {(tycoon.cashPileGold ?? 0) + (tycoon.cashPile2Gold ?? 0) > 0 &&
                  onCollectCashPile && (
                    <button
                      type="button"
                      data-testid="hud-cash-pile-btn"
                      onClick={onCollectCashPile}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-xl bg-gradient-to-b from-[#E8C06A] to-[#D4A443] text-[#1A1F2E] text-xs font-black border-2 border-[#F5EFE2]/70 shadow-md cursor-pointer active:scale-95"
                    >
                      <CoinSvg className="w-4 h-4 shrink-0" />
                      <span dir="ltr" className="font-mono-num">
                        +{((tycoon.cashPileGold ?? 0) + (tycoon.cashPile2Gold ?? 0)).toLocaleString('en-US')}
                      </span>
                    </button>
                  )}
              </div>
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
              <CoinSvg className="w-4 h-4 shrink-0 text-[#1A1F2E]" />
              <span>{t.goldenBannerWaiting}</span>
            </button>
          )}

          {carryStackCount > 0 && (
            <div
              data-testid="carrying-banner"
              className="px-3.5 py-1 rounded-xl border-2 border-[#6E9ED6]/75 bg-[#1E2538]/95 flex items-center gap-1.5 text-xs font-black text-[#E5ECF7] shadow-lg"
            >
              {Array.from(
                new Set(
                  hud.playerCarryStack && hud.playerCarryStack.length > 0
                    ? hud.playerCarryStack
                    : [hud.playerCarrying ?? 'woodenSword'],
                ),
              )
                .slice(0, 4)
                .map((wId) => (
                  <WeaponIcon key={wId} weaponId={wId} className="w-4 h-4 shrink-0" />
                ))}
              <span className="font-mono-num">
                {carryStackCount}/{carryCap}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 4: MAIN BOTTOM NAVIGATION BAR & THUMB ZONE */}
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

          {/* Center Desktop Tycoon Navigation Bar (Factory, Upgrade, HR, Reward) */}
          <div
            dir="ltr"
            className="hidden sm:flex pointer-events-auto flex-col items-center justify-end gap-1.5 min-w-0"
          >
            <nav
              aria-label="Main Bottom Navigation"
              data-testid="hud-bottom-dock-desktop"
              className="rounded-2xl bg-[#1E2538]/95 p-1.5 flex items-center gap-2 border-2 border-[#E0B354]/70 shadow-[0_10px_24px_rgba(10,13,22,0.58)]"
            >
              {/* 1. المصانع */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="open-factory-modal-btn"
                data-nav-state={factoryState}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (onOpenTycoonModal) onOpenTycoonModal('factory');
                  else onOpenManageShop('craft');
                }}
                className={`relative min-h-[48px] px-4 py-1.5 rounded-xl border-b-4 flex items-center gap-2 text-xs font-black tracking-wide cursor-pointer whitespace-nowrap transition-all active:translate-y-0.5 active:scale-95 ${
                  factoryState === 'active'
                    ? 'bg-gradient-to-b from-[#E8C06A] to-[#D4A443] text-[#1A1F2E] border-[#8E6A22]'
                    : factoryState === 'locked'
                      ? 'bg-[#262E44] text-[#B8C0D4] border-[#131826] hover:bg-[#2F3954]'
                      : 'bg-gradient-to-b from-[#2A334B] to-[#1E2538] text-[#F5EFE2] border-[#131826] hover:border-[#E0B354]/60 hover:from-[#333E5A] hover:to-[#242C42]'
                }`}
              >
                <Factory
                  className={`w-4 h-4 shrink-0 ${
                    factoryState === 'active' ? 'text-slate-950' : 'text-amber-400'
                  }`}
                />
                <span>المصانع</span>
                {tycoon && (
                  <span
                    className={`inline-flex items-center gap-0.5 font-mono-num text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                      factoryIsMaxPaused
                        ? 'bg-rose-600 text-white'
                        : factoryState === 'active'
                          ? 'bg-slate-950/25 text-slate-950'
                          : factoryBuilt
                            ? 'bg-amber-400/20 text-amber-300'
                            : 'bg-slate-700 text-amber-200'
                    }`}
                  >
                    {!factoryBuilt ? (
                      <>
                        <span>100</span>
                        <CoinSvg className="w-3 h-3 shrink-0" />
                      </>
                    ) : factoryIsMaxPaused ? (
                      'ممتلئ'
                    ) : (
                      `م${tycoon.factory.level}`
                    )}
                  </span>
                )}
              </button>

              {/* 2. التطوير */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="open-carry-modal-btn"
                data-nav-state={upgradeState}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (onOpenTycoonModal) onOpenTycoonModal('carry_build');
                  else onOpenManageShop('upgrades');
                }}
                className={`relative min-h-[48px] px-4 py-1.5 rounded-xl border-b-4 flex items-center gap-2 text-xs font-black tracking-wide cursor-pointer whitespace-nowrap transition-all active:translate-y-0.5 active:scale-95 ${
                  upgradeState === 'active'
                    ? 'bg-gradient-to-b from-[#3AC47D] to-[#2EB872] text-[#141A29] border-[#1A6B41]'
                    : 'bg-gradient-to-b from-[#2A334B] to-[#1E2538] text-[#F5EFE2] border-[#131826] hover:border-[#2EB872]/60 hover:from-[#333E5A] hover:to-[#242C42]'
                }`}
              >
                <Layers
                  className={`w-4 h-4 shrink-0 ${
                    upgradeState === 'active' ? 'text-[#141A29]' : 'text-[#52CC8D]'
                  }`}
                />
                <span>التطوير</span>
                <span
                  className={`font-mono-num text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                    upgradeState === 'active'
                      ? 'bg-slate-950/25 text-slate-950'
                      : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {carryStackCount}/{carryCap}
                </span>
              </button>

              {/* 3. الموظفين */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="open-hr-modal-btn"
                data-nav-state={hrState}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (onOpenTycoonModal) onOpenTycoonModal('hr');
                  else onOpenManageShop('staff');
                }}
                className={`relative min-h-[48px] px-4 py-1.5 rounded-xl border-b-4 flex items-center gap-2 text-xs font-black tracking-wide cursor-pointer whitespace-nowrap transition-all active:translate-y-0.5 active:scale-95 ${
                  hrState === 'active'
                    ? 'bg-gradient-to-b from-[#9B89D9] to-[#7D6AC4] text-[#141A29] border-[#4B3D82]'
                    : hrState === 'locked'
                      ? 'bg-[#262E44] text-[#B8C0D4] border-[#131826] hover:bg-[#2F3954]'
                      : 'bg-gradient-to-b from-[#2A334B] to-[#1E2538] text-[#F5EFE2] border-[#131826] hover:border-[#9B89D9]/60 hover:from-[#333E5A] hover:to-[#242C42]'
                }`}
              >
                {hrUnlocked ? (
                  <Users
                    className={`w-4 h-4 shrink-0 ${
                      hrState === 'active' ? 'text-[#141A29]' : 'text-[#A99BE0]'
                    }`}
                  />
                ) : (
                  <Lock className="w-4 h-4 shrink-0 text-[#E0B354]" />
                )}
                <span>الموظفين</span>
                {!hrUnlocked && (
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded-md bg-[#141928] text-[#E0B354]">
                    مغلق
                  </span>
                )}
              </button>

              {/* 4. المكافآت */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="open-rewards-modal-btn"
                data-nav-state={rewardState}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (onOpenTycoonModal) onOpenTycoonModal('starter_daily');
                  else onOpenOrders('active');
                }}
                className={`relative min-h-[48px] px-4 py-1.5 rounded-xl border-b-4 flex items-center gap-2 text-xs font-black tracking-wide cursor-pointer whitespace-nowrap transition-all active:translate-y-0.5 active:scale-95 ${
                  rewardState === 'active'
                    ? 'bg-gradient-to-b from-[#E8C06A] to-[#D4A443] text-[#1A1F2E] border-[#8E6A22]'
                    : hasRewardAvailable
                      ? 'bg-gradient-to-b from-[#E0B354] to-[#C9963A] text-[#1A1F2E] border-[#8E6A22] shadow-md'
                      : 'bg-gradient-to-b from-[#2A334B] to-[#1E2538] text-[#F5EFE2] border-[#131826] hover:border-[#E0B354]/60 hover:from-[#333E5A] hover:to-[#242C42]'
                }`}
              >
                <Award
                  className={`w-4 h-4 shrink-0 ${
                    rewardState === 'active' || hasRewardAvailable
                      ? 'text-[#1A1F2E]'
                      : 'text-[#E0B354]'
                  }`}
                />
                <span>المكافآت</span>
                {hasRewardAvailable && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D95B5B] border border-[#F5EFE2]" />
                )}
              </button>
            </nav>
          </div>

          {/* Right: Contextual Primary Interact CTA */}
          <div
            dir={t.dir}
            className="shrink-0 min-w-[104px] sm:min-w-[140px] flex flex-col items-end justify-end gap-1.5"
          >
            {interactInfo && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="interact-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPrimaryInteract();
                }}
                className={`pointer-events-auto animate-modal-pop min-w-[104px] sm:min-w-[140px] min-h-[52px] sm:min-h-[60px] px-3 sm:px-4 py-2 rounded-2xl flex flex-col items-center justify-center gap-0.5 cursor-pointer active:scale-95 ${
                  interactInfo.highlight ? 'btn-medieval-gold' : 'btn-medieval-bronze'
                }`}
              >
                <span className="text-xs sm:text-sm font-extrabold leading-tight text-center">
                  {interactInfo.label}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Bottom Navigation Bar (المصانع، التطوير، الموظفين، المكافآت) */}
        <nav
          dir="ltr"
          aria-label="شريط التنقل السفلي"
          data-testid="hud-bottom-dock-mobile"
          className="sm:hidden pointer-events-auto rounded-2xl bg-[#1E2538]/95 w-full p-1.5 grid grid-cols-4 gap-1.5 border-2 border-[#E0B354]/70 shadow-[0_8px_22px_rgba(10,13,22,0.58)]"
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-factory-modal-btn-mobile"
            data-nav-state={factoryState}
            onClick={(e) => {
              e.currentTarget.blur();
              if (onOpenTycoonModal) onOpenTycoonModal('factory');
              else onOpenManageShop('craft');
            }}
            className={`min-h-[48px] px-1.5 py-1 rounded-xl border-b-4 flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 transition-all active:translate-y-0.5 active:scale-95 ${
              factoryState === 'active'
                ? 'bg-gradient-to-b from-[#E8C06A] to-[#D4A443] text-[#1A1F2E] border-[#8E6A22]'
                : 'bg-[#2A334B] text-[#F5EFE2] border-[#131826]'
            }`}
          >
            <Factory
              className={`w-4 h-4 shrink-0 ${
                factoryState === 'active' ? 'text-slate-950' : 'text-amber-400'
              }`}
            />
            <span className="text-[11px] font-black leading-none">
              المصانع
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="open-carry-modal-btn-mobile"
            data-nav-state={upgradeState}
            onClick={(e) => {
              e.currentTarget.blur();
              if (onOpenTycoonModal) onOpenTycoonModal('carry_build');
              else onOpenManageShop('upgrades');
            }}
            className={`min-h-[48px] px-1.5 py-1 rounded-xl border-b-4 flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 transition-all active:translate-y-0.5 active:scale-95 ${
              upgradeState === 'active'
                ? 'bg-gradient-to-b from-emerald-300 to-emerald-500 text-slate-950 border-emerald-700'
                : 'bg-slate-800/95 text-white border-slate-950'
            }`}
          >
            <Layers
              className={`w-4 h-4 shrink-0 ${
                upgradeState === 'active' ? 'text-slate-950' : 'text-emerald-400'
              }`}
            />
            <span className="text-[11px] font-black leading-none">
              التطوير
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="open-hr-modal-btn-mobile"
            data-nav-state={hrState}
            onClick={(e) => {
              e.currentTarget.blur();
              if (onOpenTycoonModal) onOpenTycoonModal('hr');
              else onOpenManageShop('staff');
            }}
            className={`min-h-[48px] px-1.5 py-1 rounded-xl border-b-4 flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 transition-all active:translate-y-0.5 active:scale-95 ${
              hrState === 'active'
                ? 'bg-gradient-to-b from-purple-300 to-purple-500 text-slate-950 border-purple-700'
                : hrState === 'locked'
                  ? 'bg-slate-800/80 text-slate-300 border-slate-950'
                  : 'bg-slate-800/95 text-white border-slate-950'
            }`}
          >
            {hrUnlocked ? (
              <Users
                className={`w-4 h-4 shrink-0 ${
                  hrState === 'active' ? 'text-slate-950' : 'text-purple-400'
                }`}
              />
            ) : (
              <Lock className="w-4 h-4 shrink-0 text-amber-400" />
            )}
            <span className="text-[11px] font-black leading-none">
              الموظفين
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="open-rewards-modal-btn-mobile"
            data-nav-state={rewardState}
            onClick={(e) => {
              e.currentTarget.blur();
              if (onOpenTycoonModal) onOpenTycoonModal('starter_daily');
              else onOpenOrders('active');
            }}
            className={`min-h-[48px] px-1.5 py-1 rounded-xl border-b-4 flex flex-col items-center justify-center gap-0.5 cursor-pointer min-w-0 transition-all active:translate-y-0.5 active:scale-95 ${
              rewardState === 'active' || hasRewardAvailable
                ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-slate-950 border-amber-700'
                : 'bg-slate-800/95 text-white border-slate-950'
            }`}
          >
            <Award
              className={`w-4 h-4 shrink-0 ${
                rewardState === 'active' || hasRewardAvailable
                  ? 'text-slate-950'
                  : 'text-amber-400'
              }`}
            />
            <span className="text-[11px] font-black leading-none">
              المكافآت
            </span>
          </button>
        </nav>
      </div>
    </div>
  );
};
