# Boss Fight Incremental

A click-to-attack incremental game that runs in the browser. Beat random bosses, earn money, buy weapons and upgrades, Prestige for Diamonds, and grow a skill tree.

## Play

```powershell
npm install
npm run dev
```

Open http://localhost:5173/.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the game locally with live reload |
| `npm run build` | Type-check and build to `dist/` |
| `npm test` | Unit tests and the balance bot (Vitest) |
| `npm run test:e2e` | End-to-end tests on desktop and phone sizes (Playwright) |

First time only: `npx playwright install chromium`.

## How it plays

- Click (or tap) the boss. Each click is one turn. The boss hits back every Nth click; N depends on the boss. Each boss has its own level, which rises only when you beat that boss; your own Level (top bar) rises with every win (ADR-0042). Bosses are 512x512 animated sprites that react when hit and attack in their own way (ADR-0037).
- Winning pays money and moves you up a level. If your HP hits 0 you drop one level and keep your money and upgrades.
- Buy weapons (stackable) and upgrades in the Shop. Stronger weapons are unlocked in the Skill Tree.
- You can Prestige every time a run reaches Best Level 10: reset for Diamonds (1 per 10 levels of Best Level: Level 20 = 2, Level 30 = 3) and a permanent x1.10 multiplier. Spend Diamonds in the Skill Tree.
- Progress is saved in your browser. Use Export / Import to back it up or move it between browsers.

Hidden help: after 3 defeats in a row the next boss has 80% HP.

## Project layout

| Path | Purpose |
|------|---------|
| `src/config.ts` | All tuning numbers, bosses, weapons, upgrades and skill tree nodes |
| `src/logic.ts` | Pure game rules: damage, costs, turns, shop, skills, Prestige |
| `src/save.ts` | Versioned save, validation, corrupt-save backup, export / import |
| `src/ui.ts` | Rendering and events |
| `src/sprites.ts`, `src/spriteview.ts` | Boss sprites drawn in code, and their animation |
| `docs/` | Glossary, boss roster, weapons, skill tree and decision records (`docs/adr/`) |
| `tests/` | Unit tests, balance bot, and `e2e/` Playwright tests |

Game values use `break_infinity.js` so numbers can grow past the normal JavaScript limit (ADR-0028).

## Status

Built: the core game (fight, shop, save, Prestige, skill tree). Planned later: Level Defeater (ADR-0027, 0029, 0030, 0033, 0035) and Transcend (ADR-0028, 0031, 0032, 0034).

## Hosting

Pushes to `main` run the tests and deploy to GitHub Pages (`.github/workflows/deploy.yml`). In the repo settings, set Pages to deploy from GitHub Actions. The site is served from `/bossfight/`.
