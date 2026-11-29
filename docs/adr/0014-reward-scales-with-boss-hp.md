# ADR-0014: Reward scales with the boss HP multiplier

Status: Accepted

## Context
ADR-0013 makes bosses deliberately unequal. Without scaling, a tough boss would pay the same as an easy one.

## Decision
Victory reward = `baseReward(level) * boss.hpMultiplier`, then the replay factor from ADR-0005 applies if the Level is below Best Level. Economy skill bonuses apply to the final amount. Run Money (ADR-0009) counts the final amount.

## Consequences
- Tougher bosses are bigger payouts, not just chores; luck evens out over time.
- Reward per click stays roughly steady across boss types, since both HP and reward scale with the same number.
- No extra field per boss: the reward is derived from hpMultiplier.
- Tests: reward for a pinned boss at a Level, with and without the replay factor and the money bonus.
