import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    core: 'src/core/index.ts',
    en: 'src/languages/en.ts',
    bn: 'src/languages/bn.ts',
    banglish: 'src/languages/banglish.ts',
    hinglish: 'src/languages/hinglish.ts',
    ai: 'src/ai/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  target: 'es2020',
  platform: 'neutral',
  clean: true,
});
