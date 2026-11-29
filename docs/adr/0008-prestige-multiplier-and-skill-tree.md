# ADR-0008: Prestige gives a x1.10 multiplier; Diamonds are spent in a skill tree

Status: Accepted (skill tree contents and diamond amounts still open)

## Context
ADR-0007 added Prestige with Diamonds and a Multiplier but left their use open.

## Decision
- Each Prestige multiplies the permanent Multiplier by 1.10 (it compounds: after 3 Prestiges it is 1.10^3).
- Diamonds are a spendable currency. They are spent in a skill tree and are kept across Prestige.
- Skill tree contents, diamond income per Prestige and the Prestige unlock rule are still to be decided.

## Consequences
- Two prestige rewards to build and test: the automatic multiplier and the skill tree purchases.
- The save needs: `prestigeCount`, `diamonds`, and `skills: { [skillId]: level or owned }`. Multiplier can be derived from `prestigeCount` rather than stored.
- A skill tree UI is a real piece of work (nodes, prerequisites, costs). Keep it small in v1.
- Compounding 1.10x is slow at first but unbounded; check that it doesn't trivialize bosses after many Prestiges.
