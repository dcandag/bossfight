# ADR-0045: Avatar move combos, class specials and the battle line

Status: Accepted (amends ADR-0044)

## Context
The user asked for avatars to have several moves (such as slashing and jumping attacks), a special move per class, and to stand on the same line as the boss: boss on the left, avatar on the right, with the avatar a quarter of the boss's size.

## Decision
- Each click plays the next move in a 3-move combo: **Slash**, then **Jump Attack**, then the **class special**, then back to Slash. Choosing another avatar restarts the combo.
- Class specials, each with its own sprite pose and animation:

| Avatar | Special | Look |
|--------|---------|------|
| Samurai Warrior | Samurai Slash | Dash cut that leaves a long red-and-white slash mark |
| Medieval Knight | Shield Bash | Shield shoved forward, sword raised |
| Roman Soldier | Spear Attack | Pilum thrust forward |
| Persian Warrior | Whirlwind | Scimitar spun in a full circle |
| Genghis Khan Cavalryman | Lance Charge | Horse rears, lance levelled |
| Barbarian | Crushing Blow | Axe slammed down, the ground cracks |

- Sprites gain two avatar-only poses: `slash` and `special`. Bosses keep idle0, idle1 and attack.
- The move name floats up over the avatar (not with reduced motion). The avatar picker shows each class's special.
- Battle line: boss on the left, avatar on the right, bottoms aligned. The avatar is 1/4 of the boss's width (`--boss-w / 4`) and has its own "Name · Level N" label, showing your level.
- Avatars are drawn facing right and their holder is mirrored with CSS (`scaleX(-1)`), so they face the boss, lunge toward it and fall away from it on defeat.

## Consequences
- Moves are cosmetic only; damage per click is unchanged.
- Tests: every avatar renders all five poses and they differ (tests/sprites.test.ts); every avatar has Slash, Jump Attack and a unique special (tests/logic.test.ts); the combo order, the six special animations and names, and the battle line layout are checked in the browser (tests/e2e/game.spec.ts).
