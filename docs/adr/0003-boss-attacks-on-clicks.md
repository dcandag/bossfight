# ADR-0003: Boss attacks in response to clicks, not on a timer

Status: Accepted

## Context
With no auto-attack (ADR-0002), the Boss needs some way to threaten the player. Options were a fixed timer, a shrinking timer, a time limit, or attacking in response to clicks.

## Decision
The game is turn-based by click. Each click is one turn: the player hits the Boss, and the Boss counter-attacks every Nth click. Damage taken = max(1, boss damage - defense). The value of N is still to be decided.

## Consequences
- No timers or game loop: nothing runs while the player is idle, and inactive tabs cause no problems.
- Fully deterministic, so unit tests and Playwright tests are simple (click N times, expect X damage).
- Max HP and Defense still matter: they decide how many clicks you survive.
- Pressure comes from click count, not time. Fast clicking or an autoclicker is not penalized.
- Idle play is not possible: no progress without clicks.
