# ADR-0034: Transcend can become very fast; Level Defeater must batch levels

Status: Accepted (rate cap and formulas still open)

## Context
ADR-0029 made levels per second upgradable (for example 45/s or 156/s). The user intends that, with enough upgrades, the player can reach Level 1,000,000 and Transcend in an hour, a minute, or even a second (about 1,000,000 levels per second).

## Decision
- The levels per second rate has no low cap. Late upgrade levels can reach rates of 1,000,000 levels/s or more.
- The Level Defeater must **not** loop level by level. For each tick it works out the result of skipping `k` levels at once:
  - Levels: `level += k`.
  - Money: the sum of the reward over those levels, a geometric series (reward grows 1.2x per level, ADR-0014), computed with a closed formula.
  - Run Money and Diamonds: updated from that sum.
  - HP: per-second loss and regen (ADR-0033), not per level.
- Time to Transcend is roughly `1,000,000 / levelsPerSecond`: 11.6 days at 1/s, about 1.8 hours at 156/s, 1 second at 1,000,000/s.

## Consequences
- The 11.6 days figure in ADR-0028, ADR-0031 and ADR-0032 is the starting-rate case only.
- Transcend can be repeated quickly, so Emeralds (ADR-0032) become a fast loop. Emerald costs doubling each level (ADR-0032) are what limit it. This is intended.
- Money for skipped levels needs geometric-series math on big numbers (ADR-0028). Level stays a plain number; values derived from it are big numbers.
- At very high rates, the bonuses that depend on the Level (boss HP and reward growth) are only used through the formulas, so cost stays constant per tick.
- Must still catch up fairly after a background tab: compute elapsed time times rate in one step.
- Preview and confirm dialogs for Transcend (ADR-0024 style) matter even more, since a player may Transcend many times per minute. Consider an optional "Auto-Transcend" later (not in scope now).
- Tests: batched result equals a level-by-level loop for small k, closed-form sum matches at large k, no NaN or Infinity at extreme values, and a 1,000,000 levels/s tick reaches Level 1,000,000 in one step.
