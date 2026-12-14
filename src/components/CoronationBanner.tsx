import React, { useEffect } from 'react';
import { Crown, Map as MapIcon, Sparkles, X } from 'lucide-react';

interface CoronationBannerProps {
  visible: boolean;
  language: 'ar' | 'en';
  onOpenWorldMap: () => void;
  onDismiss: () => void;
}

/**
 * Compact royal coronation notification pinned to the top of the screen.
 * Intentionally non-blocking (pointer-events-none wrapper) with no center modal
 * so the player keeps full freedom inside the 3D workshop.
 */
export const CoronationBanner: React.FC<CoronationBannerProps> = ({
  visible,
  language,
  onOpenWorldMap,
  onDismiss,
}) => {
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 9000);
    return () => window.clearTimeout(timer);
  }, [visible, onDismiss]);

  if (!visible) return null;

  const isAr = language === 'ar';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      data-testid="stage1-coronation-banner"
      className="pointer-events-none fixed inset-x-0 top-14 sm:top-16 z-40 flex justify-center px-3 font-game"
    >
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-auto anim-panel-in relative flex max-w-[440px] items-center gap-2.5 rounded-[18px] border-[3px] border-[#ffd84d] bg-gradient-to-b from-[#23325b]/96 via-[#1a2547]/96 to-[#131b36]/96 px-3 py-2 shadow-[0_4px_0_#8a5200,0_10px_24px_rgba(8,12,28,0.48)]"
      >
        {/* Subtle festive top sheen */}
        <div className="pointer-events-none absolute inset-x-3 top-0.5 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#fff3a6]/80 to-transparent" />

        <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-[#fff3a6] bg-gradient-to-b from-[#ffe27a] to-[#e6980c] shadow-[0_2px_0_#8a5200]">
          <Crown className="h-5 w-5 text-white drop-shadow-[0_1.5px_0_#7a4200]" strokeWidth={2.7} />
          <Sparkles className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 text-[#fff3a6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] sm:text-[14px] font-extrabold leading-tight text-[#ffe27a] drop-shadow-[0_1.5px_0_#0d1428]">
            {isAr
              ? 'تم ختم المرحلة الأولى — سيد ورشة المملكة!'
              : 'Stage 1 Mastered — Royal Workshop Sovereign!'}
          </div>
          <div className="mt-0.5 truncate text-[11px] font-bold leading-snug text-[#dfe8ff]">
            {isAr
              ? 'فُتحت بوابة السوق الكبير في الساحة وعلى الخريطة'
              : 'Grand Market Gate unlocked in the courtyard & World Map'}
          </div>
        </div>

        <button
          type="button"
          data-testid="coronation-open-map-btn"
          onClick={() => {
            onDismiss();
            onOpenWorldMap();
          }}
          className="abtn abtn-gold h-8 shrink-0 !rounded-[10px] !border-2 px-2.5 text-[11.5px] font-extrabold"
        >
          <MapIcon className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_0_#7a4a00]" strokeWidth={2.8} />
          <span className="whitespace-nowrap txt-stroke-sm stroke-gold">
            {isAr ? 'الخريطة' : 'Map'}
          </span>
        </button>

        <button
          type="button"
          aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss'}
          onClick={onDismiss}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white/80 hover:bg-white/20 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
};
