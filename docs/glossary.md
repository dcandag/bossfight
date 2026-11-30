# Glossary

Shared terms for the Boss Fight Incremental game. Use these words in code, UI and docs.

| Term | Meaning |
|------|---------|
| **Boss** | The enemy being fought. 6 types, picked at random with no immediate repeat (ADR-0013, ADR-0036, ADR-0038, ADR-0039). Each type has an emoji, name, its own counter-attack interval N (ADR-0004) and HP and damage multipliers. Base HP and damage scale with Level. |
| **Level** | Your Level, your overall progress. +1 for each Victory over any Boss, -1 for each Defeat. Minimum 1. Shown in the top bar as "Your Level" (ADR-0042). |
| **Boss Level** | Each Boss type has its own level, starting at 1. It rises by 1 only when you beat that Boss and drops by 1 when that Boss beats you. A Boss's HP, damage and reward come from its own Boss Level. Shown above the sprite (ADR-0042). |
| **Best Level** | The highest Your Level ever reached. Fighting while Your Level is below it pays reduced Money (ADR-0005). |
| **Turn** | One player click (at most ~10 per second count, ADR-0015). The player hits the Boss; every Nth Turn the Boss counter-attacks (ADR-0003). |
| **Defeat (player)** | Player HP reaches 0. Your Level drops by 1 (floor 1) and the Boss that beat you drops 1 Boss Level (floor 1). Money and upgrades are kept. After 3 Defeats in a row the next Boss has 80% HP (hidden help, ADR-0026). See ADR-0001, ADR-0042. |
| **Victory** | Boss HP reaches 0. Player gets Money = base reward (from that Boss's level) x boss HP multiplier (50% if Your Level is below Best Level), heals 25% of Max HP (ADR-0019), Your Level +1, that Boss's level +1, and a new random Boss appears (ADR-0014, ADR-0042). |
| **Money** | The only currency. Earned from Victories, spent on upgrades and weapons. |
| **Upgrade** | A purchasable stat level bought with Money: damage, crit chance, crit damage, max HP, defense. Max level 1000 (crit chance: 100, total crit capped at 100%), cost x1.15 per level (ADR-0021, ADR-0022). No attack speed in v1 (ADR-0002). |
| **Weapon** | A purchasable item with a base damage. 9 weapons (docs/weapons.md). Can be bought many times; the player owns a count of each (ADR-0006). Sword and Spear are available at the start; the other 7 are unlocked through the Skill Tree and stay unlocked after Prestige (ADR-0017). |
| **Prestige** | Reset all progress and return to Level 1 in exchange for Diamonds and a permanent Multiplier. Unlocks every time a run reaches Best Level 10 (ADR-0007, ADR-0009, ADR-0041). |
| **Run** | One playthrough from Level 1 until the next Prestige. |
| **Run Money** | Total Money earned from Victories during the current Run. Resets on Prestige. Shown for information only; Diamonds no longer depend on it (ADR-0043). |
| **Diamonds earned** | 1 Diamond per 10 levels of Best Level (Level 10 = 1, 20 = 2, 30 = 3), plus the Gem Cutter bonus, rounded down (ADR-0043). |
| **Diamonds** | Second currency, earned by Prestige and spent in the Skill Tree. Kept across Prestige (ADR-0008). |
| **Multiplier** | Permanent bonus. Each Prestige multiplies it by 1.10 (compounding). Kept across Prestige (ADR-0008). |
| **Level Defeater** | One-time purchase for 1e15 Diamonds. Once on, auto-wins Levels at a rate in levels per second (1/s at first, upgradeable to e.g. 45/s or 156/s): Money and Level +1 each, no fight (ADR-0027, ADR-0029). Costs about 5-10% of Max HP per second in total, with regen every 3 seconds (ADR-0033). At 0 HP it is a normal Defeat; a permanent upgrade removes the HP loss (ADR-0030). Upgradeable with Diamonds: levels per second, HP loss, regen, Money bonus (ADR-0029). |
| **Round** | One automatic Level win by the Level Defeater (ADR-0027). |
| **Transcend** | Higher layer above Prestige. Unlocks at Level 1,000,000 and rewards Emeralds. Resets everything except Emeralds, Transcend count and settings (ADR-0028, ADR-0031). |
| **Emeralds** | Third currency, earned by Transcend (floor(Best Level / 100,000), ADR-0032) and spent on 4 upgrades whose cost doubles each level (prestige power, Diamond multiplier, more Emeralds, more income) and a Level Defeater keep node. Kept across Transcend (ADR-0031, ADR-0032). |
| **Skill Tree** | 3 branches (Offense, Survival, Economy), 15+ nodes bought with Diamonds. Nodes are one-time or leveled; shown as a visual tree with connecting lines; respec costs Diamonds. Data-driven in config.ts (ADR-0010, ADR-0016). |
