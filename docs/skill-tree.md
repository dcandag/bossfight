# Skill tree

Diamonds buy these (ADR-0010, ADR-0016). Data lives in `src/config.ts`. Leveled node cost = `ceil(baseCost * growth^level)`. Weapon unlocks are one-time and are not refunded by respec. Respec fee = 10% of the Diamonds spent on leveled nodes (minimum 1).

A node needs every prerequisite at level 1 or more.

## Offense (orange)

| Node | Max | Base cost | Effect | Needs |
|------|-----|-----------|--------|-------|
| Sharpen | 10 | 1 (x1.5) | +10% damage per level | none |
| Keen Eye | 10 | 2 (x1.5) | +1% crit chance per level | Sharpen |
| Brutal | 10 | 3 (x1.5) | +0.1x crit multiplier per level | Keen Eye |
| Warlord | 10 | 5 (x1.6) | +20% damage per level | Brutal |
| Unlock Lance, Bow, Crossbow, Boulder Catapult, Missiles, Asteroid Catapult, Planet Catapult | 1 | 3, 6, 12, 25, 50, 100, 200 | Adds the weapon to the shop | Sharpen, then the previous unlock |

## Survival (blue)

| Node | Max | Base cost | Effect | Needs |
|------|-----|-----------|--------|-------|
| Toughness | 10 | 1 (x1.5) | +10% max HP per level | none |
| Iron Skin | 10 | 2 (x1.5) | +10 defense per level | Toughness |
| Second Wind | 5 | 3 (x1.7) | +5% heal after each victory per level | Iron Skin |
| Giant | 10 | 5 (x1.6) | +25% max HP per level | Second Wind |
| Fortress | 10 | 8 (x1.6) | +25 defense per level | Giant |

## Economy (green)

| Node | Max | Base cost | Effect | Needs |
|------|-----|-----------|--------|-------|
| Greed | 10 | 1 (x1.5) | +10% money per level | none |
| Haggler | 10 | 2 (x1.5) | -2% shop prices per level (max -20%) | Greed |
| Head Start | 10 | 3 (x1.5) | Start each run with 250 x level² money | Haggler |
| Tycoon | 10 | 5 (x1.6) | +25% money per level | Head Start |
| Gem Cutter | 5 | 8 (x1.8) | +10% Diamonds from Prestige per level | Tycoon |

Total: 21 nodes in 3 branches. All numbers are placeholders to tune after playtesting.
