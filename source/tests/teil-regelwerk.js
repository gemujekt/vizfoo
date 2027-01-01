// vizfoo · Teilprüfung Regelwerk und Buch (src/20a-annahme.js, 20b-regelwerk.js, 20c-buch.js), reine Rechnung ohne Browser
// Zufallsläufe mit unabhängigem Schiedsrichter (hilfen/zufall-gemeinsam.js), Gegenproben und benannte Einzelfälle.
// Aufruf: node tests/teil-regelwerk.js [--lang]   (--lang: zehnmal so viele Zufallsläufe)
const R = require('../src/20b-regelwerk.js'), B = require('../src/20c-buch.js'), Z = require('./hilfen/zufall-gemeinsam.js')(R, B);
const J = JSON.stringify, C = (x) => JSON.parse(J(x)), LANG = process.argv.includes('--lang') ? 10 : 1;
const erg = []; const ok = (name, gut, info) => { erg.push(!!gut); console.log((gut ? '  ok    ' : '  FEHLER') + '  ' + name + (info ? '  ·  ' + info : '')); };
const kurz = (s) => s.eingaben + ' Eingaben, ' + s.verloren + ' verloren, ' + s.falscherOrt + ' falscher Ort, ' + s.gemischt + ' gemischt, ' + s.doppelt + ' doppelt, ' + s.ungleich + ' ungleich' + (s.beispiele.length ? ' ' + J(s.beispiele[0]) : '');
const sauber = (s) => !s.verloren && !s.falscherOrt && !s.gemischt && !s.doppelt && !s.ungleich && !s.leereZeile;

/* ---------------------------------------------------------------- Zufall */
let s = Z.reihe(Z.runde(), 250 * LANG, 25, 9100000); ok('Runde: Zufallsläufe ohne Verlust', sauber(s), kurz(s));
s = Z.reihe(Z.runde(), 15 * LANG, 90, 9200000, 4); ok('Runde: lange Läufe ohne Verlust', sauber(s), kurz(s));
s = Z.reihe(Z.tausch(), 100 * LANG, 15, 9300000); ok('Dateien tauschen: Zufallsläufe ohne Verlust', sauber(s), kurz(s));
s = Z.reihe(Z.tausch(), 8 * LANG, 50, 9400000); ok('Dateien tauschen: lange Läufe ohne Verlust', sauber(s), kurz(s));
s = Z.reihe(Z.runde({ ohneRegeln: true }), 30, 25, 9500000); ok('Gegenprobe: ohne Regeln schlägt der Schiedsrichter an', s.verloren > 50, s.verloren + ' verloren');
s = Z.reihe(Z.tausch({ letzter: true }), 30, 15, 9600000); ok('Gegenprobe: „die letzte Datei gewinnt“ fällt auf', s.verloren > 50, s.verloren + ' verloren');

/* ---------------------------------------------------------------- Einzelfälle mit Dateien */
const datei = (buch) => J({ projekt: R.teilText(buch.S.p), buch: B.packen(buch) }), lies = (t) => { const d = JSON.parse(t); return B.lesen(d.buch, d.projekt); };
const tu = (buch, f, fn, art) => { const p = R.klon(buch.S.p), vor = buch.S; fn(p); const ops = C(R.ableiten(vor.p, p)), rueck = C(R.umkehren(vor.p, p, vor, ops)); B.anhaengen(buch, f, ops, art ? { art } : undefined); return rueck; };
const fall = (name, fn) => { try { const r = fn(); ok(name, r === true || (r && r.ok), r && r.info); } catch (e) { ok(name, false, e.stack.split('\n').slice(0, 3).join(' ')); } };
const roh = () => J({ projekt: Z.basis() });
const G = (b, id) => b.S.p.grafiken.find((g) => g.id === id);

fall('Dieselbe ältere Datei in zwei Fenstern: Tabellen bleiben ganz, Zahlen kommen zusammen', () => {
  const a = lies(roh()), b = lies(roh());
  tu(a, 'fa', (p) => { p.grafiken[0].daten.zeilen[0][1] = 'JANA'; }); tu(b, 'fb', (p) => { p.grafiken[0].daten.zeilen[1][1] = 'PAUL'; p.grafiken[1].daten.zeilen.pop(); });
  const r = B.vereinen(a, lies(datei(b))), z = G(r.buch, 'g1').daten.zeilen;
  return { ok: r.art === 'vereint' && z.length === 5 && z[0][1] === 'JANA' && z[1][1] === 'PAUL' && G(r.buch, 'g2').daten.zeilen.length === 4, info: r.art };
});
fall('Folie gelöscht, während jemand den Titel ändert: vollständig zurückzuholen, mit neuem Titel', () => {
  const a = lies(roh()), b = lies(datei(a));
  const rueck = tu(a, 'fa', (p) => { p.grafiken.splice(1, 1); }); tu(b, 'fb', (p) => { p.grafiken[1].titel = 'PAULS TITEL'; });
  const v = B.vereinen(a, lies(datei(b))).buch, k = v.S.korb.find((x) => x.id === 'g2'); if (!k || k.inhalt.daten.zeilen.length !== 5) return { ok: false, info: 'nicht vollständig im Korb' };
  B.anhaengen(v, 'fa', rueck, { art: 'r' });
  const g = G(v, 'g2'); return g && g.titel === 'PAULS TITEL' && g.daten.zeilen.length === 5 && !v.S.korb.length && v.S.p.grafiken[1].id === 'g2';
});
fall('Formwechsel mit neuer Tabelle, daneben eine neue Zeile: keine leere Zeile, die alte Form behält sie', () => {
  const a = lies(roh()), b = lies(datei(a));
  tu(a, 'fa', (p) => { const g = p.grafiken[0]; p.grafiken[0] = { ...C(g), modul: 'ring', felder: { r: 1 }, daten: { spalten: [{ k: 't', label: 'Teil' }, { k: 'w', label: 'Wert' }], zeilen: [['A', 1], ['B', 2]] } }; });
  tu(b, 'fb', (p) => { p.grafiken[0].daten.zeilen.push(['NEU', 7, 8, 9]); });
  const v = B.vereinen(a, lies(datei(b))).buch, k = v.S.korb.find((x) => x.umbau === 'g1');
  return G(v, 'g1').daten.zeilen.length === 2 && k && k.inhalt.daten.zeilen.some((z) => z[0] === 'NEU') && k.spaet === true;
});
fall('Alte Datei bringt Gelöschtes nicht zurück', () => { const a = lies(roh()), alt = datei(a); tu(a, 'fa', (p) => { p.grafiken.splice(0, 1); }); const v = B.vereinen(a, lies(alt)); return v.art === 'gleich' && !G(v.buch, 'g1'); });
fall('Zwei Fassungen eines Titels: beide erhalten, überall dieselbe gilt, Entscheidung wirkt nur auf Gesehenes', () => {
  const a = lies(roh()), b = lies(datei(a)), c = lies(datei(a));
  tu(a, 'fa', (p) => { p.grafiken[0].titel = 'JANA'; }); tu(b, 'fb', (p) => { p.grafiken[0].titel = 'PAUL'; }); tu(c, 'fc', (p) => { p.grafiken[0].titel = 'SEDA'; });
  let v = B.vereinen(a, lies(datei(b))).buch; const w = B.vereinen(b, lies(datei(a))).buch;
  if (R.textStand(v.S) !== R.textStand(w.S)) return { ok: false, info: 'ungleich' };
  const adr = Object.keys(v.S.fass)[0]; B.anhaengen(v, 'fa', R.entscheiden(v.S, adr, 0));
  v = B.vereinen(v, lies(datei(c))).buch;
  return { ok: J(v.S.fass).includes('SEDA') || G(v, 'g1').titel === 'SEDA', info: G(v, 'g1').titel + ' ' + J(v.S.fass) };
});
fall('Rückgängig nimmt die eigene zweite Fassung weg und lässt Fremdes stehen', () => {
  const a = lies(roh()), b = lies(datei(a)); tu(b, 'fb', (p) => { p.grafiken[0].titel = 'PAUL'; }); const rueck = tu(a, 'fz', (p) => { p.grafiken[0].titel = 'JANA'; });
  const v = B.vereinen(a, lies(datei(b))).buch; B.anhaengen(v, 'fz', rueck, { art: 'r' });
  return G(v, 'g1').titel === 'PAUL' && !Object.keys(v.S.fass).length;
});
fall('Von Hand geänderte Datei: Unterschied wird nachgetragen, in zwei Fenstern gleich', () => {
  const a = lies(roh()); tu(a, 'fa', (p) => { p.grafiken[0].titel = 'EINS'; }); const d = JSON.parse(datei(a)); d.projekt.grafiken[0].titel = 'HAND'; d.projekt.grafiken[0].daten.zeilen.push(['H', 1, 2, 3]);
  const x = lies(J(d)), y = lies(J(d)); return x.herkunft === 'nachgetragen' && G(x, 'g1').titel === 'HAND' && R.textStand(x.S) === R.textStand(y.S) && B.vereinen(x, y).art === 'gleich';
});
fall('Ältere Fassung hat ohne Buch gespeichert: Abweichendes steht daneben, nichts gilt als gelöscht', () => {
  const a = lies(roh()); tu(a, 'fa', (p) => { p.grafiken[2].titel = 'JANA'; }); const d = JSON.parse(datei(a)); delete d.buch; d.projekt.grafiken[0].titel = 'ALT'; d.projekt.grafiken.splice(3, 1); d.projekt.grafiken.push({ ...C(d.projekt.grafiken[0]), id: 'neu1', titel: 'Neue' });
  const r = B.vereinen(a, lies(J(d))); if (r.art !== 'vergleich') return { ok: false, info: r.art }; B.anhaengen(a, 'fa', r.ops);
  const f = a.S.korb.find((k) => k.fassung && k.von === 'g1'); return a.S.p.grafiken.length === 7 && G(a, 'neu1') && f && f.inhalt.titel === 'ALT' && G(a, 'g1').titel === 'Tg1';
});
fall('Andere Präsentation wird erkannt', () => { const a = lies(roh()), p = Z.basis(); p.grafiken.forEach((g) => { g.id = 'z' + g.id; }); return B.vereinen(a, lies(J({ projekt: p }))).art === 'fremd'; });
fall('Bereinigte Kopie: nichts von früher darin; bearbeitet zurück fügt sie sich ein, Notizen bleiben', () => {
  const a = lies(roh()); tu(a, 'fa', (p) => { p.grafiken[0].schritte[0].notiz = 'GEHEIM'; }); tu(a, 'fa', (p) => { p.grafiken[1].titel = 'FRUEHER'; }); tu(a, 'fa', (p) => { p.grafiken[1].titel = 'HEUTE'; }); tu(a, 'fa', (p) => { p.grafiken.splice(5, 1); });
  const k = B.uebergeben(a, (p) => p.grafiken.forEach((g) => (g.schritte || []).forEach((x) => { delete x.notiz; }))), t = datei(k);
  if (/GEHEIM|FRUEHER|"g6"/.test(t)) return { ok: false, info: 'Vorgeschichte enthalten' };
  const x = lies(t); tu(x, 'fx', (p) => { p.grafiken[1].titel = 'EXTERN'; p.grafiken.splice(2, 1); }); tu(a, 'fa', (p) => { p.grafiken[3].titel = 'INTERN'; });
  const r = B.vereinen(a, lies(datei(x))), v = r.buch;
  return { ok: r.art === 'vereint' && G(v, 'g2').titel === 'EXTERN' && !G(v, 'g3') && G(v, 'g4').titel === 'INTERN' && G(v, 'g1').schritte[0].notiz === 'GEHEIM' && !Object.keys(v.S.fass).length && !G(v, 'g6'), info: r.art + ' ' + J(v.S.p.grafiken.map((g) => g.id + ' ' + g.titel)) + J(v.S.fass) + J(G(v, 'g1').schritte[0]) };
});
fall('Runde und Datei: Ergebnis passt auf die Heimatdatei, jüngeres ersetzt älteres, Rückweg in die Runde ohne Doppel', () => {
  const heim = lies(roh()); tu(heim, 'fa', (p) => { p.grafiken[1].titel = 'VORHER'; });
  const k = B.uebergeben(heim), start = R.klon(k.S.p), marke = k.ueb, S = R.klonStand(k.S), runde = (f, n, fn) => { const p = R.klon(S.p); fn(p); R.anwenden(S, { f, n, wer: f, ops: C(R.ableiten(S.p, p)) }); };
  const alsBuch = (nr) => lies(datei(B.ausRunde({ id: k.id, ueb: marke, start, uhr: k.uhr, nr, S })));
  runde('x', 1, (p) => { p.grafiken[0].titel = 'EINS'; }); runde('y', 1, (p) => { p.grafiken.splice(5, 1); }); const frueh = alsBuch(2);
  runde('x', 2, (p) => { p.grafiken[0].titel = 'ZWEI'; p.grafiken[2].daten.zeilen.push(['N', 1, 2, 3]); }); const spaet = alsBuch(3);
  tu(heim, 'fa', (p) => { p.grafiken[3].titel = 'DAHEIM'; });
  let v = B.vereinen(heim, frueh); if (v.art !== 'vereint') return { ok: false, info: v.art }; v = B.vereinen(v.buch, spaet).buch;
  const gut = G(v, 'g1').titel === 'ZWEI' && G(v, 'g2').titel === 'VORHER' && G(v, 'g4').titel === 'DAHEIM' && !G(v, 'g6') && G(v, 'g3').daten.zeilen.length === 6 && !Object.keys(v.S.fass).length;
  tu(frueh, 'fm', (p) => { p.grafiken[4].titel = 'UNTERWEGS'; });
  let x = B.fuerRunde(frueh, S); R.anwenden(S, { f: 'x', n: 3, wer: 'x', ops: C(x.ops), auch: x.auch }); const einmal = R.textStand(S); x = B.fuerRunde(frueh, S);
  return { ok: gut && S.p.grafiken.find((g) => g.id === 'g5').titel === 'UNTERWEGS' && !x.anzahl && einmal === R.textStand(S), info: v.S.p.grafiken.map((g) => g.titel).join(',') + J(v.S.fass) };
});
fall('Interne Runde: Ergebnis passt auch auf die Datei, die vor der Runde zuletzt gespeichert wurde', () => {
  const heim = lies(roh()); tu(heim, 'fa', (p) => { p.grafiken[1].titel = 'VORHER'; }); const platte = datei(heim), vor = { ...heim.S.ges };
  const k = B.uebergeben(heim), S = R.klonStand(k.S), p = R.klon(S.p); p.grafiken[0].titel = 'RUNDE'; p.grafiken.splice(2, 1); R.anwenden(S, { f: 'x', n: 1, wer: 'x', ops: C(R.ableiten(S.p, p)) });
  const erg = lies(datei(B.ausRunde({ id: k.id, ueb: k.ueb, vor, start: R.klon(k.S.p), uhr: k.uhr, nr: 1, S }))), alt = lies(platte); tu(alt, 'fz', (q) => { q.grafiken[3].titel = 'DAHEIM'; });
  const v = B.vereinen(alt, erg), w = B.vereinen(erg, alt);
  return { ok: v.art === 'vereint' && w.art === 'vereint' && R.textStand(v.buch.S) === R.textStand(w.buch.S) && G(v.buch, 'g1').titel === 'RUNDE' && G(v.buch, 'g2').titel === 'VORHER' && !G(v.buch, 'g3') && G(v.buch, 'g4').titel === 'DAHEIM' && B.vereinen(v.buch, erg).art === 'gleich', info: v.art + ' ' + w.art };
});
fall('Falten: gefaltete und ungefaltete Datei passen zusammen', () => {
  const a = lies(roh()), b0 = datei(a); for (let i = 0; i < 40; i++) tu(a, 'fa', (p) => { p.grafiken[i % 3].titel = 'A' + i; }); const b = lies(b0); tu(b, 'fb', (p) => { p.grafiken[4].titel = 'PAUL'; }); B.falten(a, true);
  const v = B.vereinen(a, lies(datei(b))), w = B.vereinen(b, lies(datei(a))); return v.art === 'vereint' && a.pakete.length === 20 && R.textStand(v.buch.S) === R.textStand(w.buch.S) && G(v.buch, 'g5').titel === 'PAUL';
});

/* ---------------------------------------------------------------- Annahme */
const boese = {
  'Pfad mit __proto__': [['s', ['meta', '__proto__', 'x'], 1, '-']], 'Pfad außerhalb': [['s', ['versionen', 'x'], 1, '-']], 'Name constructor im Wert': [['s', ['grafiken', '#g1', 'felder', 'x'], JSON.parse('{"constructor":1}'), '-']],
  'Titel ist ein Objekt': [['s', ['grafiken', '#g1', 'titel'], { a: 1 }, '-']], 'Kennung ändern': [['s', ['grafiken', '#g1', 'id'], 'x', '="g1"']], 'Form entfernen': [['l', ['grafiken', '#g1', 'modul'], '-']],
  'Farbe mit HTML': [['e', ['meta', 'designs'], 'd1', null, { id: 'd1', theme: { c: { text: '"><b>' }, series: [] } }]], 'Farbe einzeln': [['s', ['meta', 'designs', '#d1', 'theme', 'c', 'text'], 'url(x)', '-']],
  'Grafiken ersetzen': [['s', ['grafiken'], [], '-']], 'Zeile ist Text': [['e', ['grafiken', '#g1', 'daten', 'zeilen'], 'z1', null, 'x']], 'unbekannte Art': [['q', ['grafiken'], 1]], 'keine Liste': 'x', 'Form mit Leerzeichen': [['u', ['grafiken', '#g1'], { id: 'g1', modul: 'a b' }, '-']]
};
fall('Annahme lehnt beschädigte und schädliche Pakete ab, der Stand bleibt unberührt', () => {
  const l = []; Object.keys(boese).forEach((n) => { const S = R.klonStand(lies(roh()).S), vor = R.text(R.packe(S.p)); R.anwenden(S, { f: 'x', n: 1, ops: boese[n] }); if (R.text(R.packe(S.p)) !== vor || S.korb.length || !R.Annahme.paket({ ops: boese[n] })) l.push(n); });
  return { ok: !l.length && ({}).x === undefined, info: l.join(', ') || Object.keys(boese).length + ' Fälle' };
});
fall('Annahme lehnt kaputte Stände ab', () => { const S = () => C(R.packeStand(lies(roh()).S)); const a = S(); a.p.grafiken.$l[0].$o.modul = 5; const b = S(); b.korb = [{ pfad: ['grafiken'], id: 'x', inhalt: {} }]; const c = S(); c.ges = { x: 'y' }; return !R.Annahme.stand(S()) && !!R.Annahme.stand(a) && !!R.Annahme.stand(b) && !!R.Annahme.stand(c) && !!R.Annahme.stand({}); });

const f = erg.filter((x) => !x).length;
console.log(f ? '\n' + f + ' von ' + erg.length + ' Prüfungen fehlgeschlagen' : '\nAlle ' + erg.length + ' Prüfungen bestanden');
process.exit(f ? 1 : 0);
