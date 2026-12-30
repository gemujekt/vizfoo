# Contributing to vizfoo

Thank you for your interest. Bug reports, ideas, translations, new forms and pull requests are welcome, and you do not need to speak German for any of them.

## Before you start

- For larger changes (a new export format, changes to the project file format, a new group in the library), please open an issue first so we can agree on the approach. A new form in `source/src/forms/` needs no issue beforehand.
- Code identifiers and code comments are in German and stay that way; project files and editions depend on them. The developer documentation is in English: [DEVELOPMENT.md](DEVELOPMENT.md), [LANGUAGES.md](LANGUAGES.md) and the [glossary](GLOSSARY.md) of German names (German versions: [DEVELOPMENT.de.md](DEVELOPMENT.de.md), [LANGUAGES.de.md](LANGUAGES.de.md)). Issues and pull requests may be written in English or German.
- The app is fully bilingual. Every visible text needs a German and an English version; see [LANGUAGES.md](LANGUAGES.md) for the rules and the language tool `node tools/sprache.js`.
- The core is brand-free. Colors, fonts, icons and logos belong in an edition (`editions/`), never in `source/src/`.

## Development setup

Requirements: Python 3.9 or newer, Node.js 20 or newer.

```bash
cd source
npm ci
npx playwright install chromium
npm run build          # writes dist/vizfoo.html
npm run test:quick     # quick run, the same check the CI runs
```

`npm test` runs the full suite including video, GIF and a pixel comparison against reference images. The reference images are rendered on macOS; on Linux and Windows fonts rasterize slightly differently, so the image comparison may report differences there that are not real. The CI therefore runs the quick suite.

Useful extras:

```bash
npm test                         # full suite with image comparison (reference images from macOS)
node tests/teil-m1.js            # a single sub-test (teil = part); all of them are in tests/teil-*.js
npm run check:vendor             # check that source/vendor/ matches the npm packages
node tools/beispielbild.js <id>  # check a sample project for overflow and missing translations
```

Every npm command also has its older German name (`test:schnell`, `test:referenz`, `pruefen:vendor`, `symbole:lucide`); both work. The architecture, module API, editions and the user guide generator are described in [DEVELOPMENT.md](DEVELOPMENT.md); ideas for new forms are collected in [EXTENSIONS.md](EXTENSIONS.md).

## Your first form in 30 minutes

A form is one kind of graphic in the library, such as a bar chart or a Wardley map; in the code it is called a module. New forms live in `source/src/forms/`, one file each, and the build picks them up automatically. This guide takes you from nothing to a pull request. All commands run in `source/` after the development setup above.

**1 Choose a key and a group (2 minutes).** The key is a short name in lowercase letters and digits, such as `dotrank`. It is stored in project files, so choose it with care. The group says what the graphic shows:

```bash
npm run new:form -- --groups
```

**2 Create the form (3 minutes).**

```bash
npm run new:form -- dotrank --group vergleich
```

The command writes two files from a commented template, builds `dist/vizfoo.html`, renders a preview and checks it:

- `src/forms/dotrank.js`: the form, a working ranking with a target marker that you change step by step,
- `src/forms/dotrank.en.js`: its English texts,
- `module-images/dotrank.png`: the preview image (not part of the repository).

It ends with “All checks passed” or a list of what needs attention.

**3 Look at it (2 minutes).** Open `dist/vizfoo.html` in your browser, click “New” in the header bar (or “New graphic” at the bottom left) and type the key into the search field. Click the form to add it. Play the animation with “Play” below the graphic: the template shows the target, then the values, then highlights the rows below the target. Try the fields in the Content tab on the right.

**4 Change the example (8 minutes).** Open `src/forms/dotrank.js`. The block `beispiel` holds the sample content: title, subtitle, source, fields and the data table. Replace it with your own short example. Then update `src/forms/dotrank.en.js`, where every German text is the key of its English translation.

German is the source language of the code, so the texts in the form file are German. If you do not write German, write simple German sentences with the help of a translation tool and say so in the pull request; we will polish them with you. Titles are statements (“Five of seven sites reach the target”), and the source ends with “Beispieldaten” (sample data).

To let the language tool add missing keys to the English file without touching your translations, build first (the tool reads the built app), then run it:

```bash
python3 build.py
node tools/sprache.js vorlage forms/dotrank.js
```

New keys appear with an empty value `""`; fill them in. Keys you no longer use (the cities of the template example, for instance) stay in the file; delete them by hand.

**5 Change the drawing (10 minutes).** The function `build(g, B)` draws the graphic with the builder `B`. The template explains each line. Start small: change a color role, the size of the dots or the label next to them. Keep to these rules:

- Colors only through color roles such as `'primary'`, `'accent'` or `'muted'`, never hex values.
- Font sizes only through `B.fs('label')` and friends; nothing below 20 px (`B.fs('klein')`).
- Texts that you write into the graphic go through `B.t('German text')`, and each one needs an entry in the English file.
- Do not use the data column key `periode`: it is reserved for the time slider.
- Color is never the only signal; add a shape, a line style or a word.
- Lines are straight or right-angled. No shadows.
- A step exists only if at least one element appears in it (`st`). To highlight elements in a step with `B.hebe`, give that step an element of its own, as the template does with its note below the target line.

**6 Build and check (3 minutes).**

```bash
python3 build.py
node tools/modulbild.js dotrank                  # German preview: module-images/dotrank.png, reports overflow and small text
node tools/sprache.js pruefen dotrank --bilder   # English: missing translations, German-looking text, overflow; image in module-images/en/
node tests/teil-pc.js                            # the AI bridge reads your example unchanged, its instructions stay short enough
npm run test:quick                               # everything the CI checks
```

These tools and tests print German words: `ok` passed, `FEHLER` failed, `Überlauf` overflow, `fehlt` or `fehlende Übersetzungen` missing translation, `deutsch` German-looking text, `Warnung` warning, `Laufzeitfehler: keine` no runtime errors, `Elemente` elements, `Schritte` steps. `npm run new:form` reports in English. `npm run test:quick` takes a few minutes.

The AI bridge p&c lists every form key in its instructions, which must stay below 7,900 characters. Each new form adds its key there, so a short key helps. `npm run new:form` and `tests/teil-pc.js` report the current length; if it reaches the limit, tell us in the pull request and we will make space.

**7 Open a pull request (2 minutes).** Add one line under “Unreleased” in [CHANGELOG.md](CHANGELOG.md), commit with a sign-off and push to your fork. Commits must also be signed; [set this up once](#signed-commits) before your first commit.

```bash
git checkout -b form-dotrank
git add src/forms/dotrank.js src/forms/dotrank.en.js ../CHANGELOG.md
git commit -s -m "New form: dotrank (ranking with target marker)"
git push origin form-dotrank
```

Open the pull request on GitHub and attach the preview images `module-images/dotrank.png` and `module-images/en/dotrank.png`. If you change your mind, `npm run new:form -- --remove dotrank` deletes everything again.

## Add a language

vizfoo shows German and English. A third language is a great community project, and translating needs no programming:

```bash
cd source
npm ci && python3 build.py
node tools/sprache.js vorlage --lang fr      # your language code instead of fr
```

This writes translator files such as `src/i18n/fr-ui-app.js`. Each line shows the German key, an empty value for your translation and the English version as a comment, so you can translate from English. Run the command again at any time: your translations stay, new texts are added, and it prints how far each file is. Small pull requests with a few files each are easiest to review.

Making the language selectable needs a few changes in the core (number formats, language menu, fallback to English). [LANGUAGES.md](LANGUAGES.md#add-a-language) describes them step by step; please comment on the issue “Add a third language” so that translators of the same language can team up.

## Pull requests

1. Fork the repository and create a branch from `main`.
2. Keep the change focused; one topic per pull request.
3. `npm run build` and `npm run test:quick` must pass (on macOS also `npm test`). If a change intentionally alters the look of modules, regenerate the reference images with `npm run test:reference` and say so in the pull request.
4. Add an entry under "Unreleased" in [CHANGELOG.md](CHANGELOG.md) for user-visible changes.
5. Sign off and sign every commit (see the next two sections).

### Developer Certificate of Origin

Contributions are accepted under the [Developer Certificate of Origin 1.1](https://developercertificate.org/). By signing off, you confirm that you wrote the change or otherwise have the right to submit it under the project's MIT license. Add the sign-off with:

```bash
git commit -s
```

This appends a line `Signed-off-by: Your Name <your@email>` to the commit message. No separate contributor license agreement is needed.

### Signed commits

The `main` branch only accepts signed commits, and GitHub also checks the commits inside a pull request. This is not the same as the sign-off: `-s` adds a line of text, the signature proves with your key that the commit comes from you.

If you already use an SSH key, setting this up takes a few minutes (Git 2.34 or later):

1. Add your public key to GitHub as a **signing key** ([how to](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account)). If you already use the same key to log in, add it a second time.
2. Turn on signing in your clone, with the path to your public key:

```bash
git config gpg.format ssh
git config user.signingkey ~/.ssh/id_ed25519.pub
git config commit.gpgsign true
```

From now on, Git signs every commit in this clone, including merges. On GitHub, your commits show the label “Verified”. A GPG key works as well, see [Signing commits](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits).

Your branch already has unsigned commits? These commands turn it into one signed commit with the same content. Commit all your changes first:

```bash
git fetch https://github.com/gemujekt/vizfoo.git main
git reset --soft $(git merge-base HEAD FETCH_HEAD)
git commit -s -m "Short description of your change"
git push --force-with-lease
```

### Third-party code

Do not copy code from other projects into `source/src/`. New libraries go into `package.json`, are copied to `source/vendor/` with `npm run check:vendor -- --update`, and are listed with their license in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). The app must keep working offline and must not make network requests.

## Reporting bugs

Please use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md).
