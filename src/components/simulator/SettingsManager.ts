/**
 * SettingsManager.ts
 * Manages all game settings referenced from Driver World:
 * 1. Master Audio & Mute
 * 2. Background Music Volume
 * 3. Sound Effects (SFX) Volume
 * 4. 3D Graphics Quality: Ultra / High / Medium / Low
 * 5. FPS Limit: 30 / 60 / 90 / 120
 * 6. Show FPS counter next to minimap
 * 7. Horizontal Camera Sensitivity: Chậm / Vừa / Nhanh / Rất nhanh
 * 8. Vertical Camera Sensitivity: Chậm / Vừa / Nhanh / Rất nhanh
 * 9. Invert Y Axis
 * 10. Camera Mode: Third-person / First-person
 * 11. Control Mode: PC (Keyboard/Mouse) / Mobile (Touch Joystick)
 * 12. Fullscreen Mode
 * 13. Reset / Play from Start
 * 14. Update History
 * 15. How to Play Guide
 * Plus: Head bobbing, Walk Camera behavior, Auto Raincoat
 */

export type GraphicsQuality = 'ultra' | 'high' | 'medium' | 'low';
export type FPSLimit = 30 | 60 | 90 | 120;
export type SensitivityLevel = 'slow' | 'medium' | 'fast' | 'very_fast';
export type ControlDevice = 'keyboard' | 'touch';
export type WalkCameraMode = 'view' | 'free';
export type LightingPreset = 'auto' | 'morning' | 'afternoon' | 'sunset' | 'night';

export interface GameSettings {
  // Audio
  isMuted: boolean;
  masterVolume: number; // 0 - 100
  musicVolume: number;  // 0 - 100
  sfxVolume: number;    // 0 - 100

  // Graphics & Performance
  graphicsQuality: GraphicsQuality;
  fpsLimit: FPSLimit;
  showFPS: boolean;
  brightness: number; // 0.6 - 1.6
  lightingPreset: LightingPreset;
  weather: 'clear' | 'overcast' | 'rain';

  // Camera & Movement
  cameraMode: '3rd' | '1st';
  cameraSensitivityX: SensitivityLevel;
  cameraSensitivityY: SensitivityLevel;
  invertY: boolean;
  headBob: boolean;
  walkCameraMode: WalkCameraMode;

  // Controls & Extras
  controlDevice: ControlDevice;
  autoRaincoat: boolean;
}

const STORAGE_KEY = 'hoian_simulator_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  isMuted: false,
  masterVolume: 85,
  musicVolume: 65,
  sfxVolume: 80,
  graphicsQuality: typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches || ((navigator as any).deviceMemory && (navigator as any).deviceMemory<=4)) ? 'low' : 'high',
  fpsLimit: 60,
  showFPS: true,
  brightness: 1.12,
  lightingPreset: 'auto',
  weather: 'clear',
  cameraMode: '3rd',
  cameraSensitivityX: 'medium',
  cameraSensitivityY: 'medium',
  invertY: false,
  headBob: false,
  walkCameraMode: 'view',
  controlDevice: typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'keyboard',
  autoRaincoat: true,
};

export class SettingsManager {
  private static instance: SettingsManager;
  private settings: GameSettings;
  private listeners: Set<(settings: GameSettings) => void> = new Set();

  private constructor() {
    this.settings = this.loadSettings();
  }

  public static getInstance(): SettingsManager {
    if (!SettingsManager.instance) {
      SettingsManager.instance = new SettingsManager();
    }
    return SettingsManager.instance;
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  public updateSetting<K extends keyof GameSettings>(key: K, value: GameSettings[K]) {
    this.settings[key] = value;
    this.saveSettings();
    this.notifyListeners();
  }

  public updateSettings(newSettings: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...newSettings };
    this.saveSettings();
    this.notifyListeners();
  }

  public resetToDefaults(): GameSettings {
    this.settings = { ...DEFAULT_SETTINGS };
    this.saveSettings();
    this.notifyListeners();
    return this.getSettings();
  }

  public subscribe(listener: (settings: GameSettings) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSettings());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    const current = this.getSettings();
    this.listeners.forEach((fn) => fn(current));
  }

  private loadSettings(): GameSettings {
    if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_SETTINGS, ...parsed };
      }
    } catch (e) {
      console.warn('Could not load settings from localStorage', e);
    }
    return { ...DEFAULT_SETTINGS };
  }

  private saveSettings() {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch (e) {
      console.warn('Could not save settings to localStorage', e);
    }
  }

  public getSensitivityMultiplier(level: SensitivityLevel): number {
    switch (level) {
      case 'slow':
        return 0.65;
      case 'medium':
        return 1.0;
      case 'fast':
        return 1.45;
      case 'very_fast':
        return 2.0;
      default:
        return 1.0;
    }
  }
}
