import Decimal from 'break_infinity.js';
import { BOSSES, DEFAULT_AVATAR, UPGRADES, WEAPONS, CONFIG, type UpgradeId } from './config';

export interface BossState {
  id: string;
  level: number;
  hp: Decimal;
  maxHp: Decimal;
  turn: number;
}

export interface GameState {
  version: number;
  // Player progress: +1 per victory over any boss, -1 per defeat.
  level: number;
  bestLevel: number;
  // Each boss has its own level, raised only by beating that boss.
  bossLevels: Record<string, number>;
  money: Decimal;
  runMoney: Decimal;
  upgrades: Record<UpgradeId, number>;
  weapons: Record<string, number>;
  hp: Decimal;
  boss: BossState;
  defeatsInRow: number;
  diamonds: Decimal;
  prestigeCount: number;
  skills: Record<string, number>;
  settings: { muted: boolean; avatar: string };
}

export type Rng = () => number;

export function emptyUpgrades(): Record<UpgradeId, number> {
  return Object.fromEntries(UPGRADES.map((u) => [u.id, 0])) as Record<UpgradeId, number>;
}

export function emptyWeapons(): Record<string, number> {
  return Object.fromEntries(WEAPONS.map((w) => [w.id, 0]));
}

export function freshBossLevels(): Record<string, number> {
  return Object.fromEntries(BOSSES.map((b) => [b.id, 1]));
}

// The boss here is a placeholder; createInitialState in logic.ts spawns a real one.
export function createBlankState(): GameState {
  return {
    version: CONFIG.saveVersion,
    level: 1,
    bestLevel: 1,
    bossLevels: freshBossLevels(),
    money: new Decimal(0),
    runMoney: new Decimal(0),
    upgrades: emptyUpgrades(),
    weapons: emptyWeapons(),
    hp: new Decimal(CONFIG.playerBaseHp),
    boss: { id: 'robot', level: 1, hp: new Decimal(1), maxHp: new Decimal(1), turn: 0 },
    defeatsInRow: 0,
    diamonds: new Decimal(0),
    prestigeCount: 0,
    skills: {},
    settings: { muted: false, avatar: DEFAULT_AVATAR },
  };
}
