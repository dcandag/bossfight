# ADR-0038: Angry Triathlete joins the roster (5 bosses)

Status: Accepted (amends ADR-0036)

## Context
ADR-0036 shipped v1.0 with 4 bosses. The user asked for a new boss, the Angry Triathlete, wearing swim, bike and run equipment, who is always angry.

## Decision
- Add the **Angry Triathlete**: counter-attacks every 4th click (N = 4), HP multiplier 2.0, damage multiplier 1.6.
- Sprite: swim goggles on the forehead and swim fins (swim), an aero helmet and a full bicycle (bike: two wheels and a red frame, walked beside him with a hand on the handlebars, hoisted up when he attacks), a race bib and tri-suit (run). He scowls in every pose; the attack pose is angrier (red eyes, open mouth, arms raised, more steam).
- Animation: a stagger when hit, and a charge (shake, then rush forward) when he attacks.

## Consequences
- The roster has 5 bosses; the random pick still never repeats the last boss.
- A fourth-click attacker with 1.6x damage sits between the Hydra and the Dragon in difficulty. The balance bot (Level 20 with only the Sword and Spear) still passes.
- Rewards scale with the HP multiplier (ADR-0014), so he pays 2x the base reward.
