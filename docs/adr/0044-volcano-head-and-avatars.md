# ADR-0044: Volcano Head boss and player avatars

Status: Accepted (amends ADR-0039)

## Context
The user asked for a seventh boss, the Volcano Head, and for the player to choose an avatar: samurai warrior, medieval knight, Roman soldier, Persian warrior, Genghis Khan cavalryman or barbarian. Each avatar should have its own attack move on click, and should fall down and die when the player is defeated.

## Decision
- **Volcano Head**: counter-attacks every 4th click (N = 4), HP multiplier 2.2, damage multiplier 1.8. A smoking mountain with an angry lava face; it erupts in its attack pose.
- **Avatars** are drawn with the same procedural 512x512 sprite pipeline as the bosses (idle0, idle1, attack) and shown next to the boss (layout in ADR-0045). Default: Medieval Knight.
- The choice is picked in the Fight tab and stored in `settings.avatar`. Saves without it, or with an unknown id, load with the default (no save version bump). Prestige and Reset keep it.
- Each avatar has its own click animation (superseded by ADR-0045: a Slash / Jump Attack / class-special combo).
- On defeat the avatar falls over, turns grey and stays down for about 1.8 s, then gets up. The game state respawns the player immediately (ADR-0001), so this is only visual. With reduced motion the fallen pose is still shown, without the animation.

## Consequences
- The roster has 7 bosses; the random pick never repeats the last boss.
- Avatars are cosmetic only and do not change any stats.
- Tests: sprites for every boss and avatar (tests/sprites.test.ts), avatar and Volcano Head logic and saves (tests/logic.test.ts), and picker, attack moves, death and Volcano Head in the browser (tests/e2e/game.spec.ts).
