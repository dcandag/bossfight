# Plan: Boss Fight Incremental (web game)

## Goal
A browser game. Click to hit a random boss. Beat it, earn money, buy upgrades, face a stronger boss. Progress is saved automatically.

## Inputs
- Used: your answers (click combat, 6 upgrade types, localStorage, emoji art, ~10 bosses, Playwright tests).
- Missing: no `inputs/` folder, no existing code, no art/audio/design docs. Everything is greenfield.

## Assumptions
1. Stack: **Vite + TypeScript, no UI framework** (see "Why this stack").
2. Single player, runs fully in the browser, no backend, no login.
3. "Attack speed" = automatic hits per second on top of manual clicks (a click-only game has no use for speed).
4. The boss also attacks you on a timer. Your Max HP and Defense reduce that damage.
5. If your HP reaches 0 you lose the fight: you keep your money and upgrades and retry the same boss level with the boss and your HP reset. No permanent death.
6. "Random boss" = a random pick from ~10 boss types (emoji + name). Strength comes from the boss level (+1 each win), not from the type.
7. "Multiple weapons" = a shop of ~5 weapons. Each has a price and a base damage, and you equip one. Weapon damage upgrades apply to the equipped weapon.
8. Money is the only currency. Upgrade costs grow about 1.15x per level.
9. Save is one localStorage key with a version number. Auto-saves every few seconds and after each win.
10. Desktop-first, usable on mobile. English only. No sound in v1.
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
- **Game loop**: a timer for auto-attacks and boss attacks.

### Core formulas (placeholders, in `config.ts`)
- Boss HP = `50 * 1.25^(level-1)`; boss damage = `2 * 1.18^(level-1)`.
- Reward = `10 * 1.2^(level-1)`.
- Hit damage = `weapon.base * (1 + 0.1 * damageLevel)`; crit = x(1.5 + 0.1 * critDmgLevel), chance = 5% + 1% per level, capped.
- Damage taken = `max(1, bossDamage - defense)`.
- Upgrade cost = `base * 1.15^level`.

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
    loop.ts            # auto-attack + boss attack timers
    ui.ts              # render + event handlers
    style.css
  tests/
    logic.test.ts      # Vitest unit tests
    game.spec.ts       # Playwright end-to-end
  README.md            # how to run
```

## Steps
1. Scaffold Vite + TypeScript project; add Vitest and Playwright.
2. Write `config.ts` (10 bosses, 5 weapons, upgrade definitions) and `state.ts`.
3. Write `logic.ts` with unit tests (scaling, crit, defense, costs).
4. Build the UI: boss emoji + HP bar, player HP bar, money, level, click area.
5. Wire click attacks, then the loop (auto-attacks from attack speed, boss attacks on a timer).
6. Win flow: reward money, level +1, spawn a random boss. Lose flow: reset HP, retry level.
7. Upgrade shop: damage, attack speed, crit chance, crit damage, Max HP, defense; buy buttons disabled when you can't afford.
8. Weapon shop: buy and equip.
9. Save/load: auto-save, load on start, "Reset progress" button, safe handling of corrupt or old saves.
10. Polish: damage numbers, hit flash, mobile layout.
11. Playwright tests and README.

## How we'll check it
- Unit tests (Vitest): formulas, crit cap, min damage, cost growth, save/load round trip.
- Playwright:
  - Click until a boss dies, then money increases and the level goes up.
  - Buy an upgrade, then money drops and the stat rises.
  - Reload the page, then money, level and upgrades are unchanged.
  - Corrupt save data in localStorage, then the game starts fresh without crashing.
  - Reset button wipes progress.
- Manual: play 10 minutes and check the pace feels right (a boss every ~10-30s early on).

## Risks
- **Balance:** exponential numbers can become too easy or too hard. Mitigation: one config file, tune after playtesting.
- **Big numbers:** values may exceed what is readable or safe. Mitigation: number formatting (1.2K, 3.4M); cap levels or use a big-number library later.
- **Auto-attack timers:** inactive tabs throttle timers. Mitigation: calculate from timestamps, not tick counts.
- **Save breakage:** later changes can break old saves. Mitigation: version field and migrations.
- **Attack speed vs clicking:** auto-hits may make clicking feel pointless. Mitigation: keep auto damage lower than click damage.
- **Scope creep:** prestige, achievements, sound and so on are deliberately left out of v1.

## Out of scope (v1)
Prestige/rebirth, offline earnings, sound, accounts or cloud saves, multiplayer, boss special abilities.

## Open questions for you
1. Is assumption 5 OK (lose = retry, no penalty)?
2. Is assumption 3 OK (attack speed = auto-hits)?
3. Do you want to host it somewhere (GitHub Pages, Azure Static Web Apps) or only run it locally?
