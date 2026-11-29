# Plan: Boss Fight Incremental (web game)

## Goal
A browser game. Click to hit a random boss. Beat it, earn money, buy upgrades, face a stronger boss. Progress is saved automatically.

## Inputs
- Used: your answers (click combat, 6 upgrade types, localStorage, emoji art, ~10 bosses, Playwright tests).
- Missing: no `inputs/` folder, no existing code, no art/audio/design docs. Everything is greenfield.

## Assumptions
1. Stack: **Vite + TypeScript, no UI framework** (see "Why this stack").
2. Single player, runs fully in the browser, no backend, no login.
3. No attack speed upgrade in v1. All damage to the Boss comes from clicks. See docs/adr/0002-drop-attack-speed.md.
4. The boss attacks you in response to your clicks, every Nth click. N is set per boss type (e.g. 2 = fast, 6 = slow) and does not change with level. Your Max HP and Defense reduce that damage. No timers. See docs/adr/0003-boss-attacks-on-clicks.md and 0004-per-boss-attack-interval.md.
5. If your HP reaches 0 you lose the fight: you keep your money and upgrades, drop back one boss level (minimum 1), and your HP is reset. See docs/adr/0001-defeat-drops-one-level.md.
6. "Random boss" = a random pick (never the same boss twice in a row) from the v1.0 roster of 6 bosses in docs/boss-roster.md (ADR-0013, ADR-0036, ADR-0038, ADR-0039). Each has an emoji, name, own counter-attack interval N, and HP and damage multipliers. Types are deliberately unequal. Base HP and damage come from the boss level (+1 each win).
7. "Multiple weapons" = a shop of 9 weapons (docs/weapons.md): Sword, Spear, Lance, Bow, Crossbow, Boulder Catapult, Missiles, Asteroid Catapult, Planet Catapult. Each can be bought many times; you own a count of each, and damage adds up (ADR-0006). No equipping.
8. Money is the main currency; Diamonds are a second currency from Prestige (ADR-0007). Upgrade and weapon costs grow about 1.15x per level or copy.
9. Save is one localStorage key with a version number (ADR-0023). Autosaves every 10 seconds and after each Victory, Prestige and purchase.
10. Desktop-first, usable on mobile. English only. Simple sound effects with a mute toggle (ADR-0025).
11. Numbers are tuning placeholders, kept in one config file so they are easy to change.

## Why this stack
- **Vite** is a free dev tool. It runs your game locally with instant reload and builds the final files you can host anywhere. It is not a framework.
- A framework (React etc.) isn't needed: one screen, small state. Plain TypeScript is simpler and faster to build.
- TypeScript catches mistakes in the game formulas.
- Playwright (your expertise) works with it directly.
- Alternative if you want it: React + Vite + TypeScript, but it adds weight for no gain here.

## Approach
Keep game logic separate from the screen:
- **Core logic** (pure functions, no DOM): formulas, boss scaling, damage, crits, costs. Easy to unit test.
- **State + save**: one game state object, serialized to localStorage.
- **UI**: renders the state, sends clicks to the logic.
- **Turn engine**: each click resolves one turn; the Boss counter-attacks every Nth click. No timers.

### Core formulas (placeholders, in `config.ts`)
- Boss HP = `50 * 1.25^(level-1)`; boss damage = `2 * 1.18^(level-1)`.
- Reward = `10 * 1.2^(level-1) * boss.hpMultiplier` (ADR-0014); multiplied by 0.5 if level < bestLevel (ADR-0005); then economy skill bonuses.
- Hit damage = `(1 + sum(weapon.base * owned)) * damageUpgradeBonus * skillBonus * 1.10^prestigeCount`, then a crit multiplier applied last (ADR-0011); crit multiplier = 1.5 + 0.1 * critDmgLevel, chance = min(100%, 5% + 1% per level + skill bonus), crit chance upgrade max level 100 (ADR-0022).
- Damage taken = `bossDamage * 100 / (100 + defense)` (ADR-0020).
- Upgrade cost = `base * 1.15^level`, max level 1000 (ADR-0021).

## Files to create
```
bossfight/
  index.html
  package.json, tsconfig.json, vite.config.ts
  playwright.config.ts
  src/
    main.ts            # start the game
    config.ts          # all tuning numbers, boss list, weapon list
    state.ts           # state shape, defaults
    logic.ts           # damage, crit, scaling, costs (pure)
    save.ts            # load/save/reset localStorage, versioning
    turn.ts            # resolve one click: player hit, boss counter-attack, win/defeat
    ui.ts              # render + event handlers
    style.css
  tests/
    logic.test.ts      # Vitest unit tests
    game.spec.ts       # Playwright end-to-end
  README.md            # how to run
  .github/workflows/deploy.yml   # test, build, deploy to GitHub Pages (ADR-0012)
  docs/                # glossary.md and adr/ (decisions)
```

## Steps
1. Scaffold Vite + TypeScript project; add Vitest, Playwright and `break_infinity.js`.
2. Write `config.ts` (6 bosses, 9 weapons per docs/weapons.md, upgrade definitions, 21 skill tree nodes per docs/skill-tree.md) and `state.ts`.
3. Write `logic.ts` with unit tests (scaling, crit, defense, costs).
4. Build the UI: boss emoji + HP bar, player HP bar, money, level, click area.
5. Wire click attacks and the turn engine (boss counter-attacks every Nth click).
6. Win flow: reward money, heal 25% of Max HP, level +1, defeats-in-a-row counter resets, spawn a random boss. Lose flow: full HP reset, drop one level (min 1), defeats-in-a-row counter +1 (at 3 or more the next boss has 80% HP, ADR-0026), spawn a random boss.
7. Upgrade shop: damage, crit chance, crit damage, Max HP, defense; buy buttons disabled when you can't afford.
8. Weapon shop: buy copies (price rises per copy owned). Weapons 1 and 2 are open; 3+ are locked until their skill tree node is bought (ADR-0017).
8b. Prestige: unlocks at Level 20 (Best Level, this run). Tab shows a live Diamond preview; Confirm dialog lists gains and losses and warns when the reward is low (ADR-0024). Diamonds earned = floor(sqrt(runMoney / 1000)), min 1 (ADR-0009); resets Level, Best Level, Money, Run Money, Upgrades, Weapon copies; keeps Diamonds, Skill Tree, unlocked weapons, prestige count. Multiplier = 1.10^prestigeCount (ADR-0007, ADR-0008).
8c. Skill tree: 3 branches (Offense, Survival, Economy), 15+ nodes, data-driven in config.ts, spend Diamonds, nodes have prerequisites, some one-time and some leveled, respec for a Diamond fee, visual tree with connecting lines (ADR-0010, ADR-0016).
9. Save/load: versioned JSON in localStorage; autosave every 10 seconds and after each Victory, Prestige and purchase; corrupt saves are backed up then reset; Export / Import as text; "Reset progress" button (ADR-0023).
10. Polish: damage numbers, hit flash, HP bar animation, red flash on boss attack, +Money popup, reduced-motion support, sound effects with a mute toggle (ADR-0025). Layout: tabs (Fight, Shop, Prestige / Skill Tree), desktop-first and responsive (ADR-0018).
11. Playwright tests and README.

## How we'll check it
- Unit tests (Vitest): formulas, crit cap, defense never reaching zero damage, cost growth, save/load round trip.
- Playwright:
  - Click until a boss dies, then money increases and the level goes up.
  - Buy an upgrade, then money drops and the stat rises.
  - Reload the page, then money, level and upgrades are unchanged.
  - Corrupt save data in localStorage, then the game starts fresh without crashing and keeps a backup copy.
  - Export the save, reset, import it, then progress is restored.
  - Reset button wipes progress.
- Playwright runs on a desktop viewport and a phone-size viewport (ADR-0018).
- Manual: play 10 minutes and check the pace feels right (a boss every ~10-30s early on).

## Risks
- **Balance:** exponential numbers can become too easy or too hard. Mitigation: one config file, tune after playtesting.
- **Big numbers:** values will pass what is readable and what plain numbers can hold. Mitigation: `break_infinity.js` for all game values from the start, with display formatting per ADR-0015 (ADR-0028). Save stores big numbers as strings.
- **Click speed and big numbers:** clicks are capped at ~10 per second (ADR-0015). Numbers are plain doubles, formatted k, m, b, t, qa, qi, sx, then scientific from 1e24; add a safety cap near 1e300 and reject NaN or Infinity in saves.
- **Save breakage:** later changes can break old saves. Mitigation: version field and migrations.
- **Click fatigue:** with no auto damage, late levels need many clicks. Mitigation: damage and crit upgrades scale hard; revisit auto-damage after playtesting.
- **Level 20 must be reachable with weapons 1 and 2 only** (ADR-0017); if not, players are stuck before their first Prestige. Check this first when tuning.
- **Scope creep:** achievements and so on are deliberately left out of v1. Prestige (ADR-0007) and sound (ADR-0025) are now in scope, which adds balance, save and UI work.

## Out of scope (v1)
Offline earnings, accounts or cloud saves, multiplayer, boss special abilities, achievements.

## Pending scope changes
- Build order (ADR-0028): core game first (fight, shop, save, Prestige, skill tree), then Level Defeater (ADR-0027), then Transcend. The first release is the core game only.
- Transcend (ADR-0031): resets everything except Emeralds, Transcend count and settings; four Emerald upgrades (prestige power, Diamond multiplier, more Emeralds, more income); a Level Defeater keep node.
- All game values use `break_infinity.js` from the start (ADR-0028), even though early numbers are small.

## Open questions for you
1. Hosting is decided: GitHub Pages via GitHub Actions (ADR-0012). Do you still need help logging in to push to `dcandag/bossfight`?
