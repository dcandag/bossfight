# ADR-0022: Crit chance is linear, capped at 100%

Status: Accepted (reading of "for crit only max 100" to be confirmed)

## Context
ADR-0021 gave every Money upgrade a max level of 1000. At +1% per level, crit chance reaches 100% at level 95, so the later levels would do nothing.

## Decision
- Crit chance upgrade: +1% per level on top of a 5% base, with a **max level of 100** (an exception to the 1000 cap in ADR-0021).
- Total crit chance (upgrade plus skill tree bonuses) is capped at **100%**. Anything above 100% is wasted.
- Crit damage keeps the standard 1000 max level.

## Consequences
- Players can reach guaranteed crits, so crit damage becomes the long-term crit stat.
- The UI shows the crit chance upgrade as MAX at level 100 and shows the capped total.
- Skill nodes that add crit chance become useless once the upgrade is maxed. Place them early in the tree or make them give crit damage instead, so they stay valuable.
- `logic.ts` applies `Math.min(1, chance)` in one place.
- Tests: chance at levels 0, 95 and 100, the cap at 100% with skill bonuses, and a purchase blocked at level 100.
