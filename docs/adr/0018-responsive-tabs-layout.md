# ADR-0018: Desktop-first responsive layout with tabs

Status: Accepted

## Context
The game needs a screen layout, and the visual skill tree (ADR-0016) is large.

## Decision
Desktop-first, responsive down to phone widths. A tap counts as a click. Navigation is by tabs:
1. **Fight:** Boss, HP bars, Level, Money, click area.
2. **Shop:** Weapons and Upgrades.
3. **Prestige / Skill Tree:** Prestige button and the visual Skill Tree.

The Fight tab's key numbers (Level, Money) stay visible in a header on every tab. The Skill Tree scrolls and zooms on small screens.

## Consequences
- Only one tab is on screen at a time, so the UI stays simple on phones and the fight is never covered.
- Tab switching must not interrupt or reset a fight; game state lives outside the UI.
- The Prestige tab can be hidden or shown locked until Level 20 (ADR-0009); the Skill Tree may still be viewable earlier. To be decided during build.
- Playwright runs on a desktop viewport and one phone-size viewport.
- Tap and click must both count as Turns, with the click cap applied to both (ADR-0015); avoid double counting touch plus click events.
