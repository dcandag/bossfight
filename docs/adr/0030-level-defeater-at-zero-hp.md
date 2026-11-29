# ADR-0030: Level Defeater at 0 HP, and the no-damage upgrade

Status: Accepted (base regen of 30%, cost of the no-damage upgrade and behavior after a Defeat are assumptions)

## Context
ADR-0027 and ADR-0029 define the Level Defeater, its HP loss per round and its regen. We needed to know what happens when HP runs out, and whether HP loss can be removed.

## Decision
- **At 0 HP:** it counts as a **normal Defeat** (ADR-0001): Level drops by 1 (minimum 1), HP is fully reset, and the Defeats in a row counter goes up (ADR-0026).
- **No-damage upgrade:** a permanent, one-time upgrade in the Level Defeater (bought with Diamonds) that removes the HP loss per round completely. After buying it, the Level Defeater can never cause a Defeat.
- **Base regen:** 30% of Max HP every 3 rounds (placeholder in `config.ts`), which is above the average loss of about 22.5% per 3 rounds.

## Assumptions (to confirm)
- After a Defeat caused by the Level Defeater, it **keeps running** from the lower Level. It does not switch itself off.
- Auto rounds count as Victories for the Defeats in a row counter (ADR-0026), so a Victory resets it.
- Regen every 3 rounds is the only healing while the Level Defeater runs. The 25% heal per Victory (ADR-0019) does not apply to auto rounds.

## Consequences
- The HP loss upgrade in ADR-0029 now has an end point: reducing loss, and then removing it with the no-damage upgrade.
- Before the no-damage upgrade, a fast Level Defeater can bounce around a Level wall: win a few Levels, lose HP, get a Defeat, drop a Level, repeat. Rewards still flow, so this is a slow loss, not a stall.
- After the no-damage upgrade, regen and the HP loss upgrade become useless. Place them before it in the Level Defeater upgrade order so players do not waste Diamonds, or refund them.
- Save: stores the no-damage flag along with the other Level Defeater fields (ADR-0023).
- Tests: Defeat at 0 HP drops one Level and resets HP, the counter rises, no HP loss after the no-damage upgrade, and the Level Defeater never causes a Defeat in that state.
