# ADR-0007: Prestige is in v1 (diamonds and a multiplier)

Status: Accepted (details open; superseded in part by ADR-0008)

## Context
The first plan put Prestige out of scope. The user wants it in v1: restart from the beginning in exchange for a permanent reward.

## Decision
Prestige resets all progress and returns the player to Level 1. In exchange the player gains **diamonds** and a permanent **multiplier**.

Reset on Prestige: Level, Best Level, Money, Upgrades, Weapons.
Kept on Prestige: diamonds, prestige multiplier, prestige count.

## Consequences
- The save needs a `prestige` section (diamonds, multiplier, count) that survives resets.
- A second currency (diamonds) is added; what it buys is not decided yet.
- Balance work grows: the multiplier changes every damage and reward number.
- Needs a confirmation dialog, since Prestige wipes progress.
- Open questions: when Prestige unlocks, how many diamonds are earned, whether diamonds are spent or only counted for the multiplier, and the multiplier formula. See the next grilling questions.
