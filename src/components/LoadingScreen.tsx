import React from 'react';
import { AlertTriangle, Crown, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import {
  AssetLoadProgressSnapshot,
  LoadingGateEvaluation,
} from '../game/assetLoadingSystem';

interface LoadingScreenProps {
  visible: boolean;
  language: 'ar' | 'en';
  titleAr?: string;
  titleEn?: string;
  subtitleAr?: string;
  subtitleEn?: string;
  snapshot: AssetLoadProgressSnapshot;
  gate: LoadingGateEvaluation;
  onRetry: () => void;
}

/**
 * Real Asset Loading Screen:
 * - Displays actual asset completion counts and progress (never timer-only).
 * - Respects the mandatory minimum duration while continuing until all essential
 *   GLB models, textures, and materials are prepared.
 * - Shows a clear error message with Retry whenever an essential asset fails.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  visible,
  language,
  titleAr = 'إمبراطورية الأسلحة الوسطى',
  titleEn = 'Medieval Weapon Empire',
  subtitleAr = 'جاري تجهيز المجسمات والخامات والمواد ثلاثية الأبعاد...',
  subtitleEn = 'Preparing 3D models, textures, and materials...',
  snapshot,
  gate,
  onRetry,
}) => {
  if (!visible) return null;

  const isAr = language === 'ar';
  const pct = gate.displayPercent;
  const activeText = isAr ? snapshot.activeLabelAr : snapshot.activeLabelEn;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="game-loading-screen"
      className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-gradient-to-b from-[#132248] via-[#1c3266] to-[#0e1730] px-4 py-6 font-game text-white select-none"
    >
      {/* Subtle warm radial glow behind emblem */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(255,210,77,0.18),transparent_58%)]" />

      <div className="relative z-10 flex w-full max-w-[408px] flex-col items-center rounded-[26px] border-[3px] border-[#ffd84d] bg-[#162347]/95 px-5 py-6 shadow-[0_8px_0_#0b1228,0_18px_40px_rgba(0,0,0,0.55)]">
        {/* Royal Crest Emblem */}
        <div className="relative mb-3 flex h-16 w-16 items-center justify-center rounded-[20px] border-[3px] border-[#fff3a6] bg-gradient-to-b from-[#ffe27a] to-[#e6920c] shadow-[0_4px_0_#8a5200]">
          <Crown className="h-9 w-9 text-white drop-shadow-[0_2px_0_#7a4200]" strokeWidth={2.5} />
          <Sparkles className="absolute -right-2 -top-2 h-5 w-5 text-[#fff3a6]" />
        </div>

        <h1 className="text-center text-[20px] sm:text-[22px] font-extrabold leading-tight text-[#ffe27a] drop-shadow-[0_2px_0_#0b1228]">
          {isAr ? titleAr : titleEn}
        </h1>
        <p className="mt-1 text-center text-[12px] font-bold text-[#d4e2ff]">
          {isAr ? subtitleAr : subtitleEn}
        </p>

        {/* Real Progress Bar */}
        <div className="mt-5 w-full">
          <div className="mb-1.5 flex items-center justify-between text-[12px] font-extrabold">
            <span className="truncate text-[#e6efff]">{activeText}</span>
            <span
              dir="ltr"
              data-testid="loading-progress-percent"
              className="shrink-0 tabular-nums text-[#ffe27a]"
            >
              {pct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative h-5 w-full overflow-hidden rounded-full border-[2.5px] border-[#0b1228] bg-[#0f1a36] shadow-inner"
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ease-out ${
                gate.hasError
                  ? 'bg-gradient-to-r from-[#e2392d] to-[#ff7a6b]'
                  : 'bg-gradient-to-r from-[#f2a818] via-[#ffd84d] to-[#7ee85a]'
              }`}
              style={{ width: `${Math.max(4, pct)}%` }}
            />
            <div className="pointer-events-none absolute inset-x-2 top-[3px] h-[30%] rounded-full bg-white/35" />
          </div>

          {/* Honest Asset Counter */}
          <div className="mt-2 flex items-center justify-between text-[11px] font-bold text-[#b8c9ee]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#7ee85a]" strokeWidth={2.8} />
              <span data-testid="loading-asset-counter">
                {isAr
                  ? `الأصول الجاهزة: ${snapshot.requiredLoaded} / ${snapshot.requiredTotal}`
                  : `Assets Ready: ${snapshot.requiredLoaded} / ${snapshot.requiredTotal}`}
              </span>
            </span>
            <span>
              {gate.hasError
                ? isAr
                  ? 'تعذّر التحميل'
                  : 'Load Failed'
                : snapshot.allEssentialReady
                  ? isAr
                    ? 'تم تجهيز جميع الأصول ✓'
                    : 'All Assets Verified ✓'
                  : isAr
                    ? 'جاري التحميل الفعلي...'
                    : 'Loading Assets...'}
            </span>
          </div>
        </div>

        {/* Error Panel with Retry */}
        {gate.hasError && (
          <div
            data-testid="loading-error-panel"
            className="mt-4 w-full rounded-[16px] border-2 border-[#ff7a6b] bg-[#3a1620]/95 p-3 text-center"
          >
            <div className="flex items-center justify-center gap-1.5 text-[13px] font-extrabold text-[#ffb4ab]">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={2.8} />
              <span>
                {isAr
                  ? 'فشل تحميل بعض الأصول الأساسية للمشهد'
                  : 'Failed to load essential scene assets'}
              </span>
            </div>
            <p className="mt-1 text-[11px] font-bold text-[#ffd6d1]">
              {snapshot.failedAssets
                .slice(0, 3)
                .map((a) => (isAr ? a.labelAr : a.labelEn))
                .join(' • ')}
            </p>
            <button
              type="button"
              data-testid="loading-retry-btn"
              onClick={onRetry}
              className="abtn abtn-gold mt-3 h-10 w-full !rounded-[12px] !border-2"
            >
              <RefreshCw className="h-4 w-4 text-white drop-shadow-[0_1px_0_#7a4a00]" strokeWidth={2.8} />
              <span className="txt-stroke-sm stroke-gold text-[13.5px] font-extrabold">
                {isAr ? 'إعادة المحاولة' : 'Retry Loading'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
