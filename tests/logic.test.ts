import Decimal from 'break_infinity.js';
import { describe, expect, it } from 'vitest';
import { AVATAR_BY_ID, AVATARS, BOSS_BY_ID, CONFIG, DEFAULT_AVATAR, SKILLS, avatarMoves } from '../src/config';
import { fmt } from '../src/format';
import {
  baseBossHp,
  buySkill,
  buyUpgrade,
  buyWeapon,
  canPrestige,
  clickDamage,
  createClickLimiter,
  createInitialState,
  damageTaken,
  defenseReductionPct,
  diamondsFor,
  getStats,
  performClick,
  pickBoss,
  prestige,
  prestigeUnlockLevel,
  respec,
  respecFee,
  rewardFor,
  levelForNextDiamond,
  skillCost,
  spawnBoss,
  upgradeCost,
  weaponPrice,
} from '../src/logic';
import { mulberry32 } from '../src/rng';
import { exportSave, importSave, loadGame, parseSave, saveGame, serialize, type StorageLike } from '../src/save';
import type { GameState } from '../src/state';

const rng = () => mulberry32(42);
const noCrit = () => 0.99;

function fresh(): GameState {
  return createInitialState(rng());
}

function memoryStorage(): StorageLike & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

describe('formulas', () => {
  it('defense reduces damage by 0, 50 and 75 percent at 0, 100 and 300 and never reaches zero', () => {
    const d = new Decimal(100);
    expect(damageTaken(d, 0).toNumber()).toBeCloseTo(100);
    expect(damageTaken(d, 100).toNumber()).toBeCloseTo(50);
    expect(damageTaken(d, 300).toNumber()).toBeCloseTo(25);
    expect(damageTaken(d, 1e9).gt(0)).toBe(true);
    expect(defenseReductionPct(100)).toBeCloseTo(50);
  });

  it('bare hands deal 1 damage and weapons add up', () => {
    const state = fresh();
    expect(clickDamage(state).toNumber()).toBe(1);
    state.weapons.sword = 3;
    state.weapons.spear = 2;
    expect(clickDamage(state).toNumber()).toBe(1 + 3 + 10);
  });

  it('damage upgrades, skills and prestige multiply together', () => {
    const state = fresh();
    state.upgrades.damage = 10;
    state.skills['off-power'] = 5;
    state.prestigeCount = 2;
    const expected = 2 * 1.5 * 1.1 ** 2;
    expect(clickDamage(state).toNumber()).toBeCloseTo(expected);
  });

  it('crit chance is capped at 100 percent', () => {
    const state = fresh();
    state.upgrades.critChance = 100;
    state.skills['off-crit'] = 10;
    expect(getStats(state).critChance).toBe(1);
  });

  it('upgrade and weapon costs grow 1.15x per level', () => {
    expect(upgradeCost('damage', 0, 1).toNumber()).toBe(25);
    expect(upgradeCost('damage', 1, 1).toNumber()).toBe(Math.ceil(25 * 1.15));
    expect(weaponPrice('sword', 10, 1).toNumber()).toBe(Math.ceil(10 * 1.15 ** 10));
  });

  it('haggler discount is capped at 20 percent', () => {
    const state = fresh();
    state.skills['eco-haggle'] = 10;
    expect(getStats(state).costMult).toBeCloseTo(0.8);
  });
});

describe('number formatting', () => {
  it('uses k m b t qa qi sx and scientific from 1e24', () => {
    expect(fmt(0)).toBe('0');
    expect(fmt(999)).toBe('999');
    expect(fmt(1000)).toBe('1.00k');
    expect(fmt(1_500_000)).toBe('1.50m');
    expect(fmt(new Decimal('1e12'))).toBe('1.00t');
    expect(fmt(new Decimal('1e15'))).toBe('1.00qa');
    expect(fmt(new Decimal('1e18'))).toBe('1.00qi');
    expect(fmt(new Decimal('1e21'))).toBe('1.00sx');
    expect(fmt(new Decimal('9.99e23'))).toBe('999.00sx');
    expect(fmt(new Decimal('1e24'))).toBe('1.00e24');
    expect(fmt(new Decimal('1.234e300'))).toBe('1.23e300');
  });
});

describe('click limiter', () => {
  it('lets 10 clicks through in a second and ignores the 11th', () => {
    const allow = createClickLimiter(10);
    const results = Array.from({ length: 11 }, (_, i) => allow(i * 10));
    expect(results.filter(Boolean)).toHaveLength(10);
    expect(allow(1001)).toBe(true);
  });
});

describe('boss selection', () => {
  it('each boss has its own level: beating one raises only that boss and your level', () => {
    const state = fresh();
    state.boss.id = 'robot';
    state.boss.hp = new Decimal(1);
    const result = performClick(state, noCrit);
    expect(result.victory?.bossLevel).toBe(2);
    expect(state.bossLevels.robot).toBe(2);
    expect(state.bossLevels.hydra).toBe(1);
    expect(state.bossLevels.dragon).toBe(1);
    expect(state.level).toBe(2);
    // The next boss spawns at its own level, not at the player's level.
    expect(state.boss.id).not.toBe('robot');
    expect(state.boss.level).toBe(state.bossLevels[state.boss.id]);
    expect(state.boss.level).toBe(1);
  });

  it('a boss that beats you drops one level; other bosses are unchanged', () => {
    const state = fresh();
    state.level = 6;
    state.bestLevel = 6;
    state.bossLevels.dragon = 3;
    state.boss = { id: 'dragon', level: 3, hp: new Decimal(1e12), maxHp: new Decimal(1e12), turn: 4 };
    state.hp = new Decimal(0.001);
    const result = performClick(state, noCrit);
    expect(result.defeat).toEqual({ fromLevel: 6, toLevel: 5, bossId: 'dragon', bossLevel: 2 });
    expect(state.bossLevels.dragon).toBe(2);
    expect(state.bossLevels.robot).toBe(1);
  });

  it('boss HP scales with the boss level, not the player level', () => {
    const low = fresh();
    low.level = 30;
    low.bestLevel = 30;
    const high = fresh();
    for (const id of Object.keys(high.bossLevels)) high.bossLevels[id] = 5;
    spawnBoss(low, mulberry32(5));
    spawnBoss(high, mulberry32(5));
    expect(high.boss.id).toBe(low.boss.id);
    expect(high.boss.level).toBe(5);
    expect(low.boss.level).toBe(1);
    expect(high.boss.maxHp.div(low.boss.maxHp).toNumber()).toBeCloseTo(CONFIG.bossHpGrowth ** 4);
  });

  it('level only ever rises when a boss is killed', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const r = mulberry32(seed);
      const state = createInitialState(r);
      for (let i = 0; i < 1500; i++) {
        const level = state.level;
        const hpBefore = state.boss.hp;
        const result = performClick(state, r);
        if (state.level > level) {
          expect(result.victory).toBeDefined();
          expect(hpBefore.sub(result.damage).lte(0)).toBe(true);
        }
      }
    }
  });

  it('never repeats the previous boss', () => {
    const r = mulberry32(7);
    let prev: string | null = null;
    for (let i = 0; i < 200; i++) {
      const boss = pickBoss(prev, r);
      expect(boss.id).not.toBe(prev);
      prev = boss.id;
    }
  });
});

describe('turn engine', () => {
  it('boss counter-attacks every Nth click and defense reduces the damage', () => {
    const state = fresh();
    state.boss.id = 'robot';
    state.boss.turn = 0;
    state.boss.maxHp = state.boss.hp = new Decimal(1e9);
    const hpBefore = state.hp;
    performClick(state, noCrit);
    performClick(state, noCrit);
    expect(state.hp.eq(hpBefore)).toBe(true);
    const third = performClick(state, noCrit);
    expect(third.taken).toBeDefined();
    expect(state.hp.lt(hpBefore)).toBe(true);
  });

  it('victory pays money, heals 25 percent, raises level and records the best level', () => {
    const state = fresh();
    state.boss.id = 'robot';
    state.boss.hp = new Decimal(1);
    state.hp = new Decimal(50);
    const result = performClick(state, noCrit);
    expect(result.victory).toBeDefined();
    expect(state.level).toBe(2);
    expect(state.bestLevel).toBe(2);
    expect(state.money.toNumber()).toBe(10);
    expect(state.hp.toNumber()).toBe(100);
  });

  it('replays below the best level pay half', () => {
    const state = fresh();
    state.level = 3;
    state.bestLevel = 5;
    const full = rewardFor({ ...state, bestLevel: 3 }, 3, 'robot');
    const reduced = rewardFor(state, 3, 'robot');
    expect(reduced.toNumber()).toBeCloseTo(full.toNumber() / 2);
  });

  it('reward scales with the boss HP multiplier', () => {
    const state = fresh();
    expect(rewardFor(state, 1, 'king-tornado').toNumber()).toBeCloseTo(40);
    expect(rewardFor(state, 1, 'robot').toNumber()).toBeCloseTo(10);
  });

  it('defeat drops one level (minimum 1), resets HP and keeps money and upgrades', () => {
    const state = fresh();
    state.level = 5;
    state.bestLevel = 5;
    state.money = new Decimal(123);
    state.upgrades.damage = 2;
    state.boss.id = 'dragon';
    state.boss.turn = 4;
    state.boss.maxHp = state.boss.hp = new Decimal(1e12);
    state.hp = new Decimal(0.001);
    const result = performClick(state, noCrit);
    expect(result.defeat).toEqual({ fromLevel: 5, toLevel: 4, bossId: 'dragon', bossLevel: 1 });
    expect(state.level).toBe(4);
    expect(state.hp.eq(getStats(state).maxHp)).toBe(true);
    expect(state.money.toNumber()).toBe(123);
    expect(state.upgrades.damage).toBe(2);
    expect(state.defeatsInRow).toBe(1);
  });

  it('defeat at level 1 stays at level 1', () => {
    const state = fresh();
    state.boss.id = 'dragon';
    state.boss.turn = 4;
    state.boss.maxHp = state.boss.hp = new Decimal(1e12);
    state.hp = new Decimal(0.001);
    performClick(state, noCrit);
    expect(state.level).toBe(1);
  });

  it('after 3 defeats in a row the next boss has 80 percent HP, and a victory resets the count', () => {
    const state = fresh();
    state.level = 10;
    state.defeatsInRow = 3;
    spawnBoss(state, mulberry32(1));
    const normal = createInitialState(rng());
    normal.level = 10;
    spawnBoss(normal, mulberry32(1));
    expect(state.boss.maxHp.toNumber()).toBeCloseTo(normal.boss.maxHp.toNumber() * 0.8);
    state.boss.hp = new Decimal(1);
    performClick(state, noCrit);
    expect(state.defeatsInRow).toBe(0);
  });
});

describe('shop', () => {
  it('buying spends money and blocks when you cannot afford it', () => {
    const state = fresh();
    expect(buyWeapon(state, 'sword')).toBe(false);
    state.money = new Decimal(10);
    expect(buyWeapon(state, 'sword')).toBe(true);
    expect(state.weapons.sword).toBe(1);
    expect(state.money.toNumber()).toBe(0);
  });

  it('locked weapons cannot be bought until their skill node is bought', () => {
    const state = fresh();
    state.money = new Decimal(1e9);
    expect(buyWeapon(state, 'lance')).toBe(false);
    state.diamonds = new Decimal(10);
    expect(buySkill(state, 'unlock-lance')).toBe(false);
    expect(buySkill(state, 'off-power')).toBe(true);
    expect(buySkill(state, 'unlock-lance')).toBe(true);
    expect(buyWeapon(state, 'lance')).toBe(true);
  });

  it('upgrades stop at their max level', () => {
    const state = fresh();
    state.money = new Decimal('1e300');
    state.upgrades.critChance = CONFIG.maxCritChanceLevel;
    expect(buyUpgrade(state, 'critChance')).toBe(false);
  });

  it('buying Max HP raises current HP by the same amount', () => {
    const state = fresh();
    state.money = new Decimal(1000);
    const before = state.hp.toNumber();
    buyUpgrade(state, 'maxHp');
    expect(state.hp.toNumber()).toBeCloseTo(before + 20);
  });
});

describe('skill tree', () => {
  it('has at least 15 nodes in 3 branches', () => {
    expect(SKILLS.length).toBeGreaterThanOrEqual(15);
    expect(new Set(SKILLS.map((s) => s.branch)).size).toBe(3);
  });

  it('prerequisites are enforced and diamonds are spent', () => {
    const state = fresh();
    state.diamonds = new Decimal(50);
    expect(buySkill(state, 'off-crit')).toBe(false);
    expect(buySkill(state, 'off-power')).toBe(true);
    expect(buySkill(state, 'off-crit')).toBe(true);
    expect(state.diamonds.toNumber()).toBe(50 - skillCost(SKILLS.find((s) => s.id === 'off-power')!, 0) - 2);
  });

  it('respec refunds spent diamonds minus the fee, and keeps weapon unlocks', () => {
    const state = fresh();
    state.diamonds = new Decimal(30);
    buySkill(state, 'off-power');
    buySkill(state, 'unlock-lance');
    buySkill(state, 'sur-hp');
    const spentLeveled = 1 + 1;
    const fee = respecFee(state);
    expect(fee).toBe(1);
    const before = state.diamonds.toNumber();
    expect(respec(state)).toBe(true);
    expect(state.diamonds.toNumber()).toBe(before + spentLeveled - fee);
    expect(state.skills['off-power']).toBeUndefined();
    expect(state.skills['unlock-lance']).toBe(1);
  });

  it('respec fails when the fee cannot be paid', () => {
    const state = fresh();
    state.skills['off-power'] = 3;
    state.diamonds = new Decimal(0);
    expect(respec(state)).toBe(false);
  });
});

describe('prestige', () => {
  it('unlocks at Best Level 10 every time, including after a Prestige', () => {
    const state = fresh();
    expect(prestigeUnlockLevel()).toBe(10);
    state.bestLevel = 9;
    expect(canPrestige(state)).toBe(false);
    state.bestLevel = 10;
    expect(canPrestige(state)).toBe(true);

    expect(prestige(state, rng())).toBe(true);
    expect(canPrestige(state)).toBe(false);
    state.bestLevel = 9;
    expect(canPrestige(state)).toBe(false);
    state.bestLevel = 10;
    expect(canPrestige(state)).toBe(true);

    expect(prestige(state, rng())).toBe(true);
    expect(state.prestigeCount).toBe(2);
  });

  it('gives 1 diamond per 10 levels of Best Level, regardless of money', () => {
    const state = fresh();
    const at = (level: number) => {
      state.bestLevel = level;
      return diamondsFor(state).toNumber();
    };
    expect([at(10), at(19), at(20), at(29), at(30), at(100)]).toEqual([1, 1, 2, 2, 3, 10]);
    state.bestLevel = 20;
    state.money = new Decimal(0);
    state.runMoney = new Decimal(0);
    expect(diamondsFor(state).toNumber()).toBe(2);
    expect(levelForNextDiamond(state)).toBe(30);
  });

  it('the Gem Cutter skill adds 10 percent per level on top, rounded down', () => {
    const state = fresh();
    state.bestLevel = 50;
    state.skills['eco-gems'] = 2;
    expect(diamondsFor(state).toNumber()).toBe(6);
    expect(levelForNextDiamond(state)).toBe(60);
  });

  it('resets the run, keeps diamonds and skills, and raises the multiplier', () => {
    const state = fresh();
    state.level = 25;
    state.bestLevel = 25;
    state.money = new Decimal(1e6);
    state.runMoney = new Decimal(16_000);
    state.upgrades.damage = 5;
    state.weapons.sword = 4;
    state.skills['unlock-lance'] = 1;
    expect(prestige(state, rng())).toBe(true);
    expect(state.level).toBe(1);
    expect(state.bestLevel).toBe(1);
    expect(state.money.toNumber()).toBe(0);
    expect(state.runMoney.toNumber()).toBe(0);
    expect(state.upgrades.damage).toBe(0);
    expect(state.weapons.sword).toBe(0);
    expect(state.diamonds.toNumber()).toBe(2);
    expect(state.skills['unlock-lance']).toBe(1);
    expect(state.prestigeCount).toBe(1);
    expect(clickDamage(state).toNumber()).toBeCloseTo(1.1);
  });

  it('refuses to prestige before the unlock level', () => {
    const state = fresh();
    expect(prestige(state, rng())).toBe(false);
  });

  it('head start skill gives starting money after prestige', () => {
    const state = fresh();
    state.bestLevel = 20;
    state.skills['eco-start'] = 2;
    prestige(state, rng());
    expect(state.money.toNumber()).toBe(1000);
  });
});

describe('avatars', () => {
  it('offers the six requested avatars and a new game uses the default', () => {
    expect(AVATARS.map((a) => a.id)).toEqual(['samurai', 'knight', 'roman', 'persian', 'khan', 'barbarian']);
    expect(AVATAR_BY_ID.has(DEFAULT_AVATAR)).toBe(true);
    expect(fresh().settings.avatar).toBe(DEFAULT_AVATAR);
  });

  it('the chosen avatar survives save, load and export/import', () => {
    for (const { id } of AVATARS) {
      const state = fresh();
      state.settings.avatar = id;
      expect(parseSave(serialize(state)).settings.avatar).toBe(id);
      expect(importSave(exportSave(state))?.settings.avatar).toBe(id);
    }
  });

  it('a save from before avatars existed loads with the default avatar', () => {
    const old = JSON.parse(serialize(fresh()));
    delete old.settings.avatar;
    expect(parseSave(JSON.stringify(old)).settings.avatar).toBe(DEFAULT_AVATAR);
  });

  it('an unknown avatar id falls back to the default instead of corrupting the save', () => {
    const data = JSON.parse(serialize(fresh()));
    data.settings.avatar = 'ninja-turtle';
    expect(parseSave(JSON.stringify(data)).settings.avatar).toBe(DEFAULT_AVATAR);
  });

  it('every avatar has a combo of Slash, Jump Attack and its own class special', () => {
    const specials = AVATARS.map((a) => {
      const moves = avatarMoves(a.id);
      expect(moves.map((m) => m.id)).toEqual(['slash', 'jump', 'special']);
      expect(moves.map((m) => m.name).slice(0, 2)).toEqual(['Slash', 'Jump Attack']);
      expect(moves[2].pose).toBe('special');
      return moves[2].name;
    });
    expect(new Set(specials).size).toBe(AVATARS.length);
    expect(avatarMoves('samurai')[2].name).toBe('Samurai Slash');
    expect(avatarMoves('roman')[2].name).toBe('Spear Attack');
    expect(avatarMoves('barbarian')[2].name).toBe('Crushing Blow');
  });

  it('prestige keeps the chosen avatar', () => {
    const state = fresh();
    state.settings.avatar = 'barbarian';
    state.bestLevel = 20;
    prestige(state, rng());
    expect(state.settings.avatar).toBe('barbarian');
  });
});

describe('volcano head', () => {
  it('is on the roster with its own stats and a save slot for its level', () => {
    const volcano = BOSS_BY_ID.get('volcano-head');
    expect(volcano).toMatchObject({ name: 'Volcano Head', n: 4 });
    expect(fresh().bossLevels['volcano-head']).toBe(1);
  });

  it('can be picked, and spawns at its own level with scaled HP', () => {
    const state = fresh();
    state.bossLevels['volcano-head'] = 3;
    const volcano = BOSS_BY_ID.get('volcano-head')!;
    let seen = false;
    for (let i = 0; i < 200 && !seen; i++) {
      spawnBoss(state, mulberry32(i));
      seen = state.boss.id === 'volcano-head';
    }
    expect(seen).toBe(true);
    expect(state.boss.level).toBe(3);
    expect(state.boss.maxHp.eq(baseBossHp(3).mul(volcano.hpMult))).toBe(true);
  });

  it('counter-attacks every 4th click', () => {
    const state = fresh();
    state.boss = { id: 'volcano-head', level: 1, hp: new Decimal(1e12), maxHp: new Decimal(1e12), turn: 0 };
    const rolls = [0, 1, 2, 3].map(() => performClick(state, rng()).taken !== undefined);
    expect(rolls.filter(Boolean)).toHaveLength(1);
    expect(rolls[3]).toBe(true);
  });
});

describe('save', () => {
  it('round trips state including huge numbers', () => {
    const state = fresh();
    state.money = new Decimal('1.5e500');
    state.weapons.sword = 12;
    state.skills['off-power'] = 3;
    state.settings.muted = true;
    const copy = parseSave(serialize(state));
    expect(copy.money.eq(state.money)).toBe(true);
    expect(copy.weapons.sword).toBe(12);
    expect(copy.skills['off-power']).toBe(3);
    expect(copy.settings.muted).toBe(true);
    expect(copy.boss.id).toBe(state.boss.id);
  });

  it('migrates a version 1 save: every boss starts at the old player level', () => {
    const old = JSON.parse(serialize(fresh()));
    delete old.bossLevels;
    delete old.boss.level;
    old.version = 1;
    old.level = 7;
    old.bestLevel = 9;
    const migrated = parseSave(JSON.stringify(old));
    expect(migrated.version).toBe(CONFIG.saveVersion);
    expect(migrated.level).toBe(7);
    expect(migrated.boss.level).toBe(7);
    expect(Object.values(migrated.bossLevels).every((l) => l === 7)).toBe(true);
  });

  it('corrupt data starts fresh and keeps a backup copy', () => {
    const storage = memoryStorage();
    storage.setItem(CONFIG.saveKey, '{not json');
    const result = loadGame(storage);
    expect(result.status).toBe('corrupt');
    expect(result.state).toBeNull();
    expect(storage.getItem(CONFIG.backupKey)).toBe('{not json');
    expect(storage.getItem(CONFIG.saveKey)).toBeNull();
  });

  it('rejects impossible values and unknown ids', () => {
    const good = JSON.parse(serialize(fresh()));
    const bad = (patch: Record<string, unknown>) => JSON.stringify({ ...good, ...patch });
    expect(() => parseSave(bad({ money: 'NaN' }))).toThrow();
    expect(() => parseSave(bad({ money: '-5' }))).toThrow();
    expect(() => parseSave(bad({ level: 0 }))).toThrow();
    expect(() => parseSave(bad({ skills: { nope: 1 } }))).toThrow();
    expect(() => parseSave(bad({ upgrades: { ...good.upgrades, damage: 5000 } }))).toThrow();
    expect(() => parseSave(bad({ version: 99 }))).toThrow();
  });

  it('exports and imports, and a bad import returns null', () => {
    const state = fresh();
    state.level = 7;
    state.bestLevel = 7;
    const text = exportSave(state);
    expect(importSave(text)?.level).toBe(7);
    expect(importSave('garbage!!')).toBeNull();
  });

  it('save and load through storage', () => {
    const storage = memoryStorage();
    const state = fresh();
    state.diamonds = new Decimal(9);
    saveGame(storage, state);
    const loaded = loadGame(storage);
    expect(loaded.status).toBe('loaded');
    expect(loaded.state?.diamonds.toNumber()).toBe(9);
  });
});
