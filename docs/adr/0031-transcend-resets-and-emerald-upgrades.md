# ADR-0031: Transcend resets and Emerald upgrades

Status: Accepted (Emerald formula, costs and exact effects still open)

## Context
ADR-0028 proposed Transcend at Level 1,000,000 with Emeralds, but left resets and rewards open.

## Decision
- **Resets on Transcend:** everything except Emeralds, the Transcend count and settings. That includes the Run (ADR-0007), Diamonds, the Skill Tree, the Prestige count and Multiplier, and the Level Defeater with its upgrades.
- **Kept:** Emeralds, Transcend count, settings, and the things bought with Emeralds.
- **Level Defeater:** lost on Transcend, but it can be kept by buying a node with Emeralds.
- **Four Emerald upgrades**, separate from the Skill Tree:
  1. **Prestige power:** increases the Multiplier gained per Prestige (the base is 1.10x, ADR-0008).
  2. **Diamond multiplier:** multiplies the Diamonds earned from Prestige.
  3. **More Emeralds:** increases the Emeralds earned per Transcend.
  4. **More income:** multiplies Money earned.
- The Emerald amount per Transcend is `floor(Best Level / 100,000)`; Emerald upgrade costs double each level (ADR-0032). Upgrade levels and the Level Defeater keep node cost are still to be decided.

## Consequences
- The Prestige Multiplier resets, but "prestige power" lets Emeralds make each future Prestige stronger. This is how Transcend speeds up the next climb to Level 1,000,000.
- Save: a `transcend` section (Emeralds, Transcend count, four upgrade levels, Level Defeater keep flag) that survives Transcend, in addition to the Prestige section (ADR-0023).
- Transcend needs its own confirmation dialog and preview, in the style of ADR-0024, listing what is kept and lost.
- Four upgrades are simple to build, test and balance, but every one applies to the formulas in `logic.ts`, so the order of multiplication must be fixed in one place (ADR-0011).
- Because the player must reach Level 1,000,000 first (about 11.6 days at the starting 1 level per second, much faster with rate upgrades, ADR-0034), Emerald prices and rewards must be balanced for both very long and very short runs.
- Tests: what resets and what is kept, the keep node preserves the Level Defeater, each upgrade changes only its own formula, and Emeralds survive a reset.
