# ADR-0013: 15+ boss types, deliberately unequal

Status: Accepted (roster size amended by ADR-0036: v1.0 ships with 4 bosses)

## Context
ADR-0004 gave each boss type its own counter-attack interval N. The roster size and how much bosses differ were open.

## Decision
- At least 15 boss types, defined as data in `config.ts`: id, name, emoji, N, HP multiplier, damage multiplier.
- Bosses are deliberately unequal. Some are tougher or hit harder than others. No attempt to equalize damage per click.
- Boss HP at a Level = `baseHP(level) * boss.hpMultiplier`; boss hit damage = `baseDamage(level) * boss.damageMultiplier`.
- The next boss is picked at random from all types (rule against repeating the last boss is still to be decided).

## Consequences
- Fights vary in difficulty by luck of the draw, which makes random picks matter and can feel unfair on a Defeat. ADR-0001 keeps that cost soft.
- Rewards may need to depend on boss difficulty (open question) so a hard boss isn't paid the same as an easy one.
- Balance work: 15+ types times Level scaling. Provide a tuning table or script that prints expected clicks to kill and damage taken for each boss at sample Levels.
- Tests: pin a boss type to check HP and damage multipliers, N timing, and that random picks only return configured types.
