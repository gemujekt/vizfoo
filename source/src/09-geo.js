/* vizfoo · Kartenkern: Länder, Regionen, Kontinente und Ländergruppen als Flächen
   GS.GEO.gebiet(text)            Gebiet aus freier Eingabe: Welt, Kontinent, Teilregion, Gruppe (EU, DACH …) oder Land (Name deutsch/englisch, ISO-Kürzel)
   GS.GEO.karte(gebiet, box)      flächentreue Karte in der Box: Flächen der Mitglieder (Länder, bei einem Land seine Regionen), Umgebung, Nebenkarten
   GS.GEO.finder(gebiet)          Name oder Kürzel → Land oder Region, mit Vorschlag bei Tippfehlern
   GS.GEO.umriss(gebiet), GS.GEO.globus(gebiet, …)   Silhouette und kleine Weltkugel zur Lage
   Die Geodaten (GS.GEODATEN, 09b-geo-daten.js) werden erst beim ersten Zugriff entpackt, einzelne Grenzlinien erst, wenn eine Karte sie braucht.
   Projektionen sind durchweg flächentreu: Equal Earth für die Welt, Lamberts azimutale Projektion um die Mitte des Ausschnitts für alles andere. */
'use strict';

GS.GEO = (() => {
  const RAD = Math.PI / 180, ER = 6371.0088, G = {};
  const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' und ').replace(/[^a-z0-9]+/g, ' ').trim();
  const nm = (o) => (o ? (GS.inhalt === 'en' ? o.en : o.de) : '');
  G.name = nm; G.norm = norm;

  /* ================================================================ Entpacken */
  let D = null;
  const SCHRITT = [0.02, 0.008, 0.003, 0.001, 0.0002];
  const zeichen = (s, i) => { const c = s.charCodeAt(i); return (c === 33 ? 92 : c === 35 ? 96 : c) - 63; };
  /* Zahlenfolge ab Stelle i: 5 Bit je Zeichen, Vorzeichen im letzten Bit */
  const zahlAb = (s, i) => { let u = 0, f = 1, v = zeichen(s, i++); while (v >= 32) { u += (v - 32) * f; f *= 32; v = zeichen(s, i++); } u += v * f; return [u % 2 ? -(u + 1) / 2 : u / 2, i]; };
  const bogen = (i) => {
    if (typeof D.b[i] !== 'string') return D.b[i];
    const s = D.b[i], st = SCHRITT[+s[0]], o = []; let k = 1, x = 0, y = 0, v;
    while (k < s.length) { [v, k] = zahlAb(s, k); x += v; [v, k] = zahlAb(s, k); y += v; o.push([x * st, y * st]); }
    /* lange gerade Stücke unterteilen, damit sie in der Projektion der Krümmung folgen */
    const p = [o[0]]; for (let j = 1; j < o.length; j++) { const a = o[j - 1], b = o[j], n = Math.abs(b[0] - a[0]) > 180 ? 1 : Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 2.5); for (let q = 1; q <= n; q++) p.push(q === n ? b : [a[0] + (b[0] - a[0]) * q / n, a[1] + (b[1] - a[1]) * q / n]); }
    return (D.b[i] = p);
  };
  const ringListe = (t) => { let w = 0; return (t ? t.split(' ') : []).map((s) => { const o = []; let k = 0, v; while (k < s.length) { [v, k] = zahlAb(s, k); w += v; o.push(s[k++] === '-' ? ~w : w); } return o; }); };
  const laden = () => {
    if (D) return D; const q = GS.GEODATEN;
    D = { b: q.b.split(' '), neutral: ringListe(q.n), L: [], iso: new Map() };
    q.l.forEach((z) => {
      const l = { art: 'land', id: z[0], iso: z[0], iso3: z[1], de: z[2], en: z[3], kont: z[4], sub: z[5], pop: z[6] * 1000, popJ: z[7], bip: z[8], bipJ: z[9], km2: z[10], ringe: ringListe(z[11]), regionen: null };
      const doppelt = z[12] ? z[12].map((r) => r[0]) : [];
      if (z[12]) l.regionen = z[12].map((r, i) => ({ art: 'region', id: l.iso + '-' + (r[0] && doppelt.indexOf(r[0]) === i ? r[0] : 'r' + i), code: r[0], de: r[1], en: r[2] || r[1], land: l, _r: r[3], get ringe() { const v = ringListe(this._r); Object.defineProperty(this, 'ringe', { value: v }); return v; } }));
      D.L.push(l); D.iso.set(l.iso, l);
    });
    return D;
  };
  G.laender = () => laden().L; G.land = (iso) => laden().iso.get(iso);

  /* ================================================================ Gebiete */
  /* [Kennung, deutsch, englisch, weitere Namen]; Teilregionen nach der Gliederung der Vereinten Nationen */
  const KONT = [['AF', 'Afrika', 'Africa'], ['EU', 'Europa', 'Europe'], ['AS', 'Asien', 'Asia'], ['NA', 'Nordamerika', 'North America', 'Nord- und Mittelamerika'], ['SA', 'Südamerika', 'South America'], ['OC', 'Ozeanien', 'Oceania', 'Australien und Ozeanien'], ['AN', 'Antarktis', 'Antarctica']];
  const TEIL = [['eu-n', 'Nordeuropa', 'Northern Europe'], ['eu-w', 'Westeuropa', 'Western Europe'], ['eu-s', 'Südeuropa', 'Southern Europe'], ['eu-o', 'Osteuropa', 'Eastern Europe'],
    ['af-n', 'Nordafrika', 'Northern Africa'], ['af-w', 'Westafrika', 'Western Africa'], ['af-m', 'Zentralafrika', 'Middle Africa', 'Central Africa'], ['af-o', 'Ostafrika', 'Eastern Africa'], ['af-s', 'Südliches Afrika', 'Southern Africa'],
    ['as-w', 'Westasien', 'Western Asia', 'Vorderasien', 'Naher Osten', 'Middle East'], ['as-z', 'Zentralasien', 'Central Asia'], ['as-s', 'Südasien', 'Southern Asia', 'South Asia'], ['as-o', 'Ostasien', 'Eastern Asia', 'East Asia'], ['as-so', 'Südostasien', 'South-Eastern Asia', 'Southeast Asia'],
    ['am-k', 'Karibik', 'Caribbean'], ['am-m', 'Mittelamerika', 'Central America', 'Zentralamerika'], ['oz-a', 'Australien und Neuseeland', 'Australia and New Zealand'], ['oz-m', 'Melanesien', 'Melanesia'], ['oz-i', 'Mikronesische Inseln', 'Micronesian islands'], ['oz-p', 'Polynesien', 'Polynesia']];
  const GRUPPEN = [['eu', 'Europäische Union', 'European Union', 'BE BG CZ DK DE EE IE GR ES FR HR IT CY LV LT LU HU MT NL AT PL PT RO SI SK FI SE', 'EU', 'EU 27', 'EU27'],
    ['dach', 'DACH', 'DACH', 'DE AT CH', 'D A CH', 'Deutschland Österreich Schweiz'], ['benelux', 'Benelux', 'Benelux', 'BE NL LU'], ['norden', 'Nordische Länder', 'Nordic countries', 'DK SE NO FI IS', 'Skandinavien', 'Scandinavia'], ['baltikum', 'Baltikum', 'Baltic states', 'EE LV LT'],
    ['lateinamerika', 'Lateinamerika', 'Latin America', 'MX GT BZ HN SV NI CR PA CU DO HT PR CO VE EC PE BO BR PY UY AR CL GF'], ['subsahara', 'Subsahara-Afrika', 'Sub-Saharan Africa', '', 'Afrika südlich der Sahara'], ['asean', 'ASEAN', 'ASEAN', 'BN KH ID LA MY MM PH SG TH VN TL']];
  G.NAMEN = [['welt', 'Welt', 'World']].concat(KONT, TEIL, GRUPPEN); // [Kennung, deutsch, englisch], für das Wörterbuch
  /* Ausschnitte der Kontinente als Eckpunkte (Länge, Breite), die im Bild liegen; Mitte der Projektion */
  const AUS = {
    EU: { c: [13, 53], p: [[-23.5, 64], [-10, 37], [24, 34.8], [34.5, 35.2], [44, 41], [50, 52], [47, 66], [26, 71.2], [-10, 60]] },
    AF: { c: [18, 2], p: [[-17.6, 15], [-17, 21], [10, 37.4], [32, 31.6], [51.4, 11.5], [50.5, -15], [20, -34.9], [57.5, -20]] },
    AS: { c: [90, 32], p: [[26, 39], [35, 30], [45, 12.5], [80, 5.5], [95, -5], [115, -9], [130, -8.5], [141, -9], [145.5, 44], [135, 54], [70, 55.5], [50, 51]] },
    NA: { c: [-96, 46], p: [[-166, 60], [-157, 71.3], [-168, 65.6], [-62, 82], [-22, 71], [-12, 81], [-43, 60], [-53, 47], [-60, 14], [-79, 7.2], [-118, 28]] },
    SA: { c: [-60, -18], p: [[-81.4, -4.5], [-72, 12.5], [-60, 9], [-34.8, -7], [-68, -55.9], [-75.6, -50]] },
    OC: { c: [150, -22], p: [[113.2, -25], [131, -0.5], [142, -10.8], [160, 0], [178.5, -16], [178.6, -38], [167, -47.3], [146.5, -43.7], [115, -35]] },
    AN: { c: [0, -90], p: [[0, -64], [90, -64], [180, -64], [-90, -64], [-57, -62.5]] }
  };
  /* Länder, deren abgelegene Teile in Nebenkarten gehören */
  const NEBEN = { US: ['AK', 'HI'], NO: ['21', '22'], NZ: ['CIT'] };
  let GEB = null; const ALIAS = [['usa', 'US'], ['us', 'US'], ['vereinigte staaten von amerika', 'US'], ['united states of america', 'US'], ['america', 'US'], ['uk', 'GB'], ['grossbritannien', 'GB'], ['great britain', 'GB'], ['england und wales', ''], ['vae', 'AE'], ['uae', 'AE'], ['emirate', 'AE'], ['tuerkei', 'TR'], ['turkey', 'TR'], ['czech republic', 'CZ'], ['tschechische republik', 'CZ'], ['tschechei', 'CZ'],
    ['weissrussland', 'BY'], ['moldawien', 'MD'], ['republik moldau', 'MD'], ['holland', 'NL'], ['the netherlands', 'NL'], ['mazedonien', 'MK'], ['macedonia', 'MK'], ['burma', 'MM'], ['birma', 'MM'], ['swasiland', 'SZ'], ['swaziland', 'SZ'], ['cote d ivoire', 'CI'], ['cape verde', 'CV'], ['cabo verde', 'CV'], ['kapverden', 'CV'], ['demokratische republik kongo', 'CD'], ['kongo kinshasa', 'CD'], ['democratic republic of the congo', 'CD'], ['kongo brazzaville', 'CG'], ['republik kongo', 'CG'], ['republic of the congo', 'CG'],
    ['timor leste', 'TL'], ['east timor', 'TL'], ['south korea', 'KR'], ['korea', 'KR'], ['republik korea', 'KR'], ['north korea', 'KP'], ['russische foederation', 'RU'], ['russian federation', 'RU'], ['vatikan', 'VA'], ['holy see', 'VA'], ['republik china', 'TW'], ['volksrepublik china', 'CN'], ['hong kong', 'HK'], ['brunei darussalam', 'BN'], ['viet nam', 'VN'], ['kirgistan', 'KG'], ['kyrgyzstan', 'KG'], ['kirgisien', 'KG'], ['syria', 'SY'], ['the gambia', 'GM'], ['the bahamas', 'BS'], ['slovak republic', 'SK'], ['bosnien', 'BA'], ['bosnia', 'BA'], ['trinidad', 'TT'], ['falkland islands', 'FK'], ['greenland', 'GL'], ['palestinian territories', 'PS'], ['palaestinensische gebiete', 'PS']];
  const gebiete = () => {
    if (GEB) return GEB; laden(); GEB = { L: [], n: new Map() };
    const dazu = (g, namen) => { GEB.L.push(g); namen.concat([g.de, g.en]).forEach((s) => { const k = norm(s); if (k && !GEB.n.has(k)) GEB.n.set(k, g); }); };
    dazu({ id: 'welt', art: 'welt', de: 'Welt', en: 'World' }, ['Erde', 'global', 'weltweit', 'worldwide', 'Weltkarte', 'world map']);
    KONT.forEach((k) => dazu({ id: 'k-' + k[0], art: 'kontinent', kont: k[0], de: k[1], en: k[2] }, k.slice(3)));
    GRUPPEN.forEach((k) => dazu({ id: 'g-' + k[0], art: 'gruppe', isos: k[3] ? k[3].split(' ') : null, de: k[1], en: k[2] }, k.slice(4)));
    TEIL.forEach((k) => dazu({ id: 't-' + k[0], art: 'teil', sub: k[0], de: k[1], en: k[2] }, k.slice(3)));
    D.L.forEach((l) => dazu({ id: 'l-' + l.iso, art: 'land', land: l, de: l.de, en: l.en }, [l.iso3].concat(GEB.n.has(norm(l.iso)) ? [] : [l.iso])));
    ALIAS.forEach(([k, iso]) => { const l = iso && GEB.L.find((g) => g.land && g.land.iso === iso); if (l && !GEB.n.has(k)) GEB.n.set(k, l); });
    return GEB;
  };
  /* Gebiet aus Eingabe; unbekannt = null */
  G.gebiet = (s) => { if (s && typeof s === 'object') return s; const k = norm(s); return k ? gebiete().n.get(k) || null : gebiete().L[0]; };
  /* Vorschlagsliste für die Eingabe, erst große Gebiete, dann Länder nach Alphabet */
  G.vorschlaege = () => { const L = gebiete().L, a = L.filter((g) => g.art !== 'land').map(nm), b = L.filter((g) => g.art === 'land' && g.land.iso !== 'AQ').map(nm).sort((x, y) => x.localeCompare(y, GS.inhalt)); return a.concat(b); };
  const mitglieder = (g) => {
    const L = laden().L;
    if (g.art === 'welt') return L.filter((l) => l.iso !== 'AQ');
    if (g.art === 'kontinent') return L.filter((l) => l.kont === g.kont || (g.kont === 'EU' && l.iso === 'CY'));
    if (g.art === 'teil') return L.filter((l) => l.sub === g.sub);
    if (g.id === 'g-subsahara') return L.filter((l) => l.kont === 'AF' && l.sub !== 'af-n' || l.iso === 'SD');
    if (g.art === 'gruppe') return g.isos.map((i) => D.iso.get(i)).filter(Boolean);
    return g.land.regionen || [g.land];
  };
  G.mitglieder = mitglieder;

  /* ================================================================ Namen finden */
  const abstand = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; let v = GS.range(b.length + 1); for (let i = 1; i <= a.length; i++) { const w = [i]; for (let j = 1; j <= b.length; j++) w[j] = Math.min(w[j - 1] + 1, v[j] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = w; } return v[b.length]; };
  G.finder = (g) => {
    const M = new Map(), alle = [], dazu = (o, namen) => { namen.forEach((s) => { const k = norm(s); if (k && !M.has(k)) { M.set(k, o); alle.push([k, o]); } }); };
    if (g.art === 'land' && g.land.regionen) g.land.regionen.forEach((r) => dazu(r, [r.de, r.en, r.code, g.land.iso + '-' + r.code].filter(Boolean)));
    else { D.L.forEach((l) => dazu(l, [l.iso, l.iso3, l.de, l.en])); ALIAS.forEach(([k, iso]) => { if (iso && D.iso.has(iso)) dazu(D.iso.get(iso), [k]); }); }
    const f = (s) => M.get(norm(s)) || null;
    f.vorschlag = (s) => { const k = norm(s); if (k.length < 4) return null; let b = null; alle.forEach(([q, o]) => { if (q.length < 4) return; const d = q.startsWith(k) ? 1 : abstand(k, q); if (d <= 2 && (!b || d < b[0])) b = [d, o]; }); return b && b[1]; };
    return f;
  };

  /* ================================================================ Projektion */
  const EE = [1.340264, -0.081106, 0.000893, 0.003796], L0 = 11; // Mittelmeridian 11° Ost: der Kartenrand liegt in der Beringstraße, kein Land wird zerschnitten
  const pWelt = (lon, lat) => { const l = (lon - L0) * RAD, t = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * RAD)), t2 = t * t, t6 = t2 * t2 * t2; return [ER * 2 * Math.sqrt(3) * l * Math.cos(t) / (3 * (9 * EE[3] * t6 * t2 + 7 * EE[2] * t6 + 3 * EE[1] * t2 + EE[0])), -ER * t * (EE[0] + EE[1] * t2 + t6 * (EE[2] + EE[3] * t2))]; };
  const pAzimut = (c) => { const s0 = Math.sin(c[1] * RAD), c0 = Math.cos(c[1] * RAD); const f = (lon, lat) => { const l = (lon - c[0]) * RAD, s = Math.sin(lat * RAD), k = Math.cos(lat * RAD), cl = Math.cos(l), q = 1 + s0 * s + c0 * k * cl, w = ER * Math.sqrt(2 / Math.max(1e-6, q)); return [w * k * Math.sin(l), -w * (c0 * s - s0 * k * cl)]; };
    f.nah = (lon, lat) => s0 * Math.sin(lat * RAD) + c0 * Math.cos(lat * RAD) * Math.cos((lon - c[0]) * RAD); return f; }; // Kosinus des Winkelabstands zur Mitte

  /* ================================================================ Hilfen für Ringe in Bildpunkten */
  const bb = (r) => { let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18; for (const p of r) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, x1, y1]; };
  const ringA = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };
  /* Douglas-Peucker mit festen Enden */
  const glatt = (p, tol) => {
    const n = p.length; if (n < 4) return p; const beh = new Uint8Array(n); beh[0] = beh[n - 1] = 1; const st = [];
    if (p[0][0] === p[n - 1][0] && p[0][1] === p[n - 1][1]) { let m = 1, d = -1; for (let i = 1; i < n - 1; i++) { const q = (p[i][0] - p[0][0]) ** 2 + (p[i][1] - p[0][1]) ** 2; if (q > d) { d = q; m = i; } } beh[m] = 1; st.push([0, m], [m, n - 1]); } else st.push([0, n - 1]);
    while (st.length) { const [a, b] = st.pop(); if (b - a < 2) continue; const ax = p[a][0], ay = p[a][1], dx = p[b][0] - ax, dy = p[b][1] - ay, l2 = dx * dx + dy * dy; let m = -1, d = tol * tol; for (let i = a + 1; i < b; i++) { let t = l2 ? ((p[i][0] - ax) * dx + (p[i][1] - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const q = (p[i][0] - ax - t * dx) ** 2 + (p[i][1] - ay - t * dy) ** 2; if (q > d) { d = q; m = i; } } if (m > 0) { beh[m] = 1; st.push([a, m], [m, b]); } }
    return p.filter((_, i) => beh[i]);
  };
  /* Ring am Rechteck abschneiden (Sutherland-Hodgman) */
  const schneiden = (r, b) => {
    const k = bb(r); if (k[0] >= b.x && k[1] >= b.y && k[2] <= b.x + b.w && k[3] <= b.y + b.h) return r; if (k[2] < b.x || k[3] < b.y || k[0] > b.x + b.w || k[1] > b.y + b.h) return [];
    const kante = (p, inn, sch) => { const o = []; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], c = p[i], ia = inn(a), ic = inn(c); if (ia !== ic) o.push(sch(a, c)); if (ic) o.push(c); } return o; };
    const vx = (x) => (a, c) => [x, a[1] + (c[1] - a[1]) * (x - a[0]) / (c[0] - a[0])], vy = (y) => (a, c) => [a[0] + (c[0] - a[0]) * (y - a[1]) / (c[1] - a[1]), y];
    let p = kante(r, (q) => q[0] >= b.x, vx(b.x)); p = kante(p, (q) => q[0] <= b.x + b.w, vx(b.x + b.w)); p = kante(p, (q) => q[1] >= b.y, vy(b.y)); return kante(p, (q) => q[1] <= b.y + b.h, vy(b.y + b.h));
  };
  /* Mittelpunkt des größten Kreises im Ring (für Beschriftungen) */
  const mitte = (ringe) => {
    const r = ringe[0], b = bb(r), w = b[2] - b[0], h = b[3] - b[1]; if (!(w > 0 && h > 0)) return { x: b[0], y: b[1], r: 0 };
    const dist = (x, y) => { let inn = false, d = Infinity; for (const g of ringe) for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const a = g[i], c = g[j]; if ((a[1] > y) !== (c[1] > y) && x < (c[0] - a[0]) * (y - a[1]) / (c[1] - a[1]) + a[0]) inn = !inn; const dx = c[0] - a[0], dy = c[1] - a[1], l2 = dx * dx + dy * dy; let t = l2 ? ((x - a[0]) * dx + (y - a[1]) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const q = (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2; if (q < d) d = q; } return (inn ? 1 : -1) * Math.sqrt(d); };
    let best = { x: b[0] + w / 2, y: b[1] + h / 2, r: dist(b[0] + w / 2, b[1] + h / 2) }, s = Math.min(w, h) / 4, Q = []; const zelle = (x, y, q) => { const d = dist(x, y); if (d > best.r) best = { x, y, r: d }; Q.push({ x, y, q, m: d + q * Math.SQRT2 }); };
    s = Math.max(s, Math.max(w, h) / 24); for (let x = b[0]; x < b[2]; x += s) for (let y = b[1]; y < b[3]; y += s) zelle(x + s / 2, y + s / 2, s / 2);
    for (let n = 0; n < 400 && Q.length; n++) { let m = 0; for (let i = 1; i < Q.length; i++) if (Q[i].m > Q[m].m) m = i; const c = Q[m]; Q[m] = Q[Q.length - 1]; Q.pop(); if (c.m - best.r < 0.8) break; const q = c.q / 2; zelle(c.x - q, c.y - q, q); zelle(c.x + q, c.y - q, q); zelle(c.x - q, c.y + q, q); zelle(c.x + q, c.y + q, q); }
    return { x: best.x, y: best.y, r: Math.max(0, best.r) };
  };
  const rund = (v) => Math.round(v * 10) / 10;
  const segs = (ringe) => { const o = []; ringe.forEach((r) => { r.forEach((p, i) => o.push([i ? 'L' : 'M', rund(p[0]), rund(p[1])])); o.push(['Z']); }); return o; };
  const vereinigt = (B, C) => [Math.min(B[0], C[0]), Math.min(B[1], C[1]), Math.max(B[2], C[2]), Math.max(B[3], C[3])];
  const ringLL = (r) => { const o = []; r.forEach((i) => { const p = bogen(i < 0 ? ~i : i), n = p.length; if (i < 0) for (let k = n - 1; k > 0; k--) o.push(p[k]); else for (let k = 0; k < n - 1; k++) o.push(p[k]); }); return o; };

  const gross = (r) => (r._a == null ? (r._a = GS.sum(r.ringe.map((x) => { const p = ringLL(x); return Math.abs(ringA(p)) * Math.cos(p[0][1] * RAD); }))) : r._a);
  /* Hauptteil eines Landes: größte Fläche und alles, was im Verhältnis zur Größe nah genug liegt; Rest kommt in Nebenkarten */
  const haupt = (l) => {
    if (l._haupt) return l._haupt; const aus = NEBEN[l.iso] || [], mB = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], in_ = (m, b) => m[0] >= b[0] - 1e-6 && m[0] <= b[2] + 1e-6 && m[1] >= b[1] - 1e-6 && m[1] <= b[3] + 1e-6;
    const wegB = l.regionen ? l.regionen.filter((r) => aus.includes(r.code)).flatMap((r) => r.ringe.map((x) => bb(ringLL(x)))) : [];
    let g = null; const R = l.ringe.map((x) => { const p = ringLL(x), b = bb(p), a = Math.abs(ringA(p)) * Math.cos((b[1] + b[3]) / 2 * RAD) * 12364, o = { b, a, weg: wegB.some((w) => in_([b[0], b[1]], w) && in_([b[2], b[3]], w)) }; if (!o.weg && (!g || a > g.a)) g = o; return o; });
    const sum = GS.sum(R.map((o) => o.a)), k = Math.cos(mB(g.b)[1] * RAD), diag = (b) => Math.hypot((b[2] - b[0]) * k, b[3] - b[1]) * 111.2, luecke = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]) * k, Math.max(0, a[1] - b[3], b[1] - a[3])) * 111.2;
    /* Inselstaat ohne beherrschende Hauptinsel: größere Lücken gehören dazu */
    const insel = g.a / sum < 0.35 ? 9 * Math.sqrt(sum) : 0; let B = g.b.slice(); g.drin = true;
    for (let neu = true; neu;) { neu = false; R.forEach((o) => { if (o.drin || o.weg) return; const s = o.a / g.a, f = s >= 0.15 ? 1.5 : s >= 0.03 ? 0.8 : 0.22; if (luecke(o.b, B) <= Math.max(f * diag(B), insel)) { o.drin = true; neu = true; B = vereinigt(B, o.b); } }); }
    const draussen = l.regionen ? l.regionen.filter((r) => aus.includes(r.code) || (r.ringe.length && !r.ringe.some((x) => in_(mB(bb(ringLL(x))), B)))).filter((r) => !/^X\d\d~$/.test(r.code)) : []; // unbewohnte Außeninseln (X..~) bleiben weg
    return (l._haupt = { b: B, draussen });
  };

  /* ================================================================ Karte */
  const cache = new Map();
  /* opt: { regionen (bei Gruppen: nein), rand, kontext, tol } → { P, F, kontext, neben, box, kmPx } */
  G.karte = (g, box, opt) => {
    opt = opt || {}; laden(); const key = [g.id, box.x, box.y, box.w, box.h, JSON.stringify(opt), GS.inhalt].map((v) => (typeof v === 'number' ? Math.round(v * 10) : v)).join('|');
    if (cache.has(key)) return cache.get(key); if (cache.size > 40) cache.delete(cache.keys().next().value);
    const M = mitglieder(g), welt = g.art === 'welt', nurLand = g.art === 'land', rand = opt.rand == null ? 6 : opt.rand;
    /* Ausschnitt */
    let c, pkt; const eck = (b) => { const o = []; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) o.push([b[0] + (b[2] - b[0]) * i / 6, b[1] + (b[3] - b[1]) * j / 6]); return o; };
    let draussen = [], pr, B0 = [1e18, 1e18, -1e18, -1e18];
    const nimm = (ringe) => ringe.forEach((r) => { B0 = vereinigt(B0, bb(ringLL(r).map((p) => pr(p[0], p[1])))); });
    if (welt) { pr = pWelt; M.forEach((l) => { if (l.km2 > 3000) nimm(l.ringe.slice(0, 60)); }); }
    else if (g.art === 'kontinent') { pr = pAzimut(AUS[g.kont].c); AUS[g.kont].p.forEach((p) => { const q = pr(p[0], p[1]); B0 = vereinigt(B0, [q[0], q[1], q[0], q[1]]); }); }
    else {
      const laender = nurLand ? [g.land] : M, H = laender.map(haupt); if (nurLand) draussen = opt.neben === false ? [] : H[0].draussen;
      let b = H[0].b; H.forEach((h) => { b = vereinigt(b, h.b); }); c = g.land && g.land.iso === 'AQ' ? [0, -90] : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; pr = pAzimut(c);
      if (c[1] === -90) AUS.AN.p.forEach((p) => { const q = pr(p[0], p[1]); B0 = vereinigt(B0, [q[0], q[1], q[0], q[1]]); });
      else laender.forEach((l, i) => { const h = H[i].b; l.ringe.forEach((r) => { const p = ringLL(r), k = bb(p); if (k[0] >= h[0] - 1e-6 && k[2] <= h[2] + 1e-6 && k[1] >= h[1] - 1e-6 && k[3] <= h[3] + 1e-6) B0 = vereinigt(B0, bb(p.map((q) => pr(q[0], q[1])))); }); });
    }
    const bw = B0[2] - B0[0], bh = B0[3] - B0[1];
    /* Nebenkarten: unten in einer Reihe oder links in einer Spalte, je nachdem, was der Hauptkarte mehr Platz lässt */
    const NW = Math.round(GS.clamp(box.w * 0.15, 80, 176)), NH = Math.round(NW * 0.77), nN = Math.min(5, draussen.length, Math.max(1, Math.floor(box.w / (NW + 12)))); draussen = draussen.slice().sort((a, b) => gross(b) - gross(a)).slice(0, nN);
    let kart = { x: box.x, y: box.y, w: box.w, h: box.h }, plaetze = [];
    if (nN) {
      const unten = { x: box.x, y: box.y, w: box.w, h: box.h - NH - 14 }, spalten = Math.ceil(nN * (NH + 12) / box.h), links = { x: box.x + spalten * (NW + 12), y: box.y, w: box.w - spalten * (NW + 12), h: box.h }, s = (k) => Math.min((k.w - 2 * rand) / bw, (k.h - 2 * rand) / bh), je = Math.floor(box.h / (NH + 12));
      if (s(links) > s(unten) && links.w > 200) { kart = links; plaetze = GS.range(nN).map((i) => ({ x: box.x + Math.floor(i / je) * (NW + 12), y: box.y + box.h - (Math.min(nN - Math.floor(i / je) * je, je) - (i % je)) * (NH + 12) + 12, w: NW, h: NH })); }
      else { kart = unten; plaetze = GS.range(nN).map((i) => ({ x: box.x + i * (NW + 12), y: box.y + box.h - NH, w: NW, h: NH })); }
    }
    const mass = (k, b) => { const s = Math.min((k.w - 2 * rand) / Math.max(1e-9, b[2] - b[0]), (k.h - 2 * rand) / Math.max(1e-9, b[3] - b[1])); return { s, ox: k.x + k.w / 2 - (b[0] + b[2]) / 2 * s, oy: k.y + k.h / 2 - (b[1] + b[3]) / 2 * s }; };
    const Q = mass(kart, B0), P = (lon, lat) => { const q = pr(lon, lat); return [Q.ox + q[0] * Q.s, Q.oy + q[1] * Q.s]; };
    /* Bögen projizieren und auf Bildpunktgenauigkeit vereinfachen; geteilte Grenzen bleiben deckungsgleich */
    const tol = opt.tol == null ? 0.55 : opt.tol, zeichner = (PP) => { const BC = new Map(); return (i) => { let v = BC.get(i); if (!v) { v = glatt(bogen(i).map((p) => PP(p[0], p[1])), tol); BC.set(i, v); } return v; }; };
    const zb = zeichner(P);
    const ringPx = (r, z) => { const o = []; r.forEach((i) => { const p = z(i < 0 ? ~i : i), n = p.length; if (i < 0) for (let k = n - 1; k > 0; k--) o.push(p[k]); else for (let k = 0; k < n - 1; k++) o.push(p[k]); }); return o; };
    const sichtbar = (r) => { if (!pr.nah) return true; let mx = -1, mn = 1; r.forEach((i) => { const p = bogen(i < 0 ? ~i : i); for (let k = 0; k < p.length; k += Math.max(1, p.length >> 3)) { const v = pr.nah(p[k][0], p[k][1]); if (v > mx) mx = v; if (v < mn) mn = v; } }); return mx > 0 && mn > -0.985; };
    const flaeche = (o, ringe, z, k) => {
      const aus = [], alle = []; ringe.forEach((r) => { if (z === zb && !sichtbar(r)) return; const p = schneiden(ringPx(r, z), k); if (p.length < 3) return; const b = bb(p), a = ringA(p); alle.push([p, a]); if (Math.max(b[2] - b[0], b[3] - b[1]) >= 1.6) aus.push([p, a]); });
      const L = aus.length ? aus : alle.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 1); if (!L.length) return null; L.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
      const vz = Math.sign(L[0][1]) || 1, loch = L.filter((x) => Math.sign(x[1]) === -vz).map((x) => x[0]), m = mitte([L[0][0]].concat(loch)), b = L.reduce((q, x) => vereinigt(q, bb(x[0])), [1e18, 1e18, -1e18, -1e18]);
      return { o, name: nm(o), segs: segs(L.map((x) => x[0])), x: m.x, y: m.y, r: m.r, bb: b, px2: Math.abs(GS.sum(L.map((x) => x[1]))), haupt: L[0][0], loch };
    };
    const F = [], drin = new Set(draussen); if (nurLand) M.forEach((o) => { if (/^X\d\d~$/.test(o.code || '') && !o.ringe.some((r) => { const k = bb(ringLL(r)), h = haupt(g.land).b; return k[0] >= h[0] && k[2] <= h[2] && k[1] >= h[1] && k[3] <= h[3]; })) drin.add(o); }); M.forEach((o) => { if (drin.has(o)) return; const f = flaeche(o, o.ringe, zb, kart); if (f) F.push(f); });
    /* Umgebung: Nachbarländer als eine gemeinsame Fläche */
    const ib = [kart.x + kart.w / 2 - bw * Q.s * 0.56, kart.y + kart.h / 2 - bh * Q.s * 0.56, kart.x + kart.w / 2 + bw * Q.s * 0.56, kart.y + kart.h / 2 + bh * Q.s * 0.56], nah = (b) => b[0] < ib[2] && b[2] > ib[0] && b[1] < ib[3] && b[3] > ib[1]; // nur Flächen, die an den Ausschnitt heranreichen
    let kontext = []; if (opt.kontext !== false) { const S = new Set(nurLand ? [g.land] : M), R = []; const je = (id, R1) => { if (!R1.length) return; R1.sort((x, y) => Math.abs(ringA(y)) - Math.abs(ringA(x))); kontext.push({ id, segs: segs(R1) }); }; laden().L.forEach((l) => { if (S.has(l) || (l.iso === 'AQ' && c && c[1] !== -90) || welt) return; const R1 = []; l.ringe.forEach((r) => { if (!sichtbar(r)) return; const p = schneiden(ringPx(r, zb), kart); if (p.length > 2) { const b = bb(p); if (Math.max(b[2] - b[0], b[3] - b[1]) >= 2 && nah(b)) R1.push(p); } }); je(l.iso, R1); }); D.neutral.forEach((r) => { if (!sichtbar(r)) return; const p = schneiden(ringPx(r, zb), kart); if (p.length > 2) R.push(p); }); je('x', R); }
    const neben = draussen.map((o, i) => {
      const k = plaetze[i], fs = 24, inn = { x: k.x + 6, y: k.y + 6, w: k.w - 12, h: k.h - 12 - fs }; let b = null; o.ringe.forEach((r) => { const q = bb(ringLL(r)); b = b ? vereinigt(b, q) : q; });
      const p2 = pAzimut([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); let b2 = [1e18, 1e18, -1e18, -1e18]; o.ringe.forEach((r) => { b2 = vereinigt(b2, bb(ringLL(r).map((p) => p2(p[0], p[1])))); }); const q2 = mass(inn, b2), f = flaeche(o, o.ringe, zeichner((lon, lat) => { const q = p2(lon, lat); return [q2.ox + q[0] * q2.s, q2.oy + q[1] * q2.s]; }), inn);
      if (f) f.neben = k; return f;
    }).filter(Boolean);
    const erg = { g, box, kart, P, F: F.concat(neben), kontext, neben, kmPx: 1 / Q.s, innen: { x: kart.x + kart.w / 2 - bw * Q.s / 2, y: kart.y + kart.h / 2 - bh * Q.s / 2, w: bw * Q.s, h: bh * Q.s } };
    cache.set(key, erg); return erg;
  };

  /* Silhouette eines Gebiets in Kilometern um seine Mitte (nur Hauptteil): { ringe, b } */
  /* Länder zu einem Umriss verschmelzen: Grenzlinien, die zwei Flächen gemeinsam haben, laufen in Gegenrichtung und heben sich auf.
     Welche Bogenenden sich treffen, ergibt sich aus der Folge der Bögen in den Ringen, nicht aus gerundeten Koordinaten. */
  let KN = null;
  const knoten = () => {
    if (KN) return KN; const v = new Int32Array(D.b.length * 2); v.forEach((_, i) => { v[i] = i; }); const f = (i) => { while (v[i] !== i) { v[i] = v[v[i]]; i = v[i]; } return i; }, an = (s) => (s < 0 ? 2 * ~s + 1 : 2 * s), ab = (s) => (s < 0 ? 2 * ~s : 2 * s + 1);
    const nimm = (r) => r.forEach((s, i) => { const a = f(ab(s)), b = f(an(r[(i + 1) % r.length])); if (a !== b) v[a] = b; });
    D.L.forEach((l) => l.ringe.forEach(nimm)); D.iso.get('RU').regionen.forEach((x) => x.ringe.forEach(nimm)); D.neutral.forEach(nimm);
    return (KN = { an: (s) => f(an(s)), ab: (s) => f(ab(s)) });
  };
  const verschmelzen = (ringe) => {
    const S = new Set(); ringe.forEach((r) => r.forEach((s) => { if (S.has(~s)) S.delete(~s); else S.add(s); })); const K = knoten(), von = new Map(), out = []; S.forEach((s) => { const k = K.an(s); if (!von.has(k)) von.set(k, []); von.get(k).push(s); });
    Array.from(S).forEach((s) => { if (!S.has(s)) return; S.delete(s); const r = [s], a = K.an(s); let e = K.ab(s); while (e !== a) { const n = (von.get(e) || []).find((x) => S.has(x)); if (n === undefined) return; S.delete(n); r.push(n); e = K.ab(n); } out.push(r); });
    return out;
  };
  /* Regionen Russlands östlich des Uralkamms, für Umrisse mit der üblichen Grenze zwischen Europa und Asien */
  const OSTRU = new Set('AL TY ZAB AMU BU YEV KHA PRI TYU KGN OMS NVS CHE ALT MAG SAK CHU YAN SA KYA KAM SVE KHM TOM KEM IRK KK'.split(' '));
  G.umriss = (g, ural) => {
    if (ural && !/^k-(EU|AS)$/.test(g.id)) ural = false; const merk = ural ? '_uu' : '_um'; if (g[merk]) return g[merk]; laden(); const kont = g.art === 'kontinent', welt = g.art === 'welt';
    let laender = g.art === 'land' ? [g.land] : mitglieder(g), b = null;
    if (ural) { const ru = D.iso.get('RU'), ost = g.kont === 'AS', teil = ru.regionen.filter((r) => OSTRU.has(r.code) === ost), ringe = teil.flatMap((r) => r.ringe); laender = laender.filter((l) => l !== ru).concat([{ iso: 'RU', km2: 1e6, ringe, _haupt: { b: ringe.map((r) => bb(ringLL(r))).reduce(vereinigt), draussen: [] } }]); }
    const H = laender.map((l) => haupt(l)); H.forEach((h, i) => { if (!kont || laender[i].km2 > 200000) b = b ? vereinigt(b, h.b) : h.b; });
    const pr = welt ? pWelt : pAzimut(kont ? (g.kont === 'EU' ? (ural ? [22, 54] : [60, 60]) : ural ? [92, 42] : AUS[g.kont].c) : [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); const R = [], nah = []; let B0 = [1e18, 1e18, -1e18, -1e18];
    laender.forEach((l, i) => { const h = H[i].b; l.ringe.forEach((r) => { const k = bb(ringLL(r)); if (l.iso !== 'AQ' && (k[0] < h[0] - 1e-6 || k[2] > h[2] + 1e-6 || k[1] < h[1] - 1e-6 || k[3] > h[3] + 1e-6)) return; nah.push(r); }); });
    (laender.length > 1 ? verschmelzen(nah) : nah).forEach((r) => { const q = ringLL(r).map((z) => pr(z[0], z[1])); R.push(q); if (Math.abs(ringA(q)) > (kont ? 3000 : 0)) B0 = vereinigt(B0, bb(q)); });
    R.sort((x, y) => Math.abs(ringA(y)) - Math.abs(ringA(x)));
    const pu = 0.01 * (B0[2] - B0[0]); return (g[merk] = { ringe: R.filter((q) => { const k = bb(q); return k[0] >= B0[0] - pu && k[2] <= B0[2] + pu && k[1] >= B0[1] - pu && k[3] <= B0[3] + pu; }), b: B0 });
  };
  /* Silhouette in eine Box zeichnen; s = Bildpunkte je Kilometer (ohne Angabe: füllend) */
  G.umrissSegs = (g, box, s, ural) => { const u = G.umriss(g, ural), b = u.b; s = s || Math.min(box.w / (b[2] - b[0]), box.h / (b[3] - b[1])); const ox = box.x + box.w / 2 - (b[0] + b[2]) / 2 * s, oy = box.y + box.h / 2 - (b[1] + b[3]) / 2 * s; const R = []; u.ringe.forEach((r) => { const p = glatt(r.map((q) => [ox + q[0] * s, oy + q[1] * s]).concat([[ox + r[0][0] * s, oy + r[0][1] * s]]), 0.5).slice(0, -1); if (p.length < 3) return; const k = bb(p); if (Math.max(k[2] - k[0], k[3] - k[1]) >= 1.4 || u.ringe.length < 3) R.push(p); }); return { segs: segs(R), s }; };

  /* Kleine Weltkugel (orthografisch) um das Gebiet: Landflächen, hervorgehobenes Gebiet, Lagepunkt */
  G.globus = (g, cx, cy, r) => {
    laden(); const u = g.art === 'land' ? haupt(g.land).b : null, m = u ? [(u[0] + u[2]) / 2, (u[1] + u[3]) / 2] : g.kont ? AUS[g.kont].c : [11, 25], c = [m[0], GS.clamp(m[1], -50, 50)];
    const s0 = Math.sin(c[1] * RAD), c0 = Math.cos(c[1] * RAD), P = (lon, lat) => { const l = (lon - c[0]) * RAD, s = Math.sin(lat * RAD), k = Math.cos(lat * RAD), x = k * Math.sin(l), y = c0 * s - s0 * k * Math.cos(l), t = s0 * s + c0 * k * Math.cos(l); if (t >= 0) return [cx + r * x, cy - r * y, true]; const n = Math.hypot(x, y) || 1; return [cx + r * x / n, cy - r * y / n, false]; };
    const mach = (L) => { const R = []; L.forEach((l) => l.ringe.forEach((q) => { const p = ringLL(q).map((z) => P(z[0], z[1])); if (!p.some((z) => z[2])) return; const k = glatt(p.concat([p[0]]), 0.5).slice(0, -1); if (k.length < 3) return; const b = bb(k); if (Math.max(b[2] - b[0], b[3] - b[1]) >= 2.5 || L.length === 1 && l === g.land) R.push(k); })); R.sort((x, y) => Math.abs(ringA(y)) - Math.abs(ringA(x))); return segs(R); };
    const S = g.art === 'land' ? [g.land] : mitglieder(g), drin = new Set(S); return { land: D.L.filter((l) => !drin.has(l)).map((l) => ({ id: l.iso, segs: mach([l]) })).filter((x) => x.segs.length), ziel: mach(S), p: P(m[0], m[1]) };
  };
  return G;
})();
