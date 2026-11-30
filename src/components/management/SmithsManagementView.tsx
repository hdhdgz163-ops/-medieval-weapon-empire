import React from 'react';
import {
  canCraftOnBlacksmith,
  canUpgradeBlacksmith,
  getBlacksmithSpeedMultiplier,
  getBlacksmithUpgradeCost,
  getBlacksmithVisualTier,
  getCraftableWeaponsForTier,
  getVisibleBlacksmithCount,
  isWeaponCraftableForTier,
  MAX_BLACKSMITH_LEVEL,
} from '../../game/economy';
import { STRINGS } from '../../game/i18n';
import { HudSnapshot, LanguageCode, WeaponId } from '../../game/types';
import { AnvilSvg, WeaponIcon } from '../WeaponIcons';
import {
  ChevronIcon,
  DetailHeader,
  TIER_FRAME_STYLES,
  TIER_TEXT_STYLES,
} from './managementStyles';

interface SmithsManagementViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  selectedSmithIndex: 0 | 1 | 2 | null;
  smithQuickWeapon: WeaponId;
  flashKey: string | null;
  onOpenDetail: (smithIndex: 0 | 1 | 2) => void;
  onCloseDetail: () => void;
  onChangeQuickWeapon: (weaponId: WeaponId) => void;
  onUpgradeSmith: (smithIndex: 0 | 1 | 2) => void;
  onToggleSmithAuto: (smithIndex: 0 | 1 | 2) => void;
  onSetSmithSpecialty: (smithIndex: 0 | 1 | 2, weaponId: WeaponId | 'auto') => void;
  onCraftOnSmith: (weaponId: WeaponId, smithIndex: 0 | 1 | 2) => void;
  onTriggerFlash: (key: string) => void;
}

export const SmithsManagementView: React.FC<SmithsManagementViewProps> = ({
  hud,
  language,
  selectedSmithIndex,
  smithQuickWeapon,
  flashKey,
  onOpenDetail,
  onCloseDetail,
  onChangeQuickWeapon,
  onUpgradeSmith,
  onToggleSmithAuto,
  onSetSmithSpecialty,
  onCraftOnSmith,
  onTriggerFlash,
}) => {
  const t = STRINGS[language];
  const craftableWeapons = getCraftableWeaponsForTier(hud.shopTier);
  const visibleCount = getVisibleBlacksmithCount(hud.shopTier);
  const visibleSmithIndices = ([0, 1, 2] as const).slice(0, visibleCount);
  const activeSmithsCount = visibleSmithIndices.filter(
    (idx) => hud.blacksmiths[idx]?.unlocked,
  ).length;
  const stationLabel =
    hud.shopTier >= 3
      ? t.smithIronStationLabel
      : hud.shopTier === 2
        ? t.smithStoneStationLabel
        : t.smithWoodStationLabel;

  if (
    selectedSmithIndex !== null &&
    selectedSmithIndex < visibleCount &&
    hud.blacksmiths[selectedSmithIndex]?.unlocked
  ) {
    const idx = selectedSmithIndex;
    const smith = hud.blacksmiths[idx];
    const visualTier = getBlacksmithVisualTier(smith.level, hud.shopTier);
    const speedMult = getBlacksmithSpeedMultiplier(smith.level, {
      upgrades: hud.upgrades,
      staff: hud.staff,
    });
    const nextSpeedMult = getBlacksmithSpeedMultiplier(
      Math.min(MAX_BLACKSMITH_LEVEL, smith.level + 1),
      {
        upgrades: hud.upgrades,
        staff: hud.staff,
      },
    );
    const upgradeCost = getBlacksmithUpgradeCost(idx, smith.level);
    const upgradeCheck = canUpgradeBlacksmith(
      { gold: hud.gold, blacksmiths: hud.blacksmiths, shopTier: hud.shopTier },
      idx,
    );
    const craftPercent = smith.activeCraft
      ? Math.min(
          100,
          Math.round(
            (smith.activeCraft.elapsed / Math.max(0.01, smith.activeCraft.duration)) * 100,
          ),
        )
      : 0;
    const craftCheck = canCraftOnBlacksmith(
      {
        gold: hud.gold,
        shopTier: hud.shopTier,
        inventory: hud.inventory,
        readyBuffer: hud.readyBuffer,
        upgrades: hud.upgrades,
        blacksmiths: hud.blacksmiths,
      } as never,
      idx,
      smithQuickWeapon,
    );

    return (
      <div data-testid="smith-detail-view" className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={t.smithBayTitle(idx + 1)}
          subtitle={stationLabel}
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={onCloseDetail}
        />

        {/* Hero Station Card */}
        <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/30 p-4 flex items-start gap-3.5">
          <div
            className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center shrink-0 ${TIER_FRAME_STYLES[visualTier]}`}
          >
            <AnvilSvg className="w-8 h-8" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-extrabold text-base text-[#fdf5e6]">
                {t.smithBayTitle(idx + 1)}
              </h4>
              <span className="font-mono-num text-sm font-extrabold text-[#f3c45d]">
                {t.levelLabel} {smith.level}/{MAX_BLACKSMITH_LEVEL}
              </span>
            </div>
            <div
              data-testid={`smith-tier-${idx}`}
              className={`text-xs font-bold mt-0.5 ${TIER_TEXT_STYLES[visualTier]}`}
            >
              {stationLabel}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#bba88a] mt-1 tabular-nums">
              <span className="text-[#7fd18b] font-bold">
                {t.smithSpeedLabel}:{' '}
                <span dir="ltr" className="inline-block font-mono-num">
                  ×{speedMult.toFixed(2)}
                  {smith.level < MAX_BLACKSMITH_LEVEL
                    ? ` → ×${nextSpeedMult.toFixed(2)}`
                    : ''}
                </span>
              </span>
              {idx === 0 && hud.shopTier === 1 && (
                <span>
                  {t.reqBlacksmithLabel}: {smith.level}/10
                </span>
              )}
              {idx === 0 && hud.shopTier === 2 && (
                <span>
                  {t.reqBlacksmithLabel}: {smith.level}/12
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Workbench Live Status */}
        <div className="rounded-2xl bg-[#18110c] border border-[#d9a243]/22 p-3.5">
          {smith.activeCraft ? (
            <div className="flex items-center gap-3">
              <WeaponIcon weaponId={smith.activeCraft.weaponId} className="w-6 h-6 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex justify-between text-xs sm:text-sm font-bold text-[#fdf5e6] mb-1.5">
                  <span className="truncate">
                    {t.craftingNow}: {t.weapons[smith.activeCraft.weaponId].name}
                    {smith.craftQueue.length > 0 ? ` (+${smith.craftQueue.length})` : ''}
                  </span>
                  <span className="font-mono-num text-[#f3c45d] shrink-0">{craftPercent}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#241a13] overflow-hidden border border-[#d9a243]/25">
                  <div
                    className="h-full bg-[#f3c45d] transition-all duration-100 rounded-full"
                    style={{ width: `${craftPercent}%` }}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs sm:text-sm text-[#bba88a]">{t.forgeStatusIdle}</div>
          )}
        </div>

        {/* Upgrade & Auto Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            data-testid={`upgrade-smith-${idx}`}
            disabled={!upgradeCheck.ok}
            onClick={() => {
              onUpgradeSmith(idx);
              onTriggerFlash(`smith-${idx}`);
            }}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-extrabold cursor-pointer ${
              upgradeCheck.ok
                ? 'btn-medieval-gold'
                : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
            }`}
          >
            {upgradeCheck.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${upgradeCost})`}
          </button>

          <button
            type="button"
            data-testid={`toggle-smith-auto-${idx}`}
            onClick={() => onToggleSmithAuto(idx)}
            className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
              smith.autoActive
                ? 'border-[#7fd18b]/60 bg-[#213b29] text-[#a7f0b7]'
                : 'border-[#d9a243]/30 bg-[#241b14] text-[#cbb89a]'
            }`}
          >
            {t.smithAutoToggle}: {smith.autoActive ? t.activeLabel : t.pausedLabel}
          </button>
        </div>

        {/* Specialty & Quick Craft */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#d9a243]/15">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbb89a]">{t.autoSpecialtyTitle}</span>
            <select
              value={
                smith.preferredWeapon === 'auto' ||
                isWeaponCraftableForTier(smith.preferredWeapon, hud.shopTier)
                  ? smith.preferredWeapon
                  : 'auto'
              }
              onChange={(e) => onSetSmithSpecialty(idx, e.target.value as WeaponId | 'auto')}
              className="min-h-[46px] w-full px-3.5 py-2 rounded-xl bg-[#140d09] border border-[#d9a243]/35 text-sm font-semibold text-[#fdf5e6] cursor-pointer"
            >
              <option value="auto">{t.smithAssignAuto}</option>
              {craftableWeapons.map((wId) => (
                <option key={wId} value={wId}>
                  {t.weapons[wId].name}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#cbb89a]">{t.quickCraftTitle}</span>
            <div className="flex items-center gap-2">
              <select
                aria-label={`${t.smithBayTitle(idx + 1)} product`}
                value={smithQuickWeapon}
                onChange={(e) => onChangeQuickWeapon(e.target.value as WeaponId)}
                className="min-h-[46px] flex-1 min-w-0 px-3 py-2 rounded-xl bg-[#140d09] border border-[#d9a243]/35 text-sm font-semibold text-[#fdf5e6] cursor-pointer"
              >
                {craftableWeapons.map((wId) => (
                  <option key={wId} value={wId}>
                    {t.weapons[wId].name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                data-testid={`craft-smith-${idx}`}
                disabled={!craftCheck.ok}
                onClick={() => onCraftOnSmith(smithQuickWeapon, idx)}
                className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0 ${
                  craftCheck.ok
                    ? 'btn-medieval-gold'
                    : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                }`}
              >
                {t.smithCraftHereBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Compact Top Summary Line */}
      <div className="flex items-center justify-between gap-2 text-xs text-[#cbb89a]">
        <span>{t.smithsSubtitle}</span>
        <span className="font-mono-num font-extrabold text-[#f3c45d] shrink-0">
          {t.activeSmithsCountLabel}: {activeSmithsCount}
        </span>
      </div>

      <div
        className={`grid gap-3 ${
          visibleSmithIndices.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {visibleSmithIndices.map((idx) => {
          const smith = hud.blacksmiths[idx];
          const visualTier = getBlacksmithVisualTier(smith.level, hud.shopTier);
          const speedMult = getBlacksmithSpeedMultiplier(smith.level, {
            upgrades: hud.upgrades,
            staff: hud.staff,
          });
          const upgradeCost = getBlacksmithUpgradeCost(idx, smith.level);
          const upgradeCheck = canUpgradeBlacksmith(
            { gold: hud.gold, blacksmiths: hud.blacksmiths, shopTier: hud.shopTier },
            idx,
          );
          const craftPercent = smith.activeCraft
            ? Math.min(
                100,
                Math.round(
                  (smith.activeCraft.elapsed / Math.max(0.01, smith.activeCraft.duration)) * 100,
                ),
              )
            : 0;
          const isFlashing = flashKey === `smith-${idx}`;

          return (
            <section
              key={idx}
              data-testid={`smith-card-${idx}`}
              onClick={() => onOpenDetail(idx)}
              className={`rounded-2xl p-4 flex flex-col gap-3.5 cursor-pointer transition-all ${
                isFlashing ? 'card-medieval-active' : 'card-medieval hover:border-[#d9a243]/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl border-2 flex items-center justify-center shrink-0 ${TIER_FRAME_STYLES[visualTier]}`}
                >
                  <AnvilSvg className="w-7 h-7" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-base text-[#fdf5e6] truncate">
                      {t.smithBayTitle(idx + 1)}
                    </h3>
                    <span className="font-mono-num text-xs sm:text-sm font-extrabold text-[#f3c45d] shrink-0">
                      Lv.{smith.level}/{MAX_BLACKSMITH_LEVEL}
                    </span>
                  </div>
                  <div className="text-xs text-[#cbb89a] mt-0.5 truncate">{stationLabel}</div>
                </div>
                <ChevronIcon dir={t.dir} className="w-5 h-5 text-[#d9a243] shrink-0" />
              </div>

              {/* Clean 3-stat strip: Speed / Auto / Bench Status */}
              <div className="grid grid-cols-3 gap-2 border-t border-[#d9a243]/15 pt-2.5 text-xs">
                <div>
                  <div className="text-[11px] text-[#bba88a]">{t.smithSpeedLabel}</div>
                  <div dir="ltr" className="font-mono-num font-bold text-[#7fd18b] mt-0.5 inline-block">
                    ×{speedMult.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#bba88a]">{t.smithAutoToggle}</div>
                  <div
                    className={`font-bold mt-0.5 ${
                      smith.autoActive ? 'text-[#7fd18b]' : 'text-[#cbb89a]'
                    }`}
                  >
                    {smith.autoActive ? t.activeLabel : t.pausedLabel}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#bba88a]">{t.benchStatusLabel}</div>
                  <div className="font-bold text-[#fdf5e6] mt-0.5 truncate">
                    {smith.activeCraft
                      ? t.weapons[smith.activeCraft.weaponId].name
                      : t.readyLabel}
                  </div>
                </div>
              </div>

              {/* Live progress if actively crafting */}
              {smith.activeCraft && (
                <div className="h-1.5 w-full rounded-full bg-[#241a13] overflow-hidden border border-[#d9a243]/25">
                  <div
                    className="h-full bg-[#f3c45d] transition-all duration-100 rounded-full"
                    style={{ width: `${craftPercent}%` }}
                  />
                </div>
              )}

              {/* Quick Manage + Upgrade Actions */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  data-testid={`upgrade-smith-${idx}`}
                  disabled={!upgradeCheck.ok}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpgradeSmith(idx);
                    onTriggerFlash(`smith-${idx}`);
                  }}
                  className={`min-h-[44px] flex-1 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer ${
                    upgradeCheck.ok
                      ? 'btn-medieval-gold'
                      : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                  }`}
                >
                  {upgradeCheck.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${upgradeCost})`}
                </button>

                <button
                  type="button"
                  data-testid={`manage-smith-${idx}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenDetail(idx);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#241a13] hover:bg-[#312319] border border-[#d9a243]/35 text-xs sm:text-sm font-bold text-[#fdf5e6] cursor-pointer shrink-0"
                >
                  {t.manageUpgradeBtn}
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {hud.shopTier < 3 && (
        <div className="rounded-xl bg-[#16100b] border border-[#d9a243]/18 px-3.5 py-2.5 text-xs text-[#bba88a]">
          {t.futureSmithsNote}
        </div>
      )}
    </div>
  );
};
