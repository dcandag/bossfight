import { UPGRADES, type UpgradeId } from '../src/config';
import {
  buyUpgrade,
  buyWeapon,
  createInitialState,
  getStats,
  upgradeCost,
  weaponDamageSum,
  weaponPrice,
  performClick,
} from '../src/logic';
import { mulberry32 } from '../src/rng';
import type { GameState } from '../src/state';

type Option = { cost: number; gain: number; buy: () => boolean };

// Simple greedy player: buys whatever adds the most damage per money, and survival when losing.
function bestPurchase(state: GameState, survival: boolean): Option | null {
  const stats = getStats(state);
  const costMult = stats.costMult;
  const sum = weaponDamageSum(state).toNumber();
  const mult = stats.damageMult.toNumber();
  const options: Option[] = [];

  for (const id of ['sword', 'spear'] as const) {
    const base = id === 'sword' ? 1 : 5;
    const cost = weaponPrice(id, state.weapons[id], costMult).toNumber();
    options.push({ cost, gain: (base * mult) / cost, buy: () => buyWeapon(state, id) });
  }
  const dmgCost = upgradeCost('damage', state.upgrades.damage, costMult).toNumber();
  options.push({ cost: dmgCost, gain: (sum * 0.1 * mult) / (1 + 0.1 * state.upgrades.damage) / dmgCost, buy: () => buyUpgrade(state, 'damage') });

  if (survival) {
    for (const id of ['maxHp', 'defense'] as UpgradeId[]) {
      const cost = upgradeCost(id, state.upgrades[id], costMult).toNumber();
      options.push({ cost, gain: 1 / cost, buy: () => buyUpgrade(state, id) });
    }
  }
  const affordable = options.filter((o) => state.money.gte(o.cost));
  if (affordable.length === 0) return null;
  return affordable.sort((a, b) => b.gain - a.gain)[0];
}

export function simulate(targetLevel: number, maxClicks: number, seed = 1) {
  const rng = mulberry32(seed);
  const state = createInitialState(rng);
  let clicks = 0;
  let defeats = 0;
  while (state.bestLevel < targetLevel && clicks < maxClicks) {
    const result = performClick(state, rng);
    clicks++;
    if (result.defeat) defeats++;
    for (;;) {
      const survival = state.defeatsInRow > 0 || state.hp.lt(getStats(state).maxHp.mul(0.5));
      const option = bestPurchase(state, survival);
      if (!option || !option.buy()) break;
    }
  }
  return { reached: state.bestLevel, clicks, defeats, state };
}

export const upgradeIds = UPGRADES.map((u) => u.id);
