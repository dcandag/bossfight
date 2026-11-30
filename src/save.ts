import Decimal from 'break_infinity.js';
import { AVATAR_BY_ID, BOSS_BY_ID, CONFIG, DEFAULT_AVATAR, SKILL_BY_ID, UPGRADES, WEAPON_BY_ID } from './config';
import type { GameState } from './state';
import { emptyUpgrades, emptyWeapons, freshBossLevels } from './state';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadStatus = 'loaded' | 'fresh' | 'corrupt';

const DECIMAL_RE = /^\d+(\.\d+)?(e[+-]?\d+)?$/i;

function dec(value: unknown): Decimal {
  if (typeof value !== 'string' || !DECIMAL_RE.test(value)) throw new Error('bad number');
  const d = new Decimal(value);
  if (!Number.isFinite(d.m) || !Number.isFinite(d.e)) throw new Error('bad number');
  return d;
}

function int(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Error('bad integer');
  }
  return value;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('bad object');
  return value as Record<string, unknown>;
}

// Each entry upgrades a save from version N to N + 1.
const MIGRATIONS: Array<(data: Record<string, unknown>) => Record<string, unknown>> = [
  // v1 -> v2: bosses got their own levels. Start every boss at the player's old level so
  // difficulty and progress stay the same.
  (data) => {
    const level = int(data.level, 1);
    const boss = asRecord(data.boss);
    return {
      ...data,
      bossLevels: Object.fromEntries([...BOSS_BY_ID.keys()].map((id) => [id, level])),
      boss: { ...boss, level },
    };
  },
];

function migrate(data: Record<string, unknown>): Record<string, unknown> {
  let version = int(data.version, 1);
  if (version > CONFIG.saveVersion) throw new Error('save is from a newer version');
  let current = data;
  while (version < CONFIG.saveVersion) {
    current = { ...MIGRATIONS[version - 1](current), version: version + 1 };
    version += 1;
  }
  return current;
}

export function serialize(state: GameState): string {
  return JSON.stringify({
    version: CONFIG.saveVersion,
    level: state.level,
    bestLevel: state.bestLevel,
    bossLevels: state.bossLevels,
    money: state.money.toString(),
    runMoney: state.runMoney.toString(),
    upgrades: state.upgrades,
    weapons: state.weapons,
    hp: state.hp.toString(),
    boss: {
      id: state.boss.id,
      level: state.boss.level,
      hp: state.boss.hp.toString(),
      maxHp: state.boss.maxHp.toString(),
      turn: state.boss.turn,
    },
    defeatsInRow: state.defeatsInRow,
    diamonds: state.diamonds.toString(),
    prestigeCount: state.prestigeCount,
    skills: state.skills,
    settings: state.settings,
  });
}

export function parseSave(raw: string): GameState {
  const data = migrate(asRecord(JSON.parse(raw)));

  const level = int(data.level, 1);
  const bestLevel = int(data.bestLevel, 1);
  if (bestLevel < level) throw new Error('bestLevel below level');

  const upgrades = emptyUpgrades();
  const upgradeData = asRecord(data.upgrades);
  for (const def of UPGRADES) upgrades[def.id] = int(upgradeData[def.id] ?? 0, 0, def.maxLevel);

  const weapons = emptyWeapons();
  const weaponData = asRecord(data.weapons);
  for (const [id, count] of Object.entries(weaponData)) {
    if (!WEAPON_BY_ID.has(id)) throw new Error('unknown weapon');
    weapons[id] = int(count, 0);
  }

  const skills: Record<string, number> = {};
  for (const [id, lvl] of Object.entries(asRecord(data.skills))) {
    const def = SKILL_BY_ID.get(id);
    if (!def) throw new Error('unknown skill');
    const value = int(lvl, 0, def.maxLevel);
    if (value > 0) skills[id] = value;
  }

  const bossLevels = freshBossLevels();
  for (const [id, lvl] of Object.entries(asRecord(data.bossLevels))) {
    if (!BOSS_BY_ID.has(id)) throw new Error('unknown boss level');
    bossLevels[id] = int(lvl, 1);
  }

  const bossData = asRecord(data.boss);
  const bossDef = BOSS_BY_ID.get(String(bossData.id));
  if (!bossDef) throw new Error('unknown boss');
  const bossMax = dec(bossData.maxHp);
  const bossHp = dec(bossData.hp);
  if (bossHp.lte(0) || bossHp.gt(bossMax)) throw new Error('bad boss hp');

  const hp = dec(data.hp);
  if (hp.lte(0)) throw new Error('bad hp');

  const settings = asRecord(data.settings);
  if (typeof settings.muted !== 'boolean') throw new Error('bad settings');

  return {
    version: CONFIG.saveVersion,
    level,
    bestLevel,
    bossLevels,
    money: dec(data.money),
    runMoney: dec(data.runMoney),
    upgrades,
    weapons,
    hp,
    boss: {
      id: bossDef.id,
      level: int(bossData.level, 1),
      hp: bossHp,
      maxHp: bossMax,
      turn: int(bossData.turn, 0, bossDef.n - 1),
    },
    defeatsInRow: int(data.defeatsInRow, 0),
    diamonds: dec(data.diamonds),
    prestigeCount: int(data.prestigeCount, 0),
    skills,
    // Saves from before avatars existed have no avatar; unknown ids fall back to the default too.
    settings: {
      muted: settings.muted,
      avatar: typeof settings.avatar === 'string' && AVATAR_BY_ID.has(settings.avatar) ? settings.avatar : DEFAULT_AVATAR,
    },
  };
}

export function saveGame(storage: StorageLike, state: GameState): void {
  storage.setItem(CONFIG.saveKey, serialize(state));
}

export function loadGame(storage: StorageLike): { state: GameState | null; status: LoadStatus } {
  const raw = storage.getItem(CONFIG.saveKey);
  if (raw === null) return { state: null, status: 'fresh' };
  try {
    return { state: parseSave(raw), status: 'loaded' };
  } catch {
    storage.setItem(CONFIG.backupKey, raw);
    storage.removeItem(CONFIG.saveKey);
    return { state: null, status: 'corrupt' };
  }
}

export function exportSave(state: GameState): string {
  return btoa(serialize(state));
}

export function importSave(text: string): GameState | null {
  try {
    return parseSave(atob(text.trim()));
  } catch {
    return null;
  }
}

export function clearSave(storage: StorageLike): void {
  storage.removeItem(CONFIG.saveKey);
}
