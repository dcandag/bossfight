# Boss roster (draft, for approval)

Values are placeholders. N = the boss counter-attacks every Nth click (ADR-0004). HP multiplier also scales the reward (ADR-0014). Bosses are deliberately unequal (ADR-0013). Emoji are suggestions.

| # | Name | Emoji | N | HP x | Damage x | Feel |
|---|------|-------|---|------|----------|------|
| 1 | Robot | 🤖 | 3 | 1.0 | 1.0 | Balanced baseline |
| 2 | Hydra | 🐍 | 3 | 1.5 | 1.2 | Tanky, steady hits |
| 3 | Dragon | 🐉 | 5 | 2.5 | 2.5 | Slow, hits very hard |
| 4 | The KING Tornado | 👑🌪️ | 2 | 4.0 | 2.0 | Toughest and fast: hits every 2nd click, biggest payout |
| 5 | Angry Triathlete | 🏊 | 4 | 2.0 | 1.6 | Always angry: swim goggles and fins, bike helmet and bicycle, running bib. Steady, hard-hitting endurance fighter |
| 6 | Raging Bull | 🐂 | 3 | 1.8 | 2.0 | Fast, hard-hitting brute (ADR-0039) |
| 7 | Volcano Head | 🌋 | 4 | 2.2 | 1.8 | Smoking lava-faced mountain that erupts (ADR-0044) |

Source: names given by the user (The KING Tornado, Hydra, Robot, Dragon, Angry Triathlete). The roster ships with these 5 (ADR-0036, ADR-0038). More can be added later in `src/config.ts`.

The level shown above a boss is that boss's own level (ADR-0042). It starts at 1 and rises only when you beat that boss. Your own progress level is shown in the top bar.
