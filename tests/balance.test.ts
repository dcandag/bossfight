import { describe, expect, it } from 'vitest';
import { simulate } from './bot';

describe('balance', () => {
  it('level 20 is reachable with only the Sword, Spear and Money upgrades (ADR-0017)', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const result = simulate(20, 8_000, seed);
      expect(result.reached).toBeGreaterThanOrEqual(20);
    }
  });
});
