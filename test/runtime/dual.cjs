// Node only: a CJS createFilter with an ESM Language module must still work (spec §8).
const { createFilter } = require('thamen-bhai/core');

import('thamen-bhai/en').then(({ en }) => {
  const filter = createFilter({
    languages: [en],
    extraWords: { en: [{ root: 'zonk', severity: 'mild', category: 'insult' }] },
  });
  if (filter.check('zonk') !== true) throw new Error('CJS core with ESM en: no Match');
  console.log('ok');
});
