import React, { useEffect, useRef, useState } from 'react';
import { getCraftableWeaponsForTier, isWeaponCraftableForTier } from '../game/economy';
import { STRINGS } from '../game/i18n';
import {
  HudSnapshot,
  LanguageCode,
  RackCategoryId,
  StaffRole,
  UpgradeId,
  WeaponId,
} from '../game/types';
import {
  AnvilSvg,
  CoinSvg,
  RackSvg,
  RegisterSvg,
  ShopDoorIcon,
  StaffRoleSvg,
  SwordSvg,
  UpgradeIcon,
} from './WeaponIcons';
import { CashierDetailTarget, CashierManagementView } from './management/CashierManagementView';
import { CraftManagementView } from './management/CraftManagementView';
import {
  PricesManagementView,
  RacksManagementView,
  StoreUpgradesView,
} from './management/RacksAndStoreViews';
import { SmithsManagementView } from './management/SmithsManagementView';
import { StaffManagementView } from './management/StaffManagementView';

export type ManagementTab =
  | 'craft'
  | 'smiths'
  | 'cashier'
  | 'staff'
  | 'upgrades'
  | 'prices'
  | 'racks';

type PrimarySectionId = 'forge' | 'cashier' | 'inventory' | 'staff' | 'upgrades';

interface ShopManagementSheetProps {
  hud: HudSnapshot;
  language: LanguageCode;
  activeTab: ManagementTab;
  focusedCategory: RackCategoryId | 'all';
  focusedWeapon: WeaponId | null;
  focusedSmith: 0 | 1 | 2 | null;
  onChangeTab: (tab: ManagementTab) => void;
  onSelectCategory: (cat: RackCategoryId | 'all') => void;
  onToggleShopOpen: () => void;
  onCraft: (weaponId: WeaponId) => void;
  onUpgradeProduct: (weaponId: WeaponId) => void;
  onUpgradeSmith: (smithIndex: 0 | 1 | 2) => void;
  onToggleSmithAuto: (smithIndex: 0 | 1 | 2) => void;
  onSetSmithSpecialty: (smithIndex: 0 | 1 | 2, weaponId: WeaponId | 'auto') => void;
  onCraftOnSmith: (weaponId: WeaponId, smithIndex: 0 | 1 | 2) => void;
  onUnlockOffice: () => void;
  onUpgradeRegister: () => void;
  onHireStaff: (role: StaffRole) => void;
  onUpgradeStaff: (role: StaffRole) => void;
  onToggleStaffAuto: (role: StaffRole) => void;
  onUpgrade: (upgradeId: UpgradeId) => void;
  onUpgradeShopTier: () => void;
  onClose: () => void;
}

export const ShopManagementSheet: React.FC<ShopManagementSheetProps> = ({
  hud,
  language,
  activeTab,
  focusedCategory,
  focusedWeapon: _focusedWeapon,
  focusedSmith,
  onChangeTab,
  onSelectCategory,
  onToggleShopOpen,
  onCraft,
  onUpgradeProduct,
  onUpgradeSmith,
  onToggleSmithAuto,
  onSetSmithSpecialty,
  onCraftOnSmith,
  onUnlockOffice,
  onUpgradeRegister,
  onHireStaff,
  onUpgradeStaff,
  onToggleStaffAuto,
  onUpgrade,
  onUpgradeShopTier,
  onClose,
}) => {
  const t = STRINGS[language];
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const craftableWeapons = getCraftableWeaponsForTier(hud.shopTier);
  const defaultCraftWeapon: WeaponId = craftableWeapons[0] ?? 'woodenSword';

  // Progressive disclosure detail states (per section, cleared when switching tabs)
  const [weaponDetailId, setWeaponDetailId] = useState<WeaponId | null>(null);
  const [selectedSmithIndex, setSelectedSmithIndex] = useState<0 | 1 | 2 | null>(null);
  const [smithQuickWeapon, setSmithQuickWeapon] = useState<WeaponId>(defaultCraftWeapon);
  const [cashierDetail, setCashierDetail] = useState<CashierDetailTarget>(null);
  const [staffDetailRole, setStaffDetailRole] = useState<StaffRole | null>(null);
  const [rackDetailId, setRackDetailId] = useState<
    RackCategoryId | 'wood_clearance' | 'clearance' | null
  >(null);
  const [priceDetailWeaponId, setPriceDetailWeaponId] = useState<WeaponId | null>(null);
  const [upgradeDetailId, setUpgradeDetailId] = useState<UpgradeId | null>(null);
  const [flashKey, setFlashKey] = useState<string | null>(null);

  useEffect(() => {
    if (!isWeaponCraftableForTier(smithQuickWeapon, hud.shopTier)) {
      setSmithQuickWeapon(defaultCraftWeapon);
    }
  }, [hud.shopTier, smithQuickWeapon, defaultCraftWeapon]);

  // Reset sub-detail view & scroll position on tab switch
  useEffect(() => {
    setWeaponDetailId(null);
    setSelectedSmithIndex(activeTab === 'smiths' ? focusedSmith : null);
    setCashierDetail(null);
    setStaffDetailRole(null);
    setRackDetailId(null);
    setPriceDetailWeaponId(null);
    setUpgradeDetailId(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab, focusedSmith]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [
    focusedCategory,
    weaponDetailId,
    selectedSmithIndex,
    cashierDetail,
    staffDetailRole,
    rackDetailId,
    priceDetailWeaponId,
    upgradeDetailId,
  ]);

  useEffect(() => {
    if (!flashKey) return;
    const id = window.setTimeout(() => setFlashKey(null), 400);
    return () => window.clearTimeout(id);
  }, [flashKey]);

  const triggerFlash = (key: string) => setFlashKey(key);

  const activePrimary: PrimarySectionId =
    activeTab === 'craft' || activeTab === 'smiths'
      ? 'forge'
      : activeTab === 'racks' || activeTab === 'prices'
        ? 'inventory'
        : activeTab;

  const renderPrimaryIcon = (secId: PrimarySectionId, isActive: boolean) => {
    const cls = `w-5 h-5 shrink-0 ${isActive ? 'opacity-100' : 'opacity-80'}`;
    switch (secId) {
      case 'forge':
        return activeTab === 'smiths' ? <AnvilSvg className={cls} /> : <SwordSvg className={cls} />;
      case 'cashier':
        return <RegisterSvg className={cls} />;
      case 'inventory':
        return activeTab === 'prices' ? <CoinSvg className={cls} /> : <RackSvg className={cls} />;
      case 'staff':
        return <StaffRoleSvg role="producer" className={cls} />;
      case 'upgrades':
        return <UpgradeIcon upgradeId="craftSpeed" className={cls} />;
    }
  };

  const primaryTabs: Array<{
    id: PrimarySectionId;
    targetTab: ManagementTab;
    testId: string;
    label: string;
  }> = [
    {
      id: 'forge',
      targetTab: activeTab === 'smiths' ? 'smiths' : 'craft',
      testId: 'sheet-tab-craft',
      label: t.tabForgeAndSmiths,
    },
    {
      id: 'cashier',
      targetTab: 'cashier',
      testId: 'sheet-tab-cashier',
      label: t.tabSalesAndCashier,
    },
    {
      id: 'inventory',
      targetTab: activeTab === 'prices' ? 'prices' : 'racks',
      testId: 'sheet-tab-racks',
      label: t.tabRacksAndPrices,
    },
    {
      id: 'staff',
      targetTab: 'staff',
      testId: 'sheet-tab-staff',
      label: t.tabStaffAndOffice,
    },
    {
      id: 'upgrades',
      targetTab: 'upgrades',
      testId: 'sheet-tab-upgrades',
      label: t.tabStoreAndTiers,
    },
  ];

  const sectionTitle =
    activeTab === 'craft'
      ? t.tabCraft
      : activeTab === 'smiths'
        ? t.tabSmiths
        : activeTab === 'racks'
          ? t.tabRacks
          : activeTab === 'prices'
            ? t.tabPrices
            : activeTab === 'cashier'
              ? t.tabSalesAndCashier
              : activeTab === 'staff'
                ? t.tabStaffAndOffice
                : t.tabStoreAndTiers;

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-30 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 7, 5, 0.78)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.manageShopBtn}
        data-testid="management-sheet"
        onClick={(e) => e.stopPropagation()}
        className="panel-medieval animate-sheet-up sm:animate-modal-pop w-full sm:max-w-4xl h-[92dvh] sm:h-auto sm:max-h-[88dvh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
          <div className="w-11 h-1 rounded-full bg-[#d9a243]/40" />
        </div>

        {/* Clean Top Header */}
        <header className="flex items-center justify-between gap-2 px-3.5 sm:px-6 py-2.5 sm:py-3.5 border-b border-[#d9a243]/22 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#2a1d14] border border-[#d9a243]/45 flex items-center justify-center shrink-0">
              {renderPrimaryIcon(activePrimary, true)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 className="text-sm sm:text-lg font-extrabold text-[#fdf5e6] truncate">
                  {sectionTitle}
                </h2>
                <span className="text-[11px] font-bold text-[#d9a243] whitespace-nowrap shrink-0">
                  · {t.shopTierNames[hud.shopTier]}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#cbb89a] tabular-nums">
                <span className="inline-flex items-center gap-1 font-mono-num font-extrabold text-[#f3c45d]">
                  <CoinSvg className="w-3.5 h-3.5 shrink-0" />
                  {Math.round(hud.gold)}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.stockLabel}:{' '}
                  <b className="font-mono-num text-[#fdf5e6]">
                    {hud.totalStock}/{hud.maxTotalStock}
                  </b>
                </span>
                {hud.totalReadyCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono-num font-bold text-[#8ab4d8]">
                      +{hud.totalReadyCount}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="sheet-shop-status-toggle"
              aria-pressed={hud.shopOpen}
              onClick={onToggleShopOpen}
              className={`min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                hud.shopOpen
                  ? 'border-[#7fd18b]/55 bg-[#1d3423] text-[#a7f0b7] hover:bg-[#24412c]'
                  : 'border-[#e58478]/60 bg-[#4b211b] text-[#ffb8ae] hover:bg-[#5c2821]'
              }`}
            >
              <ShopDoorIcon open={hud.shopOpen} className="w-4 h-4 shrink-0" />
              <span className="hidden xs:inline sm:inline">
                {hud.shopOpen ? t.shopOpenLabel : t.shopClosedLabel}
              </span>
            </button>

            <button
              type="button"
              data-testid="close-management-sheet"
              aria-label={t.closeBtn}
              onClick={onClose}
              className="btn-medieval-bronze min-h-[44px] min-w-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-4 h-4 text-[#f3c45d] shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              <span className="hidden sm:inline">{t.closeBtn}</span>
            </button>
          </div>
        </header>

        {/* Roomy 5-Tab Primary Navigation Bar (Bottom Thumb-Zone on Mobile, Top Row on Desktop) */}
        <nav
          aria-label={t.manageShopBtn}
          className="order-last sm:order-none px-2.5 sm:px-6 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:py-2.5 border-t sm:border-t-0 sm:border-b border-[#d9a243]/22 bg-[#120c08]/95 sm:bg-[#140e0a]/85 shrink-0"
        >
          <div className="grid grid-cols-5 gap-1.5">
            {primaryTabs.map((tab) => {
              const isActive = activePrimary === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={tab.testId}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onChangeTab(tab.targetTab);
                  }}
                  className={`outline-none focus-visible:outline-2 focus-visible:outline-[#f3c45d] min-h-[50px] sm:min-h-[46px] px-1 sm:px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-w-0 ${
                    isActive
                      ? 'btn-medieval-gold'
                      : 'bg-[#1d1510] border border-[#d9a243]/20 text-[#cbb89a] hover:text-[#fdf5e6]'
                  }`}
                >
                  {renderPrimaryIcon(tab.id, isActive)}
                  <span className="text-[11px] sm:text-xs font-extrabold leading-tight whitespace-nowrap truncate max-w-full">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Clean Scrollable Content Body */}
        <div
          ref={scrollContainerRef}
          className="medieval-scroll flex-1 overflow-y-auto overflow-x-hidden px-3.5 sm:px-6 py-3.5 sm:py-4 pb-5"
        >
          {/* Segmented Sub-Navigation for Forge (Craft / Blacksmiths) */}
          {activePrimary === 'forge' && (
            <div
              role="tablist"
              aria-label={t.tabForgeAndSmiths}
              className="mb-3.5 p-1 rounded-xl bg-[#130d09] border border-[#d9a243]/25 grid grid-cols-2 gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'craft'}
                data-testid="subtab-craft"
                onClick={() => onChangeTab('craft')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                  activeTab === 'craft'
                    ? 'btn-medieval-gold'
                    : 'text-[#cbb89a] hover:text-[#fdf5e6]'
                }`}
              >
                <SwordSvg className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.tabCraft}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'smiths'}
                data-testid="sheet-tab-smiths"
                onClick={() => onChangeTab('smiths')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                  activeTab === 'smiths'
                    ? 'btn-medieval-gold'
                    : 'text-[#cbb89a] hover:text-[#fdf5e6]'
                }`}
              >
                <AnvilSvg className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.tabSmiths}</span>
              </button>
            </div>
          )}

          {/* Segmented Sub-Navigation for Display (Racks / Prices) */}
          {activePrimary === 'inventory' && (
            <div
              role="tablist"
              aria-label={t.tabRacksAndPrices}
              className="mb-3.5 p-1 rounded-xl bg-[#130d09] border border-[#d9a243]/25 grid grid-cols-2 gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'racks'}
                data-testid="subtab-racks"
                onClick={() => onChangeTab('racks')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                  activeTab === 'racks'
                    ? 'btn-medieval-gold'
                    : 'text-[#cbb89a] hover:text-[#fdf5e6]'
                }`}
              >
                <RackSvg className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.tabRacks}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'prices'}
                data-testid="sheet-tab-prices"
                onClick={() => onChangeTab('prices')}
                className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 transition-colors ${
                  activeTab === 'prices'
                    ? 'btn-medieval-gold'
                    : 'text-[#cbb89a] hover:text-[#fdf5e6]'
                }`}
              >
                <CoinSvg className="w-4 h-4 shrink-0" />
                <span className="truncate">{t.tabPrices}</span>
              </button>
            </div>
          )}

          {activeTab === 'craft' && (
            <CraftManagementView
              hud={hud}
              language={language}
              focusedCategory={focusedCategory}
              selectedWeaponDetail={weaponDetailId}
              flashKey={flashKey}
              onSelectCategory={onSelectCategory}
              onOpenWeaponDetail={(wId) => setWeaponDetailId(wId)}
              onCloseWeaponDetail={() => setWeaponDetailId(null)}
              onCraft={onCraft}
              onUpgradeProduct={onUpgradeProduct}
              onTriggerFlash={triggerFlash}
            />
          )}

          {activeTab === 'smiths' && (
            <SmithsManagementView
              hud={hud}
              language={language}
              selectedSmithIndex={selectedSmithIndex}
              smithQuickWeapon={smithQuickWeapon}
              flashKey={flashKey}
              onOpenDetail={(idx) => setSelectedSmithIndex(idx)}
              onCloseDetail={() => setSelectedSmithIndex(null)}
              onChangeQuickWeapon={setSmithQuickWeapon}
              onUpgradeSmith={onUpgradeSmith}
              onToggleSmithAuto={onToggleSmithAuto}
              onSetSmithSpecialty={onSetSmithSpecialty}
              onCraftOnSmith={onCraftOnSmith}
              onTriggerFlash={triggerFlash}
            />
          )}

          {activeTab === 'cashier' && (
            <CashierManagementView
              hud={hud}
              language={language}
              detailTarget={cashierDetail}
              onOpenDetail={(target) => setCashierDetail(target)}
              onCloseDetail={() => setCashierDetail(null)}
              onToggleShopOpen={onToggleShopOpen}
              onUnlockOffice={onUnlockOffice}
              onUpgradeRegister={onUpgradeRegister}
              onHireCashier={() => onHireStaff('cashier')}
              onUpgradeCashier={() => onUpgradeStaff('cashier')}
            />
          )}

          {activeTab === 'staff' && (
            <StaffManagementView
              hud={hud}
              language={language}
              selectedStaffRole={staffDetailRole}
              onOpenStaffDetail={(role) => setStaffDetailRole(role)}
              onCloseStaffDetail={() => setStaffDetailRole(null)}
              onUnlockOffice={onUnlockOffice}
              onHireStaff={onHireStaff}
              onUpgradeStaff={onUpgradeStaff}
              onToggleStaffAuto={onToggleStaffAuto}
            />
          )}

          {activeTab === 'racks' && (
            <RacksManagementView
              hud={hud}
              language={language}
              selectedRackId={rackDetailId}
              onSelectRack={setRackDetailId}
              onUpgradeCapacity={() => onUpgrade('displayCapacity')}
            />
          )}

          {activeTab === 'prices' && (
            <PricesManagementView
              hud={hud}
              language={language}
              selectedWeaponId={priceDetailWeaponId}
              onSelectWeapon={setPriceDetailWeaponId}
              onUpgradeProduct={onUpgradeProduct}
              onTriggerFlash={triggerFlash}
            />
          )}

          {activeTab === 'upgrades' && (
            <StoreUpgradesView
              hud={hud}
              language={language}
              selectedUpgradeId={upgradeDetailId}
              onSelectUpgrade={setUpgradeDetailId}
              onUpgrade={onUpgrade}
              onUpgradeShopTier={onUpgradeShopTier}
            />
          )}
        </div>
      </div>
    </div>
  );
};
