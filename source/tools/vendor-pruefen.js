// vizfoo · Prüfung der mitgelieferten Bibliotheken
// Vergleicht jede Datei in source/vendor/ bitgenau mit derselben Datei aus node_modules
// (also dem npm-Paket in der Version aus package-lock.json, nach `npm ci`).
// Aufruf (im Ordner source):
//   node tools/vendor-pruefen.js                 prüfen, Exit 1 bei Abweichung
//   node tools/vendor-pruefen.js --aktualisieren vendor/ aus node_modules neu kopieren (gleichbedeutend: --update)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Q = path.join(__dirname, '..'), V = path.join(Q, 'vendor'), NM = path.join(Q, 'node_modules');
const neu = process.argv.includes('--aktualisieren') || process.argv.includes('--update');
if (!fs.existsSync(path.join(NM, 'd3-array'))) { console.error('node_modules fehlt: zuerst `npm ci` im Ordner source ausführen.'); process.exit(2); }
const lock = JSON.parse(fs.readFileSync(path.join(Q, 'package-lock.json'), 'utf8'));
const hash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const dateien = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? dateien(path.join(d, e.name)) : [path.join(d, e.name)]);
// Paketname aus dem Pfad: @scope/name/… oder name/…
const paket = (rel) => { const t = rel.split(path.sep); return t[0].startsWith('@') ? t[0] + '/' + t[1] : t[0]; };
let fehler = 0, n = 0; const pakete = new Map();
for (const f of dateien(V).filter((f) => !f.endsWith('.DS_Store'))) {
  const rel = path.relative(V, f), quelle = path.join(NM, rel), p = paket(rel);
  const info = lock.packages && lock.packages['node_modules/' + p];
  pakete.set(p, info ? info.version : '?');
  if (!info) { console.log('  FEHLER  ' + rel + '  ·  Paket ' + p + ' nicht in package-lock.json'); fehler++; continue; }
  // Lizenztexte, die das npm-Paket nicht mitliefert, stammen aus dem Quell-Repository des Projekts
  if (!fs.existsSync(quelle) && path.basename(rel) === 'LICENSE') { console.log('  Hinweis ' + rel + '  ·  nicht im npm-Paket, aus dem Quell-Repository ergänzt'); continue; }
  if (!fs.existsSync(quelle)) { console.log('  FEHLER  ' + rel + '  ·  fehlt in node_modules/' + p + '@' + info.version); fehler++; continue; }
  n++;
  if (hash(f) === hash(quelle)) continue;
  if (neu) { fs.copyFileSync(quelle, f); console.log('  neu     ' + rel + '  ·  aus ' + p + '@' + info.version); continue; }
  console.log('  FEHLER  ' + rel + '  ·  weicht von ' + p + '@' + info.version + ' ab'); fehler++;
}
for (const [p, v] of [...pakete].sort()) console.log('  ' + (v === '?' ? '?' : 'ok') + '      ' + p + '@' + v);
console.log(n + ' Dateien aus ' + pakete.size + ' Paketen geprüft, ' + (fehler ? fehler + ' Abweichungen' : 'alle bitgleich mit npm'));
process.exit(fehler ? 1 : 0);
