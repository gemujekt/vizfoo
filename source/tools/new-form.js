// vizfoo · Create or remove a new form (module) in src/forms/ from the commented template in tools/form-template/.
//
//   npm run new:form -- <key> [--group <group>] [--no-build]
//       Writes src/forms/<key>.js (the form) and src/forms/<key>.en.js (its English texts) with a working example,
//       builds dist/vizfoo.html, renders a preview with tools/modulbild.js (module-images/<key>.png) and reports
//       overflow, small text, missing translations and the length of the p&c instructions.
//       --no-build only writes the files.
//
//   npm run new:form -- --remove <key> [--no-build]
//       Deletes src/forms/<key>.js, src/forms/<key>.<lang>.js and the preview images, then rebuilds.
//
//   npm run new:form -- --groups
//       Lists the groups of the library.
//
// Keys: 3 to 24 characters, lowercase letters and digits, starting with a letter, not used by any other module.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), FORMS = path.join(SRC, 'forms'), VORLAGE = path.join(__dirname, 'form-template');
const LIMIT = 7900;   // p&c instructions must stay below this many characters (tests/teil-pc.js)

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); if (i < 0) return null; const v = argv[i + 1]; argv.splice(i, 2); return v == null ? '' : v; };
const flag = (n) => { const i = argv.indexOf(n); if (i < 0) return false; argv.splice(i, 1); return true; };
const fail = (msg) => { console.error('new:form: ' + msg); process.exit(1); };

/* groups from GS.GRUPPEN in src/01-szene.js, [[id, German name], …] */
const gruppen = () => {
  const t = fs.readFileSync(path.join(SRC, '01-szene.js'), 'utf8'), m = /GS\.GRUPPEN = \[([\s\S]*?)\n\];/.exec(t);
  if (!m) fail('GS.GRUPPEN not found in src/01-szene.js');
  const out = [], re = /\['([a-z]+)', '([^']+)'\]/g; let x; while ((x = re.exec(m[1]))) out.push([x[1], x[2]]);
  /* English names from the general dictionary (src/i18n/en-kern.js) */
  const en = {}; try { vm.runInNewContext(fs.readFileSync(path.join(SRC, 'i18n', 'en-kern.js'), 'utf8'), { GS: { I18N: { add: (l, w) => { if (l === 'en') Object.assign(en, w); }, module: () => {}, inhaltErlauben: () => {} } } }); } catch (e) { /* only German names */ }
  return out.map((g) => g.concat(en[g[1]] || g[1]));
};
/* all module keys registered in src/*.js and src/forms/*.js */
const vorhandeneKeys = () => {
  const out = new Map(), re = /GS\.modul\(\{\s*key:\s*'([a-z0-9_]+)'/g;
  const lies = (dir, rel) => { if (!fs.existsSync(dir)) return; fs.readdirSync(dir).filter((f) => f.endsWith('.js')).forEach((f) => { const t = fs.readFileSync(path.join(dir, f), 'utf8'); let m; while ((m = re.exec(t))) out.set(m[1], rel + f); }); };
  lies(SRC, 'src/'); lies(FORMS, 'src/forms/');
  return out;
};
const lauf = (cmd, args, still) => {
  const r = spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: still ? 'pipe' : 'inherit', env: process.env });
  if (r.error) fail(cmd + ': ' + r.error.message);
  return r;
};
const bauen = () => { console.log('\nBuilding dist/vizfoo.html …'); const r = lauf('python3', ['build.py']); if (r.status) fail('build failed'); };

/* checks after creating: preview image, English texts, p&c instructions */
async function pruefen(key) {
  const befunde = [];
  console.log('\nRendering the preview (tools/modulbild.js) …');
  const mb = lauf('node', ['tools/modulbild.js', key], true), zeile = (mb.stdout || '').split('\n').find((l) => l.startsWith(key + ' ')) || '';
  if (mb.status || !zeile) befunde.push('Preview failed: ' + ((mb.stderr || mb.stdout || '').trim().split('\n').slice(-3).join(' ') || 'no output'));
  else if (/FEHLER/.test(zeile)) befunde.push('The form throws an error while drawing: ' + zeile.replace(/^.*FEHLER\s*/, ''));
  else {
    const ov = /Überlauf: ([^|]+)/.exec(zeile), kl = /klein: (\d+)/.exec(zeile), wa = /Warn: ([^|]+)/.exec(zeile);
    if (ov) befunde.push('German example: text overflows in ' + ov[1].trim() + '. Shorten the text or give it more room.');
    if (kl) befunde.push('German example: ' + kl[1] + ' text element(s) below 20 px. Use B.fs(\'klein\') as the smallest size.');
    if (wa) befunde.push('German example: warning "' + wa[1].trim() + '"');
    console.log('  module-images/' + key + '.png  (' + zeile.replace(/^\S+\s+/, '').replace(/Elemente/, 'elements').replace(/Schritte/, 'steps').split('|')[0].trim() + ')');
  }
  console.log('Checking the English version (tools/sprache.js pruefen) …');
  const sp = lauf('node', ['tools/sprache.js', 'pruefen', key, '--json'], true);
  let en = null; try { en = JSON.parse(sp.stdout).module[0]; } catch (e) { befunde.push('English check failed: ' + (sp.stderr || sp.stdout || '').trim().split('\n').slice(-2).join(' ')); }
  if (en) {
    if (en.fehler) befunde.push('English: error while drawing: ' + en.fehler);
    if (en.fehlend && en.fehlend.length) befunde.push('English: ' + en.fehlend.length + ' missing translation(s) in src/forms/' + key + '.en.js: ' + en.fehlend.slice(0, 8).map((s) => JSON.stringify(s)).join(', '));
    if (en.deutsch && en.deutsch.length) befunde.push('English: German-looking text in the graphic: ' + en.deutsch.slice(0, 5).map((s) => JSON.stringify(s)).join(', '));
    if (en.ov && en.ov.length) befunde.push('English example: text overflows in ' + en.ov.join(', '));
  }
  console.log('Measuring the p&c instructions …');
  const pc = await pcLaenge();
  if (pc) {
    console.log('  German ' + pc.de + ', English ' + pc.en + ' characters (limit ' + LIMIT + ')');
    if (pc.de >= LIMIT || pc.en >= LIMIT) befunde.push('The p&c instructions are too long (' + Math.max(pc.de, pc.en) + ' of ' + LIMIT + ' characters). Every form adds its key there; a shorter key or a shorter entry in CP.HINWEISE (src/40-copilot.js) helps.');
    else if (LIMIT - Math.max(pc.de, pc.en) < 40) console.log('  Note: only ' + (LIMIT - Math.max(pc.de, pc.en)) + ' characters left for further forms.');
  }
  return befunde;
}
async function pcLaenge() {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { return null; }
  const edi = JSON.parse(fs.readFileSync(path.join(ROOT, '..', 'editions', 'neutral', 'edition.json'), 'utf8'));
  const b = require('../tests/browser-de')(await chromium.launch());
  try {
    const p = await b.newPage(); await p.goto('file://' + path.resolve(ROOT, '..', 'editions', 'neutral', edi.ausgabe));
    await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    return await p.evaluate(() => { const n = (l) => { GS.inhaltFest(l); try { return GS.CP.anweisung().length; } finally { GS.inhaltFest(null); } }; return { de: n('de'), en: n('en') }; });
  } catch (e) { return null; } finally { await b.close(); }
}

(async () => {
  const ohneBau = flag('--no-build');
  if (flag('--groups')) { gruppen().forEach((g) => console.log(g[0].padEnd(14) + g[2] + (g[0] === 'frei' ? '  (reserved)' : ''))); return; }

  const weg = opt('--remove');
  if (weg != null) {
    if (!/^[a-z][a-z0-9_]*$/.test(weg)) fail('give the key of the form to remove: npm run new:form -- --remove <key>');
    if (!fs.existsSync(path.join(FORMS, weg + '.js'))) {
      const k = vorhandeneKeys().get(weg);
      fail(k ? '"' + weg + '" is a built-in module (' + k + '); only forms in src/forms/ can be removed here' : 'src/forms/' + weg + '.js does not exist');
    }
    const dateien = fs.readdirSync(FORMS).filter((f) => f === weg + '.js' || (f.startsWith(weg + '.') && /^[a-z]{2}\.js$/.test(f.slice(weg.length + 1)))).map((f) => path.join(FORMS, f));
    const bild = path.join(ROOT, 'module-images');
    if (fs.existsSync(bild)) fs.readdirSync(bild).filter((f) => f === weg + '.png' || f.startsWith(weg + '-')).forEach((f) => dateien.push(path.join(bild, f)));
    if (fs.existsSync(path.join(bild, 'en', weg + '.png'))) dateien.push(path.join(bild, 'en', weg + '.png'));
    dateien.forEach((f) => { fs.unlinkSync(f); console.log('removed ' + path.relative(path.join(ROOT, '..'), f)); });
    if (!ohneBau) bauen();
    return;
  }

  const gruppe = opt('--group') || 'vergleich';
  const key = argv.shift();
  if (!key) fail('give a key: npm run new:form -- <key> [--group <group>]   (groups: npm run new:form -- --groups)');
  if (argv.length) fail('unknown argument(s): ' + argv.join(' '));
  if (!/^[a-z][a-z0-9]{2,23}$/.test(key)) fail('"' + key + '" is not a valid key: 3 to 24 characters, lowercase letters a–z and digits, starting with a letter');
  const gr = gruppen(), gid = gr.map((g) => g[0]);
  if (!gid.includes(gruppe)) fail('unknown group "' + gruppe + '". Groups: ' + gid.join(', '));
  if (gruppe === 'frei') fail('the group "frei" is reserved for composing slides; choose the group by what the graphic shows: ' + gid.filter((g) => g !== 'frei').join(', '));
  const da = vorhandeneKeys().get(key);
  if (da) fail('the key "' + key + '" is already used by ' + da);
  const ziel = path.join(FORMS, key + '.js'), zielEn = path.join(FORMS, key + '.en.js');
  if (fs.existsSync(ziel) || fs.existsSync(zielEn)) fail('src/forms/' + key + '.js or ' + key + '.en.js already exists');

  const ersetze = (t) => t.split('__KEY__').join(key).split('__GROUP__').join(gruppe);
  fs.mkdirSync(FORMS, { recursive: true });
  fs.writeFileSync(ziel, ersetze(fs.readFileSync(path.join(VORLAGE, 'form.js'), 'utf8')));
  fs.writeFileSync(zielEn, ersetze(fs.readFileSync(path.join(VORLAGE, 'form.en.js'), 'utf8')));
  console.log('created src/forms/' + key + '.js       the form (group "' + gruppe + '": ' + gr.find((g) => g[0] === gruppe)[2] + ')');
  console.log('created src/forms/' + key + '.en.js    its English texts');
  if (ohneBau) return;

  bauen();
  const befunde = await pruefen(key);
  console.log(befunde.length ? '\nNeeds attention:\n' + befunde.map((b) => '  - ' + b).join('\n') : '\nAll checks passed: no overflow, no small text, all English texts present.');
  console.log('\nNext steps:\n  1. Open dist/vizfoo.html, search the library for "' + key + '" and look at the form.\n  2. Change the example and build() in src/forms/' + key + '.js, keep src/forms/' + key + '.en.js in step.\n  3. Rebuild with "python3 build.py", add missing English keys with "node tools/sprache.js vorlage forms/' + key + '.js" and check again with\n     "node tools/modulbild.js ' + key + '" and "node tools/sprache.js pruefen ' + key + ' --bilder".\n  Guide: CONTRIBUTING.md, "Your first form in 30 minutes". Undo everything: npm run new:form -- --remove ' + key);
})().catch((e) => { console.error(e); process.exit(1); });
