import React, { useEffect, useRef, useState } from 'react';
import {
  Castle,
  ChevronsUp,
  Coins,
  Compass,
  Crown,
  Factory,
  Film,
  Gift,
  Lock,
  Menu,
  ShoppingBag,
  Users,
  Zap,
} from 'lucide-react';
import { formatBoostTimer } from '../game/adProvider';
import { BLACKSMITH_UNLOCK_COSTS, OFFICE_UNLOCK_COST } from '../game/economy';
import { STRINGS } from '../game/i18n';
import { GameSettings } from '../game/settings';
import {
  formatLocalDateKey,
  getHall1ExpansionReadiness,
  getWorld1Stage1CompletionProgress,
  getXpProgressForLevel,
  isFactoryAtMaxBuffer,
  TYCOON_FIRST_FACTORY_COST,
} from '../game/tycoon';
import { HudSnapshot, RackCategoryId } from '../game/types';
import { ArcadeCoin, ArcadeStar } from './ArcadeUI';
import { VirtualJoystick } from './VirtualJoystick';
import { ShopDoorIcon } from './WeaponIcons';
import type { ManagementTab } from './ShopManagementSheet';
import type { TycoonModalType } from './TycoonModals';

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  activeTycoonModal?: TycoonModalType;
  upgradedBannerTier: 2 | 3 | null;
  goldFlyTrigger?: { id: number; amount: number; x: number; y: number } | null;
  bannerVisible?: boolean;
  income2xRemainingSec?: number;
  speedTurboRemainingSec?: number;
  onToggleShopOpen: () => void;
  onUpgradeShopTier?: () => void;
  onOpenManageShop: (tab?: ManagementTab) => void;
  onOpenOrders: (initialTab?: 'active' | 'board') => void;
  onOpenGoldenOffer: () => void;
  onOpenTycoonModal?: (modal: Exclude<TycoonModalType, null>) => void;
  onOpenWorldMap?: (focus?: 'stage1' | 'stage2_market' | 'world2_desert') => void;
  onOpenAdShop?: () => void;
  onWatchIncome2x?: () => void;
  onWatchSpeedTurbo?: () => void;
  onJoystickChange: (dx: number, dy: number) => void;
  onPrimaryInteract: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  settings,
  activeTycoonModal = null,
  goldFlyTrigger = null,
  bannerVisible = false,
  income2xRemainingSec = 0,
  speedTurboRemainingSec = 0,
  onToggleShopOpen,
  onOpenManageShop,
  onOpenOrders,
  onOpenGoldenOffer,
  onOpenTycoonModal,
  onOpenWorldMap,
  onOpenAdShop,
  onWatchIncome2x,
  onWatchSpeedTurbo,
  onJoystickChange,
  onPrimaryInteract,
  onPause,
}) => {
  const t = STRINGS[settings.language];
  const tycoon = hud.tycoon;
  const woodFactory = tycoon?.factories?.woodenSword ?? tycoon?.factory;
  const factoryIsMaxPaused = woodFactory ? isFactoryAtMaxBuffer(woodFactory) : false;
  const carryStackCount = hud.playerCarryStack?.length ?? (hud.playerCarrying ? 1 : 0);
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
      case 'grand_market_gate':
        return zone.enabled
          ? { label: 'ادخل السوق الكبير', highlight: true }
          : { label: 'بوابة السوق الكبير — مقفلة', highlight: false };
      case 'return_stage1_gate':
        return { label: 'العودة إلى المتجر الأول', highlight: true };
      case 'grand_market_shop_entry':
        return zone.enabled
          ? { label: 'دخول المتجر وإدارته', highlight: true }
          : { label: 'معاينة وفتح المتجر', highlight: false };
    }
    return null;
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

  const factoryState = getNavButtonState('factory', !factoryBuilt);
  const upgradeState = getNavButtonState('carry_build', false);
  const hrState = getNavButtonState('hr', !hrUnlocked);
  const rewardState = getNavButtonState('starter_daily', false);

  const doorTone = hud.shopOpen ? 'green' : 'red';

  // Next-goal objective pill (Pizza-Ready style top-center mission bar)
  const stage1Completion = tycoon ? getWorld1Stage1CompletionProgress(tycoon) : null;
  const stage1Completed = Boolean(tycoon?.world1Stage1Completed);
  const showWorldMapAlert = stage1Completed && !tycoon?.world1MapBadgeDismissed;
  const inGrandMarket = tycoon?.activeWorldStage === 'stage2_market' && stage1Completed;
  const cinematicActive = Boolean(inGrandMarket && hud.grandMarketCinematicActive);
  const showGoToShopQuest = Boolean(
    inGrandMarket &&
      !cinematicActive &&
      tycoon?.grandMarket?.goToShopQuestActive &&
      !tycoon?.grandMarket?.goToShopQuestCompleted,
  );

  const hall2Gate =
    !inGrandMarket &&
    tycoon &&
    !tycoon.builtPads.hall_2_expansion &&
    tycoon.builtPads.factory_wooden_sword
      ? getHall1ExpansionReadiness(tycoon)
      : null;
  const objectiveSteps = hall2Gate
    ? [
        hall2Gate.factoriesBuilt >= hall2Gate.factoriesTotal,
        hall2Gate.racksBuilt >= hall2Gate.racksTotal,
        hall2Gate.factoriesUpgraded >= hall2Gate.factoriesTotal,
        hall2Gate.racksUpgraded >= hall2Gate.factoriesTotal,
        hall2Gate.cashierBuilt && hall2Gate.hrRoomBuilt,
        hall2Gate.playerLevel >= hall2Gate.requiredPlayerLevel,
      ]
    : [];
  const objectiveDone = objectiveSteps.filter(Boolean).length;

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-20 pointer-events-none safe-hud-padding font-game"
    >
      {/* 2D Flying Golden Coins arcing into the HUD Gold Counter */}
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
              <ArcadeCoin className="w-7 h-7" />
            </div>
          ))}
        </div>
      )}

      {/* Soft royal-blue top fade band (like casual tycoon HUDs) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#1a3e8a]/65 via-[#1a3e8a]/22 to-transparent" />

      <div
        dir="ltr"
        className={`relative flex h-full w-full flex-col p-2 sm:p-3 ${
          bannerVisible ? 'pb-[62px] sm:pb-[64px]' : ''
        }`}
      >
        {/* ===================== TOP ROW: Level star + XP bar | Gold ===================== */}
        <div data-testid="hud-top-bar" className="flex items-start justify-between gap-2">
          <div
            data-testid="hud-player-level-card"
            className="pointer-events-auto flex items-center"
          >
            <ArcadeStar className="relative z-10 h-11 w-11 sm:h-12 sm:w-12">
              <span data-testid="hud-player-level">{xpProgress.level}</span>
            </ArcadeStar>
            <div
              className={`relative -ml-3 h-[22px] w-[112px] sm:w-[148px] overflow-hidden rounded-full border-[2.5px] border-[#1d2747] bg-[#1d2747]/80 shadow-[0_2px_0_rgba(10,14,30,0.4)] transition-transform duration-200 ${
                xpGainPulse ? 'scale-[1.06]' : ''
              }`}
            >
              <div
                data-testid="hud-player-xp-bar"
                className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-b from-[#a4f56f] to-[#3fbb33] transition-all duration-300 ease-out"
                style={{ width: `${Math.max(8, xpPercent)}%` }}
              >
                <div className="absolute inset-x-1.5 top-[2px] h-[35%] rounded-full bg-white/50" />
              </div>
              <span
                data-testid="hud-player-xp"
                dir="ltr"
                className="absolute inset-0 flex items-center justify-center pl-2 txt-stroke-sm text-[11px] sm:text-[12px] font-extrabold leading-none tabular-nums"
              >
                {xpProgress.isMaxLevel
                  ? 'أقصى'
                  : `${xpProgress.xpIntoLevel}/${xpProgress.xpRequiredForNextLevel}`}
              </span>
            </div>
          </div>

          <div
            ref={goldPillRef}
            key={goldPopKey > 0 ? `gold-pop-${goldPopKey}` : 'gold-static'}
            className={`pointer-events-auto flex items-center ${goldPopKey > 0 ? 'animate-hud-gold-pop' : ''}`}
          >
            <ArcadeCoin className="relative z-10 h-9 w-9 drop-shadow-[0_2px_0_rgba(10,14,30,0.4)]" />
            <div className="-ml-4 flex h-[26px] min-w-[104px] items-center justify-end rounded-full border-[2.5px] border-[#1d2747] bg-[#1d2747]/80 pl-5 pr-3 shadow-[0_2px_0_rgba(10,14,30,0.4)]">
              <span
                data-testid="hud-gold"
                dir="ltr"
                className="txt-stroke-sm text-[14px] sm:text-[15px] font-extrabold leading-none tabular-nums"
              >
                {Math.round(hud.gold).toLocaleString('en-US')}
              </span>
            </div>
          </div>
        </div>

        {/* ===================== MIDDLE: side icon columns + center goal pills ===================== */}
        <div className="mt-2.5 flex flex-1 items-start justify-between gap-2">
          {/* Left column: Menu + Worlds Map + SHOP/VIP + Shop Door + Rewarded Boosters */}
          <div className="pointer-events-auto flex flex-col items-center gap-2">
            <SideButton
              testId="pause-btn"
              ariaLabel={t.pauseGame}
              tone="blue"
              label="القائمة"
              onClick={onPause}
            >
              <Menu className="h-6 w-6 text-white drop-shadow-[0_2px_0_rgba(26,69,150,0.9)]" strokeWidth={3.2} />
            </SideButton>

            {onOpenWorldMap && (
              <SideButton
                testId="hud-world-map-btn"
                ariaLabel={settings.language === 'ar' ? 'خريطة العوالم' : 'World Map'}
                tone={stage1Completed ? 'gold' : 'blue'}
                label={settings.language === 'ar' ? 'العوالم' : 'Worlds'}
                onClick={() => onOpenWorldMap()}
                badge={
                  showWorldMapAlert ? (
                    <span
                      data-testid="hud-world-map-badge"
                      className="anim-badge absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#e2392d] text-[11px] font-extrabold txt-stroke-sm stroke-red"
                    >
                      !
                    </span>
                  ) : null
                }
              >
                <Compass
                  className="h-6 w-6 text-white drop-shadow-[0_2px_0_rgba(26,69,150,0.9)]"
                  strokeWidth={2.8}
                />
              </SideButton>
            )}

            {onOpenAdShop && (
              <SideButton
                testId="open-ad-shop-btn"
                tone="gold"
                label="العروض"
                onClick={onOpenAdShop}
                badge={
                  <span className="anim-badge absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#e2392d] text-[11px] font-extrabold txt-stroke-sm stroke-red">
                    !
                  </span>
                }
              >
                <ShoppingBag className="h-6 w-6 text-white drop-shadow-[0_2px_0_rgba(154,100,0,0.9)]" strokeWidth={2.8} />
              </SideButton>
            )}

            <div className="relative flex flex-col items-center gap-0.5">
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
                className={`hud-sq abtn-${doorTone}`}
              >
                <ShopDoorIcon open={hud.shopOpen} className="h-7 w-7 drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]" />
                <span
                  className={`absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-white px-1.5 text-[9px] font-extrabold leading-[14px] txt-stroke-sm ${
                    hud.shopOpen ? 'bg-[#3fbb33] stroke-green' : 'bg-[#e2392d] stroke-red'
                  }`}
                >
                  {hud.shopOpen ? 'مفتوح' : 'مغلق'}
                </span>
              </button>
              <span className="mt-1 txt-stroke-sm text-[11px] font-extrabold leading-none">المتجر</span>

              {doorTooltipVisible && (
                <div
                  role="tooltip"
                  data-testid="shop-door-tooltip"
                  className="pointer-events-none absolute left-full top-1 ml-2 z-40 whitespace-nowrap rounded-xl border-[2.5px] border-[#1d2747] bg-white px-2.5 py-1 text-xs font-extrabold text-[#26304d] shadow-[0_3px_0_#1d2747] anim-panel-in"
                >
                  {doorAriaLabel}
                </div>
              )}
            </div>

            {/* Compact Floating Rewarded Ad Boosters (2x Income & Speed Turbo) */}
            {onWatchIncome2x && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-ad-income2x-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onWatchIncome2x();
                }}
                className={`abtn ${income2xRemainingSec > 0 ? 'abtn-green' : 'abtn-orange'} h-8 min-w-[66px] !rounded-full !border-2 px-2 font-game`}
                style={{ borderColor: '#ffffff' }}
              >
                {income2xRemainingSec > 0 ? (
                  <>
                    <Coins className="h-3.5 w-3.5 text-white shrink-0" />
                    <span dir="ltr" className="txt-stroke-sm stroke-green text-[11px] font-extrabold tabular-nums">
                      {formatBoostTimer(income2xRemainingSec)}
                    </span>
                  </>
                ) : (
                  <>
                    <Film className="h-3.5 w-3.5 text-white shrink-0" />
                    <span dir="ltr" className="txt-stroke-sm stroke-orange text-[11px] font-extrabold">
                      2x
                    </span>
                  </>
                )}
              </button>
            )}

            {onWatchSpeedTurbo && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-ad-speed-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onWatchSpeedTurbo();
                }}
                className={`abtn ${speedTurboRemainingSec > 0 ? 'abtn-green' : 'abtn-purple'} h-8 min-w-[66px] !rounded-full !border-2 px-2 font-game`}
                style={{ borderColor: '#ffffff' }}
              >
                {speedTurboRemainingSec > 0 ? (
                  <>
                    <Zap className="h-3.5 w-3.5 fill-white text-white shrink-0" />
                    <span dir="ltr" className="txt-stroke-sm stroke-green text-[11px] font-extrabold tabular-nums">
                      {formatBoostTimer(speedTurboRemainingSec)}
                    </span>
                  </>
                ) : (
                  <>
                    <Film className="h-3.5 w-3.5 text-white shrink-0" />
                    <span className="txt-stroke-sm stroke-purple text-[11px] font-extrabold">
                      توربو
                    </span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Center: location badge, next goal, and quick reward pills */}
          <div className="flex min-w-0 flex-col items-center gap-2 pt-0.5">
            {inGrandMarket && onOpenWorldMap && (
              <button
                type="button"
                tabIndex={-1}
                dir={t.dir}
                data-testid="hud-grand-market-pill"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenWorldMap('stage1');
                }}
                className="pointer-events-auto flex max-w-[250px] items-center gap-2 rounded-full border-[2.5px] border-[#ffd84d] bg-[#1e2d56]/92 py-1 pl-3 pr-1.5 shadow-[0_3px_0_#7a4a00,0_8px_16px_rgba(10,14,30,0.34)] active:translate-y-0.5 cursor-pointer"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#fff3a6] bg-gradient-to-b from-[#ffe27a] to-[#e6980c]">
                  <Crown className="h-4 w-4 text-white drop-shadow-[0_1px_0_#7a4a00]" strokeWidth={2.7} />
                </span>
                <span className="flex min-w-0 flex-col text-right">
                  <span className="truncate text-[12px] font-extrabold leading-tight text-[#ffe27a]">
                    {settings.language === 'ar' ? 'السوق الكبير — المملكة' : 'Grand Market — Kingdom'}
                  </span>
                  <span className="truncate text-[10px] font-bold leading-tight text-[#dfe8ff]">
                    {settings.language === 'ar' ? 'اضغط للعودة أو فتح الخريطة' : 'Tap to return or open map'}
                  </span>
                </span>
              </button>
            )}

            {cinematicActive && (
              <div
                dir={t.dir}
                data-testid="grand-market-cinematic-pill"
                className="pointer-events-none anim-panel-in flex items-center gap-2 rounded-full border-2 border-[#ffe27a] bg-[#141f3d]/92 px-3.5 py-1.5 text-[12px] font-extrabold text-[#ffe27a] shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
              >
                <Crown className="h-4 w-4 shrink-0 text-[#ffd84d]" strokeWidth={2.8} />
                <span>
                  {settings.language === 'ar'
                    ? 'جولة السوق الكبير — متجرك الأول بانتظارك...'
                    : 'Grand Market Showcase — Your first shop awaits...'}
                </span>
              </div>
            )}

            {showGoToShopQuest && (
              <div
                dir={t.dir}
                data-testid="hud-go-to-shop-quest"
                className="pointer-events-none anim-float flex items-center gap-2 rounded-full border-[3px] border-[#ffd84d] bg-gradient-to-b from-[#2b427d] to-[#1b2c59] px-4 py-1.5 shadow-[0_4px_0_#7a4a00,0_10px_20px_rgba(10,14,30,0.4)]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd84d] text-[#1d2747] font-extrabold text-[12px]">
                  !
                </span>
                <span className="text-[13.5px] font-extrabold text-white drop-shadow-[0_1.5px_0_#101830]">
                  {settings.language === 'ar' ? 'اذهب إلى المتجر' : 'Go to the Shop'}
                </span>
              </div>
            )}

            {hall2Gate && onOpenTycoonModal && (
              <button
                type="button"
                tabIndex={-1}
                dir="rtl"
                data-testid="hud-objective-pill"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenTycoonModal('carry_build');
                }}
                className="pointer-events-auto anim-float flex max-w-[236px] items-center gap-2 rounded-full border-[3px] border-[#2f5fc4] bg-white/95 py-1 pl-3 pr-1 shadow-[0_3px_0_#1a4596,0_8px_16px_rgba(10,14,30,0.28)] active:translate-y-0.5 cursor-pointer"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#1a4596] bg-gradient-to-b from-[#6cb6ff] to-[#2f73e6]">
                  <Castle className="h-5 w-5 text-white drop-shadow-[0_1px_0_#1a4596]" strokeWidth={2.6} />
                </span>
                <span className="flex min-w-0 flex-col items-stretch">
                  <span className="truncate text-right text-[12px] font-extrabold leading-tight text-[#26304d]">
                    {hall2Gate.ready ? 'افتح القاعة الثانية!' : 'جهّز القاعة الثانية'}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <span className="relative h-[10px] w-[96px] overflow-hidden rounded-full border-[1.5px] border-[#1d2747] bg-[#dfe6f3]">
                      <span
                        className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-b from-[#a4f56f] to-[#3fbb33]"
                        style={{ width: `${Math.round((objectiveDone / 6) * 100)}%` }}
                      />
                    </span>
                    <span dir="ltr" className="text-[11px] font-extrabold leading-none text-[#26304d] tabular-nums">
                      {objectiveDone}/6
                    </span>
                  </span>
                </span>
              </button>
            )}

            {!inGrandMarket &&
              !hall2Gate &&
              tycoon?.builtPads.hall_2_expansion &&
              stage1Completion &&
              !stage1Completed &&
              onOpenWorldMap && (
                <button
                  type="button"
                  tabIndex={-1}
                  dir={t.dir}
                  data-testid="hud-stage1-progress-pill"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenWorldMap('stage2_market');
                  }}
                  className="pointer-events-auto flex max-w-[238px] items-center gap-2 rounded-full border-[2.5px] border-[#d99316] bg-white/95 py-1 pl-3 pr-1.5 shadow-[0_3px_0_#8a5200,0_8px_16px_rgba(10,14,30,0.25)] active:translate-y-0.5 cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-[#8a5200] bg-gradient-to-b from-[#ffe27a] to-[#e6980c]">
                    <Crown className="h-4 w-4 text-white drop-shadow-[0_1px_0_#7a4a00]" strokeWidth={2.7} />
                  </span>
                  <span className="flex min-w-0 flex-col items-stretch">
                    <span className="truncate text-right text-[11.5px] font-extrabold leading-tight text-[#26304d]">
                      {settings.language === 'ar'
                        ? 'ختم المرحلة ١ (السوق الكبير)'
                        : 'Stage 1 Mastery (Grand Market)'}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5">
                      <span className="relative h-[9px] w-[96px] overflow-hidden rounded-full border-[1.5px] border-[#1d2747] bg-[#e9e3d5]">
                        <span
                          className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-b from-[#ffe27a] to-[#f2a818]"
                          style={{ width: `${Math.max(4, stage1Completion.percent)}%` }}
                        />
                      </span>
                      <span dir="ltr" className="text-[11px] font-extrabold leading-none text-[#8a5200] tabular-nums">
                        {stage1Completion.percent}%
                      </span>
                    </span>
                  </span>
                </button>
              )}

            {tycoon && !tycoon.starterBonusClaimed && onOpenTycoonModal && (
              <button
                type="button"
                data-testid="hud-claim-starter-pill"
                onClick={() => onOpenTycoonModal('starter_daily')}
                className="pointer-events-auto abtn abtn-green anim-float h-9 px-3"
              >
                <Gift className="h-4 w-4 text-white drop-shadow-[0_1px_0_#237a1f]" strokeWidth={3} />
                <span className="txt-stroke-sm stroke-green text-[13px] font-extrabold">مكافأة</span>
                <span dir="ltr" className="txt-stroke-sm stroke-green text-[13px] font-extrabold">+50</span>
                <ArcadeCoin className="h-5 w-5" />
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
                className="pointer-events-auto abtn abtn-gold animate-gold-pulse h-10 px-4"
              >
                <ArcadeCoin className="h-5 w-5" />
                <span className="txt-stroke-sm stroke-gold text-[13px] font-extrabold">{t.goldenBannerWaiting}</span>
              </button>
            )}
          </div>

          {/* Right column: compact floating arcade icon buttons (replaces wide bottom dock) */}
          <nav
            aria-label="Main Navigation"
            data-testid="hud-bottom-dock-desktop"
            className="pointer-events-auto flex flex-col items-center gap-2.5"
          >
            <SideButton
              testId="open-factory-modal-btn"
              navState={factoryState}
              tone="orange"
              label="المصانع"
              onClick={() => {
                if (onOpenTycoonModal) onOpenTycoonModal('factory');
                else onOpenManageShop('craft');
              }}
              badge={
                tycoon && (!factoryBuilt || factoryIsMaxPaused) ? (
                  <span className="anim-badge absolute -right-2 -top-2 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-[#e2392d] px-1 text-[10px] font-extrabold txt-stroke-sm stroke-red">
                    {!factoryBuilt ? TYCOON_FIRST_FACTORY_COST : '!'}
                  </span>
                ) : null
              }
            >
              <Factory className="h-6 w-6 text-white drop-shadow-[0_2px_0_rgba(161,79,0,0.9)]" strokeWidth={2.8} />
            </SideButton>

            <SideButton
              testId="open-carry-modal-btn"
              navState={upgradeState}
              tone="green"
              label="التطوير"
              onClick={() => {
                if (onOpenTycoonModal) onOpenTycoonModal('carry_build');
                else onOpenManageShop('upgrades');
              }}
            >
              <ChevronsUp className="h-7 w-7 text-white drop-shadow-[0_2px_0_rgba(35,122,31,0.9)]" strokeWidth={3.2} />
            </SideButton>

            <SideButton
              testId="open-hr-modal-btn"
              navState={hrState}
              tone="purple"
              label="الموظفين"
              onClick={() => {
                if (onOpenTycoonModal) onOpenTycoonModal('hr');
                else onOpenManageShop('staff');
              }}
              badge={
                !hrUnlocked ? (
                  <span className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#26304d]">
                    <Lock className="h-2.5 w-2.5 text-[#ffd34d]" strokeWidth={3.5} />
                  </span>
                ) : null
              }
            >
              <Users className="h-6 w-6 text-white drop-shadow-[0_2px_0_rgba(74,40,150,0.9)]" strokeWidth={2.8} />
            </SideButton>

            <SideButton
              testId="open-rewards-modal-btn"
              navState={rewardState}
              tone="gold"
              label="المكافآت"
              onClick={() => {
                if (onOpenTycoonModal) onOpenTycoonModal('starter_daily');
                else onOpenOrders('active');
              }}
              badge={
                hasRewardAvailable ? (
                  <span className="anim-badge absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#e2392d] text-[11px] font-extrabold txt-stroke-sm stroke-red">
                    !
                  </span>
                ) : null
              }
            >
              <Gift className="h-6 w-6 text-white drop-shadow-[0_2px_0_rgba(154,100,0,0.9)]" strokeWidth={2.8} />
            </SideButton>
          </nav>
        </div>

        {/* ===================== BOTTOM: joystick | contextual action ===================== */}
        {!cinematicActive && (
          <div className="flex items-end justify-between gap-2">
            <div className="pointer-events-auto shrink-0">
              <VirtualJoystick
                onChange={onJoystickChange}
                size={settings.joystickSize}
                opacity={settings.joystickOpacity}
              />
            </div>

            <div
              dir={t.dir}
              className="shrink-0 min-w-[96px] flex flex-col items-end justify-end"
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
                  className={`pointer-events-auto anim-panel-in abtn ${
                    interactInfo.highlight ? 'abtn-green' : 'abtn-blue'
                  } min-h-[50px] min-w-[116px] max-w-[200px] px-4 py-1.5`}
                >
                  <span
                    className={`txt-stroke-sm ${interactInfo.highlight ? 'stroke-green' : 'stroke-blue'} text-center text-[13px] font-extrabold leading-tight`}
                  >
                    {interactInfo.label}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/** Chunky square side-HUD icon button with an outlined label underneath. */
const SideButton: React.FC<{
  testId: string;
  tone: 'green' | 'orange' | 'blue' | 'purple' | 'red' | 'gold';
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  navState?: 'active' | 'locked' | 'normal';
  badge?: React.ReactNode;
  ariaLabel?: string;
}> = ({ testId, tone, label, onClick, children, navState, badge, ariaLabel }) => (
  <div className="flex flex-col items-center gap-1">
    <button
      type="button"
      tabIndex={-1}
      data-testid={testId}
      data-nav-state={navState}
      data-active={navState === 'active' ? 'true' : 'false'}
      aria-label={ariaLabel ?? label}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      className={`hud-sq abtn-${navState === 'locked' ? 'gray' : tone}`}
    >
      {children}
      {badge}
    </button>
    <span className="txt-stroke-sm text-[11px] font-extrabold leading-none">{label}</span>
  </div>
);
