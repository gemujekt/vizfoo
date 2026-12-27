// Erzeugt src/09b-geo-daten.js (Länder und Regionen der Erde als gemeinsame Topologie) aus zwei Dateien von Natural Earth.
// Aufruf: node --max-old-space-size=6000 tools/geodaten.js <ordner mit den Rohdaten>
//   ne_10m_admin_0_countries_deu.geojson        Länder, Grenzfassung für Deutschland
//   ne_10m_admin_1_states_provinces.geojson     Regionen der ersten Verwaltungsebene (teils darunter, siehe GRUPPEN)
// Quelle: https://github.com/nvkelso/natural-earth-vector (Ordner geojson), Natural Earth, gemeinfrei, https://www.naturalearthdata.com/about/terms-of-use/
//
// Ablauf: Regionen dem Land zuordnen, in dem sie laut Länderdatei liegen (so gehört die Krim auch auf der Regionenebene zur Ukraine);
// wo beide Dateien abweichen, gilt die Länderdatei; feine Einteilungen zu üblichen Regionen zusammenfassen; gemeinsame Grenzlinien
// (Bögen) bilden, jeden Bogen passend zur Größe der anliegenden Länder vereinfachen und als Text kodieren.
'use strict';
const fs = require('fs'), path = require('path');
const ROH = process.argv[2]; if (!ROH) { console.error('Ordner mit den Rohdaten angeben.'); process.exit(1); }
const ZIEL = path.join(__dirname, '..', 'src', '09b-geo-daten.js');
const lade = (f) => JSON.parse(fs.readFileSync(path.join(ROH, f), 'utf8')).features;
const L0 = lade('ne_10m_admin_0_countries_deu.geojson'), L1 = lade('ne_10m_admin_1_states_provinces.geojson');
/* Genauigkeit: ein Land füllt etwa PX Bildpunkte; Linien weichen höchstens rund TOL Bildpunkte ab */
const PX = 900, TOL = +(process.env.GEO_TOL || 2.6), ISL = +(process.env.GEO_ISL || 2.4);

/* ---------------------------------------------------------------- Geometrie */
const RAD = Math.PI / 180, R = 6371.0088;
const polys = (g) => (!g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const ringA = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += (q[0] - p[0]) * RAD * (2 + Math.sin(p[1] * RAD) + Math.sin(q[1] * RAD)); } return -s * R * R / 2; }; // > 0: gegen den Uhrzeigersinn
const flaeche = (P) => P.reduce((s, p) => s + Math.abs(ringA(p[0])) - p.slice(1).reduce((t, h) => t + Math.abs(ringA(h)), 0), 0);
const inRing = (pt, ring) => { let r = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
const inPoly = (pt, p) => inRing(pt, p[0]) && !p.slice(1).some((h) => inRing(pt, h));
const innenpunkt = (P) => {
  const g = P.slice().sort((x, y) => Math.abs(ringA(y[0])) - Math.abs(ringA(x[0])))[0], ys = g[0].map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys); let best = null;
  for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const y = lo + (hi - lo) * f + 1e-7, xs = [];
    g.forEach((r) => { for (let i = 0; i < r.length - 1; i++) { const p = r[i], q = r[i + 1]; if ((p[1] > y) !== (q[1] > y)) xs.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); } });
    xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[2]) best = [(xs[i] + xs[i + 1]) / 2, y, xs[i + 1] - xs[i]];
  }
  return best;
};

/* ---------------------------------------------------------------- Länder */
/* Kurzformen der Namen; sonst gilt der Name aus der Quelle */
const NAME = { TW: ['Taiwan', 'Taiwan'], CN: ['China', 'China'], CY: ['Zypern', 'Cyprus'], MD: ['Moldau', 'Moldova'], CD: ['DR Kongo', 'DR Congo'], CG: ['Kongo', 'Congo'], FM: ['Mikronesien', 'Micronesia'], US: ['Vereinigte Staaten', 'United States'],
  GS: ['Südgeorgien', 'South Georgia'], CV: ['Kap Verde', 'Cape Verde'], CI: ['Elfenbeinküste', 'Ivory Coast'], TL: ['Osttimor', 'Timor-Leste'], SZ: ['Eswatini', 'Eswatini'], CZ: ['Tschechien', 'Czechia'], TR: ['Türkei', 'Türkiye'], VA: ['Vatikanstadt', 'Vatican City'],
  TF: ['Französische Südgebiete', 'French Southern Territories'], VC: ['St. Vincent', 'Saint Vincent'], IO: ['Brit. Territorium im Ind. Ozean', 'British Indian Ocean Territory'], BS: ['Bahamas', 'Bahamas'], GM: ['Gambia', 'Gambia'], PS: ['Palästina', 'Palestine'],
  MK: ['Nordmazedonien', 'North Macedonia'], KI: ['Kiribati', 'Kiribati'], IE: ['Irland', 'Ireland'], AQ: ['Antarktis', 'Antarctica'], FK: ['Falklandinseln', 'Falkland Islands'], ST: ['São Tomé und Príncipe', 'São Tomé and Príncipe'], UM: ['US-Außeninseln', 'US Minor Outlying Islands'] };
const KONT = { Africa: 'AF', Asia: 'AS', Europe: 'EU', 'North America': 'NA', 'South America': 'SA', Oceania: 'OC', Antarctica: 'AN' };
const KONT_FEST = { SC: 'AF', MU: 'AF', SH: 'AF', MV: 'AS', IO: 'AS', GS: 'AN', TF: 'AN', HM: 'AN' };
/* Unterregionen (UN-Gliederung) */
const SUB = { 'Northern Europe': 'eu-n', 'Western Europe': 'eu-w', 'Southern Europe': 'eu-s', 'Eastern Europe': 'eu-o', 'Northern Africa': 'af-n', 'Western Africa': 'af-w', 'Middle Africa': 'af-m', 'Eastern Africa': 'af-o', 'Southern Africa': 'af-s',
  'Western Asia': 'as-w', 'Central Asia': 'as-z', 'Southern Asia': 'as-s', 'Eastern Asia': 'as-o', 'South-Eastern Asia': 'as-so', Caribbean: 'am-k', 'Central America': 'am-m', 'South America': 'am-s', 'Northern America': 'am-n',
  'Australia and New Zealand': 'oz-a', Melanesia: 'oz-m', Micronesia: 'oz-i', Polynesia: 'oz-p' };
const SUB_FEST = { SC: 'af-o', MU: 'af-o', SH: 'af-w', MV: 'as-s', IO: 'as-s', IR: 'as-s' };
/* unbewohnte oder strittige Kleinflächen ohne eigenes Land: neutrale Fläche oder weglassen */
const WEG = new Set(['Wake', 'Scarborough-Riff', 'Clipperton-Insel', 'Korallenmeerinseln', 'Ashmore- und Cartierinseln', 'United States Minor Outlying Islands', 'Australische Territorien im Indischen Ozean', 'Heard und McDonaldinseln', 'Bir Tawil', 'Britisches Territorium im Indischen Ozean']);
const land = [], landVon = new Map();
L0.forEach((f) => {
  const p = f.properties, P = polys(f.geometry); if (WEG.has(p.NAME_DE)) return;
  const eigen = /^[A-Z]{2}$/.test(p.ISO_A2_EH) && !['Isla Brasilera'].includes(p.NAME_DE), iso = eigen ? p.ISO_A2_EH : '';
  let b = [1e9, 1e9, -1e9, -1e9]; P.forEach((q) => q[0].forEach((z) => { b = [Math.min(b[0], z[0]), Math.min(b[1], z[1]), Math.max(b[2], z[0]), Math.max(b[3], z[1])]; }));
  const n = NAME[iso] || [p.NAME_DE, p.NAME_EN];
  const l = { iso, iso3: eigen ? (p.ISO_A3_EH !== '-99' ? p.ISO_A3_EH : p.ADM0_A3) : '', de: n[0], en: n[1], kont: KONT_FEST[iso] || KONT[p.CONTINENT] || '', sub: SUB_FEST[iso] || SUB[p.SUBREGION] || '', pop: Math.round(p.POP_EST), popJ: p.POP_YEAR, bip: p.GDP_MD, bipJ: p.GDP_YEAR, P, b, A: flaeche(P), R: [] };
  land.push(l); if (iso) landVon.set(iso, l);
});
if (landVon.get('XK')) landVon.get('XK').iso3 = 'XKX';

/* ---------------------------------------------------------------- Regionen zuordnen */
const ohneLand = [];
L1.forEach((f) => {
  const P = polys(f.geometry), p = f.properties; if (!P.length) return;
  const pt = innenpunkt(P); if (!pt) return;
  let l = land.find((k) => pt[0] >= k.b[0] && pt[0] <= k.b[2] && pt[1] >= k.b[1] && pt[1] <= k.b[3] && k.P.some((q) => inPoly(pt, q)));
  if (!l && p.iso_a2 === 'WF') l = landVon.get('WF');
  if (!l) { ohneLand.push(p.name); return; }
  l.R.push({ code: String(p.iso_3166_2 || '').replace(/^[A-Z]{2}-/, ''), de: p.name_de || p.name || '', en: p.name_en || p.name || '', name: p.name || '', region: p.region || '', geo: p.geonunit || '', P });
});

/* ---------------------------------------------------------------- Kanten: Vereinigen und Abziehen über gemeinsame Grenzpunkte */
const G = 1e6, pk = (x, y) => Math.round(x * G) + ',' + Math.round(y * G);
const PKT = new Map(), XY = []; // Punktkennung
const pid = (x, y) => { const k = pk(x, y); let i = PKT.get(k); if (i === undefined) { i = XY.length; PKT.set(k, i); XY.push([Math.round(x * G) / G, Math.round(y * G) / G]); } return i; };
/* gerichtete Kanten eines Flächensatzes: Inneres links (außen gegen, Löcher im Uhrzeigersinn) */
const kanten = (P, shift) => {
  const E = new Map(); // von → Menge(nach)
  P.forEach((poly) => poly.forEach((ring, ri) => {
    const a = ringA(ring), soll = ri === 0 ? 1 : -1, r = (a > 0 ? 1 : -1) === soll ? ring : ring.slice().reverse();
    const ids = []; r.forEach((p) => { const x = shift ? shift(p[0]) : p[0], i = pid(x, p[1]); if (ids[ids.length - 1] !== i) ids.push(i); });
    if (ids[0] === ids[ids.length - 1]) ids.pop(); if (ids.length < 3) return;
    ids.forEach((u, i) => addK(E, u, ids[(i + 1) % ids.length]));
  }));
  return E;
};
const hatK = (E, u, v) => E.has(u) && E.get(u).has(v);
const addK = (E, u, v) => { if (hatK(E, v, u)) { E.get(v).delete(u); if (!E.get(v).size) E.delete(v); return; } if (!E.has(u)) E.set(u, new Set()); E.get(u).add(v); };
const jeK = (E, f) => E.forEach((S, u) => S.forEach((v) => f(u, v)));
const plus = (A, B) => { jeK(B, (u, v) => addK(A, u, v)); return A; };
const minus = (A, B) => { jeK(B, (u, v) => { if (hatK(A, u, v)) { A.get(u).delete(v); if (!A.get(u).size) A.delete(u); } else addK(A, v, u); }); return A; };
const leerE = () => new Map();
/* Region entlang der Landesgrenze teilen: längster Zug des Landesrings, der nicht auf dem Rand der Region liegt, aber dort beginnt und endet */
const teilen = (E, P, fremd) => { // fremd: Punkte aller Regionen der Umgebung
  const rand = new Set(); jeK(E, (u, v) => { rand.add(u); rand.add(v); }); let best = null;
  P.forEach((poly) => poly.forEach((ring) => { const ids = ring.slice(0, -1).map((z) => pid(z[0], z[1])), n = ids.length; ids.forEach((a, i) => { if (!rand.has(a) || fremd.has(ids[(i + 1) % n])) return; const zug = [a]; let j = i + 1; while (j < i + n && !fremd.has(ids[j % n])) zug.push(ids[j++ % n]); if (j >= i + n || !rand.has(ids[j % n])) return; zug.push(ids[j % n]); const L = zug.slice(1).reduce((s, x, k) => s + Math.hypot(XY[x][0] - XY[zug[k]][0], XY[x][1] - XY[zug[k]][1]), 0); if (!best || L > best.L) best = { zug, L }; }); }));
  if (!best) return null; const Z = best.zug, a = Z[0], b = Z[Z.length - 1], lauf1 = (von, bis) => { const w = [von]; let u = von; while (u !== bis && w.length < 1e6) { const S = E.get(u); if (!S || !S.size) return null; u = S.values().next().value; w.push(u); } return w; };
  const ab = lauf1(a, b), ba = lauf1(b, a); if (!ab || !ba) return null;
  const mach = (w) => { const X = leerE(); w.forEach((x, i) => addK(X, x, w[(i + 1) % w.length])); return X; };
  return [mach(ab.concat(Z.slice(1, -1).reverse())), mach(ba.concat(Z.slice(1, -1)))];
};
/* Länge über die Datumsgrenze hinweg fortlaufend: Russland und Fidschi nach Osten, die USA nach Westen */
const SHIFT = { RU: (x) => (x < 0 ? x + 360 : x), FJ: (x) => (x < 0 ? x + 360 : x), US: (x) => (x > 0 ? x - 360 : x), NZ: (x) => (x < 0 ? x + 360 : x), KI: (x) => (x > 0 ? x - 360 : x) };

/* ---------------------------------------------------------------- Zusammenfassen feiner Einteilungen */
const FR = { 'Guyane française': ['973', 'Französisch-Guayana', 'French Guiana'], 'Hauts-de-France': ['HDF'], 'Grand Est': ['GES'], "Provence-Alpes-Côte-d'Azur": ['PAC', "Provence-Alpes-Côte d'Azur", "Provence-Alpes-Côte d'Azur"], 'Auvergne-Rhône-Alpes': ['ARA'], 'Nouvelle-Aquitaine': ['NAQ'], Occitanie: ['OCC', 'Okzitanien', 'Occitania'], 'Bourgogne-Franche-Comté': ['BFC', 'Burgund-Franche-Comté', 'Burgundy-Franche-Comté'], 'Pays de la Loire': ['PDL'], Bretagne: ['BRE', 'Bretagne', 'Brittany'], Normandie: ['NOR', 'Normandie', 'Normandy'], Martinique: ['972'], Guadeloupe: ['971'], 'Réunion': ['974'], Mayotte: ['976'], Corse: ['20R', 'Korsika', 'Corsica'], 'Centre-Val de Loire': ['CVL'], 'Île-de-France': ['IDF'] };
const IT = { "Valle d'Aosta": ['23', 'Aostatal', 'Aosta Valley'], Piemonte: ['21', 'Piemont', 'Piedmont'], Lombardia: ['25', 'Lombardei', 'Lombardy'], 'Trentino-Alto Adige': ['32', 'Trentino-Südtirol', 'Trentino-South Tyrol'], Liguria: ['42', 'Ligurien', 'Liguria'], 'Emilia-Romagna': ['45'], Marche: ['57', 'Marken', 'Marche'], Veneto: ['34', 'Venetien', 'Veneto'], 'Friuli-Venezia Giulia': ['36', 'Friaul-Julisch Venetien', 'Friuli-Venezia Giulia'], Abruzzo: ['65', 'Abruzzen', 'Abruzzo'], Molise: ['67'], Apulia: ['75', 'Apulien', 'Apulia'], Basilicata: ['77', 'Basilikata', 'Basilicata'], Calabria: ['78', 'Kalabrien', 'Calabria'], Campania: ['72', 'Kampanien', 'Campania'], Lazio: ['62', 'Latium', 'Lazio'], Toscana: ['52', 'Toskana', 'Tuscany'], Sicily: ['82', 'Sizilien', 'Sicily'], Sardegna: ['88', 'Sardinien', 'Sardinia'], Umbria: ['55', 'Umbrien', 'Umbria'] };
const ES = { Ceuta: ['CE'], Melilla: ['ML'], 'Foral de Navarra': ['NC', 'Navarra', 'Navarre'], 'País Vasco': ['PV', 'Baskenland', 'Basque Country'], 'Aragón': ['AR', 'Aragonien', 'Aragon'], 'Cataluña': ['CT', 'Katalonien', 'Catalonia'], Extremadura: ['EX'], 'Andalucía': ['AN', 'Andalusien', 'Andalusia'], Galicia: ['GA', 'Galicien', 'Galicia'], 'Castilla y León': ['CL', 'Kastilien und León', 'Castile and León'], Valenciana: ['VC', 'Valencia', 'Valencia'], Murcia: ['MC'], Asturias: ['AS', 'Asturien', 'Asturias'], Cantabria: ['CB', 'Kantabrien', 'Cantabria'], 'Canary Is.': ['CN', 'Kanarische Inseln', 'Canary Islands'], 'Islas Baleares': ['IB', 'Balearen', 'Balearic Islands'], 'La Rioja': ['RI'], 'Castilla-La Mancha': ['CM', 'Kastilien-La Mancha', 'Castilla-La Mancha'], Madrid: ['MD'] };
const GRUPPEN = {
  FR: ['region', FR], IT: ['region', IT], ES: ['region', ES],
  GB: ['geo', { England: ['ENG', 'England', 'England'], Scotland: ['SCT', 'Schottland', 'Scotland'], Wales: ['WLS'], 'Northern Ireland': ['NIR', 'Nordirland', 'Northern Ireland'] }],
  SI: ['region', { Spodnjeposavska: ['', 'Posavska', 'Posavska'], 'Notranjsko-kraška': ['', 'Primorsko-notranjska', 'Primorsko-notranjska'] }],
  LV: ['region', { Latgale: ['', 'Lettgallen', 'Latgale'], Zemgale: ['', 'Semgallen', 'Zemgale'], Kurzeme: ['', 'Kurland', 'Kurzeme'] }],
  UG: ['region', { Western: ['W', 'Westregion', 'Western'], Central: ['C', 'Zentralregion', 'Central'], Eastern: ['E', 'Ostregion', 'Eastern'], Northern: ['N', 'Nordregion', 'Northern'] }],
  PH: ['region', { 'Autonomous Region in Muslim Mindanao (ARMM)': ['', 'Bangsamoro', 'Bangsamoro'], 'Dinagat Islands (Region XIII)': ['', 'Caraga', 'Caraga'], 'National Capital Region': ['', 'Metro Manila', 'Metro Manila'], 'Cordillera Administrative Region (CAR)': ['', 'Cordillera', 'Cordillera'] }],
  AZ: ['region', {}], BF: ['region', {}],
  MK: ['region', { Southwestern: ['', 'Südwest', 'Southwestern'], Southeastern: ['', 'Südost', 'Southeastern'], Pelagonia: ['', 'Pelagonien', 'Pelagonia'], 'Greater Skopje': 'Skopje', Northeastern: ['', 'Nordost', 'Northeastern'], Eastern: ['', 'Ost', 'Eastern'] }],
  MT: ['region', { 'Malta Xlokk': ['', 'Malta Südost', 'Malta South East'], 'Malta Majjistral': ['', 'Malta Nordwest', 'Malta North West'] }],
  XK: ['region', { 'Đakovica': ['', 'Gjakova', 'Gjakova'], Gnjilane: ['', 'Gjilan', 'Gjilan'], 'Uroševac': ['', 'Ferizaj', 'Ferizaj'], 'Kosovska Mitrovica': ['', 'Mitrovica', 'Mitrovica'], 'Peć': ['', 'Peja', 'Peja'] }]
};
const putz = (s) => String(s).replace(/ \((Region|CAR|ARMM)[^)]*\)/, '').replace(/ (Economic Region|Autonomous Republic)$/, '').trim();
/* Gattungswörter vor oder nach dem Eigennamen weglassen: „Woiwodschaft Masowien“ → „Masowien“, „Stockholms län“ → „Stockholm“ */
const NDE = (s) => String(s).replace(/^(Kanton|Département|Freie Hansestadt|Freie und Hansestadt|Provinz|Oblast|Präfektur|Distrikt|Bezirk|Verwaltungsregion|Autonome Gemeinschaft|Gouvernement|Bundesstaat|Autonome|Kreis|Rajon|Okrug|Gespanschaft|Komitat|Gemeinde|Woiwodschaft|Qark|Landkreis|Gebiet|Woblast|Wilaya) /, '')
  .replace(/^Jüdische$/, 'Jüdische Autonome Oblast').replace(/s? län$/, '').replace(/ kraj$/, '').replace(/[- ](Aimag|Staat|Woblasz|do|pukto|namdo)$/, '').replace(/ welaýaty$/, '').trim().replace(/^[a-zäöü]/, (c) => c.toUpperCase());
/* gleiche Namen im selben Land: Stadt und Umland unterscheiden, sonst gilt der Name aus der Quelle */
const STADT = new Set(['PE', 'AR', 'UA', 'UZ', 'KZ', 'RU', 'LA', 'MZ', 'YE', 'IE', 'HU']), FEST = { 'DE-HB': ['Bremen', 'Bremen'], 'US-DC': ['Washington, D.C.', 'Washington, D.C.'], 'RU-ALT': ['Region Altai', 'Altai Krai'] };
const TSCHECHIEN = { 'Ústecký': 'Ústí', 'Liberecký': 'Liberec', 'Karlovarský': 'Karlsbad', 'Okres Plzeň-město': 'Pilsen', 'Královéhradecký': 'Hradec Králové', 'Olomoucký': 'Olmütz', 'Pardubický': 'Pardubice', 'Mährisch-Schlesische': 'Mährisch-Schlesien', 'Okres Zlín': 'Zlín', 'Kraj Vysočina': 'Vysočina', 'Středočeský': 'Mittelböhmen' };
const eindeutig = (l, R) => {
  R = R.filter((r) => r.de || r.en); R.forEach((r) => { const f = FEST[l.iso + '-' + r.code]; if (f) { r.de = f[0]; r.en = f[1]; } });
  if (l.iso === 'RU') { const m = R.filter((r) => r.de === 'Moskau').sort((a, b) => kFl(b.E) - kFl(a.E)); if (m.length === 2) { m[0].code = 'MOS'; m[1].code = 'MOW'; } } // in der Quelle vertauscht
  if (l.iso === 'CZ') R.forEach((r) => { r.de = TSCHECHIEN[r.de] || r.de; });
  /* mehrfach vergebene Kürzel der Quelle sind nicht eindeutig und entfallen */
  const K = new Map(); R.forEach((r) => { if (r.code) K.set(r.code, (K.get(r.code) || 0) + 1); }); R.forEach((r) => { if (K.get(r.code) > 1 && !/~$/.test(r.code)) r.code = ''; });
  const M = new Map(); R.forEach((r) => { if (!M.has(r.de)) M.set(r.de, []); M.get(r.de).push(r); });
  M.forEach((X) => { if (X.length < 2) return; X.sort((a, b) => kFl(b.E) - kFl(a.E)); X.slice(1).forEach((r, i) => { if (STADT.has(l.iso) && i === 0 && kFl(r.E) < 0.3 * kFl(X[0].E)) { r.de += ' (Stadt)'; r.en = r.en.replace(/ City$/, '') + ' (city)'; } else if (r.name && r.name !== r.de && !R.some((q) => q !== r && q.de === r.name)) { r.de = r.name; r.en = r.name; } else { r.de += ' ' + (i + 2); r.en += ' ' + (i + 2); } }); });
  return R;
};
/* Regionen eines Landes als Kantensätze [{ code, de, en, E }] */
const regionen = (l) => {
  const sh = SHIFT[l.iso]; let R = l.R.map((r) => Object.assign({}, r, { E: kanten(r.P, sh), de: NDE(r.de), en: r.en }));
  const g = GRUPPEN[l.iso];
  if (g) {
    const M = new Map(), rest = [];
    R.forEach((r) => { let k = r[g[0]]; if (typeof g[1][k] === 'string') k = g[1][k]; if (!k || k === 'null') { rest.push(r); return; } const t = g[1][k] || []; if (!M.has(k)) M.set(k, { code: t[0] || '', de: t[1] || putz(k), en: t[2] || putz(k), E: leerE() }); plus(M.get(k).E, r.E); });
    /* ohne Angabe: zur Region mit der längsten gemeinsamen Grenze */
    for (let runde = 0; rest.length && runde < 4; runde++) for (let i = rest.length - 1; i >= 0; i--) {
      let best = null; M.forEach((m) => { let n = 0; jeK(rest[i].E, (u, v) => { if (hatK(m.E, v, u)) n++; }); if (n && (!best || n > best[1])) best = [m, n]; });
      if (best) { plus(best[0].E, rest[i].E); rest.splice(i, 1); }
    }
    R = Array.from(M.values());
  }
  return R;
};
const kFl = (E) => { let a = 0; jeK(E, (u, v) => { const p = XY[u], q = XY[v]; a -= (q[0] - p[0]) * RAD * (2 + Math.sin(p[1] * RAD) + Math.sin(q[1] * RAD)); }); return a * R * R / 2; }; // Fläche eines Kantensatzes in km²
const punkteVon = (isos) => { const S = new Set(); L1.forEach((f) => { if (isos.includes(f.properties.iso_a2)) polys(f.geometry).forEach((p) => p.forEach((r) => r.forEach((z) => S.add(pid(z[0], z[1]))))); }); return S; };
/* Westsahara und Marokko: drei Regionen der Regionendatei liegen auf beiden Seiten; geteilt wird an der Grenze der Länderdatei */
const SAHARA = (() => { const eh = landVon.get('EH'), U = leerE(); const quer = eh.R.filter((r) => /Guelmim|Laâyoune|Oued/.test(r.en + r.de)), rein = eh.R.filter((r) => !quer.includes(r)); quer.forEach((r) => plus(U, kanten(r.P)));
  const fremd = punkteVon(['MA', 'EH', 'DZ', 'MR']), rand = new Set(); jeK(U, (u) => rand.add(u)); quer.forEach((r) => jeK(kanten(r.P), (u) => { if (!rand.has(u)) fremd.delete(u); })); // Punkte im Inneren zählen nicht als Rand
  const T = teilen(U, landVon.get('MA').P, fremd), nord = (E) => { let s = 0, n = 0; jeK(E, (u) => { s += XY[u][1]; n++; }); return s / n; }; T.sort((x, y) => nord(y) - nord(x)); rein.forEach((r) => plus(T[1], kanten(r.P))); return T; })();
const einheiten = []; // { land, code, de, en, E }
const neutral = leerE();
land.forEach((l, li) => {
  l.i = li; const sh = SHIFT[l.iso], ganz = () => kanten(l.P, sh);
  if (!l.iso) { plus(neutral, ganz()); return; }
  if (l.iso === 'AQ') return;
  let R = eindeutig(l, regionen(l));
  if (l.iso === 'AX' || !R.length) R = [{ code: '', de: l.de, en: l.en, E: ganz() }];
  if (l.iso === 'IL') { /* Golanhöhen: in der Länderdatei keinem Land zugeordnet, hier neutrale Fläche */
    const nr = R.find((r) => /North|HaZafon/.test(r.en)), T = teilen(nr.E, l.P, punkteVon(['IL', 'LB', 'SY', 'JO', 'PS'])).sort((x, y) => kFl(y) - kFl(x)); nr.E = T[0]; plus(neutral, T[1]); console.log('Golanhöhen neutral:', Math.round(kFl(T[1])), 'km²');
  }
  if (l.iso === 'EH') R = [{ code: '', de: l.de, en: l.en, E: SAHARA[1] }];
  if (l.iso === 'MA') R.push({ code: '', de: 'Guelmim-Es Semara', en: 'Guelmim-Es Semara', E: SAHARA[0] });
  if (R.length === 1) R[0] = Object.assign({}, R[0], { code: '', de: l.de, en: l.en });
  R.forEach((r) => einheiten.push({ l, code: r.code, de: r.de, en: r.en, E: r.E }));
});

/* ---------------------------------------------------------------- Topologie: Bögen zwischen Knoten */
const doppelt = new Map(); // überlappende Flächen (Kante auf derselben Seite zweimal vergeben)
const seiten = new Map(); // "u,v" mit u < v → [Einheit links bei u→v, Einheit links bei v→u]
const setze = (u, v, e) => { const a = u < v ? u : v, b = u < v ? v : u, k = a * 4194304 + b; let s = seiten.get(k); if (!s) seiten.set(k, (s = [a, b, -1, -1])); const j = u < v ? 2 : 3; if (s[j] >= 0 && s[j] !== e) { const x = [s[j], e].map((q) => (einheiten[q].l ? einheiten[q].l.de : 'neutral') + '/' + einheiten[q].de).join(' + '); doppelt.set(x, (doppelt.get(x) || 0) + 1); } s[j] = e; };
einheiten.push({ l: null, code: '', de: '', en: '', E: neutral });
einheiten.forEach((e, i) => { e.i = i; jeK(e.E, (u, v) => setze(u, v, i)); e.E = null; });
const nachbar = new Map(); seiten.forEach((s) => { [[s[0], s[1]], [s[1], s[0]]].forEach(([p, q]) => { if (!nachbar.has(p)) nachbar.set(p, []); nachbar.get(p).push(q); }); });
const kk = (u, v) => (u < v ? u * 4194304 + v : v * 4194304 + u);
const paar = (u, v) => { const s = seiten.get(kk(u, v)); return u < v ? [s[2], s[3]] : [s[3], s[2]]; };
const knoten = (p) => { const n = nachbar.get(p); if (n.length !== 2) return true; const a = paar(n[0], p), b = paar(p, n[1]); return a[0] !== b[0] || a[1] !== b[1]; };
const getan = new Set(), boegen = [];
const lauf = (start, dann) => { const pts = [start, dann]; getan.add(kk(start, dann)); let p = dann, vor = start; while (p !== start && !knoten(p)) { const n = nachbar.get(p), q = n[0] === vor ? n[1] : n[0]; if (getan.has(kk(p, q))) break; getan.add(kk(p, q)); pts.push(q); vor = p; p = q; } return pts; };
nachbar.forEach((n, p) => { if (!knoten(p)) return; n.forEach((q) => { if (!getan.has(kk(p, q))) boegen.push(lauf(p, q)); }); });
nachbar.forEach((n, p) => { if (!getan.has(kk(p, n[0]))) boegen.push(lauf(p, n[0])); });

/* ---------------------------------------------------------------- Vereinfachen (Visvalingam, Schwelle nach Größe der anliegenden Länder) */
const ausdehnung = new Map();
land.forEach((l) => {
  const g = l.P.map((p) => Math.abs(ringA(p[0]))), mx = Math.max(...g), sh = SHIFT[l.iso]; let b = [1e9, 1e9, -1e9, -1e9]; const ecke = (r) => { let q = [1e9, 1e9, -1e9, -1e9]; r.forEach((z) => { const x = sh ? sh(z[0]) : z[0]; q = [Math.min(q[0], x), Math.min(q[1], z[1]), Math.max(q[2], x), Math.max(q[3], z[1])]; }); return q; }, hb = ecke(l.P[g.indexOf(mx)][0]), hd = Math.hypot(hb[2] - hb[0], hb[3] - hb[1]);
  l.P.forEach((p, i) => { if (g[i] < 0.05 * mx) return; const q = ecke(p[0]); if (Math.hypot((q[0] + q[2] - hb[0] - hb[2]) / 2, (q[1] + q[3] - hb[1] - hb[3]) / 2) > 1.6 * hd) return; // Überseegebiete zählen nicht mit
    p[0].forEach((z) => { const x = sh ? sh(z[0]) : z[0]; b = [Math.min(b[0], x), Math.min(b[1], z[1]), Math.max(b[2], x), Math.max(b[3], z[1])]; }); });
  const lat = (b[1] + b[3]) / 2, w = (b[2] - b[0]) * 111.2 * Math.cos(lat * RAD), h = (b[3] - b[1]) * 111.2; l.gr = Math.min(Math.max(w, h * 1.4), 12 * Math.sqrt(l.A)); ausdehnung.set(l.i, l.gr);
});
const km = (id, lat) => [XY[id][0] * 111.2 * Math.cos(lat * RAD), XY[id][1] * 111.2];
const visv = (ids, schwelle, zu) => { // ids: Punktkennungen; Endpunkte bleiben; zu: geschlossener Bogen
  const n = ids.length; if (n <= (zu ? 5 : 2)) return ids;
  const lat = XY[ids[n >> 1]][1], P = ids.map((i) => km(i, lat)), vor = ids.map((_, i) => i - 1), nach = ids.map((_, i) => i + 1), A = new Float64Array(n).fill(Infinity), weg = new Uint8Array(n);
  const dr = (i) => { const a = P[vor[i]], b = P[i], c = P[nach[i]]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; };
  for (let i = 1; i < n - 1; i++) A[i] = dr(i);
  /* einfacher Haufen mit verzögertem Löschen */
  const H = []; const push = (v, i) => { let c = H.length; H.push([v, i]); while (c) { const q = (c - 1) >> 1; if (H[q][0] <= H[c][0]) break; [H[q], H[c]] = [H[c], H[q]]; c = q; } };
  const pop = () => { const t = H[0], e = H.pop(); if (H.length) { H[0] = e; let c = 0; for (;;) { let m = c; const l = 2 * c + 1, r = l + 1; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === c) break; [H[m], H[c]] = [H[c], H[m]]; c = m; } } return t; };
  for (let i = 1; i < n - 1; i++) push(A[i], i);
  let rest = n; const mind = zu ? 6 : 2; let max = 0;
  while (H.length && rest > mind) {
    const [v, i] = pop(); if (weg[i] || v !== A[i]) continue; if (Math.max(v, max) > schwelle) break; max = Math.max(max, v);
    weg[i] = 1; rest--; nach[vor[i]] = nach[i]; vor[nach[i]] = vor[i];
    [vor[i], nach[i]].forEach((j) => { if (j > 0 && j < n - 1) { A[j] = Math.max(dr(j), max); push(A[j], j); } });
  }
  return ids.filter((_, i) => !weg[i]);
};
const groessteRing = new Map(); // je Einheit die größte Insel behalten
const infos = boegen.map((ids) => {
  const zu = ids[0] === ids[ids.length - 1], s = paar(ids[0], ids[1]); const le = s.map((e) => (e >= 0 ? einheiten[e].l : null));
  const gr = Math.min(...le.map((l) => (l ? l.gr : Infinity))), g = isFinite(gr) ? gr : 300, px = g / PX;
  const A = zu ? Math.abs(ringA(ids.slice(0, -1).map((i) => XY[i]))) : 0;
  if (zu && s.some((e) => e < 0)) { const e = Math.max(...s); if (!groessteRing.has(e) || groessteRing.get(e) < A) groessteRing.set(e, A); }
  return { ids, zu, s, px, A };
});
/* Einheiten mit einer Landgrenze oder Küste aus mehreren Bögen brauchen keine Insel als Rest */
const mitBogen = new Set(); infos.forEach((b) => { if (!b.zu) b.s.forEach((e) => { if (e >= 0) mitBogen.add(e); }); });
let punkte0 = 0; const B = [];
infos.forEach((b) => {
  punkte0 += b.ids.length; const e = Math.max(...b.s), aussen = b.s.some((x) => x < 0);
  if (b.zu && aussen && b.A < Math.pow(ISL * b.px, 2) && !(groessteRing.get(e) === b.A && !mitBogen.has(e))) return; // winzige Insel
  const ids = visv(b.ids, Math.pow(TOL * b.px, 2) / 1.4, b.zu); if (b.zu && ids.length < 4) return;
  /* Schrittweite der Koordinaten: gut ein Viertel eines Bildpunkts */
  const grad = b.px / 111.2 / 2.2, stufe = grad >= 0.01 ? 0 : grad >= 0.004 ? 1 : grad >= 0.0015 ? 2 : grad >= 0.0005 ? 3 : 4;
  B.push({ ids, s: b.s, stufe, zu: b.zu });
});

/* ---------------------------------------------------------------- Ringe je Einheit und je Land */
const ringe = (liste) => { // liste: [Bogen, Richtung (1 vorwärts, −1 rückwärts)]
  const ab = new Map(), out = []; liste.forEach((x) => { const b = B[x[0]], s = x[1] > 0 ? b.ids[0] : b.ids[b.ids.length - 1]; if (!ab.has(s)) ab.set(s, []); ab.get(s).push(x); });
  const frei = new Set(liste);
  liste.forEach((x) => { if (!frei.has(x)) return; const r = [x]; frei.delete(x); const von = x[1] > 0 ? B[x[0]].ids[0] : B[x[0]].ids[B[x[0]].ids.length - 1]; let e = x[1] > 0 ? B[x[0]].ids[B[x[0]].ids.length - 1] : B[x[0]].ids[0];
    while (e !== von) { const n = (ab.get(e) || []).find((y) => frei.has(y)); if (!n) { r.offen = true; break; } frei.delete(n); r.push(n); const b = B[n[0]]; e = n[1] > 0 ? b.ids[b.ids.length - 1] : b.ids[0]; }
    if (!r.offen) out.push(r.map((y) => (y[1] > 0 ? y[0] : ~y[0]))); else { offen++; const q = B[r[0][0]].s.map((e) => (e >= 0 ? (einheiten[e].l ? einheiten[e].l.de : 'neutral') + '/' + einheiten[e].de : '–')).join(' | '); offenBei.push(q + ' ' + r.length); } });
  return out;
};
let offen = 0; const offenBei = [];
const jeE = einheiten.map(() => []); B.forEach((b, i) => { if (b.s[0] >= 0) jeE[b.s[0]].push([i, 1]); if (b.s[1] >= 0) jeE[b.s[1]].push([i, -1]); });
einheiten.forEach((e, i) => { e.ringe = ringe(jeE[i]); });
const jeL = new Map(); B.forEach((b, i) => { const l = b.s.map((e) => (e >= 0 ? einheiten[e].l : null)); if (l[0] === l[1]) return; [[l[0], 1], [l[1], -1]].forEach(([k, d]) => { if (!k) return; if (!jeL.has(k)) jeL.set(k, []); jeL.get(k).push([i, d]); }); });

/* Antarktis: Naht am Pol und an der Datumsgrenze entfernen, eigener vereinfachter Ring (nicht Teil der Topologie) */
const aq = landVon.get('AQ'), aqR = [];
aq.P.forEach((p) => { const r = p[0].filter((z) => z[1] > -89.5 && Math.abs(z[0]) < 179.99); if (Math.abs(ringA(p[0])) < 2500 || r.length < 5) return; const ids = r.map((z) => pid(z[0], z[1])); const k = visv(ids, 900, true); if (k.length > 4) aqR.push(k); });
const aqB = aqR.map((ids) => { B.push({ ids: ids.concat(ids[0]), s: [-1, -1], stufe: 0, zu: true }); return [B.length - 1]; });

/* ---------------------------------------------------------------- Kodieren: Differenzen als Zahlenfolge in druckbaren Zeichen (5 Bit je Zeichen) */
const SCHRITT = [0.02, 0.008, 0.003, 0.001, 0.0002];
const zahl = (v) => { let u = v < 0 ? -v * 2 - 1 : v * 2, s = ''; while (u >= 32) { s += String.fromCharCode(63 + 32 + (u % 32)); u = Math.floor(u / 32); } return s + String.fromCharCode(63 + u); };
const sicher = (s) => s.replace(/\\/g, '!').replace(/`/g, '#'); // keine Zeichen, die im Programmtext stören
const bogenText = (b) => { const s = SCHRITT[b.stufe]; let x = 0, y = 0, t = String(b.stufe); b.ids.forEach((i) => { const a = Math.round(XY[i][0] / s), c = Math.round(XY[i][1] / s); t += zahl(a - x) + zahl(c - y); x = a; y = c; }); return sicher(t); };
const ringText = (R0) => { let v = 0; return R0.map((r) => sicher(r.map((i) => { const k = i < 0 ? ~i : i, d = k - v; v = k; return zahl(d) + (i < 0 ? '-' : '+'); }).join(''))).join(' '); };
/* Reihenfolge der Bögen nach Land, damit Verweise kurz bleiben */
const ord = B.map((b, i) => [Math.min(...b.s.map((e) => (e >= 0 ? e : 1e9))), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]), neu = []; ord.forEach((alt, n) => { neu[alt] = n; });
const um = (R0) => R0.map((r) => r.map((i) => (i < 0 ? ~neu[~i] : neu[i])));
const BO = ord.map((i) => B[i]);
const zeileL = land.filter((l) => l.iso).map((l) => {
  const eh = einheiten.filter((e) => e.l === l), R0 = l.iso === 'AQ' ? aqB : eh.length === 1 ? eh[0].ringe : ringe(jeL.get(l) || []);
  return [l.iso, l.iso3, l.de, l.en, l.kont, l.sub, Math.round(l.pop / 1000), l.popJ, l.bip, l.bipJ, Math.round(l.A), ringText(um(R0)), eh.length > 1 ? eh.map((e) => [e.code, e.de, e.en === e.de ? 0 : e.en, ringText(um(e.ringe))]) : 0];
});
const daten = { b: BO.map(bogenText).join(' '), l: zeileL, n: ringText(um(einheiten[einheiten.length - 1].ringe)) };
const kopf = `/* vizfoo · Geodaten: ${zeileL.length} Länder und Gebiete mit ${GSN(zeileL)} Regionen, Grenzen vereinfacht. Erzeugt mit tools/geodaten.js, nicht von Hand ändern.
   Quelle: Natural Earth (gemeinfrei), Länder in der Grenzfassung für Deutschland; Einwohner und Wirtschaftsleistung aus derselben Quelle (überwiegend 2019).
   Aufbau und Entpacken: 09-geo.js */
'use strict';
`;
function GSN(z) { return z.reduce((s, l) => s + (l[12] ? l[12].length : 0), 0); }
fs.writeFileSync(ZIEL, kopf + 'GS.GEODATEN = ' + JSON.stringify(daten) + ';\n');
const zlib = require('zlib'), t = fs.readFileSync(ZIEL);
console.log(`${zeileL.length} Länder, ${GSN(zeileL)} Regionen, ${BO.length} Bögen, Punkte ${punkte0} → ${BO.reduce((s, b) => s + b.ids.length, 0)}, offene Ringe ${offen}`);
console.log(`${Math.round(t.length / 1024)} kB, gepackt ${Math.round(zlib.gzipSync(t, { level: 9 }).length / 1024)} kB; ohne Land: ${ohneLand.join(', ')}`);
if (process.env.GEO_PRUEF) { // Flächen vergleichen
  console.log('Überlappung:', Array.from(doppelt).map((x) => x.join(' ')).join('; ')); console.log('offen:', offenBei.join('; '));
  const fl = (r) => ringA(r.flatMap((i) => { const p = B[i < 0 ? ~i : i].ids.map((q) => XY[q]); const w = i < 0 ? p.slice().reverse() : p; return w.slice(0, -1); }));
  land.filter((l) => l.iso && l.iso !== 'AQ').forEach((l) => { const eh = einheiten.filter((e) => e.l === l), s = eh.reduce((x, e) => x + e.ringe.reduce((y, r) => y + fl(r), 0), 0), g = (eh.length === 1 ? eh[0].ringe : ringe(jeL.get(l))).reduce((y, r) => y + fl(r), 0); if (Math.abs(s / l.A - 1) > 0.03 || Math.abs(g / l.A - 1) > 0.03) console.log(' ', l.de, 'Fläche', Math.round(l.A), 'Regionen', Math.round(s), 'Land', Math.round(g)); });
}
