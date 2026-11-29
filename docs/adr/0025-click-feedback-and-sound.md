# ADR-0025: Click feedback, reduced motion and sound

Status: Accepted

## Context
With no timers (ADR-0003), feedback to each click is most of the game feel. The first plan left sound out of v1.

## Decision
- **Visual feedback:** floating damage numbers (larger and gold for a crit), boss hit flash, animated HP bars, a red flash when the Boss counter-attacks (with the damage taken shown), and a "+Money" popup on Victory.
- **Reduced motion:** respect the browser `prefers-reduced-motion` setting. When it is on, shake and flash effects are turned off; numbers and bars still update.
- **Sound:** simple sound effects (hit, crit, boss attack, Victory, Defeat, purchase) with a mute toggle. The mute choice is saved. Sound is on by default only after the first user click, which browsers require before audio can play.

## Consequences
- Sound is now in scope for v1. Sound effects are generated in code with the Web Audio API (short tones), so no audio files, licences or downloads are needed. Real audio files can replace them later.
- Settings (muted, and optionally volume) live in the save under a `settings` key (ADR-0023), and survive Prestige.
- Effects must stay light: with up to ~10 clicks per second (ADR-0015), floating numbers need a cap and cleanup so the page does not slow down.
- Tests: the mute toggle persists after a reload, and with `prefers-reduced-motion` the shake and flash classes are not applied (Playwright can emulate this).
