import { defineConfig } from 'vitest/config';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/bossfight/' : '/',
  test: {
    include: ['tests/**/*.test.ts'],
  },
}));
