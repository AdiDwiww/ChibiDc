import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { PersistedRoomData } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Simpan otomatis di server/data/world-state.json
const DATA_DIR = path.resolve(__dirname, '../data');
const WORLD_STATE_FILE = path.join(DATA_DIR, 'world-state.json');

export type WorldStateSnapshot = Record<string, PersistedRoomData>;

let saveTimer: NodeJS.Timeout | null = null;
let latestProvider: (() => WorldStateSnapshot) | null = null;

export function loadPersistedWorldState(): WorldStateSnapshot {
  try {
    if (!fs.existsSync(WORLD_STATE_FILE)) return {};
    const raw = fs.readFileSync(WORLD_STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as WorldStateSnapshot;
    }
    return {};
  } catch (err) {
    console.warn('[Persistence] Gagal membaca world-state.json, mulai state baru:', err);
    return {};
  }
}

export function flushWorldStateNow(provider?: () => WorldStateSnapshot): void {
  const fn = provider ?? latestProvider;
  if (!fn) return;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const data = fn();
    const tmpFile = `${WORLD_STATE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, WORLD_STATE_FILE);
  } catch (err) {
    console.error('[Persistence] Gagal menyimpan world-state.json:', err);
  }
}

/** Auto-save debounced 500ms setiap kali ada perubahan state bersama / inventory / EXP / koin */
export function scheduleWorldStateSave(provider: () => WorldStateSnapshot): void {
  latestProvider = provider;
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    flushWorldStateNow(provider);
  }, 500);
}

export function getWorldStateFilePath(): string {
  return WORLD_STATE_FILE;
}
