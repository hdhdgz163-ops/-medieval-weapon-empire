import React from 'react';
import { STRINGS } from '../game/i18n';
import { LanguageCode } from '../game/types';

interface TitleScreenProps {
  language: LanguageCode;
  hasSavedProgress: boolean;
  savedGold: number;
  savedServed: number;
  showHints: boolean;
  onPlay: () => void;
  onContinue: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  language,
  hasSavedProgress,
  savedGold,
  savedServed,
  showHints,
  onPlay,
  onContinue,
  onOpenSettings,
}) => {
  const t = STRINGS[language];

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-hud-padding px-4 py-5 sm:px-8 sm:py-7"
      style={{
        background:
          'linear-gradient(180deg, rgba(16, 10, 7, 0.82) 0%, rgba(16, 10, 7, 0.14) 36%, rgba(16, 10, 7, 0.14) 62%, rgba(16, 10, 7, 0.88) 100%)',
      }}
    >
      {/* TOP: Original Medieval Crest Emblem & Title Lockup */}
      <div className="flex flex-col items-center text-center pt-1 sm:pt-3 animate-modal-pop">
        <div className="flex flex-col items-center gap-2">
          <svg
            viewBox="0 0 88 88"
            className="w-16 h-16 sm:w-20 sm:h-20 drop-shadow-[0_6px_16px_rgba(0,0,0,0.75)]"
            aria-hidden="true"
          >
            {/* Outer golden crown finials */}
            <path
              d="M28 14L35 6L44 12L53 6L60 14H28Z"
              fill="#f3c45d"
              stroke="#4d2c0b"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Guild Shield */}
            <path
              d="M44 14L16 23V44C16 61.5 28 74.5 44 81C60 74.5 72 61.5 72 44V23L44 14Z"
              fill="#2a1b12"
              stroke="#e5b34b"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path
              d="M44 20L22 27V44C22 57.5 31.5 68 44 73.5C56.5 68 66 57.5 66 44V27L44 20Z"
              fill="#3d271a"
              stroke="#9a6827"
              strokeWidth="1.5"
            />
            {/* Crossed Broadswords */}
            <path d="M29 55L57 27" stroke="#e2e8f0" strokeWidth="3.6" strokeLinecap="round" />
            <path d="M59 55L31 27" stroke="#e2e8f0" strokeWidth="3.6" strokeLinecap="round" />
            <path d="M28 49L35 56" stroke="#f3c45d" strokeWidth="3" strokeLinecap="round" />
            <path d="M60 49L53 56" stroke="#f3c45d" strokeWidth="3" strokeLinecap="round" />
            {/* Anvil Emblem Centerpiece */}
            <path
              d="M34 57H54L56.5 53H31.5L34 57Z"
              fill="#f3c45d"
              stroke="#24160d"
              strokeWidth="1.2"
            />
            <rect x="39" y="57" width="10" height="5" rx="1" fill="#c9922c" />
          </svg>

          <div>
            <h1
              className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#fdf5e6] leading-tight"
              style={{ textShadow: '0 3px 14px rgba(0, 0, 0, 0.9)' }}
            >
              {t.gameTitle}
            </h1>
            <p
              className="font-display text-xs sm:text-sm font-bold text-[#f3c45d] tracking-[0.18em] mt-0.5"
              style={{ textShadow: '0 2px 8px rgba(0, 0, 0, 0.95)' }}
            >
              MEDIEVAL WEAPON EMPIRE
            </p>
          </div>
        </div>
      </div>

      {/* BOTTOM: Clean 3-Button Mobile-First Menu Stack (PLAY Dominant, CONTINUE, SETTINGS) */}
      <div className="flex flex-col items-center gap-3 pb-1 sm:pb-2">
        <div className="pointer-events-auto w-full max-w-[330px] sm:max-w-[360px] flex flex-col gap-2.5">
          {/* 1. Primary PLAY CTA (Most visually prominent) */}
          <button
            type="button"
            data-start="true"
            data-testid="menu-play-btn"
            onClick={onPlay}
            className="btn-medieval-gold animate-gold-pulse min-h-[56px] w-full px-6 py-3.5 rounded-2xl font-extrabold text-lg sm:text-xl tracking-wide flex items-center justify-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fdf5e6]"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
            <span>{t.playBtn}</span>
          </button>

          {/* 2. CONTINUE CTA (Only when saved progress exists) */}
          {hasSavedProgress && (
            <button
              type="button"
              data-testid="menu-continue-btn"
              onClick={onContinue}
              className="btn-medieval-bronze min-h-[48px] w-full px-5 py-2.5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-between gap-2 cursor-pointer"
            >
              <span>{t.continueBtn}</span>
              <span className="text-xs font-mono-num text-[#f3c45d]">
                {Math.round(savedGold)} · {savedServed} {t.servedLabel}
              </span>
            </button>
          )}

          {/* 3. SETTINGS CTA */}
          <button
            type="button"
            data-testid="menu-settings-btn"
            onClick={onOpenSettings}
            className="btn-medieval-bronze min-h-[46px] w-full px-5 py-2.5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-[#f3c45d]"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.79 1.02 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>{t.settingsBtn}</span>
          </button>
        </div>

        {showHints && (
          <p
            className="text-[11px] sm:text-xs text-[#e0d2ba]/85 text-center max-w-md"
            style={{ textShadow: '0 1px 6px rgba(0, 0, 0, 0.95)' }}
          >
            {t.controlHint}
          </p>
        )}
      </div>
    </div>
  );
};
