# ADR-0001: Defeat drops the player back one Level

Status: Accepted

## Context
The Boss attacks the player. We needed a rule for what happens when player HP reaches 0.

## Decision
On Defeat the Level drops by 1 (never below 1). Money, Upgrades and Weapons are kept. The fight restarts with a fresh random Boss for the lower Level, and player HP is fully reset.

## Consequences
- Losing has a real but soft cost: lost progress, not lost purchases.
- Players can't get permanently stuck: upgrades carry over, so a lower Level gets easier.
- Need to prevent a farm loop. Rewards are paid per Victory at that Level, so repeating a lower Level is still allowed but earns less than pushing forward.
- Update plans/boss-fight-incremental.md assumption 5 (was "free retry").
