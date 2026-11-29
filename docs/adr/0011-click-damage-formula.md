# ADR-0011: Click damage formula

Status: Accepted

## Context
ADR-0006 made Weapons stackable but left the total damage formula open.

## Decision
Bare hands deal a base of 1 damage, so the player can fight from the first click. Each hit is calculated as:

`damage = (1 + sum(weapon.base * owned)) * damageUpgradeBonus * skillBonus * prestigeMultiplier`

then a crit is rolled last: on a crit, `damage *= critMultiplier`. Weapons are added first (additive), and all bonuses after that multiply.

All pieces live in one pure function in `logic.ts` so the order is fixed in one place.

## Consequences
- Early game works with no purchases.
- Multiplicative stacking can grow fast; crit chance is capped and the numbers are tuned in `config.ts`.
- Tests can pin each term separately (weapons only, upgrades only, skills only, multiplier only, crit).
- Damage is a decimal; display rounds it with number formatting (1.2K, 3.4M) and the HP check uses the unrounded value.
