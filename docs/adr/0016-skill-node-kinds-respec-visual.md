# ADR-0016: Skill tree nodes are mixed (one-time or leveled); respec costs Diamonds; visual tree

Status: Accepted (weapon unlock meaning to be confirmed)

## Context
ADR-0010 set the tree size and branches. How nodes are bought, refunded and drawn was open.

## Decision
- **Two node kinds**, set per node in `config.ts`:
  - *One-time* nodes (for example, a Weapon unlock): bought once.
  - *Leveled* nodes (for example, damage +%): can be bought several times up to a max level, with the Diamond cost rising per level.
- **Respec:** the player can reset the skill tree and get their spent Diamonds back, for a Diamond fee (amount set in `config.ts`).
- **UI:** a visual tree with nodes joined by connecting lines. Locked nodes are visible but greyed out until their prerequisite is bought.

## Consequences
- Node data needs `kind`, `maxLevel`, `costPerLevel`, `prerequisites` and layout coordinates (x, y) so lines can be drawn.
- Save stores `skills: { [nodeId]: level }`, with 0 meaning not bought.
- The visual tree needs an SVG or canvas layer with lines, plus pan or scroll on small screens. This is real UI work; build it after the node logic is tested.
- Respec fee must be less than a full refund loss that feels punishing, and not so cheap that players swap freely; tune after playtesting.
- Tests: leveled cost growth, max level, one-time nodes can't be bought twice, prerequisites enforced, respec refunds the spent Diamonds minus the fee, and fails if the player can't afford the fee.
