# ADR-0035: Level Defeater speed upgrade follows Fibonacci; cost doubles

Status: Accepted (base cost and the starting rate are open)

## Context
ADR-0029 made levels per second upgradable and ADR-0034 removed any low cap. We needed the growth curve and price.

## Decision
- Each speed upgrade level adds the next Fibonacci number to the rate: +1, +1, +2, +3, +5, +8, ... levels/s.
- The cost of each speed level in Diamonds **doubles** each level: `baseCost * 2^level`.
- No hard cap on the rate (ADR-0034).
- Rate after n levels (starting at 1 level/s): 1, 2, 4, 7, 12, 20, 33, 54, 88, 143, 232, ... This is `1 + (fib(n+2) - 1)`.

## Consequences
- The rate grows by about 1.62x per level (the golden ratio) while the cost grows 2x, so each extra level/s costs more and more. The curve limits itself without a cap.
- The user's example rates (45/s, 156/s) are not on this exact sequence; they were illustrations. The real steps are 33, 54 and 143, 232.
- About 29 levels reach 1,000,000 levels/s (a one-second Transcend). Their total cost is about `baseCost * 2^30`, about 1e9 times the base cost. **Open:** the base cost must be chosen so that this is a very late goal compared with the 1e15 Diamond price of the Level Defeater itself (ADR-0027). If the base cost is small, a one-second Transcend would come almost immediately after buying the Level Defeater.
- Fibonacci numbers are computed or stored in `config.ts`; level numbers stay as plain numbers, while Diamond costs use big numbers (ADR-0028).
- Tests: the rate at levels 0 to 10 matches the sequence, cost doubles each level, and rate at level 29 is at least 1,000,000.
