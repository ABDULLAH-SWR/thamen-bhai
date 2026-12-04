# Main entry includes every Language; subpath modules give the slim build

`thamen-bhai` ships all three Languages ready to use. `thamen-bhai/core` plus `thamen-bhai/en`, `/bn` and `/banglish` let bundlers drop unused Lexicons: `createFilter({ languages: [en, bn] })` takes module objects, not strings. String toggles on the main entry switch Languages off at runtime but do not shrink the bundle. This is deliberate: the main entry is the easy path, and size-sensitive users opt into the subpath API.
