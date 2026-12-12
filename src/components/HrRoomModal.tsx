import React, { useState } from 'react';
import {
  ArrowLeft,
  Coins,
  Gauge,
  Lock,
  Package,
  Sparkles,
  Star,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  canBuildTycoonPad,
  canHireEmployee,
  canUpgradeEmployee,
  EMPLOYEE_HIRE_TABLE,
  EMPLOYEE_IDS,
  EmployeeId,
  EmployeeUpgradeLevel,
  EmployeeUpgradeTrack,
  getEmployeeDualStats,
  getTreasurerCollectionStats,
  TYCOON_BUILD_PADS,
  TycoonPadId,
} from '../game/tycoon';
import { HudSnapshot } from '../game/types';

interface HrRoomModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onBuildPad: (padId: TycoonPadId) => void;
  onHireEmployee: (empId: EmployeeId) => void;
  onUpgradeEmployee: (empId: EmployeeId, track: EmployeeUpgradeTrack) => void;
  onSelectEmployee?: (empId: EmployeeId) => void;
}

const EMPLOYEE_META: Record<
  EmployeeId,
  {
    name: string;
    role: string;
    badgeTone: string;
    portraitKind: 'cashier' | 'worker' | 'treasurer' | 'armyCashier';
  }
> = {
  1: {
    name: 'الكاشير #1',
    role: 'محاسب',
    badgeTone: 'bg-[#E0B354]/18 text-[#E8C87A] border-[#E0B354]/45',
    portraitKind: 'cashier',
  },
  2: {
    name: 'موظف التوصيل #1',
    role: 'توصيل',
    badgeTone: 'bg-[#2EB872]/18 text-[#7BE0AC] border-[#2EB872]/45',
    portraitKind: 'worker',
  },
  3: {
    name: 'موظف التوصيل #2',
    role: 'توصيل',
    badgeTone: 'bg-[#2EB872]/18 text-[#7BE0AC] border-[#2EB872]/45',
    portraitKind: 'worker',
  },
  4: {
    name: 'موظف التوصيل #3',
    role: 'توصيل',
    badgeTone: 'bg-[#2EB872]/18 text-[#7BE0AC] border-[#2EB872]/45',
    portraitKind: 'worker',
  },
  5: {
    name: 'موظف التوصيل #4',
    role: 'توصيل',
    badgeTone: 'bg-[#2EB872]/18 text-[#7BE0AC] border-[#2EB872]/45',
    portraitKind: 'worker',
  },
  6: {
    name: 'أمين الخزينة',
    role: 'جامع الذهب',
    badgeTone: 'bg-[#C45858]/22 text-[#F2B5B5] border-[#E0B354]/55',
    portraitKind: 'treasurer',
  },
  7: {
    name: 'كاشير نافذة الجيش',
    role: 'إمداد الجيش',
    badgeTone: 'bg-[#A12D38]/28 text-[#FDE68A] border-[#E0B354]/65',
    portraitKind: 'armyCashier',
  },
  8: {
    name: 'الكاشير #2',
    role: 'محاسب القاعة 2',
    badgeTone: 'bg-[#E0B354]/22 text-[#F5D38E] border-[#E0B354]/60',
    portraitKind: 'cashier',
  },
};

const GoldCoinSvg: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 24 24"
    className={`inline-block shrink-0 ${className}`}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10.2" fill="#B5832A" stroke="#F4D78B" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="7.8" fill="#E0B354" />
    <path
      d="M12 7.5L13.2 10.2L16.1 10.5L13.9 12.5L14.5 15.4L12 13.9L9.5 15.4L10.1 12.5L7.9 10.5L10.8 10.2L12 7.5Z"
      fill="#FBF3D5"
    />
  </svg>
);

const EmployeePortrait: React.FC<{
  kind: 'cashier' | 'worker' | 'treasurer' | 'armyCashier';
  locked?: boolean;
}> = ({ kind, locked = false }) => {
  if (locked) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#343E59] bg-[#141928] text-[#8692AD]">
        <Lock className="h-5 w-5" />
      </div>
    );
  }

  if (kind === 'armyCashier') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#E0B354]/80 bg-[#2E1E29] shadow-inner">
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#8B1E2D" />
          <line x1="15" y1="32" x2="31" y2="46" stroke="#E0B354" strokeWidth="3" />
          <rect x="11" y="31.5" width="6" height="2.6" rx="1.2" fill="#E0B354" />
          <rect x="31" y="31.5" width="6" height="2.6" rx="1.2" fill="#E0B354" />
          <circle cx="24" cy="22" r="8.2" fill="#F0C7A0" />
          <path d="M14 17.5 L34 17.5 L32 11.5 L16 11.5 Z" fill="#8B1E2D" />
          <rect x="14" y="16.5" width="20" height="2.4" rx="1" fill="#E0B354" />
          <rect x="15.5" y="18.6" width="17" height="2" rx="1" fill="#1E2538" />
          <circle cx="24" cy="14.6" r="1.7" fill="#FDE68A" />
          <circle cx="20.6" cy="22.4" r="1.2" fill="#1E2538" />
          <circle cx="27.4" cy="22.4" r="1.2" fill="#1E2538" />
        </svg>
      </div>
    );
  }

  if (kind === 'treasurer') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#E0B354]/75 bg-[#242C42] shadow-inner">
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          {/* Executive black suit shoulders */}
          <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#1C2029" />
          {/* Crisp white shirt V */}
          <polygon points="19,31 29,31 24,41" fill="#F2EFE8" />
          {/* Crimson silk necktie + gold clip */}
          <polygon points="22.4,32 25.6,32 26.2,43 24,45.5 21.8,43" fill="#B42A34" />
          <rect x="21.6" y="37.5" width="4.8" height="1.6" rx="0.7" fill="#E0B354" />
          {/* Gold lapel pin */}
          <circle cx="31.5" cy="36.5" r="1.5" fill="#E0B354" />
          {/* Head & neat dark swept hair */}
          <circle cx="24" cy="21" r="8.5" fill="#F0C7A0" />
          <path d="M15.3 19.5 C15.8 11.8 31.8 11.2 32.7 19.5 C30 15.8 19.2 15.6 15.3 19.5 Z" fill="#22252D" />
          {/* Subtle executive glasses */}
          <rect x="17.8" y="19.5" width="5.2" height="3.2" rx="1" fill="none" stroke="#374151" strokeWidth="1.2" />
          <rect x="25" y="19.5" width="5.2" height="3.2" rx="1" fill="none" stroke="#374151" strokeWidth="1.2" />
          <line x1="23" y1="21" x2="25" y2="21" stroke="#374151" strokeWidth="1.1" />
          <circle cx="20.4" cy="21.1" r="1.1" fill="#1E2538" />
          <circle cx="27.6" cy="21.1" r="1.1" fill="#1E2538" />
        </svg>
      </div>
    );
  }

  if (kind === 'cashier') {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#E0B354]/70 bg-[#2C3349] shadow-inner">
        <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
          {/* Warm merchant tunic */}
          <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#9E6234" />
          <path d="M17 31 L24 39 L31 31" fill="#EFE4CE" />
          <circle cx="24" cy="40.5" r="2.2" fill="#E0B354" />
          {/* Bald friendly elder head */}
          <circle cx="24" cy="20.5" r="8.6" fill="#F1C8A2" />
          {/* Side grey hair tufts */}
          <ellipse cx="15.7" cy="20" rx="1.6" ry="3" fill="#CBD5E1" />
          <ellipse cx="32.3" cy="20" rx="1.6" ry="3" fill="#CBD5E1" />
          {/* Soft grey beard */}
          <path d="M16.5 23.5 C17 30.5 31 30.5 31.5 23.5 C28.5 26 19.5 26 16.5 23.5 Z" fill="#D7DEE8" />
          <circle cx="20.6" cy="20.2" r="1.2" fill="#1E2538" />
          <circle cx="27.4" cy="20.2" r="1.2" fill="#1E2538" />
        </svg>
      </div>
    );
  }

  // Delivery worker (green shirt + brown leather suspenders)
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-[#2EB872]/65 bg-[#20333B] shadow-inner">
      <svg viewBox="0 0 48 48" className="h-11 w-11" aria-hidden="true">
        {/* Soft forest green work shirt */}
        <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#2E8B57" />
        {/* Leather suspenders */}
        <rect x="16.5" y="31.5" width="3.2" height="14.5" rx="1" fill="#6F4629" />
        <rect x="28.3" y="31.5" width="3.2" height="14.5" rx="1" fill="#6F4629" />
        <circle cx="18.1" cy="39" r="1.1" fill="#E0B354" />
        <circle cx="29.9" cy="39" r="1.1" fill="#E0B354" />
        {/* Head & warm brown hair */}
        <circle cx="24" cy="21" r="8.5" fill="#F0C7A0" />
        <path d="M15.2 20 C15.8 11.5 32.2 11.5 32.8 20 C29.5 16.2 18.5 16.2 15.2 20 Z" fill="#5A3921" />
        <circle cx="20.6" cy="21" r="1.2" fill="#1E2538" />
        <circle cx="27.4" cy="21" r="1.2" fill="#1E2538" />
      </svg>
    </div>
  );
};

const TwoSlotBar: React.FC<{
  level: number;
  tone: 'speed' | 'carry';
  secondSlotLocked?: boolean;
}> = ({ level, tone, secondSlotLocked = false }) => {
  const fillClass =
    tone === 'speed'
      ? 'bg-gradient-to-b from-[#7CB5E8] to-[#4E8BC4]'
      : 'bg-gradient-to-b from-[#4CD18E] to-[#2EB872]';

  return (
    <div className="grid grid-cols-2 gap-1.5">
      {[1, 2].map((slot) => {
        const filled = slot <= level;
        const locked = slot === 2 && !filled && secondSlotLocked;
        return (
          <div
            key={slot}
            className={`flex h-3 items-center justify-center rounded-full border transition-all duration-200 ${
              filled
                ? `${fillClass} border-[#F5EFE2]/35`
                : locked
                  ? 'border-[#E0B354]/45 bg-[#211E27]'
                  : 'border-[#333E5A] bg-[#121725]'
            }`}
          >
            {locked && <Lock className="h-2.5 w-2.5 text-[#E0B354]" />}
          </div>
        );
      })}
    </div>
  );
};

export const HrRoomModal: React.FC<HrRoomModalProps> = ({
  hud,
  onClose,
  onBuildPad,
  onHireEmployee,
  onUpgradeEmployee,
  onSelectEmployee,
}) => {
  const [selectedEmpId, setSelectedEmpId] = useState<EmployeeId>(1);
  const tycoon = hud.tycoon;
  if (!tycoon) return null;

  const handleSelect = (empId: EmployeeId) => {
    setSelectedEmpId(empId);
    onSelectEmployee?.(empId);
  };

  // If HR Room pad is not yet built, show calm focused unlock card
  if (!tycoon.builtPads.hr_room) {
    const hrPadCheck = canBuildTycoonPad(hud, tycoon, 'hr_room');
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E121F]/80 p-4"
        dir="rtl"
      >
        <div className="relative w-full max-w-md rounded-[28px] border-[3px] border-[#E0B354] bg-gradient-to-b from-[#252E44] via-[#1E2538] to-[#171D2D] p-6 text-center text-[#F5EFE2] shadow-[0_20px_48px_rgba(8,11,19,0.8)]">
          <button
            type="button"
            onClick={onClose}
            data-testid="tycoon-modal-close"
            aria-label="إغلاق"
            className="absolute top-3.5 left-3.5 flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#E0B354]/45 border-b-4 border-b-[#111623] bg-[#283148] text-[#F5EFE2] transition hover:bg-[#3A2832] active:translate-y-0.5"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-[#E0B354]/70 bg-[#E0B354]/15 text-[#E0B354]">
            <Users className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-black text-[#F5EFE2]">غرفة الموظفين</h2>
          <p className="mt-1.5 text-xs font-bold text-[#B8C2D8]">
            افتح ثكنة الطاقم لتوظيف الكاشير وعمال التوصيل وأمين الخزينة
          </p>

          <button
            type="button"
            data-testid="unlock-hr-room-btn"
            disabled={!hrPadCheck.ok}
            onClick={() => onBuildPad('hr_room')}
            className={`mt-5 flex w-full items-center justify-center gap-2.5 rounded-2xl py-3.5 text-base font-black transition-all duration-100 ${
              hrPadCheck.ok
                ? 'border-2 border-[#96E2BA]/70 border-b-[5px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-0.5'
                : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#262E44] text-[#98A4BE]'
            }`}
          >
            <span>فتح غرفة الموظفين</span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#F5EFE2]">
              <span dir="ltr">{TYCOON_BUILD_PADS.hr_room.cost.toLocaleString('en-US')}</span>
              <GoldCoinSvg className="h-4 w-4" />
            </span>
          </button>
        </div>
      </div>
    );
  }

  const hiredCount = EMPLOYEE_IDS.filter((id) => tycoon.employees[id]?.hired).length;
  const selectedMeta = EMPLOYEE_META[selectedEmpId];
  const selectedState = tycoon.employees[selectedEmpId];

  return (
    <div
      data-testid="hr-room-split-screen"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden text-[#F5EFE2]"
      dir="rtl"
    >
      {/* ===================== TOP 40%: LIVE 3D BARRACKS STAGE WINDOW ===================== */}
      <div className="pointer-events-none relative flex h-[40vh] w-full flex-col justify-between p-3 sm:p-4">
        {/* Compact Top Header Strip */}
        <div className="pointer-events-auto mx-auto flex w-full max-w-5xl items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#E0B354]/65 bg-[#1E2538]/92 px-3 py-1.5 shadow-[0_6px_18px_rgba(8,11,19,0.55)]">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E0B354]/20 text-[#E0B354]">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-black leading-tight text-[#F5EFE2] sm:text-base">
                غرفة الموظفين
              </h2>
              <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#B8C2D8]">
                <span>الطاقم</span>
                <span dir="ltr" className="tabular-nums text-[#E0B354]">
                  {hiredCount} / {EMPLOYEE_IDS.length}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Gold Balance Pill */}
            <div className="flex items-center gap-1.5 rounded-2xl border-2 border-[#E0B354]/55 bg-[#1E2538]/92 px-3 py-1.5 shadow-[0_6px_18px_rgba(8,11,19,0.55)]">
              <GoldCoinSvg className="h-4 w-4" />
              <span dir="ltr" className="text-sm font-black tabular-nums text-[#F5EFE2]">
                {Math.round(hud.gold).toLocaleString('en-US')}
              </span>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              data-testid="tycoon-modal-close"
              aria-label="إغلاق"
              className="flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#E0B354]/60 border-b-4 border-b-[#101421] bg-[#252E44] text-[#F5EFE2] shadow-md transition hover:border-[#D97474] hover:bg-[#3A2832] active:translate-y-0.5"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Bottom-Center Spotlight Nameplate Overlay */}
        <div className="mx-auto flex items-center gap-2 rounded-2xl border border-[#E0B354]/55 bg-[#1E2538]/92 px-3.5 py-1 shadow-[0_4px_14px_rgba(8,11,19,0.5)]">
          <Sparkles className="h-3.5 w-3.5 text-[#E0B354]" />
          <span className="text-xs font-black text-[#F5EFE2]">{selectedMeta.name}</span>
          <span className="text-[#69748F]">•</span>
          <span className="text-[11px] font-bold text-[#E0B354]">{selectedMeta.role}</span>
          {selectedState?.hired && (
            <span className="rounded-lg bg-[#2EB872]/20 px-1.5 py-0.5 text-[10px] font-black text-[#6EE0A4]">
              م.{1 + Math.min(2, Math.floor(((selectedState.speedLevel ?? 0) + (selectedState.carryLevel ?? 0)) / 2))}
            </span>
          )}
        </div>
      </div>

      {/* ===================== BOTTOM 60%: CALM CREW CONTROL DECK ===================== */}
      <div className="flex h-[60vh] w-full flex-col border-t-[3px] border-[#E0B354] bg-[#171D2D] shadow-[0_-12px_32px_rgba(8,11,19,0.7)]">
        <div className="flex-1 overflow-y-auto px-3 py-3.5 sm:px-5 sm:py-4">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {EMPLOYEE_IDS.map((empId) => {
              const def = EMPLOYEE_HIRE_TABLE[empId];
              const meta = EMPLOYEE_META[empId];
              const empState = tycoon.employees[empId] ?? {
                hired: false,
                level: 0,
                speedLevel: 0,
                carryLevel: 0,
              };
              const isHired = empState.hired;
              const isPadUnlocked = !def.requiredPad || Boolean(tycoon.builtPads[def.requiredPad]);
              const isLevelUnlocked = tycoon.playerLevel >= def.unlockLevel && isPadUnlocked;
              const hireCheck = canHireEmployee(hud, tycoon, empId);
              const speedCheck = canUpgradeEmployee(hud, tycoon, empId, 'speed');
              const carryCheck = canUpgradeEmployee(hud, tycoon, empId, 'carry');
              const dualStats = getEmployeeDualStats(empId, empState);
              const isSelected = selectedEmpId === empId;
              const isTreasurer = empId === 6;
              const isArmyCashier = empId === 7;

              const treasurerCur = isTreasurer
                ? getTreasurerCollectionStats(dualStats.carryLevel)
                : null;
              const treasurerNext =
                isTreasurer && dualStats.carryLevel < 2
                  ? getTreasurerCollectionStats((dualStats.carryLevel + 1) as EmployeeUpgradeLevel)
                  : null;

              const speedSlot2Locked =
                dualStats.speedLevel < 2 && tycoon.playerLevel < 45;

              const cardState = isHired
                ? 'hired'
                : isLevelUnlocked
                  ? 'available'
                  : 'locked';

              return (
                <div
                  key={empId}
                  data-testid={`hr-card-employee-${empId}`}
                  data-card-state={cardState}
                  onClick={() => handleSelect(empId)}
                  className={`relative flex cursor-pointer flex-col justify-between rounded-[22px] border-2 p-3 transition-all duration-150 ${
                    isSelected
                      ? 'border-[#E0B354] bg-[#242D45] shadow-[0_8px_22px_rgba(224,179,84,0.18)]'
                      : isHired
                        ? 'border-[#384360] bg-[#1E2538] hover:border-[#E0B354]/60'
                        : isLevelUnlocked
                          ? 'border-[#2EB872]/55 bg-[#1B2B34] hover:border-[#2EB872]'
                          : 'border-[#2B3349] bg-[#181E2E]/95 opacity-85 hover:border-[#465170]'
                  }`}
                >
                  {/* Card Header: Portrait + Name + Role Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <EmployeePortrait
                        kind={meta.portraitKind}
                        locked={!isHired && !isLevelUnlocked}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-black text-[#F5EFE2]">
                          {meta.name}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <span
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-black ${meta.badgeTone}`}
                          >
                            {meta.role}
                          </span>
                          {isHired && (
                            <span className="rounded-lg bg-[#2EB872]/18 px-1.5 py-0.5 text-[10px] font-black text-[#6EE0A4]">
                              نشط
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isHired && !isLevelUnlocked && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E0B354]/35 bg-[#141928] px-2 py-1 text-[11px] font-black text-[#E0B354]">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>
                          {!isPadUnlocked
                            ? def.requiredPad === 'hall_2_expansion'
                              ? 'توسعة المتجر'
                              : 'إمداد الجيش'
                            : `لفل ${def.unlockLevel}`}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Body: Hired Dual Bars OR Hire CTA OR Level Lock */}
                  {isHired ? (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {/* Bar 1: Speed (2 Upgrades, Lv.2 locked until Level 45) */}
                      <div
                        data-testid={`employee-${empId}-speed-track`}
                        className="flex flex-col justify-between rounded-2xl border border-[#35405E] bg-[#141928] p-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="flex items-center gap-1 text-[11px] font-black text-[#8EC2F0]">
                              <Gauge className="h-3.5 w-3.5" />
                              السرعة
                            </span>
                            <span
                              data-testid={`employee-${empId}-speed-level`}
                              dir="ltr"
                              className="text-[10px] font-black tabular-nums text-[#B8C6DF]"
                            >
                              {dualStats.speedLevel}/2
                            </span>
                          </div>
                          <div className="mt-1.5">
                            <TwoSlotBar
                              level={dualStats.speedLevel}
                              tone="speed"
                              secondSlotLocked={speedSlot2Locked}
                            />
                          </div>
                          <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-black tabular-nums">
                            <span dir="ltr" className="text-[#F5EFE2]">
                              {dualStats.speed.toFixed(2)}x
                            </span>
                            {dualStats.nextSpeed !== null && (
                              <>
                                <ArrowLeft className="h-3 w-3 text-[#7CB5E8]" />
                                <span dir="ltr" className="text-[#8EC2F0]">
                                  {dualStats.nextSpeed.toFixed(2)}x
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`upgrade-employee-${empId}-speed`}
                          disabled={!speedCheck.ok}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(empId);
                            onUpgradeEmployee(empId, 'speed');
                          }}
                          className={`mt-2 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-black transition-all duration-100 ${
                            dualStats.speedLevel >= 2
                              ? 'cursor-default border border-[#E0B354]/55 border-b-[3px] border-b-[#8E6A22] bg-[#E0B354]/20 text-[#E8C87A]'
                              : speedCheck.ok
                                ? 'border border-[#96E2BA]/70 border-b-[3px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-0.5'
                                : 'cursor-not-allowed border border-[#3C4766] border-b-[3px] border-b-[#101421] bg-[#232B40] text-[#B8C2D8]'
                          }`}
                        >
                          {dualStats.speedLevel >= 2 ? (
                            <span className="inline-flex items-center gap-0.5">
                              مكتمل
                              <Star className="h-3 w-3 fill-[#E8C87A] text-[#E8C87A]" />
                            </span>
                          ) : speedCheck.reason === 'level_locked' ? (
                            <>
                              <Lock className="h-3 w-3 text-[#E0B354]" />
                              <span>لفل {speedCheck.requiredPlayerLevel}</span>
                            </>
                          ) : (
                            <>
                              <span dir="ltr" className="tabular-nums">
                                {(speedCheck.cost ?? 0).toLocaleString('en-US')}
                              </span>
                              <GoldCoinSvg className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>

                      {/* Bar 2: Carry Capacity (Emp 1..5) OR Collection Efficiency (Emp 6 Treasurer) */}
                      <div
                        data-testid={`employee-${empId}-carry-track`}
                        className="flex flex-col justify-between rounded-2xl border border-[#35405E] bg-[#141928] p-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="flex items-center gap-1 text-[11px] font-black text-[#6EE0A4]">
                              {isTreasurer ? (
                                <Coins className="h-3.5 w-3.5 text-[#E0B354]" />
                              ) : (
                                <Package className="h-3.5 w-3.5" />
                              )}
                              {isTreasurer
                                ? 'كفاءة الجمع'
                                : isArmyCashier
                                  ? 'كفاءة التسليم'
                                  : 'السعة'}
                            </span>
                            <span
                              data-testid={`employee-${empId}-carry-level`}
                              dir="ltr"
                              className="text-[10px] font-black tabular-nums text-[#B8C6DF]"
                            >
                              {dualStats.carryLevel}/2
                            </span>
                          </div>
                          <div className="mt-1.5">
                            <TwoSlotBar level={dualStats.carryLevel} tone="carry" />
                          </div>
                          <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-black tabular-nums">
                            {isTreasurer && treasurerCur ? (
                              <>
                                <span className="inline-flex items-baseline gap-0.5 text-[#F5EFE2]">
                                  <span dir="ltr">{treasurerCur.pickupRadius.toFixed(1)}</span>
                                  <span>م</span>
                                </span>
                                {treasurerNext && (
                                  <>
                                    <ArrowLeft className="h-3 w-3 text-[#2EB872]" />
                                    <span className="inline-flex items-baseline gap-0.5 text-[#6EE0A4]">
                                      <span dir="ltr">{treasurerNext.pickupRadius.toFixed(1)}</span>
                                      <span>م</span>
                                    </span>
                                  </>
                                )}
                              </>
                            ) : isArmyCashier ? (
                              <>
                                <span dir="ltr" className="text-[#F5EFE2]">
                                  {1 + dualStats.carryLevel}x
                                </span>
                                {dualStats.carryLevel < 2 && (
                                  <>
                                    <ArrowLeft className="h-3 w-3 text-[#2EB872]" />
                                    <span dir="ltr" className="text-[#6EE0A4]">
                                      {2 + dualStats.carryLevel}x
                                    </span>
                                  </>
                                )}
                              </>
                            ) : (
                              <>
                                <span dir="ltr" className="text-[#F5EFE2]">
                                  {dualStats.carry}
                                </span>
                                {dualStats.nextCarry !== null && (
                                  <>
                                    <ArrowLeft className="h-3 w-3 text-[#2EB872]" />
                                    <span dir="ltr" className="text-[#6EE0A4]">
                                      {dualStats.nextCarry}
                                    </span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          data-testid={`upgrade-employee-${empId}-carry`}
                          disabled={!carryCheck.ok}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(empId);
                            onUpgradeEmployee(empId, 'carry');
                          }}
                          className={`mt-2 flex w-full items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] font-black transition-all duration-100 ${
                            dualStats.carryLevel >= 2
                              ? 'cursor-default border border-[#E0B354]/55 border-b-[3px] border-b-[#8E6A22] bg-[#E0B354]/20 text-[#E8C87A]'
                              : carryCheck.ok
                                ? 'border border-[#96E2BA]/70 border-b-[3px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-0.5'
                                : 'cursor-not-allowed border border-[#3C4766] border-b-[3px] border-b-[#101421] bg-[#232B40] text-[#B8C2D8]'
                          }`}
                        >
                          {dualStats.carryLevel >= 2 ? (
                            <span className="inline-flex items-center gap-0.5">
                              مكتمل
                              <Star className="h-3 w-3 fill-[#E8C87A] text-[#E8C87A]" />
                            </span>
                          ) : (
                            <>
                              <span dir="ltr" className="tabular-nums">
                                {(carryCheck.cost ?? 0).toLocaleString('en-US')}
                              </span>
                              <GoldCoinSvg className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ) : isLevelUnlocked ? (
                    <div className="mt-3 space-y-2">
                      {/* Preview of the 2 tracks before hiring */}
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-[#B8C6DF]">
                        <div className="flex items-center justify-between rounded-xl border border-[#2F3E52] bg-[#141C2B] px-2.5 py-1.5">
                          <span>السرعة</span>
                          <span dir="ltr" className="font-black text-[#8EC2F0]">
                            1.00x
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-[#2F3E52] bg-[#141C2B] px-2.5 py-1.5">
                          <span>
                            {isTreasurer
                              ? 'نطاق الجمع'
                              : isArmyCashier
                                ? 'التسليم'
                                : 'السعة'}
                          </span>
                          {isTreasurer ? (
                            <span className="inline-flex items-baseline gap-0.5 font-black text-[#6EE0A4]">
                              <span dir="ltr">1.5</span>
                              <span>م</span>
                            </span>
                          ) : isArmyCashier ? (
                            <span dir="ltr" className="font-black text-[#6EE0A4]">
                              1x
                            </span>
                          ) : (
                            <span dir="ltr" className="font-black text-[#6EE0A4]">
                              {dualStats.carry}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        data-testid={`hire-employee-${empId}`}
                        disabled={!hireCheck.ok}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelect(empId);
                          onHireEmployee(empId);
                        }}
                        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-black transition-all duration-100 ${
                          hireCheck.ok
                            ? 'border-2 border-[#96E2BA]/75 border-b-[4px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-0.5'
                            : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[4px] border-b-[#101421] bg-[#232B40] text-[#98A4BE]'
                        }`}
                      >
                        <UserCheck className="h-4 w-4" />
                        <span>{hireCheck.ok ? 'توظيف' : 'ذهب غير كافٍ'}</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2 py-0.5 text-xs font-black tabular-nums text-[#F5EFE2]">
                          <span dir="ltr">{def.hireCost.toLocaleString('en-US')}</span>
                          <GoldCoinSvg className="h-3.5 w-3.5" />
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#2F374E] bg-[#131826] px-3 py-2.5 text-xs font-black text-[#95A1BC]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#E0B354]" />
                        <span>
                          {!isPadUnlocked
                            ? def.requiredPad === 'hall_2_expansion'
                              ? 'يُفتح بعد توسعة المتجر'
                              : 'يُفتح بعد فتح إمداد الجيش'
                            : `يُفتح عند لفل ${def.unlockLevel}`}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums text-[#E0B354]">
                        <span dir="ltr">{def.hireCost.toLocaleString('en-US')}</span>
                        <GoldCoinSvg className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
