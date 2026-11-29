# ADR-0002: No attack speed upgrade in v1

Status: Accepted

## Context
Combat is click-to-attack. An attack speed stat only makes sense with auto-hits or a click cooldown, both of which add rules and balance work.

## Decision
Drop attack speed from v1. All damage to the Boss comes from clicks. Upgrades in v1: damage, crit chance, crit damage, max HP, defense, plus buying Weapons.

## Consequences
- Simpler loop: only the Boss attack timer runs on its own.
- Risk of click fatigue at high Levels. Mitigation: strong damage and crit scaling; revisit auto-damage after playtesting.
- Can be added later as a new upgrade without changing the save format much (new field with a default).
