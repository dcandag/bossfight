import Decimal from 'break_infinity.js';
import {
  BOSSES,
  BOSS_BY_ID,
  CONFIG,
  SKILLS,
  SKILL_BY_ID,
  UPGRADE_BY_ID,
  WEAPONS,
  WEAPON_BY_ID,
  type SkillDef,
  type UpgradeId,
} from './config';
import { createBlankState, emptyUpgrades, emptyWeapons, freshBossLevels, type GameState, type Rng } from './state';

export interface Stats {
  damageMult: Decimal;
  critChance: number;
  critMult: number;
  maxHp: Decimal;
  defense: number;
  moneyMult: number;
  costMult: number;
  healPct: number;
  diamondMult: number;
  startMoney: number;
}

export interface ClickResult {
  damage: Decimal;
  crit: boolean;
  taken?: Decimal;
  victory?: { reward: Decimal; level: number; bossLevel: number };
  defeat?: { fromLevel: number; toLevel: number; bossId: string; bossLevel: number };
}

export function skillLevel(state: GameState, id: string): number {
  return state.skills[id] ?? 0;
}

export function baseBossHp(level: number): Decimal {
  return new Decimal(CONFIG.bossHpGrowth).pow(level - 1).mul(CONFIG.bossHpBase);
}

export function baseBossDamage(level: number): Decimal {
  return new Decimal(CONFIG.bossDamageGrowth).pow(level - 1).mul(CONFIG.bossDamageBase);
}

export function baseReward(level: number): Decimal {
  return new Decimal(CONFIG.rewardGrowth).pow(level - 1).mul(CONFIG.rewardBase);
}

export function prestigeMultiplier(state: GameState): Decimal {
  return new Decimal(CONFIG.prestigeMultiplier).pow(state.prestigeCount);
}

export function getStats(state: GameState): Stats {
  const s = (id: string) => skillLevel(state, id);
  const u = state.upgrades;

  const damageMult = prestigeMultiplier(state)
    .mul(1 + 0.1 * u.damage)
    .mul(1 + 0.1 * s('off-power'))
    .mul(1 + 0.2 * s('off-warlord'));

  const maxHp = new Decimal(CONFIG.playerBaseHp)
    .mul(1 + 0.1 * u.maxHp)
    .mul(1 + 0.1 * s('sur-hp'))
    .mul(1 + 0.25 * s('sur-giant'));

  return {
    damageMult,
    critChance: Math.min(1, CONFIG.baseCritChance + 0.01 * u.critChance + 0.01 * s('off-crit')),
    critMult: CONFIG.baseCritMult + 0.1 * u.critDamage + 0.1 * s('off-critdmg'),
    maxHp,
    defense: 10 * u.defense + 10 * s('sur-def') + 25 * s('sur-fortress'),
    moneyMult: (1 + 0.1 * s('eco-greed')) * (1 + 0.25 * s('eco-tycoon')),
    costMult: 1 - Math.min(CONFIG.maxCostDiscount, 0.02 * s('eco-haggle')),
    healPct: Math.min(CONFIG.maxHealPct, CONFIG.baseHealPct + 0.05 * s('sur-heal')),
    diamondMult: 1 + 0.1 * s('eco-gems'),
    startMoney: 250 * s('eco-start') ** 2,
  };
}

export function weaponDamageSum(state: GameState): Decimal {
  let sum = new Decimal(1);
  for (const w of WEAPONS) {
    const owned = state.weapons[w.id] ?? 0;
    if (owned > 0) sum = sum.add(new Decimal(w.baseDamage).mul(owned));
  }
  return sum;
}

export function clickDamage(state: GameState, stats: Stats = getStats(state)): Decimal {
  return weaponDamageSum(state).mul(stats.damageMult);
}

export function damageTaken(bossDamage: Decimal, defense: number): Decimal {
  return bossDamage.mul(100).div(100 + defense);
}

export function defenseReductionPct(defense: number): number {
  return 100 - 10000 / (100 + defense);
}

export function upgradeCost(id: UpgradeId, level: number, costMult: number): Decimal {
  const def = UPGRADE_BY_ID.get(id)!;
  return new Decimal(CONFIG.costGrowth).pow(level).mul(def.baseCost).mul(costMult).ceil();
}

export function weaponPrice(weaponId: string, owned: number, costMult: number): Decimal {
  const def = WEAPON_BY_ID.get(weaponId)!;
  return new Decimal(CONFIG.costGrowth).pow(owned).mul(def.basePrice).mul(costMult).ceil();
}

export function isWeaponUnlocked(state: GameState, weaponId: string): boolean {
  const def = WEAPON_BY_ID.get(weaponId);
  if (!def) return false;
  return def.startsUnlocked || skillLevel(state, `unlock-${weaponId}`) >= 1;
}

function addMaxHpDelta(state: GameState, oldMax: Decimal): void {
  const newMax = getStats(state).maxHp;
  state.hp = newMax.gte(oldMax) ? state.hp.add(newMax.sub(oldMax)) : state.hp.min(newMax);
}

export function buyUpgrade(state: GameState, id: UpgradeId): boolean {
  const def = UPGRADE_BY_ID.get(id)!;
  const level = state.upgrades[id];
  if (level >= def.maxLevel) return false;
  const stats = getStats(state);
  const cost = upgradeCost(id, level, stats.costMult);
  if (state.money.lt(cost)) return false;
  state.money = state.money.sub(cost);
  state.upgrades[id] = level + 1;
  if (id === 'maxHp') addMaxHpDelta(state, stats.maxHp);
  return true;
}

export function buyWeapon(state: GameState, weaponId: string): boolean {
  if (!isWeaponUnlocked(state, weaponId)) return false;
  const cost = weaponPrice(weaponId, state.weapons[weaponId] ?? 0, getStats(state).costMult);
  if (state.money.lt(cost)) return false;
  state.money = state.money.sub(cost);
  state.weapons[weaponId] = (state.weapons[weaponId] ?? 0) + 1;
  return true;
}

export type BuyAmount = 1 | 10 | 'max';

function repeatBuy(buy: () => boolean, amount: BuyAmount): number {
  const limit = amount === 'max' ? Infinity : amount;
  let bought = 0;
  while (bought < limit && buy()) bought++;
  return bought;
}

export function buyUpgradeMany(state: GameState, id: UpgradeId, amount: BuyAmount): number {
  return repeatBuy(() => buyUpgrade(state, id), amount);
}

export function buyWeaponMany(state: GameState, weaponId: string, amount: BuyAmount): number {
  return repeatBuy(() => buyWeapon(state, weaponId), amount);
}

// ---- Skill tree ----

export function skillCost(def: SkillDef, level: number): number {
  return Math.ceil(def.baseCost * def.costGrowth ** level);
}

export function skillPrereqsMet(state: GameState, def: SkillDef): boolean {
  return def.prereqs.every((p) => skillLevel(state, p) >= 1);
}

export function buySkill(state: GameState, id: string): boolean {
  const def = SKILL_BY_ID.get(id);
  if (!def) return false;
  const level = skillLevel(state, id);
  if (level >= def.maxLevel || !skillPrereqsMet(state, def)) return false;
  const cost = skillCost(def, level);
  if (state.diamonds.lt(cost)) return false;
  const oldMax = getStats(state).maxHp;
  state.diamonds = state.diamonds.sub(cost);
  state.skills[id] = level + 1;
  addMaxHpDelta(state, oldMax);
  return true;
}

export function respecableSpent(state: GameState): number {
  let spent = 0;
  for (const def of SKILLS) {
    if (def.kind !== 'leveled') continue;
    for (let l = 0; l < skillLevel(state, def.id); l++) spent += skillCost(def, l);
  }
  return spent;
}

export function respecFee(state: GameState): number {
  const spent = respecableSpent(state);
  return spent === 0 ? 0 : Math.max(1, Math.ceil(spent * CONFIG.respecFeePct));
}

// Weapon unlocks are permanent (ADR-0017), so only leveled nodes are reset and refunded.
export function respec(state: GameState): boolean {
  const spent = respecableSpent(state);
  const fee = respecFee(state);
  if (spent === 0 || state.diamonds.lt(fee)) return false;
  state.diamonds = state.diamonds.add(spent - fee);
  for (const def of SKILLS) {
    if (def.kind === 'leveled') delete state.skills[def.id];
  }
  state.hp = state.hp.min(getStats(state).maxHp);
  return true;
}

// ---- Boss and turns ----

export function pickBoss(previousId: string | null, rng: Rng) {
  const pool = BOSSES.length > 1 ? BOSSES.filter((b) => b.id !== previousId) : BOSSES;
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
}

export function bossLevelOf(state: GameState, bossId: string): number {
  return state.bossLevels[bossId] ?? 1;
}

export function spawnBoss(state: GameState, rng: Rng): void {
  const def = pickBoss(state.boss.id, rng);
  const level = bossLevelOf(state, def.id);
  let maxHp = baseBossHp(level).mul(def.hpMult);
  if (state.defeatsInRow >= CONFIG.hiddenHelpDefeats) maxHp = maxHp.mul(CONFIG.hiddenHelpHpFactor);
  state.boss = { id: def.id, level, hp: maxHp, maxHp, turn: 0 };
}

export function createInitialState(rng: Rng): GameState {
  const state = createBlankState();
  state.hp = getStats(state).maxHp;
  spawnBoss(state, rng);
  return state;
}

// Reward scales with the boss's own level; fighting below your best player level pays half.
export function rewardFor(state: GameState, bossLevel: number, bossId: string): Decimal {
  const boss = BOSS_BY_ID.get(bossId)!;
  let reward = baseReward(bossLevel).mul(boss.hpMult).mul(getStats(state).moneyMult);
  if (state.level < state.bestLevel) reward = reward.mul(CONFIG.replayRewardFactor);
  return reward;
}

export function performClick(state: GameState, rng: Rng): ClickResult {
  const stats = getStats(state);
  const boss = BOSS_BY_ID.get(state.boss.id)!;
  const crit = rng() < stats.critChance;
  let damage = clickDamage(state, stats);
  if (crit) damage = damage.mul(stats.critMult);

  state.boss.hp = state.boss.hp.sub(damage);
  const result: ClickResult = { damage, crit };

  if (state.boss.hp.lte(0)) {
    const bossLevel = state.boss.level;
    const reward = rewardFor(state, bossLevel, state.boss.id);
    state.money = state.money.add(reward);
    state.runMoney = state.runMoney.add(reward);
    state.hp = state.hp.add(stats.maxHp.mul(stats.healPct)).min(stats.maxHp);
    state.bossLevels[boss.id] = bossLevel + 1;
    state.level += 1;
    state.bestLevel = Math.max(state.bestLevel, state.level);
    state.defeatsInRow = 0;
    spawnBoss(state, rng);
    result.victory = { reward, level: bossLevel, bossLevel: bossLevel + 1 };
    return result;
  }

  state.boss.turn += 1;
  if (state.boss.turn >= boss.n) {
    state.boss.turn = 0;
    const taken = damageTaken(baseBossDamage(state.boss.level).mul(boss.dmgMult), stats.defense);
    state.hp = state.hp.sub(taken);
    result.taken = taken;
    if (state.hp.lte(0)) {
      const fromLevel = state.level;
      const bossFrom = state.boss.level;
      state.level = Math.max(1, fromLevel - 1);
      state.bossLevels[boss.id] = Math.max(1, bossFrom - 1);
      state.defeatsInRow += 1;
      state.hp = stats.maxHp;
      spawnBoss(state, rng);
      result.defeat = { fromLevel, toLevel: state.level, bossId: boss.id, bossLevel: state.bossLevels[boss.id] };
    }
  }
  return result;
}

export function createClickLimiter(capPerSecond: number = CONFIG.clickCapPerSecond) {
  const stamps: number[] = [];
  return (nowMs: number): boolean => {
    while (stamps.length > 0 && nowMs - stamps[0] >= 1000) stamps.shift();
    if (stamps.length >= capPerSecond) return false;
    stamps.push(nowMs);
    return true;
  };
}

// ---- Prestige ----

// Every Prestige needs Best Level 10 in the current run, and each Prestige restarts at Level 1.
export function prestigeUnlockLevel(): number {
  return CONFIG.prestigeUnlockLevel;
}

export function canPrestige(state: GameState): boolean {
  return state.bestLevel >= prestigeUnlockLevel();
}

// 1 Diamond per 10 levels of Best Level (Level 10 = 1, Level 20 = 2, Level 30 = 3), plus the Gem Cutter bonus.
export function diamondsFor(state: GameState): Decimal {
  const base = Math.floor(state.bestLevel / CONFIG.levelsPerDiamond);
  return new Decimal(Math.floor(base * getStats(state).diamondMult));
}

// The Best Level at which the next Diamond is earned.
export function levelForNextDiamond(state: GameState): number {
  const current = diamondsFor(state).toNumber();
  const mult = getStats(state).diamondMult;
  let tens = Math.max(1, Math.floor(state.bestLevel / CONFIG.levelsPerDiamond));
  while (Math.floor(tens * mult) <= current) tens += 1;
  return tens * CONFIG.levelsPerDiamond;
}

export function prestigeIsLowReward(state: GameState): boolean {
  return diamondsFor(state).lte(CONFIG.lowDiamondWarning);
}

export function resetRun(state: GameState, rng: Rng): void {
  state.level = 1;
  state.bestLevel = 1;
  state.bossLevels = freshBossLevels();
  state.runMoney = new Decimal(0);
  state.upgrades = emptyUpgrades();
  state.weapons = emptyWeapons();
  state.defeatsInRow = 0;
  const stats = getStats(state);
  state.money = new Decimal(stats.startMoney);
  state.hp = stats.maxHp;
  spawnBoss(state, rng);
}

export function prestige(state: GameState, rng: Rng): boolean {
  if (!canPrestige(state)) return false;
  state.diamonds = state.diamonds.add(diamondsFor(state));
  state.prestigeCount += 1;
  resetRun(state, rng);
  return true;
}
