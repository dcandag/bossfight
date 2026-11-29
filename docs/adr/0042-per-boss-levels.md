# ADR-0042: Each boss has its own level

Status: Accepted (amends ADR-0001, ADR-0005, ADR-0014)

## Context
The label above the boss showed the player's level, so a boss could appear at a "higher level" without you having beaten it. The user wants the boss's own level shown.

## Decision
- There are two kinds of level:
  - **Your Level** (header, "Your Level" and "Your Best"): +1 per victory over any boss, -1 per defeat (minimum 1). Prestige unlocks from your Best Level (ADR-0041).
  - **Boss Level** (label above the sprite): each boss type has its own level, starting at 1. It rises by 1 only when you beat that boss, and drops by 1 (minimum 1) when that boss beats you.
- A boss spawns at its own level. Its HP, damage and reward come from that level (`bossHpGrowth`, `bossDamageGrowth`, `rewardGrowth` in `src/config.ts`).
- The replay reduction (ADR-0005) is unchanged: fighting while Your Level is below Your Best pays half.
- Prestige resets all boss levels to 1, together with Your Level.
- Messages name the boss: "Victory! ... Robot is now Level 3" and "Defeated by Dragon! ... Dragon drops to Level 2".

## Rebalance
Each boss levels about 6 times slower than the player (6 bosses), so the old per-level growth rates made the game far too easy (a bot reached Your Level 80 in about 1,000 clicks). Growth is now the old rates compounded over 6: HP 3.8 (was 1.25), damage 2.7 (was 1.18), reward 3.0 (was 1.2). With these the bot reaches Level 20 in about 3,300 clicks, like before.

## Consequences
- The save format is version 2: `bossLevels` and `boss.level`. Version 1 saves are migrated by giving every boss the old player level, so difficulty and progress carry over.
- A boss you rarely meet stays easy, and one you keep losing to gets easier. Fights are less predictable than before, because the next boss's level depends on which boss it is.
- Growth per boss level is steep (HP x3.8), so a boss that levels twice in a row jumps a lot. Tune after playtesting.
- Tests: beating a boss raises only its level, a defeat lowers only the boss that won, HP scales with boss level not player level, and the version 1 migration.
