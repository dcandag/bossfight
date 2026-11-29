# ADR-0039: Raging Bull joins the roster (6 bosses)

Status: Accepted (amends ADR-0038)

## Context
The user asked for a sixth boss. It was first requested as a different character, then changed to the Raging Bull.

## Decision
- Add the **Raging Bull**: counter-attacks every 3rd click (N = 3), HP multiplier 1.8, damage multiplier 2.0. A fast, hard-hitting brute.
- Sprite: a brown bull with wide cream horns, glaring red eyes under heavy brows, a gold nose ring, steam from the nostrils and a red anger mark. It stomps while idle (a hoof lifts, dust puffs). In the attack pose the head dips low and steam clouds billow.
- Animation: a quick head shake when hit, and a charge (paw back, side to side, then a gore forward) when it attacks.

## Consequences
- The roster has 6 bosses; the random pick never repeats the last boss.
- Hits often (N = 3) and hard (2.0x), so it is the most dangerous early boss. It pays 1.8x the base reward (ADR-0014).
- Tests: every boss, including this one, renders in all three poses at 512x512 (tests/sprites.test.ts), and the balance bot (Level 20 with only the Sword and Spear) still passes.
