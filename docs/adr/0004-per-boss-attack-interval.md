# ADR-0004: Each boss type has its own counter-attack interval (N)

Status: Accepted

## Context
ADR-0003 makes the Boss counter-attack every Nth click. A single global N would make all bosses feel the same apart from their numbers.

## Decision
Each Boss type defines its own N (for example, fast boss = 2, slow boss = 6) in `config.ts`. N does not change with Level; only boss HP and damage scale with Level.

## Consequences
- Bosses feel different: fast bosses hit more often for less, slow bosses hit rarely.
- Boss damage per hit should be tuned against N so that long-run damage per click is roughly comparable across types (or deliberately not).
- The random pick of a Boss type now affects difficulty, not just looks. Balance needs to be checked per type.
- Tests can pin a boss type to check exact counter-attack timing.
