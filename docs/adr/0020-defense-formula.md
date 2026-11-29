# ADR-0020: Defense uses a percentage formula with diminishing returns

Status: Accepted

## Context
The first plan used flat subtraction (`max(1, bossDamage - defense)`). With multiplicative growth (ADR-0011) and numbers up to 1e24 and beyond (ADR-0015), a flat value either does nothing or makes the player immune.

## Decision
Damage taken per Boss hit = `bossDamage * 100 / (100 + defense)`.

- 0 defense: full damage. 100 defense: half. 300 defense: a quarter.
- It can never reach zero, so the player is never fully immune, and there is no need for a hard cap.
- Defense comes from the Defense upgrade and from Survival skill nodes (ADR-0010).

## Consequences
- Defense keeps helping at any size, but with diminishing returns, so stacking it is never broken.
- Defense levels need to be tuned so the early upgrades give a visible effect (a few % at first).
- Display the reduction as a percentage (`100 - 10000 / (100 + defense)`) in the UI so players can see what Defense does.
- Replaces the formula in the earlier plan: damage taken is no longer `max(1, bossDamage - defense)`.
- Tests: 0, 100 and 300 defense give 100%, 50% and 25%; huge defense stays above 0; no NaN.
