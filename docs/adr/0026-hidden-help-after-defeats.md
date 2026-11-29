# ADR-0026: Hidden help after repeated Defeats

Status: Accepted (80% and 3 are tuning placeholders)

## Context
A Defeat drops the player one Level (ADR-0001) and HP only partly recovers after Victory (ADR-0019). A player can end up stuck at a wall, especially before their first Prestige.

## Decision
The game counts **Defeats in a row**. When the count is 3 or more, the next Boss spawns with 80% of its normal HP. The counter resets to 0 on a Victory. The threshold (3) and the HP factor (0.8) are constants in `config.ts`.

The help is hidden: there is no message and no visible change to the Boss's listed stats, only its actual HP.

## Consequences
- The save needs `defeatsInRow` (ADR-0023). It resets on Prestige.
- Reward is not reduced when help is active (it uses the Boss type's HP multiplier, ADR-0014). Players on a losing streak get a small, quiet boost.
- Because the help is not shown, the UI must display the Boss's real current HP and max HP. Do not show the unhelped figure, or the HP bar would look wrong.
- Unlisted help can feel inconsistent if players notice it. The README or docs should mention it, even if the game does not.
- Tests: the counter increments on Defeat and resets on Victory and Prestige, HP is 80% from the third Defeat in a row, and rewards are unchanged.
