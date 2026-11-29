# ADR-0019: Partial heal after each Victory

Status: Accepted (25% is a tuning placeholder)

## Context
The Boss attacks the player (ADR-0003) and Defeat costs a Level (ADR-0001). We needed a rule for player HP between fights.

## Decision
After each Victory the player heals 25% of Max HP (never above Max HP). The heal percentage is a constant in `config.ts` and can be raised by skill nodes. After a Defeat, HP is fully reset (see ADR-0001). After Prestige, HP starts at full Max HP.

## Consequences
- HP carries over from one boss to the next, so damage taken matters across several fights, not just one. Max HP, Defense and the heal skill nodes have a long-term job.
- A streak of tough bosses can wear the player down and cause a Defeat, which drops a Level. This creates a natural difficulty wall.
- Defeat does a full reset so the player never starts a retry in a hopeless low-HP state.
- Tests: heal is capped at Max HP, heal runs after a Victory only, Defeat resets to full, and a Max HP upgrade changes the heal amount.
- Balance risk: if the average damage taken per boss is higher than the heal, the player always spirals to Defeat. Check this when tuning.
