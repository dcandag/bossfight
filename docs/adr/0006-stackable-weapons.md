# ADR-0006: Weapons are stackable; no equipping

Status: Accepted

## Context
The first plan had ~5 Weapons, one equipped at a time. The user wants incremental-game behavior: buy the same Weapon repeatedly and own N of it.

## Decision
Each Weapon can be bought many times. The player owns a count per Weapon. Each Weapon contributes `base damage x owned count` to click damage, and the price of the next copy rises with the count owned (about 1.15x per copy, set in `config.ts`). There is no equip step. Damage, crit chance and crit damage upgrades apply on top of the total.

## Consequences
- Weapons become the main money sink and growth curve; upgrades are smaller boosts.
- Save stores `weapons: { [weaponId]: count }` instead of an equipped weapon.
- Counts can grow large, so number formatting and cost formulas must handle big values.
- Open: exact total-damage formula. Settled in ADR-0011.
