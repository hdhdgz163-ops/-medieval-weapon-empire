import React from 'react';
import { Crown, FlaskConical, Gamepad2, Globe, Monitor, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import { DisplayFpsStatus, TARGET_FPS_OPTIONS } from '../game/framePacer';
import { STRINGS } from '../game/i18n';
import { GAME_VERSION, GameSettings, GraphicsQuality, JoystickSize } from '../game/settings';
import { LanguageCode } from '../game/types';
import { ArcadePopup } from './ArcadeUI';

interface SettingsModalProps {
  settings: GameSettings;
  fpsStatus?: DisplayFpsStatus;
  adsRemoved?: boolean;
  sandboxBoostActive?: boolean;
  sandboxBackup?: { gold: number; playerLevel: number } | null;
  onToggleSandboxBoost?: (enabled: boolean) => void;
  onOpenVipShop?: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onRestoreDefaults: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  fpsStatus,
  adsRemoved = false,
  sandboxBoostActive = false,
  sandboxBackup = null,
  onToggleSandboxBoost,
  onOpenVipShop,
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
    <div dir={t.dir}>
      <ArcadePopup
        title={t.settingsTitle}
        tone="blue"
        icon={<Settings className="h-4 w-4" strokeWidth={2.8} />}
        onClose={onClose}
        variant="sheet"
        closeTestId="close-settings-btn"
        dialogTestId="settings-modal"
        maxWidth="max-w-[396px]"
      >
        {/* Audio Section */}
        <section className="arow rounded-[14px] p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-game text-[12px] font-extrabold text-[#26304d]">
              {settings.muted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#e2392d]" strokeWidth={2.8} />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#2f73e6]" strokeWidth={2.8} />
              )}
              <span>{t.audioSection}</span>
            </h3>
            <button
              type="button"
              role="switch"
              aria-checked={settings.muted}
              data-testid="setting-mute-toggle"
              onClick={() => onUpdateSettings({ muted: !settings.muted })}
              className={`abtn h-7 min-w-[70px] !rounded-[9px] !border-2 px-2 font-game ${
                settings.muted ? 'abtn-red' : 'abtn-green'
              }`}
            >
              <span
                className={`txt-stroke-sm ${settings.muted ? 'stroke-red' : 'stroke-green'} text-[10.5px] font-extrabold`}
              >
                {settings.muted
                  ? settings.language === 'ar'
                    ? 'مكتوم'
                    : 'MUTED'
                  : settings.language === 'ar'
                    ? 'يعمل'
                    : 'ON'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5b627a]">
                <span>{t.musicVolumeLabel}</span>
                <span dir="ltr" className="tabular-nums text-[#2f73e6]">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid="setting-music-volume"
                min={0}
                max={100}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                className="w-full accent-[#2f73e6] cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between text-[11px] font-extrabold text-[#5b627a]">
                <span>{t.sfxVolumeLabel}</span>
                <span dir="ltr" className="tabular-nums text-[#2f73e6]">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid="setting-sfx-volume"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                className="w-full accent-[#3fbb33] cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Graphics & FPS Section */}
        <section data-testid="setting-fps-section" className="arow rounded-[14px] p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-game text-[12px] font-extrabold text-[#26304d]">
              <Monitor className="h-3.5 w-3.5 text-[#f48a12]" strokeWidth={2.8} />
              <span>{t.graphicsSection} &amp; {t.fpsSection}</span>
            </h3>
            <span dir="ltr" className="rounded-full bg-[#eef5ff] px-2 py-[1px] text-[10px] font-extrabold text-[#1a4596]">
              {settings.targetFps} FPS
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1">
            {graphicsOptions.map((opt) => {
              const active = settings.graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`setting-graphics-${opt.id}`}
                  onClick={() => onUpdateSettings({ graphicsQuality: opt.id })}
                  className={`abtn h-8 !rounded-[9px] !border-2 px-1.5 font-game ${
                    active ? 'abtn-orange' : 'abtn-cream'
                  }`}
                >
                  <span
                    className={
                      active
                        ? 'txt-stroke-sm stroke-orange text-[11px] font-extrabold'
                        : 'text-[11px] font-extrabold text-[#5b627a]'
                    }
                  >
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-1" dir="ltr">
            {TARGET_FPS_OPTIONS.map((fps) => {
              const active = settings.targetFps === fps;
              return (
                <button
                  key={fps}
                  type="button"
                  data-testid={`setting-fps-${fps}`}
                  aria-pressed={active}
                  onClick={() => onUpdateSettings({ targetFps: fps })}
                  className={`abtn h-8 !rounded-[9px] !border-2 px-1 font-game ${
                    active ? 'abtn-blue' : 'abtn-cream'
                  }`}
                >
                  <span
                    className={
                      active
                        ? 'txt-stroke-sm stroke-blue text-[11px] font-extrabold tabular-nums'
                        : 'text-[11px] font-extrabold text-[#5b627a] tabular-nums'
                    }
                  >
                    {fps}
                  </span>
                </button>
              );
            })}
          </div>

          <p
            data-testid="setting-fps-note"
            className={`text-[10.5px] font-bold leading-snug ${
              limitedByDisplay ? 'text-[#c97a00]' : 'text-[#6b728c]'
            }`}
          >
            {limitedByDisplay
              ? t.fpsDisplayCappedNote(settings.targetFps, detectedHz)
              : t.fpsDisplayActiveNote(settings.targetFps, detectedHz)}
          </p>
        </section>

        {/* Controls Section */}
        <section className="arow rounded-[14px] p-2.5 flex flex-col gap-2">
          <h3 className="flex items-center gap-1.5 font-game text-[12px] font-extrabold text-[#26304d]">
            <Gamepad2 className="h-3.5 w-3.5 text-[#7e4ee0]" strokeWidth={2.8} />
            <span>{t.controlsSection}</span>
          </h3>

          <div className="grid grid-cols-3 gap-1">
            {joySizes.map((sz) => {
              const active = settings.joystickSize === sz.id;
              return (
                <button
                  key={sz.id}
                  type="button"
                  data-testid={`setting-joy-size-${sz.id}`}
                  onClick={() => onUpdateSettings({ joystickSize: sz.id })}
                  className={`abtn h-8 !rounded-[9px] !border-2 px-1.5 font-game ${
                    active ? 'abtn-purple' : 'abtn-cream'
                  }`}
                >
                  <span
                    className={
                      active
                        ? 'txt-stroke-sm stroke-purple text-[11px] font-extrabold'
                        : 'text-[11px] font-extrabold text-[#5b627a]'
                    }
                  >
                    {sz.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#5b627a]">
                <span>{t.joystickOpacityLabel}</span>
                <span dir="ltr" className="tabular-nums text-[#7e4ee0]">
                  {Math.round(settings.joystickOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                data-testid="setting-joy-opacity"
                min={40}
                max={100}
                value={Math.round(settings.joystickOpacity * 100)}
                onChange={(e) => onUpdateSettings({ joystickOpacity: Number(e.target.value) / 100 })}
                className="w-full accent-[#7e4ee0] cursor-pointer"
              />
            </label>

            <label className="flex flex-col gap-0.5">
              <div className="flex items-center justify-between text-[10.5px] font-extrabold text-[#5b627a]">
                <span>{t.moveSensitivityLabel}</span>
                <span dir="ltr" className="tabular-nums text-[#7e4ee0]">
                  {settings.moveSensitivity.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                data-testid="setting-move-sensitivity"
                min={70}
                max={140}
                step={5}
                value={Math.round(settings.moveSensitivity * 100)}
                onChange={(e) => onUpdateSettings({ moveSensitivity: Number(e.target.value) / 100 })}
                className="w-full accent-[#7e4ee0] cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Language, Hints, VIP & Defaults */}
        <section className="arow rounded-[14px] p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 font-game text-[12px] font-extrabold text-[#26304d]">
              <Globe className="h-3.5 w-3.5 text-[#3fbb33]" strokeWidth={2.8} />
              <span>{t.languageSection}</span>
            </h3>
            <div className="flex items-center gap-1">
              {languages.map((lang) => {
                const active = settings.language === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    data-testid={`setting-lang-${lang.id}`}
                    onClick={() => onUpdateSettings({ language: lang.id })}
                    className={`abtn h-7 !rounded-[9px] !border-2 px-2.5 font-game ${
                      active ? 'abtn-green' : 'abtn-cream'
                    }`}
                  >
                    <span
                      className={
                        active
                          ? 'txt-stroke-sm stroke-green text-[11px] font-extrabold'
                          : 'text-[11px] font-extrabold text-[#5b627a]'
                      }
                    >
                      {lang.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#efe4cc] pt-1.5">
            <span className="text-[11.5px] font-extrabold text-[#5b627a]">{t.showHintsLabel}</span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showHints}
              data-testid="setting-hints-toggle"
              onClick={() => onUpdateSettings({ showHints: !settings.showHints })}
              className={`abtn h-7 min-w-[66px] !rounded-[9px] !border-2 px-2 font-game ${
                settings.showHints ? 'abtn-green' : 'abtn-gray'
              }`}
            >
              <span
                className={`txt-stroke-sm ${settings.showHints ? 'stroke-green' : 'stroke-gray'} text-[10.5px] font-extrabold`}
              >
                {settings.showHints ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {onOpenVipShop && (
            <div className="flex items-center justify-between gap-2 border-t border-[#efe4cc] pt-1.5">
              <span className="flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#26304d]">
                <Crown className="h-3.5 w-3.5 text-[#f2b01e]" />
                <span>{adsRemoved ? 'عضوية VIP مفعّلة' : 'إزالة الإعلانات الإجبارية'}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVipShop();
                }}
                className="abtn abtn-gold h-7 !rounded-[9px] !border-2 px-2.5 font-game"
              >
                <span className="txt-stroke-sm stroke-gold text-[10.5px] font-extrabold">
                  {adsRemoved ? 'العروض' : 'VIP'}
                </span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 border-t border-[#efe4cc] pt-1.5">
            <button
              type="button"
              data-testid="restore-defaults-btn"
              onClick={onRestoreDefaults}
              className="abtn abtn-cream h-7 !rounded-[9px] !border-2 px-2 font-game"
            >
              <RotateCcw className="h-3 w-3 text-[#6b5c42]" strokeWidth={2.6} />
              <span className="text-[10.5px] font-extrabold text-[#5b627a]">{t.restoreDefaultsBtn}</span>
            </button>

            <span dir="ltr" className="text-[10.5px] font-extrabold text-[#8a7f6b] tabular-nums">
              {t.versionLabel} v{GAME_VERSION}
            </span>
          </div>
        </section>

        {/* Temporary Testing Section: Sandbox / Test Boost */}
        {onToggleSandboxBoost && (
          <section
            data-testid="setting-sandbox-boost-card"
            className={`arow rounded-[14px] p-2.5 flex flex-col gap-1.5 ${
              sandboxBoostActive ? 'border-[#3fbb33] bg-[#f1fded]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="flex items-center gap-1.5 font-game text-[12px] font-extrabold text-[#26304d]">
                  <FlaskConical
                    className={`h-3.5 w-3.5 shrink-0 ${
                      sandboxBoostActive ? 'text-[#2f9e27]' : 'text-[#f48a12]'
                    }`}
                    strokeWidth={2.8}
                  />
                  <span>
                    {settings.language === 'ar'
                      ? 'وضع الاختبار (Sandbox / Test Boost)'
                      : 'Sandbox / Test Boost'}
                  </span>
                </h3>
                <p className="mt-0.5 text-[10.5px] font-bold leading-snug text-[#6b728c]">
                  {settings.language === 'ar'
                    ? sandboxBoostActive
                      ? 'مُفعّل: 10,000,000 ذهب ومستوى 50 للتجربة اليدوية. عند الإطفاء يعود الذهب والمستوى المحفوظ وتبقى ترقياتك.'
                      : 'يرفع الذهب إلى 10,000,000 والمستوى إلى 50 مؤقتاً بدون تعديل المتجر، ويستعيد رصيدك ومستواك عند الإطفاء.'
                    : sandboxBoostActive
                      ? 'Active: 10,000,000 Gold & Lv.50 for manual testing. Turning OFF restores saved gold & level while keeping manual builds.'
                      : 'Temporarily sets 10,000,000 Gold & Lv.50 without altering shop state, restoring saved gold & XP when turned OFF.'}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={sandboxBoostActive}
                data-testid="setting-sandbox-boost-toggle"
                onClick={() => onToggleSandboxBoost(!sandboxBoostActive)}
                className={`abtn h-8 min-w-[68px] shrink-0 !rounded-[9px] !border-2 px-2.5 font-game ${
                  sandboxBoostActive ? 'abtn-green' : 'abtn-orange'
                }`}
              >
                <span
                  className={`txt-stroke-sm ${
                    sandboxBoostActive ? 'stroke-green' : 'stroke-orange'
                  } text-[11px] font-extrabold`}
                >
                  {sandboxBoostActive ? 'ON' : 'OFF'}
                </span>
              </button>
            </div>

            {sandboxBoostActive && sandboxBackup && (
              <div
                data-testid="setting-sandbox-backup-badge"
                className="flex items-center justify-between rounded-lg border border-[#b9e6b2] bg-white px-2 py-1 text-[10.5px] font-extrabold text-[#237a1f]"
              >
                <span>
                  {settings.language === 'ar'
                    ? 'النسخة المحفوظة:'
                    : 'Saved backup:'}
                </span>
                <span dir="ltr" className="tabular-nums">
                  {Math.round(sandboxBackup.gold).toLocaleString('en-US')} Gold • Lv.{sandboxBackup.playerLevel}
                </span>
              </div>
            )}
          </section>
        )}
      </ArcadePopup>
    </div>
  );
};
