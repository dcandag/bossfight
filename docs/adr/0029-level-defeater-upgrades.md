# ADR-0029: Level Defeater upgrades

Status: Accepted (costs, caps and exact effects are tuning placeholders)

## Context
ADR-0027 introduced the Level Defeater with fixed behavior: one round per second, 5-10% HP lost per round, regen every 3 rounds. The user wants upgrades so it grows over time.

## Decision
The Level Defeater has four leveled upgrades, all bought with **Diamonds** (the same currency as the Level Defeater itself):

1. **Levels per second:** the rate at which the Level Defeater wins Levels. It starts at 1 per second. Each upgrade level adds the next Fibonacci number and the cost doubles (ADR-0035). Each Level won is one round.
2. **HP loss:** lowers the 5-10% HP lost per round.
3. **Regen:** raises the HP regenerated every 3 rounds.
4. **Money bonus:** raises the Money earned while the Level Defeater is running.

Costs rise per level; level caps and exact numbers are set in `config.ts`. A fifth, one-time upgrade removes HP loss completely (ADR-0030).

## Consequences
- **Resolved in ADR-0033:** HP loss is charged per second (5-10% of Max HP per second), so the loss per level shrinks as the rate grows, and regen is every 3 seconds.
- More rounds per second also means more HP lost per second, so upgrade 1 alone makes the player run out of HP faster. Upgrades 2 and 3 keep it sustainable. This creates a real trade-off between speed and survival.
- The base regen amount must beat the average loss over 3 rounds (about 22.5% of Max HP) or the Level Defeater stalls early. This is a key tuning check. The base amount is still open.
- At high rates the game cannot run one step per level. It computes a batch of levels per tick with closed-form math (ADR-0034), and also catches up fairly after a background tab (timestamps, ADR-0027).
- Diamonds now have a large sink at the high end, in addition to the skill tree (ADR-0010) and respec (ADR-0016). Diamond income (ADR-0009) must be tuned for all three.
- Save stores the four upgrade levels, plus whether the Level Defeater is bought and switched on (ADR-0023).
- Tests: rounds per second match the upgrade level, HP loss stays within the reduced range, regen applies every 3rd round, the Money bonus applies only while running, and batch processing gives the same result as single steps.
