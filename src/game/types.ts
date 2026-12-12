export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'shop'
  | 'shiftComplete'
  | 'timeUp'
  | 'overthrown';

export type UpgradeId =
  | 'blade'
  | 'engine'
  | 'tires'
  | 'spreader'
  | 'comboAmp'
  | 'ramBar'
  | 'armor'
  | 'nitroTank'
  | 'airhorn'
  | 'tipJar';

export type PaintId = 'crimson' | 'pine' | 'cobalt' | 'amber' | 'plum' | 'ivory';

export type MinigameKind = 'driveway' | 'slalom' | 'cocoa';

export type DistrictId =
  | 'townSquare'
  | 'winterMarket'
  | 'alpinePark'
  | 'grandTheater'
  | 'garage'
  | 'downtown'
  | 'midVillage'
  | 'timberlands';

export interface UpgradeLevels {
  blade: number;
  engine: number;
  tires: number;
  spreader: number;
  comboAmp: number;
  ramBar: number;
  armor: number;
  nitroTank: number;
  airhorn: number;
  tipJar: number;
}

export type UpgradeCategory = 'plow' | 'chassis' | 'utility';

export interface UpgradeConfig {
  id: UpgradeId;
  category: UpgradeCategory;
  name: string;
  tagline: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  statLabel: (level: number) => string;
}

export interface PaintOption {
  id: PaintId;
  name: string;
  hex: string;
  accentHex: string;
  cost: number;
}

export interface ShiftConfig {
  shiftNumber: number;
  title: string;
  targetPercent: number;
  durationSeconds: number;
  snowDepthMultiplier: number;
  snowfallRate: number;
  driftCount: number;
  bonusCoins: number;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  sunHex: string;
  sunIntensity: number;
}

export interface ActiveMinigameHud {
  kind: MinigameKind;
  title: string;
  detail: string;
  progress: number;
  timeRemaining: number;
  maxTime: number;
  rewardCoins: number;
  targetX: number;
  targetZ: number;
}

export interface CoinGainEvent {
  id: number;
  amount: number;
  source: 'snow' | 'drift' | 'star' | 'timber' | 'favor' | 'bonus';
}

export interface PersistedSave {
  coins: number;
  upgrades: UpgradeLevels;
  paint: PaintId;
  ownedPaints: PaintId[];
  highestShift: number;
  bestCombo: number;
  totalSnowCleared: number;
  treesFelled: number;
  minigamesWon: number;
  muted: boolean;
}

export interface HudSnapshot {
  phase: GamePhase;
  shiftNumber: number;
  shiftTitle: string;
  clearedPercent: number;
  targetPercent: number;
  timeRemaining: number;
  coins: number;
  shiftCoinsEarned: number;
  recentCoinGain: CoinGainEvent | null;
  speedKmh: number;
  boostCharge: number; // 0 to 100
  isBoosting: boolean;
  isDrifting: boolean;
  driftAngleDeg: number;
  driftChargeRatio: number;
  comboPoints: number;
  comboMultiplier: number;
  driftBonusPreview: number;
  comboTimerRatio: number;
  bestShiftCombo: number;
  nearGarage: boolean;
  districtId: DistrictId;
  districtName: string;
  truckX: number;
  truckZ: number;
  truckYaw: number;
  treesFelledShift: number;
  // Village Mob Uprising state
  riotActive: boolean;
  angryMobCount: number;
  overthrowProgress: number; // 0 to 100 -> 100 = Overthrown & lose everything!
  riotCalmTimer: number; // seconds until villagers calm down if you evade them
  hornCooldownRatio: number; // 0 ready .. 1 cooling down
  angryMobPositions: Array<[number, number]>;
  activeMinigame: ActiveMinigameHud | null;
  lastCallout: { id: number; text: string; tone: 'gold' | 'ice' | 'warn' } | null;
  perfectBonusAwarded: boolean;
}

export const MAX_UPGRADE_LEVEL = 10;

export function getBladeHalfWidth(level: number): number {
  const lvl = Math.max(1, Math.min(MAX_UPGRADE_LEVEL, Math.floor(level)));
  if (lvl <= 1) return 1.6;
  const bladeScaleX = 1 + (lvl - 1) * 0.135;
  const wingX = 1.56 * bladeScaleX + 0.24;
  const wingScale = 0.85 + (lvl - 1) * 0.075;
  return wingX + 0.34 * wingScale * Math.cos(0.42) + 0.06;
}

export const UPGRADE_CATALOG: UpgradeConfig[] = [
  {
    id: 'blade',
    category: 'plow',
    name: 'V-Plow Steel Blade',
    tagline: 'Widens your curved hydraulic scoop with alpine wings & gilded ice edges.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 220,
    costMultiplier: 1.56,
    statLabel: (lvl) => `${(getBladeHalfWidth(lvl) * 2).toFixed(1)}m`,
  },
  {
    id: 'ramBar',
    category: 'plow',
    name: 'Lumberjack Ram Bar',
    tagline: 'Spiked timber bumper slices through dense outer pines for instant Timber Coins.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 240,
    costMultiplier: 1.54,
    statLabel: (lvl) => (lvl === 1 ? 'Stock' : `Cut T${lvl}`),
  },
  {
    id: 'spreader',
    category: 'plow',
    name: 'Salt Spreader Bed',
    tagline: 'Dual-chute hopper flings hot road salt to melt wide shoulder snow lanes.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 260,
    costMultiplier: 1.56,
    statLabel: (lvl) => (lvl === 1 ? 'Off' : `+${(0.9 + (lvl - 2) * 0.48).toFixed(1)}m`),
  },
  {
    id: 'engine',
    category: 'chassis',
    name: 'Alpine V8 & Turbo',
    tagline: 'Unlocks twin-to-quad chrome stacks, supercharger thrust, and highway speed.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 230,
    costMultiplier: 1.55,
    statLabel: (lvl) => `${Math.round(100 + (lvl - 1) * 12)}%`,
  },
  {
    id: 'tires',
    category: 'chassis',
    name: 'Brass Snow Chains',
    tagline: 'Deep-snow bite, sharper drift control, and silky cornering across 3 rings.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 210,
    costMultiplier: 1.53,
    statLabel: (lvl) => `Grip T${lvl}`,
  },
  {
    id: 'nitroTank',
    category: 'chassis',
    name: 'Cryo Nitro Tanks',
    tagline: 'Expands boost tank capacity and recharge speed to escape downtown mobs.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 250,
    costMultiplier: 1.54,
    statLabel: (lvl) => `${Math.round(100 + (lvl - 1) * 24)}%`,
  },
  {
    id: 'armor',
    category: 'chassis',
    name: 'Reinforced Cab Armor',
    tagline: 'Heavy alpine steel plating & window cages resist furious mob overthrows.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 270,
    costMultiplier: 1.57,
    statLabel: (lvl) => (lvl === 1 ? 'Standard' : `+${(lvl - 1) * 26}%`),
  },
  {
    id: 'comboAmp',
    category: 'utility',
    name: 'Beacon Multiplier',
    tagline: 'Builds massive drift bank bonuses faster and holds active chains longer.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 280,
    costMultiplier: 1.58,
    statLabel: (lvl) => `×${(4.0 + (lvl - 1) * 0.85).toFixed(1)} max`,
  },
  {
    id: 'airhorn',
    category: 'utility',
    name: 'Alpine Brass Airhorns',
    tagline: 'Roof brass trumpets part market crowds and blast angry mobs backward (H).',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 245,
    costMultiplier: 1.54,
    statLabel: (lvl) => `${9 + (lvl - 1) * 2.5}m`,
  },
  {
    id: 'tipJar',
    category: 'utility',
    name: 'Town Bounty Ledger',
    tagline: 'Boosts live Snow Coin pay on every road cell, star, pine, and village favor.',
    maxLevel: MAX_UPGRADE_LEVEL,
    baseCost: 300,
    costMultiplier: 1.6,
    statLabel: (lvl) => `+${(lvl - 1) * 20}% SC`,
  },
];

export const PAINT_CATALOG: PaintOption[] = [
  { id: 'crimson', name: 'Alpine Red', hex: '#C43B2B', accentHex: '#E9AD3B', cost: 0 },
  { id: 'pine', name: 'Evergreen', hex: '#225A43', accentHex: '#F2C96B', cost: 280 },
  { id: 'amber', name: 'Ochre Gold', hex: '#D48322', accentHex: '#1A2D26', cost: 320 },
  { id: 'cobalt', name: 'Glacier Blue', hex: '#265E94', accentHex: '#F7F1E3', cost: 360 },
  { id: 'plum', name: 'Summit Plum', hex: '#68305A', accentHex: '#F5C451', cost: 440 },
  { id: 'ivory', name: 'Polar Ivory', hex: '#EAE3D2', accentHex: '#C43B2B', cost: 520 },
];

export function getUpgradeCost(cfg: UpgradeConfig, currentLevel: number): number {
  if (currentLevel >= cfg.maxLevel) return 0;
  return Math.round((cfg.baseCost * Math.pow(cfg.costMultiplier, currentLevel - 1)) / 10) * 10;
}

export function getShiftConfig(shiftNumber: number): ShiftConfig {
  const presets: Omit<ShiftConfig, 'shiftNumber'>[] = [
    {
      title: 'Alpenglow Morning',
      targetPercent: 36,
      durationSeconds: 185,
      snowDepthMultiplier: 1.0,
      snowfallRate: 0.015,
      driftCount: 84,
      bonusCoins: 160,
      skyTopHex: '#355D8C',
      skyHorizonHex: '#F4C9A8',
      fogHex: '#D8D6E4',
      sunHex: '#FFD59E',
      sunIntensity: 1.85,
    },
    {
      title: 'Market Day Flurry',
      targetPercent: 44,
      durationSeconds: 195,
      snowDepthMultiplier: 1.15,
      snowfallRate: 0.025,
      driftCount: 98,
      bonusCoins: 240,
      skyTopHex: '#2C507A',
      skyHorizonHex: '#E6C7BA',
      fogHex: '#C7D3E6',
      sunHex: '#FFCD94',
      sunIntensity: 1.72,
    },
    {
      title: 'Opera Dusk Squall',
      targetPercent: 52,
      durationSeconds: 205,
      snowDepthMultiplier: 1.28,
      snowfallRate: 0.036,
      driftCount: 112,
      bonusCoins: 340,
      skyTopHex: '#233659',
      skyHorizonHex: '#E89B7E',
      fogHex: '#B6B4CC',
      sunHex: '#FFA86B',
      sunIntensity: 1.65,
    },
    {
      title: 'Starlight Blizzard',
      targetPercent: 60,
      durationSeconds: 215,
      snowDepthMultiplier: 1.42,
      snowfallRate: 0.048,
      driftCount: 126,
      bonusCoins: 460,
      skyTopHex: '#182847',
      skyHorizonHex: '#7A92BA',
      fogHex: '#8EA2C2',
      sunHex: '#D6E4FF',
      sunIntensity: 1.48,
    },
  ];

  const idx = Math.min(shiftNumber - 1, presets.length - 1);
  const base = presets[idx];
  const extra = Math.max(0, shiftNumber - presets.length);

  return {
    shiftNumber,
    title: extra > 0 ? `Alpine Storm ${shiftNumber}` : base.title,
    targetPercent: Math.min(86, base.targetPercent + extra * 4),
    durationSeconds: Math.max(175, base.durationSeconds - extra * 2),
    snowDepthMultiplier: base.snowDepthMultiplier + extra * 0.08,
    snowfallRate: Math.min(0.085, base.snowfallRate + extra * 0.008),
    driftCount: Math.min(145, base.driftCount + extra * 8),
    bonusCoins: base.bonusCoins + extra * 130,
    skyTopHex: base.skyTopHex,
    skyHorizonHex: base.skyHorizonHex,
    fogHex: base.fogHex,
    sunHex: base.sunHex,
    sunIntensity: base.sunIntensity,
  };
}

export const DEFAULT_UPGRADES: UpgradeLevels = {
  blade: 1,
  engine: 1,
  tires: 1,
  spreader: 1,
  comboAmp: 1,
  ramBar: 1,
  armor: 1,
  nitroTank: 1,
  airhorn: 1,
  tipJar: 1,
};

export const DEFAULT_SAVE: PersistedSave = {
  coins: 0,
  upgrades: { ...DEFAULT_UPGRADES },
  paint: 'crimson',
  ownedPaints: ['crimson'],
  highestShift: 1,
  bestCombo: 0,
  totalSnowCleared: 0,
  treesFelled: 0,
  minigamesWon: 0,
  muted: false,
};

export {
  CAREER_STORAGE_KEY,
  ACTIVE_SHIFT_STORAGE_KEY,
  clearActiveShift,
  clearAllPersistedData,
  createFreshSave,
  loadActiveShift,
  loadSave,
  persistActiveShift,
  persistSave,
} from './storage';
export type { ActiveShiftSnapshot, CompactDriftTuple } from './storage';
