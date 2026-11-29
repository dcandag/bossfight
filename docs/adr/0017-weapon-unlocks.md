# ADR-0017: Stronger weapons are unlocked in the skill tree

Status: Accepted

## Context
ADR-0006 made weapons stackable. ADR-0016 allows one-time skill nodes such as a weapon unlock.

## Decision
Only the first 2 weapons are available from the start. Weapons 3 and above are locked until the player buys their one-time unlock node in the Skill Tree with Diamonds. An unlock is permanent and survives Prestige. Owned copies are reset by Prestige (ADR-0007), but unlocked weapons stay unlocked.

## Consequences
- Early Runs are limited to weapons 1 and 2; the first Prestige is needed to reach weapon 3 and beyond. This gives Diamonds a big, clear payoff.
- Level 20 is the Prestige unlock (ADR-0009), so the weapon 1 and 2 economy must be able to reach Level 20 on its own. This is a key balance check.
- Skill tree nodes for weapon unlocks sit in the Economy or Offense branch with prerequisites (for example, weapon 4 needs weapon 3).
- The weapon shop UI must show locked weapons with a hint ("Unlock in Skill Tree").
- Save: `skills` already covers the unlock state (level 1 means unlocked); no extra field.
- Tests: locked weapons can't be bought, unlocked ones can, unlocks survive Prestige, owned counts reset.
