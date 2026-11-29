# ADR-0012: Host on GitHub Pages with GitHub Actions

Status: Accepted

## Context
The game is a static site with no backend, and the repo is https://github.com/dcandag/bossfight.git.

## Decision
Host on GitHub Pages. A GitHub Actions workflow builds the Vite project and deploys it on every push to the main branch. Vite is configured with `base: '/bossfight/'` so assets load from the project Pages URL.

## Consequences
- Free hosting; the URL will be https://dcandag.github.io/bossfight/.
- Needs push access to `dcandag/bossfight` (git login must use the owning account) and Pages set to "GitHub Actions" in the repo settings.
- Saves live in each browser's localStorage, tied to the site origin, so progress is per browser and per device.
- The Playwright tests run in the same workflow before deploying, so a broken build is not published.
