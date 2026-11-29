import Decimal from 'break_infinity.js';
import { UPGRADES, WEAPONS, CONFIG, type UpgradeId } from './config';

export interface BossState {
  id: string;
  hp: Decimal;
  maxHp: Decimal;
  turn: number;
}

export interface GameState {
  version: number;
  level: number;
  bestLevel: number;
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
  settings: { muted: boolean };
}

export type Rng = () => number;

export function emptyUpgrades(): Record<UpgradeId, number> {
  return Object.fromEntries(UPGRADES.map((u) => [u.id, 0])) as Record<UpgradeId, number>;
}

export function emptyWeapons(): Record<string, number> {
  return Object.fromEntries(WEAPONS.map((w) => [w.id, 0]));
}

// The boss here is a placeholder; createInitialState in logic.ts spawns a real one.
export function createBlankState(): GameState {
  return {
    version: CONFIG.saveVersion,
    level: 1,
    bestLevel: 1,
    money: new Decimal(0),
    runMoney: new Decimal(0),
    upgrades: emptyUpgrades(),
    weapons: emptyWeapons(),
    hp: new Decimal(CONFIG.playerBaseHp),
    boss: { id: 'robot', hp: new Decimal(1), maxHp: new Decimal(1), turn: 0 },
    defeatsInRow: 0,
    diamonds: new Decimal(0),
    prestigeCount: 0,
    skills: {},
    settings: { muted: false },
  };
}
