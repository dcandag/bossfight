# Weapons

Values live in `src/config.ts`. Each weapon can be bought many times (ADR-0006). Price of the next copy = `basePrice * 1.15^owned` (ADR-0021). Damage adds up as `baseDamage * owned` (ADR-0011).

| # | Weapon | Base damage | Base price | Available |
|---|--------|-------------|------------|-----------|
| 1 | Sword | 1 | 10 | From the start |
| 2 | Spear | 5 | 100 | From the start |
| 3 | Lance | 25 | 1,500 | Skill Tree unlock (3 💎) |
| 4 | Bow | 125 | 25,000 | Skill Tree unlock (6 💎) |
| 5 | Crossbow | 625 | 500,000 | Skill Tree unlock (12 💎) |
| 6 | Boulder Catapult | 3,125 | 10 million | Skill Tree unlock (25 💎) |
| 7 | Missiles | 15,625 | 250 million | Skill Tree unlock (50 💎) |
| 8 | Asteroid Catapult | 78,125 | 7.5 billion | Skill Tree unlock (100 💎) |
| 9 | Planet Catapult | 390,625 | 250 billion | Skill Tree unlock (200 💎) |

Rules (ADR-0017): the Sword and Spear are open from the start. Weapons 3 to 9 each need their own one-time Skill Tree node, in order (the Lance node needs "Sharpen"). Unlocks survive Prestige and respec; owned copies reset on Prestige.

Balance check: Level 20 must be reachable with the Sword and Spear only. `tests/balance.test.ts` plays a greedy bot and fails if it cannot get there in 8,000 clicks (currently about 3,000).
