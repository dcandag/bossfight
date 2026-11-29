# ADR-0041: Prestige unlocks at Best Level 5, then 10, 15, 20...

Status: Accepted (amends the unlock level in ADR-0009)

## Context
ADR-0009 unlocked Prestige at Level 20. The user asked to unlock Prestige "every 5 levels", and confirmed the meaning: the 1st Prestige at Level 5, the 2nd at Level 10, the 3rd at Level 15, the 4th at Level 20, and so on.

## Decision
- Prestige needs `Best Level >= 5 * (prestigeCount + 1)`. The step (5) is `prestigeLevelStep` in `src/config.ts`.
- `prestigeUnlockLevel(state)` in `src/logic.ts` returns the level needed for the next Prestige. The Prestige tab shows it ("This Prestige needs Best Level N"), and the locked button states it.
- Each Prestige still resets the run to Level 1, so every Prestige needs a longer run than the last.

## Consequences
- The first Prestige comes early (about a minute of play), so the loop is learned quickly, and later Prestiges ask for steadily deeper runs.
- Diamonds are still `floor(sqrt(runMoney / 1000))` with a minimum of 1 (ADR-0009). Deeper runs earn more money, so the Diamond reward grows with each Prestige on its own.
- The x1.10 multiplier compounds per Prestige (ADR-0008), so the required Level rises by 5 each time while power grows by 10%. Watch this when tuning.
- The low-reward warning (ADR-0024) will show for the early Prestiges, since they earn the minimum Diamonds. It does not block Prestige.
- Weapon unlocks cost 3 to 200 Diamonds (ADR-0017), so they open up over the first several Prestiges.
- The balance bot still checks that Level 20 is reachable with only the Sword and Spear. That is now a general progression check.
- Tests: the unit test covers 5, 10 and 20; Playwright checks the next requirement (10) and a locked button right after the first Prestige.
