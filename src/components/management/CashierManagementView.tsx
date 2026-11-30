import React from 'react';
import {
  canHireStaff,
  canUnlockOffice,
  canUpgradeRegister,
  canUpgradeStaff,
  getEffectiveCheckoutDuration,
  getRegisterUpgradeCost,
  getStaffUpgradeCost,
  MAX_REGISTER_LEVEL,
  OFFICE_UNLOCK_COST,
  STAFF_DEFS,
} from '../../game/economy';
import { STRINGS } from '../../game/i18n';
import { HudSnapshot, LanguageCode } from '../../game/types';
import { LedgerSvg, RegisterSvg, ShopDoorIcon, StaffRoleSvg } from '../WeaponIcons';
import { ChevronIcon, DetailHeader } from './managementStyles';

export type CashierDetailTarget = 'register' | 'cashier' | null;

interface CashierManagementViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  detailTarget: CashierDetailTarget;
  onOpenDetail: (target: 'register' | 'cashier') => void;
  onCloseDetail: () => void;
  onToggleShopOpen: () => void;
  onUnlockOffice: () => void;
  onUpgradeRegister: () => void;
  onHireCashier: () => void;
  onUpgradeCashier: () => void;
}

export const CashierManagementView: React.FC<CashierManagementViewProps> = ({
  hud,
  language,
  detailTarget,
  onOpenDetail,
  onCloseDetail,
  onToggleShopOpen,
  onUnlockOffice,
  onUpgradeRegister,
  onHireCashier,
  onUpgradeCashier,
}) => {
  const t = STRINGS[language];
  const regCheck = canUpgradeRegister({ gold: hud.gold, registerLevel: hud.registerLevel });
  const regCost = getRegisterUpgradeCost(hud.registerLevel);
  const regCheckoutSec = getEffectiveCheckoutDuration(
    {
      upgrades: hud.upgrades,
      registerLevel: hud.registerLevel,
      staff: hud.staff,
    },
    hud.staff.cashier.hired,
  );
  const nextRegCheckoutSec = getEffectiveCheckoutDuration(
    {
      upgrades: hud.upgrades,
      registerLevel: Math.min(MAX_REGISTER_LEVEL, hud.registerLevel + 1),
      staff: hud.staff,
    },
    hud.staff.cashier.hired,
  );
  const officeCheck = canUnlockOffice({ gold: hud.gold, officeUnlocked: hud.officeUnlocked });
  const cashierDef = STAFF_DEFS.cashier;
  const cashierMember = hud.staff.cashier;
  const cashierText = t.staffRoles.cashier;
  const cashierHireCheck = canHireStaff(
    { gold: hud.gold, officeUnlocked: hud.officeUnlocked, staff: hud.staff },
    'cashier',
  );
  const cashierUpgCheck = canUpgradeStaff(
    { gold: hud.gold, officeUnlocked: hud.officeUnlocked, staff: hud.staff },
    'cashier',
  );
  const cashierUpgCost = getStaffUpgradeCost('cashier', cashierMember.level);

  // Detail View: Register
  if (detailTarget === 'register') {
    return (
      <div data-testid="cashier-register-detail" className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={t.registerTitle}
          subtitle={`Lv.${hud.registerLevel}/${MAX_REGISTER_LEVEL}`}
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={onCloseDetail}
        />

        <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/30 p-4 flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#140d09] border border-[#d9a243]/40 flex items-center justify-center shrink-0">
            <RegisterSvg className="w-8 h-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-base text-[#fdf5e6]">{t.registerTitle}</h4>
            <p className="text-xs sm:text-sm text-[#cbb89a] mt-1 leading-relaxed">
              {t.registerDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.effectLabel}</div>
            <div className="tabular-nums font-extrabold text-sm sm:text-base text-[#7fd18b] mt-1">
              {regCheckoutSec.toFixed(2)}
              {t.secondsShort}
              {hud.registerLevel < MAX_REGISTER_LEVEL
                ? ` → ${nextRegCheckoutSec.toFixed(2)}${t.secondsShort}`
                : ''}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.queueWaitingLabel}</div>
            <div className="font-mono-num font-extrabold text-sm sm:text-base text-[#fdf5e6] mt-1">
              {hud.waitingQueueCount}
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="modal-upgrade-register"
          disabled={!regCheck.ok}
          onClick={onUpgradeRegister}
          className={`min-h-[50px] w-full px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
            regCheck.ok
              ? 'btn-medieval-gold'
              : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
          }`}
        >
          {regCheck.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${regCost})`}
        </button>
      </div>
    );
  }

  // Detail View: Cashier Staff
  if (detailTarget === 'cashier' && hud.officeUnlocked) {
    return (
      <div data-testid="cashier-staff-detail" className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={cashierText.name}
          subtitle={
            cashierMember.hired
              ? `${t.hiredBadge} · Lv.${cashierMember.level}/${cashierDef.maxLevel}`
              : t.notHiredLabel
          }
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={onCloseDetail}
        />

        <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/30 p-4 flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#140d09] border border-[#d9a243]/40 flex items-center justify-center shrink-0">
            <StaffRoleSvg role="cashier" className="w-8 h-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-base text-[#fdf5e6]">{cashierText.name}</h4>
            <p className="text-xs sm:text-sm text-[#cbb89a] mt-1 leading-relaxed">
              {cashierText.roleDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.effectLabel}</div>
            <div className="tabular-nums font-extrabold text-xs sm:text-sm text-[#7fd18b] mt-1">
              {cashierText.formatEffect(cashierMember.level)}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.queueWaitingLabel}</div>
            <div className="font-mono-num font-extrabold text-sm text-[#fdf5e6] mt-1">
              {hud.waitingQueueCount}
            </div>
          </div>
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.salaryLabel}</div>
            <div className="font-mono-num font-extrabold text-sm text-[#e58478] mt-1">
              {cashierDef.salaryPerCycle}
            </div>
          </div>
        </div>

        {!cashierMember.hired ? (
          <button
            type="button"
            data-testid="hire-cashier"
            disabled={!cashierHireCheck.ok}
            onClick={onHireCashier}
            className={`min-h-[50px] w-full px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
              cashierHireCheck.ok
                ? 'btn-medieval-gold'
                : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
            }`}
          >
            {t.hireBtn} ({cashierDef.hireCost})
          </button>
        ) : (
          <button
            type="button"
            data-testid="upgrade-staff-cashier"
            disabled={!cashierUpgCheck.ok}
            onClick={onUpgradeCashier}
            className={`min-h-[50px] w-full px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
              cashierUpgCheck.ok
                ? 'btn-medieval-gold'
                : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
            }`}
          >
            {cashierUpgCheck.reason === 'maxed'
              ? t.maxLevel
              : `${t.upgradeBtn} (${cashierUpgCost})`}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5">
      {/* Shop Open / Closed Status Row + Live Queue */}
      <div className="rounded-2xl bg-[#1b130e] border border-[#d9a243]/25 p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-[#fdf5e6] truncate">{t.cashierScreenDesc}</div>
          <div className="text-xs font-mono-num font-extrabold text-[#f3c45d] mt-0.5">
            {t.queueWaitingLabel}: {hud.waitingQueueCount}
          </div>
        </div>
        <button
          type="button"
          data-testid="cashier-shop-status-btn"
          aria-pressed={hud.shopOpen}
          onClick={onToggleShopOpen}
          className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer flex items-center gap-2 shrink-0 transition-colors ${
            hud.shopOpen
              ? 'border-[#7fd18b]/55 bg-[#1d3423] text-[#a7f0b7] hover:bg-[#24412c]'
              : 'border-[#e58478]/60 bg-[#4b211b] text-[#ffb8ae] hover:bg-[#5c2821]'
          }`}
        >
          <ShopDoorIcon open={hud.shopOpen} className="w-4 h-4 shrink-0" />
          <span>{hud.shopOpen ? t.shopOpenLabel : t.shopClosedLabel}</span>
        </button>
      </div>

      {/* 2 Compact Cards Grid: Cash Register + Cashier Staff */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Cash Register Overview Card */}
        <article
          data-testid="cashier-register-card"
          onClick={() => onOpenDetail('register')}
          className="card-medieval hover:border-[#d9a243]/60 rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#140d09] border border-[#d9a243]/40 flex items-center justify-center shrink-0">
              <RegisterSvg className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm sm:text-base text-[#fdf5e6] truncate">
                  {t.registerTitle}
                </h3>
                <span className="font-mono-num text-xs font-extrabold text-[#f3c45d] shrink-0">
                  Lv.{hud.registerLevel}/{MAX_REGISTER_LEVEL}
                </span>
              </div>
              <div className="text-xs text-[#7fd18b] font-bold mt-0.5 tabular-nums">
                {regCheckoutSec.toFixed(2)}
                {t.secondsShort}
              </div>
            </div>
            <ChevronIcon dir={t.dir} className="w-4 h-4 text-[#d9a243] shrink-0" />
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-[#d9a243]/15">
            <button
              type="button"
              data-testid="modal-upgrade-register"
              disabled={!regCheck.ok}
              onClick={(e) => {
                e.stopPropagation();
                onUpgradeRegister();
              }}
              className={`min-h-[44px] flex-1 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                regCheck.ok
                  ? 'btn-medieval-gold'
                  : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
              }`}
            >
              {regCheck.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${regCost})`}
            </button>
          </div>
        </article>

        {/* Cashier Staff Card OR Office Locked Card */}
        {!hud.officeUnlocked ? (
          <article className="card-medieval rounded-2xl p-4 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#2a1f16] border border-[#d9a243]/40 flex items-center justify-center shrink-0">
                <LedgerSvg className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-extrabold text-sm sm:text-base text-[#f3c45d] truncate">
                  {t.officeLockedTitle}
                </h3>
                <p className="text-xs text-[#cbb89a] mt-0.5 line-clamp-2">{t.officeIncludesLabel}</p>
              </div>
            </div>

            <button
              type="button"
              data-testid="modal-unlock-office"
              disabled={!officeCheck.ok}
              onClick={onUnlockOffice}
              className={`min-h-[44px] w-full px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer ${
                officeCheck.ok
                  ? 'btn-medieval-gold'
                  : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
              }`}
            >
              {t.unlockOfficeBtn(OFFICE_UNLOCK_COST)}
            </button>
          </article>
        ) : (
          <article
            data-testid="cashier-staff-card"
            onClick={() => onOpenDetail('cashier')}
            className="card-medieval hover:border-[#d9a243]/60 rounded-2xl p-4 flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#140d09] border border-[#d9a243]/40 flex items-center justify-center shrink-0">
                <StaffRoleSvg role="cashier" className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-sm sm:text-base text-[#fdf5e6] truncate">
                    {cashierText.name}
                  </h3>
                  <span
                    className={`text-xs font-extrabold shrink-0 ${
                      cashierMember.hired ? 'text-[#7fd18b]' : 'text-[#bba88a]'
                    }`}
                  >
                    {cashierMember.hired
                      ? `${t.hiredBadge} · Lv.${cashierMember.level}/${cashierDef.maxLevel}`
                      : t.notHiredLabel}
                  </span>
                </div>
                <div className="text-xs text-[#cbb89a] mt-0.5 truncate">
                  {cashierText.formatEffect(cashierMember.level)}
                </div>
              </div>
              <ChevronIcon dir={t.dir} className="w-4 h-4 text-[#d9a243] shrink-0" />
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-[#d9a243]/15">
              {!cashierMember.hired ? (
                <button
                  type="button"
                  data-testid="hire-cashier"
                  disabled={!cashierHireCheck.ok}
                  onClick={(e) => {
                    e.stopPropagation();
                    onHireCashier();
                  }}
                  className={`min-h-[44px] flex-1 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                    cashierHireCheck.ok
                      ? 'btn-medieval-gold'
                      : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                  }`}
                >
                  {t.hireBtn} ({cashierDef.hireCost})
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="upgrade-staff-cashier"
                  disabled={!cashierUpgCheck.ok}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpgradeCashier();
                  }}
                  className={`min-h-[44px] flex-1 px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                    cashierUpgCheck.ok
                      ? 'btn-medieval-gold'
                      : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                  }`}
                >
                  {cashierUpgCheck.reason === 'maxed'
                    ? t.maxLevel
                    : `${t.upgradeBtn} (${cashierUpgCost})`}
                </button>
              )}
            </div>
          </article>
        )}
      </div>

      {/* Sales & Customer Analytics Ledger */}
      <section
        data-testid="sales-analytics-panel"
        className="rounded-2xl bg-[#19120d] border border-[#d9a243]/25 p-3.5 flex flex-col gap-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LedgerSvg className="w-4 h-4 text-[#f3c45d] shrink-0" />
            <h4 className="font-extrabold text-xs sm:text-sm text-[#f3c45d]">
              {t.salesAnalyticsTitle}
            </h4>
          </div>
          <span className="text-[11px] font-mono-num text-[#cbb89a]">
            {t.totalRevenueLabel}:{' '}
            <strong className="text-[#f3c45d]" data-testid="stat-total-revenue">
              {hud.totalRevenue}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">{t.salesCountLabel}</div>
            <div
              data-testid="stat-sales-count"
              className="font-mono-num font-extrabold text-xs sm:text-sm text-[#fdf5e6] mt-0.5"
            >
              {hud.customersServed}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">{t.netProfitTotalLabel}</div>
            <div
              data-testid="stat-total-profit"
              className={`font-mono-num font-extrabold text-xs sm:text-sm mt-0.5 ${
                hud.totalProfit >= 0 ? 'text-[#7fd18b]' : 'text-[#e58478]'
              }`}
            >
              {hud.totalProfit}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">{t.weaponsSoldLabel}</div>
            <div
              data-testid="stat-weapons-sold"
              className="font-mono-num font-extrabold text-xs sm:text-sm text-[#fdf5e6] mt-0.5"
            >
              {hud.weaponsSoldCount}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">{t.bestSellingWeaponLabel}</div>
            <div
              data-testid="stat-top-weapon"
              className="font-extrabold text-xs text-[#f3c45d] mt-0.5 truncate"
            >
              {hud.topSellingWeapon
                ? `${t.weapons[hud.topSellingWeapon.weaponId].name} (${hud.topSellingWeapon.count})`
                : t.noSalesYetLabel}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">{t.customersBoughtLabel}</div>
            <div
              data-testid="stat-customers-bought"
              className="font-mono-num font-extrabold text-xs sm:text-sm text-[#7fd18b] mt-0.5"
            >
              {hud.customersServed}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">{t.customersLeftEmptyLabel}</div>
            <div
              data-testid="stat-customers-left-empty"
              className="font-mono-num font-extrabold text-xs sm:text-sm text-[#e58478] mt-0.5"
            >
              {hud.customersLeftWithoutBuying}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">
              {t.regularCustomersSalesLabel}
            </div>
            <div
              data-testid="stat-regular-sales-revenue"
              className="font-mono-num font-extrabold text-xs sm:text-sm text-[#fdf5e6] mt-0.5"
            >
              {hud.regularSalesRevenue}
            </div>
          </div>

          <div className="rounded-xl bg-[#120c09] border border-[#d9a243]/15 px-2.5 py-2">
            <div className="text-[10px] text-[#bba88a] truncate">
              {t.goldenCustomersSalesLabel}
            </div>
            <div
              data-testid="stat-golden-sales-revenue"
              className="font-mono-num font-extrabold text-xs sm:text-sm text-[#ffd95e] mt-0.5"
            >
              {hud.goldenSalesRevenue}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
