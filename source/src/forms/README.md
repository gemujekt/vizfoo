# New forms

This folder holds new forms (modules) without touching any shared list. The build picks up every file here automatically:

- `<key>.js` registers one form with `GS.modul({ key: '<key>', … })`. All form files are loaded in alphabetical order after the built-in modules, so a new form appears at the end of its group in the library.
- `<key>.en.js` holds the English texts of that form. A future third language adds `<key>.<lang>.js` next to it.

Create a working example with `npm run new:form -- <key> --group <group>` and remove it again with `npm run new:form -- --remove <key>`. The step-by-step guide is in [CONTRIBUTING.md](../../../CONTRIBUTING.md#your-first-form-in-30-minutes).

While this folder holds no `.js` files, `dist/vizfoo.html` is byte-for-byte the same as without the folder.
