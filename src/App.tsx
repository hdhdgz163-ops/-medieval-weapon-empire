import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveAdRequest,
  AdBannerBar,
  AdBreakWarningToast,
  AdOverlayModal,
} from './components/AdOverlayModal';
import { AdShopModal } from './components/AdShopModal';
import { CoronationBanner } from './components/CoronationBanner';
import { GameHud } from './components/GameHud';
import { GoldenCustomerModal } from './components/GoldenCustomerModal';
import { GrandMarketShopModal } from './components/GrandMarketShopModal';
import { LoadingScreen } from './components/LoadingScreen';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { ManagementTab, ShopManagementSheet } from './components/ShopManagementSheet';
import { SpecialOrdersModal } from './components/SpecialOrdersModal';
import { TitleScreen } from './components/TitleScreen';
import { TycoonModals, TycoonModalType } from './components/TycoonModals';
import { WorldMapModal } from './components/WorldMapModal';
import {
  AD_PACING,
  AdMonetizationState,
  canTriggerInterstitial,
  computeFreeCashAdReward,
  getRemainingSeconds,
  InterstitialPlacementId,
  isRealRewardedAdAvailable,
  loadAdMonetizationState,
  RewardedPlacementId,
  saveAdMonetizationState,
  showRealInterstitialAd,
  showRealRewardedAd,
  syncNativeBannerVisibility,
  triggerNativeRemoveAdsPurchase,
} from './game/adProvider';
import {
  AssetLoadProgressSnapshot,
  AssetScopeId,
  evaluateLoadingGate,
  getScopeAssetLoader,
  MIN_LOADING_SCREEN_MS,
} from './game/assetLoadingSystem';
import { soundEngine } from './game/audio';
import {
  clearGameState,
  createInitialShopState,
  createZeroWeaponMap,
  getDisplaySlotsPerWeapon,
  getEffectiveCheckoutDuration,
  getShopLevel,
  getTier2UpgradeEligibility,
  getTier3UpgradeEligibility,
  getTopSellingWeapon,
  getTotalDisplayedStock,
  getTotalReadyCount,
  getTotalSalaryPerCycle,
  getUnlockedWeaponsForTier,
  loadGameState,
} from './game/economy';
import {
  cloneGrandMarketWorldState,
  MarketFactoryId,
  MarketShopId,
} from './game/grandMarketWorld';
import { STRINGS } from './game/i18n';
import {
  GameSettings,
  loadSettings,
  resetDefaultSettings,
  saveSettings,
} from './game/settings';
import { ShopSceneController } from './game/ShopSceneController';
import {
  EmployeeId,
  ensureGrandMarketWorldState,
  ensureTycoonModeState,
  ensureTycoonRackLevelsMap,
  getBuiltFactoryWeaponIds,
  getPlayerCarryCapacity,
  TycoonPadId,
} from './game/tycoon';
import {
  GameScreenState,
  HudSnapshot,
  RackCategoryId,
  StaffRole,
  UpgradeId,
  WeaponId,
  WorldStageId,
} from './game/types';
import { WorldMapNodeId } from './game/worldMapStage';

function makeInitialSnapshot(): HudSnapshot {
  const s = loadGameState();
  const tycoon = ensureTycoonModeState(s);
  const maxPerWeapon = getDisplaySlotsPerWeapon(s);
  const unlockedCount = getUnlockedWeaponsForTier(s.shopTier).length;
  return {
    shopTier: s.shopTier,
    shopLevel: getShopLevel(s),
    shopOpen: s.shopOpen,
    doorOpenAmount: s.shopOpen ? 1 : 0,
    tier2Eligibility: getTier2UpgradeEligibility(s),
    tier3Eligibility: getTier3UpgradeEligibility(s),
    gold: s.gold,
    totalRevenue: s.totalRevenue,
    totalProfit: s.totalProfit,
    totalCraftSpent: s.totalCraftSpent,
    totalSalariesPaid: s.totalSalariesPaid,
    customersServed: s.customersServed,
    weaponsSoldCount: s.weaponsSoldCount,
    customersLeftWithoutBuying: s.customersLeftWithoutBuying ?? 0,
    regularSalesRevenue: s.regularSalesRevenue ?? 0,
    goldenSalesRevenue: s.goldenSalesRevenue ?? 0,
    soldByWeapon: { ...(s.soldByWeapon ?? createZeroWeaponMap(0)) },
    topSellingWeapon: getTopSellingWeapon(s),
    inventory: { ...s.inventory },
    readyBuffer: { ...s.readyBuffer },
    orderReadyBuffer: [...s.orderReadyBuffer],
    productLevels: { ...s.productLevels },
    totalReadyCount: getTotalReadyCount(s),
    playerCarrying: null,
    playerCarryingOrderId: null,
    playerCarryStack: [],
    playerCarryCapacity: getPlayerCarryCapacity(tycoon.playerCarryLevel),
    tycoon: {
      ...tycoon,
      factory: { ...tycoon.factory },
      builtPads: { ...tycoon.builtPads },
      rackLevels: { ...ensureTycoonRackLevelsMap(tycoon) },
      grandMarket: cloneGrandMarketWorldState(ensureGrandMarketWorldState(tycoon)),
    },
    maxPerWeapon,
    totalStock: getTotalDisplayedStock(s),
    maxTotalStock: maxPerWeapon * unlockedCount,
    upgrades: { ...s.upgrades },
    registerLevel: s.registerLevel,
    officeUnlocked: s.officeUnlocked,
    staff: {
      cashier: { ...s.staff.cashier },
      producer: { ...s.staff.producer },
      stocker: { ...s.staff.stocker },
    },
    blacksmiths: [
      { ...s.blacksmiths[0], craftQueue: [...s.blacksmiths[0].craftQueue] },
      { ...s.blacksmiths[1], craftQueue: [...s.blacksmiths[1].craftQueue] },
      { ...s.blacksmiths[2], craftQueue: [...s.blacksmiths[2].craftQueue] },
    ],
    totalSalaryPerCycle: getTotalSalaryPerCycle(s),
    salaryCycleProgress: 0,
    activeCraft: s.activeCraft,
    craftQueue: [...s.craftQueue],
    activeCustomerCount: 0,
    waitingQueueCount: 0,
    checkoutProgress: {
      active: false,
      progress: 0,
      duration: getEffectiveCheckoutDuration(s, s.staff.cashier.hired),
      byCashier: s.staff.cashier.hired,
      weaponId: null,
    },
    nearbyZone: null,
    lastEventText: null,
    activeOrders: s.activeOrders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it })) })),
    boardOrders: s.boardOrders.map((o) => ({ ...o, items: o.items.map((it) => ({ ...it })) })),
    goldenOffer: null,
    incomingSpecialOffer: null,
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ShopSceneController | null>(null);
  const tier2BannerTimerRef = useRef<number | null>(null);

  const initialLoaded = useRef(loadGameState());
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screenState, setScreenState] = useState<GameScreenState>(autostart ? 'playing' : 'title');
  const [settings, setSettings] = useState<GameSettings>(() => {
    const loaded = loadSettings();
    if (
      typeof window !== 'undefined' &&
      !window.localStorage.getItem('medieval_weapon_empire_settings_v1')
    ) {
      loaded.language = initialLoaded.current.language;
      loaded.muted = initialLoaded.current.muted;
    }
    return loaded;
  });

  const [hud, setHud] = useState<HudSnapshot>(() => makeInitialSnapshot());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tycoonModal, setTycoonModal] = useState<TycoonModalType>(null);
  const [focusedWeapon, setFocusedWeapon] = useState<WeaponId | null>(null);
  const [focusedCategory, setFocusedCategory] = useState<RackCategoryId | 'all'>('all');
  const [upgradedBannerTier, setUpgradedBannerTier] = useState<2 | 3 | null>(null);
  const [goldenModalOpen, setGoldenModalOpen] = useState(false);
  const [ordersModal, setOrdersModal] = useState<{
    open: boolean;
    tab: 'active' | 'board';
  }>({ open: false, tab: 'active' });
  const [managementSheet, setManagementSheet] = useState<{
    open: boolean;
    tab: ManagementTab;
    focusedSmith: 0 | 1 | 2 | null;
  }>({
    open: false,
    tab: 'craft',
    focusedSmith: null,
  });

  const [goldFlyTrigger, setGoldFlyTrigger] = useState<{
    id: number;
    amount: number;
    x: number;
    y: number;
  } | null>(null);

  // Hybrid-casual Ad Monetization state (Banner + Smart Interstitials + Rewarded Boosts + VIP)
  const [adState, setAdState] = useState<AdMonetizationState>(() => loadAdMonetizationState());
  const [adShopOpen, setAdShopOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [selectedMapNode, setSelectedMapNode] = useState<WorldMapNodeId>('stage1');
  const [coronationBannerOpen, setCoronationBannerOpen] = useState(false);
  const [activeMarketShopId, setActiveMarketShopId] = useState<MarketShopId | null>(null);
  const [portalTransitionVeil, setPortalTransitionVeil] = useState<{
    active: boolean;
    opacity: number;
    progress01: number;
  }>({ active: false, opacity: 0, progress01: 0 });
  const portalFadeTimerRef = useRef<number | null>(null);
  const grandMarketTravelInFlightRef = useRef(false);
  const travelToWorldStageRef = useRef<(stageId: WorldStageId) => void>(() => {});

  // Real Central Asset Loading System (7s mandatory minimum on boot + real GLB/texture verification)
  const initialBootScope: AssetScopeId =
    initialLoaded.current.tycoon?.activeWorldStage === 'stage2_market' &&
    initialLoaded.current.tycoon?.world1Stage1Completed
      ? 'grand_market'
      : 'world1_stage1';
  const [loadingOverlay, setLoadingOverlay] = useState<{
    visible: boolean;
    scope: AssetScopeId;
    minDurationMs: number;
    startedAtMs: number;
    onReadyAction?: 'enter_grand_market';
  }>(() => ({
    visible: true,
    scope: initialBootScope,
    minDurationMs: MIN_LOADING_SCREEN_MS,
    startedAtMs: Date.now(),
  }));
  const [loadingSnapshot, setLoadingSnapshot] = useState<AssetLoadProgressSnapshot>(() =>
    getScopeAssetLoader(initialBootScope).getSnapshot(),
  );
  const [loadingNowMs, setLoadingNowMs] = useState(() => Date.now());

  const [activeAd, setActiveAd] = useState<ActiveAdRequest | null>(null);
  const [adBreakWarningSec, setAdBreakWarningSec] = useState(0);
  const [adNowMs, setAdNowMs] = useState(() => Date.now());
  const sessionStartRef = useRef<number>(Date.now());
  const adBreakTimerRef = useRef<number | null>(null);

  const anyModalOpenRef = useRef(false);
  anyModalOpenRef.current =
    loadingOverlay.visible ||
    Boolean(tycoonModal) ||
    Boolean(activeMarketShopId) ||
    worldMapOpen ||
    adShopOpen ||
    Boolean(activeAd) ||
    goldenModalOpen ||
    ordersModal.open ||
    managementSheet.open ||
    settingsOpen;

  const income2xRemainingSec = getRemainingSeconds(adState.income2xEndsAt, adNowMs);
  const speedTurboRemainingSec = getRemainingSeconds(adState.speedTurboEndsAt, adNowMs);
  const freeCashCooldownSec = getRemainingSeconds(
    adState.lastFreeCashAt + AD_PACING.freeCashCooldownSec * 1000,
    adNowMs,
  );
  const builtFactoriesCount = hud.tycoon ? getBuiltFactoryWeaponIds(hud.tycoon).length : 1;
  const freeCashReward = computeFreeCashAdReward(
    hud.tycoon?.playerLevel ?? 1,
    Math.max(1, builtFactoriesCount),
  );

  // Tick boost countdowns every second & keep ShopSceneController multipliers synced
  useEffect(() => {
    if (screenState !== 'playing') return;
    const id = window.setInterval(() => setAdNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [screenState]);

  useEffect(() => {
    saveAdMonetizationState(adState);
  }, [adState]);

  useEffect(() => {
    controllerRef.current?.setAdBoostMultipliers(
      income2xRemainingSec > 0 ? AD_PACING.incomeBoostMultiplier : 1,
      speedTurboRemainingSec > 0 ? AD_PACING.speedBoostMultiplier : 1,
    );
  }, [income2xRemainingSec, speedTurboRemainingSec]);

  useEffect(() => {
    return () => {
      if (adBreakTimerRef.current !== null) {
        window.clearInterval(adBreakTimerRef.current);
      }
    };
  }, []);

  const launchRewardedAd = useCallback(
    async (
      placement: RewardedPlacementId,
      rewardTitle: string,
      rewardSubtext: string,
      onGranted: () => void,
    ) => {
      if (activeAd) return;
      if (isRealRewardedAdAvailable()) {
        const outcome = await showRealRewardedAd(placement);
        if (outcome === 'success') {
          setAdState((prev) => ({ ...prev, rewardedViewsCount: prev.rewardedViewsCount + 1 }));
          onGranted();
        }
        return;
      }

      setActiveAd({
        kind: 'rewarded',
        placement,
        rewardTitle,
        rewardSubtext,
        onComplete: () => {
          setActiveAd(null);
          setAdState((prev) => ({ ...prev, rewardedViewsCount: prev.rewardedViewsCount + 1 }));
          onGranted();
        },
        onCancel: () => {
          setActiveAd(null);
        },
      });
    },
    [activeAd],
  );

  const triggerInterstitialNow = useCallback(
    async (placement: InterstitialPlacementId = 'modal_close_break') => {
      if (activeAd) return;
      const now = Date.now();
      const nativeRes = await showRealInterstitialAd(placement);
      if (nativeRes !== 'unavailable') {
        if (nativeRes === 'shown') {
          setAdState((prev) => ({
            ...prev,
            lastInterstitialAt: now,
            interstitialViewsCount: prev.interstitialViewsCount + 1,
          }));
        }
        return;
      }

      setActiveAd({
        kind: 'interstitial',
        placement,
        onComplete: () => {
          setActiveAd(null);
          setAdState((prev) => ({
            ...prev,
            lastInterstitialAt: Date.now(),
            interstitialViewsCount: prev.interstitialViewsCount + 1,
          }));
        },
      });
    },
    [activeAd],
  );

  /** Triggers a Pizza-Ready style friendly 3s Ad Break countdown on natural modal closes when eligible. */
  const maybeTriggerInterstitialBreak = useCallback(() => {
    if (activeAd || adBreakWarningSec > 0) return;
    if (!canTriggerInterstitial(adState, sessionStartRef.current, Date.now())) return;
    let remaining = AD_PACING.interstitialWarningSec;
    setAdBreakWarningSec(remaining);
    if (adBreakTimerRef.current !== null) {
      window.clearInterval(adBreakTimerRef.current);
    }
    adBreakTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        if (adBreakTimerRef.current !== null) {
          window.clearInterval(adBreakTimerRef.current);
          adBreakTimerRef.current = null;
        }
        setAdBreakWarningSec(0);
        void triggerInterstitialNow('modal_close_break');
      } else {
        setAdBreakWarningSec(remaining);
      }
    }, 1000);
  }, [activeAd, adBreakWarningSec, adState, triggerInterstitialNow]);

  const handleWatchIncome2x = useCallback(() => {
    void launchRewardedAd(
      'income_2x',
      'أرباح مضاعفة ×2',
      'ضاعف جميع أرباح المبيعات في المتجر لمدة 3 دقائق!',
      () => {
        const now = Date.now();
        setAdNowMs(now);
        setAdState((prev) => {
          const base = Math.max(now, prev.income2xEndsAt);
          return {
            ...prev,
            income2xEndsAt: base + AD_PACING.incomeBoostDurationSec * 1000,
          };
        });
        soundEngine.playUpgradeFanfare();
      },
    );
  }, [launchRewardedAd]);

  const handleWatchSpeedTurbo = useCallback(() => {
    void launchRewardedAd(
      'speed_turbo',
      'توربو السرعة +40%',
      'سرعة حركة فائقة لمدة دقيقتين لجمع الأسلحة والذهب بسرعة!',
      () => {
        const now = Date.now();
        setAdNowMs(now);
        setAdState((prev) => {
          const base = Math.max(now, prev.speedTurboEndsAt);
          return {
            ...prev,
            speedTurboEndsAt: base + AD_PACING.speedBoostDurationSec * 1000,
          };
        });
        soundEngine.playUpgradeFanfare();
      },
    );
  }, [launchRewardedAd]);

  const handleWatchFreeCash = useCallback(() => {
    if (freeCashCooldownSec > 0) return;
    const reward = freeCashReward;
    void launchRewardedAd(
      'free_cash_drop',
      `كيس ذهب مجاني (+${reward.toLocaleString('en-US')})`,
      'أكمل المشاهدة لاستلام الذهب الفوري مباشرة في خزينتك!',
      () => {
        const now = Date.now();
        setAdNowMs(now);
        setAdState((prev) => ({ ...prev, lastFreeCashAt: now }));
        controllerRef.current?.grantAdBonusGold(reward);
        setGoldFlyTrigger({
          id: now + Math.random(),
          amount: reward,
          x: window.innerWidth * 0.5,
          y: window.innerHeight * 0.5,
        });
      },
    );
  }, [freeCashCooldownSec, freeCashReward, launchRewardedAd]);

  const handleWatchOffline2x = useCallback(() => {
    const pending = hud.tycoon?.pendingOfflineGold ?? 0;
    if (pending <= 0) return;
    void launchRewardedAd(
      'offline_2x',
      `مضاعفة أرباح الغياب (+${(pending * 2).toLocaleString('en-US')})`,
      'اضرب أرباح غيابك ×2 فور انتهاء الإعلان!',
      () => {
        const claimed = controllerRef.current?.triggerClaimOfflineReward(2) ?? 0;
        setTycoonModal(null);
        if (claimed > 0) {
          setGoldFlyTrigger({
            id: Date.now() + Math.random(),
            amount: claimed,
            x: window.innerWidth * 0.5,
            y: window.innerHeight * 0.48,
          });
        }
      },
    );
  }, [hud.tycoon?.pendingOfflineGold, launchRewardedAd]);

  const handleToggleRemoveAdsVip = useCallback(async () => {
    const nativePurchase = await triggerNativeRemoveAdsPurchase();
    if (nativePurchase !== 'unavailable') {
      if (nativePurchase) {
        setAdState((prev) => ({ ...prev, adsRemoved: true }));
        soundEngine.playGoldenRewardChime();
      }
      return;
    }
    setAdState((prev) => ({ ...prev, adsRemoved: !prev.adsRemoved }));
    soundEngine.playUpgradeFanfare();
  }, []);

  const hasSavedProgress =
    Boolean(hud.tycoon?.builtPads.factory_wooden_sword) ||
    hud.customersServed > 0 ||
    hud.totalCraftSpent > 0 ||
    hud.officeUnlocked;

  const triggerTierCelebration = useCallback((tier: 2 | 3) => {
    setUpgradedBannerTier(tier);
    setManagementSheet((prev) => ({ ...prev, open: false }));
    if (tier2BannerTimerRef.current) {
      window.clearTimeout(tier2BannerTimerRef.current);
    }
    tier2BannerTimerRef.current = window.setTimeout(() => {
      setUpgradedBannerTier(null);
    }, 4400);
  }, []);

  useEffect(() => {
    document.body.dataset.state = screenState;
    controllerRef.current?.setScreenState(screenState);
    if (screenState === 'playing' && !settings.muted && settings.musicVolume > 0.01) {
      soundEngine.startMusic();
    } else if (screenState !== 'playing') {
      soundEngine.stopMusic();
    }
  }, [screenState, settings.muted, settings.musicVolume]);

  useEffect(() => {
    document.documentElement.lang = settings.language;
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [settings.language]);

  useEffect(() => {
    soundEngine.setMuted(settings.muted);
    soundEngine.setVolumes(settings.musicVolume, settings.sfxVolume);
    controllerRef.current?.setMuted(settings.muted);
    controllerRef.current?.setLanguage(settings.language);
    controllerRef.current?.setGraphicsQuality(settings.graphicsQuality);
    controllerRef.current?.setTargetFps(settings.targetFps);
    controllerRef.current?.setMoveSensitivity(settings.moveSensitivity);
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const saved = loadGameState();
    saved.language = settings.language;
    saved.muted = settings.muted;

    const controller = new ShopSceneController(mount, saved, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onToast: () => {},
      onGoldCollected: (amount, x, y) => {
        setGoldFlyTrigger({ id: Date.now() + Math.random(), amount, x, y });
      },
      onFocusWeapon: (weaponId) => setFocusedWeapon(weaponId),
      onFocusCategory: () => {
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet((prev) => ({ ...prev, open: false }));
        setTycoonModal('factory');
      },
      onOpenOfficeModal: () => {
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet((prev) => ({ ...prev, open: false }));
        setTycoonModal('hr');
      },
      onOpenSmithsModal: () => {
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet((prev) => ({ ...prev, open: false }));
        setTycoonModal('factory');
      },
      onShopTierUpgraded: (newTier) => {
        triggerTierCelebration(newTier >= 3 ? 3 : 2);
      },
      onGoldenCheckoutReady: () => {
        if (!anyModalOpenRef.current) {
          setOrdersModal((prev) => ({ ...prev, open: false }));
          setManagementSheet((prev) => ({ ...prev, open: false }));
          setGoldenModalOpen(true);
        }
      },
      onSpecialCustomerOffer: () => {
        if (!anyModalOpenRef.current) {
          setGoldenModalOpen(false);
          setManagementSheet((prev) => ({ ...prev, open: false }));
          setOrdersModal({ open: true, tab: 'active' });
        }
      },
      onOpenOrdersModal: (initialTab) => {
        setGoldenModalOpen(false);
        setManagementSheet((prev) => ({ ...prev, open: false }));
        setOrdersModal({ open: true, tab: initialTab ?? 'active' });
      },
      onStage1Coronation: () => {
        setCoronationBannerOpen(true);
      },
      onOpenWorldMap: (focus) => {
        setTycoonModal(null);
        setActiveMarketShopId(null);
        setAdShopOpen(false);
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet((prev) => ({ ...prev, open: false }));
        setSettingsOpen(false);
        const targetNode: WorldMapNodeId = focus ?? 'stage1';
        setSelectedMapNode(targetNode);
        setWorldMapOpen(true);
        controller.setWorldMapMode(true, targetNode);
      },
      onOpenGrandMarketShop: (shopId) => {
        setTycoonModal(null);
        setAdShopOpen(false);
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet((prev) => ({ ...prev, open: false }));
        setActiveMarketShopId(shopId);
      },
      onRequestGrandMarketTransition: () => {
        travelToWorldStageRef.current('stage2_market');
      },
      onPortalTransitionVisual: (snap) => {
        if (snap.active) {
          if (portalFadeTimerRef.current) {
            window.clearTimeout(portalFadeTimerRef.current);
            portalFadeTimerRef.current = null;
          }
          setPortalTransitionVeil({
            active: true,
            opacity: snap.veilOpacity,
            progress01: snap.progress01,
          });
        }
      },
    });
    controller.setScreenState(autostart ? 'playing' : 'title');
    controller.setGraphicsQuality(settings.graphicsQuality);
    controller.setTargetFps(settings.targetFps);
    controller.setMoveSensitivity(settings.moveSensitivity);
    controllerRef.current = controller;

    return () => {
      if (tier2BannerTimerRef.current) window.clearTimeout(tier2BannerTimerRef.current);
      if (portalFadeTimerRef.current) window.clearTimeout(portalFadeTimerRef.current);
      soundEngine.stopMusic();
      controller.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Central Asset Loading lifecycle: tracks real GLB/texture readiness + 7s minimum floor
  useEffect(() => {
    if (!loadingOverlay.visible) return;
    const loader = getScopeAssetLoader(loadingOverlay.scope);
    const unsub = loader.subscribe((snap) => {
      setLoadingSnapshot(snap);
      if (snap.allEssentialReady && !loader.isMaterialsPrepared()) {
        controllerRef.current?.prepareSceneMaterials();
        loader.markMaterialsPrepared();
      }
    });
    void loader.loadAll();

    const timer = window.setInterval(() => {
      setLoadingNowMs(Date.now());
    }, 100);

    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, [loadingOverlay.visible, loadingOverlay.scope, loadingOverlay.startedAtMs]);

  const loadingGate = evaluateLoadingGate({
    snapshot: loadingSnapshot,
    elapsedMs: loadingNowMs - loadingOverlay.startedAtMs,
    minDurationMs: loadingOverlay.minDurationMs,
  });

  useEffect(() => {
    if (!loadingOverlay.visible || !loadingGate.canEnterGame) return;
    const readyAction = loadingOverlay.onReadyAction;
    setLoadingOverlay((prev) => ({ ...prev, visible: false, onReadyAction: undefined }));
    if (readyAction === 'enter_grand_market') {
      const moved = controllerRef.current?.travelToWorldStage('stage2_market', false);
      if (moved) {
        setWorldMapOpen(false);
        setSelectedMapNode('stage2_market');
      }
      grandMarketTravelInFlightRef.current = false;
      setPortalTransitionVeil({ active: false, opacity: 0, progress01: 0 });
    }
  }, [loadingOverlay.visible, loadingOverlay.onReadyAction, loadingGate.canEnterGame]);

  const handleRetryAssetLoading = useCallback(() => {
    const loader = getScopeAssetLoader(loadingOverlay.scope);
    setLoadingNowMs(Date.now());
    void loader.retryFailed();
  }, [loadingOverlay.scope]);

  // Automatically surface Offline Rewards modal if player returns with pending offline earnings
  const autoOpenedOfflineRef = useRef(false);
  useEffect(() => {
    if (
      !loadingOverlay.visible &&
      screenState === 'playing' &&
      !autoOpenedOfflineRef.current &&
      (hud.tycoon?.pendingOfflineGold ?? 0) > 0
    ) {
      autoOpenedOfflineRef.current = true;
      setTycoonModal('offline');
    }
  }, [loadingOverlay.visible, screenState, hud.tycoon?.pendingOfflineGold]);

  const isHrRoomStageOpen =
    screenState === 'playing' &&
    tycoonModal === 'hr' &&
    Boolean(hud.tycoon?.builtPads.hr_room);

  useEffect(() => {
    controllerRef.current?.setHrRoomMode(isHrRoomStageOpen, 1);
  }, [isHrRoomStageOpen]);

  useEffect(() => {
    if (screenState !== 'playing' && worldMapOpen) {
      setWorldMapOpen(false);
      controllerRef.current?.setWorldMapMode(false);
    }
  }, [screenState, worldMapOpen]);

  const handleOpenWorldMap = useCallback(
    (focus?: WorldMapNodeId) => {
      setTycoonModal(null);
      setActiveMarketShopId(null);
      setAdShopOpen(false);
      setGoldenModalOpen(false);
      setOrdersModal((prev) => ({ ...prev, open: false }));
      setManagementSheet((prev) => ({ ...prev, open: false }));
      setSettingsOpen(false);
      const activeStageNode: WorldMapNodeId =
        hud.tycoon?.activeWorldStage === 'stage2_market' && hud.tycoon?.world1Stage1Completed
          ? 'stage2_market'
          : 'stage1';
      const targetNode = focus ?? activeStageNode;
      setSelectedMapNode(targetNode);
      setWorldMapOpen(true);
      soundEngine.playUiClick(1.06);
      controllerRef.current?.setWorldMapMode(true, targetNode);
    },
    [hud.tycoon?.activeWorldStage, hud.tycoon?.world1Stage1Completed],
  );

  const handleCloseWorldMap = useCallback(() => {
    setWorldMapOpen(false);
    soundEngine.playUiClick(0.92);
    controllerRef.current?.setWorldMapMode(false);
  }, []);

  const handleSelectWorldMapNode = useCallback((nodeId: WorldMapNodeId) => {
    setSelectedMapNode(nodeId);
    soundEngine.playUiClick(1.04);
    controllerRef.current?.selectWorldMapNode(nodeId);
  }, []);

  const handlePanWorldMap = useCallback((dxPx: number, dyPx: number) => {
    controllerRef.current?.panWorldMap(dxPx, dyPx);
  }, []);

  const handlePickWorldMapNode = useCallback((clientX: number, clientY: number) => {
    const picked = controllerRef.current?.pickWorldMapNode(clientX, clientY);
    if (picked) {
      setSelectedMapNode(picked);
    }
  }, []);

  const handleTravelToWorldStage = useCallback((stageId: WorldStageId) => {
    setActiveMarketShopId(null);
    if (stageId === 'stage2_market') {
      if (grandMarketTravelInFlightRef.current) return;
      grandMarketTravelInFlightRef.current = true;
      const gmLoader = getScopeAssetLoader('grand_market');
      const snap = gmLoader.getSnapshot();
      if (!snap.allEssentialReady) {
        // Preload Grand Market GLBs & textures with real loading overlay before showing the arena
        setWorldMapOpen(false);
        controllerRef.current?.setWorldMapMode(false);
        setPortalTransitionVeil({ active: false, opacity: 0, progress01: 0 });
        const now = Date.now();
        setLoadingNowMs(now);
        setLoadingSnapshot(snap);
        setLoadingOverlay({
          visible: true,
          scope: 'grand_market',
          minDurationMs: 1200,
          startedAtMs: now,
          onReadyAction: 'enter_grand_market',
        });
        return;
      }
    }
    const moved = controllerRef.current?.travelToWorldStage(stageId, false);
    if (moved) {
      setWorldMapOpen(false);
      setSelectedMapNode(stageId === 'stage2_market' ? 'stage2_market' : 'stage1');
    }
    if (stageId === 'stage2_market') {
      // Smooth royal veil reveal after instant warp when Grand Market assets are already cached
      setPortalTransitionVeil({ active: true, opacity: 1, progress01: 1 });
      if (portalFadeTimerRef.current) window.clearTimeout(portalFadeTimerRef.current);
      portalFadeTimerRef.current = window.setTimeout(() => {
        setPortalTransitionVeil({ active: true, opacity: 0, progress01: 1 });
        portalFadeTimerRef.current = window.setTimeout(() => {
          setPortalTransitionVeil({ active: false, opacity: 0, progress01: 0 });
          grandMarketTravelInFlightRef.current = false;
        }, 420);
      }, 260);
    } else {
      grandMarketTravelInFlightRef.current = false;
      setPortalTransitionVeil({ active: false, opacity: 0, progress01: 0 });
    }
  }, []);
  travelToWorldStageRef.current = handleTravelToWorldStage;

  const handleGrandMarketFactoryAction = useCallback(
    (shopId: MarketShopId, factoryId: MarketFactoryId) => {
      controllerRef.current?.triggerGrandMarketFactoryAction(shopId, factoryId);
    },
    [],
  );

  const handleGrandMarketSellStock = useCallback((shopId: MarketShopId) => {
    controllerRef.current?.triggerGrandMarketSellStock(shopId);
  }, []);

  const handleUnlockGrandMarketShop = useCallback((shopId: MarketShopId) => {
    controllerRef.current?.triggerUnlockGrandMarketShop(shopId);
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRestoreDefaults = useCallback(() => {
    setSettings((prev) => resetDefaultSettings(prev.language));
  }, []);

  const enterPlaying = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.playUiClick(1.1);
    setSettingsOpen(false);
    setScreenState('playing');
  }, []);

  const handleResetShop = useCallback(() => {
    clearGameState();
    const fresh = createInitialShopState();
    ensureTycoonModeState(fresh);
    fresh.language = settings.language;
    fresh.muted = settings.muted;
    controllerRef.current?.replaceState(fresh);
    setFocusedWeapon(null);
    setFocusedCategory('all');
    setUpgradedBannerTier(null);
    setGoldFlyTrigger(null);
    setGoldenModalOpen(false);
    setTycoonModal(null);
    setActiveMarketShopId(null);
    setWorldMapOpen(false);
    setSelectedMapNode('stage1');
    setCoronationBannerOpen(false);
    setOrdersModal({ open: false, tab: 'active' });
    setManagementSheet({ open: false, tab: 'craft', focusedSmith: null });
    setSettingsOpen(false);
    setScreenState('playing');
  }, [settings.language, settings.muted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (loadingOverlay.visible) return;
      if (screenState === 'title' && !settingsOpen && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        enterPlaying();
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (activeMarketShopId && e.key === 'Escape') {
          e.preventDefault();
          setActiveMarketShopId(null);
          return;
        }
        if (worldMapOpen && e.key === 'Escape') {
          e.preventDefault();
          handleCloseWorldMap();
          return;
        }
        if (tycoonModal && e.key === 'Escape') {
          e.preventDefault();
          setTycoonModal(null);
          return;
        }
        if (settingsOpen && e.key === 'Escape') {
          e.preventDefault();
          setSettingsOpen(false);
          return;
        }
        if (goldenModalOpen && e.key === 'Escape') {
          e.preventDefault();
          setGoldenModalOpen(false);
          return;
        }
        if (ordersModal.open && e.key === 'Escape') {
          e.preventDefault();
          setOrdersModal((prev) => ({ ...prev, open: false }));
          return;
        }
        if (managementSheet.open && e.key === 'Escape') {
          e.preventDefault();
          setManagementSheet((prev) => ({ ...prev, open: false }));
          return;
        }
        if (screenState === 'playing') {
          e.preventDefault();
          if (worldMapOpen) {
            setWorldMapOpen(false);
            controllerRef.current?.setWorldMapMode(false);
          }
          setTycoonModal(null);
          setActiveMarketShopId(null);
          setGoldenModalOpen(false);
          setOrdersModal((prev) => ({ ...prev, open: false }));
          setManagementSheet((prev) => ({ ...prev, open: false }));
          setScreenState('paused');
        } else if (screenState === 'paused' && !settingsOpen) {
          e.preventDefault();
          setScreenState('playing');
        }
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        setSettings((prev) => ({ ...prev, muted: !prev.muted }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    loadingOverlay.visible,
    screenState,
    activeMarketShopId,
    worldMapOpen,
    tycoonModal,
    settingsOpen,
    goldenModalOpen,
    ordersModal.open,
    managementSheet.open,
    enterPlaying,
    handleCloseWorldMap,
  ]);

  const handleCraft = useCallback((weaponId: WeaponId) => {
    setFocusedWeapon(weaponId);
    controllerRef.current?.triggerCraft(weaponId);
  }, []);

  const handleCraftOnSmith = useCallback((weaponId: WeaponId, smithIndex: 0 | 1 | 2) => {
    setFocusedWeapon(weaponId);
    controllerRef.current?.triggerCraft(weaponId, smithIndex);
  }, []);

  const handleUpgradeProduct = useCallback((weaponId: WeaponId) => {
    controllerRef.current?.triggerUpgradeProduct(weaponId);
  }, []);

  const handleUpgradeSmith = useCallback((smithIndex: 0 | 1 | 2) => {
    controllerRef.current?.triggerUpgradeBlacksmith(smithIndex);
  }, []);

  const handleToggleSmithAuto = useCallback((smithIndex: 0 | 1 | 2) => {
    controllerRef.current?.triggerToggleBlacksmithAuto(smithIndex);
  }, []);

  const handleSetSmithSpecialty = useCallback(
    (smithIndex: 0 | 1 | 2, weaponId: WeaponId | 'auto') => {
      controllerRef.current?.triggerSetBlacksmithSpecialty(smithIndex, weaponId);
    },
    [],
  );

  const handleUpgrade = useCallback((upgradeId: UpgradeId) => {
    controllerRef.current?.triggerUpgrade(upgradeId);
  }, []);

  const handleUpgradeRegister = useCallback(() => {
    controllerRef.current?.triggerRegisterUpgrade();
  }, []);

  const handleUnlockOffice = useCallback(() => {
    controllerRef.current?.triggerUnlockOffice();
  }, []);

  const handleHireStaff = useCallback((role: StaffRole) => {
    controllerRef.current?.triggerHireStaff(role);
  }, []);

  const handleUpgradeStaff = useCallback((role: StaffRole) => {
    controllerRef.current?.triggerUpgradeStaff(role);
  }, []);

  const handleToggleStaffAuto = useCallback((role: StaffRole) => {
    controllerRef.current?.triggerToggleStaffAuto(role);
  }, []);

  const handleToggleShopOpen = useCallback(() => {
    controllerRef.current?.toggleShopOpen();
  }, []);

  const handleUpgradeShopTier = useCallback(() => {
    controllerRef.current?.triggerUpgradeShopTier();
  }, []);

  const handleJoystickChange = useCallback((dx: number, dy: number) => {
    controllerRef.current?.setJoystickInput(dx, dy);
  }, []);

  const handlePrimaryInteract = useCallback(() => {
    controllerRef.current?.triggerPrimaryInteract();
  }, []);

  const handleBuildPad = useCallback((padId: TycoonPadId) => {
    controllerRef.current?.triggerBuildPad(padId);
  }, []);

  const showBottomBanner =
    screenState === 'playing' &&
    !isHrRoomStageOpen &&
    !worldMapOpen &&
    !adState.adsRemoved &&
    !activeAd;

  useEffect(() => {
    syncNativeBannerVisibility(showBottomBanner);
  }, [showBottomBanner]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#cce2eb]">
      <div
        ref={canvasMountRef}
        data-testid="shop-canvas"
        className="fixed inset-0 z-0 w-full h-full"
      />

      {screenState === 'title' && (
        <TitleScreen
          language={settings.language}
          hasSavedProgress={hasSavedProgress}
          savedGold={hud.gold}
          savedServed={hud.customersServed}
          showHints={settings.showHints}
          onPlay={enterPlaying}
          onContinue={enterPlaying}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screenState === 'playing' && !isHrRoomStageOpen && !worldMapOpen && (
        <GameHud
          hud={hud}
          settings={settings}
          activeTycoonModal={tycoonModal}
          upgradedBannerTier={upgradedBannerTier}
          goldFlyTrigger={goldFlyTrigger}
          bannerVisible={showBottomBanner}
          income2xRemainingSec={income2xRemainingSec}
          speedTurboRemainingSec={speedTurboRemainingSec}
          onToggleShopOpen={handleToggleShopOpen}
          onUpgradeShopTier={handleUpgradeShopTier}
          onOpenManageShop={(tab?: ManagementTab) => {
            setGoldenModalOpen(false);
            setAdShopOpen(false);
            setTycoonModal(null);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({
              open: true,
              tab: tab ?? prev.tab,
              focusedSmith: null,
            }));
          }}
          onOpenOrders={(tab) => {
            setGoldenModalOpen(false);
            setAdShopOpen(false);
            setTycoonModal(null);
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setOrdersModal({ open: true, tab: tab ?? 'active' });
          }}
          onOpenGoldenOffer={() => {
            setTycoonModal(null);
            setAdShopOpen(false);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setGoldenModalOpen(true);
          }}
          onOpenTycoonModal={(modal) => {
            setGoldenModalOpen(false);
            setAdShopOpen(false);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setTycoonModal(modal);
          }}
          onOpenWorldMap={handleOpenWorldMap}
          onOpenAdShop={() => {
            setTycoonModal(null);
            setGoldenModalOpen(false);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setAdShopOpen(true);
          }}
          onWatchIncome2x={handleWatchIncome2x}
          onWatchSpeedTurbo={handleWatchSpeedTurbo}
          onJoystickChange={handleJoystickChange}
          onPrimaryInteract={handlePrimaryInteract}
          onPause={() => {
            setTycoonModal(null);
            setAdShopOpen(false);
            setGoldenModalOpen(false);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setScreenState('paused');
          }}
        />
      )}

      <CoronationBanner
        visible={screenState === 'playing' && !worldMapOpen && coronationBannerOpen}
        language={settings.language}
        onOpenWorldMap={() => handleOpenWorldMap('stage2_market')}
        onDismiss={() => setCoronationBannerOpen(false)}
      />

      <WorldMapModal
        visible={!loadingOverlay.visible && screenState === 'playing' && worldMapOpen}
        tycoon={hud.tycoon}
        language={settings.language}
        selectedNode={selectedMapNode}
        onSelectNode={handleSelectWorldMapNode}
        onPan={handlePanWorldMap}
        onPickNode={handlePickWorldMapNode}
        onTravel={handleTravelToWorldStage}
        onClose={handleCloseWorldMap}
      />

      <GrandMarketShopModal
        visible={!loadingOverlay.visible && screenState === 'playing' && Boolean(activeMarketShopId)}
        shopId={activeMarketShopId}
        world={hud.tycoon?.grandMarket}
        gold={hud.gold}
        language={settings.language}
        onFactoryAction={handleGrandMarketFactoryAction}
        onSellStock={handleGrandMarketSellStock}
        onUnlockShop={handleUnlockGrandMarketShop}
        onClose={() => setActiveMarketShopId(null)}
      />

      {portalTransitionVeil.active && !loadingOverlay.visible && (
        <div
          data-testid="royal-portal-transition-veil"
          className="pointer-events-none fixed inset-0 z-[120] flex flex-col items-center justify-center transition-opacity duration-300"
          style={{
            opacity: Math.max(0, Math.min(1, portalTransitionVeil.opacity)),
            background:
              'radial-gradient(circle at 50% 48%, rgba(254, 240, 138, 0.34) 0%, rgba(59, 130, 246, 0.86) 36%, rgba(49, 24, 114, 0.96) 72%, rgba(12, 18, 46, 0.99) 100%)',
          }}
        >
          <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-[#f6c74a]/80 bg-[#0d173b]/85 px-7 py-5 shadow-[0_0_48px_rgba(246,199,74,0.42)] backdrop-blur-md">
            <div className="h-12 w-12 animate-spin rounded-full border-[3.5px] border-[#fde047]/25 border-t-[#fde047] border-r-[#93c5fd]" />
            <div className="text-center">
              <div className="text-lg font-black tracking-wide text-[#fef08a] drop-shadow">
                {settings.language === 'ar'
                  ? 'البوابة الملكية — السوق الكبير'
                  : 'Royal Portal — Grand Market'}
              </div>
              <div className="mt-1 text-xs font-bold text-[#bfdbfe]">
                {settings.language === 'ar'
                  ? 'جاري الانتقال إلى قلب المملكة...'
                  : 'Warping to the Heart of the Kingdom...'}
              </div>
            </div>
          </div>
        </div>
      )}

      <LoadingScreen
        visible={loadingOverlay.visible}
        language={settings.language}
        titleAr={
          loadingOverlay.scope === 'grand_market'
            ? 'السوق الكبير — قلب المملكة'
            : 'إمبراطورية الأسلحة الوسطى'
        }
        titleEn={
          loadingOverlay.scope === 'grand_market'
            ? 'The Grand Market — Heart of the Kingdom'
            : 'Medieval Weapon Empire'
        }
        subtitleAr={
          loadingOverlay.scope === 'grand_market'
            ? 'جاري تحميل مباني ومصانع السوق الكبير...'
            : 'جاري تحميل الأصول الأساسية والمجسمات والخامات...'
        }
        subtitleEn={
          loadingOverlay.scope === 'grand_market'
            ? 'Loading Grand Market buildings and factories...'
            : 'Loading essential 3D models, textures, and materials...'
        }
        snapshot={loadingSnapshot}
        gate={loadingGate}
        onRetry={handleRetryAssetLoading}
      />

      {screenState === 'playing' && tycoonModal && (
        <TycoonModals
          hud={hud}
          language={settings.language}
          activeModal={tycoonModal}
          freeCashReward={freeCashReward}
          freeCashCooldownSec={freeCashCooldownSec}
          onClose={() => {
            const closing = tycoonModal;
            setTycoonModal(null);
            if (closing === 'factory' || closing === 'carry_build' || closing === 'hr') {
              maybeTriggerInterstitialBreak();
            }
          }}
          onClaimStarterBonus={() => {
            controllerRef.current?.triggerClaimStarterBonus();
          }}
          onClaimDailyReward={() => {
            controllerRef.current?.triggerClaimDailyReward();
          }}
          onClaimOfflineReward={() => {
            controllerRef.current?.triggerClaimOfflineReward(1);
            setTycoonModal(null);
          }}
          onWatchOffline2x={handleWatchOffline2x}
          onWatchFreeCash={handleWatchFreeCash}
          onBuildPad={handleBuildPad}
          onUpgradeFactory={(weaponId) => {
            controllerRef.current?.triggerUpgradeFactory(weaponId);
          }}
          onUpgradeRack={(weaponId) => {
            controllerRef.current?.triggerUpgradeWeaponRack(weaponId);
          }}
          onUpgradeMechanical={(weaponId) => {
            controllerRef.current?.triggerUpgradeFactoryMechanical(weaponId);
          }}
          onUpgradeArmySupplyRack={() => {
            controllerRef.current?.triggerUpgradeArmySupplyRack();
          }}
          onUpgradeExtraShelf={(hall) => {
            controllerRef.current?.triggerUpgradeExtraShelf(hall);
          }}
          onUpgradePlayerCarry={() => {
            controllerRef.current?.triggerUpgradePlayerCarry();
          }}
          onUpgradePlayerSpeed={() => {
            controllerRef.current?.triggerUpgradePlayerSpeed();
          }}
          onHireEmployee={(empId: EmployeeId) => {
            controllerRef.current?.triggerHireTycoonEmployee(empId);
          }}
          onUpgradeEmployee={(empId: EmployeeId, track) => {
            controllerRef.current?.triggerUpgradeTycoonEmployee(empId, track);
          }}
          onSelectHrEmployee={(empId: EmployeeId) => {
            controllerRef.current?.selectHrRoomEmployee(empId);
          }}
          onHireStaff={(role) => {
            controllerRef.current?.triggerHireStaff(role);
          }}
          onUpgradeStaff={(role) => {
            controllerRef.current?.triggerUpgradeStaff(role);
          }}
        />
      )}

      {screenState === 'playing' && adShopOpen && (
        <AdShopModal
          gold={hud.gold}
          adState={adState}
          freeCashReward={freeCashReward}
          nowMs={adNowMs}
          onWatchIncome2x={() => {
            setAdShopOpen(false);
            handleWatchIncome2x();
          }}
          onWatchSpeedTurbo={() => {
            setAdShopOpen(false);
            handleWatchSpeedTurbo();
          }}
          onWatchFreeCash={() => {
            setAdShopOpen(false);
            handleWatchFreeCash();
          }}
          onToggleRemoveAdsVip={() => {
            void handleToggleRemoveAdsVip();
          }}
          onTestInterstitial={() => {
            setAdShopOpen(false);
            void triggerInterstitialNow('manual_preview');
          }}
          onClose={() => setAdShopOpen(false)}
        />
      )}

      {screenState === 'playing' && goldenModalOpen && hud.goldenOffer && (
        <GoldenCustomerModal
          offer={hud.goldenOffer}
          language={settings.language}
          onResolveNormal={(txId) => {
            controllerRef.current?.resolveGoldenCheckout(txId, 'normal');
            setGoldenModalOpen(false);
          }}
          onResolveTenX={(txId) => {
            const res = controllerRef.current?.resolveGoldenCheckout(txId, 'golden_10x');
            setGoldenModalOpen(false);
            if (res?.ok && res.payout > 0) {
              setGoldFlyTrigger({
                id: Date.now() + Math.random(),
                amount: res.payout,
                x: window.innerWidth * 0.5,
                y: window.innerHeight * 0.45,
              });
            }
          }}
          onResolveAdReward={(txId, explicitAmount) => {
            const res = controllerRef.current?.resolveGoldenCheckout(txId, 'ad_reward', explicitAmount);
            setGoldenModalOpen(false);
            if (res?.ok && res.payout > 0) {
              setGoldFlyTrigger({
                id: Date.now() + Math.random(),
                amount: res.payout,
                x: window.innerWidth * 0.5,
                y: window.innerHeight * 0.45,
              });
            }
          }}
          onWatchRewardedAd={(onSuccess) => {
            setGoldenModalOpen(false);
            void launchRewardedAd(
              'golden_customer',
              'مكافأة العميل الذهبي',
              'أكمل المشاهدة لبيع السلاح بالسعر المضاعف للعميل الذهبي!',
              onSuccess,
            );
          }}
          onAdFailed={() => {}}
          onClose={() => setGoldenModalOpen(false)}
        />
      )}

      {screenState === 'playing' && ordersModal.open && (
        <SpecialOrdersModal
          hud={hud}
          language={settings.language}
          initialTab={ordersModal.tab}
          onAcceptVisitor={() => {
            controllerRef.current?.acceptIncomingSpecialOrder();
          }}
          onDeclineVisitor={() => {
            controllerRef.current?.declineIncomingSpecialOrder();
          }}
          onAcceptBoardOrder={(orderId) => {
            controllerRef.current?.acceptBoardOrder(orderId);
          }}
          onRefreshBoard={() => {
            controllerRef.current?.refreshBoardOffers();
          }}
          onAssignStock={(orderId, weaponId) => {
            controllerRef.current?.assignStockToSpecialOrder(orderId, weaponId);
          }}
          onCraftForOrder={(orderId, weaponId) => {
            controllerRef.current?.craftForSpecialOrder(orderId, weaponId);
          }}
          onDeliverOrder={(orderId) => {
            controllerRef.current?.deliverActiveSpecialOrder(orderId);
          }}
          onCancelOrder={(orderId) => {
            controllerRef.current?.cancelActiveSpecialOrder(orderId);
          }}
          onClose={() => setOrdersModal((prev) => ({ ...prev, open: false }))}
        />
      )}

      {screenState === 'playing' && managementSheet.open && (
        <ShopManagementSheet
          hud={hud}
          language={settings.language}
          activeTab={managementSheet.tab}
          focusedCategory={focusedCategory}
          focusedWeapon={focusedWeapon}
          focusedSmith={managementSheet.focusedSmith}
          onChangeTab={(tab) => setManagementSheet((prev) => ({ ...prev, tab }))}
          onSelectCategory={setFocusedCategory}
          onToggleShopOpen={handleToggleShopOpen}
          onCraft={handleCraft}
          onUpgradeProduct={handleUpgradeProduct}
          onUpgradeSmith={handleUpgradeSmith}
          onToggleSmithAuto={handleToggleSmithAuto}
          onSetSmithSpecialty={handleSetSmithSpecialty}
          onCraftOnSmith={handleCraftOnSmith}
          onUnlockOffice={handleUnlockOffice}
          onUpgradeRegister={handleUpgradeRegister}
          onHireStaff={handleHireStaff}
          onUpgradeStaff={handleUpgradeStaff}
          onToggleStaffAuto={handleToggleStaffAuto}
          onUpgrade={handleUpgrade}
          onUpgradeShopTier={handleUpgradeShopTier}
          onClose={() => setManagementSheet((prev) => ({ ...prev, open: false }))}
        />
      )}

      {screenState === 'paused' && (
        <PauseModal
          language={settings.language}
          hud={hud}
          onResume={() => setScreenState('playing')}
          onOpenSettings={() => setSettingsOpen(true)}
          onBackToTitle={() => setScreenState('title')}
          onResetShop={handleResetShop}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          fpsStatus={controllerRef.current?.getDisplayFpsStatus()}
          adsRemoved={adState.adsRemoved}
          sandboxBoostActive={Boolean(hud.tycoon?.sandboxBoostBackup)}
          sandboxBackup={hud.tycoon?.sandboxBoostBackup ?? null}
          onToggleSandboxBoost={(enabled) => {
            controllerRef.current?.setSandboxTestBoost(enabled);
          }}
          onOpenVipShop={
            screenState === 'playing'
              ? () => {
                  setTycoonModal(null);
                  setAdShopOpen(true);
                }
              : undefined
          }
          onUpdateSettings={handleUpdateSettings}
          onRestoreDefaults={handleRestoreDefaults}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Fixed Bottom AdMob Banner Slot (Pizza-Ready Style) */}
      <AdBannerBar
        visible={showBottomBanner}
        onOpenVipShop={() => {
          setTycoonModal(null);
          setAdShopOpen(true);
        }}
      />

      {/* Friendly 3-Second Ad Break Countdown Pill before Forced Interstitial */}
      <AdBreakWarningToast secondsLeft={adBreakWarningSec} />

      {/* Fullscreen Rewarded / Forced Interstitial Ad Player */}
      {activeAd && (
        <AdOverlayModal
          request={activeAd}
          onOpenVipShop={() => {
            setTycoonModal(null);
            setAdShopOpen(true);
          }}
        />
      )}
    </main>
  );
}
