import React from 'react';
import { Play, RotateCw, Settings, Sparkles } from 'lucide-react';
import { STRINGS } from '../game/i18n';
import { LanguageCode } from '../game/types';
import { ArcadeCoin, formatCompact } from './ArcadeUI';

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
  onPlay,
  onContinue,
  onOpenSettings,
}) => {
  const t = STRINGS[language];

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-hud-padding px-4 py-5 sm:px-8 sm:py-7 font-game"
      style={{
        background:
          'linear-gradient(180deg, rgba(26, 62, 138, 0.72) 0%, rgba(26, 62, 138, 0.14) 36%, rgba(15, 23, 48, 0.08) 64%, rgba(15, 23, 48, 0.62) 100%)',
      }}
    >
      {/* TOP: Bright Casual-Arcade Royal Crest & Glossy Title Lockup */}
      <div className="anim-panel-in flex flex-col items-center text-center pt-1 sm:pt-3">
        <div className="anim-float relative mb-2 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-[26px] border-[3.5px] border-white bg-gradient-to-b from-[#6cb6ff] via-[#2f73e6] to-[#1a4596] shadow-[0_6px_0_#1d2747,0_16px_30px_rgba(10,14,30,0.45)]">
          <div className="pointer-events-none absolute inset-x-2.5 top-1.5 h-5 rounded-full bg-white/35" />
          <svg
            viewBox="0 0 88 88"
            className="h-16 w-16 sm:h-20 sm:w-20 drop-shadow-[0_3px_0_rgba(29,39,71,0.8)]"
            aria-hidden="true"
          >
            {/* Golden Crown */}
            <path
              d="M27 17L34 8L44 15L54 8L61 17H27Z"
              fill="#ffd84d"
              stroke="#1d2747"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {/* Royal Shield */}
            <path
              d="M44 18L19 26V45C19 60.5 29.5 72 44 78C58.5 72 69 60.5 69 45V26L44 18Z"
              fill="#ffb92e"
              stroke="#1d2747"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path
              d="M44 24L25 30V45C25 56.5 33 65.5 44 70.5C55 65.5 63 56.5 63 45V30L44 24Z"
              fill="#2f73e6"
              stroke="#fff4c4"
              strokeWidth="2"
            />
            {/* Crossed Swords */}
            <path d="M31 55L57 29" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M57 55L31 29" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M29 49L37 57" stroke="#ffd84d" strokeWidth="3.4" strokeLinecap="round" />
            <path d="M59 49L51 57" stroke="#ffd84d" strokeWidth="3.4" strokeLinecap="round" />
            {/* Center Gold Emblem */}
            <circle cx="44" cy="43" r="6" fill="#ffd84d" stroke="#1d2747" strokeWidth="2.4" />
          </svg>
        </div>

        {/* Bold Outlined Game Title */}
        <h1 className="txt-stroke stroke-blue text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
          {t.gameTitle}
        </h1>

        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border-[2.5px] border-[#1d2747] bg-gradient-to-b from-[#ffe27a] to-[#f2b01e] px-4 py-1 shadow-[0_3px_0_#1d2747]">
          <Sparkles className="h-3.5 w-3.5 text-[#1d2747]" strokeWidth={2.8} />
          <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.14em] text-[#1d2747]">
            MEDIEVAL WEAPON EMPIRE
          </span>
        </div>
      </div>

      {/* BOTTOM: Clean Chunky 3D Arcade Action Buttons */}
      <div className="flex flex-col items-center pb-2 sm:pb-3">
        <div className="pointer-events-auto flex w-full max-w-[330px] sm:max-w-[356px] flex-col gap-2.5">
          {/* 1. Giant Glossy Green PLAY CTA */}
          <button
            type="button"
            data-start="true"
            data-testid="menu-play-btn"
            onClick={onPlay}
            className="abtn abtn-green h-[58px] w-full !rounded-[20px] !border-[3px] px-6 font-game"
            style={{
              borderColor: '#1d2747',
              boxShadow: 'inset 0 3px 0 rgba(255,255,255,0.48), 0 6px 0 #1d2747, 0 14px 26px rgba(10,14,30,0.4)',
            }}
          >
            <Play className="h-6 w-6 fill-white text-white drop-shadow-[0_2px_0_#1f6e1c]" />
            <span className="txt-stroke stroke-green text-xl sm:text-2xl font-extrabold">
              {t.playBtn}
            </span>
          </button>

          {/* 2. CONTINUE CTA (when save exists) */}
          {hasSavedProgress && (
            <button
              type="button"
              data-testid="menu-continue-btn"
              onClick={onContinue}
              className="abtn abtn-blue h-[50px] w-full justify-between !rounded-[18px] !border-[3px] px-4 font-game"
              style={{
                borderColor: '#1d2747',
                boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.42), 0 5px 0 #1d2747',
              }}
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCw className="h-4 w-4 text-white drop-shadow-[0_1px_0_#173f8f]" strokeWidth={3} />
                <span className="txt-stroke-sm stroke-blue text-base font-extrabold">
                  {t.continueBtn}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#1d2747] bg-[#1d2747]/65 px-2.5 py-0.5 text-xs font-extrabold text-white">
                <ArcadeCoin className="h-4 w-4" />
                <span dir="ltr" className="tabular-nums">
                  {formatCompact(savedGold)}
                </span>
                <span className="text-white/50">•</span>
                <span dir="ltr" className="tabular-nums text-[#a4f56f]">
                  {savedServed}
                </span>
              </span>
            </button>
          )}

          {/* 3. SETTINGS CTA */}
          <button
            type="button"
            data-testid="menu-settings-btn"
            onClick={onOpenSettings}
            className="abtn abtn-orange h-[46px] w-full !rounded-[16px] !border-[3px] px-5 font-game"
            style={{
              borderColor: '#1d2747',
              boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.42), 0 4px 0 #1d2747',
            }}
          >
            <Settings className="h-5 w-5 text-white drop-shadow-[0_1px_0_#8a4300]" strokeWidth={2.8} />
            <span className="txt-stroke-sm stroke-orange text-base font-extrabold">
              {t.settingsBtn}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
