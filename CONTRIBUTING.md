# Contributing to Vizfoo

Thank you for your interest. Bug reports, ideas, translations, new modules and pull requests are welcome.

## Before you start

- For larger changes (a new module, a new export format, changes to the project file format), please open an issue first so we can agree on the approach.
- Code identifiers, comments and the developer documentation are in **German**. Issues and pull requests may be written in English or German.
- The app is fully bilingual. Every visible text needs a German and an English version; see [LANGUAGES.md](LANGUAGES.md) for the rules and the language tool `node tools/sprache.js`.
- The core is brand-free. Colors, fonts, icons and logos belong in an edition (`editions/`), never in `source/src/`.

## Development setup

Requirements: Python 3.9 or newer, Node.js 20 or newer.

```bash
cd source
npm ci
npx playwright install chromium
npm run build          # writes dist/vizfoo.html
npm run test:schnell   # quick run, the same check the CI runs
```

`npm test` runs the full suite including video, GIF and a pixel comparison against reference images. The reference images are rendered on macOS; on Linux and Windows fonts rasterise slightly differently, so the image comparison may report differences there that are not real. The CI therefore runs `npm run test:schnell`.

Useful extras:

```bash
npm test                             # full suite with image comparison (reference images from macOS)
npm run pruefen:vendor               # check that source/vendor/ matches the npm packages
node tools/beispielbild.js <id>  # check a sample project for overflow and missing translations
```

The architecture, module API, editions and the handbook generator are described in [DEVELOPMENT.md](DEVELOPMENT.md) and [EXTENSIONS.md](EXTENSIONS.md).

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Keep the change focused; one topic per pull request.
3. `npm run build` and `npm run test:schnell` must pass (on macOS also `npm test`). If a change intentionally alters the look of modules, regenerate the reference images with `npm run test:referenz` and say so in the pull request.
4. Add an entry under "Unreleased" in [CHANGELOG.md](CHANGELOG.md) for user-visible changes.
5. Sign off every commit (see below).

### Developer Certificate of Origin

Contributions are accepted under the [Developer Certificate of Origin 1.1](https://developercertificate.org/). By signing off, you confirm that you wrote the change or otherwise have the right to submit it under the project's MIT license. Add the sign-off with:

```bash
git commit -s
```

This appends a line `Signed-off-by: Your Name <your@email>` to the commit message. No separate contributor license agreement is needed.

### Third-party code

Do not copy code from other projects into `source/src/`. New libraries go into `package.json`, are copied to `source/vendor/` with `npm run pruefen:vendor -- --aktualisieren`, and are listed with their license in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The app must keep working offline and must not make network requests.

## Reporting bugs

Please use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).
