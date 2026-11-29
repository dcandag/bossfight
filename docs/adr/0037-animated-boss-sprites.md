# ADR-0037: Animated 512x512 boss sprites drawn in code

Status: Accepted

## Context
Bosses were emoji. The user wants animated sprites that react when hit and attack in their own way (for example the Hydra slithers, then strikes).

## Decision
- Each boss is drawn in code (`src/sprites.ts`) from shapes (ellipses, polygons, lines) described in a 48x48 design space and scaled to **512x512** pixels, with automatic shading and outline. No image files, so no licences or downloads.
- Each boss has three poses: two idle frames (flipped every 450 ms) and an attack pose. The hit flash is the current pose washed toward white.
- Motion comes from CSS, set per boss: idle bob, spawn pop-in, hit reaction (Robot shakes, Hydra squashes, Dragon is knocked back, Tornado wobbles) and attack (Robot punches, Hydra slithers then strikes, Dragon breathes fire, Tornado spins).
- Every pose is rendered in the background after load, since a 512x512 pose is slow to draw the first time.
- With `prefers-reduced-motion`, CSS motion and the idle and hit frame swaps are off; the attack pose still shows.

## Consequences
- Adding a boss means adding a draw function in `sprites.ts` plus its CSS keyframes, not an image.
- Colours must be `#rgb` or `#rrggbb` (the parser handles both).
- About 25 MB of cached pixels (4 bosses x 3 poses x tinted and normal).
- Tests: every boss renders in every pose at 512x512 with real content, poses differ, the hit flash keeps the silhouette, and Playwright checks the canvas size, idle animation, reduced motion, and the hit and attack classes.
