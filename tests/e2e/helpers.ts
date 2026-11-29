import Decimal from 'break_infinity.js';
import { test as base, expect, type Page } from '@playwright/test';
import { CONFIG } from '../../src/config';
import { createInitialState } from '../../src/logic';
import { mulberry32 } from '../../src/rng';
import { serialize } from '../../src/save';
import type { GameState } from '../../src/state';

export { Decimal };
export const test = base;
export { expect };

export function makeState(mutate: (s: GameState) => void = () => {}): GameState {
  const state = createInitialState(mulberry32(1));
  state.boss.id = 'robot';
  mutate(state);
  return state;
}

// Seeds localStorage only when empty, so reloads keep the game's own saves.
export async function seedSave(page: Page, state: GameState): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (!window.localStorage.getItem(key)) window.localStorage.setItem(key, value);
    },
    [CONFIG.saveKey, serialize(state)],
  );
}

export async function open(page: Page): Promise<void> {
  await page.goto('/?seed=1');
  await expect(page.getByTestId('boss')).toBeVisible();
}

export const text = (page: Page, id: string) => page.getByTestId(id).innerText();
