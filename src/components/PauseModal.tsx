import React, { useState } from 'react';
import { STRINGS } from '../game/i18n';
import { HudSnapshot, LanguageCode } from '../game/types';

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
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(14, 18, 31, 0.80)' }}
    >
      <div className="panel-medieval animate-modal-pop w-full max-w-sm rounded-3xl p-5 sm:p-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#F5EFE2] text-center">
          {t.pauseTitle}
        </h2>

        <div className="grid grid-cols-3 gap-2 my-5">
          <div className="rounded-2xl border border-[#333E5A] bg-[#141928] px-2 py-3 text-center overflow-hidden">
            <div className="text-xs text-[#A8B2C8]">{t.goldLabel}</div>
            <div
              dir="ltr"
              className="text-xs sm:text-sm font-extrabold font-mono-num text-[#E0B354] mt-1 truncate"
            >
              {Math.round(hud.gold).toLocaleString('en-US')}
            </div>
          </div>
          <div className="rounded-2xl border border-[#333E5A] bg-[#141928] px-2 py-3 text-center overflow-hidden">
            <div className="text-xs text-[#A8B2C8]">{t.servedLabel}</div>
            <div
              dir="ltr"
              className="text-xs sm:text-sm font-extrabold font-mono-num text-[#F5EFE2] mt-1 truncate"
            >
              {hud.customersServed.toLocaleString('en-US')}
            </div>
          </div>
          <div className="rounded-2xl border border-[#333E5A] bg-[#141928] px-2 py-3 text-center overflow-hidden">
            <div className="text-xs text-[#A8B2C8]">{t.profitLabel}</div>
            <div
              dir="ltr"
              className={`text-xs sm:text-sm font-extrabold font-mono-num mt-1 truncate ${
                hud.totalProfit >= 0 ? 'text-[#52CC8D]' : 'text-[#E07A7A]'
              }`}
            >
              {hud.totalProfit >= 0
                ? `+${Math.round(hud.totalProfit).toLocaleString('en-US')}`
                : Math.round(hud.totalProfit).toLocaleString('en-US')}
            </div>
          </div>
        </div>

        {!confirmingReset ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              data-testid="pause-resume-btn"
              onClick={onResume}
              className="btn-medieval-gold min-h-[52px] w-full rounded-2xl font-extrabold text-base cursor-pointer"
            >
              {t.resumeBtn}
            </button>

            <button
              type="button"
              data-testid="pause-settings-btn"
              onClick={onOpenSettings}
              className="btn-medieval-bronze min-h-[48px] w-full rounded-2xl font-bold text-sm sm:text-base cursor-pointer"
            >
              {t.settingsBtn}
            </button>

            <button
              type="button"
              data-testid="pause-mainmenu-btn"
              onClick={onBackToTitle}
              className="btn-medieval-bronze min-h-[48px] w-full rounded-2xl font-bold text-sm sm:text-base cursor-pointer"
            >
              {t.backToTitleBtn}
            </button>

            <button
              type="button"
              data-testid="pause-reset-trigger"
              onClick={() => setConfirmingReset(true)}
              className="min-h-[44px] w-full mt-1 rounded-2xl border border-[#e58478]/35 bg-[#241613] hover:bg-[#331e19] text-[#f5b7af] font-semibold text-sm cursor-pointer transition-colors"
            >
              {t.restartShopBtn}
            </button>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#140e0a] border border-[#e58478]/45 p-4">
            <h3 className="text-base font-extrabold text-[#f5b7af]">{t.confirmResetTitle}</h3>
            <p className="text-xs sm:text-sm text-[#d8c8af] mt-1.5 leading-relaxed">
              {t.confirmResetBody}
            </p>
            <div className="flex items-center gap-2.5 mt-4">
              <button
                type="button"
                data-testid="pause-confirm-reset"
                onClick={() => {
                  setConfirmingReset(false);
                  onResetShop();
                }}
                className="min-h-[46px] flex-1 rounded-xl bg-[#b3392e] hover:bg-[#ca4438] text-white font-bold text-sm cursor-pointer transition-colors"
              >
                {t.confirmYes}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="min-h-[46px] flex-1 rounded-xl bg-[#2a2019] hover:bg-[#382b22] text-[#e6d7be] font-semibold text-sm cursor-pointer transition-colors"
              >
                {t.confirmCancel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
