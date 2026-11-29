# ADR-0028: Transcend at Level 1,000,000 and big numbers

Status: Accepted for big numbers and build order (break_infinity.js from the start; Level Defeater, then Transcend after the core game). Transcend details still open. Supersedes the number handling in ADR-0015.

## Context
The user wants a higher layer above Prestige: after reaching Level 1,000,000 the player can **Transcend** and earn **emeralds**. They also expect numbers to go far past 1e300, and suggested "converting to scientific" after Level 3000.

## Decision (proposed)
- **Transcend** unlocks at Level 1,000,000 and rewards **emeralds**. What it resets, what emeralds buy, and the reward formula are still to be decided.
- **Numbers:** scientific notation is only a display format. Plain JavaScript numbers overflow at about 1.8e308, and with boss HP growth of 1.25x per Level, Level 3,100 is already past that. Level 1,000,000 needs values around 10^96,000. So the game uses **`break_infinity.js`** from the start for all Money, HP, damage, Diamonds, Run Money and costs. Level and counts stay as plain numbers.
- **Build order:** (1) core game: fight, shop, save, Prestige, skill tree; (2) Level Defeater (ADR-0027); (3) Transcend. Each phase must be playable and tested before the next begins.
- The display formatting from ADR-0015 (k, m, b, t, qa, qi, sx, then scientific from 1e24) stays, but is applied to big numbers.
- The safety cap near 1e300 and the "plain numbers" decision in ADR-0015 are replaced.

## Consequences
- All formulas in `logic.ts` become big-number operations (add, multiply, power, compare). This is slower and the code is more verbose, so it is best done from the start. Converting later would touch every formula, save and test.
- The save format must store big numbers as strings or as mantissa/exponent pairs (ADR-0023), and validate them on load.
- Level itself (up to 1e6 and beyond) fits in plain numbers; only the values derived from it need big numbers.
- Reaching Level 1,000,000 at 1 level per second takes about 11.6 days of continuous auto play at the starting rate. With rate upgrades it can drop to hours, minutes, or seconds (ADR-0034), so Transcend should be balanced for both ends.
- Open: the Transcend reset rules, the emerald formula and use, and whether Level has a hard maximum (the user said 1e303, which is effectively unreachable and behaves as no maximum).
- Tests: big-number math at extreme values (no NaN, no Infinity), save round trip of huge values, and formatter boundaries.
