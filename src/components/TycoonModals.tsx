import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  Cog,
  Factory,
  Gauge,
  Layers,
  Lock,
  Package,
  Sparkles,
  Star,
  TrendingUp,
  X,
  Zap,
} from 'lucide-react';
import {
  canBuildTycoonPad,
  canClaimDailyLoginReward,
  canClaimStarterBonus,
  canUpgradeFactoryMechanical,
  canUpgradePlayerCarry,
  canUpgradePlayerSpeed,
  canUpgradeWeaponFactory,
  canUpgradeWeaponRack,
  EmployeeId,
  EmployeeUpgradeTrack,
  FactoryLevel,
  getBuiltFactoryWeaponIds,
  getEffectiveFactoryBufferCapacity,
  getFactoryLane2ProductionSeconds,
  getPlayerCarryCapacity,
  getPlayerSpeedMultiplier,
  getRackCapacityForWeapon,
  getWeaponFactoryInstance,
  getWeaponFactoryStats,
  getWeaponRackLevel,
  isPadVisibleForPurchase,
  TYCOON_BUILD_PADS,
  TYCOON_DAILY_LOGIN_REWARD,
  TYCOON_FIRST_LOGIN_BONUS,
  TYCOON_INITIAL_GOLD,
  TYCOON_PAD_ORDER,
  TycoonPadId,
} from '../game/tycoon';
import {
  getTycoonWeaponSellPrice,
  TycoonWeaponId,
  WEAPON_CATALOG,
} from '../game/weaponCatalog';
import {
  canUpgradeArmySupplyRack,
  canUpgradeExtraShelf,
  ensureArmyDriveThruState,
  ensureExtraDisplayShelvesState,
  getArmySupplyRackCapacity,
  getExtraShelfCapacity,
} from '../game/armyDriveThru';
import { HudSnapshot, LanguageCode, StaffRole } from '../game/types';
import { HrRoomModal } from './HrRoomModal';
import { WeaponIcon } from './WeaponIcons';

export type TycoonModalType =
  | 'starter_daily'
  | 'offline'
  | 'factory'
  | 'carry_build'
  | 'hr'
  | null;

interface TycoonModalsProps {
  activeModal: TycoonModalType;
  hud: HudSnapshot;
  language: LanguageCode;
  onClose: () => void;
  onClaimStarterBonus: () => void;
  onClaimDailyReward: () => void;
  onClaimOfflineReward: () => void;
  onBuildPad: (padId: TycoonPadId) => void;
  onUpgradeFactory: (weaponId?: TycoonWeaponId) => void;
  onUpgradeRack?: (weaponId: TycoonWeaponId) => void;
  onUpgradeMechanical?: (weaponId: TycoonWeaponId) => void;
  onUpgradeArmySupplyRack?: () => void;
  onUpgradeExtraShelf?: (hall: 1 | 2) => void;
  onUpgradePlayerCarry: () => void;
  onUpgradePlayerSpeed: () => void;
  onHireEmployee: (empId: EmployeeId) => void;
  onUpgradeEmployee: (empId: EmployeeId, track?: EmployeeUpgradeTrack) => void;
  onSelectHrEmployee?: (empId: EmployeeId) => void;
  onHireStaff?: (role: StaffRole) => void;
  onUpgradeStaff?: (role: StaffRole) => void;
}

const GoldCoinIcon: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    className={`inline-block shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${className}`}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10.5" fill="#d97706" stroke="#fef08a" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="8.2" fill="url(#arcadeGoldCoinGrad)" />
    <ellipse
      cx="9.2"
      cy="8.5"
      rx="3.2"
      ry="1.8"
      fill="#ffffff"
      opacity="0.48"
      transform="rotate(-24 9.2 8.5)"
    />
    <path
      d="M12 7.2L13.35 10.15L16.6 10.55L14.2 12.7L14.85 15.9L12 14.3L9.15 15.9L9.8 12.7L7.4 10.55L10.65 10.15L12 7.2Z"
      fill="#fef9c3"
      stroke="#b45309"
      strokeWidth="0.6"
    />
    <defs>
      <radialGradient id="arcadeGoldCoinGrad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="55%" stopColor="#f59e0b" />
        <stop offset="100%" stopColor="#b45309" />
      </radialGradient>
    </defs>
  </svg>
);

const ARCADE_SPARK_VECTORS: ReadonlyArray<{ x: string; y: string; delay: string; size: string }> = [
  { x: '-78px', y: '-54px', delay: '0ms', size: 'h-3 w-3' },
  { x: '-44px', y: '-74px', delay: '30ms', size: 'h-2.5 w-2.5' },
  { x: '0px', y: '-82px', delay: '15ms', size: 'h-3.5 w-3.5' },
  { x: '46px', y: '-72px', delay: '40ms', size: 'h-2.5 w-2.5' },
  { x: '80px', y: '-50px', delay: '10ms', size: 'h-3 w-3' },
  { x: '-86px', y: '-8px', delay: '50ms', size: 'h-2.5 w-2.5' },
  { x: '86px', y: '-12px', delay: '25ms', size: 'h-2.5 w-2.5' },
  { x: '-58px', y: '44px', delay: '35ms', size: 'h-2 w-2' },
  { x: '58px', y: '42px', delay: '45ms', size: 'h-2 w-2' },
  { x: '0px', y: '52px', delay: '20ms', size: 'h-2.5 w-2.5' },
];

const SegmentedLevelBar: React.FC<{
  level: number;
  max: number;
  tone?: 'amber' | 'sky' | 'emerald';
}> = ({ level, max, tone = 'amber' }) => {
  const activeClass =
    tone === 'sky'
      ? 'bg-gradient-to-b from-[#74B3E8] to-[#4A89C7]'
      : tone === 'emerald'
        ? 'bg-gradient-to-b from-[#4CD18E] to-[#2EB872]'
        : 'bg-gradient-to-b from-[#EAC36E] to-[#D4A443]';

  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: max }, (_, idx) => {
        const filled = idx + 1 <= level;
        return (
          <span
            key={idx}
            className={`h-2.5 flex-1 rounded-full transition-all duration-200 ${
              filled ? activeClass : 'bg-[#141928] ring-1 ring-[#333E5A]'
            }`}
          />
        );
      })}
    </div>
  );
};

export const TycoonModals: React.FC<TycoonModalsProps> = ({
  activeModal,
  hud,
  onClose,
  onClaimStarterBonus,
  onClaimDailyReward,
  onClaimOfflineReward,
  onBuildPad,
  onUpgradeFactory,
  onUpgradeRack,
  onUpgradeMechanical,
  onUpgradeArmySupplyRack,
  onUpgradeExtraShelf,
  onUpgradePlayerCarry,
  onUpgradePlayerSpeed,
  onHireEmployee,
  onUpgradeEmployee,
  onSelectHrEmployee,
}) => {
  const [selectedFactory, setSelectedFactory] = useState<TycoonWeaponId>('woodenSword');
  const [upgradeJuice, setUpgradeJuice] = useState<{
    key: number;
    weaponId: TycoonWeaponId;
    unlockedLevel: number;
  } | null>(null);
  const juiceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (juiceTimerRef.current !== null) {
        window.clearTimeout(juiceTimerRef.current);
      }
    };
  }, []);

  const tycoon = hud.tycoon;
  if (!activeModal || !tycoon) return null;

  if (activeModal === 'hr') {
    return (
      <HrRoomModal
        hud={hud}
        onClose={onClose}
        onBuildPad={onBuildPad}
        onHireEmployee={onHireEmployee}
        onUpgradeEmployee={(empId, track) => onUpgradeEmployee(empId, track)}
        onSelectEmployee={onSelectHrEmployee}
      />
    );
  }

  const builtFactoryIds = getBuiltFactoryWeaponIds(tycoon);
  const activeFactoryWeapon: TycoonWeaponId = builtFactoryIds.includes(selectedFactory)
    ? selectedFactory
    : (builtFactoryIds[0] ?? 'woodenSword');

  const triggerUpgradeWithJuice = (wid: TycoonWeaponId, nextLevel: number) => {
    onUpgradeFactory(wid);
    if (juiceTimerRef.current !== null) {
      window.clearTimeout(juiceTimerRef.current);
    }
    setUpgradeJuice({
      key: Date.now(),
      weaponId: wid,
      unlockedLevel: nextLevel,
    });
    juiceTimerRef.current = window.setTimeout(() => {
      setUpgradeJuice(null);
      juiceTimerRef.current = null;
    }, 680);
  };

  const dailyRewardAmount =
    TYCOON_DAILY_LOGIN_REWARD + Math.min(125, Math.max(0, tycoon.dailyStreak) * 25);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E121F]/80 p-3"
      dir="rtl"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] border-[3px] border-[#E0B354] bg-gradient-to-b from-[#252E44] via-[#1E2538] to-[#171D2D] p-5 text-[#F5EFE2] shadow-[0_20px_48px_rgba(8,11,19,0.8),inset_0_1px_0_rgba(245,239,226,0.18)]">
        <button
          type="button"
          onClick={onClose}
          data-testid="tycoon-modal-close"
          aria-label="إغلاق"
          className="absolute top-3.5 left-3.5 z-30 flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#E0B354]/45 border-b-4 border-b-[#111623] bg-[#283148] text-[#F5EFE2] shadow-md transition hover:border-[#D97474] hover:bg-[#3A2832] active:translate-y-0.5 active:scale-95"
        >
          <X className="h-5 w-5" />
        </button>

        {/* ===================== 1. REWARD MODAL ===================== */}
        {activeModal === 'starter_daily' && (
          <div className="space-y-4 pt-1" dir="rtl">
            <div className="flex items-center gap-3 pl-12">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_4px_0_#92400e,0_8px_18px_rgba(0,0,0,0.45)]">
                <div className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/40" />
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  المكافآت
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-extrabold text-slate-300">
                  <span>الرصيد:</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-amber-300">
                    <span dir="ltr">{Math.round(hud.gold).toLocaleString('en-US')}</span>
                    <GoldCoinIcon className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>

            {/* Starter Bonus Royal Card */}
            <div className="relative overflow-hidden rounded-[26px] border-[3px] border-amber-400/90 bg-gradient-to-b from-[#17284d] via-[#101c38] to-[#0a1226] p-4 shadow-[0_12px_28px_rgba(0,0,0,0.55),inset_0_2px_0_rgba(255,235,165,0.28)]">
              <div className="pointer-events-none absolute inset-x-5 top-0 h-12 rounded-b-[36px] bg-gradient-to-b from-white/15 to-transparent" />
              <div className="relative z-10 mb-3 flex items-center justify-between">
                <span className="text-sm font-black text-amber-200">هدية البداية</span>
                <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-black text-emerald-300">
                  <span dir="ltr">+{TYCOON_FIRST_LOGIN_BONUS}</span>
                  <GoldCoinIcon className="h-4 w-4" />
                </span>
              </div>

              <div className="relative z-10 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-2xl border border-slate-700/80 bg-[#091124]/90 p-2.5 shadow-inner">
                  <div className="text-[11px] font-bold text-slate-400">البداية</div>
                  <div className="mt-1 inline-flex items-center justify-center gap-1 text-base font-black tabular-nums text-white">
                    <span dir="ltr">{TYCOON_INITIAL_GOLD}</span>
                    <GoldCoinIcon className="h-4 w-4" />
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-400/45 bg-emerald-950/45 p-2.5 shadow-inner">
                  <div className="text-[11px] font-bold text-emerald-300">المكافأة</div>
                  <div className="mt-1 inline-flex items-center justify-center gap-1 text-base font-black tabular-nums text-emerald-300">
                    <span dir="ltr">+{TYCOON_FIRST_LOGIN_BONUS}</span>
                    <GoldCoinIcon className="h-4 w-4" />
                  </div>
                </div>
                <div className="rounded-2xl border border-amber-400/60 bg-amber-500/15 p-2.5 shadow-inner">
                  <div className="text-[11px] font-bold text-amber-200">الإجمالي</div>
                  <div className="mt-1 inline-flex items-center justify-center gap-1 text-base font-black tabular-nums text-amber-300">
                    <span dir="ltr">{TYCOON_INITIAL_GOLD + TYCOON_FIRST_LOGIN_BONUS}</span>
                    <GoldCoinIcon className="h-4 w-4" />
                  </div>
                </div>
              </div>

              <button
                type="button"
                data-testid="claim-starter-bonus-btn"
                disabled={!canClaimStarterBonus(tycoon)}
                onClick={onClaimStarterBonus}
                className={`relative z-10 mt-3.5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-3 text-base font-black transition-all duration-100 ${
                  canClaimStarterBonus(tycoon)
                    ? 'border-2 border-emerald-200/85 border-b-[6px] border-b-[#0a6b2d] bg-gradient-to-b from-[#3be87a] via-[#1cc95b] to-[#11a345] text-slate-950 shadow-[0_8px_20px_rgba(16,185,129,0.4)] hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]'
                    : 'cursor-not-allowed border-2 border-slate-600/80 border-b-[5px] border-b-slate-900 bg-slate-800/80 text-slate-400'
                }`}
              >
                {canClaimStarterBonus(tycoon) && (
                  <div className="pointer-events-none absolute inset-x-4 top-1 h-2.5 rounded-full bg-white/35" />
                )}
                <Sparkles className="h-5 w-5" />
                {canClaimStarterBonus(tycoon) ? (
                  <>
                    <span>استلام المكافأة</span>
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-950/35 px-2.5 py-0.5 text-sm font-black tabular-nums text-white">
                      <span dir="ltr">+{TYCOON_FIRST_LOGIN_BONUS}</span>
                      <GoldCoinIcon className="h-4 w-4" />
                    </span>
                  </>
                ) : (
                  <span>تم الاستلام ✓</span>
                )}
              </button>
            </div>

            {/* Daily Login Royal Card */}
            <div className="relative overflow-hidden rounded-[26px] border-[3px] border-sky-400/75 bg-gradient-to-b from-[#152950] via-[#0f1d3b] to-[#0a1328] p-4 shadow-[0_12px_28px_rgba(0,0,0,0.52),inset_0_2px_0_rgba(186,230,253,0.24)]">
              <div className="pointer-events-none absolute inset-x-5 top-0 h-12 rounded-b-[36px] bg-gradient-to-b from-white/12 to-transparent" />
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div>
                  <div className="text-base font-black text-sky-200">
                    مكافأة اليوم {Math.max(1, tycoon.dailyStreak)}
                  </div>
                  <div className="text-[11px] font-bold text-slate-400">هدية الدخول اليومي</div>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-amber-400/55 bg-amber-400/15 px-3 py-1.5 text-lg font-black tabular-nums text-amber-300 shadow-inner">
                  <span dir="ltr">+{dailyRewardAmount.toLocaleString('en-US')}</span>
                  <GoldCoinIcon className="h-5 w-5" />
                </div>
              </div>

              <button
                type="button"
                data-testid="claim-daily-reward-btn"
                disabled={!canClaimDailyLoginReward(tycoon)}
                onClick={onClaimDailyReward}
                className={`relative z-10 mt-3.5 flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl py-3 text-base font-black transition-all duration-100 ${
                  canClaimDailyLoginReward(tycoon)
                    ? 'border-2 border-sky-200/85 border-b-[6px] border-b-sky-800 bg-gradient-to-b from-sky-300 via-sky-400 to-cyan-500 text-slate-950 shadow-[0_8px_20px_rgba(56,189,248,0.35)] hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]'
                    : 'cursor-not-allowed border-2 border-slate-600/80 border-b-[5px] border-b-slate-900 bg-slate-800/80 text-slate-400'
                }`}
              >
                {canClaimDailyLoginReward(tycoon) && (
                  <div className="pointer-events-none absolute inset-x-4 top-1 h-2.5 rounded-full bg-white/35" />
                )}
                <CheckCircle2 className="h-5 w-5" />
                <span>{canClaimDailyLoginReward(tycoon) ? 'استلام اليومي' : 'تم الاستلام ✓'}</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================== 2. OFFLINE REWARD MODAL ===================== */}
        {activeModal === 'offline' && (
          <div className="space-y-4 pt-2 text-center" dir="rtl">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border-[3px] border-amber-200 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_6px_0_#92400e,0_12px_24px_rgba(0,0,0,0.5)]">
              <div className="pointer-events-none absolute inset-x-2 top-1.5 h-3 rounded-full bg-white/40" />
              <Clock className="h-9 w-9" />
            </div>
            <h2 className="text-2xl font-black text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
              أرباح الغياب
            </h2>

            <div className="relative overflow-hidden rounded-[26px] border-[3px] border-emerald-400/75 bg-gradient-to-b from-[#132b45] via-[#0d1f35] to-[#081526] p-5 shadow-inner">
              <div className="pointer-events-none absolute inset-x-6 top-0 h-12 rounded-b-[36px] bg-gradient-to-b from-white/15 to-transparent" />
              <div className="relative z-10 flex items-center justify-center gap-2.5 text-4xl font-black tabular-nums text-emerald-300 drop-shadow">
                <span dir="ltr">+{tycoon.pendingOfflineGold.toLocaleString('en-US')}</span>
                <GoldCoinIcon className="h-9 w-9" />
              </div>
            </div>

            <button
              type="button"
              data-testid="claim-offline-reward-btn"
              onClick={() => {
                onClaimOfflineReward();
                onClose();
              }}
              className="relative flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl border-2 border-emerald-200/85 border-b-[6px] border-b-[#0a6b2d] bg-gradient-to-b from-[#3be87a] via-[#1cc95b] to-[#11a345] py-3.5 text-lg font-black text-slate-950 shadow-[0_8px_24px_rgba(16,185,129,0.42)] transition-all duration-100 hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]"
            >
              <div className="pointer-events-none absolute inset-x-4 top-1 h-3 rounded-full bg-white/35" />
              <GoldCoinIcon className="h-6 w-6" />
              <span>استلام الأرباح</span>
            </button>
          </div>
        )}

        {/* ===================== 3. FACTORY UPGRADE MODAL ===================== */}
        {activeModal === 'factory' && (
          <div className="space-y-4 pt-1" dir="rtl">
            {/* Compact Arcade Header */}
            <div className="flex items-center justify-between pl-12">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_4px_0_#92400e,0_8px_18px_rgba(0,0,0,0.45)]">
                  <div className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/40" />
                  <Factory className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                    تطوير المصانع
                  </h2>
                  <div className="mt-0.5 flex items-center gap-2 text-xs font-extrabold text-slate-300">
                    <span>المستوى {tycoon.playerLevel}</span>
                    <span className="text-slate-600">•</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-amber-300">
                      <span dir="ltr">{Math.round(hud.gold).toLocaleString('en-US')}</span>
                      <GoldCoinIcon className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {builtFactoryIds.length === 0 ? (
              <div className="relative overflow-hidden rounded-[28px] border-[3px] border-amber-400 bg-gradient-to-b from-[#17284d] via-[#101c38] to-[#0a1226] p-6 text-center shadow-[0_14px_34px_rgba(0,0,0,0.65),inset_0_2px_0_rgba(255,235,165,0.28)]">
                <div className="pointer-events-none absolute inset-x-6 top-0 h-14 rounded-b-[40px] bg-gradient-to-b from-white/15 to-transparent" />
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border-[3px] border-amber-300 bg-gradient-to-b from-amber-400/30 to-amber-900/40 shadow-[inset_0_2px_8px_rgba(255,240,180,0.35),0_8px_20px_rgba(0,0,0,0.45)]">
                  <WeaponIcon
                    weaponId="woodenSword"
                    className="h-12 w-12 drop-shadow-[0_3px_6px_rgba(0,0,0,0.6)]"
                  />
                </div>
                <div className="mt-3 text-lg font-black text-white">
                  {WEAPON_CATALOG.woodenSword.factoryNameAr}
                </div>
                <div className="mt-1 inline-flex items-center justify-center gap-1.5 text-sm font-extrabold text-amber-300">
                  <span>سعر بيع السلاح:</span>
                  <span dir="ltr" className="tabular-nums">
                    {getTycoonWeaponSellPrice('woodenSword', hud)}
                  </span>
                  <GoldCoinIcon className="h-4 w-4" />
                </div>

                {(() => {
                  const buildCheck = canBuildTycoonPad(hud, tycoon, 'factory_wooden_sword');
                  return (
                    <button
                      type="button"
                      data-testid="modal-build-factory-btn"
                      disabled={!buildCheck.ok}
                      onClick={() => onBuildPad('factory_wooden_sword')}
                      className={`relative mt-5 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-3.5 text-lg font-black transition-all duration-100 ${
                        buildCheck.ok
                          ? 'border-2 border-emerald-200/80 border-b-[6px] border-b-[#0a6b2d] bg-gradient-to-b from-[#3be87a] via-[#1cc95b] to-[#11a345] text-slate-950 shadow-[0_8px_22px_rgba(16,185,129,0.4)] hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]'
                          : 'cursor-not-allowed border-2 border-slate-600 border-b-[6px] border-b-slate-800 bg-gradient-to-b from-slate-600 to-slate-700 text-slate-300'
                      }`}
                    >
                      {buildCheck.ok && (
                        <div className="pointer-events-none absolute inset-x-3 top-1 h-3 rounded-full bg-white/35" />
                      )}
                      <span>{buildCheck.ok ? 'بناء المصنع' : 'ذهب غير كافٍ'}</span>
                      <span className="inline-flex items-center gap-1 rounded-xl bg-black/20 px-2.5 py-0.5 text-base font-black tabular-nums text-white">
                        <span dir="ltr">
                          {WEAPON_CATALOG.woodenSword.factoryPadCost.toLocaleString('en-US')}
                        </span>
                        <GoldCoinIcon className="h-4 w-4" />
                      </span>
                    </button>
                  );
                })()}
              </div>
            ) : (
              <>
                {/* Built-Only Multi-Factory Selector Strip — 2 columns so Arabic names NEVER clip with ... */}
                {builtFactoryIds.length > 1 && (
                  <div
                    data-testid="built-factory-tabs"
                    className="grid grid-cols-2 gap-2"
                  >
                    {builtFactoryIds.map((wid) => {
                      const wCfg = WEAPON_CATALOG[wid];
                      const wInst = getWeaponFactoryInstance(tycoon, wid);
                      const isSel = wid === activeFactoryWeapon;
                      return (
                        <button
                          key={wid}
                          type="button"
                          data-testid={`factory-tab-${wid}`}
                          onClick={() => setSelectedFactory(wid)}
                          className={`relative flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-right transition-all duration-150 active:scale-95 ${
                            isSel
                              ? 'border-amber-300 border-b-4 border-b-amber-600 bg-gradient-to-b from-[#233a6e] to-[#142347] text-white shadow-[0_6px_16px_rgba(245,158,11,0.28)]'
                              : 'border-slate-700/90 border-b-4 border-b-slate-900 bg-slate-800/85 text-slate-300 hover:border-amber-400/50 hover:text-white'
                          }`}
                        >
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-slate-950/75 shadow-inner">
                            <WeaponIcon weaponId={wid} className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-black leading-snug">
                              {wCfg.nameAr}
                            </div>
                            <div className="mt-1 flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((dot) => (
                                <span
                                  key={dot}
                                  className={`h-1.5 w-3 rounded-full ${
                                    dot <= wInst.level
                                      ? 'bg-gradient-to-r from-amber-300 to-yellow-400 shadow-[0_0_6px_rgba(251,191,36,0.7)]'
                                      : 'bg-slate-700'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(() => {
                  const fInst = getWeaponFactoryInstance(tycoon, activeFactoryWeapon);
                  const wCfg = WEAPON_CATALOG[activeFactoryWeapon];
                  const lv = fInst.level;
                  const stats = getWeaponFactoryStats(activeFactoryWeapon, lv);
                  const effectiveCap = getEffectiveFactoryBufferCapacity(fInst);
                  const nextStats =
                    lv < 5 ? getWeaponFactoryStats(activeFactoryWeapon, (lv + 1) as FactoryLevel) : null;
                  const upCheck = canUpgradeWeaponFactory(hud, tycoon, activeFactoryWeapon);
                  const mechCheck = canUpgradeFactoryMechanical(hud, tycoon, activeFactoryWeapon);
                  const isMechActive = Boolean(fInst.mechanicalDual);
                  const lane2Sec = getFactoryLane2ProductionSeconds(activeFactoryWeapon);
                  const rackBuilt = Boolean(tycoon.builtPads[wCfg.rackPadId]);
                  const rackLv = getWeaponRackLevel(tycoon, activeFactoryWeapon);
                  const rackCap = getRackCapacityForWeapon(tycoon, activeFactoryWeapon);
                  const rackCheck = canUpgradeWeaponRack(hud, tycoon, activeFactoryWeapon);
                  const sellPrice = getTycoonWeaponSellPrice(activeFactoryWeapon, hud);
                  const isJuicing =
                    upgradeJuice !== null && upgradeJuice.weaponId === activeFactoryWeapon;
                  const formatSec = (val: number) =>
                    Number.isInteger(val) ? String(val) : val.toFixed(1);

                  return (
                    <div className="space-y-3.5">
                      <div
                        key={isJuicing ? `card-${upgradeJuice.key}` : `card-${activeFactoryWeapon}`}
                        className={`relative overflow-hidden rounded-[28px] border-[3px] border-amber-400 bg-gradient-to-b from-[#17284d] via-[#101c38] to-[#0a1226] p-5 shadow-[0_14px_36px_rgba(0,0,0,0.7),inset_0_2px_0_rgba(255,235,165,0.3)] ${
                          isJuicing ? 'animate-arcade-pop' : ''
                        }`}
                      >
                        <div className="pointer-events-none absolute inset-x-5 top-0 h-16 rounded-b-[42px] bg-gradient-to-b from-white/15 to-transparent" />

                        {isJuicing && (
                          <div
                            key={`sparks-${upgradeJuice.key}`}
                            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center overflow-hidden"
                          >
                            {ARCADE_SPARK_VECTORS.map((vec, idx) => (
                              <span
                                key={idx}
                                style={
                                  {
                                    '--spark-x': vec.x,
                                    '--spark-y': vec.y,
                                    animationDelay: vec.delay,
                                  } as React.CSSProperties
                                }
                                className={`animate-arcade-spark absolute rotate-45 rounded-[3px] bg-gradient-to-br from-yellow-100 via-amber-300 to-orange-400 shadow-[0_0_12px_rgba(251,191,36,0.95)] ${vec.size}`}
                              />
                            ))}
                          </div>
                        )}

                        {/* Top Hero Section: Large Weapon Emblem + Full Factory Name + Sell Price */}
                        <div className="relative z-10 flex items-center gap-4">
                          <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[22px] border-[3px] border-amber-300 bg-gradient-to-b from-[#2b4278] via-[#1a2b54] to-[#0f1933] shadow-[0_6px_0_#78350f,0_10px_22px_rgba(0,0,0,0.55),inset_0_2px_6px_rgba(255,244,195,0.35)]">
                            <div className="pointer-events-none absolute inset-x-2 top-1.5 h-4 rounded-full bg-white/25" />
                            <WeaponIcon
                              weaponId={activeFactoryWeapon}
                              className="h-12 w-12 drop-shadow-[0_4px_8px_rgba(0,0,0,0.65)]"
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="text-xl font-black leading-snug text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)]">
                              {wCfg.factoryNameAr}
                            </h3>
                            <div className="mt-1.5 flex items-center gap-1.5 text-sm font-extrabold text-amber-200">
                              <span className="text-slate-300">سعر البيع:</span>
                              <span dir="ltr" className="text-base font-black tabular-nums text-amber-300">
                                {sellPrice.toLocaleString('en-US')}
                              </span>
                              <GoldCoinIcon className="h-5 w-5" />
                            </div>
                          </div>
                        </div>

                        {/* 5-Slot Visual Golden Level Bar with Stars */}
                        <div
                          data-testid="factory-level-badge"
                          aria-label={`المستوى ${lv} من 5`}
                          className="relative z-10 mt-3 rounded-2xl border-2 border-amber-400/35 bg-[#091124]/85 p-2.5 shadow-inner"
                        >
                          <div className="mb-1.5 flex items-center justify-between text-xs font-black">
                            <span className="text-amber-200">مستوى المصنع</span>
                            <span className="tabular-nums text-amber-300">
                              {lv === 5 ? (
                                isMechActive ? 'ميكانيكي مزدوج ⚙' : 'مكتمل ★'
                              ) : (
                                <span dir="ltr" className="inline-block">
                                  {lv} / 5
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="grid grid-cols-5 gap-2">
                            {([1, 2, 3, 4, 5] as FactoryLevel[]).map((starLv) => {
                              const unlocked = starLv <= lv;
                              const justUnlocked =
                                isJuicing && upgradeJuice.unlockedLevel === starLv;
                              return (
                                <div
                                  key={starLv}
                                  className={`relative flex h-8 items-center justify-center rounded-xl border-2 transition-all duration-200 ${
                                    unlocked
                                      ? 'border-amber-200 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 shadow-[0_3px_0_#92400e,0_0_14px_rgba(251,191,36,0.55)]'
                                      : 'border-slate-700/80 bg-slate-900/90 shadow-inner'
                                  } ${justUnlocked ? 'animate-arcade-star-pop' : ''}`}
                                >
                                  {unlocked && (
                                    <div className="pointer-events-none absolute inset-x-1.5 top-1 h-1.5 rounded-full bg-white/45" />
                                  )}
                                  <Star
                                    className={`h-4 w-4 ${
                                      unlocked
                                        ? 'fill-amber-950/20 text-slate-950 drop-shadow-[0_1px_0_rgba(255,255,255,0.5)]'
                                        : 'text-slate-600'
                                    }`}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Concise Icon-Driven Next Upgrade Preview */}
                        <div className="relative z-10 mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div
                            data-testid="factory-time-comparison"
                            className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#5D8AC2]/30 bg-[#141928] px-3 py-2 shadow-inner"
                          >
                            <div className="flex shrink-0 items-center gap-1.5 text-xs font-black text-[#C4D7EC]">
                              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#3A5A8C]/35 text-[#E0B354]">
                                <Zap className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                              </span>
                              <span>السرعة</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1 text-xs font-black tabular-nums">
                              <span className="inline-flex items-baseline gap-0.5 text-[#F5EFE2]">
                                <span dir="ltr">{formatSec(stats.productionSeconds)}</span>
                                <span>ث</span>
                              </span>
                              {nextStats ? (
                                <>
                                  <ArrowLeft className="h-3.5 w-3.5 text-[#2EB872]" />
                                  <span className="inline-flex items-baseline gap-0.5 text-sm text-[#58D493]">
                                    <span dir="ltr">{formatSec(nextStats.productionSeconds)}</span>
                                    <span>ث</span>
                                  </span>
                                </>
                              ) : isMechActive ? (
                                <span className="inline-flex items-baseline gap-0.5 text-[11px] text-amber-300">
                                  <span>+</span>
                                  <span dir="ltr">{formatSec(lane2Sec)}</span>
                                  <span>ث</span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-[#E0B354]">أقصى</span>
                              )}
                            </div>
                          </div>

                          <div
                            data-testid="factory-buffer-comparison"
                            className="flex items-center justify-between gap-2 rounded-2xl border-2 border-amber-400/25 bg-[#0c1730]/95 px-3 py-2 shadow-inner"
                          >
                            <div className="flex shrink-0 items-center gap-1.5 text-xs font-black text-amber-100">
                              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                                <Package className="h-4 w-4 text-amber-300" />
                              </span>
                              <span>السعة</span>
                            </div>
                            <div className="flex shrink-0 items-center gap-1 text-xs font-black tabular-nums">
                              <span className="text-white">{effectiveCap}</span>
                              {nextStats ? (
                                <>
                                  <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
                                  <span className="text-sm text-amber-300">
                                    {nextStats.bufferCapacity}
                                  </span>
                                </>
                              ) : (
                                <span className="text-[11px] text-amber-300">أقصى</span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Big Juicy 3D Glossy Upgrade CTA Button (Lv.1 -> Lv.5) */}
                        <div className="relative z-10 mt-3">
                          {lv >= 5 ? (
                            <div
                              data-testid="upgrade-factory-btn"
                              className="relative flex w-full items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-amber-300/60 bg-amber-400/15 py-1.5 text-xs font-black text-amber-200"
                            >
                              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                              <span>المصنع في المستوى الأقصى (5 / 5)</span>
                              <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid="upgrade-factory-btn"
                              disabled={!upCheck.ok}
                              onClick={() => triggerUpgradeWithJuice(activeFactoryWeapon, lv + 1)}
                              className={`relative flex w-full items-center justify-center gap-3 overflow-hidden rounded-2xl py-3.5 text-lg font-black transition-all duration-100 ${
                                upCheck.ok
                                  ? 'border-2 border-[#96E2BA]/70 border-b-[6px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] shadow-[0_8px_20px_rgba(46,184,114,0.28)] hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]'
                                  : upCheck.reason === 'level_locked'
                                    ? 'cursor-not-allowed border-2 border-[#3C4766] border-b-[6px] border-b-[#111623] bg-gradient-to-b from-[#2A334B] to-[#20273B] text-[#E0B354]/90'
                                    : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[6px] border-b-[#111623] bg-gradient-to-b from-[#2A334B] to-[#20273B] text-[#A8B2C8]'
                              }`}
                            >
                              {upCheck.ok && (
                                <div className="pointer-events-none absolute inset-x-4 top-1 h-3 rounded-full bg-white/35" />
                              )}

                              {upCheck.reason === 'level_locked' ? (
                                <>
                                  <Lock className="h-5 w-5 text-amber-300" />
                                  <span>يتطلب مستوى {upCheck.requiredPlayerLevel}</span>
                                  <span className="inline-flex items-center gap-1 rounded-xl bg-black/30 px-2.5 py-0.5 text-sm font-black tabular-nums text-amber-200">
                                    <span dir="ltr">{(upCheck.cost ?? 0).toLocaleString('en-US')}</span>
                                    <GoldCoinIcon className="h-4 w-4" />
                                  </span>
                                </>
                              ) : upCheck.reason === 'no_gold' ? (
                                <>
                                  <span>ذهب غير كافٍ</span>
                                  <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-base font-black tabular-nums text-slate-200">
                                    <span dir="ltr">{(upCheck.cost ?? 0).toLocaleString('en-US')}</span>
                                    <GoldCoinIcon className="h-4 w-4 opacity-70 grayscale-[35%]" />
                                  </span>
                                </>
                              ) : (
                                <>
                                  <span>ترقية المصنع</span>
                                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-950/35 px-3 py-0.5 text-base font-black tabular-nums text-white shadow-inner">
                                    <span dir="ltr">{(upCheck.cost ?? 0).toLocaleString('en-US')}</span>
                                    <GoldCoinIcon className="h-5 w-5" />
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Mechanical Dual-Line Upgrade (Appears ONLY after reaching Factory Lv.5 MAX) */}
                        {lv >= 5 && (
                          <div
                            data-testid="mechanical-upgrade-card"
                            className="relative z-10 mt-3 overflow-hidden rounded-2xl border-2 border-amber-300/80 bg-gradient-to-b from-[#2c2212] via-[#1f1911] to-[#141214] p-3 shadow-[0_8px_22px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(254,240,138,0.28)]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-amber-300/75 bg-gradient-to-b from-amber-400/30 to-orange-700/40 text-amber-300">
                                  <Cog className={`h-5 w-5 ${isMechActive ? 'animate-spin' : ''}`} />
                                </div>
                                <div>
                                  <div className="text-sm font-black text-amber-200">
                                    التطوير الميكانيكي (خط إنتاج مزدوج)
                                  </div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-300">
                                    <span className="rounded-lg bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
                                      خط ثانٍ أسرع 28% (<span dir="ltr">{formatSec(lane2Sec)}</span>ث)
                                    </span>
                                    <span className="rounded-lg bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
                                      سعة 8
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {isMechActive ? (
                              <div
                                data-testid="upgrade-mechanical-btn"
                                className="mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/60 bg-amber-400/20 py-2 text-xs font-black text-amber-200"
                              >
                                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                                <span>مُفعّل ★ — خطا إنتاج جانبيان يعملان معاً</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                data-testid="upgrade-mechanical-btn"
                                disabled={!mechCheck.ok}
                                onClick={() => onUpgradeMechanical?.(activeFactoryWeapon)}
                                className={`relative mt-2.5 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl py-2.5 text-sm font-black transition-all duration-100 ${
                                  mechCheck.ok
                                    ? 'border-2 border-amber-200 border-b-[5px] border-b-[#92400e] bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_6px_18px_rgba(245,158,11,0.4)] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px]'
                                    : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#242C42] text-[#A8B2C8]'
                                }`}
                              >
                                {mechCheck.ok && (
                                  <div className="pointer-events-none absolute inset-x-4 top-1 h-2 rounded-full bg-white/35" />
                                )}
                                <Cog className="h-4 w-4" />
                                <span>{mechCheck.ok ? 'تفعيل الخط المزدوج' : 'ذهب غير كافٍ'}</span>
                                <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-sm font-black tabular-nums text-white">
                                  <span dir="ltr">
                                    {(mechCheck.cost ?? wCfg.mechanicalUpgradeCost).toLocaleString('en-US')}
                                  </span>
                                  <GoldCoinIcon className="h-4 w-4" />
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Display Rack Capacity Upgrade Card (2 -> 4 -> 6 per weapon) */}
                      {rackBuilt && (
                        <div
                          data-testid="rack-upgrade-card"
                          className="relative overflow-hidden rounded-[22px] border-2 border-[#E0B354]/60 bg-gradient-to-b from-[#232D45] via-[#1B2336] to-[#141A29] p-3.5 shadow-[0_10px_24px_rgba(8,11,19,0.52)]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E0B354]/50 bg-[#2E3A59] text-[#E0B354]">
                                <Layers className="h-5 w-5" />
                              </div>
                              <div>
                                <div className="text-sm font-black text-[#F5EFE2]">
                                  توسعة {wCfg.rackNameAr}
                                </div>
                                <div className="text-[11px] font-bold text-slate-400">
                                  سعة العرض في صالة المتجر
                                </div>
                              </div>
                            </div>
                            <span className="rounded-xl border border-[#E0B354]/45 bg-[#141928] px-2.5 py-1 text-xs font-black text-[#E0B354]">
                              {rackLv >= 3 ? (
                                'مكتمل ★'
                              ) : (
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {rackLv} / 3
                                </span>
                              )}
                            </span>
                          </div>

                          <div className="mt-3">
                            <SegmentedLevelBar level={rackLv} max={3} tone="amber" />
                          </div>

                          <div className="mt-3 flex items-center justify-between rounded-xl border border-[#333E5A] bg-[#141928] px-3 py-2 text-xs font-black">
                            <span className="text-slate-300">سعة الرف</span>
                            <div className="flex items-center gap-1.5 tabular-nums">
                              <span className="text-sm text-white">
                                <span dir="ltr">{rackCap}</span> أسلحة
                              </span>
                              {rackLv < 3 && rackCheck.nextCapacity && (
                                <>
                                  <ArrowLeft className="h-3.5 w-3.5 text-[#2EB872]" />
                                  <span className="text-sm text-[#58D493]">
                                    <span dir="ltr">{rackCheck.nextCapacity}</span> أسلحة
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            data-testid="upgrade-rack-btn"
                            disabled={!rackCheck.ok}
                            onClick={() => onUpgradeRack?.(activeFactoryWeapon)}
                            className={`relative mt-3 flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl py-2.5 text-sm font-black transition-all duration-100 ${
                              rackLv >= 3
                                ? 'cursor-default border border-[#E0B354]/40 bg-[#E0B354]/15 text-[#E0B354]'
                                : rackCheck.ok
                                  ? 'border-2 border-[#96E2BA]/70 border-b-[5px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px]'
                                  : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#242C42] text-[#A8B2C8]'
                            }`}
                          >
                            {rackLv >= 3 ? (
                              <>
                                <Star className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                                <span>الرف في السعة القصوى (6 أسلحة)</span>
                              </>
                            ) : (
                              <>
                                <span>{rackCheck.ok ? 'توسعة الرف' : 'ذهب غير كافٍ'}</span>
                                <span className="inline-flex items-center gap-1 rounded-lg bg-black/25 px-2 py-0.5 text-sm font-black tabular-nums text-white">
                                  <span dir="ltr">
                                    {(rackCheck.cost ?? 0).toLocaleString('en-US')}
                                  </span>
                                  <GoldCoinIcon className="h-4 w-4" />
                                </span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {/* Military Supply Rack & Extra Display Shelves Upgrade Cards (Progressive Reveal — Built Only) */}
                      {(() => {
                        const armyBuilt = Boolean(tycoon.builtPads.army_drive_thru);
                        const extra1Built = Boolean(tycoon.builtPads.extra_rack_hall_1);
                        const extra2Built = Boolean(tycoon.builtPads.extra_rack_hall_2);
                        if (!armyBuilt && !extra1Built && !extra2Built) return null;

                        const adState = ensureArmyDriveThruState(tycoon);
                        const armyCheck = canUpgradeArmySupplyRack(hud, tycoon);
                        const armyCap = getArmySupplyRackCapacity(adState);

                        const shelvesState = ensureExtraDisplayShelvesState(tycoon);
                        const extra1Check = canUpgradeExtraShelf(hud, tycoon, 1);
                        const extra1Cap = getExtraShelfCapacity(tycoon, 1);
                        const extra2Check = canUpgradeExtraShelf(hud, tycoon, 2);
                        const extra2Cap = getExtraShelfCapacity(tycoon, 2);

                        return (
                          <div className="space-y-2.5 pt-1">
                            {armyBuilt && (
                              <div
                                data-testid="army-supply-rack-upgrade-card"
                                className="rounded-[20px] border-2 border-[#C84B59]/55 bg-gradient-to-b from-[#2B1F2C] to-[#1A1624] p-3.5 shadow-[0_6px_16px_rgba(8,11,19,0.45)]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E0B354]/45 bg-[#3A2231] text-[#E8C87A]">
                                      <Package className="h-5 w-5" />
                                    </div>
                                    <div>
                                      <div className="text-sm font-black text-[#F5EFE2]">
                                        رف إمداد الجيش
                                      </div>
                                      <div className="text-[11px] font-bold text-[#E8C87A]">
                                        سعة التخزين: {adState.supplyStock.length} / {armyCap}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 rounded-xl border border-[#3C4766] bg-[#141928] px-2.5 py-1 text-xs font-black">
                                    <span dir="ltr" className="tabular-nums text-[#F5EFE2]">
                                      {armyCap}
                                    </span>
                                    {adState.supplyRackLevel < 2 && (
                                      <>
                                        <ArrowLeft className="h-3.5 w-3.5 text-[#E0B354]" />
                                        <span dir="ltr" className="tabular-nums text-[#E8C87A]">
                                          {armyCheck.nextCapacity}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid="upgrade-army-supply-rack-btn"
                                  disabled={!armyCheck.ok}
                                  onClick={() => onUpgradeArmySupplyRack?.()}
                                  className={`relative mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-black transition-all duration-100 ${
                                    adState.supplyRackLevel >= 2
                                      ? 'cursor-default border border-[#E0B354]/40 bg-[#E0B354]/15 text-[#E0B354]'
                                      : armyCheck.ok
                                        ? 'border-2 border-[#F5D38E]/70 border-b-[5px] border-b-[#8E6A22] bg-gradient-to-b from-[#EAC36E] via-[#D4A443] to-[#B8862C] text-[#141A29] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px]'
                                        : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#242C42] text-[#A8B2C8]'
                                  }`}
                                >
                                  {adState.supplyRackLevel >= 2 ? (
                                    <>
                                      <Star className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                                      <span>رف الإمداد في السعة القصوى (10 أسلحة)</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>{armyCheck.ok ? 'توسعة رف الإمداد' : 'ذهب غير كافٍ'}</span>
                                      <span className="inline-flex items-center gap-1 rounded-lg bg-black/25 px-2 py-0.5 text-sm font-black tabular-nums text-white">
                                        <span dir="ltr">
                                          {armyCheck.cost.toLocaleString('en-US')}
                                        </span>
                                        <GoldCoinIcon className="h-4 w-4" />
                                      </span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}

                            {extra1Built && (
                              <div
                                data-testid="extra-shelf-hall1-upgrade-card"
                                className="rounded-[20px] border-2 border-[#2EB872]/45 bg-[#1B2235] p-3.5 shadow-[0_6px_16px_rgba(8,11,19,0.45)]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2EB872]/45 bg-[#1D3530] text-[#6AD19B]">
                                      <Layers className="h-5 w-5" />
                                    </div>
                                    <div>
                                      <div className="text-sm font-black text-[#F5EFE2]">
                                        رف العرض الإضافي (القاعة 1)
                                      </div>
                                      <div className="text-[11px] font-bold text-[#6AD19B]">
                                        مخزون الرف: {shelvesState.hall1.stock.length} / {extra1Cap}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 rounded-xl border border-[#3C4766] bg-[#141928] px-2.5 py-1 text-xs font-black">
                                    <span dir="ltr" className="tabular-nums text-[#F5EFE2]">
                                      {extra1Cap}
                                    </span>
                                    {shelvesState.hall1.level < 2 && (
                                      <>
                                        <ArrowLeft className="h-3.5 w-3.5 text-[#2EB872]" />
                                        <span dir="ltr" className="tabular-nums text-[#6AD19B]">
                                          {extra1Check.nextCapacity}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid="upgrade-extra-shelf-1-btn"
                                  disabled={!extra1Check.ok}
                                  onClick={() => onUpgradeExtraShelf?.(1)}
                                  className={`relative mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-black transition-all duration-100 ${
                                    shelvesState.hall1.level >= 2
                                      ? 'cursor-default border border-[#E0B354]/40 bg-[#E0B354]/15 text-[#E0B354]'
                                      : extra1Check.ok
                                        ? 'border-2 border-[#96E2BA]/70 border-b-[5px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px]'
                                        : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#242C42] text-[#A8B2C8]'
                                  }`}
                                >
                                  {shelvesState.hall1.level >= 2 ? (
                                    <>
                                      <Star className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                                      <span>الرف في السعة القصوى (6 أسلحة)</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>{extra1Check.ok ? 'توسعة الرف' : 'ذهب غير كافٍ'}</span>
                                      <span className="inline-flex items-center gap-1 rounded-lg bg-black/25 px-2 py-0.5 text-sm font-black tabular-nums text-white">
                                        <span dir="ltr">
                                          {extra1Check.cost.toLocaleString('en-US')}
                                        </span>
                                        <GoldCoinIcon className="h-4 w-4" />
                                      </span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}

                            {extra2Built && (
                              <div
                                data-testid="extra-shelf-hall2-upgrade-card"
                                className="rounded-[20px] border-2 border-[#E0B354]/45 bg-[#241E33] p-3.5 shadow-[0_6px_16px_rgba(8,11,19,0.45)]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E0B354]/45 bg-[#33273F] text-[#E8C87A]">
                                      <Layers className="h-5 w-5" />
                                    </div>
                                    <div>
                                      <div className="text-sm font-black text-[#F5EFE2]">
                                        الرف الملكي الإضافي (القاعة 2)
                                      </div>
                                      <div className="text-[11px] font-bold text-[#E8C87A]">
                                        مخزون الرف: {shelvesState.hall2.stock.length} / {extra2Cap}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 rounded-xl border border-[#3C4766] bg-[#141928] px-2.5 py-1 text-xs font-black">
                                    <span dir="ltr" className="tabular-nums text-[#F5EFE2]">
                                      {extra2Cap}
                                    </span>
                                    {shelvesState.hall2.level < 2 && (
                                      <>
                                        <ArrowLeft className="h-3.5 w-3.5 text-[#E0B354]" />
                                        <span dir="ltr" className="tabular-nums text-[#E8C87A]">
                                          {extra2Check.nextCapacity}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid="upgrade-extra-shelf-2-btn"
                                  disabled={!extra2Check.ok}
                                  onClick={() => onUpgradeExtraShelf?.(2)}
                                  className={`relative mt-2.5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-black transition-all duration-100 ${
                                    shelvesState.hall2.level >= 2
                                      ? 'cursor-default border border-[#E0B354]/40 bg-[#E0B354]/15 text-[#E0B354]'
                                      : extra2Check.ok
                                        ? 'border-2 border-[#96E2BA]/70 border-b-[5px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px]'
                                        : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#242C42] text-[#A8B2C8]'
                                  }`}
                                >
                                  {shelvesState.hall2.level >= 2 ? (
                                    <>
                                      <Star className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                                      <span>الرف في السعة القصوى (6 أسلحة)</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>{extra2Check.ok ? 'توسعة الرف' : 'ذهب غير كافٍ'}</span>
                                      <span className="inline-flex items-center gap-1 rounded-lg bg-black/25 px-2 py-0.5 text-sm font-black tabular-nums text-white">
                                        <span dir="ltr">
                                          {extra2Check.cost.toLocaleString('en-US')}
                                        </span>
                                        <GoldCoinIcon className="h-4 w-4" />
                                      </span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        )}

        {/* ===================== 4. PLAYER UPGRADE MODAL ===================== */}
        {activeModal === 'carry_build' && (
          <div className="space-y-4 pt-1" dir="rtl">
            <div className="flex items-center gap-3 pl-12">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-300 via-emerald-400 to-green-600 text-slate-950 shadow-[0_4px_0_#065f46,0_8px_18px_rgba(0,0,0,0.45)]">
                <div className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-white/40" />
                <Layers className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-black tracking-tight text-emerald-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                  تطوير اللاعب
                </h2>
                <div className="mt-0.5 flex items-center gap-2 text-xs font-extrabold text-slate-300">
                  <span>المستوى {tycoon.playerLevel}</span>
                  <span className="text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-amber-300">
                    <span dir="ltr">{Math.round(hud.gold).toLocaleString('en-US')}</span>
                    <GoldCoinIcon className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </div>

            {/* Card 1: Player Speed Upgrade Card (3 Upgrades: 1.00x -> 1.10x -> 1.20x -> 1.32x, Lv.3 locked at Player Lv.48) */}
            {(() => {
              const curSpeedLv = tycoon.playerSpeedLevel ?? 0;
              const curSpeed = getPlayerSpeedMultiplier(curSpeedLv);
              const speedCheck = canUpgradePlayerSpeed(
                hud.gold,
                curSpeedLv,
                tycoon.playerLevel,
              );

              return (
                <div
                  data-testid="player-speed-card"
                  className="relative overflow-hidden rounded-[24px] border-2 border-[#6495CC]/65 bg-gradient-to-b from-[#25314B] via-[#1E273D] to-[#171E30] p-4 shadow-[0_10px_24px_rgba(8,11,19,0.52)]"
                >
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#6495CC]/60 bg-[#2E4468]/60 text-[#9CC3ED]">
                        <Gauge className="h-6 w-6" />
                      </div>
                      <h3 className="text-base font-black text-[#F5EFE2]">سرعة الحركة</h3>
                    </div>
                    <span className="rounded-xl border border-[#6495CC]/45 bg-[#141928] px-3 py-1 text-xs font-black text-[#9CC3ED]">
                      {curSpeedLv >= 3 ? (
                        'مكتمل ★'
                      ) : (
                        <span dir="ltr" className="inline-block tabular-nums">
                          {curSpeedLv} / 3
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="relative z-10 mt-3">
                    <SegmentedLevelBar level={curSpeedLv} max={3} tone="sky" />
                  </div>

                  {/* Before -> After Value Comparison (RTL: old ← new) */}
                  <div className="relative z-10 mt-3 flex items-center justify-between rounded-2xl border border-[#333E5A] bg-[#141928] px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span dir="ltr" className="text-base font-black tabular-nums text-[#F5EFE2]">
                        {curSpeed.toFixed(2)}x
                      </span>
                      {curSpeedLv < 3 && speedCheck.nextSpeed && (
                        <>
                          <ArrowLeft className="h-4 w-4 text-[#74B3E8]" />
                          <span dir="ltr" className="text-base font-black tabular-nums text-[#9CC3ED]">
                            {speedCheck.nextSpeed.toFixed(2)}x
                          </span>
                        </>
                      )}
                    </div>
                    {curSpeedLv >= 3 ? (
                      <span className="rounded-lg bg-[#E0B354]/20 px-2.5 py-0.5 text-xs font-black text-[#E0B354]">
                        أقصى ★
                      </span>
                    ) : speedCheck.requiredPlayerLevel && speedCheck.requiredPlayerLevel > 1 ? (
                      <span className="text-xs font-black text-[#C4C9D6]">
                        مستوى {speedCheck.requiredPlayerLevel}
                      </span>
                    ) : null}
                  </div>

                  <button
                    type="button"
                    data-testid="upgrade-player-speed-btn"
                    disabled={!speedCheck.ok}
                    onClick={onUpgradePlayerSpeed}
                    className={`relative z-10 mt-3.5 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-3 text-base font-black transition-all duration-100 ${
                      curSpeedLv >= 3
                        ? 'cursor-default border-2 border-[#E0B354]/55 border-b-[5px] border-b-[#8E6A22] bg-[#E0B354]/18 text-[#E8C87A]'
                        : speedCheck.ok
                          ? 'border-2 border-[#96E2BA]/70 border-b-[6px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] shadow-[0_8px_18px_rgba(46,184,114,0.26)] hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]'
                          : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#262E44] text-[#B8C0D4]'
                    }`}
                  >
                    {curSpeedLv >= 3 ? (
                      <>
                        <Star className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                        <span>مكتمل (1.32x)</span>
                      </>
                    ) : speedCheck.reason === 'level_locked' ? (
                      <>
                        <Lock className="h-4 w-4 text-[#E0B354]" />
                        <span>يتطلب مستوى {speedCheck.requiredPlayerLevel}</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#E8C87A]">
                          <span dir="ltr">{(speedCheck.cost ?? 0).toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-4 w-4" />
                        </span>
                      </>
                    ) : speedCheck.reason === 'no_gold' ? (
                      <>
                        <span>ذهب غير كافٍ</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#DCD4C6]">
                          <span dir="ltr">{(speedCheck.cost ?? 0).toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-4 w-4 opacity-70" />
                        </span>
                      </>
                    ) : (
                      <>
                        <TrendingUp className="h-5 w-5" />
                        <span>ترقية السرعة</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#113D27]/40 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#F5EFE2]">
                          <span dir="ltr">{(speedCheck.cost ?? 0).toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-4 w-4" />
                        </span>
                      </>
                    )}
                  </button>
                </div>
              );
            })()}

            {/* Card 2: Player Carry Capacity Upgrade Card (3 Upgrades: 2 -> 5 -> 8 -> 12) */}
            {(() => {
              const curLv = tycoon.playerCarryLevel;
              const curCap = getPlayerCarryCapacity(curLv);
              const check = canUpgradePlayerCarry(hud.gold, curLv, tycoon.playerLevel);

              return (
                <div
                  data-testid="player-carry-card"
                  className="relative overflow-hidden rounded-[24px] border-2 border-[#2EB872]/65 bg-gradient-to-b from-[#23383B] via-[#1D2B35] to-[#17212C] p-4 shadow-[0_10px_24px_rgba(8,11,19,0.52)]"
                >
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#2EB872]/60 bg-[#2EB872]/20 text-[#6AD19B]">
                        <Package className="h-6 w-6" />
                      </div>
                      <h3 className="text-base font-black text-[#F5EFE2]">سعة الحمل</h3>
                    </div>
                    <span className="rounded-xl border border-[#2EB872]/45 bg-[#141928] px-3 py-1 text-xs font-black text-[#6AD19B]">
                      {curLv >= 4 ? (
                        'مكتمل ★'
                      ) : (
                        <span dir="ltr" className="inline-block tabular-nums">
                          {curLv - 1} / 3
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="relative z-10 mt-3">
                    <SegmentedLevelBar level={Math.max(0, curLv - 1)} max={3} tone="emerald" />
                  </div>

                  {/* Before -> After Value Comparison (RTL: old ← new) */}
                  <div className="relative z-10 mt-3 flex items-center justify-between rounded-2xl border border-[#333E5A] bg-[#141928] px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black tabular-nums text-[#F5EFE2]">{curCap}</span>
                      {curLv < 4 && check.nextCapacity && (
                        <>
                          <ArrowLeft className="h-4 w-4 text-[#2EB872]" />
                          <span className="text-base font-black tabular-nums text-[#6AD19B]">
                            {check.nextCapacity}
                          </span>
                        </>
                      )}
                    </div>
                    {curLv >= 4 ? (
                      <span className="rounded-lg bg-[#E0B354]/20 px-2.5 py-0.5 text-xs font-black text-[#E0B354]">
                        أقصى ★
                      </span>
                    ) : (
                      <span className="text-xs font-black text-[#C4C9D6]">
                        مستوى {check.requiredPlayerLevel}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid="upgrade-player-carry-btn"
                    disabled={!check.ok}
                    onClick={onUpgradePlayerCarry}
                    className={`relative z-10 mt-3.5 flex w-full items-center justify-center gap-2.5 overflow-hidden rounded-2xl py-3 text-base font-black transition-all duration-100 ${
                      curLv >= 4
                        ? 'cursor-default border-2 border-[#E0B354]/55 border-b-[5px] border-b-[#8E6A22] bg-[#E0B354]/18 text-[#E8C87A]'
                        : check.ok
                          ? 'border-2 border-[#96E2BA]/70 border-b-[6px] border-b-[#17613B] bg-gradient-to-b from-[#3EC982] via-[#2EB872] to-[#23945A] text-[#141A29] shadow-[0_8px_18px_rgba(46,184,114,0.26)] hover:brightness-105 active:translate-y-[4px] active:border-b-[2px]'
                          : 'cursor-not-allowed border-2 border-[#3C4766] border-b-[5px] border-b-[#111623] bg-[#262E44] text-[#B8C0D4]'
                    }`}
                  >
                    {curLv >= 4 ? (
                      <>
                        <Star className="h-4 w-4 fill-[#E0B354] text-[#E0B354]" />
                        <span>مكتمل (12)</span>
                      </>
                    ) : check.reason === 'level_locked' ? (
                      <>
                        <Lock className="h-4 w-4 text-[#E0B354]" />
                        <span>يتطلب مستوى {check.requiredPlayerLevel}</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#E8C87A]">
                          <span dir="ltr">{(check.cost ?? 0).toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-4 w-4" />
                        </span>
                      </>
                    ) : check.reason === 'no_gold' ? (
                      <>
                        <span>ذهب غير كافٍ</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-black/25 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#DCD4C6]">
                          <span dir="ltr">{(check.cost ?? 0).toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-4 w-4 opacity-70" />
                        </span>
                      </>
                    ) : (
                      <>
                        <TrendingUp className="h-5 w-5" />
                        <span>ترقية السعة</span>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-[#113D27]/40 px-2.5 py-0.5 text-sm font-black tabular-nums text-[#F5EFE2]">
                          <span dir="ltr">{(check.cost ?? 0).toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-4 w-4" />
                        </span>
                      </>
                    )}
                  </button>
                </div>
              );
            })()}

            {/* Ground Build Pads Quick Status — Built or Currently Discovered Pads Only (Zero Spoilers) */}
            <div className="space-y-2">
              <div className="text-xs font-black text-amber-200/90">توسعات المتجر</div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {TYCOON_PAD_ORDER.filter(
                  (padId) => tycoon.builtPads[padId] || isPadVisibleForPurchase(tycoon, padId),
                ).map((padId) => {
                  const def = TYCOON_BUILD_PADS[padId];
                  const built = tycoon.builtPads[padId];
                  const check = canBuildTycoonPad(hud, tycoon, padId);
                  const isRoyalExpansion =
                    padId === 'hall_2_expansion' || padId === 'army_drive_thru';

                  return (
                    <div
                      key={padId}
                      className={`flex items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2.5 ${
                        built
                          ? 'border-emerald-500/45 bg-emerald-950/35'
                          : isRoyalExpansion
                            ? 'border-amber-300 bg-gradient-to-l from-amber-500/20 to-yellow-500/10 shadow-[0_0_16px_rgba(251,191,36,0.28)]'
                            : 'border-amber-400/25 bg-[#0e1a36]/90'
                      }`}
                    >
                      <span className="text-xs font-black leading-snug text-white">
                        {def.titleAr}
                      </span>
                      {built ? (
                        <span className="shrink-0 rounded-lg bg-emerald-500/25 px-2 py-0.5 text-xs font-black text-emerald-300">
                          ✓
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`build-pad-btn-${padId}`}
                          disabled={!check.ok}
                          onClick={() => onBuildPad(padId)}
                          className={`inline-flex shrink-0 items-center gap-1 rounded-xl border-b-[3px] px-2.5 py-1 text-xs font-black tabular-nums transition active:translate-y-0.5 ${
                            check.ok
                              ? isRoyalExpansion
                                ? 'border-amber-700 bg-gradient-to-b from-yellow-300 to-amber-400 text-slate-950 hover:brightness-105'
                                : 'border-emerald-700 bg-gradient-to-b from-emerald-300 to-green-500 text-slate-950 hover:brightness-105'
                              : 'cursor-not-allowed border-slate-800 bg-slate-700 text-slate-400'
                          }`}
                        >
                          <span dir="ltr">{def.cost.toLocaleString('en-US')}</span>
                          <GoldCoinIcon className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
