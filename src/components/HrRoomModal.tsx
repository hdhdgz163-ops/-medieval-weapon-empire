import React, { useState } from 'react';
import {
  Coins,
  Gauge,
  Lock,
  Package,
  Sparkles,
  Star,
  UserCheck,
  Users,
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
import {
  ArcadeCoin,
  ArcadePopup,
  ArcadeProgressBar,
  BuyButton,
  CloseButton,
  formatCompact,
  GoldChip,
  IconTile,
} from './ArcadeUI';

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
    pillClass: string;
    portraitKind: 'cashier' | 'worker' | 'treasurer' | 'armyCashier';
  }
> = {
  1: {
    name: 'الكاشير #1',
    role: 'محاسب',
    pillClass: 'bg-[#fff2cc] text-[#9a5c00]',
    portraitKind: 'cashier',
  },
  2: {
    name: 'موظف التوصيل #1',
    role: 'توصيل',
    pillClass: 'bg-[#e3f9dc] text-[#237a1f]',
    portraitKind: 'worker',
  },
  3: {
    name: 'موظف التوصيل #2',
    role: 'توصيل',
    pillClass: 'bg-[#e3f9dc] text-[#237a1f]',
    portraitKind: 'worker',
  },
  4: {
    name: 'موظف التوصيل #3',
    role: 'توصيل',
    pillClass: 'bg-[#e3f9dc] text-[#237a1f]',
    portraitKind: 'worker',
  },
  5: {
    name: 'موظف التوصيل #4',
    role: 'توصيل',
    pillClass: 'bg-[#e3f9dc] text-[#237a1f]',
    portraitKind: 'worker',
  },
  6: {
    name: 'أمين الخزينة',
    role: 'جامع الذهب',
    pillClass: 'bg-[#ffe8e6] text-[#951f16]',
    portraitKind: 'treasurer',
  },
  7: {
    name: 'كاشير نافذة الجيش',
    role: 'إمداد الجيش',
    pillClass: 'bg-[#f3e8ff] text-[#5b21b6]',
    portraitKind: 'armyCashier',
  },
  8: {
    name: 'الكاشير #2',
    role: 'محاسب القاعة 2',
    pillClass: 'bg-[#fff2cc] text-[#9a5c00]',
    portraitKind: 'cashier',
  },
};

const EmployeePortrait: React.FC<{
  kind: 'cashier' | 'worker' | 'treasurer' | 'armyCashier';
  locked?: boolean;
}> = ({ kind, locked = false }) => {
  if (locked) {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] border-2 border-[#d8c7a4] bg-[#efe4cc] text-[#8a7f6b]">
        <Lock className="h-4 w-4" strokeWidth={2.8} />
      </div>
    );
  }

  if (kind === 'armyCashier') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border-2 border-[#951f16] bg-gradient-to-b from-[#ff9e94] to-[#e05246] shadow-[0_2px_0_#951f16]">
        <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
          <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#8B1E2D" />
          <line x1="15" y1="32" x2="31" y2="46" stroke="#ffd34d" strokeWidth="3" />
          <circle cx="24" cy="22" r="8.2" fill="#F6D0AC" />
          <path d="M14 17.5 L34 17.5 L32 11.5 L16 11.5 Z" fill="#8B1E2D" />
          <rect x="14" y="16.5" width="20" height="2.4" rx="1" fill="#ffd34d" />
          <circle cx="20.6" cy="22.4" r="1.3" fill="#1d2747" />
          <circle cx="27.4" cy="22.4" r="1.3" fill="#1d2747" />
        </svg>
      </div>
    );
  }

  if (kind === 'treasurer') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border-2 border-[#4a2896] bg-gradient-to-b from-[#d1b3ff] to-[#8d61e6] shadow-[0_2px_0_#4a2896]">
        <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
          <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#1d2747" />
          <polygon points="19,31 29,31 24,41" fill="#ffffff" />
          <polygon points="22.4,32 25.6,32 26.2,43 24,45.5 21.8,43" fill="#e2392d" />
          <circle cx="24" cy="21" r="8.5" fill="#F6D0AC" />
          <path d="M15.3 19.5 C15.8 11.8 31.8 11.2 32.7 19.5 C30 15.8 19.2 15.6 15.3 19.5 Z" fill="#22252D" />
          <rect x="17.8" y="19.5" width="5.2" height="3.2" rx="1" fill="none" stroke="#1d2747" strokeWidth="1.3" />
          <rect x="25" y="19.5" width="5.2" height="3.2" rx="1" fill="none" stroke="#1d2747" strokeWidth="1.3" />
          <circle cx="20.4" cy="21.1" r="1.2" fill="#1d2747" />
          <circle cx="27.6" cy="21.1" r="1.2" fill="#1d2747" />
        </svg>
      </div>
    );
  }

  if (kind === 'cashier') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border-2 border-[#a14f00] bg-gradient-to-b from-[#ffe082] to-[#f49d1a] shadow-[0_2px_0_#a14f00]">
        <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
          <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#9E6234" />
          <path d="M17 31 L24 39 L31 31" fill="#fff8ea" />
          <circle cx="24" cy="20.5" r="8.6" fill="#F6D0AC" />
          <ellipse cx="15.7" cy="20" rx="1.6" ry="3" fill="#e2e8f0" />
          <ellipse cx="32.3" cy="20" rx="1.6" ry="3" fill="#e2e8f0" />
          <path d="M16.5 23.5 C17 30.5 31 30.5 31.5 23.5 C28.5 26 19.5 26 16.5 23.5 Z" fill="#e2e8f0" />
          <circle cx="20.6" cy="20.2" r="1.3" fill="#1d2747" />
          <circle cx="27.4" cy="20.2" r="1.3" fill="#1d2747" />
        </svg>
      </div>
    );
  }

  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[11px] border-2 border-[#237a1f] bg-gradient-to-b from-[#9af272] to-[#4bc43e] shadow-[0_2px_0_#237a1f]">
      <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
        <path d="M9 46 C9 34 15 31 24 31 C33 31 39 34 39 46 Z" fill="#2f73e6" />
        <rect x="16.5" y="31.5" width="3.2" height="14.5" rx="1" fill="#8a4f1f" />
        <rect x="28.3" y="31.5" width="3.2" height="14.5" rx="1" fill="#8a4f1f" />
        <circle cx="24" cy="21" r="8.5" fill="#F6D0AC" />
        <path d="M15.2 20 C15.8 11.5 32.2 11.5 32.8 20 C29.5 16.2 18.5 16.2 15.2 20 Z" fill="#5A3921" />
        <circle cx="20.6" cy="21" r="1.3" fill="#1d2747" />
        <circle cx="27.4" cy="21" r="1.3" fill="#1d2747" />
      </svg>
    </div>
  );
};

const MiniTwoPips: React.FC<{
  level: number;
  tone: 'blue' | 'green';
}> = ({ level, tone }) => {
  const fill =
    tone === 'blue'
      ? 'bg-gradient-to-b from-[#6cb6ff] to-[#2f73e6] border-[#1a4596]'
      : 'bg-gradient-to-b from-[#8ef060] to-[#3fbb33] border-[#237a1f]';

  return (
    <div className="flex items-center gap-0.5" dir="ltr">
      {[1, 2].map((slot) => {
        const filled = slot <= level;
        return (
          <span
            key={slot}
            className={`h-[7px] w-[14px] rounded-full border-[1.5px] ${
              filled ? fill : 'border-[#d8c7a4] bg-[#efe4cc]'
            }`}
          />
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

  // If HR Room pad is not yet built, show compact Pizza-Ready unlock bottom card
  if (!tycoon.builtPads.hr_room) {
    const hrPadCheck = canBuildTycoonPad(hud, tycoon, 'hr_room');
    return (
      <ArcadePopup
        title="غرفة الموظفين"
        tone="purple"
        icon={<Users className="h-4 w-4" strokeWidth={2.8} />}
        gold={hud.gold}
        onClose={onClose}
        variant="card"
        maxWidth="max-w-[340px]"
      >
        <div className="arow flex flex-col items-center gap-2 rounded-[16px] p-3 text-center">
          <IconTile tone="purple" size="lg">
            <Users className="h-7 w-7" strokeWidth={2.6} />
          </IconTile>
          <p className="font-game text-[12px] font-bold leading-snug text-[#5b627a]">
            افتح مكتب الطاقم لتوظيف الكاشير وموظفي التوصيل وأمين الخزينة تلقائياً
          </p>
          <BuyButton
            wide
            testId="unlock-hr-room-btn"
            state={hrPadCheck.ok ? 'ok' : 'no_gold'}
            label="فتح المكتب"
            cost={TYCOON_BUILD_PADS.hr_room.cost}
            onClick={() => onBuildPad('hr_room')}
          />
        </div>
      </ArcadePopup>
    );
  }

  const hiredCount = EMPLOYEE_IDS.filter((id) => tycoon.employees[id]?.hired).length;
  const selectedMeta = EMPLOYEE_META[selectedEmpId];
  const selectedState = tycoon.employees[selectedEmpId];

  return (
    <div
      data-testid="hr-room-split-screen"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden font-game"
      dir="rtl"
    >
      {/* ===================== TOP 46%: LIVE 3D BARRACKS STAGE WINDOW ===================== */}
      <div className="pointer-events-none relative flex h-[46vh] w-full flex-col justify-between p-2 sm:p-3">
        {/* Compact Arcade Top Header */}
        <div className="pointer-events-auto mx-auto flex w-full max-w-[740px] items-center justify-between gap-2">
          <div
            className="abtn abtn-purple pointer-events-none !cursor-default h-9 !rounded-[13px] !border-[2.5px] px-3"
            style={{ borderColor: '#1d2747', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.4), 0 3px 0 #1d2747' }}
          >
            <Users className="h-4 w-4 text-white drop-shadow-[0_1px_0_#4a2896]" strokeWidth={2.8} />
            <h2 className="txt-stroke-sm stroke-purple text-[15px] font-extrabold leading-none">
              الموظفين
            </h2>
            <span
              dir="ltr"
              className="rounded-full bg-[#1d2747]/45 px-1.5 py-0.5 text-[10.5px] font-extrabold text-white tabular-nums"
            >
              {hiredCount}/{EMPLOYEE_IDS.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <GoldChip gold={hud.gold} />
            <CloseButton onClose={onClose} className="relative" />
          </div>
        </div>

        {/* Bottom-Center Compact White Spotlight Tag */}
        <div className="mx-auto flex items-center gap-1.5 rounded-full border-2 border-[#1d2747] bg-white/95 px-2.5 py-0.5 shadow-[0_2.5px_0_#1d2747]">
          <Sparkles className="h-3 w-3 text-[#f48a12]" strokeWidth={2.8} />
          <span className="text-[11.5px] font-extrabold text-[#26304d]">{selectedMeta.name}</span>
          <span className={`rounded-full px-1.5 py-[1px] text-[10px] font-extrabold ${selectedMeta.pillClass}`}>
            {selectedMeta.role}
          </span>
          {selectedState?.hired && (
            <span className="rounded-full bg-[#3fbb33] px-1.5 py-[1px] text-[10px] font-extrabold text-white">
              م.{1 + Math.min(2, Math.floor(((selectedState.speedLevel ?? 0) + (selectedState.carryLevel ?? 0)) / 2))}
            </span>
          )}
        </div>
      </div>

      {/* ===================== BOTTOM 54%: COMPACT CREAM ARCADE CREW SHEET ===================== */}
      <div className="flex h-[54vh] w-full justify-center px-2 sm:px-3">
        <div className="apanel-sheet anim-sheet-in flex h-full w-full max-w-[740px] flex-col rounded-t-[22px] border-b-0 px-2 pt-2.5 pb-2 sm:px-3">
          <div className="no-scrollbar flex-1 overflow-y-auto px-0.5 pb-1.5">
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {EMPLOYEE_IDS.map((empId) => {
                const def = EMPLOYEE_HIRE_TABLE[empId];
                const meta = EMPLOYEE_META[empId];
                const empState = tycoon.employees[empId] ?? {
                  hired: false,
                  upgrades: 0,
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
                const isCashier = empId === 1 || empId === 8;
                const isTreasurer = empId === 6;
                const isArmyCashier = empId === 7;

                const treasurerCur = isTreasurer
                  ? getTreasurerCollectionStats(dualStats.carryLevel)
                  : null;
                const treasurerNext =
                  isTreasurer && dualStats.carryLevel < 2
                    ? getTreasurerCollectionStats((dualStats.carryLevel + 1) as EmployeeUpgradeLevel)
                    : null;

                const cardState = isHired ? 'hired' : isLevelUnlocked ? 'available' : 'locked';
                const realSpeedProgress = isCashier
                  ? dualStats.checkoutProgress01
                  : dualStats.speedProgress01;
                const carryProgress = (dualStats.carryLevel + 1) / 3;

                return (
                  <div
                    key={empId}
                    data-testid={`hr-card-employee-${empId}`}
                    data-card-state={cardState}
                    onClick={() => handleSelect(empId)}
                    className={`arow cursor-pointer rounded-[15px] p-1.5 transition ${
                      isSelected
                        ? 'arow-selected'
                        : !isHired && !isLevelUnlocked
                          ? 'opacity-80'
                          : 'hover:border-[#b9945a]'
                    }`}
                  >
                    {/* Header: Portrait + Name + Role */}
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <EmployeePortrait
                          kind={meta.portraitKind}
                          locked={!isHired && !isLevelUnlocked}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[12.5px] font-extrabold leading-tight text-[#26304d]">
                            {meta.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1">
                            <span className={`rounded-md px-1.5 py-[1px] text-[9.5px] font-extrabold ${meta.pillClass}`}>
                              {meta.role}
                            </span>
                            {isHired && (
                              <span className="rounded-md bg-[#e3f9dc] px-1.5 py-[1px] text-[9.5px] font-extrabold text-[#237a1f]">
                                نشط
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {!isHired && !isLevelUnlocked && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f4ead6] px-2 py-0.5 text-[10px] font-extrabold text-[#8a6120]">
                          <Lock className="h-3 w-3 shrink-0" />
                          <span>
                            {!isPadUnlocked
                              ? def.requiredPad === 'hall_2_expansion'
                                ? 'القاعة 2'
                                : 'إمداد الجيش'
                              : `م.${def.unlockLevel}`}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* Body: Compact Inline Upgrade Rows OR Hire Button OR Lock Strip */}
                    {isHired ? (
                      <div className="mt-1.5 space-y-1">
                        {/* Real Speed Compact Row */}
                        <div
                          data-testid={`employee-${empId}-speed-track`}
                          className="flex items-center justify-between gap-1.5 rounded-[11px] bg-[#f7f0e2] px-2 py-1"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <Gauge className="h-3 w-3 shrink-0 text-[#2f73e6]" strokeWidth={2.8} />
                              <span className="text-[10.5px] font-extrabold text-[#26304d]">
                                {isCashier ? 'سرعة الدفع' : 'السرعة'}
                              </span>
                              <span
                                data-testid={`employee-${empId}-speed-level`}
                                dir="ltr"
                                className="text-[9.5px] font-extrabold text-[#6b728c] tabular-nums"
                              >
                                {dualStats.speedLevel}/2
                              </span>
                              <MiniTwoPips level={dualStats.speedLevel} tone="blue" />
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <ArcadeProgressBar value01={realSpeedProgress} tone="blue" className="max-w-[64px]" />
                              <div className="flex items-center gap-1 text-[10.5px] font-extrabold tabular-nums">
                                {isCashier ? (
                                  <>
                                    <span dir="ltr" className="text-[#26304d]">
                                      {dualStats.checkoutSeconds.toFixed(2)}ث
                                    </span>
                                    {dualStats.nextCheckoutSeconds !== null && (
                                      <>
                                        <span className="text-[#2f73e6]">◀</span>
                                        <span dir="ltr" className="text-[#2f73e6]">
                                          {dualStats.nextCheckoutSeconds.toFixed(2)}ث
                                        </span>
                                      </>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <span dir="ltr" className="text-[#26304d]">
                                      {dualStats.moveSpeed.toFixed(2)} م/ث
                                    </span>
                                    {dualStats.nextMoveSpeed !== null && (
                                      <>
                                        <span className="text-[#2f73e6]">◀</span>
                                        <span dir="ltr" className="text-[#2f73e6]">
                                          {dualStats.nextMoveSpeed.toFixed(2)}
                                        </span>
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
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
                            className={`abtn h-8 min-w-[74px] shrink-0 !rounded-[9px] !border-2 px-1.5 font-game ${
                              dualStats.speedLevel >= 2
                                ? 'abtn-gold pointer-events-none'
                                : speedCheck.ok
                                  ? 'abtn-green'
                                  : 'abtn-gray'
                            }`}
                          >
                            {dualStats.speedLevel >= 2 ? (
                              <>
                                <Star className="h-3 w-3 fill-white text-white" />
                                <span className="whitespace-nowrap txt-stroke-sm stroke-gold text-[10.5px] font-extrabold">أقصى</span>
                              </>
                            ) : (
                              <>
                                <ArcadeCoin className="h-3.5 w-3.5" />
                                <span
                                  dir="ltr"
                                  className={`whitespace-nowrap txt-stroke-sm ${speedCheck.ok ? 'stroke-green' : 'stroke-gray'} text-[11.5px] font-extrabold tabular-nums`}
                                >
                                  {formatCompact(speedCheck.cost ?? 0)}
                                </span>
                              </>
                            )}
                          </button>
                        </div>

                        {/* Carry / Collection Efficiency Compact Row */}
                        <div
                          data-testid={`employee-${empId}-carry-track`}
                          className="flex items-center justify-between gap-1.5 rounded-[11px] bg-[#f7f0e2] px-2 py-1"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              {isTreasurer ? (
                                <Coins className="h-3 w-3 shrink-0 text-[#c97a00]" strokeWidth={2.8} />
                              ) : (
                                <Package className="h-3 w-3 shrink-0 text-[#2f9e27]" strokeWidth={2.8} />
                              )}
                              <span className="text-[10.5px] font-extrabold text-[#26304d]">
                                {isTreasurer ? 'الجمع' : isArmyCashier ? 'التسليم' : 'السعة'}
                              </span>
                              <span
                                data-testid={`employee-${empId}-carry-level`}
                                dir="ltr"
                                className="text-[9.5px] font-extrabold text-[#6b728c] tabular-nums"
                              >
                                {dualStats.carryLevel}/2
                              </span>
                              <MiniTwoPips level={dualStats.carryLevel} tone="green" />
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <ArcadeProgressBar value01={carryProgress} tone="green" className="max-w-[64px]" />
                              <div className="flex items-center gap-1 text-[10.5px] font-extrabold tabular-nums">
                                {isTreasurer && treasurerCur ? (
                                  <>
                                    <span dir="ltr" className="text-[#26304d]">{treasurerCur.pickupRadius.toFixed(1)}م</span>
                                    {treasurerNext && (
                                      <>
                                        <span className="text-[#3fbb33]">◀</span>
                                        <span dir="ltr" className="text-[#237a1f]">{treasurerNext.pickupRadius.toFixed(1)}م</span>
                                      </>
                                    )}
                                  </>
                                ) : isArmyCashier ? (
                                  <>
                                    <span dir="ltr" className="text-[#26304d]">{1 + dualStats.carryLevel}x</span>
                                    {dualStats.carryLevel < 2 && (
                                      <>
                                        <span className="text-[#3fbb33]">◀</span>
                                        <span dir="ltr" className="text-[#237a1f]">{2 + dualStats.carryLevel}x</span>
                                      </>
                                    )}
                                  </>
                                ) : (
                                  <>
                                    <span dir="ltr" className="text-[#26304d]">{dualStats.carry}</span>
                                    {dualStats.nextCarry !== null && (
                                      <>
                                        <span className="text-[#3fbb33]">◀</span>
                                        <span dir="ltr" className="text-[#237a1f]">{dualStats.nextCarry}</span>
                                      </>
                                    )}
                                  </>
                                )}
                              </div>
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
                            className={`abtn h-8 min-w-[74px] shrink-0 !rounded-[9px] !border-2 px-1.5 font-game ${
                              dualStats.carryLevel >= 2
                                ? 'abtn-gold pointer-events-none'
                                : carryCheck.ok
                                  ? 'abtn-green'
                                  : 'abtn-gray'
                            }`}
                          >
                            {dualStats.carryLevel >= 2 ? (
                              <>
                                <Star className="h-3 w-3 fill-white text-white" />
                                <span className="whitespace-nowrap txt-stroke-sm stroke-gold text-[10.5px] font-extrabold">أقصى</span>
                              </>
                            ) : (
                              <>
                                <ArcadeCoin className="h-3.5 w-3.5" />
                                <span
                                  dir="ltr"
                                  className={`whitespace-nowrap txt-stroke-sm ${carryCheck.ok ? 'stroke-green' : 'stroke-gray'} text-[11.5px] font-extrabold tabular-nums`}
                                >
                                  {formatCompact(carryCheck.cost ?? 0)}
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ) : isLevelUnlocked ? (
                      <div className="mt-1.5 flex items-center justify-between gap-1.5 rounded-[11px] bg-[#f7f0e2] px-2 py-1">
                        <div className="flex flex-wrap items-center gap-1 text-[10.5px] font-extrabold text-[#5b627a]">
                          <span dir="ltr" className="rounded-md bg-white px-1.5 py-0.5 text-[#2f73e6] tabular-nums">
                            {isCashier
                              ? `${dualStats.checkoutSeconds.toFixed(2)}ث`
                              : `${dualStats.moveSpeed.toFixed(2)} م/ث`}
                          </span>
                          <span className="rounded-md bg-white px-1.5 py-0.5 text-[#237a1f]">
                            {isTreasurer ? '1.5م' : isArmyCashier ? '1x' : `سعة ${dualStats.carry}`}
                          </span>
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
                          className={`abtn h-8 min-w-[96px] shrink-0 !rounded-[10px] !border-2 px-2 font-game ${
                            hireCheck.ok ? 'abtn-green' : 'abtn-gray'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
                          <span className={`whitespace-nowrap txt-stroke-sm ${hireCheck.ok ? 'stroke-green' : 'stroke-gray'} text-[12px] font-extrabold`}>
                            توظيف
                          </span>
                          <ArcadeCoin className="h-3.5 w-3.5" />
                          <span
                            dir="ltr"
                            className={`whitespace-nowrap txt-stroke-sm ${hireCheck.ok ? 'stroke-green' : 'stroke-gray'} text-[11.5px] font-extrabold tabular-nums`}
                          >
                            {formatCompact(def.hireCost)}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="mt-1.5 flex items-center justify-between rounded-[11px] bg-[#f4ead6] px-2 py-1 text-[10.5px] font-extrabold text-[#7a6d52]">
                        <span className="inline-flex items-center gap-1">
                          <Lock className="h-3 w-3 text-[#c97a00]" />
                          <span>
                            {!isPadUnlocked
                              ? def.requiredPad === 'hall_2_expansion'
                                ? 'يُفتح بعد القاعة الثانية'
                                : 'يُفتح بعد إمداد الجيش'
                              : `يُفتح عند مستوى ${def.unlockLevel}`}
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums text-[#9a5c00]">
                          <ArcadeCoin className="h-3.5 w-3.5" />
                          <span dir="ltr">{formatCompact(def.hireCost)}</span>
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
    </div>
  );
};
