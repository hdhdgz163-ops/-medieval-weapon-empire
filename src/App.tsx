import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GoldenCustomerModal } from './components/GoldenCustomerModal';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { ManagementTab, ShopManagementSheet } from './components/ShopManagementSheet';
import { SpecialOrdersModal } from './components/SpecialOrdersModal';
import { TitleScreen } from './components/TitleScreen';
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
import { STRINGS } from './game/i18n';
import {
  GameSettings,
  loadSettings,
  resetDefaultSettings,
  saveSettings,
} from './game/settings';
import { ShopSceneController } from './game/ShopSceneController';
import {
  GameScreenState,
  HudSnapshot,
  RackCategoryId,
  StaffRole,
  UpgradeId,
  WeaponId,
} from './game/types';

function makeInitialSnapshot(): HudSnapshot {
  const s = loadGameState();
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
  const toastTimerRef = useRef<number | null>(null);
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
  const [hudHidden, setHudHidden] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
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

  const [goldenRewardReveal, setGoldenRewardReveal] = useState<number | null>(null);
  const goldenRevealTimerRef = useRef<number | null>(null);

  const [toast, setToast] = useState<{
    message: string;
    tone: 'gold' | 'craft' | 'upgrade' | 'warn';
  } | null>(null);

  const anyModalOpenRef = useRef(false);
  anyModalOpenRef.current =
    goldenModalOpen || ordersModal.open || managementSheet.open || settingsOpen;

  const hasSavedProgress =
    hud.shopTier > 1 ||
    hud.customersServed > 0 ||
    hud.totalCraftSpent > 0 ||
    hud.registerLevel > 1 ||
    hud.officeUnlocked ||
    hud.blacksmiths[0].level > 1 ||
    hud.upgrades.craftSpeed > 1 ||
    hud.upgrades.displayCapacity > 1 ||
    hud.upgrades.serviceSpeed > 1;

  const showToast = useCallback(
    (message: string, tone: 'gold' | 'craft' | 'upgrade' | 'warn') => {
      setToast({ message, tone });
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2400);
    },
    [],
  );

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
    controllerRef.current?.setCameraMode(settings.cameraMode);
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
      onToast: (message, tone) => showToast(message, tone),
      onFocusWeapon: (weaponId) => setFocusedWeapon(weaponId),
      onFocusCategory: (category) => {
        setFocusedCategory(category);
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet({ open: true, tab: 'craft', focusedSmith: null });
      },
      onOpenOfficeModal: () => {
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet({ open: true, tab: 'staff', focusedSmith: null });
      },
      onOpenSmithsModal: (smithIdx) => {
        setGoldenModalOpen(false);
        setOrdersModal((prev) => ({ ...prev, open: false }));
        setManagementSheet({ open: true, tab: 'smiths', focusedSmith: smithIdx ?? null });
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
    });
    controller.setScreenState(autostart ? 'playing' : 'title');
    controller.setGraphicsQuality(settings.graphicsQuality);
    controller.setTargetFps(settings.targetFps);
    controller.setMoveSensitivity(settings.moveSensitivity);
    controller.setCameraMode(settings.cameraMode);
    controllerRef.current = controller;

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (tier2BannerTimerRef.current) window.clearTimeout(tier2BannerTimerRef.current);
      if (goldenRevealTimerRef.current) window.clearTimeout(goldenRevealTimerRef.current);
      soundEngine.stopMusic();
      controller.dispose();
      controllerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleRestoreDefaults = useCallback(() => {
    setSettings((prev) => {
      const next = resetDefaultSettings(prev.language);
      showToast(STRINGS[next.language].settingsResetToast, 'upgrade');
      return next;
    });
  }, [showToast]);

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
    fresh.language = settings.language;
    fresh.muted = settings.muted;
    controllerRef.current?.replaceState(fresh);
    setFocusedWeapon(null);
    setFocusedCategory('all');
    setUpgradedBannerTier(null);
    setGoldenRewardReveal(null);
    setGoldenModalOpen(false);
    setOrdersModal({ open: false, tab: 'active' });
    setManagementSheet({ open: false, tab: 'craft', focusedSmith: null });
    setSettingsOpen(false);
    setHudHidden(false);
    setScreenState('playing');
  }, [settings.language, settings.muted]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenState === 'title' && !settingsOpen && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        enterPlaying();
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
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
      if (
        e.key.toLowerCase() === 'v' &&
        !e.repeat &&
        screenState === 'playing' &&
        !settingsOpen &&
        !goldenModalOpen &&
        !ordersModal.open &&
        !managementSheet.open
      ) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'SELECT') {
          setSettings((prev) => ({
            ...prev,
            cameraMode: prev.cameraMode === 'first' ? 'third' : 'first',
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screenState,
    settingsOpen,
    goldenModalOpen,
    ordersModal.open,
    managementSheet.open,
    enterPlaying,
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

      {screenState === 'playing' && (
        <GameHud
          hud={hud}
          settings={settings}
          hudHidden={hudHidden}
          toast={toast}
          upgradedBannerTier={upgradedBannerTier}
          goldenRewardReveal={goldenRewardReveal}
          onToggleHudHidden={() => setHudHidden((prev) => !prev)}
          onToggleCameraMode={() =>
            setSettings((prev) => ({
              ...prev,
              cameraMode: prev.cameraMode === 'first' ? 'third' : 'first',
            }))
          }
          onToggleShopOpen={handleToggleShopOpen}
          onUpgradeShopTier={handleUpgradeShopTier}
          onOpenManageShop={(tab?: ManagementTab) => {
            setGoldenModalOpen(false);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({
              open: true,
              tab: tab ?? prev.tab,
              focusedSmith: null,
            }));
          }}
          onOpenOrders={(tab) => {
            setGoldenModalOpen(false);
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setOrdersModal({ open: true, tab: tab ?? 'active' });
          }}
          onOpenGoldenOffer={() => {
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setGoldenModalOpen(true);
          }}
          onJoystickChange={handleJoystickChange}
          onPrimaryInteract={handlePrimaryInteract}
          onPause={() => {
            setGoldenModalOpen(false);
            setOrdersModal((prev) => ({ ...prev, open: false }));
            setManagementSheet((prev) => ({ ...prev, open: false }));
            setScreenState('paused');
          }}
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
              setGoldenRewardReveal(res.payout);
              if (goldenRevealTimerRef.current) {
                window.clearTimeout(goldenRevealTimerRef.current);
              }
              goldenRevealTimerRef.current = window.setTimeout(() => {
                setGoldenRewardReveal(null);
              }, 3400);
            }
          }}
          onResolveAdReward={(txId, explicitAmount) => {
            const res = controllerRef.current?.resolveGoldenCheckout(txId, 'ad_reward', explicitAmount);
            setGoldenModalOpen(false);
            if (res?.ok && res.payout > 0) {
              setGoldenRewardReveal(res.payout);
              if (goldenRevealTimerRef.current) {
                window.clearTimeout(goldenRevealTimerRef.current);
              }
              goldenRevealTimerRef.current = window.setTimeout(() => {
                setGoldenRewardReveal(null);
              }, 3400);
            }
          }}
          onAdFailed={() => {
            showToast(STRINGS[settings.language].goldenAdFailedToast, 'warn');
          }}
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
          onUpdateSettings={handleUpdateSettings}
          onRestoreDefaults={handleRestoreDefaults}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </main>
  );
}
