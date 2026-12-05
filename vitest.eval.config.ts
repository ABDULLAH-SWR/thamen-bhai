import { defineConfig } from 'vitest/config';

/** `npm run eval`: the live Judge eval (eval/run.ts). Skipped unless THAMEN_EVAL=1. */
export default defineConfig({
  test: {
    include: ['eval/run.ts'],
    // Free tiers allow a few requests a minute; a full run can take most of an hour.
    testTimeout: 3 * 60 * 60 * 1000,
  },
});
