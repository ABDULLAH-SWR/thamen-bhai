## What and why

<!-- What does this change, and why? Link the issue: "Closes #123". -->

## Type of change

- [ ] Lexicon: new or changed Entries
- [ ] False-positive fix
- [ ] Bug fix in the engine
- [ ] New feature or API change
- [ ] Docs, tests, CI or tooling only

## Checklist

- [ ] `npm test`, `npm run lint` and `npm run typecheck` pass on Node 24.
- [ ] New behavior has tests. A bug fix has a test that failed before the fix.
- [ ] I added the innocent words this change could hit to the False-positive Suite (`test/false-positives/<lang>.txt`).
- [ ] A changeset is included (`npx changeset`), or this pull request does not change the published package.

### Lexicon changes only

- [ ] Entries are my own work, not copied from another word list. The provenance header names any list I cross-checked.
- [ ] Every new Entry has a fixture in `test/fixtures/<lang>/<category>.ts`.
- [ ] `allow.ts` holds only real collisions, and each allowed word is also in the False-positive Suite.
- [ ] For new `embedded: true` Entries: I listed below the words I checked. A reviewer must add the `lexicon:embedded-approved` label before the Embedded review check passes.

<!-- Embedded Entries: which words in bn, en and banglish did you check for collisions? -->
