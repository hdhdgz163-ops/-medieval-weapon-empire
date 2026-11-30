import React from 'react';
import {
  canPurchaseUpgrade,
  canUpgradeProduct,
  getEffectiveSellPrice,
  getProductUpgradeCost,
  getUpgradeCost,
  getWeaponVisualTier,
  isWeaponCraftableForTier,
  isWeaponUnlockedForTier,
  MAX_PRODUCT_LEVEL,
  RACK_CATEGORIES,
  RACK_CATEGORY_ORDER,
  UPGRADE_ORDER,
  UPGRADES,
  WEAPON_ORDER,
  WEAPONS,
} from '../../game/economy';
import { STRINGS } from '../../game/i18n';
import { isClearanceWeaponForTier } from '../../game/pathfinding';
import {
  HudSnapshot,
  LanguageCode,
  RackCategoryId,
  UpgradeId,
  WeaponId,
} from '../../game/types';
import { RackSvg, UpgradeIcon, WeaponIcon } from '../WeaponIcons';
import {
  ChevronIcon,
  DetailHeader,
  TIER_FRAME_STYLES,
  TIER_TEXT_STYLES,
} from './managementStyles';

/* -------------------------------------------------------------------------- */
/* RACKS MANAGEMENT VIEW                                                      */
/* -------------------------------------------------------------------------- */

interface RacksManagementViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  selectedRackId: RackCategoryId | 'wood_clearance' | 'clearance' | null;
  onSelectRack: (id: RackCategoryId | 'wood_clearance' | 'clearance' | null) => void;
  onUpgradeCapacity: () => void;
}

export const RacksManagementView: React.FC<RacksManagementViewProps> = ({
  hud,
  language,
  selectedRackId,
  onSelectRack,
  onUpgradeCapacity,
}) => {
  const t = STRINGS[language];
  const legacyWeapons = WEAPON_ORDER.filter((w) => isClearanceWeaponForTier(w, hud.shopTier));
  const leftoverLegacyCount = legacyWeapons.reduce(
    (sum, w) => sum + (hud.inventory[w] ?? 0) + (hud.readyBuffer[w] ?? 0),
    0,
  );

  const displayCapLevel = hud.upgrades.displayCapacity;
  const displayCapMax = UPGRADES.displayCapacity.maxLevel;
  const displayCapCost = getUpgradeCost('displayCapacity', displayCapLevel);
  const displayCapCheck = canPurchaseUpgrade(
    { gold: hud.gold, upgrades: hud.upgrades } as never,
    'displayCapacity',
  );

  const stockPercent =
    hud.maxTotalStock > 0
      ? Math.min(100, Math.round((hud.totalStock / hud.maxTotalStock) * 100))
      : 0;

  // Progressive disclosure: Rack Detail View
  if (selectedRackId) {
    const isClearance = selectedRackId === 'wood_clearance' || selectedRackId === 'clearance';
    const weaponsInRack: WeaponId[] = isClearance
      ? legacyWeapons
      : RACK_CATEGORIES[selectedRackId].filter((w) => isWeaponCraftableForTier(w, hud.shopTier));

    const rackTitle = isClearance
      ? hud.shopTier >= 3
        ? t.interactLegacyClearanceRack
        : t.interactWoodClearanceRack
      : t.categories[selectedRackId];
    const totalCount = weaponsInRack.reduce((acc, w) => acc + (hud.inventory[w] ?? 0), 0);
    const totalCap = weaponsInRack.length * hud.maxPerWeapon;
    const fillPct = totalCap > 0 ? Math.min(100, Math.round((totalCount / totalCap) * 100)) : 0;

    return (
      <div data-testid={`rack-detail-${selectedRackId}`} className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={rackTitle}
          subtitle={`${totalCount}/${totalCap} · ${fillPct}%`}
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={() => onSelectRack(null)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {weaponsInRack.map((wId) => {
            const count = hud.inventory[wId] ?? 0;
            const ready = hud.readyBuffer[wId] ?? 0;
            const pct = Math.min(100, Math.round((count / Math.max(1, hud.maxPerWeapon)) * 100));
            return (
              <div
                key={wId}
                className="rounded-xl bg-[#1a120d] border border-[#d9a243]/22 p-3.5 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#120c08] border border-[#d9a243]/30 flex items-center justify-center shrink-0">
                  <WeaponIcon weaponId={wId} className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
                    <span className="text-[#fdf5e6] truncate">{t.weapons[wId].name}</span>
                    <span className="font-mono-num text-[#f3c45d] shrink-0">
                      {count}/{hud.maxPerWeapon}
                      {ready > 0 ? ` (+${ready})` : ''}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#241a13] overflow-hidden border border-[#d9a243]/20 mt-1.5">
                    <div
                      className="h-full bg-[#7fd18b] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {!isClearance && (
          <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/28 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-[#f3c45d]">
                {t.upgrades.displayCapacity.name} · Lv.{displayCapLevel}/{displayCapMax}
              </div>
              <div className="text-xs sm:text-sm text-[#cbb89a] mt-0.5">
                {t.upgrades.displayCapacity.formatEffect(displayCapLevel)}
              </div>
            </div>
            <button
              type="button"
              data-testid="upgrade-displayCapacity"
              disabled={!displayCapCheck.ok}
              onClick={onUpgradeCapacity}
              className={`min-h-[46px] px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer shrink-0 ${
                displayCapCheck.ok
                  ? 'btn-medieval-gold'
                  : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
              }`}
            >
              {displayCapCheck.reason === 'maxed'
                ? t.maxLevel
                : `${t.upgradeBtn} (${displayCapCost})`}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb89a]">
        <span>{t.racksScreenDesc}</span>
        <span className="font-mono-num font-bold text-[#f3c45d]">
          {t.upgrades.displayCapacity.name}: Lv.{displayCapLevel}/{displayCapMax} (
          {hud.maxPerWeapon})
        </span>
      </div>

      {/* Visual Shelf Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {RACK_CATEGORY_ORDER.map((catId) => {
          const displayedInCat = RACK_CATEGORIES[catId].filter((w) =>
            isWeaponCraftableForTier(w, hud.shopTier),
          );
          const isCatLocked = displayedInCat.length === 0;
          const totalCount = displayedInCat.reduce((acc, w) => acc + (hud.inventory[w] ?? 0), 0);
          const totalCap = displayedInCat.length * hud.maxPerWeapon;
          const fillPct = totalCap > 0 ? Math.min(100, Math.round((totalCount / totalCap) * 100)) : 0;

          return (
            <article
              key={catId}
              data-testid={`rack-card-${catId}`}
              onClick={() => !isCatLocked && onSelectRack(catId)}
              className={`rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                isCatLocked
                  ? 'card-medieval opacity-65'
                  : 'card-medieval hover:border-[#d9a243]/60 cursor-pointer'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#140d09] border border-[#d9a243]/35 flex items-center justify-center shrink-0">
                  <RackSvg className="w-6 h-6 text-[#f3c45d]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-sm sm:text-base text-[#fdf5e6] truncate">
                      {t.categories[catId]}
                    </h3>
                    {!isCatLocked && (
                      <span className="font-mono-num text-xs font-extrabold text-[#f3c45d] shrink-0">
                        {totalCount}/{totalCap}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#bba88a] mt-0.5 truncate">
                    {isCatLocked
                      ? t.unlocksAtStoneShop
                      : displayedInCat.map((w) => t.weapons[w].name).join(' · ')}
                  </div>
                </div>
                {!isCatLocked && (
                  <ChevronIcon dir={t.dir} className="w-4 h-4 text-[#d9a243] shrink-0 mt-1" />
                )}
              </div>

              {!isCatLocked && (
                <>
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                      <span className="text-[#cbb89a]">
                        {t.fillPercentLabel} · Lv.{displayCapLevel}
                      </span>
                      <span className="font-mono-num text-[#7fd18b]">{fillPct}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#241a13] overflow-hidden border border-[#d9a243]/20">
                      <div
                        className="h-full bg-[#7fd18b] rounded-full transition-all"
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>

                  {displayCapCheck.ok && catId === 'swords' && (
                    <button
                      type="button"
                      data-testid="upgrade-displayCapacity"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpgradeCapacity();
                      }}
                      className="btn-medieval-gold min-h-[42px] w-full px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      {t.upgradeBtn} {t.upgrades.displayCapacity.name} ({displayCapCost})
                    </button>
                  )}
                </>
              )}
            </article>
          );
        })}

        {hud.shopTier >= 2 && leftoverLegacyCount > 0 && (
          <article
            data-testid={
              hud.shopTier >= 3 ? 'legacy-clearance-rack-card' : 'wood-clearance-rack-card'
            }
            onClick={() => onSelectRack(hud.shopTier >= 3 ? 'clearance' : 'wood_clearance')}
            className="card-medieval hover:border-[#d9a243]/60 border-[#8b6b4a]/60 rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#140d09] border border-[#8b6b4a]/45 flex items-center justify-center shrink-0">
                <RackSvg className="w-6 h-6 text-[#cbb89a]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm sm:text-base text-[#fdf5e6] truncate">
                    {hud.shopTier >= 3 ? t.interactLegacyClearanceRack : t.interactWoodClearanceRack}
                  </h3>
                  <span className="font-mono-num text-xs font-extrabold text-[#f3c45d] shrink-0">
                    {leftoverLegacyCount}
                  </span>
                </div>
                <div className="text-xs text-[#bba88a] mt-0.5 truncate">
                  {hud.shopTier >= 3 ? t.discontinuedInIronShop : t.discontinuedInStoneShop}
                </div>
              </div>
              <ChevronIcon dir={t.dir} className="w-4 h-4 text-[#d9a243] shrink-0 mt-1" />
            </div>
          </article>
        )}
      </div>

      {/* Compact Trade Summary Ledger */}
      <div className="rounded-2xl bg-[#19120d] border border-[#d9a243]/22 p-3.5 sm:p-4 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-[#f3c45d]">{t.ledgerSummaryTitle}</span>
          <span className="font-mono-num text-[#fdf5e6]">
            {hud.totalStock}/{hud.maxTotalStock} ({stockPercent}%)
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-xl bg-[#120c08] px-3 py-2">
            <div className="text-[#bba88a]">{t.totalRevenueLabel}</div>
            <div className="font-mono-num font-extrabold text-[#f3c45d] mt-0.5">
              {Math.round(hud.totalRevenue)}
            </div>
          </div>
          <div className="rounded-xl bg-[#120c08] px-3 py-2">
            <div className="text-[#bba88a]">{t.profitLabel}</div>
            <div
              dir="ltr"
              className={`font-mono-num font-extrabold mt-0.5 ${
                hud.totalProfit >= 0 ? 'text-[#7fd18b]' : 'text-[#e58478]'
              }`}
            >
              {hud.totalProfit >= 0 ? `+${Math.round(hud.totalProfit)}` : Math.round(hud.totalProfit)}
            </div>
          </div>
          <div className="rounded-xl bg-[#120c08] px-3 py-2">
            <div className="text-[#bba88a]">{t.weaponsSoldLabel}</div>
            <div className="font-mono-num font-extrabold text-[#7fd18b] mt-0.5">
              {hud.weaponsSoldCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#120c08] px-3 py-2">
            <div className="text-[#bba88a]">{t.activeCustomersLabel}</div>
            <div className="font-mono-num font-extrabold text-[#fdf5e6] mt-0.5">
              {hud.activeCustomerCount}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* PRICES & QUALITY MANAGEMENT VIEW                                           */
/* -------------------------------------------------------------------------- */

interface PricesManagementViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  selectedWeaponId: WeaponId | null;
  onSelectWeapon: (weaponId: WeaponId | null) => void;
  onUpgradeProduct: (weaponId: WeaponId) => void;
  onTriggerFlash: (key: string) => void;
}

export const PricesManagementView: React.FC<PricesManagementViewProps> = ({
  hud,
  language,
  selectedWeaponId,
  onSelectWeapon,
  onUpgradeProduct,
  onTriggerFlash,
}) => {
  const t = STRINGS[language];

  if (selectedWeaponId) {
    const weaponId = selectedWeaponId;
    const def = WEAPONS[weaponId];
    const wText = t.weapons[weaponId];
    const unlocked = isWeaponUnlockedForTier(weaponId, hud.shopTier);
    const prodLvl = hud.productLevels[weaponId] ?? 1;
    const sellPrice = getEffectiveSellPrice(weaponId, { productLevels: hud.productLevels });
    const nextSellPrice = getEffectiveSellPrice(weaponId, {
      productLevels: { ...hud.productLevels, [weaponId]: Math.min(MAX_PRODUCT_LEVEL, prodLvl + 1) },
    });
    const prodUpgCheck = canUpgradeProduct(
      { gold: hud.gold, productLevels: hud.productLevels, shopTier: hud.shopTier },
      weaponId,
    );
    const prodUpgCost = getProductUpgradeCost(weaponId, prodLvl);
    const visualTier = getWeaponVisualTier(prodLvl);

    return (
      <div data-testid={`price-detail-${weaponId}`} className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={wText.name}
          subtitle={`${t.levelLabel} ${prodLvl}/${MAX_PRODUCT_LEVEL} · ${t.weaponTierLabels[visualTier]}`}
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={() => onSelectWeapon(null)}
        />

        <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/30 p-4 flex items-start gap-3.5">
          <div
            className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center shrink-0 ${TIER_FRAME_STYLES[visualTier]}`}
          >
            <WeaponIcon weaponId={weaponId} className="w-8 h-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-base text-[#fdf5e6]">{wText.name}</h4>
            <p className="text-xs sm:text-sm text-[#cbb89a] mt-1 leading-relaxed">{wText.desc}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.craftCostShort}</div>
            <div className="font-mono-num font-extrabold text-base text-[#f3c45d] mt-1">
              {def.craftCost}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.sellPriceShort}</div>
            <div className="font-mono-num font-extrabold text-base text-[#fdf5e6] mt-1">
              {sellPrice}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.newSellPriceLabel}</div>
            <div className="font-mono-num font-extrabold text-base text-[#7fd18b] mt-1">
              {prodLvl >= MAX_PRODUCT_LEVEL ? t.maxLevel : nextSellPrice}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid={`upgrade-product-${weaponId}`}
          disabled={!prodUpgCheck.ok}
          onClick={() => {
            onUpgradeProduct(weaponId);
            onTriggerFlash(`prod-${weaponId}`);
          }}
          className={`min-h-[50px] w-full px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
            !unlocked
              ? 'bg-[#1a130e] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
              : prodUpgCheck.ok
                ? 'btn-medieval-gold'
                : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
          }`}
        >
          {!unlocked
            ? def.unlockTier >= 3
              ? t.unlocksAtIronShop
              : t.lockedInTier1Badge
            : prodLvl >= MAX_PRODUCT_LEVEL
              ? t.maxLevel
              : `${t.upgradePriceBtn} (${prodUpgCost})`}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      <p className="text-xs text-[#cbb89a] leading-relaxed">{t.pricesScreenDesc}</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {WEAPON_ORDER.map((weaponId) => {
          const def = WEAPONS[weaponId];
          const wText = t.weapons[weaponId];
          const unlocked = isWeaponUnlockedForTier(weaponId, hud.shopTier);
          const prodLvl = hud.productLevels[weaponId] ?? 1;
          const sellPrice = getEffectiveSellPrice(weaponId, {
            productLevels: hud.productLevels,
          });
          const prodUpgCheck = canUpgradeProduct(
            { gold: hud.gold, productLevels: hud.productLevels, shopTier: hud.shopTier },
            weaponId,
          );
          const prodUpgCost = getProductUpgradeCost(weaponId, prodLvl);
          const visualTier = getWeaponVisualTier(prodLvl);

          return (
            <article
              key={weaponId}
              data-testid={`price-card-${weaponId}`}
              onClick={() => unlocked && onSelectWeapon(weaponId)}
              className={`rounded-2xl p-3 flex flex-col justify-between gap-2.5 ${
                unlocked
                  ? 'card-medieval hover:border-[#d9a243]/60 cursor-pointer'
                  : 'card-medieval opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                <span className={TIER_TEXT_STYLES[visualTier]}>
                  Lv.{prodLvl}/{MAX_PRODUCT_LEVEL}
                </span>
                <span className="font-mono-num text-[#7fd18b]">{sellPrice}</span>
              </div>

              <div className="flex flex-col items-center text-center gap-1.5">
                <div
                  className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center ${TIER_FRAME_STYLES[visualTier]}`}
                >
                  <WeaponIcon weaponId={weaponId} className="w-7 h-7" />
                </div>
                <h3 className="font-extrabold text-xs sm:text-sm text-[#fdf5e6] leading-tight line-clamp-1">
                  {wText.name}
                </h3>
                <div className="text-[11px] text-[#bba88a] truncate max-w-full">
                  {!unlocked
                    ? def.unlockTier >= 3
                      ? t.unlocksAtIronShop
                      : t.lockedInTier1Badge
                    : `${t.costLabel} ${def.craftCost}`}
                </div>
              </div>

              <button
                type="button"
                data-testid={`upgrade-product-${weaponId}`}
                disabled={!prodUpgCheck.ok}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpgradeProduct(weaponId);
                  onTriggerFlash(`prod-${weaponId}`);
                }}
                className={`min-h-[42px] w-full px-2.5 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
                  !unlocked
                    ? 'border-[#d9a243]/15 bg-[#16100c] text-[#8a7962] cursor-not-allowed'
                    : prodUpgCheck.ok
                      ? 'border-[#7fd18b]/55 bg-[#1f3826] hover:bg-[#274730] text-[#a7f0b7]'
                      : 'border-[#d9a243]/18 bg-[#18120e] text-[#7a6b58] cursor-not-allowed'
                }`}
              >
                {!unlocked
                  ? def.unlockTier >= 3
                    ? t.unlocksAtIronShop
                    : t.lockedInTier1Badge
                  : prodLvl >= MAX_PRODUCT_LEVEL
                    ? t.maxLevel
                    : `${t.upgradeBtn} · ${prodUpgCost}`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* STORE UPGRADES & TIER 2 MANAGEMENT VIEW                                    */
/* -------------------------------------------------------------------------- */

interface StoreUpgradesViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  selectedUpgradeId: UpgradeId | null;
  onSelectUpgrade: (id: UpgradeId | null) => void;
  onUpgrade: (upgradeId: UpgradeId) => void;
  onUpgradeShopTier: () => void;
}

export const StoreUpgradesView: React.FC<StoreUpgradesViewProps> = ({
  hud,
  language,
  selectedUpgradeId,
  onSelectUpgrade,
  onUpgrade,
  onUpgradeShopTier,
}) => {
  const t = STRINGS[language];

  if (selectedUpgradeId) {
    const upgradeId = selectedUpgradeId;
    const def = UPGRADES[upgradeId];
    const level = hud.upgrades[upgradeId];
    const uText = t.upgrades[upgradeId];
    const cost = getUpgradeCost(upgradeId, level);
    const check = canPurchaseUpgrade({ gold: hud.gold, upgrades: hud.upgrades } as never, upgradeId);
    const nextEffect = level < def.maxLevel ? uText.formatEffect(level + 1) : t.maxLevel;

    return (
      <div data-testid={`upgrade-detail-${upgradeId}`} className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={uText.name}
          subtitle={`Lv.${level}/${def.maxLevel}`}
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={() => onSelectUpgrade(null)}
        />

        <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/30 p-4 flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#140d09] border border-[#d9a243]/35 flex items-center justify-center shrink-0">
            <UpgradeIcon upgradeId={upgradeId} className="w-8 h-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-base text-[#fdf5e6]">{uText.name}</h4>
            <p className="text-xs sm:text-sm text-[#cbb89a] mt-1 leading-relaxed">{uText.desc}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.effectLabel}</div>
            <div className="text-xs sm:text-sm tabular-nums font-bold text-[#7fd18b] mt-1">
              {uText.formatEffect(level)}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.nextLevelLabel}</div>
            <div className="text-xs sm:text-sm tabular-nums font-bold text-[#9ed0ff] mt-1">
              {nextEffect}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid={`upgrade-${upgradeId}`}
          disabled={!check.ok}
          onClick={() => onUpgrade(upgradeId)}
          className={`min-h-[50px] w-full px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
            check.ok
              ? 'btn-medieval-gold'
              : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
          }`}
        >
          {check.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${cost})`}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Tier 2 Stone Shop Milestone */}
      {hud.shopTier === 1 && (
        <section
          data-testid="tier2-requirements-card"
          className={`p-4 rounded-2xl border ${
            hud.tier2Eligibility.eligible
              ? 'card-medieval-active border-[#f3c45d]'
              : 'card-medieval'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#f3c45d]">
                {t.shopTierLabel}: {t.shopTierNames[hud.shopTier]}
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#fdf5e6] mt-0.5 truncate">
                {t.tier2RequirementsTitle}
              </h3>
            </div>
            <span className="font-mono-num text-xs font-extrabold text-[#f3c45d] shrink-0">
              Lv.1 → Lv.2
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-2.5">
            <div className="grid grid-cols-3 gap-2">
              <div
                className={`rounded-xl px-2.5 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[11px] sm:text-xs font-bold ${
                  hud.tier2Eligibility.blacksmithMet
                    ? 'border-[#7fd18b]/55 bg-[#1b3121] text-[#a7f0b7]'
                    : 'border-[#d9a243]/20 bg-[#120c08]/85 text-[#cbb89a]'
                }`}
              >
                <span className="truncate">{t.reqBlacksmithLabel}</span>
                <span className="font-mono-num shrink-0">
                  {hud.tier2Eligibility.blacksmithLevel}/{hud.tier2Eligibility.blacksmithRequired}
                </span>
              </div>

              <div
                className={`rounded-xl px-2.5 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[11px] sm:text-xs font-bold ${
                  hud.tier2Eligibility.cashierMet
                    ? 'border-[#7fd18b]/55 bg-[#1b3121] text-[#a7f0b7]'
                    : 'border-[#d9a243]/20 bg-[#120c08]/85 text-[#cbb89a]'
                }`}
              >
                <span className="truncate">{t.reqCashierLabel}</span>
                <span className="font-mono-num shrink-0">
                  {hud.tier2Eligibility.cashierHired
                    ? `${hud.tier2Eligibility.cashierLevel}/${hud.tier2Eligibility.cashierRequired}`
                    : `0/${hud.tier2Eligibility.cashierRequired}`}
                </span>
              </div>

              <div
                className={`rounded-xl px-2.5 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[11px] sm:text-xs font-bold ${
                  hud.tier2Eligibility.shopLevelMet
                    ? 'border-[#7fd18b]/55 bg-[#1b3121] text-[#a7f0b7]'
                    : 'border-[#d9a243]/20 bg-[#120c08]/85 text-[#cbb89a]'
                }`}
              >
                <span className="truncate">{t.reqShopLevelLabel}</span>
                <span className="font-mono-num shrink-0">
                  {hud.tier2Eligibility.shopLevel}/{hud.tier2Eligibility.shopLevelRequired}
                </span>
              </div>
            </div>

            {hud.tier2Eligibility.eligible && (
              <button
                type="button"
                data-testid="sheet-upgrade-tier2-btn"
                onClick={onUpgradeShopTier}
                className="btn-medieval-gold min-h-[48px] w-full px-5 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
              >
                {t.upgradeToTier2Btn}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Tier 3 Iron Blacksmith Empire Milestone */}
      {hud.shopTier >= 2 && (
        <section
          data-testid="tier3-requirements-card"
          className={`p-4 rounded-2xl border ${
            hud.tier3Eligibility.eligible
              ? 'card-medieval-active border-[#f3c45d]'
              : 'card-medieval'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#f3c45d]">
                {t.shopTierLabel}: {t.shopTierNames[hud.shopTier]}
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#fdf5e6] mt-0.5 truncate">
                {hud.shopTier >= 3 ? t.tier3CelebrationTitle : t.tier3RequirementsTitle}
              </h3>
            </div>
            <span className="font-mono-num text-xs font-extrabold text-[#f3c45d] shrink-0">
              {hud.shopTier >= 3 ? 'Lv.3' : 'Lv.2 → Lv.3'}
            </span>
          </div>

          {hud.shopTier === 2 ? (
            <div className="mt-3 flex flex-col gap-2.5">
              <div className="grid grid-cols-3 gap-2">
                <div
                  className={`rounded-xl px-2.5 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[11px] sm:text-xs font-bold ${
                    hud.tier3Eligibility.blacksmithMet
                      ? 'border-[#7fd18b]/55 bg-[#1b3121] text-[#a7f0b7]'
                      : 'border-[#d9a243]/20 bg-[#120c08]/85 text-[#cbb89a]'
                  }`}
                >
                  <span className="truncate">{t.reqBlacksmithLabel}</span>
                  <span className="font-mono-num shrink-0">
                    {hud.tier3Eligibility.blacksmithLevel}/{hud.tier3Eligibility.blacksmithRequired}
                  </span>
                </div>

                <div
                  className={`rounded-xl px-2.5 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[11px] sm:text-xs font-bold ${
                    hud.tier3Eligibility.cashierMet
                      ? 'border-[#7fd18b]/55 bg-[#1b3121] text-[#a7f0b7]'
                      : 'border-[#d9a243]/20 bg-[#120c08]/85 text-[#cbb89a]'
                  }`}
                >
                  <span className="truncate">{t.reqCashierLabel}</span>
                  <span className="font-mono-num shrink-0">
                    {hud.tier3Eligibility.cashierHired
                      ? `${hud.tier3Eligibility.cashierLevel}/${hud.tier3Eligibility.cashierRequired}`
                      : `0/${hud.tier3Eligibility.cashierRequired}`}
                  </span>
                </div>

                <div
                  className={`rounded-xl px-2.5 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-0.5 text-[11px] sm:text-xs font-bold ${
                    hud.tier3Eligibility.shopLevelMet
                      ? 'border-[#7fd18b]/55 bg-[#1b3121] text-[#a7f0b7]'
                      : 'border-[#d9a243]/20 bg-[#120c08]/85 text-[#cbb89a]'
                  }`}
                >
                  <span className="truncate">{t.reqShopLevelLabel}</span>
                  <span className="font-mono-num shrink-0">
                    {hud.tier3Eligibility.shopLevel}/{hud.tier3Eligibility.shopLevelRequired}
                  </span>
                </div>
              </div>

              {hud.tier3Eligibility.eligible && (
                <button
                  type="button"
                  data-testid="sheet-upgrade-tier3-btn"
                  onClick={onUpgradeShopTier}
                  className="btn-medieval-gold min-h-[48px] w-full px-5 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer"
                >
                  {t.upgradeToTier3Btn}
                </button>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#a7f0b7] mt-1.5">{t.tier3CelebrationSubtitle}</p>
          )}
        </section>
      )}

      {/* Global Upgrades Compact Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {UPGRADE_ORDER.map((upgradeId) => {
          const def = UPGRADES[upgradeId];
          const level = hud.upgrades[upgradeId];
          const uText = t.upgrades[upgradeId];
          const cost = getUpgradeCost(upgradeId, level);
          const check = canPurchaseUpgrade(
            { gold: hud.gold, upgrades: hud.upgrades } as never,
            upgradeId,
          );
          const lvlPercent = Math.min(100, Math.round((level / def.maxLevel) * 100));

          return (
            <article
              key={upgradeId}
              data-testid={`upgrade-card-${upgradeId}`}
              onClick={() => onSelectUpgrade(upgradeId)}
              className="card-medieval hover:border-[#d9a243]/60 rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#140d09] border border-[#d9a243]/35 flex items-center justify-center shrink-0">
                    <UpgradeIcon upgradeId={upgradeId} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-sm text-[#fdf5e6] truncate">
                        {uText.name}
                      </h3>
                      <span className="font-mono-num text-xs font-extrabold text-[#f3c45d] shrink-0">
                        {level}/{def.maxLevel}
                      </span>
                    </div>
                    <div className="text-xs text-[#7fd18b] font-bold mt-0.5 truncate">
                      {uText.formatEffect(level)}
                    </div>
                  </div>
                  <ChevronIcon dir={t.dir} className="w-4 h-4 text-[#d9a243] shrink-0" />
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#120c08] overflow-hidden border border-[#d9a243]/20">
                  <div
                    className="h-full bg-[#f3c45d] rounded-full transition-all duration-150"
                    style={{ width: `${lvlPercent}%` }}
                  />
                </div>
              </div>

              <button
                type="button"
                data-testid={`upgrade-${upgradeId}`}
                disabled={!check.ok}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpgrade(upgradeId);
                }}
                className={`min-h-[44px] w-full px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                  check.ok
                    ? 'btn-medieval-gold'
                    : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                }`}
              >
                {check.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${cost})`}
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};
