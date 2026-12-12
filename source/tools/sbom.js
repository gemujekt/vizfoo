// vizfoo · Stückliste (SBOM) der eingebauten Bibliotheken im Format CycloneDX 1.5
// Erfasst die Pakete, deren Dateien in source/vendor/ liegen und in die gebaute HTML-Datei eingehen,
// mit Version, Lizenz, npm-Herkunft und Integritäts-Hash aus package-lock.json.
// Aufruf (im Ordner source):  node tools/sbom.js [ziel.json]   (Standard: ../dist/vizfoo-<version>.cdx.json)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const Q = path.join(__dirname, '..'), V = path.join(Q, 'vendor');
const pkg = JSON.parse(fs.readFileSync(path.join(Q, 'package.json'), 'utf8'));
const lock = JSON.parse(fs.readFileSync(path.join(Q, 'package-lock.json'), 'utf8'));
const namen = fs.readdirSync(V).filter((d) => !d.startsWith('.')).flatMap((d) => d.startsWith('@') ? fs.readdirSync(path.join(V, d)).filter((e) => !e.startsWith('.')).map((e) => d + '/' + e) : [d]).sort();
const ziel = path.resolve(process.argv[2] || path.join(Q, '..', 'dist', 'vizfoo-' + pkg.version + '.cdx.json'));
// Hash-Angaben aus dem SRI-Wert von npm (sha512-<base64>) in CycloneDX-Form
const hashes = (sri) => (sri || '').split(' ').filter(Boolean).map((s) => { const [alg, b64] = s.split('-'); return { alg: alg.toUpperCase().replace('SHA', 'SHA-'), content: Buffer.from(b64, 'base64').toString('hex') }; });
const komponenten = namen.map((n) => {
  const info = lock.packages['node_modules/' + n];
  if (!info) throw new Error(n + ' fehlt in package-lock.json');
  const purl = 'pkg:npm/' + n.replace(/@/g, '%40') + '@' + info.version;
  return { type: 'library', 'bom-ref': purl, name: n, version: info.version, licenses: info.license ? [{ license: { id: info.license } }] : undefined, purl, hashes: hashes(info.integrity), externalReferences: info.resolved ? [{ type: 'distribution', url: info.resolved }] : undefined };
});
// Fester Zeitstempel und feste Seriennummer aus dem Inhalt: dieselben Eingaben ergeben dieselbe Datei
const kern = JSON.stringify(komponenten);
const uuid = crypto.createHash('sha256').update(pkg.version + kern).digest('hex').replace(/^(.{8})(.{4}).(.{3})(.{4})(.{12}).*$/, '$1-$2-5$3-$4-$5');
const bom = {
  bomFormat: 'CycloneDX', specVersion: '1.5', serialNumber: 'urn:uuid:' + uuid, version: 1,
  metadata: { component: { type: 'application', 'bom-ref': 'pkg:github/gemujekt/vizfoo@v' + pkg.version, name: 'vizfoo', version: pkg.version, licenses: [{ license: { id: pkg.license } }], purl: 'pkg:github/gemujekt/vizfoo@v' + pkg.version } },
  components: komponenten,
  dependencies: [{ ref: 'pkg:github/gemujekt/vizfoo@v' + pkg.version, dependsOn: komponenten.map((k) => k['bom-ref']) }]
};
fs.mkdirSync(path.dirname(ziel), { recursive: true });
fs.writeFileSync(ziel, JSON.stringify(bom, null, 2) + '\n');
console.log(ziel + ': ' + komponenten.length + ' Komponenten');
komponenten.forEach((k) => console.log('  ' + k.name + '@' + k.version + '  ' + (k.licenses ? k.licenses[0].license.id : 'Lizenz unbekannt')));
