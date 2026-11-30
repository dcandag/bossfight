# ADR-0041: Prestige is available every time a run reaches Best Level 10

Status: Accepted (amends the unlock level in ADR-0009; supersedes earlier versions of this ADR that used Level 5 and 5, 10, 15...)

## Context
ADR-0009 unlocked Prestige at Level 20. The user then asked for Prestige at 5, 10, 15, 20..., and finally for "a prestige every time you reach level 10".

## Decision
- Prestige needs `Best Level >= 10` in the current run (`prestigeUnlockLevel` in `src/config.ts`). The requirement is the same every time.
- Each Prestige resets the run to Level 1 (ADR-0007), so the button locks again and unlocks once the next run reaches Best Level 10.
- The Prestige tab states the requirement ("Prestige is available every time a run reaches Best Level 10") and the locked button says "Unlocks at Best Level 10".

## Consequences
- Prestige is a short, repeatable loop of about 10 levels per run. A run is quick, so the x1.10 multiplier compounds fast (about x2.6 after 10 Prestiges, x6.7 after 20).
- Diamonds are `floor(Best Level / 10)` (ADR-0043), so a Prestige at Level 10 pays 1 Diamond. The low-reward warning (ADR-0024) shows at 1 Diamond and says which Best Level earns the next one. It never blocks Prestige.
- Boss levels are per boss (ADR-0042), so a boss that reached a high level resets to 1 on Prestige. Players are expected to push past 10 when a run is going well, since Diamonds grow with run money.
- Weapon unlocks cost 3 to 200 Diamonds (ADR-0017), so they open up over many short Prestiges.
- Tests: the unit test checks 9 is locked and 10 unlocks, and that the same requirement applies again after a Prestige. Playwright checks the button is locked below 10 and locked again right after a Prestige.
