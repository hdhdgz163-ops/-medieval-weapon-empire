import React from 'react';
import { RackCategoryId } from '../../game/types';
import { StoneAxeSvg, StoneDaggerSvg, StoneSwordSvg } from '../WeaponIcons';

export const TIER_FRAME_STYLES: Record<1 | 2 | 3 | 4, string> = {
  1: 'border-[#8b6b4a]/50 bg-[#140e09]',
  2: 'border-[#5aa7e6]/55 bg-[#111b24]',
  3: 'border-[#e67e22]/65 bg-[#22150d]',
  4: 'border-[#f3c45d]/85 bg-[#251724]',
};

export const TIER_TEXT_STYLES: Record<1 | 2 | 3 | 4, string> = {
  1: 'text-[#d8c8af]',
  2: 'text-[#9ed0ff]',
  3: 'text-[#ffb870]',
  4: 'text-[#f7cb67]',
};

export const CategoryIcon: React.FC<{ category: RackCategoryId | 'all'; className?: string }> = ({
  category,
  className = 'w-4 h-4',
}) => {
  switch (category) {
    case 'swords':
      return <StoneSwordSvg className={className} />;
    case 'daggers':
      return <StoneDaggerSvg className={className} />;
    case 'heavy':
      return <StoneAxeSvg className={className} />;
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" opacity="0.9" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" fill="currentColor" opacity="0.9" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" opacity="0.9" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" fill="currentColor" opacity="0.9" />
        </svg>
      );
  }
};

export const DetailHeader: React.FC<{
  title: string;
  subtitle?: string;
  backLabel: string;
  dir: 'rtl' | 'ltr';
  onBack: () => void;
}> = ({ title, subtitle, backLabel, dir, onBack }) => (
  <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#d9a243]/20">
    <button
      type="button"
      data-testid="detail-back-btn"
      onClick={onBack}
      className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#241a13] hover:bg-[#2f2219] border border-[#d9a243]/35 text-xs sm:text-sm font-extrabold text-[#f3c45d] flex items-center gap-1.5 cursor-pointer shrink-0 transition-transform active:scale-[0.98]"
    >
      <svg
        viewBox="0 0 24 24"
        className={`w-4 h-4 shrink-0 ${dir === 'rtl' ? 'rotate-180' : ''}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 18l-6-6 6-6" />
      </svg>
      <span>{backLabel}</span>
    </button>

    <div className="min-w-0 text-end">
      <h3 className="font-extrabold text-sm sm:text-base text-[#fdf5e6] truncate">{title}</h3>
      {subtitle && <p className="text-[11px] text-[#bba88a] truncate">{subtitle}</p>}
    </div>
  </div>
);

export const ChevronIcon: React.FC<{ dir: 'rtl' | 'ltr'; className?: string }> = ({
  dir,
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 24 24"
    className={`${className} ${dir === 'rtl' ? 'rotate-180' : ''}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 18l6-6-6-6" />
  </svg>
);
