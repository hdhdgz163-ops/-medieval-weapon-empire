import { CameraViewMode, LanguageCode } from './types';
import { DEFAULT_TARGET_FPS, sanitizeTargetFps, TargetFps } from './framePacer';

export type { TargetFps };
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type JoystickSize = 'small' | 'medium' | 'large';

export interface GameSettings {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  targetFps: TargetFps;
  joystickSize: JoystickSize;
  joystickOpacity: number; // 0.4..1
  moveSensitivity: number; // 0.7..1.4
  showHints: boolean;
  language: LanguageCode;
  cameraMode: CameraViewMode;
}

export const GAME_VERSION = '2.4.0';
export const SETTINGS_STORAGE_KEY = 'medieval_weapon_empire_settings_v1';

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  musicVolume: 0.4,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'medium',
  targetFps: DEFAULT_TARGET_FPS,
  joystickSize: 'medium',
  joystickOpacity: 0.88,
  moveSensitivity: 1.0,
  showHints: true,
  language: 'ar',
  cameraMode: 'third',
};

export function sanitizeSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_GAME_SETTINGS };
  const obj = raw as Record<string, unknown>;

  const clampNum = (val: unknown, def: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(min, Math.min(max, Number(val.toFixed(2))))
      : def;

  const quality: GraphicsQuality =
    obj.graphicsQuality === 'low' ||
    obj.graphicsQuality === 'medium' ||
    obj.graphicsQuality === 'high'
      ? obj.graphicsQuality
      : DEFAULT_GAME_SETTINGS.graphicsQuality;

  const joySize: JoystickSize =
    obj.joystickSize === 'small' ||
    obj.joystickSize === 'medium' ||
    obj.joystickSize === 'large'
      ? obj.joystickSize
      : DEFAULT_GAME_SETTINGS.joystickSize;

  const cameraMode: CameraViewMode =
    obj.cameraMode === 'first' || obj.cameraMode === 'third'
      ? obj.cameraMode
      : DEFAULT_GAME_SETTINGS.cameraMode;

  return {
    musicVolume: clampNum(obj.musicVolume, DEFAULT_GAME_SETTINGS.musicVolume, 0, 1),
    sfxVolume: clampNum(obj.sfxVolume, DEFAULT_GAME_SETTINGS.sfxVolume, 0, 1),
    muted: typeof obj.muted === 'boolean' ? obj.muted : DEFAULT_GAME_SETTINGS.muted,
    graphicsQuality: quality,
    targetFps: sanitizeTargetFps(obj.targetFps),
    joystickSize: joySize,
    joystickOpacity: clampNum(obj.joystickOpacity, DEFAULT_GAME_SETTINGS.joystickOpacity, 0.4, 1),
    moveSensitivity: clampNum(obj.moveSensitivity, DEFAULT_GAME_SETTINGS.moveSensitivity, 0.7, 1.4),
    showHints: typeof obj.showHints === 'boolean' ? obj.showHints : DEFAULT_GAME_SETTINGS.showHints,
    language: obj.language === 'en' ? 'en' : obj.language === 'ar' ? 'ar' : DEFAULT_GAME_SETTINGS.language,
    cameraMode,
  };
}

export function loadSettings(storage?: Pick<Storage, 'getItem'>): GameSettings {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    const raw = target?.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GAME_SETTINGS };
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_GAME_SETTINGS };
  }
}

export function saveSettings(
  settings: GameSettings,
  storage?: Pick<Storage, 'setItem'>,
): void {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    target?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    // Ignore quota / private mode errors
  }
}

export function resetDefaultSettings(
  languageOverride?: LanguageCode,
  storage?: Pick<Storage, 'setItem'>,
): GameSettings {
  const next: GameSettings = {
    ...DEFAULT_GAME_SETTINGS,
    language: languageOverride ?? DEFAULT_GAME_SETTINGS.language,
  };
  saveSettings(next, storage);
  return next;
}
