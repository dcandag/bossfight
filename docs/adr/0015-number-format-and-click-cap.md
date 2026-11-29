# ADR-0015: Number formatting and click-rate cap

Status: Accepted in part; number handling proposed to be replaced by ADR-0028 (big-number library)

## Context
Multiplicative stacking (ADR-0011) and Prestige (ADR-0008) make numbers grow quickly. With no timers (ADR-0003), clicks can also be automated.

## Decision
**Numbers:** plain JavaScript numbers (doubles), no big-number library. Display format:

| From | Suffix |
|------|--------|
| 1e3 | k |
| 1e6 | m |
| 1e9 | b |
| 1e12 | t |
| 1e15 | qa |
| 1e18 | qi |
| 1e21 | sx |
| 1e24 and above | scientific (e.g. 1.23e24) |

Below 1e3 show the plain number. Use 2 or 3 significant decimals.

**Click rate:** at most about 10 clicks per second count as Turns; extra clicks within the window are ignored. The cap is a constant in `config.ts`.

## Consequences
- Doubles keep about 15 to 16 significant digits, so above ~9e15 values are approximate. That is fine for display and for an incremental game, but tests must compare with tolerance at large values.
- Doubles run out at about 1.8e308. Add a safety cap (for example 1e300) on money and damage so values never become Infinity or NaN. Save loading must also reject NaN and Infinity.
- This replaces the earlier idea of capping values near 1e15.
- The click cap blocks held keys and basic autoclickers, but not determined cheating; the game is single player, so that is acceptable.
- Tests: formatter boundaries (999, 1000, 1e6, 1e21, 1e24), no NaN or Infinity, and the click cap (11 fast clicks produce 10 Turns).
