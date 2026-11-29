# ADR-0040: Player base HP is 200

Status: Accepted (amends ADR-0019 and ADR-0020 numbers only)

## Context
Bosses hit hard and often (the Raging Bull, the KING Tornado), so the player's starting 100 HP was thin. The user asked for double the HP.

## Decision
- `playerBaseHp` in `src/config.ts` goes from 100 to **200**.
- Everything that scales from it follows: Max HP upgrades (+10% of base per level, so +20 HP per level), the Toughness and Giant skills, and the 25% heal after each Victory (now +50 HP at base).
- Boss damage is unchanged, so the player survives about twice as many boss hits.

## Consequences
- Early levels are noticeably safer. The balance bot reaches Level 20 with only the Sword and Spear, as before, and should get there with fewer defeats.
- Existing saves keep their current HP, which is below the new maximum, and refill when the player is defeated or heals. Nothing breaks.
- The Max HP upgrade is worth the same percentage as before but more HP in absolute terms, so its price (30 base) is now a better deal. Retune after playtesting if needed.
- Tests that assumed 100 HP were updated (victory heal +50, Max HP upgrade +20).
