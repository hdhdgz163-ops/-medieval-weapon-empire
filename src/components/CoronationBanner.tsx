import React from 'react';
import { Crown, Map, X } from 'lucide-react';
import type { LanguageCode } from '../game/types';

export interface CoronationBannerProps {
  visible: boolean;
  language: LanguageCode;
  onOpenWorldMap: () => void;
  onDismiss: () => void;
}

export const CoronationBanner: React.FC<CoronationBannerProps> = ({
  visible,
  language,
  onOpenWorldMap,
  onDismiss,
}) => {
  if (!visible) return null;
  const isAr = language === 'ar';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center px-3"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="pointer-events-auto relative flex w-full max-w-md flex-col items-center gap-2.5 rounded-[22px] border-[3px] border-[#1d2747] bg-[#fff7e2] px-4 py-3.5 text-center shadow-[0_8px_0_rgba(29,39,71,0.35)]">
        <button
          type="button"
          onClick={onDismiss}
          aria-label={isAr ? 'إغلاق' : 'Dismiss'}
          className="absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#1d2747] bg-[#f4e4c1] text-[#1d2747] transition-transform active:scale-95"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border-2 border-[#1d2747] bg-gradient-to-b from-[#ffe27a] to-[#f2b01e] text-[#1d2747] shadow-[0_3px_0_#b86a00]">
          <Crown className="h-6 w-6" />
        </div>

        <div>
          <h2 className="font-game text-lg font-extrabold text-[#1d2747]">
            {isAr ? 'تم ختم المرحلة الأولى!' : 'Stage 1 Mastered!'}
          </h2>
          <p className="mt-0.5 text-xs font-bold text-[#5d4a2f]">
            {isAr
              ? 'أصبحت سيد ورشة المملكة — بوابة السوق الكبير مفتوحة الآن!'
              : 'You are the Royal Workshop Sovereign — the Grand Market Gate is now open!'}
          </p>
        </div>

        <div className="flex w-full items-center justify-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onOpenWorldMap}
            className="abtn abtn-gold flex flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-[#1d2747] px-3 py-2 text-sm font-extrabold text-[#1d2747]"
          >
            <Map className="h-4 w-4" />
            <span>{isAr ? 'افتح خريطة العالم' : 'Open World Map'}</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="abtn abtn-gray rounded-xl border-2 border-[#1d2747] px-3.5 py-2 text-sm font-bold text-[#1d2747]"
          >
            {isAr ? 'متابعة' : 'Continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
