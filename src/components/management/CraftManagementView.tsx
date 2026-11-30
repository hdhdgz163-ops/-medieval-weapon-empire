import React from 'react';
import {
  canStartOrQueueCraft,
  canUpgradeProduct,
  getActiveRackCategoriesForTier,
  getCraftableWeaponsForTier,
  getEffectiveCraftDuration,
  getEffectiveSellPrice,
  getProductUpgradeCost,
  getVisibleBlacksmithCount,
  getWeaponVisualTier,
  MAX_PRODUCT_LEVEL,
  RACK_CATEGORIES,
  WEAPON_ORDER,
  WEAPONS,
} from '../../game/economy';
import { STRINGS } from '../../game/i18n';
import { isClearanceWeaponForTier } from '../../game/pathfinding';
import { HudSnapshot, LanguageCode, RackCategoryId, WeaponId } from '../../game/types';
import { CoinSvg, HammerSvg, WeaponIcon } from '../WeaponIcons';
import {
  CategoryIcon,
  DetailHeader,
  TIER_FRAME_STYLES,
  TIER_TEXT_STYLES,
} from './managementStyles';

interface CraftManagementViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  focusedCategory: RackCategoryId | 'all';
  selectedWeaponDetail: WeaponId | null;
  flashKey: string | null;
  onSelectCategory: (cat: RackCategoryId | 'all') => void;
  onOpenWeaponDetail: (weaponId: WeaponId) => void;
  onCloseWeaponDetail: () => void;
  onCraft: (weaponId: WeaponId) => void;
  onUpgradeProduct: (weaponId: WeaponId) => void;
  onTriggerFlash: (key: string) => void;
}

export const CraftManagementView: React.FC<CraftManagementViewProps> = ({
  hud,
  language,
  focusedCategory,
  selectedWeaponDetail,
  flashKey,
  onSelectCategory,
  onOpenWeaponDetail,
  onCloseWeaponDetail,
  onCraft,
  onUpgradeProduct,
  onTriggerFlash,
}) => {
  const t = STRINGS[language];
  const craftableWeapons = getCraftableWeaponsForTier(hud.shopTier);
  const activeCategories = getActiveRackCategoriesForTier(hud.shopTier);
  const visibleSmithsCount = getVisibleBlacksmithCount(hud.shopTier);
  const activeUnlockedSmiths = hud.blacksmiths
    .slice(0, visibleSmithsCount)
    .filter((s) => s.unlocked);
  const legacyItems = WEAPON_ORDER.filter((w) => isClearanceWeaponForTier(w, hud.shopTier))
    .map((w) => ({
      weaponId: w,
      count: (hud.inventory[w] ?? 0) + (hud.readyBuffer[w] ?? 0),
    }))
    .filter((entry) => entry.count > 0);
  const leftoverLegacyCount = legacyItems.reduce((sum, entry) => sum + entry.count, 0);
  const discontinuedLabel =
    hud.shopTier >= 3 ? t.discontinuedInIronShop : t.discontinuedInStoneShop;

  const visibleCraftWeapons: WeaponId[] =
    focusedCategory === 'all'
      ? craftableWeapons
      : RACK_CATEGORIES[focusedCategory].filter((wId) => craftableWeapons.includes(wId));

  // Progressive disclosure Detail View for a tapped weapon
  if (selectedWeaponDetail && craftableWeapons.includes(selectedWeaponDetail)) {
    const weaponId = selectedWeaponDetail;
    const def = WEAPONS[weaponId];
    const wText = t.weapons[weaponId];
    const stock = hud.inventory[weaponId] ?? 0;
    const ready = hud.readyBuffer[weaponId] ?? 0;
    const prodLvl = hud.productLevels[weaponId] ?? 1;
    const sellPrice = getEffectiveSellPrice(weaponId, { productLevels: hud.productLevels });
    const nextSellPrice = getEffectiveSellPrice(weaponId, {
      productLevels: { ...hud.productLevels, [weaponId]: Math.min(MAX_PRODUCT_LEVEL, prodLvl + 1) },
    });
    const netProfit = sellPrice - def.craftCost;
    const duration = getEffectiveCraftDuration(weaponId, {
      upgrades: hud.upgrades,
      staff: hud.staff,
      blacksmiths: hud.blacksmiths,
    });
    const craftCheck = canStartOrQueueCraft(
      {
        gold: hud.gold,
        shopTier: hud.shopTier,
        inventory: hud.inventory,
        readyBuffer: hud.readyBuffer,
        upgrades: hud.upgrades,
        blacksmiths: hud.blacksmiths,
        activeCraft: hud.activeCraft,
        craftQueue: hud.craftQueue,
      } as never,
      weaponId,
    );
    const prodUpgCheck = canUpgradeProduct(
      { gold: hud.gold, productLevels: hud.productLevels, shopTier: hud.shopTier },
      weaponId,
    );
    const prodUpgCost = getProductUpgradeCost(weaponId, prodLvl);
    const visualTier = getWeaponVisualTier(prodLvl);
    const craftingSmith = activeUnlockedSmiths.find((s) => s.activeCraft?.weaponId === weaponId);
    const craftingHere = Boolean(craftingSmith?.activeCraft);
    const pctHere =
      craftingHere && craftingSmith?.activeCraft
        ? Math.min(
            100,
            Math.round(
              (craftingSmith.activeCraft.elapsed /
                Math.max(0.01, craftingSmith.activeCraft.duration)) *
                100,
            ),
          )
        : 0;
    const anySmithBusy = activeUnlockedSmiths.every((s) => s.activeCraft !== null);

    return (
      <div data-testid="weapon-detail-view" className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={wText.name}
          subtitle={`${t.levelLabel} ${prodLvl}/${MAX_PRODUCT_LEVEL} · ${t.weaponTierLabels[visualTier]}`}
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={onCloseWeaponDetail}
        />

        {/* Hero Weapon Summary */}
        <div className="flex items-start gap-4 p-4 rounded-2xl bg-[#1f1610] border border-[#d9a243]/30">
          <div
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex items-center justify-center shrink-0 ${TIER_FRAME_STYLES[visualTier]}`}
          >
            <WeaponIcon weaponId={weaponId} className="w-11 h-11 sm:w-13 sm:h-13" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold text-base sm:text-lg text-[#fdf5e6] truncate">
                {wText.name}
              </h4>
              <span className="font-mono-num text-xs sm:text-sm font-extrabold text-[#f3c45d] shrink-0">
                {stock}/{hud.maxPerWeapon}
                {ready > 0 ? ` (+${ready})` : ''}
              </span>
            </div>
            <div className={`text-xs font-bold mt-0.5 ${TIER_TEXT_STYLES[visualTier]}`}>
              {t.weaponTierLabels[visualTier]} · {t.categories[def.category]}
            </div>
            <p className="text-xs sm:text-sm text-[#cbb89a] mt-2 leading-relaxed">{wText.desc}</p>
          </div>
        </div>

        {/* Live Crafting Progress if crafting this weapon */}
        {craftingHere && craftingSmith?.activeCraft && (
          <div className="rounded-2xl bg-[#18110c] border border-[#f3c45d]/40 px-4 py-3">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-[#f3c45d] flex items-center gap-1.5">
                <HammerSvg className="w-4 h-4 shrink-0" />
                {t.craftingNow} ({t.smithBayTitle(craftingSmith.id + 1)})
              </span>
              <span className="font-mono-num text-[#fdf5e6]">
                {Math.max(
                  0,
                  craftingSmith.activeCraft.duration - craftingSmith.activeCraft.elapsed,
                ).toFixed(1)}
                {t.secondsShort} · {pctHere}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#241a13] overflow-hidden border border-[#d9a243]/25">
              <div
                className="h-full bg-[#f3c45d] transition-all duration-100 rounded-full"
                style={{ width: `${pctHere}%` }}
              />
            </div>
          </div>
        )}

        {/* Crisp 4-metric Grid (Cost, Time, Sell, Net Profit) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.craftCostShort}</div>
            <div className="font-mono-num font-extrabold text-base text-[#f3c45d] mt-1 inline-flex items-center gap-1">
              <CoinSvg className="w-3.5 h-3.5 shrink-0" />
              {def.craftCost}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.craftTimeShort}</div>
            <div className="tabular-nums font-extrabold text-base text-[#fdf5e6] mt-1">
              <span dir="ltr" className="inline-block font-mono-num">
                {duration}
              </span>
              <span>{t.secondsShort}</span>
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.sellPriceShort}</div>
            <div className="font-mono-num font-extrabold text-base text-[#fdf5e6] mt-1">
              {sellPrice}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.expectedProfitLabel}</div>
            <div dir="ltr" className="font-mono-num font-extrabold text-base text-[#7fd18b] mt-1">
              +{netProfit}
            </div>
          </div>
        </div>

        {/* Actions Row */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            data-testid={`craft-${weaponId}`}
            disabled={!craftCheck.ok}
            onClick={() => {
              onCraft(weaponId);
              onTriggerFlash(`craft-${weaponId}`);
            }}
            className={`min-h-[50px] flex-1 px-5 py-3 rounded-xl text-sm sm:text-base font-extrabold cursor-pointer flex items-center justify-center gap-2 ${
              craftCheck.ok
                ? 'btn-medieval-gold'
                : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
            }`}
          >
            <span>
              {craftCheck.reason === 'discontinued'
                ? discontinuedLabel
                : craftCheck.reason === 'rack_full'
                  ? t.rackFull
                  : craftCheck.reason === 'no_gold'
                    ? t.noGold
                    : anySmithBusy
                      ? t.queueBtn
                      : t.craftNowBtn}
            </span>
            {craftCheck.ok && (
              <span className="font-mono-num text-xs opacity-90">({def.craftCost})</span>
            )}
          </button>

          <button
            type="button"
            data-testid={`detail-upgrade-product-${weaponId}`}
            disabled={!prodUpgCheck.ok}
            onClick={() => {
              onUpgradeProduct(weaponId);
              onTriggerFlash(`prod-${weaponId}`);
            }}
            className={`min-h-[50px] sm:min-w-[210px] px-4 py-3 rounded-xl border text-xs sm:text-sm font-extrabold cursor-pointer transition-colors ${
              prodUpgCheck.ok
                ? 'border-[#7fd18b]/60 bg-[#1f3826] hover:bg-[#274730] text-[#a7f0b7]'
                : 'border-[#d9a243]/18 bg-[#18120e] text-[#7a6b58] cursor-not-allowed'
            }`}
          >
            {prodLvl >= MAX_PRODUCT_LEVEL
              ? t.maxLevel
              : `${t.upgradeItemBtn} (${sellPrice}→${nextSellPrice}) · ${prodUpgCost}`}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Slim Live Forging Bar */}
      <section
        aria-label={t.activeCraftTitle}
        data-testid="live-craft-status"
        className="rounded-2xl bg-[#1b130e] border border-[#d9a243]/25 px-3.5 py-2.5"
      >
        {activeUnlockedSmiths.some((s) => s.activeCraft !== null) ? (
          <div
            className={`grid gap-2.5 ${
              activeUnlockedSmiths.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {activeUnlockedSmiths.map((smith) => {
              const craft = smith.activeCraft;
              const pct = craft
                ? Math.min(100, Math.round((craft.elapsed / Math.max(0.01, craft.duration)) * 100))
                : 0;
              return craft ? (
                <div key={smith.id} className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#271b13] border border-[#d9a243]/35 flex items-center justify-center shrink-0">
                    <WeaponIcon weaponId={craft.weaponId} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#fdf5e6]">
                      <span className="truncate">
                        {activeUnlockedSmiths.length > 1 ? `#${smith.id + 1} · ` : ''}
                        {t.weapons[craft.weaponId].name}
                        {smith.craftQueue.length > 0 ? ` (+${smith.craftQueue.length})` : ''}
                      </span>
                      <span className="font-mono-num text-[#f3c45d] shrink-0">
                        {Math.max(0, craft.duration - craft.elapsed).toFixed(1)}
                        {t.secondsShort} · {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#241a13] overflow-hidden border border-[#d9a243]/25 mt-1.5">
                      <div
                        className="h-full bg-[#f3c45d] transition-all duration-100 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div key={smith.id} className="flex items-center justify-between gap-2 text-xs text-[#cbb89a]">
                  <span className="flex items-center gap-1.5 font-bold text-[#d9a243]">
                    <HammerSvg className="w-3.5 h-3.5 shrink-0" />
                    {t.smithBayTitle(smith.id + 1)}
                  </span>
                  <span className="truncate">{t.readyLabel}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-xs text-[#cbb89a]">
            <span className="flex items-center gap-2 font-bold text-[#f3c45d]">
              <HammerSvg className="w-4 h-4 shrink-0" />
              {t.activeCraftTitle}
            </span>
            <span className="truncate">{t.idleCraftNote}</span>
          </div>
        )}
      </section>

      {/* Sub-Category Filter Bar (fits cleanly in one row on mobile) */}
      <div
        className={`grid gap-1.5 sm:flex sm:items-center sm:gap-2 ${
          activeCategories.length >= 3 ? 'grid-cols-4' : 'grid-cols-3'
        }`}
      >
        <button
          type="button"
          data-testid="filter-cat-all"
          onClick={() => onSelectCategory('all')}
          className={`min-h-[44px] px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold cursor-pointer transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
            focusedCategory === 'all'
              ? 'btn-medieval-gold'
              : 'bg-[#19120d] text-[#d8c8af] hover:text-[#fdf5e6] border border-[#d9a243]/25'
          }`}
        >
          <CategoryIcon category="all" className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">{t.categoryAll}</span>
        </button>

        {activeCategories.map((catId) => (
          <button
            key={catId}
            type="button"
            data-testid={`filter-cat-${catId}`}
            onClick={() => onSelectCategory(catId)}
            className={`min-h-[44px] px-2 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-sm font-extrabold cursor-pointer transition-colors whitespace-nowrap flex items-center justify-center gap-1.5 ${
              focusedCategory === catId
                ? 'btn-medieval-gold'
                : 'bg-[#19120d] text-[#d8c8af] hover:text-[#fdf5e6] border border-[#d9a243]/25'
            }`}
          >
            <CategoryIcon category={catId} className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="truncate">{t.shortCategories[catId]}</span>
          </button>
        ))}
      </div>

      {/* Leftover Legacy Stock Clearance Notice in Tier 2 & Tier 3 */}
      {hud.shopTier >= 2 && leftoverLegacyCount > 0 && (
        <div
          data-testid="wood-clearance-notice"
          className="rounded-xl bg-[#1a130e] border border-[#d9a243]/25 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#cbb89a]"
        >
          <span>{hud.shopTier >= 3 ? t.legacyClearanceNote : t.woodClearanceNote}</span>
          <span className="font-mono-num font-bold text-[#f3c45d] shrink-0">
            {legacyItems
              .map((entry) => `${t.weapons[entry.weaponId].name}: ${entry.count}`)
              .join(' · ')}
          </span>
        </div>
      )}

      {/* Compact Visual Grid of Craftable Weapons (balanced 2 cols mobile, 4/2 cols desktop to avoid orphan cards) */}
      <div
        className={`grid grid-cols-2 gap-2.5 sm:gap-3 ${
          visibleCraftWeapons.length >= 4
            ? 'sm:grid-cols-2 lg:grid-cols-4'
            : visibleCraftWeapons.length === 3
              ? 'sm:grid-cols-3'
              : 'sm:grid-cols-2'
        }`}
      >
        {visibleCraftWeapons.map((weaponId) => {
          const def = WEAPONS[weaponId];
          const wText = t.weapons[weaponId];
          const stock = hud.inventory[weaponId] ?? 0;
          const ready = hud.readyBuffer[weaponId] ?? 0;
          const prodLvl = hud.productLevels[weaponId] ?? 1;
          const sellPrice = getEffectiveSellPrice(weaponId, {
            productLevels: hud.productLevels,
          });
          const netProfit = sellPrice - def.craftCost;
          const duration = getEffectiveCraftDuration(weaponId, {
            upgrades: hud.upgrades,
            staff: hud.staff,
            blacksmiths: hud.blacksmiths,
          });
          const check = canStartOrQueueCraft(
            {
              gold: hud.gold,
              shopTier: hud.shopTier,
              inventory: hud.inventory,
              readyBuffer: hud.readyBuffer,
              upgrades: hud.upgrades,
              blacksmiths: hud.blacksmiths,
              activeCraft: hud.activeCraft,
              craftQueue: hud.craftQueue,
            } as never,
            weaponId,
          );
          const visualTier = getWeaponVisualTier(prodLvl);
          const isFlashing = flashKey === `craft-${weaponId}`;
          const craftingHere = activeUnlockedSmiths.some(
            (s) => s.activeCraft?.weaponId === weaponId,
          );
          const allBusy = activeUnlockedSmiths.every((s) => s.activeCraft !== null);

          return (
            <article
              key={weaponId}
              data-testid={`weapon-card-${weaponId}`}
              onClick={() => onOpenWeaponDetail(weaponId)}
              className={`rounded-2xl p-3 flex flex-col justify-between gap-2.5 transition-all cursor-pointer select-none ${
                isFlashing
                  ? 'card-medieval-active scale-[1.01]'
                  : craftingHere
                    ? 'card-medieval-active'
                    : 'card-medieval hover:border-[#d9a243]/60'
              }`}
            >
              {/* Top line: Level & Stock */}
              <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                <span data-testid={`weapon-tier-${weaponId}`} className={TIER_TEXT_STYLES[visualTier]}>
                  Lv.{prodLvl}
                </span>
                <span className="font-mono-num text-[#f3c45d]">
                  {stock}/{hud.maxPerWeapon}
                  {ready > 0 ? `+${ready}` : ''}
                </span>
              </div>

              {/* Center Visual Icon + Name */}
              <div className="flex flex-col items-center text-center gap-1.5 py-0.5">
                <div
                  className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center ${TIER_FRAME_STYLES[visualTier]}`}
                >
                  <WeaponIcon weaponId={weaponId} className="w-9 h-9" />
                </div>
                <h3 className="font-extrabold text-xs sm:text-sm text-[#fdf5e6] leading-tight line-clamp-1">
                  {wText.name}
                </h3>
              </div>

              {/* Clean Compact Stats Grid (Cost / Time / Sell / Profit) */}
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 border-t border-[#d9a243]/15 pt-2 text-[11px] tabular-nums">
                <div className="flex items-center justify-between text-[#cbb89a]">
                  <span>{t.craftCostShort}</span>
                  <b className="font-mono-num text-[#f3c45d]">{def.craftCost}</b>
                </div>
                <div className="flex items-center justify-between text-[#cbb89a]">
                  <span>{t.craftTimeShort}</span>
                  <b className="font-mono-num text-[#fdf5e6]">
                    {duration}
                    {t.secondsShort}
                  </b>
                </div>
                <div className="flex items-center justify-between text-[#cbb89a]">
                  <span>{t.sellLabel}</span>
                  <b className="font-mono-num text-[#fdf5e6]">{sellPrice}</b>
                </div>
                <div className="flex items-center justify-between text-[#cbb89a]">
                  <span>{t.netProfitShort}</span>
                  <b dir="ltr" className="font-mono-num text-[#7fd18b]">
                    +{netProfit}
                  </b>
                </div>
              </div>

              {/* Direct 1-Tap Craft CTA */}
              <button
                type="button"
                data-testid={`craft-${weaponId}`}
                disabled={!check.ok}
                onClick={(e) => {
                  e.stopPropagation();
                  onCraft(weaponId);
                  onTriggerFlash(`craft-${weaponId}`);
                }}
                className={`min-h-[44px] w-full px-2.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  check.ok
                    ? 'btn-medieval-gold'
                    : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                }`}
              >
                <span className="truncate">
                  {check.reason === 'discontinued'
                    ? discontinuedLabel
                    : check.reason === 'rack_full'
                      ? t.rackFull
                      : check.reason === 'no_gold'
                        ? t.noGold
                        : allBusy
                          ? t.queueBtn
                          : t.craftBtn}
                </span>
              </button>
            </article>
          );
        })}
      </div>
    </div>
  );
};
