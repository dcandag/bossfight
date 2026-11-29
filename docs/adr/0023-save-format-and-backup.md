# ADR-0023: Save format, autosave, backup and export/import

Status: Accepted

## Context
The game keeps progress in the browser (localStorage). The save holds Level, Best Level, Money, Run Money, Upgrades, Weapons, Diamonds, Skills and prestige count, and it will change as the game grows.

## Decision
- **Format:** one JSON object under one localStorage key, with a `version` number. Older versions are upgraded by migration functions in `save.ts`.
- **Autosave:** every 10 seconds, and immediately after each Victory, Prestige and purchase (Upgrade, Weapon, Skill).
- **Corrupt save:** if loading fails (bad JSON, wrong types, NaN or Infinity), copy the raw data to a second key (`...-backup`), start a fresh game and show the player a message.
- **Export / Import:** the player can export the save as text and import it back. Import is validated with the same checks as loading, and a bad import changes nothing.

## Consequences
- Progress survives a closed tab and most game updates, and players can move progress between browsers and devices (localStorage is per browser and per site address).
- Every change to the save shape needs a version bump and a migration, with a test.
- Export text is easy to edit, so cheating is possible; this is accepted for a single player game.
- Loading must reject impossible values (negative Money, levels above their max, unknown skills) as well as NaN and Infinity.
- Tests: save and load round trip, migration from an old version, corrupt data starts fresh and keeps a backup, and export then import restores the same state.
