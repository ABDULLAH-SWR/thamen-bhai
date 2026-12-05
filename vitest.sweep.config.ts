import { defineConfig } from 'vitest/config';

/** `npm run sweep`: the dev-only collision sweep (scripts/collision-sweep.ts). */
export default defineConfig({
  test: {
    include: ['scripts/collision-sweep.ts'],
    testTimeout: 300_000,
  },
});
