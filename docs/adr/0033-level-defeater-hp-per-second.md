# ADR-0033: Level Defeater HP loss and regen are per second

Status: Accepted (rule for regen timing is an assumption)

## Context
ADR-0029 made levels per second an upgradable rate (for example 45/s or 156/s). ADR-0027 charged 5-10% of Max HP per round and regenerated every 3 rounds. At high rates that kills the player instantly.

## Decision
- The total HP loss per second stays about constant, whatever the rate: about 5-10% of Max HP per second (random in that range, set in `config.ts`).
- The loss per level shrinks as the rate grows: `lossPerLevel = lossPerSecond / levelsPerSecond`. At 1 level/s it is the full 5-10% per level; at 100 levels/s it is 0.05-0.1% per level.
- **Regen is time-based:** the player regenerates (base 30% of Max HP, ADR-0030) every 3 seconds. At the starting rate of 1 level/s this is the same as "every 3 rounds".
- The HP loss upgrade (ADR-0029) lowers the loss per second; the regen upgrade raises the regen amount. The no-damage upgrade (ADR-0030) removes the loss entirely.

## Consequences
- Speed is limited by Diamond cost, not by HP. High rates are as survivable as low ones, so the upgrade is worth buying.
- HP is still a real constraint at all rates: the loss per second versus regen per second decides if the player can hold a Level or slowly dies. With the base numbers: about 7.5% per second lost versus 30% every 3 seconds (10% per second) regained. That is sustainable on average, but it can still bounce on a bad random streak.
- The batch of Levels per frame (ADR-0029) charges HP in proportion to the time elapsed, not to the levels skipped. This is simpler than per-level HP math.
- Boss damage at deeper Levels does not affect the Level Defeater loss (it is a percentage of Max HP), so Level depth never changes whether it is survivable.
- Tests: total loss over 10 seconds is the same at 1, 45 and 156 levels/s (within the random range), regen every 3 seconds, and the no-damage upgrade stops all loss.
