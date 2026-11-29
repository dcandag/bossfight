# ADR-0005: Replays below the best Level pay reduced money

Status: Accepted

## Context
ADR-0001 drops the player one Level on Defeat. Replaying easier Levels could become a farming loop that bypasses the challenge.

## Decision
The game tracks a **best Level** (highest Level ever reached). Victory reward is based on the Level fought. If the Level fought is below the best Level, the reward is multiplied by a replay factor (default 50%, set in `config.ts`). At or above the best Level, the reward is full.

## Consequences
- Farming is possible but slow, so Defeat has a cost without blocking recovery.
- The save needs a `bestLevel` field in addition to the current `level`.
- Rewards depend on two values (Level fought and best Level), so tests need a case for each side of the threshold.
- The 50% factor is a tuning number; check it during playtesting.
