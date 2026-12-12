// vizfoo · Werkzeug: übernimmt die Lucide-Symbole (ISC-Lizenz) als Symbolsatz der neutralen Edition.
// Aufruf (nach npm install): node tools/lucide-uebernehmen.js
// Schreibt ../editions/neutral/symbols/lucide.json und LICENSE-lucide.txt. Die Datei wird eingecheckt,
// damit der Build ohne npm und ohne Internet funktioniert.
const fs = require('fs'), path = require('path');
const quelle = path.dirname(require.resolve('lucide-static/package.json'));
const ziel = path.join(__dirname, '..', '..', 'editions', 'neutral', 'symbols');
const version = require('lucide-static/package.json').version;
const tags = JSON.parse(fs.readFileSync(path.join(quelle, 'tags.json'), 'utf8'));
const out = { svg: {}, meta: [] };
/* Kommentare entfernen, wiederholt bis nichts mehr übrig ist */
const ohneKommentare = (s) => { let t = s, alt; do { alt = t; t = t.replace(/<!--[\s\S]*?-->/g, ''); } while (t !== alt); return t; };
fs.readdirSync(path.join(quelle, 'icons')).filter((f) => f.endsWith('.svg')).sort().forEach((f) => {
  const k = f.slice(0, -4);
  const svg = ohneKommentare(fs.readFileSync(path.join(quelle, 'icons', f), 'utf8'))
    .replace(/\s*class="[^"]*"/, '').replace(/\s+/g, ' ').replace(/>\s+</g, '><').replace(/\s+\/>/g, '/>').replace(/<svg\s+/, '<svg ').replace(/\s+>/g, '>').trim();
  out.svg[k] = svg;
  out.meta.push([k, k.replace(/-/g, ' '), (tags[k] || []).join(' ')]);
});
fs.writeFileSync(path.join(ziel, 'lucide.json'), JSON.stringify(out));
fs.copyFileSync(path.join(quelle, 'LICENSE'), path.join(ziel, 'LICENSE-lucide.txt'));
console.log('Lucide ' + version + ': ' + out.meta.length + ' Symbole nach ' + path.relative(process.cwd(), ziel));
