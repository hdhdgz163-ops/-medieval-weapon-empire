import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronsUp,
  Clock,
  Cog,
  Factory,
  Film,
  Gauge,
  Gift,
  Layers,
  Lock,
  Package,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { formatBoostTimer } from '../game/adProvider';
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
  getBuiltRackCountForWeapon,
  getEffectiveFactoryBufferCapacity,
  getFactoryLane2ProductionSeconds,
  getHall1ExpansionReadiness,
  getPerRackCapacityForWeapon,
  getPlayerCarryCapacity,
  getPlayerSpeedMultiplier,
  getWeaponFactoryInstance,
  getWeaponFactoryStats,
  getWeaponRackLevel,
  isPadVisibleForPurchase,
  TYCOON_BUILD_PADS,
  TYCOON_DAILY_LOGIN_REWARD,
  TYCOON_FIRST_LOGIN_BONUS,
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
  ensureArmyDriveThruState,
  getArmySupplyRackCapacity,
} from '../game/armyDriveThru';
import { HudSnapshot, LanguageCode, StaffRole } from '../game/types';
import {
  ArcadeCoin,
  ArcadePopup,
  BuyButton,
  BuyState,
  formatCompact,
  IconTile,
  StatChange,
  UpgradeRow,
} from './ArcadeUI';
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
  freeCashReward?: number;
  freeCashCooldownSec?: number;
  onClose: () => void;
  onClaimStarterBonus: () => void;
  onClaimDailyReward: () => void;
  onClaimOfflineReward: () => void;
  onWatchOffline2x?: () => void;
  onWatchFreeCash?: () => void;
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

const ARCADE_SPARK_VECTORS: ReadonlyArray<{ x: string; y: string; delay: string; size: string }> = [
  { x: '-64px', y: '-42px', delay: '0ms', size: 'h-3 w-3' },
  { x: '-32px', y: '-58px', delay: '30ms', size: 'h-2.5 w-2.5' },
  { x: '0px', y: '-64px', delay: '15ms', size: 'h-3.5 w-3.5' },
  { x: '36px', y: '-56px', delay: '40ms', size: 'h-2.5 w-2.5' },
  { x: '66px', y: '-38px', delay: '10ms', size: 'h-3 w-3' },
  { x: '-70px', y: '0px', delay: '45ms', size: 'h-2.5 w-2.5' },
  { x: '70px', y: '-4px', delay: '25ms', size: 'h-2.5 w-2.5' },
  { x: '-44px', y: '34px', delay: '35ms', size: 'h-2 w-2' },
  { x: '44px', y: '34px', delay: '40ms', size: 'h-2 w-2' },
];

const formatSec = (val: number) => (Number.isInteger(val) ? String(val) : val.toFixed(1));

export const TycoonModals: React.FC<TycoonModalsProps> = ({
  activeModal,
  hud,
  freeCashReward = 500,
  freeCashCooldownSec = 0,
  onClose,
  onClaimStarterBonus,
  onClaimDailyReward,
  onClaimOfflineReward,
  onWatchOffline2x,
  onWatchFreeCash,
  onBuildPad,
  onUpgradeFactory,
  onUpgradeRack,
  onUpgradeMechanical,
  onUpgradeArmySupplyRack,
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
    }, 640);
  };

  /* ===================== 1. REWARD MODAL ===================== */
  if (activeModal === 'starter_daily') {
    const starterReady = canClaimStarterBonus(tycoon);
    const dailyReady = canClaimDailyLoginReward(tycoon);
    const dailyRewardAmount =
      TYCOON_DAILY_LOGIN_REWARD + Math.min(125, Math.max(0, tycoon.dailyStreak) * 25);

    return (
      <ArcadePopup
        title="المكافآت"
        tone="gold"
        icon={<Gift className="h-4 w-4" strokeWidth={2.8} />}
        gold={hud.gold}
        onClose={onClose}
        variant="sheet"
        maxWidth="max-w-[372px]"
      >
        <UpgradeRow
          icon={<Sparkles className="h-5 w-5" strokeWidth={2.6} />}
          iconTone="orange"
          title="هدية البداية"
          stats={
            <span className="inline-flex items-center gap-1 rounded-md bg-[#fff2cc] px-1.5 py-[1px] text-[11px] font-extrabold text-[#9a5c00]">
              <ArcadeCoin className="h-3.5 w-3.5" />
              <span dir="ltr">+{TYCOON_FIRST_LOGIN_BONUS}</span>
            </span>
          }
          action={
            starterReady ? (
              <button
                type="button"
                data-testid="claim-starter-bonus-btn"
                onClick={onClaimStarterBonus}
                className="abtn abtn-green h-9 min-w-[82px] !rounded-[10px] !border-2 px-2.5 font-game"
              >
                <span className="whitespace-nowrap txt-stroke-sm stroke-green text-[13px] font-extrabold">استلام</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="claim-starter-bonus-btn"
                disabled
                className="abtn abtn-gray h-9 min-w-[82px] !rounded-[10px] !border-2 px-2.5 font-game"
              >
                <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} />
                <span className="whitespace-nowrap txt-stroke-sm stroke-gray text-[12px] font-extrabold">تم</span>
              </button>
            )
          }
        />

        <UpgradeRow
          icon={<Gift className="h-5 w-5" strokeWidth={2.6} />}
          iconTone="blue"
          title={`مكافأة اليوم ${Math.max(1, tycoon.dailyStreak)}`}
          stats={
            <span className="inline-flex items-center gap-1 rounded-md bg-[#e6f1ff] px-1.5 py-[1px] text-[11px] font-extrabold text-[#1a4596]">
              <ArcadeCoin className="h-3.5 w-3.5" />
              <span dir="ltr">+{dailyRewardAmount.toLocaleString('en-US')}</span>
            </span>
          }
          action={
            dailyReady ? (
              <button
                type="button"
                data-testid="claim-daily-reward-btn"
                onClick={onClaimDailyReward}
                className="abtn abtn-blue h-9 min-w-[82px] !rounded-[10px] !border-2 px-2.5 font-game"
              >
                <span className="whitespace-nowrap txt-stroke-sm stroke-blue text-[13px] font-extrabold">استلام</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="claim-daily-reward-btn"
                disabled
                className="abtn abtn-gray h-9 min-w-[82px] !rounded-[10px] !border-2 px-2.5 font-game"
              >
                <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} />
                <span className="whitespace-nowrap txt-stroke-sm stroke-gray text-[12px] font-extrabold">تم</span>
              </button>
            )
          }
        />

        {onWatchFreeCash && (
          <UpgradeRow
            testId="rewards-free-cash-ad-row"
            icon={<Film className="h-5 w-5" strokeWidth={2.6} />}
            iconTone="purple"
            title="ذهب مجاني (إعلان)"
            stats={
              <span className="inline-flex items-center gap-1 rounded-md bg-[#e3f9dc] px-1.5 py-[1px] text-[11px] font-extrabold text-[#237a1f]">
                <ArcadeCoin className="h-3.5 w-3.5" />
                <span dir="ltr">+{formatCompact(freeCashReward)}</span>
              </span>
            }
            action={
              <button
                type="button"
                data-testid="rewards-watch-free-cash-btn"
                disabled={freeCashCooldownSec > 0}
                onClick={onWatchFreeCash}
                className={`abtn h-9 min-w-[82px] !rounded-[10px] !border-2 px-2 font-game ${
                  freeCashCooldownSec > 0 ? 'abtn-gray' : 'abtn-purple'
                }`}
              >
                {freeCashCooldownSec > 0 ? (
                  <span dir="ltr" className="whitespace-nowrap txt-stroke-sm stroke-gray text-[12px] font-extrabold tabular-nums">
                    {formatBoostTimer(freeCashCooldownSec)}
                  </span>
                ) : (
                  <>
                    <Film className="h-3.5 w-3.5 text-white" strokeWidth={2.8} />
                    <span className="whitespace-nowrap txt-stroke-sm stroke-purple text-[12px] font-extrabold">شاهد</span>
                  </>
                )}
              </button>
            }
          />
        )}
      </ArcadePopup>
    );
  }

  /* ===================== 2. OFFLINE REWARD MODAL ===================== */
  if (activeModal === 'offline') {
    return (
      <ArcadePopup
        title="أرباح الغياب"
        tone="green"
        icon={<Clock className="h-4 w-4" strokeWidth={2.8} />}
        onClose={onClose}
        variant="card"
        maxWidth="max-w-[330px]"
      >
        <div className="arow flex flex-col items-center gap-1.5 rounded-[15px] px-3 py-3 text-center">
          <div className="anim-float flex items-center justify-center gap-1">
            <ArcadeCoin className="h-10 w-10 drop-shadow-[0_3px_0_rgba(154,100,0,0.45)]" />
          </div>
          <div className="text-[11.5px] font-extrabold text-[#6b728c]">
            جمع طاقمك هذا الذهب أثناء غيابك!
          </div>
          <div className="flex items-center justify-center gap-1.5 rounded-xl border-2 border-[#ecdcbc] bg-[#fff8ea] px-3.5 py-1">
            <ArcadeCoin className="h-5 w-5" />
            <span
              dir="ltr"
              className="font-game txt-stroke stroke-green text-[24px] font-extrabold leading-none tabular-nums"
            >
              +{tycoon.pendingOfflineGold.toLocaleString('en-US')}
            </span>
          </div>
        </div>

        {/* High-converting 2x Rewarded Video CTA */}
        {onWatchOffline2x && (
          <button
            type="button"
            data-testid="claim-offline-2x-ad-btn"
            onClick={onWatchOffline2x}
            className="abtn abtn-orange h-10 w-full !rounded-[12px] !border-2 font-game"
          >
            <Film className="h-4 w-4 text-white" strokeWidth={2.8} />
            <span className="txt-stroke-sm stroke-orange text-[14px] font-extrabold">
              مضاعفة ×2 (+{(tycoon.pendingOfflineGold * 2).toLocaleString('en-US')})
            </span>
          </button>
        )}

        <button
          type="button"
          data-testid="claim-offline-reward-btn"
          onClick={() => {
            onClaimOfflineReward();
            onClose();
          }}
          className="abtn abtn-green h-9 w-full !rounded-[11px] !border-2 font-game"
        >
          <ArcadeCoin className="h-4 w-4" />
          <span className="txt-stroke-sm stroke-green text-[13.5px] font-extrabold">استلام عادي</span>
        </button>
      </ArcadePopup>
    );
  }

  /* ===================== 3. FACTORY UPGRADE MODAL ===================== */
  if (activeModal === 'factory') {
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
    const builtRackCount = getBuiltRackCountForWeapon(tycoon, activeFactoryWeapon);
    const rackBuilt = builtRackCount > 0;
    const rackLv = getWeaponRackLevel(tycoon, activeFactoryWeapon);
    const perRackCap = getPerRackCapacityForWeapon(tycoon, activeFactoryWeapon);
    const rackCheck = canUpgradeWeaponRack(hud, tycoon, activeFactoryWeapon);
    const sellPrice = getTycoonWeaponSellPrice(activeFactoryWeapon, hud);
    const isJuicing = upgradeJuice !== null && upgradeJuice.weaponId === activeFactoryWeapon;

    const factoryBuyState: BuyState =
      lv >= 5
        ? 'max'
        : upCheck.ok
          ? 'ok'
          : upCheck.reason === 'level_locked'
            ? 'locked'
            : 'no_gold';

    const rackBuyState: BuyState =
      rackLv >= 3 ? 'max' : rackCheck.ok ? 'ok' : 'no_gold';

    const mechBuyState: BuyState = isMechActive ? 'max' : mechCheck.ok ? 'ok' : 'no_gold';

    const armyBuilt = Boolean(tycoon.builtPads.army_drive_thru);
    const adState = armyBuilt ? ensureArmyDriveThruState(tycoon) : null;
    const armyCheck = armyBuilt ? canUpgradeArmySupplyRack(hud, tycoon) : null;
    const armyCap = adState ? getArmySupplyRackCapacity(adState) : 0;
    const armyBuyState: BuyState =
      adState && adState.supplyRackLevel >= 2
        ? 'max'
        : armyCheck?.ok
          ? 'ok'
          : 'no_gold';

    return (
      <ArcadePopup
        title="المصانع"
        tone="orange"
        icon={<Factory className="h-4 w-4" strokeWidth={2.8} />}
        gold={hud.gold}
        onClose={onClose}
        variant="sheet"
        maxWidth="max-w-[408px]"
      >
        {builtFactoryIds.length === 0 ? (
          (() => {
            const buildCheck = canBuildTycoonPad(hud, tycoon, 'factory_wooden_sword');
            return (
              <div className="arow flex flex-col items-center gap-2 rounded-[15px] p-3 text-center">
                <IconTile tone="orange" size="lg">
                  <WeaponIcon weaponId="woodenSword" className="h-8 w-8" />
                </IconTile>
                <div>
                  <div className="font-game text-[15px] font-extrabold text-[#26304d]">
                    {WEAPON_CATALOG.woodenSword.factoryNameAr}
                  </div>
                  <div className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-extrabold text-[#7a6d52]">
                    <span>سعر البيع:</span>
                    <span dir="ltr" className="text-[#c97a00] tabular-nums">
                      {getTycoonWeaponSellPrice('woodenSword', hud)}
                    </span>
                    <ArcadeCoin className="h-3.5 w-3.5" />
                  </div>
                </div>
                <BuyButton
                  wide
                  testId="modal-build-factory-btn"
                  state={buildCheck.ok ? 'ok' : 'no_gold'}
                  label={buildCheck.ok ? 'بناء المصنع' : 'ذهب غير كافٍ'}
                  cost={WEAPON_CATALOG.woodenSword.factoryPadCost}
                  onClick={() => onBuildPad('factory_wooden_sword')}
                />
              </div>
            );
          })()
        ) : (
          <>
            {/* Compact 3-column weapon selector strip (all 6 factories display full Arabic names) */}
            {builtFactoryIds.length > 1 && (
              <div
                data-testid="built-factory-tabs"
                className="grid grid-cols-3 gap-1"
              >
                {builtFactoryIds.map((wid) => {
                  const tabCfg = WEAPON_CATALOG[wid];
                  const tabInst = getWeaponFactoryInstance(tycoon, wid);
                  const isSel = wid === activeFactoryWeapon;
                  return (
                    <button
                      key={wid}
                      type="button"
                      data-testid={`factory-tab-${wid}`}
                      onClick={() => setSelectedFactory(wid)}
                      className={`flex items-center gap-1 rounded-[10px] border-2 px-1.5 py-1 text-right transition active:translate-y-0.5 cursor-pointer ${
                        isSel
                          ? 'arow-selected text-[#1a4596]'
                          : 'border-[#ecdcbc] bg-white text-[#4b5570] hover:border-[#b9945a]'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isSel
                            ? 'border-[#2f73e6] bg-[#2f73e6]/15'
                            : 'border-[#ecdcbc] bg-[#fff8ea]'
                        }`}
                      >
                        <WeaponIcon weaponId={wid} className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-game text-[10px] font-extrabold leading-tight">
                          {tabCfg.nameAr}
                        </span>
                        <span className="mt-0.5 flex items-center gap-[2px]" dir="ltr">
                          {[1, 2, 3, 4, 5].map((dot) => (
                            <span
                              key={dot}
                              className={`h-[3.5px] flex-1 rounded-full ${
                                dot <= tabInst.level ? 'bg-[#f48a12]' : 'bg-[#e5d9be]'
                              }`}
                            />
                          ))}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Compact Selected Factory Banner + 5 Stars */}
            <div
              key={isJuicing ? `card-${upgradeJuice.key}` : `card-${activeFactoryWeapon}`}
              className={`arow relative overflow-hidden rounded-[14px] px-2 py-1.5 ${
                isJuicing ? 'animate-arcade-pop' : ''
              }`}
            >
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
                      className={`animate-arcade-spark absolute rotate-45 rounded-[3px] bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 ${vec.size}`}
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <IconTile tone="orange" size="md">
                  <WeaponIcon weaponId={activeFactoryWeapon} className="h-6 w-6" />
                </IconTile>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate font-game text-[13.5px] font-extrabold text-[#26304d]">
                      {wCfg.factoryNameAr}
                    </h3>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#fff2cc] px-2 py-[1px] text-[10.5px] font-extrabold text-[#9a5c00]">
                      <ArcadeCoin className="h-3.5 w-3.5" />
                      <span dir="ltr" className="tabular-nums">
                        {sellPrice.toLocaleString('en-US')}
                      </span>
                    </span>
                  </div>
                  <div
                    data-testid="factory-level-badge"
                    aria-label={`المستوى ${lv} من 5`}
                    className="mt-0.5 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-0.5" dir="ltr">
                      {([1, 2, 3, 4, 5] as FactoryLevel[]).map((starLv) => {
                        const unlocked = starLv <= lv;
                        const justUnlocked = isJuicing && upgradeJuice.unlockedLevel === starLv;
                        return (
                          <Star
                            key={starLv}
                            className={`h-3.5 w-3.5 transition-transform ${
                              unlocked
                                ? 'fill-[#ffc21a] text-[#c97a00]'
                                : 'fill-[#ede3cc] text-[#d3c3a0]'
                            } ${justUnlocked ? 'animate-arcade-star-pop' : ''}`}
                          />
                        );
                      })}
                    </div>
                    <span dir="ltr" className="text-[10.5px] font-extrabold text-[#7a6d52] tabular-nums">
                      {lv >= 5 ? (isMechActive ? 'مزدوج ⚙' : '5/5 ★') : `${lv}/5`}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Row 1: Factory Production Upgrade */}
            <UpgradeRow
              icon={<Zap className="h-5 w-5 fill-white" strokeWidth={2.4} />}
              iconTone="orange"
              title="ترقية المصنع"
              pips={{ level: lv, max: 5, tone: 'orange' }}
              progress01={lv / 5}
              stats={
                <>
                  <StatChange
                    testId="factory-time-comparison"
                    icon={<Zap className="h-3 w-3 text-[#f48a12]" />}
                    from={`${formatSec(stats.productionSeconds)}ث`}
                    to={
                      nextStats
                        ? `${formatSec(nextStats.productionSeconds)}ث`
                        : isMechActive
                          ? `+${formatSec(lane2Sec)}ث`
                          : null
                    }
                  />
                  <StatChange
                    testId="factory-buffer-comparison"
                    icon={<Package className="h-3 w-3 text-[#2f73e6]" />}
                    from={effectiveCap}
                    to={nextStats ? nextStats.bufferCapacity : null}
                  />
                </>
              }
              action={
                <BuyButton
                  testId="upgrade-factory-btn"
                  state={factoryBuyState}
                  cost={upCheck.cost ?? 0}
                  lockLabel={`م.${upCheck.requiredPlayerLevel}`}
                  onClick={() => triggerUpgradeWithJuice(activeFactoryWeapon, lv + 1)}
                />
              }
            />

            {/* Row 1b: Mechanical Dual-Line Upgrade (Only at Factory Lv.5) */}
            {lv >= 5 && (
              <UpgradeRow
                testId="mechanical-upgrade-card"
                icon={<Cog className={`h-5 w-5 ${isMechActive ? 'animate-spin' : ''}`} strokeWidth={2.5} />}
                iconTone="gold"
                title="خط إنتاج مزدوج"
                stats={
                  <>
                    <StatChange from={`-28% (${formatSec(lane2Sec)}ث)`} />
                    <StatChange from="سعة 8" />
                  </>
                }
                action={
                  <BuyButton
                    testId="upgrade-mechanical-btn"
                    state={mechBuyState}
                    tone="orange"
                    maxLabel="مُفعّل"
                    cost={mechCheck.cost ?? wCfg.mechanicalUpgradeCost}
                    onClick={() => onUpgradeMechanical?.(activeFactoryWeapon)}
                  />
                }
              />
            )}

            {/* Row 2: Display Rack Capacity Upgrade */}
            {rackBuilt && (
              <UpgradeRow
                testId="rack-upgrade-card"
                icon={<Layers className="h-5 w-5" strokeWidth={2.6} />}
                iconTone="blue"
                title="تطوير الرفوف"
                badge={
                  <span dir="ltr" className="rounded-md bg-[#eef5ff] px-1.5 py-[1px] text-[9.5px] font-extrabold text-[#2f73e6]">
                    {builtRackCount}/2
                  </span>
                }
                pips={{ level: rackLv, max: 3, tone: 'blue' }}
                progress01={rackLv / 3}
                stats={
                  <StatChange
                    from={`${perRackCap}/رف`}
                    to={rackLv < 3 && rackCheck.nextCapacity ? `${rackCheck.nextCapacity}/رف` : null}
                  />
                }
                action={
                  <BuyButton
                    testId="upgrade-rack-btn"
                    state={rackBuyState}
                    cost={rackCheck.cost ?? 0}
                    onClick={() => onUpgradeRack?.(activeFactoryWeapon)}
                  />
                }
              />
            )}

            {/* Row 3: Military Supply Rack Upgrade */}
            {armyBuilt && adState && armyCheck && (
              <UpgradeRow
                testId="army-supply-rack-upgrade-card"
                icon={<Package className="h-5 w-5" strokeWidth={2.6} />}
                iconTone="red"
                title="رف إمداد الجيش"
                pips={{ level: adState.supplyRackLevel, max: 2, tone: 'red' }}
                progress01={adState.supplyRackLevel / 2}
                stats={
                  <StatChange
                    from={armyCap}
                    to={adState.supplyRackLevel < 2 ? armyCheck.nextCapacity : null}
                  />
                }
                action={
                  <BuyButton
                    testId="upgrade-army-supply-rack-btn"
                    state={armyBuyState}
                    tone="orange"
                    cost={armyCheck.cost}
                    onClick={() => onUpgradeArmySupplyRack?.()}
                  />
                }
              />
            )}
          </>
        )}
      </ArcadePopup>
    );
  }

  /* ===================== 4. PLAYER UPGRADE MODAL ===================== */
  const curSpeedLv = tycoon.playerSpeedLevel ?? 0;
  const curSpeed = getPlayerSpeedMultiplier(curSpeedLv);
  const speedCheck = canUpgradePlayerSpeed(hud.gold, curSpeedLv, tycoon.playerLevel);
  const speedBuyState: BuyState =
    curSpeedLv >= 3
      ? 'max'
      : speedCheck.ok
        ? 'ok'
        : speedCheck.reason === 'level_locked'
          ? 'locked'
          : 'no_gold';

  const curCarryLv = tycoon.playerCarryLevel;
  const curCarryCap = getPlayerCarryCapacity(curCarryLv);
  const carryCheck = canUpgradePlayerCarry(hud.gold, curCarryLv, tycoon.playerLevel);
  const carryBuyState: BuyState =
    curCarryLv >= 4
      ? 'max'
      : carryCheck.ok
        ? 'ok'
        : carryCheck.reason === 'level_locked'
          ? 'locked'
          : 'no_gold';

  const visiblePads = TYCOON_PAD_ORDER.filter(
    (padId) => tycoon.builtPads[padId] || isPadVisibleForPurchase(tycoon, padId),
  );

  return (
    <ArcadePopup
      title="التطوير"
      tone="green"
      icon={<ChevronsUp className="h-4 w-4" strokeWidth={3.2} />}
      gold={hud.gold}
      onClose={onClose}
      variant="sheet"
      maxWidth="max-w-[388px]"
    >
      {/* Row 1: Player Speed */}
      <UpgradeRow
        testId="player-speed-card"
        icon={<Gauge className="h-5 w-5" strokeWidth={2.6} />}
        iconTone="blue"
        title="سرعة الحركة"
        pips={{ level: curSpeedLv, max: 3, tone: 'blue' }}
        progress01={(curSpeedLv + 1) / 4}
        stats={
          <StatChange
            from={`${curSpeed.toFixed(2)}x`}
            to={curSpeedLv < 3 && speedCheck.nextSpeed ? `${speedCheck.nextSpeed.toFixed(2)}x` : null}
          />
        }
        action={
          <BuyButton
            testId="upgrade-player-speed-btn"
            state={speedBuyState}
            cost={speedCheck.cost ?? 0}
            lockLabel={`م.${speedCheck.requiredPlayerLevel}`}
            onClick={onUpgradePlayerSpeed}
          />
        }
      />

      {/* Row 2: Player Carry Capacity */}
      <UpgradeRow
        testId="player-carry-card"
        icon={<Package className="h-5 w-5" strokeWidth={2.6} />}
        iconTone="green"
        title="سعة الحمل"
        pips={{ level: Math.max(0, curCarryLv - 1), max: 3, tone: 'green' }}
        progress01={curCarryLv / 4}
        stats={
          <StatChange
            from={curCarryCap}
            to={curCarryLv < 4 && carryCheck.nextCapacity ? carryCheck.nextCapacity : null}
          />
        }
        action={
          <BuyButton
            testId="upgrade-player-carry-btn"
            state={carryBuyState}
            cost={carryCheck.cost ?? 0}
            lockLabel={`م.${carryCheck.requiredPlayerLevel}`}
            onClick={onUpgradePlayerCarry}
          />
        }
      />

      {/* Hall 1 Expansion Readiness Tracker */}
      {!tycoon.builtPads.hall_2_expansion && tycoon.builtPads.factory_wooden_sword && (() => {
        const gate = getHall1ExpansionReadiness(tycoon);
        const items: Array<{ label: string; value: string; done: boolean }> = [
          { label: 'مصانع القاعة 1', value: `${gate.factoriesBuilt}/${gate.factoriesTotal}`, done: gate.factoriesBuilt >= gate.factoriesTotal },
          { label: 'رفوف القاعة 1', value: `${gate.racksBuilt}/${gate.racksTotal}`, done: gate.racksBuilt >= gate.racksTotal },
          { label: 'ترقية المصانع', value: `${gate.factoriesUpgraded}/${gate.factoriesTotal}`, done: gate.factoriesUpgraded >= gate.factoriesTotal },
          { label: 'ترقية الرفوف', value: `${gate.racksUpgraded}/${gate.factoriesTotal}`, done: gate.racksUpgraded >= gate.factoriesTotal },
          { label: 'الكاشير والموظفين', value: `${(gate.cashierBuilt ? 1 : 0) + (gate.hrRoomBuilt ? 1 : 0)}/2`, done: gate.cashierBuilt && gate.hrRoomBuilt },
          { label: 'مستوى اللاعب', value: `${gate.playerLevel}/${gate.requiredPlayerLevel}`, done: gate.playerLevel >= gate.requiredPlayerLevel },
        ];
        return (
          <div data-testid="hall2-readiness-card" className="arow rounded-[14px] p-2">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 font-game text-[11.5px] font-extrabold text-[#26304d]">
                <Lock className="h-3 w-3 text-[#f48a12]" />
                متطلبات القاعة الثانية
              </span>
              <span
                className={`rounded-full px-2 py-[1px] text-[9.5px] font-extrabold ${
                  gate.ready ? 'bg-[#e3f9dc] text-[#237a1f]' : 'bg-[#fff2cc] text-[#9a5c00]'
                }`}
              >
                {gate.ready ? 'جاهز ✓' : 'قيد التقدم'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1">
              {items.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between rounded-md px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                    item.done
                      ? 'bg-[#e9fae4] text-[#237a1f]'
                      : 'bg-[#f6efe0] text-[#5b627a]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span dir="ltr" className="shrink-0 tabular-nums">
                    {item.done ? '✓' : item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Compact Build Pads Grid */}
      {visiblePads.length > 0 && (
        <div className="pt-0.5">
          <div className="mb-1 px-1 font-game text-[11px] font-extrabold text-[#6b5c42]">
            توسعات المتجر
          </div>
          <div className="grid grid-cols-2 gap-1">
            {visiblePads.map((padId) => {
              const def = TYCOON_BUILD_PADS[padId];
              const built = tycoon.builtPads[padId];
              const check = canBuildTycoonPad(hud, tycoon, padId);
              const isRoyal = padId === 'hall_2_expansion' || padId === 'army_drive_thru';
              return (
                <div
                  key={padId}
                  className={`flex items-center justify-between gap-1 rounded-[11px] border-2 px-1.5 py-1 ${
                    built
                      ? 'border-[#b9e6b2] bg-[#f2fdf0]'
                      : isRoyal
                        ? 'border-[#f2b01e] bg-[#fff8dc]'
                        : 'border-[#ecdcbc] bg-white'
                  }`}
                >
                  <span className="truncate font-game text-[10.5px] font-extrabold text-[#26304d]">
                    {def.titleAr}
                  </span>
                  {built ? (
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#3fbb33] text-white">
                      <Check className="h-2.5 w-2.5" strokeWidth={3.5} />
                    </span>
                  ) : (
                    <button
                      type="button"
                      data-testid={`build-pad-btn-${padId}`}
                      disabled={!check.ok}
                      onClick={() => onBuildPad(padId)}
                      className={`abtn ${
                        check.ok ? (isRoyal ? 'abtn-orange' : 'abtn-green') : 'abtn-gray'
                      } h-7 shrink-0 !rounded-[8px] !border-2 px-1.5 font-game`}
                    >
                      <ArcadeCoin className="h-3 w-3" />
                      <span
                        dir="ltr"
                        className={`whitespace-nowrap txt-stroke-sm ${
                          check.ok ? (isRoyal ? 'stroke-orange' : 'stroke-green') : 'stroke-gray'
                        } text-[10.5px] font-extrabold tabular-nums`}
                      >
                        {formatCompact(def.cost)}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ArcadePopup>
  );
};
