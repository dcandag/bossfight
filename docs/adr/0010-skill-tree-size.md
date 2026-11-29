# ADR-0010: Skill tree has 3 branches and 15+ nodes

Status: Accepted (exact nodes, costs and prerequisites still to be designed)

## Context
ADR-0008 made Diamonds spendable in a skill tree but left its size and content open. A small tree was recommended; the user chose a larger one.

## Decision
The skill tree has at least 15 nodes in 3 branches:
- **Offense:** +damage %, +crit chance, +crit damage.
- **Survival:** +max HP %, +defense.
- **Economy:** +money gain %, cheaper upgrades, starting Money each run.

Nodes are defined as data in `config.ts` (id, branch, cost in Diamonds, effect, prerequisite node ids), so the tree can be edited without code changes. The Skill Tree persists across Prestige.

## Consequences
- This is the biggest piece of v1 after the core fight. Build it data-driven, with a simple list or grid UI first and visual polish later.
- Skill bonuses feed into the same formulas as upgrades (damage, crit, HP, defense, rewards, costs), so the order of application (additive vs multiplicative) must be fixed in one place.
- "Starting Money each run" means `resetRun()` must read skill effects when it resets.
- Tests: prerequisite enforcement, can't buy without enough Diamonds, effects applied correctly, and the tree survives Prestige.
- Balance risk: ~15 nodes times the 1.10x Prestige multiplier can make the game trivially easy. Needs playtesting and caps (crit chance is already capped).
