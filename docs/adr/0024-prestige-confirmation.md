# ADR-0024: Prestige confirmation, preview and low-reward warning

Status: Accepted (warning rule simplified; see Decision)

## Context
Prestige wipes most progress (ADR-0007), so a mistaken click is costly. Players also need to know when Prestige is worth it.

## Decision
- **Preview:** the Prestige tab always shows the Diamonds the player would earn if they Prestige now (from Run Money, ADR-0009), the new Multiplier, and how much more Run Money is needed for the next Diamond.
- **Confirmation:** a dialog listing what is gained (Diamonds, new Multiplier) and what is lost (Level, Best Level, Money, Run Money, Upgrades, Weapon copies), with Cancel and Confirm buttons. Kept: Diamonds, Skill Tree, unlocked weapons, prestige count.
- **Low-reward warning:** the dialog shows a warning when the Diamonds earned are at or below a threshold (default 1, set in `config.ts`). It states the Run Money needed for the next Diamond so the player can decide. It does not block Prestige.

## Consequences
- The warning is a simple threshold, not a forecast of what a few more Levels would earn. A forecast would need a model of the player's progress rate and is left out of v1.
- `logic.ts` needs a pure function for the Diamond preview and one for "Run Money needed for the next Diamond", reused by the tab and the dialog. With `floor(sqrt(runMoney / 1000))` the next-Diamond point is `1000 * (diamonds + 1)^2`.
- Prestige must only be possible while the unlock condition holds (ADR-0009); the button is disabled with a hint otherwise.
- Tests: preview matches the actual award, the dialog shows the right lists, Cancel changes nothing, and the warning appears at the threshold.
