import {
  DEFAULT_SAVE,
  DEFAULT_UPGRADES,
  MAX_UPGRADE_LEVEL,
  PAINT_CATALOG,
  PaintId,
  PersistedSave,
} from './types';

export const CAREER_STORAGE_KEY = 'timberline_plow_save_v5';
const LEGACY_STORAGE_KEYS = ['timberline_plow_save_v4', 'timberline_plow_save_v3'] as const;
export const ACTIVE_SHIFT_STORAGE_KEY = 'timberline_plow_active_shift_v1';

export type CompactDriftTuple = [number, number, number, 0 | 1, 0 | 1, number];

export interface ActiveShiftSnapshot {
  version: 1;
  savedAt: number;
  shiftNumber: number;
  timeRemaining: number;
  shiftCoinsEarned: number;
  treesFelledShift: number;
  bestShiftCombo: number;
  keepClearingMode: boolean;
  perfectBonusAwarded: boolean;
  truckX: number;
  truckZ: number;
  truckYaw: number;
  boostCharge: number;
  gridSegments: number;
  clearedFlagsRle: string;
  clearedPercent: number;
  drifts: CompactDriftTuple[];
  felledTreeIndices: number[];
}

function safeFiniteInt(v: unknown, fallback: number, min = 0): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.floor(v));
}

function safeFiniteNum(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return v;
}

function clampLvl(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 1;
  return Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.floor(v)));
}

export function createFreshSave(muted: boolean): PersistedSave {
  return {
    ...DEFAULT_SAVE,
    upgrades: { ...DEFAULT_UPGRADES },
    ownedPaints: ['crimson'],
    muted,
  };
}

export function sanitizeSave(parsed: Partial<PersistedSave> | null | undefined): PersistedSave {
  if (!parsed || typeof parsed !== 'object') {
    return createFreshSave(false);
  }

  const ownedRaw = Array.isArray(parsed.ownedPaints)
    ? (parsed.ownedPaints.filter((id) => PAINT_CATALOG.some((p) => p.id === id)) as PaintId[])
    : [];
  const ownedSet = new Set<PaintId>(['crimson', ...ownedRaw]);

  const requestedPaint =
    parsed.paint && PAINT_CATALOG.some((p) => p.id === parsed.paint) ? parsed.paint : 'crimson';
  ownedSet.add(requestedPaint);

  return {
    coins: safeFiniteInt(parsed.coins, 0, 0),
    upgrades: {
      blade: clampLvl(parsed.upgrades?.blade),
      engine: clampLvl(parsed.upgrades?.engine),
      tires: clampLvl(parsed.upgrades?.tires),
      spreader: clampLvl(parsed.upgrades?.spreader),
      comboAmp: clampLvl(parsed.upgrades?.comboAmp),
      ramBar: clampLvl(parsed.upgrades?.ramBar),
      armor: clampLvl(parsed.upgrades?.armor),
      nitroTank: clampLvl(parsed.upgrades?.nitroTank),
      airhorn: clampLvl(parsed.upgrades?.airhorn),
      tipJar: clampLvl(parsed.upgrades?.tipJar),
    },
    paint: requestedPaint,
    ownedPaints: Array.from(ownedSet),
    highestShift: safeFiniteInt(parsed.highestShift, 1, 1),
    bestCombo: safeFiniteInt(parsed.bestCombo, 0, 0),
    totalSnowCleared: safeFiniteInt(parsed.totalSnowCleared, 0, 0),
    treesFelled: safeFiniteInt(parsed.treesFelled, 0, 0),
    minigamesWon: safeFiniteInt(parsed.minigamesWon, 0, 0),
    muted: Boolean(parsed.muted),
  };
}

export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__timberline_ls_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadSave(): PersistedSave {
  try {
    let raw = localStorage.getItem(CAREER_STORAGE_KEY);
    let migrated = false;
    if (!raw) {
      for (const legacyKey of LEGACY_STORAGE_KEYS) {
        const legacyRaw = localStorage.getItem(legacyKey);
        if (legacyRaw) {
          raw = legacyRaw;
          migrated = true;
          break;
        }
      }
    }
    if (!raw) return createFreshSave(false);
    const parsed = JSON.parse(raw) as Partial<PersistedSave>;
    const clean = sanitizeSave(parsed);
    if (migrated) {
      persistSave(clean);
    }
    return clean;
  } catch {
    return createFreshSave(false);
  }
}

export function persistSave(save: PersistedSave): boolean {
  try {
    const clean = sanitizeSave(save);
    localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    // If quota is full because of an active shift snapshot, drop the shift snapshot and retry career save
    try {
      localStorage.removeItem(ACTIVE_SHIFT_STORAGE_KEY);
      localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(sanitizeSave(save)));
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Compact run-length encoding for Uint8Array flags (values 0, 1, 2).
 * Produces a small ASCII string (~2-8 KB for a 240x240 grid) safe for localStorage.
 */
export function encodeFlagsRle(flags: Uint8Array): string {
  if (flags.length === 0) return '';
  const parts: string[] = [];
  let runVal = flags[0];
  let runLen = 1;
  for (let i = 1; i < flags.length; i++) {
    const v = flags[i];
    if (v === runVal) {
      runLen++;
    } else {
      parts.push(`${runVal}:${runLen}`);
      runVal = v;
      runLen = 1;
    }
  }
  parts.push(`${runVal}:${runLen}`);
  return parts.join(',');
}

export function decodeFlagsRle(encoded: string, expectedLength: number): Uint8Array | null {
  if (typeof encoded !== 'string' || encoded.length === 0) return null;
  const out = new Uint8Array(expectedLength);
  let cursor = 0;
  const tokens = encoded.split(',');
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const sep = tok.indexOf(':');
    if (sep <= 0) return null;
    const val = Number(tok.slice(0, sep));
    const len = Number(tok.slice(sep + 1));
    if (!Number.isInteger(val) || !Number.isInteger(len) || val < 0 || val > 255 || len <= 0) {
      return null;
    }
    if (cursor + len > expectedLength) return null;
    out.fill(val, cursor, cursor + len);
    cursor += len;
  }
  if (cursor !== expectedLength) return null;
  return out;
}

export function loadActiveShift(): ActiveShiftSnapshot | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SHIFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ActiveShiftSnapshot>;
    if (!parsed || parsed.version !== 1) return null;
    const shiftNumber = safeFiniteInt(parsed.shiftNumber, 0, 1);
    const timeRemaining = safeFiniteNum(parsed.timeRemaining, -1);
    const gridSegments = safeFiniteInt(parsed.gridSegments, 0, 32);
    if (shiftNumber < 1 || timeRemaining <= 0 || !parsed.clearedFlagsRle || gridSegments < 32) {
      return null;
    }
    const drifts: CompactDriftTuple[] = Array.isArray(parsed.drifts)
      ? parsed.drifts.filter(
          (d): d is CompactDriftTuple =>
            Array.isArray(d) &&
            d.length === 6 &&
            d.every((n) => typeof n === 'number' && Number.isFinite(n)),
        )
      : [];
    const felledTreeIndices = Array.isArray(parsed.felledTreeIndices)
      ? parsed.felledTreeIndices.filter((n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0)
      : [];

    return {
      version: 1,
      savedAt: safeFiniteInt(parsed.savedAt, Date.now(), 0),
      shiftNumber,
      timeRemaining,
      shiftCoinsEarned: safeFiniteInt(parsed.shiftCoinsEarned, 0, 0),
      treesFelledShift: safeFiniteInt(parsed.treesFelledShift, 0, 0),
      bestShiftCombo: safeFiniteInt(parsed.bestShiftCombo, 0, 0),
      keepClearingMode: Boolean(parsed.keepClearingMode),
      perfectBonusAwarded: Boolean(parsed.perfectBonusAwarded),
      truckX: safeFiniteNum(parsed.truckX, 54),
      truckZ: safeFiniteNum(parsed.truckZ, 0),
      truckYaw: safeFiniteNum(parsed.truckYaw, -Math.PI / 2),
      boostCharge: Math.max(0, Math.min(100, safeFiniteNum(parsed.boostCharge, 100))),
      gridSegments,
      clearedFlagsRle: parsed.clearedFlagsRle,
      clearedPercent: Math.max(0, Math.min(100, safeFiniteNum(parsed.clearedPercent, 0))),
      drifts,
      felledTreeIndices,
    };
  } catch {
    return null;
  }
}

export function persistActiveShift(snapshot: ActiveShiftSnapshot): boolean {
  try {
    localStorage.setItem(ACTIVE_SHIFT_STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function clearActiveShift(): void {
  try {
    localStorage.removeItem(ACTIVE_SHIFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function clearAllPersistedData(keepMuted: boolean): PersistedSave {
  clearActiveShift();
  const fresh = createFreshSave(keepMuted);
  try {
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(legacyKey);
    }
    localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Ignore storage errors
  }
  return fresh;
}
