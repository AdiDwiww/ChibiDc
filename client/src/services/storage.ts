import { DEFAULT_AVATAR, SLOTS } from '../config/roomLayout';
import type {
  AudioSettings,
  AvatarConfig,
  HairStyle,
  OutfitStyle,
  SlotId,
  TouchControlsMode,
} from '../types';

const AVATAR_KEY = 'chibi_tongkrongan_avatar_v3';
const PROFILE_KEY = 'chibi_tongkrongan_local_profile_v1';
const TOUCH_MODE_KEY = 'chibi_tongkrongan_touch_mode_v1';
const AUDIO_SETTINGS_KEY = 'chibi_tongkrongan_audio_v1';
const SPARKLE_TRAIL_KEY = 'chibi_tongkrongan_sparkle_trail_v1';

export function loadSparkleTrailEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SPARKLE_TRAIL_KEY);
    return raw === '0' ? false : true;
  } catch {
    return true;
  }
}

export function saveSparkleTrailEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SPARKLE_TRAIL_KEY, enabled ? '1' : '0');
  } catch {
    // Abaikan
  }
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  bgmVolume: 0.25,
  sfxVolume: 0.45,
  bgmEnabled: true,
};

const VALID_HAIRS = new Set<HairStyle>([
  'short_neat',
  'middle_part',
  'messy',
  'undercut',
  'long_straight',
  'bob',
  'ponytail',
  'hijab',
]);

const VALID_OUTFITS = new Set<OutfitStyle>(['hoodie', 'shirt', 'cardigan', 'lab_coat', 'jacket']);

export interface LocalProfile {
  nickname: string;
  roomId: string;
}

export function loadSavedAvatar(): AvatarConfig {
  try {
    const raw = localStorage.getItem(AVATAR_KEY);
    if (!raw) return { ...DEFAULT_AVATAR };
    const parsed = JSON.parse(raw) as Partial<AvatarConfig>;
    const validSlot: SlotId =
      parsed.slot && parsed.slot in SLOTS ? parsed.slot : DEFAULT_AVATAR.slot;
    return {
      slot: validSlot,
      hairStyle:
        parsed.hairStyle && VALID_HAIRS.has(parsed.hairStyle)
          ? parsed.hairStyle
          : DEFAULT_AVATAR.hairStyle,
      outfitStyle:
        parsed.outfitStyle && VALID_OUTFITS.has(parsed.outfitStyle)
          ? parsed.outfitStyle
          : DEFAULT_AVATAR.outfitStyle,
      hairColor: typeof parsed.hairColor === 'string' ? parsed.hairColor : DEFAULT_AVATAR.hairColor,
      shirtColor:
        typeof parsed.shirtColor === 'string' ? parsed.shirtColor : DEFAULT_AVATAR.shirtColor,
      skinColor: typeof parsed.skinColor === 'string' ? parsed.skinColor : DEFAULT_AVATAR.skinColor,
      accessory: parsed.accessory ?? DEFAULT_AVATAR.accessory,
    };
  } catch {
    return { ...DEFAULT_AVATAR };
  }
}

export function saveAvatar(avatar: AvatarConfig): void {
  try {
    localStorage.setItem(AVATAR_KEY, JSON.stringify(avatar));
  } catch {
    // Abaikan jika storage tidak tersedia
  }
}

export function loadLocalProfile(): LocalProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { nickname: '', roomId: 'room-1' };
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    return {
      nickname: typeof parsed.nickname === 'string' ? parsed.nickname : '',
      roomId: typeof parsed.roomId === 'string' && parsed.roomId.trim() ? parsed.roomId : 'room-1',
    };
  } catch {
    return { nickname: '', roomId: 'room-1' };
  }
}

export function saveLocalProfile(profile: LocalProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Abaikan jika storage tidak tersedia
  }
}

export function detectTouchEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.matchMedia('(hover: none)').matches ||
    (navigator.maxTouchPoints ?? 0) > 0
  );
}

export function loadTouchControlsMode(): TouchControlsMode {
  try {
    const raw = localStorage.getItem(TOUCH_MODE_KEY);
    if (raw === 'auto' || raw === 'on' || raw === 'off') return raw;
  } catch {
    // Abaikan
  }
  return 'auto';
}

export function saveTouchControlsMode(mode: TouchControlsMode): void {
  try {
    localStorage.setItem(TOUCH_MODE_KEY, mode);
  } catch {
    // Abaikan
  }
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: Boolean(parsed.muted),
      bgmVolume:
        typeof parsed.bgmVolume === 'number' && Number.isFinite(parsed.bgmVolume)
          ? Math.max(0, Math.min(1, parsed.bgmVolume))
          : DEFAULT_AUDIO_SETTINGS.bgmVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_AUDIO_SETTINGS.sfxVolume,
      bgmEnabled: typeof parsed.bgmEnabled === 'boolean' ? parsed.bgmEnabled : true,
      bandMuted: Boolean(parsed.bandMuted),
    };
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Abaikan
  }
}
