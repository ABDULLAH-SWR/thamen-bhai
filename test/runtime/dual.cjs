// Node only: a CJS createFilter with an ESM Language module must still work (spec §8).
// Content warning: the check uses a shipped Lexicon Entry, which is offensive by design.
const { createFilter } = require('thamen-bhai/core');

import('thamen-bhai/en').then(({ en }) => {
  const filter = createFilter({ languages: [en] });
  if (filter.check('what the fuck') !== true) throw new Error('CJS core with ESM en: no Match');
  console.log('ok');
});
