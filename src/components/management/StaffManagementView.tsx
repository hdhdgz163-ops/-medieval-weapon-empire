import React from 'react';
import {
  canHireStaff,
  canUnlockOffice,
  canUpgradeStaff,
  getStaffUpgradeCost,
  OFFICE_UNLOCK_COST,
  STAFF_DEFS,
  STAFF_ORDER,
} from '../../game/economy';
import { STRINGS } from '../../game/i18n';
import { HudSnapshot, LanguageCode, StaffRole } from '../../game/types';
import { LedgerSvg, StaffRoleSvg } from '../WeaponIcons';
import { ChevronIcon, DetailHeader } from './managementStyles';

interface StaffManagementViewProps {
  hud: HudSnapshot;
  language: LanguageCode;
  selectedStaffRole: StaffRole | null;
  onOpenStaffDetail: (role: StaffRole) => void;
  onCloseStaffDetail: () => void;
  onUnlockOffice: () => void;
  onHireStaff: (role: StaffRole) => void;
  onUpgradeStaff: (role: StaffRole) => void;
  onToggleStaffAuto: (role: StaffRole) => void;
}

export const StaffManagementView: React.FC<StaffManagementViewProps> = ({
  hud,
  language,
  selectedStaffRole,
  onOpenStaffDetail,
  onCloseStaffDetail,
  onUnlockOffice,
  onHireStaff,
  onUpgradeStaff,
  onToggleStaffAuto,
}) => {
  const t = STRINGS[language];
  const officeCheck = canUnlockOffice({ gold: hud.gold, officeUnlocked: hud.officeUnlocked });

  if (!hud.officeUnlocked) {
    return (
      <div className="card-medieval p-5 sm:p-6 rounded-2xl text-center flex flex-col items-center gap-3">
        <div className="w-14 h-14 rounded-2xl bg-[#2a1f16] border border-[#d9a243]/45 flex items-center justify-center">
          <LedgerSvg className="w-8 h-8" />
        </div>
        <h4 className="text-lg font-extrabold text-[#f3c45d]">{t.officeLockedTitle}</h4>
        <p className="text-xs sm:text-sm text-[#cbb89a] max-w-md leading-relaxed">
          {t.officeLockedDesc}
        </p>
        <p className="text-xs text-[#9ed0ff]">{t.officeIncludesLabel}</p>
        <button
          type="button"
          data-testid="modal-unlock-office"
          disabled={!officeCheck.ok}
          onClick={onUnlockOffice}
          className={`mt-1 min-h-[50px] w-full sm:w-auto sm:min-w-[240px] px-6 py-3 rounded-xl text-sm sm:text-base font-extrabold cursor-pointer ${
            officeCheck.ok
              ? 'btn-medieval-gold'
              : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
          }`}
        >
          {t.unlockOfficeBtn(OFFICE_UNLOCK_COST)}
        </button>
      </div>
    );
  }

  // Detail View for a selected Staff Role
  if (selectedStaffRole) {
    const role = selectedStaffRole;
    const def = STAFF_DEFS[role];
    const member = hud.staff[role];
    const rText = t.staffRoles[role];
    const hireCheck = canHireStaff(
      { gold: hud.gold, officeUnlocked: hud.officeUnlocked, staff: hud.staff },
      role,
    );
    const upgCheck = canUpgradeStaff(
      { gold: hud.gold, officeUnlocked: hud.officeUnlocked, staff: hud.staff },
      role,
    );
    const upgCost = getStaffUpgradeCost(role, member.level);
    const nextLevelEffect =
      member.level < def.maxLevel ? rText.formatEffect(member.level + 1) : null;

    return (
      <div data-testid={`staff-detail-${role}`} className="animate-panel-enter flex flex-col gap-4">
        <DetailHeader
          title={rText.name}
          subtitle={
            member.hired
              ? `${t.hiredBadge} · ${t.levelLabel} ${member.level}/${def.maxLevel}`
              : t.notHiredLabel
          }
          backLabel={t.backBtn}
          dir={t.dir}
          onBack={onCloseStaffDetail}
        />

        <div className="rounded-2xl bg-[#1f1610] border border-[#d9a243]/30 p-4 flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#140d09] border border-[#d9a243]/35 flex items-center justify-center shrink-0">
            <StaffRoleSvg role={role} className="w-8 h-8" />
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="font-extrabold text-base sm:text-lg text-[#fdf5e6]">{rText.name}</h4>
            <p className="text-xs sm:text-sm text-[#cbb89a] mt-1 leading-relaxed">
              {rText.roleDesc}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.effectLabel}</div>
            <div className="text-xs sm:text-sm tabular-nums font-bold text-[#7fd18b] mt-1">
              {rText.formatEffect(member.level)}
            </div>
          </div>

          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.nextLevelLabel}</div>
            <div className="text-xs sm:text-sm tabular-nums font-bold text-[#9ed0ff] mt-1">
              {nextLevelEffect ?? t.maxLevel}
            </div>
          </div>

          <div className="rounded-xl bg-[#19120d] border border-[#d9a243]/20 p-3">
            <div className="text-[11px] text-[#bba88a]">{t.salaryLabel}</div>
            <div dir="ltr" className="text-xs sm:text-sm font-mono-num font-bold text-[#e58478] mt-1 inline-block">
              -{def.salaryPerCycle}
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch gap-2.5 pt-1">
          {!member.hired ? (
            <button
              type="button"
              data-testid={`hire-${role}`}
              disabled={!hireCheck.ok}
              onClick={() => onHireStaff(role)}
              className={`min-h-[50px] flex-1 px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
                hireCheck.ok
                  ? 'btn-medieval-gold'
                  : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
              }`}
            >
              {t.hireBtn} ({def.hireCost})
            </button>
          ) : (
            <>
              <button
                type="button"
                data-testid={`upgrade-staff-${role}`}
                disabled={!upgCheck.ok}
                onClick={() => onUpgradeStaff(role)}
                className={`min-h-[50px] flex-1 px-5 py-3 rounded-xl text-sm font-extrabold cursor-pointer ${
                  upgCheck.ok
                    ? 'btn-medieval-gold'
                    : 'bg-[#2a2019] border border-[#d9a243]/15 text-[#8a7962] cursor-not-allowed'
                }`}
              >
                {upgCheck.reason === 'maxed' ? t.maxLevel : `${t.upgradeBtn} (${upgCost})`}
              </button>

              {role === 'producer' && (
                <button
                  type="button"
                  data-testid="toggle-producer-auto"
                  onClick={() => onToggleStaffAuto('producer')}
                  className={`min-h-[50px] px-4 py-3 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                    member.autoActive
                      ? 'border-[#7fd18b]/60 bg-[#213b29] text-[#a7f0b7]'
                      : 'border-[#d9a243]/30 bg-[#241b14] text-[#cbb89a]'
                  }`}
                >
                  {t.autoProduceLabel}: {member.autoActive ? t.activeLabel : t.pausedLabel}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#cbb89a]">
        <span>{t.staffScreenDesc}</span>
        {hud.totalSalaryPerCycle > 0 && (
          <span className="tabular-nums font-bold text-[#e58478]">
            {t.salaryCycleLabel}:{' '}
            <span dir="ltr" className="font-mono-num">
              -{hud.totalSalaryPerCycle}
            </span>
          </span>
        )}
      </div>

      {/* Clean Compact Staff List (no duplicated prose, tap any row for details) */}
      <div className="flex flex-col gap-2.5">
        {STAFF_ORDER.map((role) => {
          const def = STAFF_DEFS[role];
          const member = hud.staff[role];
          const rText = t.staffRoles[role];

          return (
            <button
              key={role}
              type="button"
              data-testid={`staff-card-${role}`}
              onClick={() => onOpenStaffDetail(role)}
              className="card-medieval hover:border-[#d9a243]/60 w-full text-start rounded-2xl p-3.5 sm:p-4 flex items-center gap-3.5 cursor-pointer transition-all active:scale-[0.99]"
            >
              <div className="w-11 h-11 rounded-xl bg-[#140d09] border border-[#d9a243]/35 flex items-center justify-center shrink-0">
                <StaffRoleSvg role={role} className="w-6 h-6" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-sm sm:text-base text-[#fdf5e6]">
                    {rText.name}
                  </span>
                  <span
                    className={`text-xs font-extrabold shrink-0 ${
                      member.hired ? 'text-[#7fd18b]' : 'text-[#bba88a]'
                    }`}
                  >
                    {member.hired
                      ? `${t.hiredBadge} · Lv.${member.level}/${def.maxLevel}`
                      : t.notHiredLabel}
                  </span>
                </div>
                <div className="text-xs text-[#cbb89a] mt-0.5 truncate">
                  {rText.formatEffect(member.level)}
                </div>
              </div>

              <ChevronIcon dir={t.dir} className="w-5 h-5 text-[#f3c45d] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
