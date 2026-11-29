# ADR-0032: Emerald reward and Emerald upgrade costs

Status: Accepted (constants are tuning placeholders)

## Context
ADR-0031 defined Transcend and the four Emerald upgrades but not how many Emeralds a Transcend pays or what the upgrades cost.

## Decision
- **Emeralds per Transcend:** `floor(Best Level / 100,000)`, so 10 Emeralds at the 1,000,000 unlock, 20 at Level 2,000,000, and so on. The "more Emeralds" upgrade (ADR-0031) multiplies this.
- **Emerald upgrade cost:** doubles each level: 1, 2, 4, 8, ... Emeralds for the 1st, 2nd, 3rd, 4th level of an upgrade. The cost for level n is `2^(n-1)`.
- Constants (100,000 and the cost base) live in `config.ts`.

## Consequences
- 10 Emeralds buys only the first 4 levels of one upgrade (1+2+4=7, plus 3 left over), so a first Transcend gives a small, felt bonus, not a huge one.
- Doubling costs mean each upgrade gets expensive fast, so it is naturally capped by Emerald income. The "more Emeralds" upgrade is the key one: it speeds up all the rest.
- Best Level above 1,000,000 is only reachable with the Level Defeater, so Emerald income depends on how far the Level Defeater can push before the player Transcends.
- Prestige and Transcend are different resets. A player must decide when to stop climbing and Transcend. A preview and confirmation (like ADR-0024) must show the Emeralds earned now and the Level needed for the next Emerald (a multiple of 100,000).
- Tests: Emeralds at 999,999, 1,000,000 and 2,500,000; with and without the "more Emeralds" upgrade; cost at levels 1 to 5; and purchase blocked without enough Emeralds.
