# ADR-0036: v1.0 ships with 4 bosses

Status: Accepted (amended by ADR-0038: the Angry Triathlete makes it 5 bosses)

## Context
ADR-0013 asked for 15+ boss types. The user supplied 4 (Robot, Hydra, Dragon, The KING Tornado) and decided that is enough for v1.0.

## Decision
v1.0 has 4 bosses, as listed in docs/boss-roster.md. The roster stays data in `config.ts`, so more bosses can be added later without code changes. The "15+" target in ADR-0013 moves to a later release.

## Consequences
- Fights repeat sooner. Because bosses are picked at random, avoid picking the same boss twice in a row (open rule from ADR-0013, now decided: no immediate repeat).
- The 4 bosses cover N = 2, 3, 3, 5, so counter-attack rhythm still varies.
- Balance checking is simpler: only 4 types to tune.
- Tests: the random pick only returns configured bosses, never repeats the previous boss, and works when more bosses are added.
