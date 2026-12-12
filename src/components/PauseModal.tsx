import React, { useState } from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import { STRINGS } from '../game/i18n';
import { HudSnapshot, LanguageCode } from '../game/types';
import { ArcadeCoin, ArcadePopup, formatCompact } from './ArcadeUI';

interface PauseModalProps {
  language: LanguageCode;
  hud: HudSnapshot;
  onResume: () => void;
  onOpenSettings: () => void;
  onBackToTitle: () => void;
  onResetShop: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  language,
  hud,
  onResume,
  onOpenSettings,
  onBackToTitle,
  onResetShop,
}) => {
  const t = STRINGS[language];
  const [confirmingReset, setConfirmingReset] = useState(false);

  return (
    <div
      dir={t.dir}
      role="dialog"
      aria-modal="true"
      aria-label={t.pauseTitle}
      data-testid="pause-modal"
    >
      <ArcadePopup
        title={t.pauseTitle}
        tone="blue"
        onClose={onResume}
        maxWidth="max-w-[348px]"
      >
        {/* Compact 3-Stat Strip */}
        <div className="grid grid-cols-3 gap-1.5">
          <div className="arow rounded-[14px] px-1.5 py-2 text-center">
            <div className="text-[10px] font-extrabold text-[#7a6d52]">{t.goldLabel}</div>
            <div
              dir="ltr"
              className="mt-0.5 inline-flex items-center justify-center gap-0.5 font-game text-[13px] font-extrabold text-[#c97a00] tabular-nums"
            >
              <ArcadeCoin className="h-3.5 w-3.5" />
              <span>{formatCompact(hud.gold)}</span>
            </div>
          </div>
          <div className="arow rounded-[14px] px-1.5 py-2 text-center">
            <div className="text-[10px] font-extrabold text-[#7a6d52]">{t.servedLabel}</div>
            <div
              dir="ltr"
              className="mt-0.5 font-game text-[13px] font-extrabold text-[#26304d] tabular-nums"
            >
              {hud.customersServed.toLocaleString('en-US')}
            </div>
          </div>
          <div className="arow rounded-[14px] px-1.5 py-2 text-center">
            <div className="text-[10px] font-extrabold text-[#7a6d52]">{t.profitLabel}</div>
            <div
              dir="ltr"
              className={`mt-0.5 font-game text-[13px] font-extrabold tabular-nums ${
                hud.totalProfit >= 0 ? 'text-[#237a1f]' : 'text-[#c92a2a]'
              }`}
            >
              {hud.totalProfit >= 0
                ? `+${formatCompact(hud.totalProfit)}`
                : formatCompact(hud.totalProfit)}
            </div>
          </div>
        </div>

        {!confirmingReset ? (
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              data-testid="pause-resume-btn"
              onClick={onResume}
              className="abtn abtn-green h-12 w-full font-game"
            >
              <Play className="h-5 w-5 fill-white text-white" />
              <span className="txt-stroke-sm stroke-green text-[16px] font-extrabold">{t.resumeBtn}</span>
            </button>

            <button
              type="button"
              data-testid="pause-settings-btn"
              onClick={onOpenSettings}
              className="abtn abtn-blue h-11 w-full font-game"
            >
              <Settings className="h-4 w-4 text-white" strokeWidth={2.8} />
              <span className="txt-stroke-sm stroke-blue text-[15px] font-extrabold">{t.settingsBtn}</span>
            </button>

            <button
              type="button"
              data-testid="pause-mainmenu-btn"
              onClick={onBackToTitle}
              className="abtn abtn-orange h-11 w-full font-game"
            >
              <Home className="h-4 w-4 text-white" strokeWidth={2.8} />
              <span className="txt-stroke-sm stroke-orange text-[15px] font-extrabold">{t.backToTitleBtn}</span>
            </button>

            <button
              type="button"
              data-testid="pause-reset-trigger"
              onClick={() => setConfirmingReset(true)}
              className="abtn abtn-red h-10 w-full font-game"
            >
              <RotateCcw className="h-4 w-4 text-white" strokeWidth={2.8} />
              <span className="txt-stroke-sm stroke-red text-[14px] font-extrabold">{t.restartShopBtn}</span>
            </button>
          </div>
        ) : (
          <div className="arow rounded-[16px] border-[#e2392d] bg-[#fff5f5] p-3 text-center">
            <h3 className="font-game text-[15px] font-extrabold text-[#951f16]">{t.confirmResetTitle}</h3>
            <p className="mt-1 text-[12px] font-bold leading-relaxed text-[#6b5c42]">
              {t.confirmResetBody}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                data-testid="pause-confirm-reset"
                onClick={() => {
                  setConfirmingReset(false);
                  onResetShop();
                }}
                className="abtn abtn-red h-10 flex-1 font-game"
              >
                <span className="txt-stroke-sm stroke-red text-[13px] font-extrabold">{t.confirmYes}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="abtn abtn-gray h-10 flex-1 font-game"
              >
                <span className="txt-stroke-sm stroke-gray text-[13px] font-extrabold">{t.confirmCancel}</span>
              </button>
            </div>
          </div>
        )}
      </ArcadePopup>
    </div>
  );
};
