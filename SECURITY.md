# Security policy

## Supported versions

Security fixes are made for the latest release only. Please update to the newest version from the [releases page](https://github.com/gemujekt/vizfoo/releases) before reporting.

| Version | Supported |
|---|---|
| 2.9.x | yes |
| older | no |

## Reporting a vulnerability

Please do **not** open a public issue for security problems.

- Preferred: use GitHub's private reporting form at [Security → Report a vulnerability](https://github.com/gemujekt/vizfoo/security/advisories/new).
- Alternatively, send an email to Patrick.Thoma@gemujekt.de with the subject "vizfoo security".

Please include the vizfoo version, browser, steps to reproduce and, if possible, a minimal project file or p&c answer that triggers the problem.

**What to expect:** an acknowledgement within 5 working days, an assessment within 14 days, and a fix or mitigation plan for confirmed issues as soon as practical. You will be credited in the release notes unless you prefer otherwise.

## Scope

vizfoo is a single HTML file that runs entirely in the browser. Relevant reports include, for example:

- script injection through project files, imported data (CSV, Excel, JSON), PowerPoint templates or AI assistant (p&c) answers
- weaknesses in the Content Security Policy of the app or of exported recipient HTML files
- any network access by the app (by design there is none; unsaved changes are kept in the browser's own storage on the device until you save, and you can turn this off)
- tampered or unexpected content in the bundled third-party libraries under `source/vendor/`

## Known limits of the browser

In Chrome, all HTML files opened from the local disk share the same browser storage, so another local HTML file that you open in the same browser profile can read the automatic backup. The backup holds your last state, also after saving, for up to 30 days. You can turn it off under “More options”.

## What a file contains when you share it

| File | Earlier values, removed items, second versions |
|---|---|
| Studio file (“Save”, “Save as …”) | **yes**, so that files can be merged |
| “Save clean copy …” | no |
| Recipient version (interactive HTML) and all other exports | no |

A studio file also contains notes, storyline, building blocks and saved snapshots. The clean copy leaves them out unless you clear the checkboxes. “Remove permanently” deletes an item from the file; copies and saved snapshots can still contain it.

## Verifying a download

Every release is built by GitHub Actions from a version tag, with build provenance attestation and SHA-256 checksums. See [Verify your download](README.md#verify-your-download) in the README.
