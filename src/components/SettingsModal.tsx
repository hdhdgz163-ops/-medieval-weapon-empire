import React from 'react';
import { DisplayFpsStatus, TARGET_FPS_OPTIONS } from '../game/framePacer';
import { STRINGS } from '../game/i18n';
import { GAME_VERSION, GameSettings, GraphicsQuality, JoystickSize } from '../game/settings';
import { LanguageCode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  fpsStatus?: DisplayFpsStatus;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onRestoreDefaults: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  fpsStatus,
  onUpdateSettings,
  onRestoreDefaults,
  onClose,
}) => {
  const t = STRINGS[settings.language];
  const detectedHz = fpsStatus?.detectedRefreshHz ?? 60;
  const limitedByDisplay = settings.targetFps > detectedHz + 2;

  const graphicsOptions: Array<{ id: GraphicsQuality; label: string }> = [
    { id: 'low', label: t.graphicsLow },
    { id: 'medium', label: t.graphicsMedium },
    { id: 'high', label: t.graphicsHigh },
  ];

  const joySizes: Array<{ id: JoystickSize; label: string }> = [
    { id: 'small', label: t.sizeSmall },
    { id: 'medium', label: t.sizeMedium },
    { id: 'large', label: t.sizeLarge },
  ];

  const languages: Array<{ id: LanguageCode; label: string }> = [
    { id: 'ar', label: 'العربية' },
    { id: 'en', label: 'English' },
  ];

  return (
    <div
      dir={t.dir}
      className="fixed inset-0 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'rgba(10, 7, 5, 0.78)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.settingsTitle}
        data-testid="settings-modal"
        onClick={(e) => e.stopPropagation()}
        className="panel-medieval animate-sheet-up sm:animate-modal-pop w-full sm:max-w-lg h-[90dvh] sm:h-auto sm:max-h-[88dvh] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden"
      >
        {/* Mobile sheet pull bar */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-12 h-1.5 rounded-full bg-[#d9a243]/45" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#d9a243]/25 shrink-0">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#fdf5e6]">{t.settingsTitle}</h2>
          <button
            type="button"
            data-testid="close-settings-btn"
            aria-label={t.closeBtn}
            onClick={onClose}
            className="btn-medieval-bronze min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer flex items-center gap-1.5"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-4 h-4 text-[#f3c45d] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
            <span>{t.closeBtn}</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="medieval-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-4">
          {/* Audio Section */}
          <section className="card-medieval rounded-2xl p-4 flex flex-col gap-4">
            <h3 className="text-sm font-extrabold text-[#f3c45d]">{t.audioSection}</h3>

            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm text-[#f5ead6]">
                <span>{t.musicVolumeLabel}</span>
                <span className="font-mono-num font-bold text-[#f3c45d]">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <div className="min-h-[36px] flex items-center">
                <input
                  type="range"
                  data-testid="setting-music-volume"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                  className="medieval-range"
                />
              </div>
            </label>

            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm text-[#f5ead6]">
                <span>{t.sfxVolumeLabel}</span>
                <span className="font-mono-num font-bold text-[#f3c45d]">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
              <div className="min-h-[36px] flex items-center">
                <input
                  type="range"
                  data-testid="setting-sfx-volume"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                  className="medieval-range"
                />
              </div>
            </label>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-sm font-semibold text-[#f5ead6]">{t.muteAllLabel}</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.muted}
                data-testid="setting-mute-toggle"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                className={`min-h-[44px] min-w-[96px] px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer transition-colors ${
                  settings.muted
                    ? 'bg-[#6e2d25] border border-[#e58478]/60 text-[#ffd8d3]'
                    : 'bg-[#264631] border border-[#7fd18b]/50 text-[#bdf2c9]'
                }`}
              >
                {settings.muted
                  ? settings.language === 'ar'
                    ? 'مكتوم'
                    : 'MUTED'
                  : settings.language === 'ar'
                    ? 'يعمل'
                    : 'ACTIVE'}
              </button>
            </div>
          </section>

          {/* Graphics Quality Section */}
          <section className="card-medieval rounded-2xl p-4 flex flex-col gap-3">
            <h3 className="text-sm font-extrabold text-[#f3c45d]">{t.graphicsSection}</h3>
            <div className="grid grid-cols-3 gap-2.5">
              {graphicsOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`setting-graphics-${opt.id}`}
                  onClick={() => onUpdateSettings({ graphicsQuality: opt.id })}
                  className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition-all ${
                    settings.graphicsQuality === opt.id
                      ? 'btn-medieval-gold'
                      : 'bg-[#140d09] border border-[#d9a243]/25 text-[#d8c8af] hover:text-[#fdf5e6]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Frame Rate (FPS) Section */}
          <section
            data-testid="setting-fps-section"
            className="card-medieval rounded-2xl p-4 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-[#f3c45d]">{t.fpsSection}</h3>
              <span dir="ltr" className="text-xs font-mono-num font-bold text-[#e5cfa4]">
                {settings.targetFps} FPS
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2" dir="ltr">
              {TARGET_FPS_OPTIONS.map((fps) => (
                <button
                  key={fps}
                  type="button"
                  data-testid={`setting-fps-${fps}`}
                  aria-pressed={settings.targetFps === fps}
                  onClick={() => onUpdateSettings({ targetFps: fps })}
                  className={`min-h-[46px] px-2 py-2 rounded-xl text-xs sm:text-sm font-mono-num font-bold cursor-pointer transition-all ${
                    settings.targetFps === fps
                      ? 'btn-medieval-gold'
                      : 'bg-[#140d09] border border-[#d9a243]/25 text-[#d8c8af] hover:text-[#fdf5e6]'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
            <p
              data-testid="setting-fps-note"
              className={`text-xs leading-relaxed ${
                limitedByDisplay ? 'text-[#f3c45d]' : 'text-[#cbb89a]'
              }`}
            >
              {limitedByDisplay
                ? t.fpsDisplayCappedNote(settings.targetFps, detectedHz)
                : t.fpsDisplayActiveNote(settings.targetFps, detectedHz)}
            </p>
            <p className="text-[11px] leading-relaxed text-[#a89578]">
              {t.fpsQualityPreservedHint}
            </p>
          </section>

          {/* Touch Controls Section */}
          <section className="card-medieval rounded-2xl p-4 flex flex-col gap-4">
            <h3 className="text-sm font-extrabold text-[#f3c45d]">{t.controlsSection}</h3>

            <div className="flex flex-col gap-2">
              <span className="text-sm text-[#f5ead6]">{t.joystickSizeLabel}</span>
              <div className="grid grid-cols-3 gap-2.5">
                {joySizes.map((sz) => (
                  <button
                    key={sz.id}
                    type="button"
                    data-testid={`setting-joy-size-${sz.id}`}
                    onClick={() => onUpdateSettings({ joystickSize: sz.id })}
                    className={`min-h-[46px] px-3 py-2 rounded-xl text-sm font-bold cursor-pointer transition-all ${
                      settings.joystickSize === sz.id
                        ? 'btn-medieval-gold'
                        : 'bg-[#140d09] border border-[#d9a243]/25 text-[#d8c8af] hover:text-[#fdf5e6]'
                    }`}
                  >
                    {sz.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm text-[#f5ead6]">
                <span>{t.joystickOpacityLabel}</span>
                <span className="font-mono-num font-bold text-[#f3c45d]">
                  {Math.round(settings.joystickOpacity * 100)}%
                </span>
              </div>
              <div className="min-h-[36px] flex items-center">
                <input
                  type="range"
                  data-testid="setting-joy-opacity"
                  min={40}
                  max={100}
                  value={Math.round(settings.joystickOpacity * 100)}
                  onChange={(e) => onUpdateSettings({ joystickOpacity: Number(e.target.value) / 100 })}
                  className="medieval-range"
                />
              </div>
            </label>

            <label className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm text-[#f5ead6]">
                <span>{t.moveSensitivityLabel}</span>
                <span className="font-mono-num font-bold text-[#f3c45d]">
                  {settings.moveSensitivity.toFixed(1)}×
                </span>
              </div>
              <div className="min-h-[36px] flex items-center">
                <input
                  type="range"
                  data-testid="setting-move-sensitivity"
                  min={70}
                  max={140}
                  step={5}
                  value={Math.round(settings.moveSensitivity * 100)}
                  onChange={(e) => onUpdateSettings({ moveSensitivity: Number(e.target.value) / 100 })}
                  className="medieval-range"
                />
              </div>
            </label>
          </section>

          {/* Language & Other Options */}
          <section className="card-medieval rounded-2xl p-4 flex flex-col gap-4">
            <h3 className="text-sm font-extrabold text-[#f3c45d]">{t.languageSection}</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {languages.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  data-testid={`setting-lang-${lang.id}`}
                  onClick={() => onUpdateSettings({ language: lang.id })}
                  className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition-all ${
                    settings.language === lang.id
                      ? 'btn-medieval-gold'
                      : 'bg-[#140d09] border border-[#d9a243]/25 text-[#d8c8af] hover:text-[#fdf5e6]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-sm font-semibold text-[#f5ead6]">{t.showHintsLabel}</span>
              <button
                type="button"
                role="switch"
                aria-checked={settings.showHints}
                data-testid="setting-hints-toggle"
                onClick={() => onUpdateSettings({ showHints: !settings.showHints })}
                className={`min-h-[44px] min-w-[96px] px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer transition-colors ${
                  settings.showHints
                    ? 'bg-[#264631] border border-[#7fd18b]/50 text-[#bdf2c9]'
                    : 'bg-[#2a2019] border border-[#d9a243]/25 text-[#bba88a]'
                }`}
              >
                {settings.showHints ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#d9a243]/15">
              <button
                type="button"
                data-testid="restore-defaults-btn"
                onClick={onRestoreDefaults}
                className="btn-medieval-bronze min-h-[46px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer"
              >
                {t.restoreDefaultsBtn}
              </button>

              <span className="text-xs font-mono-num text-[#bba88a]">
                {t.versionLabel} v{GAME_VERSION}
              </span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
