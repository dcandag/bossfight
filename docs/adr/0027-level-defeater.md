# ADR-0027: Level Defeater (auto-level)

Status: Accepted (details open: regen amount, upgrades, what happens at 0 HP)

## Context
The user wants an endgame automation so progress doesn't depend only on clicking.

## Decision
- The **Level Defeater** is a one-time purchase costing **1e15 Diamonds (1qa)**. Once bought, it works at any Level.
- When switched on, it runs one **round** per second. Each round auto-wins the current Level: pays the normal Money reward (including replay and skill bonuses) and gives Level +1.
- Each round costs the player **5% to 10% of Max HP** (random in that range, set in `config.ts`). Every **3 rounds** the player regenerates HP.
- The Level Defeater can be **upgraded** with Diamonds: rounds per second, HP loss, regen and a Money bonus (ADR-0029).
- The player can switch it on and off.

## Consequences
- This adds the game's only timer (1 per second), which breaks the "no timers" rule in ADR-0003. The timer must be driven by timestamps and handle background tabs, not by counting ticks.
- It needs rules for running out of HP: a normal Defeat applies (ADR-0030).
- The regen amount per 3 rounds is set in ADR-0030 (30% of Max HP, placeholder).
- It reduces the need for clicking late in the game, which is intended.
- With 1e15 Diamonds required, reaching it needs a huge amount of Run Money (about 1e33 with the placeholder Diamond formula, ADR-0009). This is only reachable with big numbers (ADR-0028).
- Rewards per second from auto rounds must be tuned against clicking so manual play still matters early.
- Resolved in ADR-0029: more levels per second means more rounds per second, each still costing 5-10% HP.
- Tests: one round per second with a fake clock, HP loss within 5-10%, regen every 3rd round, on and off switch, and no rounds while stopped.
