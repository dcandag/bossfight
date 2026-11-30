export type UpgradeId = 'damage' | 'critChance' | 'critDamage' | 'maxHp' | 'defense';

export interface BossDef {
  id: string;
  name: string;
  emoji: string;
  n: number;
  hpMult: number;
  dmgMult: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  emoji: string;
  baseDamage: number;
  basePrice: number;
  startsUnlocked: boolean;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  emoji: string;
  baseCost: number;
  maxLevel: number;
  describe: (level: number) => string;
}

export type SkillBranch = 'offense' | 'survival' | 'economy';

export interface SkillDef {
  id: string;
  name: string;
  branch: SkillBranch;
  kind: 'leveled' | 'unlock';
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
  prereqs: string[];
  description: string;
  x: number;
  y: number;
  weaponId?: string;
}

export const CONFIG = {
  saveKey: 'bossfight-save',
  backupKey: 'bossfight-save-backup',
  saveVersion: 2,
  autosaveMs: 10_000,
  clickCapPerSecond: 10,

  playerBaseHp: 200,
  // Growth is per boss level. Each boss levels about 1/6 as fast as the player (6 bosses),
  // so these are the old per-player-level rates (1.25, 1.18, 1.2) compounded over 6.
    // The roster has since grown to 7; the rates were left unchanged.
  bossHpBase: 50,
  bossHpGrowth: 3.8,
  bossDamageBase: 2,
  bossDamageGrowth: 2.7,
  rewardBase: 10,
  rewardGrowth: 3.0,
  replayRewardFactor: 0.5,

  costGrowth: 1.15,
  maxUpgradeLevel: 1000,
  maxCritChanceLevel: 100,

  baseCritChance: 0.05,
  baseCritMult: 1.5,
  baseHealPct: 0.25,

  prestigeUnlockLevel: 10,
  prestigeMultiplier: 1.1,
  levelsPerDiamond: 10,
  lowDiamondWarning: 1,
  respecFeePct: 0.1,

  hiddenHelpDefeats: 3,
  hiddenHelpHpFactor: 0.8,

  maxHealPct: 1,
  maxCostDiscount: 0.2,
};

export const BOSSES: BossDef[] = [
  { id: 'robot', name: 'Robot', emoji: '🤖', n: 3, hpMult: 1.0, dmgMult: 1.0 },
  { id: 'hydra', name: 'Hydra', emoji: '🐍', n: 3, hpMult: 1.5, dmgMult: 1.2 },
  { id: 'dragon', name: 'Dragon', emoji: '🐉', n: 5, hpMult: 2.5, dmgMult: 2.5 },
  { id: 'king-tornado', name: 'The KING Tornado', emoji: '👑🌪️', n: 2, hpMult: 4.0, dmgMult: 2.0 },
  { id: 'angry-triathlete', name: 'Angry Triathlete', emoji: '🏊', n: 4, hpMult: 2.0, dmgMult: 1.6 },
  { id: 'raging-bull', name: 'Raging Bull', emoji: '🐂', n: 3, hpMult: 1.8, dmgMult: 2.0 },
  { id: 'volcano-head', name: 'Volcano Head', emoji: '🌋', n: 4, hpMult: 2.2, dmgMult: 1.8 },
];

export type AvatarPose = 'attack' | 'slash' | 'special';

export interface AvatarMove {
  id: 'slash' | 'jump' | 'special';
  name: string;
  pose: AvatarPose;
}

export interface AvatarDef {
  id: string;
  name: string;
  emoji: string;
  special: string;
}

export const AVATARS: AvatarDef[] = [
  { id: 'samurai', name: 'Samurai Warrior', emoji: '🥷', special: 'Samurai Slash' },
  { id: 'knight', name: 'Medieval Knight', emoji: '🛡️', special: 'Shield Bash' },
  { id: 'roman', name: 'Roman Soldier', emoji: '🏛️', special: 'Spear Attack' },
  { id: 'persian', name: 'Persian Warrior', emoji: '🏹', special: 'Whirlwind' },
  { id: 'khan', name: 'Genghis Khan Cavalryman', emoji: '🐎', special: 'Lance Charge' },
  { id: 'barbarian', name: 'Barbarian', emoji: '🪓', special: 'Crushing Blow' },
];

export const DEFAULT_AVATAR = 'knight';

// Every avatar rotates through these moves, one per click: Slash, Jump Attack, then its class special.
export function avatarMoves(avatarId: string): AvatarMove[] {
  const def = AVATARS.find((a) => a.id === avatarId) ?? AVATARS.find((a) => a.id === DEFAULT_AVATAR)!;
  return [
    { id: 'slash', name: 'Slash', pose: 'slash' },
    { id: 'jump', name: 'Jump Attack', pose: 'attack' },
    { id: 'special', name: def.special, pose: 'special' },
  ];
}

export const WEAPONS: WeaponDef[] = [
  { id: 'sword', name: 'Sword', emoji: '🗡️', baseDamage: 1, basePrice: 10, startsUnlocked: true },
  { id: 'spear', name: 'Spear', emoji: '🔱', baseDamage: 5, basePrice: 100, startsUnlocked: true },
  { id: 'lance', name: 'Lance', emoji: '🏇', baseDamage: 25, basePrice: 1_500, startsUnlocked: false },
  { id: 'bow', name: 'Bow', emoji: '🏹', baseDamage: 125, basePrice: 25_000, startsUnlocked: false },
  { id: 'crossbow', name: 'Crossbow', emoji: '🎯', baseDamage: 625, basePrice: 500_000, startsUnlocked: false },
  { id: 'boulder-catapult', name: 'Boulder Catapult', emoji: '🪨', baseDamage: 3_125, basePrice: 10_000_000, startsUnlocked: false },
  { id: 'missiles', name: 'Missiles', emoji: '🚀', baseDamage: 15_625, basePrice: 250_000_000, startsUnlocked: false },
  { id: 'asteroid-catapult', name: 'Asteroid Catapult', emoji: '☄️', baseDamage: 78_125, basePrice: 7_500_000_000, startsUnlocked: false },
  { id: 'planet-catapult', name: 'Planet Catapult', emoji: '🪐', baseDamage: 390_625, basePrice: 250_000_000_000, startsUnlocked: false },
];

export const UPGRADES: UpgradeDef[] = [
  { id: 'damage', name: 'Damage', emoji: '💪', baseCost: 25, maxLevel: CONFIG.maxUpgradeLevel, describe: (l) => `+${l * 10}% damage` },
  { id: 'critChance', name: 'Crit chance', emoji: '🎲', baseCost: 50, maxLevel: CONFIG.maxCritChanceLevel, describe: (l) => `+${l}% crit chance` },
  { id: 'critDamage', name: 'Crit damage', emoji: '💥', baseCost: 50, maxLevel: CONFIG.maxUpgradeLevel, describe: (l) => `+${(l * 0.1).toFixed(1)}x crit multiplier` },
  { id: 'maxHp', name: 'Max HP', emoji: '❤️', baseCost: 30, maxLevel: CONFIG.maxUpgradeLevel, describe: (l) => `+${l * 10}% max HP` },
  { id: 'defense', name: 'Defense', emoji: '🛡️', baseCost: 40, maxLevel: CONFIG.maxUpgradeLevel, describe: (l) => `+${l * 10} defense` },
];

const WEAPON_UNLOCK_COSTS = [3, 6, 12, 25, 50, 100, 200];
const lockedWeapons = WEAPONS.filter((w) => !w.startsUnlocked);

const weaponNodes: SkillDef[] = lockedWeapons.map((w, i) => ({
  id: `unlock-${w.id}`,
  name: `Unlock ${w.name}`,
  branch: 'offense' as const,
  kind: 'unlock' as const,
  maxLevel: 1,
  baseCost: WEAPON_UNLOCK_COSTS[i],
  costGrowth: 1,
  prereqs: [i === 0 ? 'off-power' : `unlock-${lockedWeapons[i - 1].id}`],
  description: `Adds the ${w.name} to the weapon shop. Permanent.`,
  x: 0,
  y: i + 1,
  weaponId: w.id,
}));

export const SKILLS: SkillDef[] = [
  { id: 'off-power', name: 'Sharpen', branch: 'offense', kind: 'leveled', maxLevel: 10, baseCost: 1, costGrowth: 1.5, prereqs: [], description: '+10% damage per level', x: 1, y: 0 },
  { id: 'off-crit', name: 'Keen Eye', branch: 'offense', kind: 'leveled', maxLevel: 10, baseCost: 2, costGrowth: 1.5, prereqs: ['off-power'], description: '+1% crit chance per level', x: 1, y: 1 },
  { id: 'off-critdmg', name: 'Brutal', branch: 'offense', kind: 'leveled', maxLevel: 10, baseCost: 3, costGrowth: 1.5, prereqs: ['off-crit'], description: '+0.1x crit multiplier per level', x: 1, y: 2 },
  { id: 'off-warlord', name: 'Warlord', branch: 'offense', kind: 'leveled', maxLevel: 10, baseCost: 5, costGrowth: 1.6, prereqs: ['off-critdmg'], description: '+20% damage per level', x: 1, y: 3 },
  ...weaponNodes,
  { id: 'sur-hp', name: 'Toughness', branch: 'survival', kind: 'leveled', maxLevel: 10, baseCost: 1, costGrowth: 1.5, prereqs: [], description: '+10% max HP per level', x: 2, y: 0 },
  { id: 'sur-def', name: 'Iron Skin', branch: 'survival', kind: 'leveled', maxLevel: 10, baseCost: 2, costGrowth: 1.5, prereqs: ['sur-hp'], description: '+10 defense per level', x: 2, y: 1 },
  { id: 'sur-heal', name: 'Second Wind', branch: 'survival', kind: 'leveled', maxLevel: 5, baseCost: 3, costGrowth: 1.7, prereqs: ['sur-def'], description: '+5% heal after each victory per level', x: 2, y: 2 },
  { id: 'sur-giant', name: 'Giant', branch: 'survival', kind: 'leveled', maxLevel: 10, baseCost: 5, costGrowth: 1.6, prereqs: ['sur-heal'], description: '+25% max HP per level', x: 2, y: 3 },
  { id: 'sur-fortress', name: 'Fortress', branch: 'survival', kind: 'leveled', maxLevel: 10, baseCost: 8, costGrowth: 1.6, prereqs: ['sur-giant'], description: '+25 defense per level', x: 2, y: 4 },
  { id: 'eco-greed', name: 'Greed', branch: 'economy', kind: 'leveled', maxLevel: 10, baseCost: 1, costGrowth: 1.5, prereqs: [], description: '+10% money per level', x: 3, y: 0 },
  { id: 'eco-haggle', name: 'Haggler', branch: 'economy', kind: 'leveled', maxLevel: 10, baseCost: 2, costGrowth: 1.5, prereqs: ['eco-greed'], description: '-2% shop prices per level (max -20%)', x: 3, y: 1 },
  { id: 'eco-start', name: 'Head Start', branch: 'economy', kind: 'leveled', maxLevel: 10, baseCost: 3, costGrowth: 1.5, prereqs: ['eco-haggle'], description: 'Start each run with 250 x level² money', x: 3, y: 2 },
  { id: 'eco-tycoon', name: 'Tycoon', branch: 'economy', kind: 'leveled', maxLevel: 10, baseCost: 5, costGrowth: 1.6, prereqs: ['eco-start'], description: '+25% money per level', x: 3, y: 3 },
  { id: 'eco-gems', name: 'Gem Cutter', branch: 'economy', kind: 'leveled', maxLevel: 5, baseCost: 8, costGrowth: 1.8, prereqs: ['eco-tycoon'], description: '+10% Diamonds from Prestige per level', x: 3, y: 4 },
];

export const BOSS_BY_ID = new Map(BOSSES.map((b) => [b.id, b]));
export const AVATAR_BY_ID = new Map(AVATARS.map((a) => [a.id, a]));
export const WEAPON_BY_ID = new Map(WEAPONS.map((w) => [w.id, w]));
export const UPGRADE_BY_ID = new Map(UPGRADES.map((u) => [u.id, u]));
export const SKILL_BY_ID = new Map(SKILLS.map((s) => [s.id, s]));
