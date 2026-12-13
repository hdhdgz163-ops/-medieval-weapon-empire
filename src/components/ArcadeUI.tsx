import React from 'react';
import { Lock, Star, X } from 'lucide-react';

/* ============================================================================
 * Arcade Kingdom UI kit — shared building blocks for the casual idle-arcade
 * look (compact cream popups, navy outlines, chunky 3D buy buttons).
 * ========================================================================== */

export type ArcadeTone = 'green' | 'orange' | 'blue' | 'purple' | 'red' | 'gold' | 'gray';

const TONE_STROKE: Record<ArcadeTone, string> = {
  green: 'stroke-green',
  orange: 'stroke-orange',
  blue: 'stroke-blue',
  purple: 'stroke-purple',
  red: 'stroke-red',
  gold: 'stroke-gold',
  gray: 'stroke-gray',
};

export const strokeFor = (tone: ArcadeTone) => TONE_STROKE[tone];

/** Glossy cartoon gold coin (thick outline, star stamp). */
export const ArcadeCoin: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 32 32" className={`inline-block shrink-0 ${className}`} aria-hidden="true">
    <circle cx="16" cy="17" r="13" fill="#b86a00" />
    <circle cx="16" cy="15.5" r="13" fill="#ffc21a" stroke="#8a4f00" strokeWidth="2" />
    <circle cx="16" cy="15.5" r="9.2" fill="#ffd84d" stroke="#e59a00" strokeWidth="1.6" />
    <path
      d="M16 9.6l1.9 3.9 4.2.6-3 3 .7 4.2L16 19.3l-3.8 2 .7-4.2-3-3 4.2-.6z"
      fill="#fff3b0"
      stroke="#d48700"
      strokeWidth="1"
      strokeLinejoin="round"
    />
    <ellipse cx="11" cy="9.5" rx="3.6" ry="1.8" fill="#ffffff" opacity="0.7" transform="rotate(-30 11 9.5)" />
  </svg>
);

/** Big outlined game star used for the player level badge. */
export const ArcadeStar: React.FC<{ className?: string; children?: React.ReactNode }> = ({
  className = 'h-11 w-11',
  children,
}) => (
  <div className={`relative flex shrink-0 items-center justify-center ${className}`}>
    <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full drop-shadow-[0_3px_0_rgba(20,28,60,0.55)]" aria-hidden="true">
      <path
        d="M24 3.5l6 12.6 13.8 1.9-10 9.6 2.5 13.7L24 34.8l-12.3 6.5 2.5-13.7-10-9.6 13.8-1.9z"
        fill="#ffcf2e"
        stroke="#1d2747"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M24 8.5l4.4 9.2 10 1.4-7.3 7"
        fill="none"
        stroke="#fff3a6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.9"
      />
    </svg>
    <span className="relative z-10 font-game txt-stroke-sm text-[15px] font-extrabold leading-none" dir="ltr">
      {children}
    </span>
  </div>
);

/** Square colored icon tile used at the start of each upgrade row. */
export const IconTile: React.FC<{
  tone: ArcadeTone;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}> = ({ tone, children, size = 'md' }) => {
  const dim =
    size === 'lg'
      ? 'h-12 w-12 rounded-[14px]'
      : size === 'sm'
        ? 'h-8 w-8 rounded-[10px]'
        : 'h-9 w-9 rounded-[11px]';
  return (
    <div
      className={`abtn abtn-${tone} ${dim} pointer-events-none shrink-0 !cursor-default !gap-0 !border-2 text-white`}
      style={{ boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45), 0 2.5px 0 var(--abtn-edge)' }}
    >
      {children}
    </div>
  );
};

const PROGRESS_FILL_CLASS: Record<ArcadeTone, string> = {
  green: 'bg-gradient-to-b from-[#8ef060] to-[#3fbb33]',
  orange: 'bg-gradient-to-b from-[#ffc955] to-[#f48a12]',
  blue: 'bg-gradient-to-b from-[#6cb6ff] to-[#2f73e6]',
  purple: 'bg-gradient-to-b from-[#c49bff] to-[#7e4ee0]',
  red: 'bg-gradient-to-b from-[#ff7a6b] to-[#e2392d]',
  gold: 'bg-gradient-to-b from-[#ffe27a] to-[#f2b01e]',
  gray: 'bg-gradient-to-b from-[#c8ccd6] to-[#9aa0ae]',
};

/** Lightweight glossy progress bar used inside compact upgrade cards. */
export const ArcadeProgressBar: React.FC<{
  value01: number;
  tone?: ArcadeTone;
  className?: string;
}> = ({ value01, tone = 'green', className = '' }) => {
  const pct = Math.max(0, Math.min(100, Math.round(value01 * 100)));
  return (
    <div className={`aprogress-track ${className}`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className={`aprogress-fill ${PROGRESS_FILL_CLASS[tone]}`} style={{ width: `${pct}%` }} />
    </div>
  );
};

/** Segmented level pips (e.g. ▮▮▯). */
export const LevelPips: React.FC<{ level: number; max: number; tone?: ArcadeTone }> = ({
  level,
  max,
  tone = 'green',
}) => {
  const fill =
    tone === 'blue'
      ? 'bg-gradient-to-b from-[#6cb6ff] to-[#2f73e6] border-[#1a4596]'
      : tone === 'orange'
        ? 'bg-gradient-to-b from-[#ffc955] to-[#f48a12] border-[#a14f00]'
        : tone === 'purple'
          ? 'bg-gradient-to-b from-[#c49bff] to-[#7e4ee0] border-[#4a2896]'
          : tone === 'red'
            ? 'bg-gradient-to-b from-[#ff7a6b] to-[#e2392d] border-[#951f16]'
            : tone === 'gold'
              ? 'bg-gradient-to-b from-[#ffe27a] to-[#f2b01e] border-[#9a6400]'
              : 'bg-gradient-to-b from-[#8ef060] to-[#3fbb33] border-[#237a1f]';
  return (
    <div className="inline-flex items-center gap-[3px]" aria-label={`${level}/${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={`h-[7px] w-[14px] rounded-full border-[1.5px] ${
            i < level ? fill : 'border-[#d8c7a4] bg-[#efe4cc]'
          }`}
        />
      ))}
    </div>
  );
};

export type BuyState = 'ok' | 'no_gold' | 'locked' | 'max';

/** Chunky green buy button with cost (grays out when unaffordable). */
export const BuyButton: React.FC<{
  state: BuyState;
  cost?: number;
  lockLabel?: string;
  maxLabel?: string;
  label?: string;
  tone?: ArcadeTone;
  testId?: string;
  onClick?: () => void;
  wide?: boolean;
}> = ({ state, cost = 0, lockLabel, maxLabel = 'الأقصى', label, tone = 'green', testId, onClick, wide = false }) => {
  const size = wide ? 'h-10 w-full px-3.5' : 'h-9 min-w-[82px] px-2';
  if (state === 'max') {
    return (
      <div
        data-testid={testId}
        className={`abtn abtn-gold ${size} pointer-events-none !cursor-default !rounded-[11px] !border-2`}
      >
        <Star className="h-3.5 w-3.5 fill-white text-white drop-shadow-[0_1px_0_#7a4a00]" />
        <span className="whitespace-nowrap font-game txt-stroke-sm stroke-gold text-[12px] font-extrabold">{maxLabel}</span>
      </div>
    );
  }
  const enabled = state === 'ok';
  const btnTone: ArcadeTone = enabled ? tone : 'gray';
  return (
    <button
      type="button"
      data-testid={testId}
      disabled={!enabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`abtn abtn-${btnTone} ${size} !rounded-[11px] !border-2 font-game`}
    >
      {state === 'locked' ? (
        <>
          <Lock className="h-3.5 w-3.5 shrink-0 text-white drop-shadow-[0_1px_0_#5b606b]" strokeWidth={3} />
          <span className="whitespace-nowrap txt-stroke-sm stroke-gray text-[12px] font-extrabold">{lockLabel}</span>
        </>
      ) : (
        <>
          {label && (
            <span className={`whitespace-nowrap txt-stroke-sm ${strokeFor(btnTone)} text-[13px] font-extrabold`}>{label}</span>
          )}
          {cost > 0 && (
            <>
              <ArcadeCoin className={wide ? 'h-5 w-5' : 'h-4 w-4'} />
              <span
                dir="ltr"
                className={`whitespace-nowrap txt-stroke-sm ${strokeFor(btnTone)} ${wide ? 'text-[15px]' : 'text-[13px]'} font-extrabold tabular-nums`}
              >
                {formatCompact(cost)}
              </span>
            </>
          )}
        </>
      )}
    </button>
  );
};

/** Compact number formatting like idle games: 1.2K, 3.4M. */
export const formatCompact = (n: number): string => {
  const v = Math.round(n);
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (v >= 10_000) return `${(v / 1000).toFixed(v >= 100_000 ? 0 : 1).replace(/\.0$/, '')}K`;
  return v.toLocaleString('en-US');
};

/** Small stat chip: icon + "old ◀ new". */
export const StatChange: React.FC<{
  icon?: React.ReactNode;
  from: React.ReactNode;
  to?: React.ReactNode | null;
  testId?: string;
}> = ({ icon, from, to, testId }) => (
  <span
    data-testid={testId}
    className="inline-flex items-center gap-1 rounded-md bg-[#f4ead6] px-1.5 py-[1px] text-[10.5px] font-extrabold leading-tight text-[#5b5f73]"
  >
    {icon}
    <span className="tabular-nums text-[#2b3150]">{from}</span>
    {to !== undefined && to !== null && (
      <>
        <span className="text-[#3fbb33]">◀</span>
        <span className="tabular-nums text-[#2f9e27]">{to}</span>
      </>
    )}
  </span>
);

/** One compact upgrade row: [icon] title/pips/progress/stats [buy]. */
export const UpgradeRow: React.FC<{
  testId?: string;
  icon: React.ReactNode;
  iconTone: ArcadeTone;
  title: React.ReactNode;
  badge?: React.ReactNode;
  pips?: { level: number; max: number; tone?: ArcadeTone };
  progress01?: number;
  stats?: React.ReactNode;
  action: React.ReactNode;
}> = ({ testId, icon, iconTone, title, badge, pips, progress01, stats, action }) => (
  <div data-testid={testId} className="arow flex items-center gap-2 rounded-[14px] px-2 py-1.5">
    <IconTile tone={iconTone} size="md">{icon}</IconTile>
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-1">
        <span className="font-game text-[13px] font-extrabold leading-tight text-[#26304d]">{title}</span>
        {badge}
      </div>
      {(pips || progress01 !== undefined) && (
        <div className="mt-1 flex items-center gap-1.5">
          {pips && <LevelPips level={pips.level} max={pips.max} tone={pips.tone ?? iconTone} />}
          {progress01 !== undefined && (
            <ArcadeProgressBar value01={progress01} tone={pips?.tone ?? iconTone} className="max-w-[96px]" />
          )}
        </div>
      )}
      {stats && <div className="mt-1 flex flex-wrap items-center gap-1">{stats}</div>}
    </div>
    <div className="shrink-0">{action}</div>
  </div>
);

/** Red round close button with white X (overlaps the panel corner). */
export const CloseButton: React.FC<{
  onClose: () => void;
  className?: string;
  testId?: string;
}> = ({
  onClose,
  className = 'absolute -top-2.5 -left-2',
  testId = 'tycoon-modal-close',
}) => (
  <button
    type="button"
    onClick={onClose}
    data-testid={testId}
    aria-label="إغلاق"
    className={`abtn abtn-red z-30 h-8 w-8 !rounded-full !border-[2.5px] ${className}`}
    style={{ borderColor: '#ffffff', boxShadow: '0 2.5px 0 #951f16, 0 4px 10px rgba(0,0,0,0.28)' }}
  >
    <X className="h-4 w-4 text-white drop-shadow-[0_1px_0_#951f16]" strokeWidth={4} />
  </button>
);

/** Gold balance chip shown inside popups. */
export const GoldChip: React.FC<{ gold: number }> = ({ gold }) => (
  <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#1d2747] bg-[#26304d] py-[1px] pl-2 pr-1 shadow-[0_2px_0_#1d2747]">
    <ArcadeCoin className="h-4 w-4" />
    <span dir="ltr" className="font-game txt-stroke-sm text-[12px] font-extrabold tabular-nums">
      {Math.round(gold).toLocaleString('en-US')}
    </span>
  </div>
);

/**
 * Compact Pizza-Ready style popup:
 * - variant="sheet" (default): lightweight lower-half sheet leaving the live 3D shop clearly visible above.
 * - variant="card": compact floating card for quick alerts (offline reward, golden customer, pause).
 */
export const ArcadePopup: React.FC<{
  title: string;
  tone: ArcadeTone;
  icon?: React.ReactNode;
  gold?: number;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  variant?: 'sheet' | 'card';
  closeTestId?: string;
  dialogTestId?: string;
}> = ({
  title,
  tone,
  icon,
  gold,
  onClose,
  children,
  maxWidth = 'max-w-[388px]',
  variant = 'sheet',
  closeTestId = 'tycoon-modal-close',
  dialogTestId,
}) => {
  const isSheet = variant === 'sheet';
  return (
    <div
      className={`anim-fade-in fixed inset-0 z-50 flex justify-center ${
        isSheet
          ? 'items-end bg-gradient-to-t from-[#080d1a]/52 via-[#0a1020]/14 to-transparent px-2 pb-2 pt-16 sm:px-4 sm:pb-3'
          : 'items-end bg-[#0a1020]/35 px-3 pb-5 pt-12 sm:items-center sm:p-4'
      }`}
      dir="rtl"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-testid={dialogTestId}
        className={`${isSheet ? 'anim-sheet-in' : 'anim-panel-in'} relative w-full ${maxWidth} pt-4`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Ribbon Header */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3">
          <div className="flex items-center gap-1.5">
            {gold !== undefined && (
              <div className="pointer-events-auto">
                <GoldChip gold={gold} />
              </div>
            )}
          </div>
          <div
            className={`abtn abtn-${tone} pointer-events-none !cursor-default h-9 !rounded-[13px] !border-[2.5px] px-3.5`}
            style={{
              borderColor: '#1d2747',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45), 0 3px 0 #1d2747',
            }}
          >
            {icon && <span className="text-white drop-shadow-[0_1.5px_0_rgba(29,39,71,0.8)]">{icon}</span>}
            <h2 className={`whitespace-nowrap font-game txt-stroke-sm ${strokeFor(tone)} text-[16px] font-extrabold leading-none`}>
              {title}
            </h2>
          </div>
          <div className="w-8 shrink-0" />
        </div>

        <CloseButton onClose={onClose} testId={closeTestId} className="absolute top-0.5 left-1.5" />

        <div
          className={`${
            isSheet ? 'apanel-sheet rounded-[22px]' : 'apanel-body rounded-[22px]'
          } relative px-2.5 pb-2.5 pt-7`}
        >
          <div
            className={`no-scrollbar space-y-1.5 overflow-y-auto px-0.5 pb-0.5 pt-0.5 ${
              isSheet ? 'max-h-[45vh] sm:max-h-[48vh]' : 'max-h-[54vh]'
            }`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
