# ADR-0009: Prestige unlocks at Level 20; Diamonds depend on money earned this run

Status: Superseded by ADR-0043 for the Diamond formula (the unlock level was amended by ADR-0041)

## Context
ADR-0007 and ADR-0008 left open when Prestige is available and how many Diamonds it pays.

## Decision
- Prestige unlocks when the player reaches Level 20. Assumed to mean Best Level 20 for the current run (so a Defeat that drops you to 19 doesn't relock it). To be confirmed.
- Diamonds earned = a function of **total Money earned this run** (money earned from Victories, not the current balance, so spending doesn't reduce it).
- Placeholder formula: `floor(sqrt(totalMoneyEarnedThisRun / 1000))`, minimum 1. Constants live in `config.ts`.

## Consequences
- The save needs `runMoneyEarned`, which is reset to 0 on Prestige.
- Diamond reward grows slowly with money (square root), so waiting longer helps but with diminishing returns.
- Replays at lower Levels (ADR-0005) still add to runMoneyEarned, so farming slightly increases Diamonds. The 50% replay penalty limits this.
- Tests: reward at exactly the unlock point, spending doesn't change the reward, and `runMoneyEarned` resets on Prestige.
