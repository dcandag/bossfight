# ADR-0043: 1 Diamond per 10 levels of Best Level

Status: Accepted (supersedes the Diamond formula in ADR-0009)

## Context
Diamonds were `floor(sqrt(runMoney / 1000))`, with a minimum of 1. With Prestige available every 10 levels (ADR-0041), that paid 1 Diamond almost every time and was hard for players to predict. The user asked for a simple rule: 1 Diamond per 10 levels, so Level 20 gives 2 and Level 30 gives 3.

## Decision
- Diamonds earned = `floor(Best Level / 10)` (`levelsPerDiamond` in `src/config.ts`), where Best Level is the highest Your Level reached in the current run.
- The Gem Cutter skill (+10% Diamonds per level) multiplies that count, rounded down: Best Level 50 with Gem Cutter 2 gives `floor(5 x 1.2) = 6`.
- Money no longer affects Diamonds. Run Money stays in the save and on the Prestige tab for information only.
- The Prestige tab and the confirm dialog show the Diamonds you would get now and the Best Level where the next Diamond is earned (`levelForNextDiamond`).

## Consequences
- The reward is easy to understand and predictable: push deeper in a run to earn more.
- Prestige at Level 10 always pays 1 Diamond, so the low-reward warning (ADR-0024) shows at exactly 1 Diamond and names the next target level.
- Pushing past 10 is the only way to earn more per Prestige. A player must trade a longer run against more frequent Prestiges, and each Prestige's x1.10 multiplier makes deeper runs easier.
- Diamond income is now bounded by level depth, not money, so it no longer snowballs with economy upgrades. The Level Defeater price (1e15 Diamonds, ADR-0027) is far out of reach on this curve and must be rebalanced when that phase is built.
- Existing saves keep their Diamonds. Only future Prestiges use the new rule.
- Tests: 1, 1, 2, 2, 3 and 10 Diamonds at Best Level 10, 19, 20, 29, 30 and 100; money has no effect; Gem Cutter rounding; next-Diamond level; Playwright checks the previews for Level 10 (1) and Level 30 (3, no warning).
