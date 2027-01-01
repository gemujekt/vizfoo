/* vizfoo · Module: Netze und Lagen (2)
   Beziehungsnetz mit Gruppen und Brücken (Gruppen nach Louvain, Zwischenzentralität nach Brandes, Schnittknoten nach Tarjan) und
   Werte je Region als Kreiskartogramm (Dorling). Beide Layouts rechnet d3-force deterministisch: eigener Pseudozufall mit Startwert,
   angehaltene Simulation, feste Zahl von Schritten; danach werden Überlappungen ausgeschlossen und das Bild eingepasst. */
'use strict';

(() => {
  const D = GS.D, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const txt = (v) => String(v == null ? '' : v).trim();
  const norm = (v) => txt(v).toLowerCase().replace(/\s+/g, ' ');
  /* Pseudozufall (mulberry32) mit festem Startwert */
  const zufall = (seed) => {
    let a = ((Math.round(+seed || 0) >>> 0) ^ 0x9E3779B9) >>> 0;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  /* Anteil (0 bis 1) als Prozent in der Inhaltssprache */
  const pz = (f, dec) => D.pz(f * 100, dec != null ? dec : (f > 0 && f < 0.1 ? 1 : 0));
  const pzS = (f, dec) => D.pz(f * 100, dec != null ? dec : (f !== 0 && Math.abs(f) < 0.1 ? 1 : 0), true);
  const ZW = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const zahlwort = (B, n) => (n >= 2 && n <= 12 ? B.t(ZW[n]) : GS.fmt(n));
  /* Aufzählung „a, b und c“ in der Inhaltssprache */
  const aufz = (B, a) => (a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' ' + B.t('und') + ' ' + a[a.length - 1]);
  /* Rechtecke und Kreise: Überlappung mit Abstand p */
  const trifft = (a, b, p) => a.x < b.x + b.w + p && a.x + a.w + p > b.x && a.y < b.y + b.h + p && a.y + a.h + p > b.y;
  const kreisTrifft = (c, b, p) => { const qx = GS.clamp(c.x, b.x, b.x + b.w), qy = GS.clamp(c.y, b.y, b.y + b.h); return Math.hypot(c.x - qx, c.y - qy) < c.r + p; };
  const innen = (b, A) => b.x >= A.x - 0.5 && b.y >= A.y - 0.5 && b.x + b.w <= A.x + A.w + 0.5 && b.y + b.h <= A.y + A.h + 0.5;
  /* Strecke schneidet Rechteck (Liang-Barsky) */
  const streckeTrifft = (x1, y1, x2, y2, b, p) => {
    let t0 = 0, t1 = 1; const dx = x2 - x1, dy = y2 - y1, P = [-dx, dx, -dy, dy], Qv = [x1 - (b.x - p), b.x + b.w + p - x1, y1 - (b.y - p), b.y + b.h + p - y1];
    for (let i = 0; i < 4; i++) { if (P[i] === 0) { if (Qv[i] < 0) return false; continue; } const r = Qv[i] / P[i]; if (P[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
    return true;
  };
  /* Kreise (x, y, r) ohne Überlappung: paarweise auseinanderschieben und in der Fläche halten, in fester Reihenfolge */
  const entflechten = (P, A, luecke, runden) => {
    const halten = (p) => { p.x = GS.clamp(p.x, A.x + p.r, Math.max(A.x + p.r, A.x + A.w - p.r)); p.y = GS.clamp(p.y, A.y + p.r, Math.max(A.y + p.r, A.y + A.h - p.r)); };
    P.forEach(halten);
    for (let it = 0; it < (runden || 80); it++) {
      let bewegt = false;
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], need = a.r + b.r + luecke; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= need - 0.01) continue;
        if (d < 1e-6) { dx = 1; dy = 0.5 * (((i * 7 + j * 3) % 5) - 2); d = Math.hypot(dx, dy); }
        const sch = (need - d) / 2 + 0.01, ux = dx / d, uy = dy / d;
        a.x -= ux * sch; a.y -= uy * sch; b.x += ux * sch; b.y += uy * sch; halten(a); halten(b); bewegt = true;
      }
      if (!bewegt) break;
    }
  };
  /* Kernsatz: Feld mit Rahmen in der Leitfarbe (kein Balken am Rand), große Zahl links, Satz rechts; y ist die Unterkante */
  const kernMass = (B, zahl, text, w) => {
    const big = B.fs(GS.FS.zahl), lab = B.fs('label'), zw = Math.ceil(GS.textW(zahl, big, 700, B.T)) + 4, tw = Math.max(160, w - zw - 74);
    return { big, lab, zw, tw, h: Math.ceil(Math.max(big * 1.3, B.mass(text, lab, 700, tw).h) + 30) };
  };
  const kernZahl = (B, x, yUnten, w, o) => {
    const M = kernMass(B, o.zahl, o.text, w), y = yUnten - M.h, base = { st: o.st, dim: false };
    B.rect(Object.assign({ id: 'kern:f', x, y, w, h: M.h, rx: 4, fill: 'panel2', stroke: 'primary', sw: 2, ord: o.ord, ef: 'einblenden' }, base));
    B.text(Object.assign({ id: 'kern:z', x: x + 26, y, w: M.zw, h: M.h, text: o.zahl, size: M.big, weight: 700, color: 'title', va: 'middle', maxLines: 1, ord: o.ord + 1, ef: o.zahlEl ? 'zaehlen' : 'einblenden', zahl: o.zahlEl, tip: o.tip }, base));
    B.text(Object.assign({ id: 'kern', x: x + 26 + M.zw + 22, y, w: M.tw, h: M.h, text: o.text, size: M.lab, weight: 700, color: 'text', va: 'middle', maxLines: 8, ord: o.ord + 2, ef: 'einblenden', dl: 0.15, tip: o.tip }, base));
    return M.h;
  };
  /* Bildunterschrift je Schritt */
  const unterschrift = (B, k, t) => { B.root.stepText = B.root.stepText || {}; if (t && !B.root.stepText[k]) B.root.stepText[k] = t; };
  /* Warnung mit Einzahl und Mehrzahl */
  const warnN = (B, n, eins, mehr, p) => B.warnung(n === 1 ? eins : mehr, Object.assign({ n }, p || {}));
  /* Raute als Zeichen (Schnittknoten) */
  const raute = (cx, cy, d) => [[cx, cy - d], [cx + d, cy], [cx, cy + d], [cx - d, cy]];

  /* ================================================================ 243 Beziehungsnetz mit Gruppen und Brücken */
  const NZ = {};
  const ART = { personen: ['Person', 'Personen'], teams: ['Team', 'Teams'], systeme: ['System', 'Systeme'], organisationen: ['Organisation', 'Organisationen'] };
  const MAX_K = 150, MAX_V = 2000;
  /* Louvain: Knoten wechseln in die Nachbargruppe mit dem größten Modularitätsgewinn, Gruppen werden zu Knoten verdichtet;
     am Ende Verfeinerung auf Knotenebene, bis kein einzelner Wechsel die Modularität mehr erhöht. Reihenfolge fest. */
  NZ.lokal = (N, nb, self, c, m2) => {
    const k = new Float64Array(N); for (let i = 0; i < N; i++) { let s = 2 * self[i]; nb[i].forEach((w) => { s += w; }); k[i] = s; }
    const tot = new Float64Array(N); for (let i = 0; i < N; i++) tot[c[i]] += k[i];
    let jemals = false;
    for (let lauf = 0; lauf < 60; lauf++) {
      let bewegt = false;
      for (let i = 0; i < N; i++) {
        const ci = c[i], wc = new Map(); nb[i].forEach((w, j) => { wc.set(c[j], (wc.get(c[j]) || 0) + w); });
        tot[ci] -= k[i];
        let best = ci, bg = (wc.get(ci) || 0) - tot[ci] * k[i] / m2;
        Array.from(wc.keys()).sort((a, b) => a - b).forEach((cj) => { if (cj === ci) return; const gn = wc.get(cj) - tot[cj] * k[i] / m2; if (gn > bg + 1e-10) { bg = gn; best = cj; } });
        c[i] = best; tot[best] += k[i]; if (best !== ci) bewegt = jemals = true;
      }
      if (!bewegt) break;
    }
    return jemals;
  };
  NZ.verdichte = (N, nb, self, c) => {
    const map = new Map(); for (let i = 0; i < N; i++) if (!map.has(c[i])) map.set(c[i], map.size);
    const M = map.size, nb2 = Array.from({ length: M }, () => new Map()), s2 = new Float64Array(M);
    for (let i = 0; i < N; i++) { const a = map.get(c[i]); s2[a] += self[i]; nb[i].forEach((w, j) => { const b = map.get(c[j]); if (a === b) { if (j > i) s2[a] += w; } else nb2[a].set(b, (nb2[a].get(b) || 0) + w); }); }
    return { M, nb2, s2, map };
  };
  NZ.louvain = (n, kanten) => {
    const nb0 = Array.from({ length: n }, () => new Map()), s0 = new Float64Array(n); let m2 = 0;
    kanten.forEach((e) => { nb0[e.a].set(e.b, (nb0[e.a].get(e.b) || 0) + e.w); nb0[e.b].set(e.a, (nb0[e.b].get(e.a) || 0) + e.w); m2 += 2 * e.w; });
    let part = GS.range(n); if (m2 <= 0) return part;
    for (let runde = 0; runde < 8; runde++) {
      const v = NZ.verdichte(n, nb0, s0, part); let zu = part.map((x) => v.map.get(x)), N = v.M, nb = v.nb2, self = v.s2;
      for (let ebene = 0; ebene < 30 && N > 1; ebene++) { const c = GS.range(N); if (!NZ.lokal(N, nb, self, c, m2)) break; const w = NZ.verdichte(N, nb, self, c); zu = zu.map((x) => w.map.get(c[x])); N = w.M; nb = w.nb2; self = w.s2; }
      part = zu; const bew = NZ.lokal(n, nb0, s0, part, m2), map = new Map(); part = part.map((x) => { if (!map.has(x)) map.set(x, map.size); return map.get(x); });
      if (!bew) break;
    }
    return part;
  };
  /* Modularität Q einer Einteilung (gewichtet) */
  NZ.modularitaet = (n, kanten, gr) => {
    let m = 0; kanten.forEach((e) => { m += e.w; }); if (!m) return 0;
    const k = new Float64Array(n), inn = new Map(), tot = new Map();
    kanten.forEach((e) => { k[e.a] += e.w; k[e.b] += e.w; if (gr[e.a] === gr[e.b]) inn.set(gr[e.a], (inn.get(gr[e.a]) || 0) + e.w); });
    for (let i = 0; i < n; i++) tot.set(gr[i], (tot.get(gr[i]) || 0) + k[i]);
    let q = 0; tot.forEach((t, c) => { q += (inn.get(c) || 0) / m - (t / (2 * m)) * (t / (2 * m)); }); return q;
  };
  /* kürzeste Wege ab s (Länge = 1 / Gewicht: starke Beziehung = nah), Anzahl gleich kurzer Wege; ohne: gesperrte Knoten */
  NZ.dijkstra = (n, adj, s, ohne) => {
    const d = new Float64Array(n).fill(Infinity), sig = new Float64Array(n), fertig = new Uint8Array(n), P = new Array(n), ord = [];
    d[s] = 0; sig[s] = 1; P[s] = [];
    for (;;) {
      let v = -1, dv = Infinity; for (let i = 0; i < n; i++) if (!fertig[i] && d[i] < dv) { dv = d[i]; v = i; }
      if (v < 0) break; fertig[v] = 1; ord.push(v);
      for (const [w, l] of adj[v]) {
        if (fertig[w] || (ohne && ohne[w])) continue;
        const nd = dv + l, eps = 1e-9 * Math.max(1, nd);
        if (nd < d[w] - eps) { d[w] = nd; sig[w] = sig[v]; P[w] = [v]; } else if (nd <= d[w] + eps) { sig[w] += sig[v]; P[w].push(v); }
      }
    }
    return { d, sig, P, ord };
  };
  /* Zwischenzentralität nach Brandes (ungerichtet, gewichtet) */
  NZ.brandes = (n, adj) => {
    const cb = new Float64Array(n);
    for (let s = 0; s < n; s++) {
      const { sig, P, ord } = NZ.dijkstra(n, adj, s, null), dl = new Float64Array(n);
      for (let i = ord.length - 1; i > 0; i--) { const w = ord[i]; P[w].forEach((v) => { dl[v] += sig[v] / sig[w] * (1 + dl[w]); }); cb[w] += dl[w]; }
    }
    return Array.from(cb, (x) => x / 2);
  };
  /* Schnittknoten (Artikulationspunkte) nach Tarjan */
  NZ.schnitt = (n, nb) => {
    const disc = new Int32Array(n).fill(-1), low = new Int32Array(n), ap = new Uint8Array(n); let t = 0;
    const dfs = (u, p) => {
      disc[u] = low[u] = t++; let kinder = 0;
      for (const v of nb[u]) {
        if (disc[v] < 0) { kinder++; dfs(v, u); low[u] = Math.min(low[u], low[v]); if (p >= 0 && low[v] >= disc[u]) ap[u] = 1; }
        else if (v !== p) low[u] = Math.min(low[u], disc[v]);
      }
      if (p < 0 && kinder > 1) ap[u] = 1;
    };
    for (let i = 0; i < n; i++) if (disc[i] < 0) dfs(i, -1);
    return ap;
  };
  /* Zusammenhangskomponenten, optional ohne einen Knoten */
  NZ.teile = (n, nb, ohne) => {
    const seen = new Uint8Array(n), out = [];
    for (let s = 0; s < n; s++) {
      if (seen[s] || s === ohne) continue;
      const q = [s]; seen[s] = 1; for (let k = 0; k < q.length; k++) nb[q[k]].forEach((v) => { if (!seen[v] && v !== ohne) { seen[v] = 1; q.push(v); } });
      out.push(q);
    }
    return out;
  };
  /* Tabelle und Knotenliste lesen: Kennung oder Bezeichnung, doppelte Paare zusammengefasst (ungerichtet) */
  NZ.lesen = (B) => {
    const K = [], idx = new Map(), roh = (B.g.felder && Array.isArray(B.g.felder.knoten)) ? B.g.felder.knoten : [];
    const neu = (id, name, vorg, li) => { const k = { i: K.length, id, name: name || id, vorg: vorg || '', li }; K.push(k); return k; };
    roh.forEach((x, li) => {
      if (!x || typeof x !== 'object') return; const id = txt(x.id) || txt(x.text); if (!id || idx.has(norm(id))) return;
      const k = neu(id, txt(x.text) || id, txt(x.gruppe), li); idx.set(norm(id), k); if (txt(x.text) && !idx.has(norm(x.text))) idx.set(norm(x.text), k);
    });
    const finde = (s) => { const nn = norm(s); if (idx.has(nn)) return idx.get(nn); const k = neu(txt(s), txt(s), '', -1); idx.set(nn, k); return k; };
    const paare = new Map(), z = { leer: 0, null: 0, selbst: 0, doppelt: 0 };
    B.zeilen().forEach((r) => {
      const a = txt(r.von), b = txt(r.nach); if (!a || !b) { z.leer++; return; }
      const w = GS.fehlt(r.gewicht) ? 1 : GS.num(r.gewicht); if (!(w > 0)) { z.null++; return; }
      const ka = finde(a), kb = finde(b); if (ka === kb) { z.selbst++; return; }
      const i = Math.min(ka.i, kb.i), j = Math.max(ka.i, kb.i), key = i + '|' + j;
      if (paare.has(key)) { paare.get(key).w += w; z.doppelt++; } else paare.set(key, { a: i, b: j, w, r });
    });
    if (z.leer) warnN(B, z.leer, 'Eine Zeile ohne „von“ oder „nach“ wird nicht berücksichtigt.', '{n} Zeilen ohne „von“ oder „nach“ werden nicht berücksichtigt.');
    if (z.null) warnN(B, z.null, 'Eine Verbindung ohne positives Gewicht (null, negativ oder keine Zahl) wird nicht gezeichnet.', '{n} Verbindungen ohne positives Gewicht (null, negativ oder keine Zahl) werden nicht gezeichnet.');
    if (z.selbst) warnN(B, z.selbst, 'Eine Verbindung eines Knotens mit sich selbst wird nicht gezeichnet.', '{n} Verbindungen eines Knotens mit sich selbst werden nicht gezeichnet.');
    if (z.doppelt) warnN(B, z.doppelt, 'Eine doppelte Verbindung wurde zusammengefasst, ihre Gewichte addiert.', '{n} doppelte Verbindungen wurden zusammengefasst, ihre Gewichte addiert.');
    let L = Array.from(paare.values()), Kn = K;
    /* Obergrenzen: die stärksten Knoten und Verbindungen bleiben */
    if (K.length > MAX_K) {
      const st = new Float64Array(K.length); L.forEach((e) => { st[e.a] += e.w; st[e.b] += e.w; });
      const behalte = new Set(K.map((k) => k.i).sort((a, b) => st[b] - st[a] || a - b).slice(0, MAX_K));
      B.warnung('Gezeigt werden die {m} stärksten von {n} Knoten.', { m: MAX_K, n: K.length });
      Kn = K.filter((k) => behalte.has(k.i)); L = L.filter((e) => behalte.has(e.a) && behalte.has(e.b));
    }
    if (L.length > MAX_V) { B.warnung('Gezeigt werden die {m} stärksten von {n} Verbindungen.', { m: MAX_V, n: L.length }); L = L.slice().sort((p, q) => q.w - p.w).slice(0, MAX_V); }
    const neuI = new Map(Kn.map((k, i) => [k.i, i]));
    Kn = Kn.map((k, i) => Object.assign({}, k, { i }));
    L = L.map((e) => ({ a: neuI.get(e.a), b: neuI.get(e.b), w: e.w, r: e.r }));
    return { K: Kn, L };
  };

  GS.modul({
    key: 'netzwerk', gruppe: 'struktur', name: 'Beziehungsnetz mit Gruppen und Brücken (Netzwerkanalyse)', symbol: 'netz', schraegErlaubt: true,
    kurz: 'Wer mit wem zusammenarbeitet: ungerichtete, gewichtete Beziehungen als frei angeordnetes Netz aus Kreisen (Kraftlayout), ohne Ebenen und ohne Richtung. Die Analyse findet selbst Gruppen (Louvain), Brücken mit hoher Zwischenzentralität und Schnittknoten, deren Ausfall das Netz zerteilt; daneben die wichtigsten Verbinder als Rangliste.',
    daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'gewicht', label: 'Gewicht', typ: 'zahl' }] },
    felder: [
      { k: 'gruppen', typ: 'auswahl', label: 'Gruppen', std: 'auto', opt: [['auto', 'automatisch finden (Louvain)'], ['vorgabe', 'wie in der Knotenliste vorgegeben']] },
      { k: 'beschriftung', typ: 'auswahl', label: 'Namen im Netz', std: 'wichtig', opt: [['wichtig', 'nur wichtige Knoten'], ['alle', 'alle, soweit Platz ist']] },
      { k: 'bruecken', typ: 'zahl', label: 'Hervorgehobene Brücken', std: 3, hilfe: '0 bis 6 Knoten mit der höchsten Zwischenzentralität und Nachbarn in anderen Gruppen' },
      { k: 'art', typ: 'auswahl', label: 'Knoten sind', std: 'personen', opt: [['personen', 'Personen'], ['teams', 'Teams'], ['systeme', 'Systeme'], ['organisationen', 'Organisationen']] },
      { k: 'einheit', typ: 'text', label: 'Bedeutung des Gewichts', std: '', hilfe: 'zum Beispiel Abstimmungen je Monat' },
      { k: 'startwert', typ: 'zahl', label: 'Startwert des Layouts', std: 1, hilfe: 'anderer Startwert, andere Anordnung bei gleicher Auswertung' },
      { k: 'knoten', typ: 'liste', label: 'Knotenliste (optional)', hilfe: 'Kennung wie in der Tabelle, Bezeichnung im Bild, vorgegebene Gruppe', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'gruppe', typ: 'text', label: 'Vorgegebene Gruppe' }] }],
    plaene: [['std', 'Netz, Gruppen, Brücken, Schnittknoten, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Über drei Schnittstellen laufen 76 % der Wege zwischen den Teams; das Recht hängt an einer einzigen Verbindung', untertitel: 'Abstimmungen je Monat zwischen zwei Personen im Programm Kundenportal, Gruppen automatisch gefunden', quelle: 'Befragung der Teams, Beispieldaten',
      felder: { gruppen: 'auto', beschriftung: 'wichtig', bruecken: 3, art: 'personen', einheit: 'Abstimmungen je Monat', startwert: 1,
        knoten: [['Anna', 'Vertrieb'], ['Ben', 'Vertrieb'], ['Clara', 'Vertrieb'], ['David', 'Vertrieb'], ['Eva', 'Vertrieb'], ['Felix', 'Vertrieb'], ['Greta', 'Vertrieb'], ['Hanna', 'Vertrieb'],
          ['Ida', 'Produkt'], ['Jonas', 'Produkt'], ['Katrin', 'Produkt'], ['Lena', 'Produkt'], ['Mia', 'Produkt'], ['Nils', 'Produkt'], ['Olga', 'Produkt'], ['Paul', 'Produkt'],
          ['Rafael', 'Entwicklung'], ['Sophie', 'Entwicklung'], ['Tim', 'Entwicklung'], ['Ute', 'Entwicklung'], ['Viktor', 'Entwicklung'], ['Wiebke', 'Entwicklung'], ['Yusuf', 'Entwicklung'], ['Zoe', 'Entwicklung'], ['Malte', 'Entwicklung'],
          ['Aylin', 'Recht'], ['Bernd', 'Recht'], ['Carla', 'Recht'], ['Doris', 'Recht']].map(([id, gruppe]) => ({ id, text: '', gruppe })) },
      daten: { spalten: [{ k: 'von', label: 'Person A', typ: 'text' }, { k: 'nach', label: 'Person B', typ: 'text' }, { k: 'gewicht', label: 'Abstimmungen', typ: 'zahl' }],
        zeilen: [['Anna', 'Ben', 6], ['Anna', 'Clara', 4], ['Anna', 'Eva', 3], ['Ben', 'Clara', 5], ['Ben', 'David', 4], ['Clara', 'David', 3], ['Clara', 'Greta', 2], ['David', 'Eva', 5],
          ['Eva', 'Felix', 4], ['Eva', 'Hanna', 3], ['Felix', 'Greta', 5], ['Felix', 'Hanna', 4], ['Greta', 'Hanna', 6], ['Anna', 'Hanna', 2], ['David', 'Felix', 2],
          ['Ida', 'Jonas', 5], ['Ida', 'Katrin', 6], ['Ida', 'Mia', 3], ['Jonas', 'Katrin', 4], ['Jonas', 'Lena', 6], ['Jonas', 'Nils', 3], ['Katrin', 'Olga', 4], ['Lena', 'Mia', 5],
          ['Lena', 'Paul', 4], ['Mia', 'Nils', 5], ['Mia', 'Paul', 2], ['Nils', 'Olga', 4], ['Olga', 'Paul', 5], ['Ida', 'Paul', 2], ['Katrin', 'Lena', 3],
          ['Rafael', 'Sophie', 6], ['Rafael', 'Tim', 5], ['Rafael', 'Ute', 3], ['Sophie', 'Tim', 4], ['Sophie', 'Viktor', 5], ['Tim', 'Ute', 4], ['Tim', 'Wiebke', 3], ['Ute', 'Wiebke', 5],
          ['Ute', 'Yusuf', 2], ['Viktor', 'Yusuf', 6], ['Viktor', 'Zoe', 4], ['Wiebke', 'Malte', 4], ['Yusuf', 'Zoe', 5], ['Zoe', 'Malte', 3], ['Malte', 'Rafael', 2], ['Sophie', 'Zoe', 2], ['Wiebke', 'Yusuf', 3],
          ['Aylin', 'Bernd', 5], ['Aylin', 'Carla', 4], ['Bernd', 'Carla', 3], ['Bernd', 'Doris', 4], ['Carla', 'Doris', 5],
          ['Felix', 'Jonas', 7], ['Greta', 'Katrin', 2], ['Jonas', 'Sophie', 6], ['Mia', 'Rafael', 3], ['Ben', 'Viktor', 1], ['Anna', 'Ida', 2], ['Tim', 'Nils', 2], ['Clara', 'Wiebke', 2], ['Eva', 'Paul', 1], ['Olga', 'Ute', 1],
          ['Lena', 'Aylin', 5], ['Lena', 'Bernd', 2], ['Lena', 'Carla', 2]] }
    },
    build(g, B) {
      const T = B.T, BX = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ein = D.einheit(B);
      const artK = ART[B.f('art', 'personen')] ? B.f('art', 'personen') : 'personen', nE = B.t(ART[artK][0]), nN = B.t(ART[artK][1]);
      const anzahl = (n) => B.tn(n, '1 {E}', '{n} {N}', { E: nE, N: nN });
      const { K, L } = NZ.lesen(B), n = K.length;
      if (!L.length) return B.warnung('Keine Verbindungen: Die Tabelle braucht die Spalten „von“, „nach“ und „gewicht“.');
      if (n < 3) return B.warnung('Mindestens drei Knoten mit Verbindungen nötig.');
      /* ---------- Auswertung */
      const nb = K.map(() => []), adj = K.map(() => []), st = new Float64Array(n);
      L.forEach((e, k) => { nb[e.a].push(e.b); nb[e.b].push(e.a); adj[e.a].push([e.b, 1 / e.w, k]); adj[e.b].push([e.a, 1 / e.w, k]); st[e.a] += e.w; st[e.b] += e.w; });
      K.forEach((k) => { k.st = st[k.i]; k.grad = nb[k.i].length; });
      const isoliert = K.filter((k) => !k.grad).length;
      if (isoliert) warnN(B, isoliert, 'Ein Knoten der Liste hat keine Verbindung und steht ohne Gruppe am Rand.', '{n} Knoten der Liste haben keine Verbindung und stehen ohne Gruppe am Rand.');
      /* Gruppen: Louvain oder vorgegeben */
      const hatVorg = K.some((k) => k.vorg), vorgabe = B.f('gruppen', 'auto') === 'vorgabe';
      if (vorgabe && !hatVorg) B.warnung('Keine vorgegebenen Gruppen in der Knotenliste: Die Gruppen werden automatisch gefunden.');
      let roh;
      if (vorgabe && hatVorg) { const nm = []; K.forEach((k) => { const v = k.vorg || B.t('Ohne Gruppe'); if (!nm.includes(v)) nm.push(v); }); roh = K.map((k) => nm.indexOf(k.vorg || B.t('Ohne Gruppe'))); }
      else roh = NZ.louvain(n, L);
      /* Gruppen nach Größe ordnen; Knoten ohne Verbindung gehören zu keiner Gruppe */
      const zaehl = new Map(); K.forEach((k) => { if (k.grad || (vorgabe && hatVorg)) zaehl.set(roh[k.i], (zaehl.get(roh[k.i]) || 0) + 1); });
      const ordG = Array.from(zaehl.keys()).sort((a, b) => zaehl.get(b) - zaehl.get(a) || roh.indexOf(a) - roh.indexOf(b));
      K.forEach((k) => { k.g = zaehl.has(roh[k.i]) && (k.grad || (vorgabe && hatVorg)) ? ordG.indexOf(roh[k.i]) : -1; });
      const G = ordG.length, Gr = GS.range(G).map((gi) => ({ gi, m: K.filter((k) => k.g === gi) }));
      if (G > T.series.length) B.warnung('Mehr Gruppen als Farben: Farben wiederholen sich, die Beschriftung unterscheidet.');
      Gr.forEach((q) => {
        q.col = B.ser(q.gi); q.hub = q.m.slice().sort((a, b) => b.st - a.st || a.i - b.i)[0];
        if (vorgabe && hatVorg) { q.name = q.m[0].vorg || B.t('Ohne Gruppe'); return; }
        const c = new Map(); q.m.forEach((k) => { if (k.vorg) c.set(k.vorg, (c.get(k.vorg) || 0) + 1); });
        const top = Array.from(c.entries()).sort((a, b) => b[1] - a[1])[0];
        q.mehr = top && top[1] * 2 >= q.m.length ? top[0] : ''; q.treffer = top ? top[1] : 0;
      });
      if (!(vorgabe && hatVorg)) Gr.forEach((q) => { q.name = q.mehr && Gr.filter((p) => p.mehr === q.mehr)[0] === q ? q.mehr : B.t('Gruppe um {n}', { n: q.hub.name }); });
      const grArr = K.map((k) => k.g), Q = NZ.modularitaet(n, L, grArr), mitVorg = K.filter((k) => k.vorg).length;
      const deckung = !(vorgabe && hatVorg) && mitVorg ? GS.sum(Gr.map((q) => q.treffer || 0)) / mitVorg : null;
      /* Zwischenzentralität, normiert auf die Zahl der Paare ohne den Knoten selbst */
      /* je Knoten nur die Paare seines zusammenhängenden Teils: Knoten ohne Verbindung verfälschen die Anteile nicht */
      const cb = NZ.brandes(n, adj), tGr = new Int32Array(n); NZ.teile(n, nb, -1).forEach((c) => c.forEach((i) => { tGr[i] = c.length; }));
      K.forEach((k) => { const paare = (tGr[k.i] - 1) * (tGr[k.i] - 2) / 2; k.cb = cb[k.i]; k.cbn = paare > 0 ? cb[k.i] / paare : 0; k.fremd = new Set(nb[k.i].map((j) => K[j].g).filter((x) => x >= 0 && x !== k.g)); });
      const rang = K.slice().sort((a, b) => b.cb - a.cb || b.st - a.st || a.i - b.i);
      /* Brücken (Makler): höchste Zwischenzentralität unter den Knoten mit Nachbarn in anderen Gruppen */
      const nBr = GS.clamp(Math.round(B.fn('bruecken', 3)), 0, 6);
      const bruecken = G > 1 ? rang.filter((k) => k.g >= 0 && k.fremd.size && k.cb > 1e-9).slice(0, nBr) : [];
      const istBr = new Set(bruecken.map((k) => k.i));
      /* Anteil der kürzesten Wege zwischen Gruppen, die über mindestens eine Brücke laufen (Paare ohne Brücke als Endpunkt) */
      let anteil = 0, nPaare = 0;
      if (bruecken.length) {
        const ohne = new Uint8Array(n); bruecken.forEach((k) => { ohne[k.i] = 1; });
        for (let s = 0; s < n; s++) {
          if (ohne[s] || K[s].g < 0) continue;
          const a = NZ.dijkstra(n, adj, s, null), b = NZ.dijkstra(n, adj, s, ohne);
          for (let t = s + 1; t < n; t++) {
            if (ohne[t] || K[t].g < 0 || K[t].g === K[s].g || !isFinite(a.d[t])) continue;
            nPaare++; anteil += Math.abs(b.d[t] - a.d[t]) <= 1e-9 * Math.max(1, a.d[t]) ? 1 - b.sig[t] / a.sig[t] : 1;
          }
        }
        anteil = nPaare ? anteil / nPaare : 0;
      }
      /* Schnittknoten: was zerfällt, wenn der Knoten ausfällt */
      const ap = NZ.schnitt(n, nb), komp = NZ.teile(n, nb, -1).filter((c) => c.length > 1 || K[c[0]].grad), kompVon = new Int32Array(n).fill(-1);
      komp.forEach((c, ci) => c.forEach((i) => { kompVon[i] = ci; }));
      const schnitte = K.filter((k) => ap[k.i]).map((k) => {
        const tl = NZ.teile(n, nb, k.i).filter((c) => kompVon[c[0]] === kompVon[k.i]).sort((a, b) => b.length - a.length);
        return { k, teile: tl, ab: [].concat(...tl.slice(1)) };
      }).sort((a, b) => b.ab.length - a.ab.length || b.k.cb - a.k.cb);
      const haupt = schnitte[0] || null, istAp = new Set(schnitte.map((s) => s.k.i)), abSet = new Set(haupt ? haupt.ab : []);
      /* Gruppen, die nur über eine Verbindung oder eine Person am Rest hängen */
      const haengt = [];
      if (G > 1) Gr.forEach((q) => {
        if (q.m.length < 2) return; const ext = L.filter((e) => (K[e.a].g === q.gi) !== (K[e.b].g === q.gi) && K[e.a].g >= 0 && K[e.b].g >= 0); if (!ext.length) return;
        if (ext.length === 1) { haengt.push({ q, art: 'kante', e: ext[0] }); return; }
        const p = [ext[0].a, ext[0].b].find((c) => ext.every((e) => e.a === c || e.b === c)); if (p != null) haengt.push({ q, art: 'person', p: K[p] });
      });
      const dichte = 2 * L.length / (n * (n - 1));
      /* ---------- Kernsatz */
      let zahl, zahlEl, satz;
      const sAp = haupt ? (haupt.ab.length === 1 ? B.t('Fällt {b} aus, zerfällt das Netz in {k} Teile; 1 {E} verliert den Anschluss.', { b: haupt.k.name, k: zahlwort(B, haupt.teile.length), E: nE }) : B.t('Fällt {b} aus, zerfällt das Netz in {k} Teile; {n} {N} verlieren den Anschluss.', { b: haupt.k.name, k: zahlwort(B, haupt.teile.length), n: GS.fmt(haupt.ab.length), N: nN })) : B.t('Kein einzelner Ausfall trennt das Netz.');
      const sKomp = komp.length > 1 ? B.t('Das Netz besteht schon jetzt aus {k} getrennten Teilen.', { k: zahlwort(B, komp.length) }) : '';
      if (bruecken.length && anteil > 0) { zahl = pz(anteil, 0); zahlEl = { wert: Math.round(anteil * 100), dec: 0, suffix: GS.einheitSuffix('%') }; satz = [B.t('der kürzesten Wege zwischen den Gruppen laufen über {a}.', { a: aufz(B, bruecken.map((k) => k.name)) }), sAp, sKomp]; }
      else if (haupt) { zahl = GS.fmt(haupt.ab.length); zahlEl = { wert: haupt.ab.length, dec: 0 }; satz = [B.tn(haupt.ab.length, '{E} hängt allein an {b}.', '{N} hängen allein an {b}.', { E: nE, N: nN, b: haupt.k.name }), sAp, sKomp]; }
      else { zahl = pz(dichte, 0); zahlEl = { wert: Math.round(dichte * 100), dec: 0, suffix: GS.einheitSuffix('%') }; satz = [B.t('der möglichen Verbindungen bestehen.'), sAp, sKomp]; }
      const kernText = satz.filter(Boolean).join(' ');
      /* ---------- Aufteilung: Netz links, Rangliste rechts, Kernsatz unten; schmale Flächen: Rangliste unter dem Netz */
      const eng = BX.w < 1250, kM = kernMass(B, zahl, kernText, BX.w), oben = BX.h - kM.h - 26;
      const pW = eng ? BX.w : GS.clamp(BX.w * 0.27, 360, 520);
      /* schmal: die Rangliste bekommt genau ihren Platz (bis zu drei Zeilen), der Rest geht an das Netz */
      /* schmal: die Rangliste steht in einer Zeile nebeneinander (bis zu drei Personen), der Rest geht an das Netz */
      const nCb = rang.filter((k) => k.cb > 1e-9).length, rhE = Math.round(lab * 1.62), kopfE = sm * 1.35 * 2 + 14, legE = lab * 1.6;
      const zE = Math.max(1, Math.min(3, nCb, Math.floor((BX.w + 32) / 250)));
      const panE = kopfE + (nCb ? rhE : sm * 2.8) + 10 + legE;
      const netz = eng ? { x: BX.x, y: BX.y, w: BX.w, h: Math.round(oben - panE - 22) } : { x: BX.x, y: BX.y, w: BX.w - pW - 56, h: oben };
      const pan = eng ? { x: BX.x, y: netz.y + netz.h + 22, w: BX.w, h: panE } : { x: BX.x + BX.w - pW, y: BX.y, w: pW, h: oben };
      /* ---------- Schritte */
      const sG = plan && G > 1 ? 1 : 0, sB = plan ? (sG ? 2 : 1) : 0, sA = plan && haupt ? sB + 1 : sB, sK = plan ? sA + 1 : 0;
      if (plan) {
        B.schritt(0, B.t('Das Netz')); if (sG) B.schritt(sG, B.t('Gruppen')); B.schritt(sB, bruecken.length ? B.t('Wichtigste Verbinder') : B.t('Zwischenzentralität'));
        if (haupt) B.schritt(sA, B.t('Fällt {a} aus', { a: haupt.k.name })); B.schritt(sK, B.t('Aussage'));
        unterschrift(B, 0, B.t('{n} und {m} Verbindungen; je dicker die Linie, desto stärker die Beziehung.', { n: anzahl(n), m: GS.fmt(L.length) }));
        if (sG) unterschrift(B, sG, B.t('Die Analyse findet {g} Gruppen mit wenigen Verbindungen untereinander (Modularität {q}).', { g: zahlwort(B, G), q: GS.fmt(Q, 2) }));
        if (bruecken.length && anteil > 0) unterschrift(B, sB, B.t('{a} verbinden die Gruppen: Über sie laufen {p} der kürzesten Wege zwischen den Gruppen.', { a: aufz(B, bruecken.map((k) => k.name)), p: pz(anteil, 0) }));
        if (haupt) unterschrift(B, sA, sAp);
      }
      /* ---------- Layout */
      const rMax = GS.clamp(Math.sqrt(netz.w * netz.h / n) * 0.21, 11, 32), rMin = Math.max(6, rMax * 0.36), sMax = GS.max(K.map((k) => k.st)) || 1;
      K.forEach((k) => { k.r = rMin + (rMax - rMin) * Math.sqrt(k.st / sMax); k.vis = k.r + (istBr.has(k.i) ? 9 : 0) + (istAp.has(k.i) ? Math.max(10, k.r * 0.45) * 0.5 : 0); });
      const wMax = GS.max(L.map((e) => e.w)) || 1, rnd = zufall(B.fn('startwert', 1)), cx = netz.x + netz.w / 2, cy = netz.y + netz.h / 2;
      const Lb = GS.clamp(Math.sqrt(netz.w * netz.h / n) * 0.55, 30, 170);
      const gz = GS.range(Math.max(1, G)).map((gi) => { if (G <= 1) return [cx, cy]; const a = -Math.PI / 2 + 2 * Math.PI * gi / G; return [cx + netz.w * 0.26 * Math.cos(a), cy + netz.h * 0.26 * Math.sin(a)]; });
      const N = K.map((k) => { const c = k.g >= 0 ? gz[k.g] : [netz.x + netz.w * 0.1, netz.y + netz.h * 0.9], a = rnd() * 2 * Math.PI, rr = Lb * 0.7 * Math.sqrt(rnd()); return { id: k.i, x: c[0] + rr * Math.cos(a), y: c[1] + rr * Math.sin(a), r: k.vis, g: k.g }; });
      const LK = L.map((e) => ({ source: e.a, target: e.b, w: e.w, innen: K[e.a].g === K[e.b].g && K[e.a].g >= 0 }));
      const gruppenKraft = (() => { let ns; const f = (alpha) => { const s = new Map(); ns.forEach((d) => { if (d.g < 0) return; const q = s.get(d.g) || [0, 0, 0]; q[0] += d.x; q[1] += d.y; q[2]++; s.set(d.g, q); }); ns.forEach((d) => { const q = s.get(d.g); if (!q || q[2] < 2) return; d.vx += (q[0] / q[2] - d.x) * 0.07 * alpha; d.vy += (q[1] / q[2] - d.y) * 0.07 * alpha; }); }; f.initialize = (x) => { ns = x; }; return f; })();
      const asp = netz.w / Math.max(1, netz.h), TICKS = 320;
      const sim = d3.forceSimulation(N).randomSource(rnd).alpha(1).alphaMin(0.0005).alphaDecay(1 - Math.pow(0.0005, 1 / TICKS)).velocityDecay(0.4)
        .force('link', d3.forceLink(LK).id((d) => d.id).distance((l) => Lb * (l.innen ? 1.15 - 0.4 * l.w / wMax : 1.5)).strength((l) => (l.innen ? 0.3 + 0.5 * l.w / wMax : 0.06 + 0.24 * l.w / wMax)))
        .force('charge', d3.forceManyBody().strength(-Lb * Lb * 0.13).distanceMax(Lb * 5))
        .force('kollision', d3.forceCollide((d) => d.r + 14).strength(0.9).iterations(2))
        .force('x', d3.forceX(cx).strength(0.03 / Math.max(1, asp * 0.75)))
        .force('y', d3.forceY(cy).strength(0.03 * Math.max(1, asp * 0.75)))
        .force('gruppe', gruppenKraft).stop();
      const rand = 6, halte = (d) => { d.x = GS.clamp(d.x, netz.x + d.r + rand, netz.x + netz.w - d.r - rand); d.y = GS.clamp(d.y, netz.y + d.r + rand, netz.y + netz.h - d.r - rand); };
      for (let t = 0; t < TICKS; t++) { sim.tick(); N.forEach(halte); }
      /* einpassen: Mittelpunkte auf die Fläche strecken (seitlich höchstens um ein Drittel ungleich), dann Überlappungen lösen */
      const mR = GS.max(N.map((d) => d.r)), ix = netz.x + mR + rand + lab * 0.6, iw = netz.w - 2 * (mR + rand + lab * 0.6), iy = netz.y + mR + rand + lab * 0.7, ih = netz.h - 2 * (mR + rand + lab * 0.7);
      const xs = N.map((d) => d.x), ys = N.map((d) => d.y), x0 = GS.min(xs), x1 = GS.max(xs), y0 = GS.min(ys), y1 = GS.max(ys);
      const fx = iw / Math.max(1, x1 - x0), fy = ih / Math.max(1, y1 - y0), f0 = Math.min(fx, fy), fX = Math.min(fx, f0 * (eng ? 1.6 : 1.33)), fY = Math.min(fy, f0 * 1.33);
      N.forEach((d) => { d.x = ix + (iw - (x1 - x0) * fX) / 2 + (d.x - x0) * fX; d.y = iy + (ih - (y1 - y0) * fY) / 2 + (d.y - y0) * fY; });
      entflechten(N, { x: netz.x + rand, y: netz.y + rand, w: netz.w - 2 * rand, h: netz.h - 2 * rand }, 10, 120);
      K.forEach((k) => { k.x = N[k.i].x; k.y = N[k.i].y; });
      /* ---------- Beschriftungen ohne Überlappung: zuerst Gruppen, dann Brücken und Schnittknoten, dann wichtige, dann alle */
      const kreise = K.map((k) => ({ x: k.x, y: k.y, r: k.vis, i: k.i })), belegt = [], fl = netz;
      const frei = (b, ohneI) => innen(b, fl) && !belegt.some((q) => (q.gruppe ? b.x < q.x + q.w + 60 && b.x + b.w > q.x - 60 && b.y < q.y + q.h + 10 && b.y + b.h > q.y - 10 : trifft(b, q, 4))) && !kreise.some((c) => c.i !== ohneI && kreisTrifft(c, b, 3));
      /* Linien unter einer Beschriftung zählen: Beschriftungen liegen bevorzugt dort, wo keine Verbindung verläuft */
      const linien = (b) => { let z = 0; L.forEach((e) => { if (streckeTrifft(K[e.a].x, K[e.a].y, K[e.b].x, K[e.b].y, b, 2)) z += 1 + e.w / wMax; }); return z; };
      const bester = (kand, ohneI) => { let best = null; kand.forEach((b) => { if (!frei(b, ohneI)) return; const s = linien(b) * 10 + b.s; if (!best || s < best.sc - 1e-9) best = Object.assign(b, { sc: s }); }); return best; };
      const gx = GS.sum(K.map((k) => k.x)) / n, gy = GS.sum(K.map((k) => k.y)) / n;
      Gr.forEach((q) => {
        const t = B.t('{g} · {n}', { g: q.name, n: GS.fmt(q.m.length) }), tw = Math.ceil(GS.textW(t, lab, 700, T)) + 12, th = Math.ceil(lab * 1.3);
        const mx = GS.sum(q.m.map((k) => k.x)) / q.m.length, my = GS.sum(q.m.map((k) => k.y)) / q.m.length;
        const bx0 = GS.min(q.m.map((k) => k.x - k.vis)), bx1 = GS.max(q.m.map((k) => k.x + k.vis)), by0 = GS.min(q.m.map((k) => k.y - k.vis)), by1 = GS.max(q.m.map((k) => k.y + k.vis));
        let dx = mx - gx, dy = my - gy; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        /* außen am Rand der Gruppe, bevorzugt auf der vom Netz abgewandten Seite; zuletzt in der Gruppe */
        const kand = [[mx - tw / 2, by0 - th - 6], [mx - tw / 2, by1 + 6], [bx0 - tw - 8, my - th / 2], [bx1 + 8, my - th / 2], [bx0, by0 - th - 6], [bx1 - tw, by0 - th - 6], [bx0, by1 + 6], [bx1 - tw, by1 + 6], [mx - tw / 2, my - th / 2], [mx - tw / 2, my - th * 1.6], [mx - tw / 2, my + th * 0.6]]
          .map(([x, y], i) => ({ x, y, w: tw, h: th, s: i >= 8 ? 6 + i * 0.1 : 2 - 2 * ((x + tw / 2 - mx) * dx + (y + th / 2 - my) * dy) / (Math.hypot(x + tw / 2 - mx, y + th / 2 - my) || 1) }));
        const k = bester(kand, -1); q.lab = k ? { t, k } : null; if (k) belegt.push(Object.assign(k, { gruppe: true })); /* Abstand zu Namen, damit Gruppe und Name nicht als ein Text gelesen werden */
      });
      const zeigeAlle = B.f('beschriftung', 'wichtig') === 'alle', wichtig = new Set();
      bruecken.forEach((k) => wichtig.add(k.i)); schnitte.forEach((s) => wichtig.add(s.k.i)); rang.slice(0, Math.max(4, Math.round(n / 6))).forEach((k) => { if (k.cb > 1e-9) wichtig.add(k.i); }); Gr.forEach((q) => wichtig.add(q.hub.i));
      if (n <= 12) K.forEach((k) => wichtig.add(k.i));
      const folge = K.slice().sort((a, b) => (istBr.has(b.i) || istAp.has(b.i)) - (istBr.has(a.i) || istAp.has(a.i)) || wichtig.has(b.i) - wichtig.has(a.i) || b.cb - a.cb || b.st - a.st || a.i - b.i);
      let ohnePlatz = 0;
      folge.forEach((k) => {
        if (!zeigeAlle && !wichtig.has(k.i)) return;
        const fett = istBr.has(k.i) || istAp.has(k.i), size = fett || wichtig.has(k.i) ? lab : sm, tw = Math.ceil(GS.textW(k.name, size, fett ? 700 : 400, T)) + 8, th = Math.ceil(size * 1.25), r = k.vis;
        const kand = [];
        [5, 14, 26].forEach((ab, li) => {
          [[k.x + r + ab, k.y - th / 2], [k.x - r - ab - tw, k.y - th / 2], [k.x - tw / 2, k.y + r + ab - 2], [k.x - tw / 2, k.y - r - ab + 2 - th], [k.x + r * 0.7 + ab, k.y + r * 0.55], [k.x - r * 0.7 - ab - tw, k.y + r * 0.55], [k.x + r * 0.7 + ab, k.y - r * 0.55 - th], [k.x - r * 0.7 - ab - tw, k.y - r * 0.55 - th]]
            .forEach(([x, y], ci) => kand.push({ x, y, w: Math.min(tw, fl.w), h: th, s: li * 4 + ci * 0.3 }));
        });
        let gefunden = bester(kand, k.i), gr = size;
        /* Brücken und Schnittknoten: notfalls kleiner, damit der Name im Netz steht */
        if (!gefunden && fett && size > sm) { const tw2 = Math.ceil(GS.textW(k.name, sm, 700, T)) + 8, th2 = Math.ceil(sm * 1.25); gefunden = bester(kand.map((b) => { const lx = b.x + (b.x + b.w / 2 < k.x - 1 ? b.w - tw2 : b.x + b.w / 2 > k.x + 1 ? 0 : (b.w - tw2) / 2); return Object.assign({}, b, { x: lx, y: b.y + (b.y + b.h / 2 < k.y ? b.h - th2 : 0), w: Math.min(tw2, fl.w), h: th2 }); }), k.i); if (gefunden) gr = sm; }
        if (!gefunden) { if (zeigeAlle || fett) ohnePlatz++; return; }
        belegt.push(gefunden); k.lab = { b: gefunden, size: gr, fett };
      });
      if (ohnePlatz) warnN(B, ohnePlatz, 'Ein Name fand im Netz keinen freien Platz; er steht im Hinweis am Knoten.', '{n} Namen fanden im Netz keinen freien Platz; sie stehen im Hinweis am Knoten.');
      /* ---------- Zeichnen */
      const neutral = GS.mix(T.c.text, T.c.bg, T.dark ? 0.5 : 0.52), einT = ein || B.t('Gewicht');
      const kTip = (k) => {
        const z = [k.g >= 0 ? B.t('Gruppe: {g}', { g: Gr[k.g].name }) : B.t('ohne Verbindung'), k.vorg && !(vorgabe && hatVorg) && (k.g < 0 || Gr[k.g].name !== k.vorg) ? B.t('Vorgegebene Gruppe: {g}', { g: k.vorg }) : null,
          B.tn(k.grad, '1 Verbindung', '{n} Verbindungen'), B.t('Stärke (Summe der Gewichte): {v}', { v: GS.fmt(k.st, GS.decFor([k.st])) }), B.t('Zwischenzentralität: {p} der kürzesten Wege', { p: pz(k.cbn, 1) })];
        if (istBr.has(k.i)) z.push(B.t('Brücke: Nachbarn in {n} anderen Gruppen', { n: GS.fmt(k.fremd.size) }));
        const s = schnitte.find((x) => x.k === k); if (s) z.push(B.t('Schnittknoten: Ohne ihn zerfällt das Netz in {k} Teile.', { k: zahlwort(B, s.teile.length) }));
        return GS.tip(k.name, z);
      };
      const nbIds = K.map(() => []); L.forEach((e, k) => { nbIds[e.a].push('n:' + e.b, 'e:' + k); nbIds[e.b].push('n:' + e.a, 'e:' + k); });
      const ordE = L.map((e, k) => k).sort((a, b) => L[a].w - L[b].w || a - b);
      ordE.forEach((k, j) => {
        const e = L[k], A = K[e.a], Bk = K[e.b], f = e.w / wMax, innenG = A.g === Bk.g && A.g >= 0, col = innenG ? GS.mix(Gr[A.g].col, T.c.bg, T.dark ? 0.2 : 0.18) : T.c.lineStrong;
        B.line({ id: 'e:' + k, x1: A.x, y1: A.y, x2: Bk.x, y2: Bk.y, stroke: plan && sG ? T.c.lineStrong : (innenG ? col : T.c.lineStrong), sw: 1.5 + 6 * f, op: 0.28 + 0.6 * f, st: 0, ord: 0, dl: 0.004 * j, ef: 'zeichnen', role: 'connector',
          zv: plan && sG && innenG ? { [sG]: { stroke: col } } : undefined, zvdl: 0.002 * j, tip: GS.tip(A.name + ' · ' + Bk.name, [GS.mitEinheit(GS.fmt(e.w, GS.decFor([e.w])), ein)]), bind: D.cellBind(e.r, B, 'gewicht') });
      });
      K.forEach((k) => {
        const col = k.g >= 0 ? Gr[k.g].col : T.c.compare, base = { grp: k.g >= 0 ? 'g' + k.g : undefined, nb: nbIds[k.i], tip: kTip(k) };
        B.circle(Object.assign({ id: 'n:' + k.i, cx: k.x, cy: k.y, r: k.r, fill: plan && sG ? neutral : col, stroke: 'bg', sw: 2, st: 0, ord: 1, dl: 0.01 * k.i, ef: 'wachsen', wvon: 0,
          zv: plan && sG && k.g >= 0 ? { [sG]: { fill: col } } : undefined, zvdl: 0.04 * Math.max(0, k.g), bind: k.li >= 0 ? 'felder.knoten.' + k.li + '.text' : undefined }, base));
        if (istBr.has(k.i)) B.circle(Object.assign({ id: 'br:' + k.i, cx: k.x, cy: k.y, r: k.r + 6, fill: null, stroke: 'text', sw: 4, st: sB, ord: 2, ef: 'zeichnen' }, base));
        if (istAp.has(k.i)) { const d = Math.max(10, k.r * 0.45), c = k.r * 0.72; B.poly(Object.assign({ id: 'ap:' + k.i, pts: raute(k.x + c, k.y - c, d), fill: T.status.kritisch, stroke: 'bg', sw: 2.5, closed: true, st: sA, ord: 2, ef: 'wachsen', wvon: 0 }, base)); }
      });
      Gr.forEach((q) => {
        if (!q.lab) return; const b = q.lab.k;
        B.text({ id: 'gl:' + q.gi, x: b.x, y: b.y, w: b.w, h: b.h, text: q.lab.t, size: lab, weight: 700, color: GS.textFarbe(q.col, T), align: 'center', va: 'middle', maxLines: 1, st: sG, ord: 3, ef: 'einblenden', dim: false, grp: 'g' + q.gi,
          tip: GS.tip(q.name, [anzahl(q.m.length), B.t('Am stärksten verbunden: {n}', { n: q.hub.name }), q.mehr && deckung != null ? B.t('{a} von {b} gehören zur vorgegebenen Gruppe {g}', { a: q.treffer, b: q.m.length, g: q.mehr }) : null]) });
      });
      K.forEach((k) => {
        if (!k.lab) return; const b = k.lab.b;
        B.text({ id: 'nl:' + k.i, x: b.x, y: b.y, w: b.w, h: b.h, text: k.name, size: k.lab.size, weight: k.lab.fett ? 700 : 400, color: 'text', fill: 'bg', rx: 3, align: 'center', va: 'middle', maxLines: 1,
          st: 0, ord: 4, ef: 'einblenden', grp: k.g >= 0 ? 'g' + k.g : undefined, tip: kTip(k), bind: k.li >= 0 ? 'felder.knoten.' + k.li + '.text' : undefined });
      });
      if (plan && bruecken.length) B.hebe(sB, [].concat(...bruecken.map((k) => ['n:' + k.i, 'br:' + k.i, 'nl:' + k.i].concat(L.map((e, j) => (e.a === k.i || e.b === k.i ? 'e:' + j : null)).filter(Boolean)))));
      if (plan && haupt) B.hebe(sA, ['n:' + haupt.k.i, 'ap:' + haupt.k.i, 'nl:' + haupt.k.i, 'br:' + haupt.k.i].concat(...haupt.ab.map((i) => ['n:' + i, 'nl:' + i, 'br:' + i]), L.map((e, j) => ((abSet.has(e.a) || e.a === haupt.k.i) && (abSet.has(e.b) || e.b === haupt.k.i) ? 'e:' + j : null)).filter(Boolean)));
      /* ---------- Rangliste und Kennzahlen */
      let px = pan.x; const pw = pan.w, base = (s) => ({ st: s, dim: false });
      let y = pan.y;
      /* Kennzahlen: Bezeichnung links in voller Breite, Wert rechts; ein langer Wert bricht um, ein sehr langer weicht der Kurzform */
      const KZ = [];
      KZ.push(['g', sG, B.t('Gruppen'), B.t('{g}, Modularität {q}', { g: GS.fmt(G), q: GS.fmt(Q, 2) }), GS.tip(B.t('Modularität'), [B.t('Anteil der Gewichte innerhalb der Gruppen minus Erwartung bei zufälliger Verteilung; ab etwa 0,3 deutlich getrennte Gruppen.'), deckung != null ? B.t('{p} der Knoten liegen in der Gruppe ihrer Vorgabe', { p: pz(deckung, 0) }) : null])]);
      KZ.push(['d', 0, B.t('Dichte'), pz(dichte, 0), GS.tip(B.t('Dichte'), [B.t('{m} von {k} möglichen Verbindungen', { m: GS.fmt(L.length), k: GS.fmt(n * (n - 1) / 2) }), komp.length > 1 ? B.t('{k} getrennte Teile', { k: GS.fmt(komp.length) }) : B.t('zusammenhängend')])]);
      if (haupt) KZ.push(['s', sA, B.t('Schnittknoten'), aufz(B, schnitte.map((s) => s.k.name)), GS.tip(B.t('Schnittknoten'), schnitte.map((s) => B.t('{a}: Teile mit {t}', { a: s.k.name, t: s.teile.map((t) => GS.fmt(t.length)).join(' + ') }))), schnitte.length > 1 ? B.t('{a} und {n} weitere', { a: schnitte[0].k.name, n: GS.fmt(schnitte.length - 1) }) : null]);
      if (haengt.length) { const h = haengt[0]; KZ.push(['h', sA, h.art === 'kante' ? B.t('Hängt an einer Verbindung') : B.t('Hängt an einer Person'), h.art === 'kante' ? B.t('{g} über {a} · {b}', { g: h.q.name, a: K[h.e.a].name, b: K[h.e.b].name }) : B.t('{g} über {p}', { g: h.q.name, p: h.p.name }), GS.tip(B.t('Hängt am Rest'), haengt.map((x) => (x.art === 'kante' ? B.t('{g} über {a} · {b}', { g: x.q.name, a: K[x.e.a].name, b: K[x.e.b].name }) : B.t('{g} über {p}', { g: x.q.name, p: x.p.name })))), h.art === 'kante' ? K[h.e.a].name + ' · ' + K[h.e.b].name : h.p.name]); }
      const kzMass = (a, b, kurzB) => { const aw = Math.min(pw * 0.6, GS.textW(a, sm, 400, T) + 6), bw = pw - aw - 14, wB = (t) => GS.textW(t, sm, 700, T) + 4; const wert = wB(b) <= bw * 1.8 || !kurzB ? b : kurzB; return { aw, bw, wert, zl: wB(wert) <= bw ? 1 : 2 }; };
      const legH = (bruecken.length ? 1 : 0) + (haupt ? 1 : 0) + 1, kzH = eng ? 0 : GS.sum(KZ.map((z) => sm * 1.6 + (kzMass(z[2], z[3], z[5]).zl - 1) * sm * 1.25)) + 26, lgH = eng ? lab * 1.6 : legH * lab * 1.4 + 14;
      const kopfH = sm * 1.35 * 2 + 14, rh = Math.round(lab * 1.62), maxZ = eng ? Math.max(1, zE) : Math.max(2, Math.min(8, Math.floor((pan.h - kopfH - kzH - lgH - 10) / rh))), zeig = rang.filter((k) => k.cb > 1e-9).slice(0, maxZ);
      B.text(Object.assign({ id: 'rk:k', x: px, y, w: pw, text: B.t('Wichtigste Verbinder'), size: sm, weight: 700, color: 'muted', maxLines: 1, ord: 0, ef: 'einblenden' }, base(sB))); y += sm * 1.35;
      B.text(Object.assign({ id: 'rk:u', x: px, y, w: pw, text: B.t('Anteil der kürzesten Wege, die über sie laufen'), size: sm, color: 'muted', maxLines: 1, ord: 0, ef: 'einblenden' }, base(sB))); y += sm * 1.35 + 14;
      const vMax = zeig.length ? zeig[0].cbn : 1, valW = Math.ceil(GS.textW(pz(0.888, 0), lab, 700, T)) + 6, spW = eng ? (pw - (zeig.length - 1) * 32) / Math.max(1, zeig.length) : pw;
      const nameW = Math.min(spW * (eng ? 0.42 : 0.38), GS.max(zeig.map((k) => GS.textW(k.name, lab, 700, T))) + 8 || 80);
      let gx0 = px + 34, bx0 = gx0 + nameW + 12, bx1 = px + spW - valW - 10;
      zeig.forEach((k, j) => {
        if (eng) { px = pan.x + j * (spW + 32); gx0 = px + 34; bx0 = gx0 + nameW + 12; bx1 = px + spW - valW - 10; }
        const cyR = y + rh / 2, col = k.g >= 0 ? Gr[k.g].col : T.c.compare, br = istBr.has(k.i), bs = Object.assign(base(sB), { ord: 1 + j, tip: kTip(k), grp: k.g >= 0 ? 'g' + k.g : undefined });
        B.circle(Object.assign({ id: 'rk:' + j + ':p', cx: px + 13, cy: cyR, r: 8, fill: col, ef: 'wachsen', wvon: 0 }, bs));
        if (br) B.circle(Object.assign({ id: 'rk:' + j + ':r', cx: px + 13, cy: cyR, r: 13, fill: null, stroke: 'text', sw: 3, ef: 'einblenden' }, bs));
        if (istAp.has(k.i)) B.poly(Object.assign({ id: 'rk:' + j + ':a', pts: raute(px + 23, cyR - 9, 7), fill: T.status.kritisch, stroke: 'bg', sw: 1.5, closed: true, ef: 'einblenden' }, bs, { st: Math.max(sB, sA) }));
        B.text(Object.assign({ id: 'rk:' + j + ':n', x: gx0, y: cyR, vAnchor: 'middle', w: nameW, text: k.name, size: lab, weight: br ? 700 : 400, color: 'text', maxLines: 1, ef: 'einblenden', bind: k.li >= 0 ? 'felder.knoten.' + k.li + '.text' : undefined }, bs));
        if (bx1 - bx0 >= 60) B.rect(Object.assign({ id: 'rk:' + j + ':b', x: bx0, y: cyR - 7, w: Math.max(3, (bx1 - bx0) * k.cbn / (vMax || 1)), h: 14, rx: 2, fill: col, ef: 'wachsen', ori: 'links' }, bs));
        B.text(Object.assign({ id: 'rk:' + j + ':v', x: px + spW, y: cyR, vAnchor: 'middle', anchor: 'end', text: pz(k.cbn, 0), size: lab, weight: 700, color: 'text', ef: 'zaehlen', zahl: { wert: Math.round(k.cbn * 100), dec: 0, suffix: GS.einheitSuffix('%') } }, bs));
        if (!eng) y += rh;
      });
      if (eng) { px = pan.x; if (zeig.length) y += rh; }
      if (!zeig.length) { B.text(Object.assign({ id: 'rk:leer', x: px, y, w: pw, text: B.t('Kein Knoten liegt zwischen anderen: Alle sind direkt verbunden.'), size: sm, color: 'muted', maxLines: 2, ord: 1, ef: 'einblenden' }, base(sB))); y += sm * 2.8; }
      /* Kennzahlen als Zeilen mit Bezeichnung und Wert */
      if (!eng) {
        y += 10; B.line(Object.assign({ id: 'kz:l', x1: px, y1: y, x2: px + pw, y2: y, stroke: 'line', sw: 1.5, role: 'tabelle', ord: 0, ef: 'einblenden' }, base(0))); y += 14;
        const kz = (id, s, a, b, tip, kurzB) => {
          const { aw, bw, wert, zl } = kzMass(a, b, kurzB);
          B.text(Object.assign({ id: 'kz:' + id + ':a', x: px, y, w: aw, text: a, size: sm, color: 'muted', maxLines: 1, ord: 1, ef: 'einblenden', tip }, base(s)));
          B.text(Object.assign({ id: 'kz:' + id + ':b', x: px + aw + 14, y, w: bw, text: wert, size: sm, weight: 700, color: 'text', align: 'right', maxLines: zl, ord: 1, ef: 'einblenden', tip }, base(s))); y += sm * 1.6 + (zl - 1) * sm * 1.25; };
        KZ.forEach((z) => kz(...z));
      }
      /* Zeichenerklärung */
      let ly = eng ? y + 10 : pan.y + pan.h - lgH + 8; const lgx = px;
      const legZ = (id, s, zeichen, t) => { const bs = base(s); zeichen(lgx + 13, ly + lab * 0.62, bs); B.text(Object.assign({ id: 'lg:' + id, x: lgx + 34, y: ly + lab * 0.62, vAnchor: 'middle', w: pw - 34, text: t, size: sm, color: 'muted', maxLines: 1, ord: 9, ef: 'einblenden' }, bs)); ly += lab * 1.4; };
      if (eng) {
        const items = [[0, B.t('Linienstärke: {e}', { e: einT })]]; if (bruecken.length) items.push([1, B.t('Ring: Brücke')]); if (haupt) items.push([2, B.t('Raute: Schnittknoten')]);
        B.text(Object.assign({ id: 'lg:eng', x: px, y: ly, w: pw, text: items.map((x) => x[1]).join('  ·  '), size: sm, color: 'muted', maxLines: 1, ord: 9, ef: 'einblenden' }, base(0)));
      } else {
        if (bruecken.length) legZ('b', sB, (x, yy, bs) => { B.circle(Object.assign({ id: 'lg:b:p', cx: x, cy: yy, r: 7, fill: neutral, ord: 9, ef: 'einblenden' }, bs)); B.circle(Object.assign({ id: 'lg:b:r', cx: x, cy: yy, r: 12, fill: null, stroke: 'text', sw: 3, ord: 9, ef: 'einblenden' }, bs)); }, B.t('Brücke zwischen den Gruppen'));
        if (haupt) legZ('a', sA, (x, yy, bs) => B.poly(Object.assign({ id: 'lg:a:z', pts: raute(x, yy, 9), fill: T.status.kritisch, stroke: 'bg', sw: 1.5, closed: true, ord: 9, ef: 'einblenden' }, bs)), B.t('Schnittknoten: Sein Ausfall trennt das Netz'));
        legZ('w', 0, (x, yy, bs) => { B.line(Object.assign({ id: 'lg:w:a', x1: x - 12, y1: yy - 5, x2: x + 12, y2: yy - 5, stroke: 'lineStrong', sw: 1.5, op: 0.5, ord: 9, ef: 'einblenden' }, bs)); B.line(Object.assign({ id: 'lg:w:b', x1: x - 12, y1: yy + 4, x2: x + 12, y2: yy + 4, stroke: 'lineStrong', sw: 6, op: 0.85, ord: 9, ef: 'einblenden' }, bs)); }, B.t('Linienstärke: {e}', { e: einT }));
      }
      /* ---------- Kernsatz */
      kernZahl(B, BX.x, BX.y + BX.h, BX.w, { st: sK, ord: 0, zahl, zahlEl, text: kernText,
        tip: GS.tip(B.t('Auswertung'), [bruecken.length ? B.t('{p} von {n} Paaren aus verschiedenen Gruppen, gemittelt über alle kürzesten Wege', { p: pz(anteil, 1), n: GS.fmt(nPaare) }) : null, B.t('Wege gewichtet: Länge einer Verbindung = 1 / Gewicht'), B.t('Gruppen: {g}, Modularität {q}', { g: GS.fmt(G), q: GS.fmt(Q, 3) })]) });
    }
  });

  /* ================================================================ 244 Werte je Region als Kreiskartogramm (Dorling) */
  /* Ungefähre Schwerpunkte: [Kürzel, Name, Breite, Länge, Großregion]; Kürzel und Namen wie bei der Kachelkarte */
  const LAGE = {
    de: [['SH', 'Schleswig-Holstein', 54.25, 9.75, 'Norden'], ['HH', 'Hamburg', 53.55, 10.0, 'Norden'], ['HB', 'Bremen', 53.1, 8.75, 'Norden'], ['NI', 'Niedersachsen', 52.75, 9.3, 'Norden'],
      ['MV', 'Mecklenburg-Vorpommern', 53.75, 12.55, 'Norden'], ['BE', 'Berlin', 52.52, 13.4, 'Osten'], ['BB', 'Brandenburg', 52.35, 12.85, 'Osten'], ['ST', 'Sachsen-Anhalt', 51.95, 11.7, 'Osten'],
      ['SN', 'Sachsen', 51.05, 13.35, 'Osten'], ['TH', 'Thüringen', 50.9, 11.0, 'Osten'], ['NW', 'Nordrhein-Westfalen', 51.45, 7.55, 'Westen'], ['HE', 'Hessen', 50.6, 9.0, 'Westen'],
      ['RP', 'Rheinland-Pfalz', 49.9, 7.45, 'Westen'], ['SL', 'Saarland', 49.38, 6.95, 'Westen'], ['BW', 'Baden-Württemberg', 48.55, 9.05, 'Süden'], ['BY', 'Bayern', 48.95, 11.45, 'Süden']],
    eu: [['PT', 'Portugal', 39.6, -8.0, 'Südeuropa'], ['ES', 'Spanien', 40.3, -3.7, 'Südeuropa'], ['FR', 'Frankreich', 46.6, 2.4, 'Westeuropa'], ['IE', 'Irland', 53.2, -8.0, 'Nordeuropa'],
      ['BE', 'Belgien', 50.6, 4.6, 'Westeuropa'], ['NL', 'Niederlande', 52.2, 5.6, 'Westeuropa'], ['LU', 'Luxemburg', 49.8, 6.1, 'Westeuropa'], ['DE', 'Deutschland', 51.1, 10.4, 'Westeuropa'],
      ['DK', 'Dänemark', 55.9, 10.0, 'Nordeuropa'], ['SE', 'Schweden', 61.5, 15.2, 'Nordeuropa'], ['FI', 'Finnland', 63.0, 26.0, 'Nordeuropa'], ['EE', 'Estland', 58.7, 25.5, 'Nordeuropa'],
      ['LV', 'Lettland', 56.9, 24.8, 'Nordeuropa'], ['LT', 'Litauen', 55.3, 23.9, 'Nordeuropa'], ['PL', 'Polen', 52.1, 19.4, 'Osteuropa'], ['CZ', 'Tschechien', 49.8, 15.5, 'Osteuropa'],
      ['SK', 'Slowakei', 48.7, 19.7, 'Osteuropa'], ['AT', 'Österreich', 47.6, 14.1, 'Westeuropa'], ['HU', 'Ungarn', 47.2, 19.4, 'Osteuropa'], ['SI', 'Slowenien', 46.1, 14.8, 'Südeuropa'],
      ['HR', 'Kroatien', 45.3, 15.8, 'Südeuropa'], ['IT', 'Italien', 42.8, 12.5, 'Südeuropa'], ['MT', 'Malta', 35.9, 14.4, 'Südeuropa'], ['GR', 'Griechenland', 39.3, 22.0, 'Südeuropa'],
      ['CY', 'Zypern', 35.1, 33.2, 'Südeuropa'], ['RO', 'Rumänien', 45.9, 25.0, 'Osteuropa'], ['BG', 'Bulgarien', 42.7, 25.3, 'Osteuropa']]
  };
  /* Namen, die im Satz einen Artikel brauchen */
  const IN_R = { 'de:SL': 'im Saarland', 'eu:NL': 'in den Niederlanden', 'eu:SK': 'in der Slowakei' };
  const KK = { MAX: 200, FL: 0.85 };
  const gross1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  /* runder Wert für die Größenlegende: höchstens x, Stufen 1, 2, 2,5 und 5 */
  KK.rundAb = (x) => { if (!(x > 0)) return 0; const e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e; return (m >= 5 ? 5 : m >= 2.5 ? 2.5 : m >= 2 ? 2 : 1) * e; };
  /* Spalte nach Schlüssel oder Bezeichnung (auch nachträglich ergänzte Spalten wie „x“, „y“, „Gruppe“) */
  KK.spalte = (B, namen) => { const sp = B.spalten(), n2 = (s) => norm(s).replace(/\s*\(.*$/, ''); const s = sp.find((q) => namen.includes(n2(q.k))) || sp.find((q) => namen.includes(n2(q.label))); return s ? s.k : null; };
  KK.zahl = (v) => (GS.fehlt(v) ? null : (typeof v === 'number' || /\d/.test(String(v)) ? GS.num(v) : NaN));
  KK.lesen = (B, karte) => {
    const L = LAGE[karte] || null, kX = KK.spalte(B, ['x']), kY = KK.spalte(B, ['y']), kG = KK.spalte(B, ['gruppe', 'group', norm(B.t('Gruppe'))]);
    const finde = (s) => L.find((k) => norm(k[0]) === norm(s) || norm(k[1]) === norm(s) || norm(B.t(k[1])) === norm(s));
    const M = new Map(), ohne = [], z = { fremd: [], ohneWert: 0, unsinn: 0, neg: 0, ohneXY: 0, doppelt: 0, vj: 0 };
    B.zeilen().forEach((r) => {
      const name = txt(r.region); if (!name) return;
      let o;
      if (L) { const k = finde(name); if (!k) { z.fremd.push(name); return; } o = { code: k[0], name: B.t(k[1]), lat: k[2], lon: k[3], grp: B.t(k[4]), inR: IN_R[karte + ':' + k[0]] || '' }; }
      else {
        const x = KK.zahl(kX ? r[kX] : null), y = KK.zahl(kY ? r[kY] : null);
        if (x == null || y == null || !isFinite(x) || !isFinite(y)) { z.ohneXY++; return; }
        o = { code: name, name, lat: y, lon: x, grp: '', inR: '' };
      }
      if (kG && txt(r[kG])) o.grp = txt(r[kG]);
      const key = norm(o.code), v = KK.zahl(r.wert), p = KK.zahl(r.vorjahr);
      const grund = v == null ? 'ohneWert' : !isFinite(v) ? 'unsinn' : v < 0 ? 'neg' : '';
      if (grund) { z[grund]++; if (!M.has(key) && !ohne.some((q) => norm(q.code) === key)) ohne.push(Object.assign(o, { r })); return; }
      const pv = p != null && isFinite(p) && p > 0 ? p : null; if (p != null && pv == null) z.vj++;
      const alt = M.get(key);
      if (alt) { alt.v += v; alt.p = alt.p != null && pv != null ? alt.p + pv : null; z.doppelt++; return; }
      M.set(key, Object.assign(o, { v, p: pv, r }));
    });
    if (z.fremd.length) B.warnung('Nicht erkannt und nicht gezeigt: {r}.', { r: z.fremd.slice(0, 5).join(', ') });
    if (z.ohneXY) warnN(B, z.ohneXY, 'Für die freie Karte fehlen bei einer Zeile die Zahlen in den Spalten „x“ und „y“.', 'Für die freie Karte fehlen bei {n} Zeilen die Zahlen in den Spalten „x“ und „y“.');
    if (z.ohneWert) warnN(B, z.ohneWert, 'Eine Region ohne Wert erscheint als leerer Ring.', '{n} Regionen ohne Wert erscheinen als leerer Ring.');
    if (z.unsinn) warnN(B, z.unsinn, 'Ein Wert ist keine Zahl; die Region erscheint als leerer Ring.', '{n} Werte sind keine Zahl; die Regionen erscheinen als leerer Ring.');
    if (z.neg) warnN(B, z.neg, 'Ein negativer Wert lässt sich nicht als Kreisfläche zeigen; die Region erscheint als leerer Ring.', '{n} negative Werte lassen sich nicht als Kreisfläche zeigen; die Regionen erscheinen als leerer Ring.');
    if (z.doppelt) warnN(B, z.doppelt, 'Eine Region kommt mehrfach vor; ihre Werte wurden addiert.', '{n} Regionen kommen mehrfach vor; ihre Werte wurden addiert.');
    if (z.vj) warnN(B, z.vj, 'Ein Vorjahreswert ist null, negativ oder keine Zahl; dort fehlt die Veränderung.', '{n} Vorjahreswerte sind null, negativ oder keine Zahl; dort fehlt die Veränderung.');
    let R = Array.from(M.values());
    if (R.length > KK.MAX) { B.warnung('Gezeigt werden die {m} größten von {n} Regionen.', { m: KK.MAX, n: R.length }); R = R.slice().sort((a, b) => b.v - a.v).slice(0, KK.MAX); }
    const mitW = new Set(R.map((x) => norm(x.code))), ohne2 = ohne.filter((x) => !mitW.has(norm(x.code))); ohne.length = 0; ohne.push(...ohne2);
    const da = new Set(R.map((x) => norm(x.code)).concat(ohne.map((x) => norm(x.code))));
    /* Regionen der Karte ohne Zeile bleiben als leerer Ring sichtbar, damit der Umriss erhalten bleibt */
    if (L) L.forEach((k) => { if (!da.has(norm(k[0]))) ohne.push({ code: k[0], name: B.t(k[1]), lat: k[2], lon: k[3], grp: B.t(k[4]), r: null }); });
    R.forEach((x, i) => { x.i = i; }); ohne.forEach((x, i) => { x.i = i; });
    return { R, ohne };
  };

  GS.modul({
    key: 'kreiskarte', gruppe: 'struktur', name: 'Werte je Region als Kreiskartogramm (Dorling)', symbol: 'netz',
    kurz: 'Mengen je Bundesland, je Land der Europäischen Union oder je frei platzierter Region als flächentreue Kreise an ihrer ungefähren Lage, ohne Kartengeometrie: Große Regionen werden groß, kleine gehen nicht unter. Berechnet Summe, Anteil der drei größten, Konzentration (Herfindahl) und mit Vorjahr die Veränderung je Region; Farbe und ▲▼ zeigen Zuwachs und Rückgang, daneben die Rangliste.',
    daten: { spalten: [{ k: 'region', label: 'Region (Kürzel oder Name)', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }, { k: 'vorjahr', label: 'Vorjahr (optional)', typ: 'zahl' }] },
    felder: [
      { k: 'karte', typ: 'auswahl', label: 'Karte', std: 'de', opt: [['de', 'Deutschland: Bundesländer'], ['eu', 'Europäische Union: Länder'], ['frei', 'Frei: Lage aus den Spalten „x“ und „y“']] },
      { k: 'faerbung', typ: 'auswahl', label: 'Färbung', std: 'veraenderung', opt: [['veraenderung', 'nach Veränderung zum Vorjahr, falls angegeben'], ['einheitlich', 'einheitlich'], ['gruppe', 'nach Gruppe (Großregion oder Spalte „Gruppe“)']] },
      { k: 'beschriftung', typ: 'auswahl', label: 'Beschriftung', std: 'alle', opt: [['alle', 'alle Regionen, soweit Platz ist'], ['groesste', 'nur die größten Regionen']] },
      { k: 'was', typ: 'text', label: 'Was gezählt wird (Mehrzahl)', std: '', hilfe: 'zum Beispiel Ladepunkte; erscheint im Kernsatz' },
      { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel Mio. Euro; leer bei Anzahlen' },
      { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }],
    plaene: [['std', 'Lage, Kreisflächen, größte Regionen, Veränderung, Aussage'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Bundesländer haben 57 % der Ladepunkte; am stärksten wächst Brandenburg mit 41 %', untertitel: 'Öffentliche Ladepunkte für Elektroautos je Bundesland, Farbe nach Veränderung zum Vorjahr', quelle: 'Erhebung der Ladepunkte, Beispieldaten',
      felder: { karte: 'de', faerbung: 'veraenderung', beschriftung: 'alle', was: 'Ladepunkte', einheit: '' },
      daten: { spalten: [{ k: 'region', label: 'Bundesland (Kürzel)', typ: 'text' }, { k: 'wert', label: 'Ladepunkte gesamt', typ: 'zahl' }, { k: 'vorjahr', label: 'Vorjahr', typ: 'zahl' }],
        zeilen: [['BY', 32418, 26190], ['NW', 29705, 24860], ['BW', 27933, 23015], ['NI', 16842, 13597], ['HE', 10912, 9203], ['RP', 6127, 5084], ['BE', 5904, 4990], ['SN', 5611, 4682],
          ['SH', 5236, 4318], ['BB', 4093, 2903], ['TH', 2914, 2421], ['ST', 2738, 2265], ['HH', 2581, 2733], ['MV', 2307, 1876], ['SL', 1288, 1092], ['HB', 762, 801]] }
    },
    build(g, B) {
      const T = B.T, BX = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan === 'std', ein = D.einheit(B), was = txt(B.f('was', ''));
      const karte = ['de', 'eu', 'frei'].includes(B.f('karte', 'de')) ? B.f('karte', 'de') : 'de', frei = karte === 'frei';
      const { R, ohne } = KK.lesen(B, karte), n = R.length;
      if (!n) return B.warnung(frei ? 'Keine Region mit Wert und Lage: Die freie Karte braucht die Spalten „region“, „wert“, „x“ und „y“.' : 'Keine Region erkannt. Erwartet werden Kürzel wie {k} oder die Namen.', { k: frei ? '' : LAGE[karte].slice(0, 3).map((k) => k[0]).join(', ') });
      const NOMEN = { de: ['Bundesland', 'Bundesländer', 'Bundesländern'], eu: ['Land', 'Länder', 'Ländern'], frei: ['Region', 'Regionen', 'Regionen'] }[karte], N1 = B.t(NOMEN[0]), NM = B.t(NOMEN[1]), ND = B.t(NOMEN[2]);
      /* ---------- Auswertung */
      const S = GS.sum(R.map((r) => r.v)); if (!(S > 0)) return B.warnung('Alle Werte sind null: Die Kreisflächen brauchen positive Werte.');
      const dec = D.dec(B, R.map((r) => r.v)), ord = R.slice().sort((a, b) => b.v - a.v || a.i - b.i);
      ord.forEach((r, j) => { r.rang = j + 1; r.ant = r.v / S; });
      const nTop = n >= 4 ? 3 : 1, top = ord.slice(0, nTop), tAnt = GS.sum(top.map((r) => r.ant)), tSum = GS.sum(top.map((r) => r.v));
      const hhi = GS.sum(R.map((r) => r.ant * r.ant)), hhiN = n > 1 ? (hhi - 1 / n) / (1 - 1 / n) : 1, konz = hhiN < 0.1 ? B.t('gering') : hhiN < 0.25 ? B.t('mittel') : B.t('hoch');
      const sv = R.map((r) => r.v).sort((a, b) => a - b), med = n % 2 ? sv[(n - 1) / 2] : (sv[n / 2 - 1] + sv[n / 2]) / 2, ueberMed = R.filter((r) => r.v > med).length, mittel = S / n, ueberMit = R.filter((r) => r.v > mittel + 1e-12).length;
      const mitVj = R.filter((r) => r.p > 0); mitVj.forEach((r) => { r.d = (r.v - r.p) / r.p; });
      if (mitVj.length && mitVj.length < n) warnN(B, n - mitVj.length, 'Bei einer Region fehlt das Vorjahr und damit die Veränderung.', 'Bei {n} Regionen fehlt das Vorjahr und damit die Veränderung.');
      const Sv = GS.sum(mitVj.map((r) => r.v)), Sp = GS.sum(mitVj.map((r) => r.p)), dGes = Sp > 0 ? (Sv - Sp) / Sp : 0;
      mitVj.forEach((r) => { r.beitrag = Math.abs(Sv - Sp) > 1e-12 ? (r.v - r.p) / (Sv - Sp) : 0; });
      const zuw = mitVj.slice().sort((a, b) => b.d - a.d || b.v - a.v), best = zuw[0], minus = zuw.filter((r) => r.d < -1e-12).reverse();
      /* Färbung */
      let farbe = B.f('faerbung', 'veraenderung'); if (!['veraenderung', 'einheitlich', 'gruppe'].includes(farbe)) farbe = 'veraenderung';
      if (farbe === 'veraenderung' && !mitVj.length) farbe = 'einheitlich';
      let Gr = [];
      if (farbe === 'gruppe') {
        const m = new Map(); R.forEach((r) => { const k = r.grp || B.t('Ohne Gruppe'); r.gk = k; if (!m.has(k)) m.set(k, { name: k, v: 0, n: 0 }); m.get(k).v += r.v; m.get(k).n++; });
        Gr = Array.from(m.values()).sort((a, b) => b.v - a.v); Gr.forEach((q, gi) => { q.gi = gi; q.col = B.ser(gi); q.ant = q.v / S; });
        if (Gr.length > T.series.length) B.warnung('Mehr Gruppen als Farben: Farben wiederholen sich, die Zeichenerklärung nennt die Gruppen.');
        if (frei && !R.some((r) => r.grp)) { B.warnung('Keine Gruppen: Ergänzen Sie eine Spalte „Gruppe“; die Kreise sind einheitlich gefärbt.'); farbe = 'einheitlich'; Gr = []; }
      }
      const dMin = Math.min(0, ...mitVj.map((r) => r.d)), dMax = Math.max(0, ...mitVj.map((r) => r.d)), dAbs = Math.max(Math.abs(dMin), dMax) || 1;
      const divF = (d) => 0.5 + 0.5 * Math.sign(d) * Math.min(1, 0.85 * Math.pow(Math.min(1, Math.abs(d) / dAbs), 0.6) + 0.15 * Math.min(1, Math.abs(d) / 0.01));
      const basis = T.c.primary, neutralRing = T.c.lineStrong;
      const fuell = (r) => (farbe === 'veraenderung' ? (r.d != null ? stufe(T.div, divF(r.d)) : T.c.compare) : farbe === 'gruppe' ? Gr.find((q) => q.name === r.gk).col : basis);
      const rand = (f) => (GS.kontrast(f, T.c.bg) < 2 ? T.c.lineStrong : T.c.bg);
      const pfeil = (d) => (d > 1e-12 ? '▲' : d < -1e-12 ? '▼' : '■');
      const dText = (d) => pfeil(d) + ' ' + pz(Math.abs(d));
      const inR = (r) => (r.inR ? B.t(r.inR) : B.t('in {r}', { r: r.name }));
      const inListe = (a) => { const pl = a.filter((r) => !r.inR), sp = a.filter((r) => r.inR); return aufz(B, (pl.length ? [B.t('in {r}', { r: aufz(B, pl.map((r) => r.name)) })] : []).concat(sp.map((r) => B.t(r.inR)))); };
      const wasT = was || ein || B.t('Wert'), summeT = ein ? D.ztext(S, dec, ein) : was ? B.t('{v} {w}', { v: GS.fmt(S, dec), w: was }) : GS.fmt(S, dec);
      /* ---------- Kernsatz */
      const s1 = nTop === 3 ? (was ? B.t('der {w} entfallen auf drei {N}: {a}.', { w: was, N: NM, a: aufz(B, top.map((r) => r.name)) }) : B.t('der Summe entfallen auf drei {N}: {a}.', { N: NM, a: aufz(B, top.map((r) => r.name)) }))
        : (was ? B.t('der {w} entfallen auf {a}.', { w: was, a: top[0].name }) : B.t('der Summe entfallen auf {a}.', { a: top[0].name }));
      let s2 = '', s3 = '';
      if (mitVj.length) {
        if (dGes > 5e-4) s2 = best && best.d > 0 && mitVj.length > 1 ? B.t('Gegenüber dem Vorjahr wächst die Summe um {d}, am stärksten {r} mit {x}.', { d: pz(dGes, 1), r: inR(best), x: pz(best.d) }) : B.t('Gegenüber dem Vorjahr wächst die Summe um {d}.', { d: pz(dGes, 1) });
        else if (dGes < -5e-4) s2 = B.t('Gegenüber dem Vorjahr sinkt die Summe um {d}.', { d: pz(-dGes, 1) }) + (best && best.d > 0 && mitVj.length > 1 ? ' ' + B.t('Am stärksten wächst der Wert {r} mit {x}.', { r: inR(best), x: pz(best.d) }) : '');
        else s2 = Math.abs(Sv - Sp) < 1e-9 ? B.t('Gegenüber dem Vorjahr bleibt die Summe gleich.') : B.t('Gegenüber dem Vorjahr bleibt die Summe nahezu gleich.');
        if (mitVj.length > 1) s3 = !minus.length ? B.t('Einen Rückgang gibt es nirgends.') : minus.length === 1 ? B.t('Einen Rückgang gibt es nur {r}.', { r: inR(minus[0]) })
          : minus.length <= 3 ? B.t('Einen Rückgang gibt es {r}.', { r: inListe(minus) }) : B.t('Einen Rückgang gibt es in {n} {N}, am stärksten {r} mit {x}.', { n: GS.fmt(minus.length), N: ND, r: inR(minus[0]), x: pz(-minus[0].d) });
      }
      const zahl = pz(nTop === 3 ? tAnt : top[0].ant, 0), zahlEl = { wert: Math.round((nTop === 3 ? tAnt : top[0].ant) * 100), dec: 0, suffix: GS.einheitSuffix('%') };
      const kernText = [s1, s2, s3].filter(Boolean).join(' ');
      /* ---------- Schritte */
      const mitF = farbe !== 'einheitlich', sW = plan ? 1 : 0, sT = plan && nTop === 3 ? 2 : sW, sF = plan && mitF ? sT + 1 : sT, sK = plan ? sF + 1 : 0;
      if (plan) {
        B.schritt(0, B.t('Lage der Regionen')); B.schritt(sW, B.t('Kreisfläche nach Wert')); if (sT !== sW) B.schritt(sT, B.t('Die drei größten'));
        if (mitF) B.schritt(sF, farbe === 'gruppe' ? B.t('Gruppen') : B.t('Veränderung zum Vorjahr')); B.schritt(sK, B.t('Aussage'));
        unterschrift(B, 0, B.t('Ein Kreis je {E} an der ungefähren Lage; noch sind alle Kreise gleich groß.', { E: N1 }));
        unterschrift(B, sW, B.t('Die Fläche jedes Kreises zeigt den Wert; zusammen sind es {s}.', { s: summeT }));
        if (sT !== sW) unterschrift(B, sT, B.t('Auf die drei größten {N} entfallen {p} der Summe.', { N: NM, p: pz(tAnt, 0) }));
        if (mitF) unterschrift(B, sF, farbe === 'gruppe' ? B.t('Farbe nach Gruppe; den größten Anteil hat die Gruppe {g} mit {p}.', { g: Gr[0].name, p: pz(Gr[0].ant, 0) }) : s2);
      }
      /* ---------- Aufteilung: Karte links, Rangliste rechts, Kernsatz unten; schmale Flächen: Rangliste unter der Karte */
      const eng = BX.w < 1250, kM = kernMass(B, zahl, kernText, BX.w), oben = BX.h - kM.h - 26;
      const rh = Math.round(lab * 1.6), kopfH = sm * 1.35 * 2 + 12, engH = kopfH + (nTop === 3 ? 4 * rh + 14 : rh) + 6, mitPan = !eng || oben - engH - 20 >= 300;
      const pW = eng ? Math.min(BX.w, 640) : GS.clamp(BX.w * 0.28, 380, 520);
      const map = eng ? { x: BX.x, y: BX.y, w: BX.w, h: mitPan ? oben - engH - 20 : oben } : { x: BX.x, y: BX.y, w: BX.w - pW - 56, h: oben };
      const pan = eng ? { x: BX.x, y: map.y + map.h + 20, w: pW, h: mitPan ? engH : 0 } : { x: BX.x + BX.w - pW, y: BX.y, w: pW, h: oben };
      /* schmale Flächen: Zeichenerklärungen, die in der Karte keinen Platz finden, neben der Rangliste */
      const legS = eng && BX.w - pW - 40 >= 200 ? { x: BX.x + pW + 40, y: pan.y, w: BX.w - pW - 40, h: pan.h } : null;
      /* ---------- Lage: Projektion (Länge mit cos der mittleren Breite), Norden oben */
      const alle = R.map((r) => ({ r, leer: false })).concat(ohne.map((r) => ({ r, leer: true })));
      const lat0 = GS.sum(alle.map((a) => a.r.lat)) / alle.length, cosB = frei ? 1 : Math.cos(lat0 * Math.PI / 180);
      alle.forEach((a) => { a.gx = a.r.lon * cosB; a.gy = -a.r.lat; });
      const gx0 = GS.min(alle.map((a) => a.gx)), gx1 = GS.max(alle.map((a) => a.gx)), gy0 = GS.min(alle.map((a) => a.gy)), gy1 = GS.max(alle.map((a) => a.gy));
      const vMax = ord[0].v, mg = Math.min(map.w, map.h) * 0.12, gs = Math.min((map.w - 2 * mg) / Math.max(1e-9, gx1 - gx0), (map.h - 2 * mg) / Math.max(1e-9, gy1 - gy0));
      const gsF = isFinite(gs) && gs < 1e12 ? gs : 1, mcx = map.x + map.w / 2, mcy = map.y + map.h / 2;
      alle.forEach((a) => { a.ax = mcx + (a.gx - (gx0 + gx1) / 2) * (gx1 > gx0 ? gsF : 0); a.ay = mcy + (a.gy - (gy0 + gy1) / 2) * (gy1 > gy0 ? gsF : 0); });
      /* Radien: Kreisfläche proportional zum Wert; Gesamtfläche etwa die Hälfte der Fläche, die die Lagen aufspannen */
      const aw = Math.max(map.w * 0.35, (gx1 - gx0) * gsF), ah = Math.max(map.h * 0.35, (gy1 - gy0) * gsF), sumF = GS.sum(R.map((r) => r.v / vMax));
      const rMax0 = Math.min(Math.sqrt(KK.FL * GS.clamp(Math.sqrt(16 / alle.length), 0.55, 1) * aw * ah / (Math.PI * Math.max(1e-9, sumF))), Math.min(map.w, map.h) * 0.22), RING = 6;
      alle.forEach((a) => { a.rad = a.leer || !(a.r.v > 0) ? RING : Math.max(2.5, rMax0 * Math.sqrt(a.r.v / vMax)); a.x = a.ax; a.y = a.ay; });
      /* Kollisionen auflösen: Zug zur eigenen Lage plus Kollision, deterministisch */
      const TICKS = 300, rnd = zufall(244), luecke = 3;
      const sim = d3.forceSimulation(alle).randomSource(rnd).alpha(1).alphaMin(0.001).alphaDecay(1 - Math.pow(0.001, 1 / TICKS)).velocityDecay(0.35)
        .force('x', d3.forceX((a) => a.ax).strength(0.09)).force('y', d3.forceY((a) => a.ay).strength(0.09))
        .force('kollision', d3.forceCollide((a) => a.rad + luecke).strength(0.85).iterations(4)).stop();
      for (let t = 0; t < TICKS; t++) sim.tick();
      /* einpassen: gleichmäßig skalieren (Lage und Radius), damit das Bild die Fläche nutzt; Platz für Beschriftungen unter kleinen Kreisen */
      const pv = sm * 1.35, inn = { x: map.x + 6, y: map.y + 4, w: map.w - 12, h: map.h - 8 - pv };
      const bx0 = GS.min(alle.map((a) => a.x - a.rad)), bx1 = GS.max(alle.map((a) => a.x + a.rad)), by0 = GS.min(alle.map((a) => a.y - a.rad)), by1 = GS.max(alle.map((a) => a.y + a.rad));
      const sk = GS.clamp(Math.min(inn.w / Math.max(1, bx1 - bx0), inn.h / Math.max(1, by1 - by0)), 0.3, 1.6), bcx = (bx0 + bx1) / 2, bcy = (by0 + by1) / 2;
      const ccx = inn.x + inn.w / 2, ccy = inn.y + inn.h / 2;
      alle.forEach((a) => { a.x = ccx + (a.x - bcx) * sk; a.y = ccy + (a.y - bcy) * sk; a.rad = a.leer || !(a.r.v > 0) ? RING : a.rad * sk; a.ax = ccx + (a.ax - bcx) * sk; a.ay = ccy + (a.ay - bcy) * sk; });
      const rMax = rMax0 * sk;
      const P = alle.map((a) => ({ x: a.x, y: a.y, r: a.rad })); entflechten(P, inn, luecke, 150); alle.forEach((a, i) => { a.x = P[i].x; a.y = P[i].y; });
      /* Ausgangsbild: gleich große Punkte an der Lage, ohne Überlappung */
      const r0 = Math.max(16, Math.ceil(GS.textW('MM', sm, 700, T) / 2) + 7);
      const ex0 = GS.min(alle.map((a) => a.x)), ex1 = GS.max(alle.map((a) => a.x)), ey0 = GS.min(alle.map((a) => a.y)), ey1 = GS.max(alle.map((a) => a.y));
      const ax0 = GS.min(alle.map((a) => a.ax)), ax1 = GS.max(alle.map((a) => a.ax)), ay0 = GS.min(alle.map((a) => a.ay)), ay1 = GS.max(alle.map((a) => a.ay));
      const s0 = Math.min(ax1 > ax0 ? (ex1 - ex0) / (ax1 - ax0) : 1e9, ay1 > ay0 ? (ey1 - ey0) / (ay1 - ay0) : 1e9), s0f = s0 < 1e8 ? Math.max(1, s0) : 1;
      const P0 = alle.map((a) => ({ x: (ex0 + ex1) / 2 + (a.ax - (ax0 + ax1) / 2) * s0f, y: (ey0 + ey1) / 2 + (a.ay - (ay0 + ay1) / 2) * s0f, r: a.leer ? RING + 2 : r0 }));
      entflechten(P0, { x: map.x + 4, y: map.y + 4, w: map.w - 8, h: map.h - 8 }, 4, 150); alle.forEach((a, i) => { a.x0 = P0[i].x; a.y0 = P0[i].y; });
      const KR = alle.filter((a) => !a.leer), KL = alle.filter((a) => a.leer);
      KR.forEach((a) => { a.f1 = fuell(a.r); });
      /* ---------- Zeichenerklärungen: in eine freie Ecke der Karte, sonst unten in die Spalte */
      /* Größen der Zeichenerklärungen vorab, damit der Kreishaufen links Platz für sie lassen kann */
      let lv = [KK.rundAb(vMax), KK.rundAb(vMax / 4), KK.rundAb(vMax / 16)].filter((v, i, a) => v > 0 && a.indexOf(v) === i);
      const rL = (v) => rMax * Math.sqrt(v / vMax);
      lv = lv.filter((v, i) => i === 0 || 2 * (rL(lv[i - 1]) - rL(v)) >= sm * 1.1 || false);
      const lvT = (v) => GS.fmt(v, GS.decFor([v])), lvW = GS.max(lv.map((v) => GS.textW(lvT(v), sm, 400, T))) + 4, R1 = rL(lv[0]);
      const gTitel = B.t('Kreisfläche: {w}', { w: wasT }), gTW = GS.textW(gTitel, sm, 700, T);
      const gW = Math.ceil(Math.max(2 * R1 + 16 + lvW, gTW + 4)), gH = Math.ceil(sm * 2.1 + 2 * R1 + 4 + (KL.length ? sm * 1.6 : 0));
      let fW = 0, fH = 0;
      const ohneVj = farbe === 'veraenderung' && R.some((r) => r.v > 0 && r.d == null);
      if (farbe === 'veraenderung') { fW = Math.ceil(Math.max(252, GS.textW(B.t('Veränderung zum Vorjahr'), sm, 700, T) + 4)); fH = Math.ceil(sm * 1.5 + 18 + 8 + sm * 1.3 + (ohneVj ? sm * 1.5 : 0)); }
      if (farbe === 'gruppe') { fW = Math.ceil(Math.min(map.w * 0.4, Math.max(GS.textW(B.t('Anteil je Gruppe'), sm, 700, T) + 4, 30 + GS.max(Gr.map((q) => GS.textW(B.t('{g} · {p}', { g: q.name, p: pz(q.ant, 0) }), sm, 400, T))) + 4))); fH = Math.ceil(sm * 1.5 + Gr.length * sm * 1.45 + 4); }
      {
        const legW = Math.max(gW, mitF ? fW : 0) + 36, hx0 = GS.min(alle.map((a) => a.x - a.rad)), hx1 = GS.max(alle.map((a) => a.x + a.rad)), ziel = (map.x + legW + map.x + map.w) / 2;
        if (hx1 - hx0 <= map.w - legW - 12) { const dx = GS.clamp(ziel - (hx0 + hx1) / 2, map.x + legW - hx0, map.x + map.w - 6 - hx1); if (dx > 0) alle.forEach((a) => { a.x += dx; a.x0 += dx; }); }
      }
      const kreise = alle.map((a) => ({ x: a.x, y: a.y, r: a.rad, a })), belegt = [];
      const frei1 = (b) => innen(b, map) && !kreise.some((c) => kreisTrifft(c, b, 8)) && !belegt.some((q) => trifft(b, q, 12));
      const ecke = (w, h, folge) => { const pos = { ol: [map.x, map.y], or: [map.x + map.w - w, map.y], ul: [map.x, map.y + map.h - h], ur: [map.x + map.w - w, map.y + map.h - h], ml: [map.x, map.y + (map.h - h) / 2], mr: [map.x + map.w - w, map.y + (map.h - h) / 2] }; for (const k of folge) { const b = { x: pos[k][0], y: pos[k][1], w, h }; if (frei1(b)) { belegt.push(b); return b; } } return null; };
      /* Größenlegende (verschachtelte Kreise mit runden Werten) und Farblegende */
      const gBox = ecke(gW, gH, ['ul', 'ur', 'ol', 'or', 'ml', 'mr']);
      const fBox = mitF ? ecke(fW, fH, ['ol', 'or', 'ul', 'ur', 'ml', 'mr']) : null;
      /* ---------- Beschriftungen: im Kreis Kürzel, Wert und Veränderung, soweit Platz ist; sonst neben dem Kreis ohne Führungslinie */
      const mitD = farbe === 'veraenderung', alleB = B.f('beschriftung', 'alle') !== 'groesste', nGross = Math.max(5, Math.ceil(n / 3)), lh = 1.12, lhEng = 0.86;
      const passt = (a, zeilen) => { const ein1 = zeilen.length === 1, w = GS.max(zeilen.map((z) => GS.textW(z.t, z.s, z.w, T))) + (ein1 ? 4 : 6), h = ein1 ? zeilen[0].s * 0.8 : GS.sum(zeilen.map((z) => z.s * (zeilen.eng ? lhEng : lh))); /* eine Zeile: Höhe der Großbuchstaben genügt */ return (w / 2) * (w / 2) + (h / 2) * (h / 2) <= Math.pow(a.rad * 0.97, 2) ? { w, h } : null; };
      /* freier Platz neben einem Kreis: Richtungen von unten über die Seiten nach oben; Abstand zu fremden Kreisen bevorzugt */
      const abstand = (c, b) => { const qx = GS.clamp(c.x, b.x, b.x + b.w), qy = GS.clamp(c.y, b.y, b.y + b.h); return Math.hypot(c.x - qx, c.y - qy) - c.r; };
      const WINKEL = [90, 270, 0, 180, 40, 140, 320, 220, 15, 165, 345, 195], WINKEL_Z = [0, 180, 15, 345, 165, 195, 40, 320, 140, 220, 90, 270];
      const neben = (a, tw, wl, streng) => {
        const th = Math.ceil(sm * 1.25), rr = a.rad; let best = null;
        [3, 9].forEach((ab, ai) => (wl || WINKEL).forEach((wk, wi) => {
          const c = Math.cos(wk * Math.PI / 180), sn = Math.sin(wk * Math.PI / 180), mx = a.x + c * (rr + ab), my = a.y + sn * (rr + ab);
          const al = Math.abs(c) < 0.3 ? 'center' : c > 0 ? 'left' : 'right', q = { x: al === 'center' ? mx - tw / 2 : al === 'left' ? mx : mx - tw, y: Math.abs(sn) < 0.3 ? my - th / 2 : sn > 0 ? my : my - th, w: tw, h: th, al };
          if (!innen(q, map) || kreise.some((k) => kreisTrifft(k, q, 1.5)) || belegt.some((o) => trifft(q, o, 3))) return;
          const fremd = Math.min(60, ...kreise.filter((k) => k.a !== a).map((k) => abstand(k, q))), sc = ai * 3 + wi * 0.5 + Math.max(0, 14 - fremd) * 1.5;
          if (streng && fremd < ab + streng) return; /* eindeutig: dem eigenen Kreis deutlich näher als jedem anderen */
          if (!best || sc < best.sc) best = Object.assign(q, { sc });
        }));
        return best;
      };
      /* neben() zählt freie Plätze, wenn zaehlen gesetzt ist */
      const nebenZahl = (a, tw) => { const th = Math.ceil(sm * 1.25), rr = a.rad; let z = 0; [3, 9].forEach((ab) => [90, 270, 0, 180, 40, 140, 320, 220, 15, 165, 345, 195].forEach((wk) => {
        const c = Math.cos(wk * Math.PI / 180), sn = Math.sin(wk * Math.PI / 180), mx = a.x + c * (rr + ab), my = a.y + sn * (rr + ab), al = Math.abs(c) < 0.3 ? 'center' : c > 0 ? 'left' : 'right';
        const q = { x: al === 'center' ? mx - tw / 2 : al === 'left' ? mx : mx - tw, y: Math.abs(sn) < 0.3 ? my - th / 2 : sn > 0 ? my : my - th, w: tw, h: th };
        if (innen(q, map) && !kreise.some((k) => kreisTrifft(k, q, 1.5)) && !belegt.some((o) => trifft(q, o, 3))) z++; })); return z; };
      /* 1. im Kreis, soweit Platz ist */
      const offen = [];
      KR.forEach((a) => {
        const r = a.r; if (!(alleB || r.rang <= nGross)) return;
        const gr = a.rad >= 34 ? lab : sm, code = r.code, hatD = mitD && r.d != null;
        const C = { k: 'c', t: code, s: gr, w: 700 }, V = { k: 'v', t: GS.fmt(r.v, dec), s: sm, w: 400 }, Dz = hatD ? { k: 'd', t: dText(r.d), s: sm, w: 700 } : null;
        const varianten = hatD ? [[C, V, Dz], [C, Dz], [Object.assign({}, C, { t: code + ' ' + pfeil(r.d), t0: code })], [Object.assign({}, C, { s: sm, t: code + ' ' + pfeil(r.d), t0: code })], Object.assign([Object.assign({}, C, { s: sm }), { k: 'd', t: pfeil(r.d), s: sm, w: 700 }], { eng: true })] : [[C, V], [C], [Object.assign({}, C, { s: sm })]];
        for (const z of varianten) { const m = passt(a, z); if (m) { a.innen = { zeilen: z, w: m.w, h: m.h }; return; } }
        a.texte = hatD ? [code + ' ' + dText(r.d), code + ' ' + pfeil(r.d)] : [code]; offen.push(a);
      });
      /* 2. daneben ohne Führungslinie: zuerst die Kreise mit den wenigsten freien Plätzen; erst mit Veränderung, dann nur mit Zeichen */
      const rest = [];
      for (let stufeT = 0; stufeT < 2; stufeT++) {
        let L = offen.filter((a) => !a.aussen && a.texte[Math.min(stufeT, a.texte.length - 1)] && (stufeT === 0 || a.texte.length > 1));
        while (L.length) {
          L.forEach((a) => { a.tw = Math.ceil(GS.textW(a.texte[stufeT], sm, 700, T)) + 6; a.frei = nebenZahl(a, a.tw); });
          L.sort((p, q) => p.frei - q.frei || q.r.v - p.r.v); const a = L.shift();
          if (!a.frei) continue;
          /* Kürzel passt in den Kreis: nur eindeutige Plätze, sonst Kürzel im Kreis und Zeichen daneben (Schritt 3) */
          const imKreis = !!passt(a, [{ t: a.r.code, s: sm, w: 700 }]);
          if (imKreis && stufeT === 1) continue;
          const b = neben(a, a.tw, null, 6) || (imKreis ? null : neben(a, a.tw)); if (b) { belegt.push(b); a.aussen = { b, t: a.texte[stufeT], t0: a.r.code }; }
        }
      }
      offen.forEach((a) => { if (!a.aussen) rest.push(a); });
      /* 3. zuletzt das Kürzel im Kreis und das Zeichen der Veränderung daneben */
      let ohnePlatz = 0;
      rest.forEach((a) => {
        const r = a.r, C = { k: 'c', t: r.code, s: sm, w: 700 }, m = passt(a, [C]);
        if (!m) { if (alleB) ohnePlatz++; return; }
        a.innen = { zeilen: [C], w: m.w, h: m.h };
        if (mitD && r.d != null) { const zw = Math.ceil(GS.textW(pfeil(r.d), sm, 700, T)) + 4, b = neben(a, zw, WINKEL_Z, 3); if (b) { belegt.push(b); a.zeichen = b; } }
      });
      if (ohnePlatz) warnN(B, ohnePlatz, 'Ein Kürzel fand keinen freien Platz; Name und Wert stehen im Hinweis am Kreis.', '{n} Kürzel fanden keinen freien Platz; Name und Wert stehen im Hinweis am Kreis.');
      /* ---------- Hinweise */
      const tipR = (r) => GS.tip(r.name, [D.ztext(r.v, dec, ein) + (was && !ein ? ' ' + was : ''), B.t('Anteil an der Summe: {p}', { p: pz(r.ant, 1) }), B.t('Rang {r} von {n}', { r: r.rang, n }),
        r.p != null ? B.t('Vorjahr: {v}', { v: D.ztext(r.p, dec, ein) }) : null, r.d != null ? B.t('Veränderung: {d}', { d: pzS(r.d, 1) }) : null,
        r.beitrag != null && Math.abs(Sv - Sp) > 1e-12 ? B.t('Beitrag zur Veränderung der Summe: {p}', { p: pz(r.beitrag, 1) }) : null, farbe === 'gruppe' ? B.t('Gruppe: {g}', { g: r.gk }) : null]);
      /* ---------- Zeichnen: leere Ringe, Kreise, Beschriftungen */
      KL.forEach((a, j) => {
        const r = a.r, b0 = { cx: a.x0, cy: a.y0, r: RING + 2 }, b1 = { cx: a.x, cy: a.y, r: RING };
        B.circle(Object.assign({ id: 'o:' + r.i, fill: null, stroke: 'lineStrong', sw: 2, st: 0, ord: 0, dl: 0.02 * j, ef: 'einblenden', tip: GS.tip(r.name, [B.t('kein Wert')]), bind: r.r ? D.cellBind(r.r, B, 'wert') : undefined },
          plan ? Object.assign(b0, { zv: { [sW]: b1 } }) : b1));
      });
      KR.forEach((a, j) => {
        const r = a.r, f0 = plan ? basis : a.f1, tip = tipR(r), grp = 'r' + r.i, base = { tip, grp };
        const leerR = !(r.v > 0), zv = {}; if (plan) { zv[sW] = leerR ? { cx: a.x, cy: a.y, r: RING, fill: null, stroke: T.c.lineStrong, sw: 2 } : { cx: a.x, cy: a.y, r: a.rad }; if (mitF && !leerR) zv[sF] = { fill: a.f1, stroke: rand(a.f1) }; }
        B.circle(Object.assign({ id: 'c:' + r.i, cx: plan ? a.x0 : a.x, cy: plan ? a.y0 : a.y, r: plan ? r0 : (leerR ? RING : a.rad), fill: leerR && !plan ? null : f0, stroke: leerR && !plan ? 'lineStrong' : rand(f0), sw: leerR ? 2 : 1.5,
          st: 0, ord: 1, dl: 0.025 * j, ef: 'wachsen', wvon: 0, zv: plan ? zv : undefined, zvdl: plan ? 0.02 * (r.rang - 1) : 0, bind: D.cellBind(r.r, B, 'wert') }, base));
        /* Kürzel: im Ausgangsbild mitten im Punkt, danach an seinem Platz */
        const cw0 = Math.ceil(GS.textW(r.code, sm, 700, T)) + 6, cIn = cw0 <= 2 * r0 - 4;
        const c0 = cIn ? { x: a.x0 - r0, y: a.y0 - sm * 0.65, w: 2 * r0, h: sm * 1.3, size: sm, color: GS.auf(basis, T), align: 'center' } : { x: a.x0 - cw0 / 2, y: a.y0 + r0 + 2, w: cw0, h: sm * 1.3, size: sm, color: T.c.text, align: 'center' };
        let c1 = null, cF = null;
        if (a.innen) {
          const z = a.innen.zeilen, H = a.innen.h, zPre = z.filter((q) => q.k !== 'd'), zl = z.eng ? lhEng : lh, Hpre = GS.sum(zPre.map((q) => q.s * zl));
          /* Zeilenmitten; das Textfeld ist etwas höher als der Zeilenabstand */
          let yy = a.y - H / 2, yp = a.y - Hpre / 2; const pos = {}, posPre = {};
          z.forEach((q) => { pos[q.k] = yy + q.s * zl / 2 - q.s * 0.66; yy += q.s * zl; }); zPre.forEach((q) => { posPre[q.k] = yp + q.s * zl / 2 - q.s * 0.66; yp += q.s * zl; });
          const fin = (q) => ({ x: a.x - a.innen.w / 2 - 8, w: a.innen.w + 16, h: q.s * 1.32, size: q.s, align: 'center' });
          const C = z.find((q) => q.k === 'c');
          c1 = Object.assign(fin(C), { y: posPre.c, color: GS.auf(plan ? basis : a.f1, T) }); cF = Object.assign(fin(C), { y: pos.c, color: GS.auf(a.f1, T) });
          a.textC = { t0: C.t0 || C.t, t1: C.t, weight: 700 };
          const V = z.find((q) => q.k === 'v');
          if (V) {
            const vb = Object.assign(fin(V), { y: plan ? posPre.v : pos.v }), zvv = {}; if (plan && mitF) zvv[sF] = { y: pos.v, color: GS.auf(a.f1, T) };
            B.text(Object.assign({ id: 'lv:' + r.i, text: V.t, weight: 400, color: GS.auf(plan ? basis : a.f1, T), va: 'middle', maxLines: 1, st: sW, ord: 3, dl: 0.6, ef: 'einblenden', zv: plan && mitF ? zvv : undefined, bind: D.cellBind(r.r, B, 'wert') }, vb, base));
          }
          const Dq = z.find((q) => q.k === 'd');
          if (Dq) B.text(Object.assign({ id: 'ld:' + r.i, text: Dq.t, weight: 700, color: GS.auf(a.f1, T), va: 'middle', maxLines: 1, st: sF, ord: 3, dl: 0.3, ef: 'einblenden', bind: r.r && r.p != null ? D.cellBind(r.r, B, 'vorjahr') : undefined }, fin(Dq), { y: pos.d }, base));
        } else if (a.aussen) {
          const b = a.aussen.b; c1 = { x: b.x, y: b.y, w: b.w, h: b.h, size: sm, color: T.c.text, align: b.al }; cF = c1; a.textC = { t0: a.aussen.t0, t1: a.aussen.t, weight: 700 };
        }
        if (a.zeichen) { const b = a.zeichen; B.text(Object.assign({ id: 'lz:' + r.i, x: b.x, y: b.y, w: b.w, h: b.h, text: pfeil(r.d), size: sm, weight: 700, color: 'text', align: b.al, va: 'middle', maxLines: 1, st: sF, ord: 3, dl: 0.3, ef: 'einblenden' }, base)); }
        if (!c1) return;
        const tc = a.textC, endT = mitF ? tc.t1 : tc.t0, zvc = {};
        if (plan) { zvc[sW] = Object.assign({}, c1, { text: tc.t0, lines: [tc.t0] }); if (mitF) zvc[sF] = Object.assign({}, cF, { text: tc.t1, lines: [tc.t1] }); }
        B.text(Object.assign({ id: 'lc:' + r.i, weight: 700, va: 'middle', maxLines: 1, st: 0, ord: 2, dl: 0.025 * j + 0.15, ef: 'einblenden', bind: D.cellBind(r.r, B, 'region') },
          plan ? Object.assign({}, c0, { text: r.code, zv: zvc, zvdl: 0.02 * (r.rang - 1) }) : Object.assign({}, cF, { text: endT }), base));
      });
      /* Größenlegende */
      const zeichneGroesse = (b, s) => {
        const bs = { st: s, dim: false, ord: 8, ef: 'einblenden' }, cxL = b.x + R1 + 2, by = b.y + sm * 2.1 + 2 * R1;
        B.text(Object.assign({ id: 'lgg:t', x: b.x, y: b.y, w: b.w, text: gTitel, size: sm, weight: 700, color: 'muted', maxLines: 1 }, bs));
        lv.forEach((v, i) => {
          const rr = rL(v), ty = by - 2 * rr;
          B.circle(Object.assign({ id: 'lgg:c:' + i, cx: cxL, cy: by - rr, r: rr, fill: null, stroke: 'muted', sw: 1.5 }, bs));
          B.line(Object.assign({ id: 'lgg:l:' + i, x1: cxL, y1: ty, x2: cxL + R1 + 10, y2: ty, stroke: 'muted', sw: 1, role: 'tabelle' }, bs));
          B.text(Object.assign({ id: 'lgg:v:' + i, x: cxL + R1 + 14, y: ty, vAnchor: 'middle', text: lvT(v), size: sm, color: 'muted' }, bs));
        });
        if (KL.length) { const yy = by + sm * 0.9; B.circle(Object.assign({ id: 'lgg:o', cx: b.x + 9, cy: yy, r: RING, fill: null, stroke: 'lineStrong', sw: 2 }, bs)); B.text(Object.assign({ id: 'lgg:ot', x: b.x + 24, y: yy, vAnchor: 'middle', text: B.t('ohne Wert'), size: sm, color: 'muted' }, bs)); }
      };
      const zeichneFarbe = (b, s) => {
        const bs = { st: s, dim: false, ord: 8, ef: 'einblenden' };
        if (farbe === 'veraenderung') {
          B.text(Object.assign({ id: 'lgf:t', x: b.x, y: b.y, w: b.w, text: B.t('Veränderung zum Vorjahr'), size: sm, weight: 700, color: 'muted', maxLines: 1 }, bs));
          const nS = 8, sw0 = (b.w - 4) / nS, yS = b.y + sm * 1.5;
          GS.range(nS).forEach((i) => { const d = dMin + (dMax - dMin) * (i + 0.5) / nS; B.rect(Object.assign({ id: 'lgf:s:' + i, x: b.x + i * sw0, y: yS, w: sw0 - 1, h: 18, fill: stufe(T.div, divF(d)) }, bs)); });
          const yT = yS + 26;
          B.text(Object.assign({ id: 'lgf:a', x: b.x, y: yT, text: dMin < -1e-12 ? dText(dMin) : D.pz(0, 0), size: sm, color: 'muted' }, bs));
          B.text(Object.assign({ id: 'lgf:b', x: b.x + b.w - 4, y: yT, anchor: 'end', text: dText(dMax), size: sm, color: 'muted' }, bs));
          if (dMin < -1e-12 && dMax > 1e-12) { const x0 = b.x + (b.w - 4) * (0 - dMin) / (dMax - dMin); B.line(Object.assign({ id: 'lgf:0', x1: x0, y1: yS - 4, x2: x0, y2: yS + 22, stroke: 'text', sw: 2 }, bs)); }
          if (ohneVj) { const yy = yT + sm * 1.3 + sm * 0.75; B.circle(Object.assign({ id: 'lgf:o', cx: b.x + 9, cy: yy, r: 8, fill: T.c.compare }, bs)); B.text(Object.assign({ id: 'lgf:ot', x: b.x + 24, y: yy, vAnchor: 'middle', w: b.w - 24, text: B.t('ohne Vorjahr'), size: sm, color: 'muted', maxLines: 1 }, bs)); }
        } else if (farbe === 'gruppe') {
          B.text(Object.assign({ id: 'lgf:t', x: b.x, y: b.y, w: b.w, text: B.t('Anteil je Gruppe'), size: sm, weight: 700, color: 'muted', maxLines: 1 }, bs));
          Gr.forEach((q, i) => { const yy = b.y + sm * 1.5 + i * sm * 1.45 + sm * 0.7; B.circle(Object.assign({ id: 'lgf:g:' + i + ':p', cx: b.x + 10, cy: yy, r: 9, fill: q.col }, bs)); B.text(Object.assign({ id: 'lgf:g:' + i, x: b.x + 28, y: yy, vAnchor: 'middle', w: b.w - 28, text: B.t('{g} · {p}', { g: q.name, p: pz(q.ant, 0) }), size: sm, color: 'text', maxLines: 1 }, bs)); });
        }
      };
      /* ---------- Rangliste und Kennzahlen */
      const px = pan.x, pw = pan.w, bs0 = (s) => ({ st: s, dim: false });
      const kzN = eng ? 0 : 3 + (mitVj.length ? 1 : 0) + 1, kzH = kzN * sm * 1.6 + 24;
      const resG = gBox || eng ? 0 : gH + 20, resF = mitF && !fBox && !eng ? fH + 20 : 0;
      let y = pan.y;
      const frameH = nTop === 3 ? rh + 14 : 0, platzZ = Math.floor((pan.h - kopfH - (eng ? 0 : kzH) - resG - resF - frameH) / rh);
      const maxZ = eng ? (mitPan ? nTop : 0) : Math.max(0, Math.min(8, n, platzZ >= nTop ? platzZ : Math.floor((pan.h - kopfH - kzH - resG - resF) / rh)));
      const mitRahmen = nTop === 3 && maxZ >= 3 && (eng || platzZ >= nTop);
      if (maxZ) B.text(Object.assign({ id: 'rk:k', x: px, y, w: pw, text: frei ? B.t('Größte Regionen') : karte === 'eu' ? B.t('Größte Länder') : B.t('Größte Bundesländer'), size: sm, weight: 700, color: 'muted', maxLines: 1, ord: 0, ef: 'einblenden' }, bs0(sW))); y += sm * 1.35;
      if (maxZ) B.text(Object.assign({ id: 'rk:u', x: px, y, w: pw, text: gross1(B.t('{w} und Anteil an der Summe', { w: wasT })), size: sm, color: 'muted', maxLines: 1, ord: 0, ef: 'einblenden' }, bs0(sW))); y += sm * 1.35 + 12;
      const zeigR = ord.slice(0, maxZ), antW = Math.ceil(GS.textW(pz(0.888, 0), lab, 700, T)) + 6, valW = Math.ceil(GS.max(zeigR.map((r) => GS.textW(GS.fmt(r.v, dec), lab, 400, T))) || 40) + 6;
      const nameW = pw - 34 - valW - antW - 24, xV = px + pw - antW - 18, yTop0 = y;
      zeigR.forEach((r, j) => {
        const a = KR.find((q) => q.r === r), cyR = y + rh / 2, bs = Object.assign(bs0(j < nTop && nTop === 3 ? sW : sW), { ord: 1 + j, tip: tipR(r), grp: 'r' + r.i });
        const nm = GS.textW(r.name, lab, 400, T) <= nameW ? r.name : r.code;
        B.circle(Object.assign({ id: 'rk:' + j + ':p', cx: px + 13, cy: cyR, r: 9, fill: plan ? basis : a.f1, stroke: rand(plan ? basis : a.f1), sw: 1, ef: 'wachsen', wvon: 0, zv: plan && mitF ? { [sF]: { fill: a.f1, stroke: rand(a.f1) } } : undefined }, bs));
        B.text(Object.assign({ id: 'rk:' + j + ':n', x: px + 34, y: cyR, vAnchor: 'middle', w: nameW, text: nm, size: lab, weight: j < nTop ? 700 : 400, color: 'text', maxLines: 1, ef: 'einblenden', bind: D.cellBind(r.r, B, 'region') }, bs));
        B.text(Object.assign({ id: 'rk:' + j + ':v', x: xV, y: cyR, vAnchor: 'middle', anchor: 'end', text: GS.fmt(r.v, dec), size: lab, color: 'text', ef: 'zaehlen', zahl: { wert: r.v, dec }, bind: D.cellBind(r.r, B, 'wert') }, bs));
        B.text(Object.assign({ id: 'rk:' + j + ':a', x: px + pw, y: cyR, vAnchor: 'middle', anchor: 'end', text: pz(r.ant, 0), size: lab, weight: 700, color: 'text', ef: 'zaehlen', zahl: { wert: Math.round(r.ant * 100), dec: 0, suffix: GS.einheitSuffix('%') } }, bs));
        y += rh;
        if (j === 2 && mitRahmen) {
          /* Rahmen um die drei größten mit ihrer Summe (Rahmen ringsum, kein Balken am Rand) */
          const bsT = Object.assign(bs0(sT), { ord: 6 }), fy = yTop0 - 5;
          B.text(Object.assign({ id: 'rk:z:n', x: px + 34, y: y + rh / 2, vAnchor: 'middle', w: nameW, text: B.t('Zusammen'), size: lab, weight: 700, color: 'title', maxLines: 1, ef: 'einblenden' }, bsT));
          B.text(Object.assign({ id: 'rk:z:v', x: xV, y: y + rh / 2, vAnchor: 'middle', anchor: 'end', text: GS.fmt(tSum, dec), size: lab, color: 'title', ef: 'einblenden' }, bsT));
          B.text(Object.assign({ id: 'rk:z:a', x: px + pw, y: y + rh / 2, vAnchor: 'middle', anchor: 'end', text: pz(tAnt, 0), size: lab, weight: 700, color: 'title', ef: 'zaehlen', zahl: zahlEl }, bsT));
          B.line(Object.assign({ id: 'rk:z:l', x1: px + 8, y1: y + 2, x2: px + pw + 4, y2: y + 2, stroke: 'line', sw: 1.5, role: 'tabelle', ef: 'einblenden' }, bsT));
          B.rect(Object.assign({ id: 'rk:f', x: px - 8, y: fy, w: pw + 16, h: y + rh + 5 - fy, rx: 4, fill: null, stroke: 'primary', sw: 2, ef: 'einblenden' }, bsT));
          y += rh + 14;
        }
      });
      if (!eng) {
        y += 6; B.line(Object.assign({ id: 'kz:l', x1: px, y1: y, x2: px + pw, y2: y, stroke: 'line', sw: 1.5, role: 'tabelle', ord: 0, ef: 'einblenden' }, bs0(sW))); y += 14;
        const kz = (id, s, a, b, tip) => { const bw = Math.min(pw * 0.6, GS.textW(b, sm, 700, T) + 4); B.text(Object.assign({ id: 'kz:' + id + ':a', x: px, y, w: pw - bw - 14, text: a, size: sm, color: 'muted', maxLines: 1, ord: 7, ef: 'einblenden', tip }, bs0(s))); B.text(Object.assign({ id: 'kz:' + id + ':b', x: px + pw - bw, y, w: bw, text: b, size: sm, weight: 700, color: 'text', align: 'right', maxLines: 1, ord: 7, ef: 'einblenden', tip }, bs0(s))); y += sm * 1.6; };
        kz('s', sW, B.t('Summe'), summeT, GS.tip(B.t('Summe'), [B.tn(n, '1 Region mit Wert', '{n} Regionen mit Wert')]));
        kz('m', sW, B.t('Median'), B.t('{m} ({k} darüber)', { m: GS.fmt(med, dec), k: GS.fmt(ueberMed) }), GS.tip(B.t('Median'), [B.t('Die Hälfte der Regionen liegt darunter.')]));
        kz('a', sW, B.t('Mittelwert'), B.t('{m} ({k} darüber)', { m: GS.fmt(mittel, mittel < 100 ? 1 : 0), k: GS.fmt(ueberMit) }), GS.tip(B.t('Mittelwert'), [B.t('Liegen nur wenige Regionen über dem Mittelwert, ziehen einige große den Durchschnitt nach oben.')]));
        kz('h', sW, B.t('Konzentration (HHI)'), B.t('{h} ({s})', { h: GS.fmt(hhiN, 2), s: konz }), GS.tip(B.t('Herfindahl-Index'), [B.t('Summe der quadrierten Anteile: {h}', { h: GS.fmt(hhi, 3) }), B.t('normiert von 0 (alle gleich groß) bis 1 (alles in einer Region): {h}', { h: GS.fmt(hhiN, 3) })]));
        if (mitVj.length) kz('d', sF, B.t('Veränderung zum Vorjahr'), pzS(dGes, 1), GS.tip(B.t('Veränderung der Summe'), [B.t('Vorjahr: {v}', { v: D.ztext(Sp, dec, ein) }), B.t('{k} von {n} wachsen schneller als die Summe', { k: mitVj.filter((r) => r.d > dGes).length, n: mitVj.length })]));
      }
      /* Zeichenerklärungen, die in der Karte keinen Platz fanden, unten in der Spalte */
      let ry = pan.y + pan.h - resG - resF;
      if (resF) { const b = { x: px, y: ry + 10, w: Math.min(pw, fW), h: fH }; ry += fH + 20; zeichneFarbe(b, sF); }
      if (resG) { const b = { x: px, y: ry + 10, w: Math.min(pw, gW), h: gH }; zeichneGroesse(b, sW); }
      if (eng && legS) {
        let ly = legS.y; const passtL = (h) => ly + h <= legS.y + legS.h + 2;
        if (mitF && !fBox && passtL(fH)) { zeichneFarbe({ x: legS.x, y: ly, w: Math.min(legS.w, fW), h: fH }, sF); ly += fH + 16; }
        if (!gBox && passtL(gH)) zeichneGroesse({ x: legS.x, y: ly, w: Math.min(legS.w, gW), h: gH }, sW);
      }
      if (gBox) zeichneGroesse(gBox, sW);
      if (fBox) zeichneFarbe(fBox, sF);
      /* Hervorhebung der drei größten */
      if (plan && sT !== sW) B.hebe(sT, [].concat(...top.map((r) => ['c:' + r.i, 'lc:' + r.i, 'lv:' + r.i, 'ld:' + r.i])).concat(GS.range(nTop).map((j) => ['rk:' + j + ':p', 'rk:' + j + ':n', 'rk:' + j + ':v', 'rk:' + j + ':a']).flat(), ['rk:f', 'rk:z:n', 'rk:z:v', 'rk:z:a', 'rk:z:l']));
      /* ---------- Kernsatz */
      kernZahl(B, BX.x, BX.y + BX.h, BX.w, { st: sK, ord: 0, zahl, zahlEl, text: kernText,
        tip: GS.tip(B.t('Auswertung'), [B.t('Summe: {s}', { s: summeT }), B.t('Herfindahl-Index normiert: {h}', { h: GS.fmt(hhiN, 3) }), B.t('Median {m}, Mittelwert {a}', { m: GS.fmt(med, GS.decFor([med])), a: GS.fmt(mittel, mittel < 100 ? 1 : 0) }),
          mitVj.length ? B.t('Veränderung der Summe: {d}', { d: pzS(dGes, 2) }) : null]) });
    }
  });
})();
