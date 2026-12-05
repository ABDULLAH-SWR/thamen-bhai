# Security policy

## Supported versions

Only the latest minor release on npm gets security fixes.

| Version | Supported |
|---|---|
| 0.1.x | Yes |
| < 0.1 | No |

## Reporting a vulnerability

**Do not open a public issue for a security problem.**

Report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**, or go to <https://github.com/ABDULLAH-SWR/thamen-bhai/security/advisories/new>.

Include:

- the affected version and entry point (`thamen-bhai`, `thamen-bhai/core`, …);
- the runtime and its version;
- a minimal input or code that shows the problem;
- the impact as you see it.

You can expect a first reply within 7 days. If the report is confirmed, the fix is released as a patch version and published with a GitHub Security Advisory. You are credited in the advisory unless you ask not to be.

## What counts as a security issue

thamen-bhai runs on untrusted user text, often on servers and edge workers. These are security issues:

- **Denial of service:** any input whose matching time grows faster than linearly with its length, or that crashes or hangs `check`, `find`, `clean` or `createFilter`. The library sets no input-size limit because matching is linear (see [ADR-0004](docs/adr/0004-linear-time-matching-no-input-cap.md)), so a super-linear case is a vulnerability.
- **Prototype pollution** or any other way that input text or Filter options change global state.
- **Supply-chain problems:** a published tarball that does not match this repository, or missing or wrong npm provenance. Releases are published from GitHub Actions through npm trusted publishing (OIDC), with provenance.

## What does not count

Missed words and false positives are not security issues, even when they let abuse through. Report them in public with the **False positive report** or **Lexicon addition / change request** issue templates.

thamen-bhai is one layer of moderation. Determined users can always find spellings it does not know, so do not rely on it alone to keep a platform safe.
