# ADR-0021: Every Money upgrade has a max level of 1000; cost grows 1.15x per level

Status: Accepted (crit chance has its own cap; see ADR-0022)

## Context
The plan listed six leveled stats bought with Money. We needed limits and cost growth.

## Decision
- Every Money upgrade (damage, crit damage, max HP, defense) has a maximum level of 1000. Crit chance is the exception: max level 100 (ADR-0022).
- Cost of the next level = `baseCost * 1.15^level`. The same 1.15x growth is used for weapon copies (ADR-0006).
- Money upgrades reset on Prestige (ADR-0007).

## Consequences
- At level 1000 the cost multiplier is about 1.15^1000 (around 1e60), which is above the scientific-notation threshold in ADR-0015 but still far below the 1e300 safety cap.
- The cost function must use plain math (`Math.pow`), and the UI shows "MAX" at level 1000.
- Crit chance can't just grow 1% per level: it would pass 100% at level 95. Resolved in ADR-0022.
- Boss and reward scaling (1.25x and 1.2x per Level) must stay in a range where players can plausibly reach Level 20 for Prestige before maxing upgrades.
- Tests: cost at levels 0, 1 and 1000, buying at max level is blocked, and Prestige resets levels.
