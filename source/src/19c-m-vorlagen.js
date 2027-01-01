/* vizfoo · Module: Vorlagen für Netze, Risiko, Entscheidung und Strategie (9)
   Netztopologie, Chord, Radialbaum, Bogen-Diagramm, Ampelband, Alterung, Nutzwertanalyse, Balanced Scorecard, Waage. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  /* Prozentangabe in der Inhaltssprache (12 % oder 12%) */
  const pc = (v, dec) => GS.fmt(v, dec) + GS.einheitSuffix('%');
  const STW = { gut: 'gut', warnung: 'Warnung', kritisch: 'kritisch', offen: 'offen' };
  const STOPT = [['gut', 'gut'], ['warnung', 'Warnung'], ['kritisch', 'kritisch'], ['offen', 'offen']];

  /* ================================================================ 166 Netztopologie mit Ebenen */
  GS.modul({
    key: 'topologie', gruppe: 'struktur', name: 'Netztopologie mit Ebenen', symbol: 'netz',
    kurz: 'Knoten nach Ebenen von außen nach innen (Internet, DMZ, intern, Daten) mit Symbol und Status, Verbindungen rechtwinklig mit Art (normal, verschlüsselt, kritisch). Zeigt Wege, Übergänge und Schwachpunkte.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Knoten', sub: [{ k: 'id', typ: 'text', label: 'Kürzel' }, { k: 'name', typ: 'text', label: 'Name' }, { k: 'ebene', typ: 'text', label: 'Ebene' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }, { k: 'status', typ: 'auswahl', label: 'Status', opt: [['', 'keiner']].concat(STOPT) }, { k: 'text', typ: 'text', label: 'Kurztext' }] },
      { k: 'verbindungen', typ: 'liste', label: 'Verbindungen', sub: [{ k: 'von', typ: 'text', label: 'Von (Kürzel)' }, { k: 'nach', typ: 'text', label: 'Nach (Kürzel)' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['normal', 'normal'], ['verschluesselt', 'verschlüsselt'], ['kritisch', 'kritisch']] }, { k: 'text', typ: 'text', label: 'Beschriftung' }] }],
    plaene: [['ebene', 'Ebene für Ebene'], ['std', 'Knoten, dann Verbindungen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein einziger ungeschützter Übergang verbindet die alte Fachanwendung direkt mit dem Internet', untertitel: 'Netztopologie des Kundenportals nach Zonen, Stand Oktober 2026', quelle: 'Netzdokumentation, Beispielinhalte',
      felder: { knoten: [
        { id: 'inet', name: 'Internet', ebene: 'Internet', symbol: 'cloud', text: 'Kundschaft, Partner, Angriffe' }, { id: 'waf', name: 'Web Application Firewall', ebene: 'DMZ', symbol: 'schutz', status: 'gut' }, { id: 'lb', name: 'Lastverteiler', ebene: 'DMZ', symbol: 'netz', status: 'gut' }, { id: 'alt', name: 'Altes Partnerportal', ebene: 'DMZ', symbol: 'server', status: 'kritisch', text: 'ohne WAF, direkt erreichbar' },
        { id: 'web', name: 'Portal-Webserver', ebene: 'Intern', symbol: 'server', status: 'gut' }, { id: 'api', name: 'Portal-API', ebene: 'Intern', symbol: 'schnittstelle', status: 'warnung', text: 'Patch offen' }, { id: 'idp', name: 'Identitätsdienst', ebene: 'Intern', symbol: 'identitaet', status: 'gut' },
        { id: 'db', name: 'Kundendatenbank', ebene: 'Daten', symbol: 'daten', status: 'gut' }, { id: 'depot', name: 'Auftragsverwaltung', ebene: 'Daten', symbol: 'tresor', status: 'gut' }],
        verbindungen: [{ von: 'inet', nach: 'waf', art: 'verschluesselt', text: 'HTTPS' }, { von: 'inet', nach: 'alt', art: 'kritisch', text: 'HTTP, ungefiltert' }, { von: 'waf', nach: 'lb', art: 'normal' }, { von: 'lb', nach: 'web', art: 'verschluesselt' }, { von: 'web', nach: 'api', art: 'verschluesselt' }, { von: 'alt', nach: 'api', art: 'kritisch', text: 'alte Schnittstelle' }, { von: 'api', nach: 'idp', art: 'verschluesselt', text: 'OIDC' }, { von: 'api', nach: 'db', art: 'verschluesselt' }, { von: 'api', nach: 'depot', art: 'verschluesselt', text: 'mTLS' }] }
    },
    build(g, B) {
      const T = B.T, K = B.liste('knoten'), V = B.liste('verbindungen'); if (!K.length) return B.warnung('Keine Knoten.');
      const ids = GS.listeIds(K, 'k'), ebenen = []; K.forEach((k) => { const e = String(k.ebene || B.t('Ebene')); if (!ebenen.includes(e)) ebenen.push(e); });
      const lab = B.fs('label'), sm = B.fs('klein'), box = B.box, nE = ebenen.length, bandH = box.h / nE, labW = Math.min(200, GS.max(ebenen.map((e) => GS.textW(e, lab, 700, T))) + 24);
      const nw = Math.min(340, (box.w - labW) / 3.2), nh = Math.min(bandH - 30, 104), ART = { normal: ['lineStrong', null, 2], verschluesselt: ['primary', null, 3], kritisch: ['kritisch', 'dash', 3] };
      const plan = B.plan === 'ebene', stV = B.plan === 'std' ? 1 : 0;
      if (plan) ebenen.forEach((e, i) => B.schritt(i + 1, e)); if (B.plan === 'std') B.schritt(1, B.t('Verbindungen'));
      const pos = new Map();
      ebenen.forEach((e, ei) => {
        const y = box.y + ei * bandH, st = plan ? ei + 1 : 0;
        B.rect({ id: 'eb:' + ei, x: box.x, y: y + 4, w: box.w, h: bandH - 8, fill: ei % 2 ? 'panel3' : 'panel2', rx: 4, st, dim: false, role: 'raster', ef: 'einblenden' });
        B.text({ id: 'eb:' + ei + ':t', x: box.x + 14, y: y + 12, w: labW - 20, text: e, size: lab, weight: 700, color: 'title', st, dim: false, maxLines: 2 });
        const im = K.map((k, i) => i).filter((i) => String(K[i].ebene || B.t('Ebene')) === e), band = GS.band(im.length, box.x + labW, box.x + box.w - 10, 0.25);
        im.forEach((i, j) => {
          const k = K[i], x = band.mitte(j) - Math.min(nw, band.bw) / 2, w = Math.min(nw, band.bw), ny = y + (bandH - nh) / 2, s = k.status && T.status[k.status] ? k.status : null;
          const base = { st, ord: i, grp: ids[i], kat: s ? B.t(STW[s]) : e, tip: GS.tip(String(k.name || ids[i]), [e, s ? B.t('Status: {s}', { s: B.t(STW[s]) }) : null, k.text || null]) };
          B.rect(Object.assign({ id: 'n:' + ids[i], x, y: ny, w, h: nh, fill: 'bg', stroke: s === 'kritisch' ? 'kritisch' : s === 'warnung' ? 'warnung' : 'lineStrong', sw: s === 'kritisch' || s === 'warnung' ? 3 : 1.5, rx: 4, dash: s === 'kritisch' ? 'dash' : null, ef: 'einblenden' }, base));
          const hasIcon = !!B.icon(Object.assign({ id: 'n:' + ids[i] + ':i', x: x + 12, y: ny + (nh - 40) / 2, s: 40, ref: k.symbol || '', color: 'primary', ef: 'einblenden', dl: 0.1 }, base));
          const tx = x + (hasIcon ? 62 : 14), tw = w - (hasIcon ? 74 : 28) - (s ? 22 : 0);
          const nameL = Math.min(2, B.mass(String(k.name || ids[i]), sm, 700, tw).lines), nameH = nameL * sm * 1.25, subH = nh - 16 - nameH - 4, subL = k.text ? GS.clamp(Math.floor(subH / (sm * 1.2)), 1, 2) : 0;
          B.text(Object.assign({ id: 'n:' + ids[i] + ':t', x: tx, y: ny + 8, w: tw, h: k.text ? nameH : nh - 16, text: String(k.name || ids[i]), size: sm, weight: 700, color: 'text', va: k.text ? 'top' : 'middle', maxLines: 2, bind: 'felder.knoten.' + i + '.name' }, base));
          if (k.text) B.text(Object.assign({ id: 'n:' + ids[i] + ':u', x: tx, y: ny + 8 + nameH + 4, w: tw, h: subH, text: String(k.text), size: sm, color: s === 'kritisch' ? 'negText' : 'muted', maxLines: subL, dl: 0.1, bind: 'felder.knoten.' + i + '.text' }, base));
          if (s) GS.statusMarke(B, 'n:' + ids[i] + ':s', x + w - 18, ny + 18, s, Object.assign({}, base, { dl: 0.15, bind: 'felder.knoten.' + i + '.status' }), 10);
          pos.set(ids[i], { x, y: ny, w, h: nh, ei });
        });
      });
      V.forEach((v, i) => {
        const a = pos.get(String(v.von || '').trim()), b = pos.get(String(v.nach || '').trim()); if (!a || !b) { B.warnung('Verbindung {n}: Kürzel unbekannt.', { n: i + 1 }); return; }
        const art = ART[v.art] ? v.art : 'normal', [col, dash, sw] = ART[art], st = plan ? Math.max(a.ei, b.ei) + 1 : stV;
        const pts = GS.route(a, b, a.ei !== b.ei ? { mode: 'v', x: (Math.max(a.x, b.x) + Math.min(a.x + a.w, b.x + b.w)) / 2 } : {});
        const base = { st, ord: 100 + i, grp: 'v' + i, kat: art === 'kritisch' ? B.t('kritisch') : art === 'verschluesselt' ? B.t('verschlüsselt') : B.t('normal'), tip: GS.tip(art === 'kritisch' ? B.t('Kritische Verbindung') : art === 'verschluesselt' ? B.t('Verschlüsselte Verbindung') : B.t('Verbindung'), [String(v.von) + ' → ' + String(v.nach), v.text || null]) };
        B.poly(Object.assign({ id: 'v:' + i, pts, stroke: col, sw, dash, arrow: 'end', role: 'connector', ef: 'zeichnen', dl: 0.1 * i }, base));
        if (v.text) { const m = GS.polyPunkt(pts, 0.5); B.text(Object.assign({ id: 'v:' + i + ':t', x: m[0] + 8, y: m[1] - sm * 0.65, text: String(v.text), size: sm, color: art === 'kritisch' ? 'negText' : 'muted', fill: T.c.bg, rx: 2, dl: 0.3 }, base)); }
      });
      /* Legende der Verbindungsarten */
      let lx = box.x + labW, ly = box.y + box.h - sm * 1.2;
      [['verschluesselt', 'verschlüsselt'], ['normal', 'unverschlüsselt'], ['kritisch', 'kritisch']].forEach(([a, w], i) => { const [col, dash, sw] = ART[a]; B.line({ id: 'lg:' + i, x1: lx, y1: ly, x2: lx + 36, y2: ly, stroke: col, sw, dash, st: 0, dim: false, role: 'legende' }); const t = B.text({ id: 'lg:' + i + ':t', x: lx + 44, y: ly, vAnchor: 'middle', text: B.t(w), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); lx += 44 + t.w + 30; });
    }
  });

  /* ================================================================ 167 Beziehungen im Kreis (Chord) */
  GS.modul({
    key: 'chord', gruppe: 'struktur', name: 'Beziehungen im Kreis (Chord)', symbol: 'integration',
    kurz: 'Beteiligte als Kreisbögen, Bogenlänge nach Gesamtmenge; Bänder zwischen den Bögen zeigen, wie viel zwischen zwei Beteiligten fließt. Für Abhängigkeiten, Datenflüsse und Zusammenarbeit.',
    daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Menge', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'einheit', typ: 'text', label: 'Einheit', std: '' }, { k: 'hebe', typ: 'text', label: 'Beteiligten hervorheben', std: '' }],
    plaene: [['einzeln', 'Ein Beteiligter je Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Datenplattform ist mit allen Bereichen verflochten und damit der kritischste Knoten', untertitel: 'Schnittstellenaufrufe zwischen Anwendungsdomänen je Tag in Tausend, Oktober 2026', quelle: 'API-Gateway, Beispieldaten',
      felder: { einheit: 'Tsd.', hebe: 'Datenplattform' },
      daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Aufrufe', typ: 'zahl' }],
        zeilen: [['Kundenportal', 'Datenplattform', 420], ['Kundenportal', 'Auftragsverwaltung', 310], ['Kundenportal', 'Identität', 560], ['Auftragsverwaltung', 'Datenplattform', 260], ['Auftragsverwaltung', 'Zahlungsverkehr', 180], ['Zahlungsverkehr', 'Datenplattform', 140], ['Zahlungsverkehr', 'Identität', 90], ['Datenplattform', 'Berichtswesen', 380], ['Identität', 'Datenplattform', 120], ['Berichtswesen', 'Auftragsverwaltung', 60]] }
    },
    build(g, B) {
      const T = B.T, rows = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, a: String(r.von || ''), b: String(r.nach || ''), v: Math.max(0, GS.num(r.wert)) })).filter((x) => x.v > 0 && x.a && x.b); if (!rows.length) return B.warnung('Keine Daten.');
      const N = []; rows.forEach((x) => { [x.a, x.b].forEach((k) => { if (!N.includes(k)) N.push(k); }); });
      const ein = B.f('einheit', ''), hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), N), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const tot = N.map((k) => GS.sum(rows.filter((x) => x.a === k || x.b === k).map((x) => x.v))), summe = GS.sum(tot) || 1, dec = GS.decFor(rows.map((x) => x.v));
      const labW = Math.min(box.w * 0.22, GS.max(N.map((k) => GS.textW(k, lab, 700, T))) + 40);
      const R = Math.min(box.h / 2 - lab * 1.6, (box.w - 2 * labW) / 2 - 20), ri = R - Math.max(16, R * 0.08), cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      const gapDeg = 3, span = 360 - gapDeg * N.length, start = []; let a = 0;
      N.forEach((k, i) => { start[i] = a; a += tot[i] / summe * span + gapDeg; });
      const P = (ang, r) => [cx + r * Math.sin(ang * Math.PI / 180), cy - r * Math.cos(ang * Math.PI / 180)];
      const cursor = N.map((k, i) => start[i]);
      if (B.plan === 'einzeln') N.forEach((k, i) => B.schritt(i + 1, k));
      N.forEach((k, i) => {
        const a0 = start[i], a1 = a0 + tot[i] / summe * span, hl = hebe ? hebe === k : true, st = B.plan === 'einzeln' ? i + 1 : 0, col = B.ser(i);
        const base = { st, ord: i, grp: 'n' + i, kat: k, tip: GS.tip(k, [B.t('Summe {v}', { v: fz(tot[i], dec, ein) }), B.t('{p} % aller Beziehungen', { p: GS.fmt(tot[i] / summe * 100, 0) })]) };
        B.path(Object.assign({ id: 'b:' + k, segs: GS.P.sektor(cx, cy, R, ri, a0, a1), fill: hl ? col : GS.mix(col, T.c.bg, 0.6), ef: 'einblenden' }, base));
        const am = (a0 + a1) / 2, p = P(am, R + 14), rechts = Math.sin(am * Math.PI / 180) >= 0;
        B.text(Object.assign({ id: 'b:' + k + ':t', x: p[0], y: p[1] - sm * 1.25, anchor: rechts ? 'start' : 'end', maxW: labW, text: k, size: lab, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', maxLines: 1, ef: 'einblenden', dl: 0.1 }, base));
        B.text(Object.assign({ id: 'b:' + k + ':v', x: p[0], y: p[1] + 2, anchor: rechts ? 'start' : 'end', text: fz(tot[i], dec, ein), size: sm, color: hl ? GS.textFarbe(col, T) : 'muted', ef: 'einblenden', dl: 0.15 }, base));
      });
      rows.sort((x, y) => y.v - x.v).forEach((x, j) => {
        const i = N.indexOf(x.a), k = N.indexOf(x.b), wA = x.v / summe * span, wB = wA;
        const a0 = cursor[i], a1 = a0 + wA, b0 = cursor[k], b1 = b0 + wB; cursor[i] = a1; cursor[k] = b1;
        const hl = !hebe || x.a === hebe || x.b === hebe, st = B.plan === 'einzeln' ? Math.min(i, k) + 1 : 0;
        const pa0 = P(a0, ri), pa1 = P(a1, ri), pb0 = P(b0, ri), pb1 = P(b1, ri);
        const segs = GS.P.arc(cx, cy, ri, a0, a1, true).concat([['C', cx, cy, cx, cy, pb0[0], pb0[1]]], GS.P.arc(cx, cy, ri, b0, b1, false).slice(1), [['C', cx, cy, cx, cy, pa0[0], pa0[1]], ['Z']]);
        void pa1; void pb1;
        B.path({ id: 'f:' + x.a + ':' + x.b, segs, fill: B.ser(i), fillOp: hl ? 0.55 : 0.15, stroke: hl ? B.ser(i) : null, sw: 1, st, ord: 10 + j, grp: 'n' + i, kat: x.a + ' → ' + x.b, ef: 'einblenden', dl: 0.05 * j, tip: GS.tip(x.a + ' → ' + x.b, [fz(x.v, dec, ein)]), bind: GS.D.cellBind(x.r, B, 'wert') });
      });
    }
  });

  /* ================================================================ 168 Hierarchie im Kreis (Radialbaum) */
  GS.modul({
    key: 'radialbaum', gruppe: 'struktur', name: 'Hierarchie im Kreis (Radialbaum)', symbol: 'organisation',
    kurz: 'Baum von der Mitte nach außen: Wurzel im Zentrum, jede Ebene ein Ring, Blätter außen mit Beschriftung. Kompakter als ein Organigramm bei vielen Blättern.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Knoten', sub: [{ k: 'id', typ: 'text', label: 'Kürzel' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'eltern', typ: 'text', label: 'Übergeordnetes Kürzel (leer = Wurzel)' }, { k: 'status', typ: 'auswahl', label: 'Status', opt: [['', 'keiner']].concat(STOPT) }] }],
    plaene: [['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Von 15 Kontrollbereichen sind drei kritisch, alle drei liegen im Zugriffsschutz', untertitel: 'Kontrollrahmen der Informationssicherheit mit Status je Bereich, Stand Oktober 2026', quelle: 'ISMS-Prüfung, Beispielinhalte',
      felder: { knoten: [
        { id: 'r', text: 'Kontrollrahmen', eltern: '' },
        { id: 'o', text: 'Organisation', eltern: 'r' }, { id: 'z', text: 'Zugriffsschutz', eltern: 'r' }, { id: 'b', text: 'Betrieb', eltern: 'r' }, { id: 'e', text: 'Entwicklung', eltern: 'r' }, { id: 'l', text: 'Lieferanten', eltern: 'r' },
        { id: 'o1', text: 'Rollen', eltern: 'o', status: 'gut' }, { id: 'o2', text: 'Richtlinien', eltern: 'o', status: 'gut' }, { id: 'o3', text: 'Schulung', eltern: 'o', status: 'warnung' },
        { id: 'z1', text: 'Berechtigungen', eltern: 'z', status: 'kritisch' }, { id: 'z2', text: 'Privilegierte Konten', eltern: 'z', status: 'kritisch' }, { id: 'z3', text: 'Starke Anmeldung', eltern: 'z', status: 'gut' }, { id: 'z4', text: 'Rezertifizierung', eltern: 'z', status: 'kritisch' },
        { id: 'b1', text: 'Patchen', eltern: 'b', status: 'warnung' }, { id: 'b2', text: 'Protokollierung', eltern: 'b', status: 'gut' }, { id: 'b3', text: 'Sicherung', eltern: 'b', status: 'gut' }, { id: 'b4', text: 'Notfall', eltern: 'b', status: 'gut' },
        { id: 'e1', text: 'Sichere Entwicklung', eltern: 'e', status: 'gut' }, { id: 'e2', text: 'Abhängigkeiten', eltern: 'e', status: 'warnung' },
        { id: 'l1', text: 'Verträge', eltern: 'l', status: 'gut' }, { id: 'l2', text: 'Ausstieg', eltern: 'l', status: 'offen' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('knoten'); if (!L.length) return B.warnung('Keine Knoten.');
      if (!window.d3 || !d3.tree) return B.warnung('Baum-Layout nicht verfügbar.');
      const ids = GS.listeIds(L, 'n'), by = new Map(ids.map((id, i) => [id, { id, k: L[i], i, children: [] }]));
      let root = null; by.forEach((n) => { const e = by.get(String(n.k.eltern || '').trim()); if (e && e !== n) e.children.push(n); else if (!root) root = n; });
      const h = d3.hierarchy(root), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const labW = Math.min(box.w * 0.18, GS.max(L.map((k) => GS.textW(String(k.text || ''), sm, 400, T))) + 24);
      const R = Math.min(box.h / 2 - sm * 1.4, (box.w - 2 * labW) / 2 - 20), cx = box.x + box.w / 2, cy = box.y + box.h / 2;
      d3.tree().size([360, R]).separation((a, b) => (a.parent === b.parent ? 1 : 1.4) / Math.max(1, a.depth))(h);
      const P = (ang, r) => [cx + r * Math.sin(ang * Math.PI / 180), cy - r * Math.cos(ang * Math.PI / 180)];
      const tiefe = h.height; if (B.plan === 'ebene') GS.range(tiefe + 1).forEach((d) => B.schritt(d, d ? B.t('Ebene {n}', { n: d }) : String(root.k.text || B.t('Wurzel'))));
      GS.range(tiefe).forEach((d) => B.circle({ id: 'ring:' + d, cx, cy, r: R * (d + 1) / tiefe, fill: null, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' }));
      h.descendants().forEach((n) => {
        const p = P(n.x, n.y), d = n.depth, st = B.plan === 'ebene' ? d : 0, s = n.data.k.status && T.status[n.data.k.status] ? n.data.k.status : null, top = n.ancestors().find((a) => a.depth === 1), gi = top ? h.children.indexOf(top) : 0;
        const base = { st, ord: d, grp: 'z' + gi, kat: s ? B.t(STW[s]) : (top ? String(top.data.k.text || '') : String(n.data.k.text || '')), tip: GS.tip(String(n.data.k.text || ''), [n.parent ? B.t('unter {p}', { p: String(n.parent.data.k.text || '') }) : B.t('Wurzel'), s ? B.t('Status: {s}', { s: B.t(STW[s]) }) : null]) };
        if (n.parent) { const q = P(n.parent.x, n.parent.y); B.line(Object.assign({ id: 'l:' + n.data.id, x1: q[0], y1: q[1], x2: p[0], y2: p[1], stroke: 'lineStrong', sw: d === 1 ? 2.5 : 1.5, role: 'connector', ef: 'zeichnen' }, base)); }
        if (d === 0) { const rr = Math.min(84, R * 0.3); B.circle(Object.assign({ id: 'n:' + n.data.id, cx, cy, r: rr, fill: 'primary', ef: 'wachsen', wvon: 0 }, base)); B.text(Object.assign({ id: 'n:' + n.data.id + ':t', x: cx - rr + 6, y: cy - rr, w: 2 * rr - 12, h: 2 * rr, text: String(n.data.k.text || ''), size: sm, weight: 700, color: GS.auf(T.c.primary, T), align: 'center', va: 'middle', maxLines: 3 }, base)); return; }
        if (s) GS.statusMarke(B, 'n:' + n.data.id, p[0], p[1], s, Object.assign({}, base, { dl: 0.2, bind: 'felder.knoten.' + n.data.i + '.status' }), d === 1 ? 14 : 11);
        else B.circle(Object.assign({ id: 'n:' + n.data.id, cx: p[0], cy: p[1], r: d === 1 ? 14 : 9, fill: d === 1 ? B.ser(gi) : 'bg', stroke: B.ser(gi), sw: 2.5, ef: 'wachsen', wvon: 0, dl: 0.2 }, base));
        const blatt = !n.children || !n.children.length, ang = n.x % 360, rechts = Math.sin(ang * Math.PI / 180) >= 0;
        if (blatt) { const q = P(n.x, n.y + 18); B.text(Object.assign({ id: 'n:' + n.data.id + ':t', x: q[0], y: q[1], anchor: rechts ? 'start' : 'end', vAnchor: 'middle', maxW: labW, text: String(n.data.k.text || ''), size: sm, color: s === 'kritisch' ? 'negText' : 'text', weight: s === 'kritisch' ? 700 : 400, maxLines: 1, ef: 'einblenden', dl: 0.3, bind: 'felder.knoten.' + n.data.i + '.text' }, base)); }
        else B.text(Object.assign({ id: 'n:' + n.data.id + ':t', x: p[0], y: p[1] - 18 - sm * 1.2, anchor: 'middle', text: String(n.data.k.text || ''), size: sm, weight: 700, color: GS.textFarbe(B.ser(gi), T), fill: T.c.bg, rx: 2, ef: 'einblenden', dl: 0.3, bind: 'felder.knoten.' + n.data.i + '.text' }, base));
      });
      const zahl = { kritisch: 0, warnung: 0, gut: 0, offen: 0 }; L.forEach((k) => { if (zahl[k.status] != null) zahl[k.status]++; });
      if (zahl.kritisch + zahl.warnung + zahl.gut + zahl.offen) { let lx = box.x, ly = box.y + box.h - sm * 0.8; STOPT.forEach(([s, w]) => { if (!zahl[s]) return; GS.statusMarke(B, 'lg:' + s, lx + 10, ly, s, { st: 0, dim: false, role: 'legende' }, 9); const t = B.text({ id: 'lg:' + s + ':t', x: lx + 26, y: ly, vAnchor: 'middle', text: zahl[s] + ' ' + B.t(w), size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); lx += 26 + t.w + 26; }); }
    }
  });

  /* ================================================================ 169 Verbindungen als Bögen */
  GS.modul({
    key: 'bogen', gruppe: 'struktur', name: 'Verbindungen als Bögen (Arc-Diagramm)', symbol: 'schnittstelle',
    kurz: 'Knoten auf einer Linie in gegebener Reihenfolge, Verbindungen als Halbkreise darüber mit Stärke nach Wert; Kreisgröße nach Anzahl der Verbindungen. Zeigt Reichweite und Ballung von Beziehungen.',
    daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Stärke', typ: 'zahl' }] },
    felder: [{ k: 'reihenfolge', typ: 'strs', label: 'Reihenfolge der Knoten (leer = Auftreten)', std: '' }, { k: 'hebe', typ: 'text', label: 'Knoten hervorheben', std: '' }],
    plaene: [['einzeln', 'Ein Knoten je Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Auftragsverwaltung hängt an sieben Systemen, vier davon liegen in der Cloud', untertitel: 'Schnittstellen zwischen Anwendungen; Bogenstärke = Aufrufe je Tag in Tausend', quelle: 'Schnittstellenkatalog, Beispieldaten',
      felder: { reihenfolge: 'Kundenportal;Identität;Datenplattform;CRM;Auftragsverwaltung;Zahlungsverkehr;Lagersystem;Berichtswesen;Archiv', hebe: 'Auftragsverwaltung' },
      daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Aufrufe', typ: 'zahl' }],
        zeilen: [['Kundenportal', 'Identität', 56], ['Kundenportal', 'Auftragsverwaltung', 31], ['Kundenportal', 'Datenplattform', 42], ['Identität', 'Auftragsverwaltung', 12], ['Datenplattform', 'Auftragsverwaltung', 26], ['CRM', 'Auftragsverwaltung', 8], ['Auftragsverwaltung', 'Zahlungsverkehr', 18], ['Auftragsverwaltung', 'Lagersystem', 22], ['Auftragsverwaltung', 'Berichtswesen', 14], ['Lagersystem', 'Zahlungsverkehr', 9], ['Berichtswesen', 'Archiv', 5], ['Datenplattform', 'Berichtswesen', 38]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen().map((r) => ({ r, a: String(r.von || ''), b: String(r.nach || ''), hat: GS.zahlLesen(r.wert) != null && GS.num(r.wert) >= 0, v: Math.max(0, GS.num(r.wert)) })).filter((x) => x.a && x.b); if (!rows.length) return B.warnung('Keine Daten.');
      /* ohne Stärke bleibt die Verbindung als dünnste Linie stehen; gemeldet, wenn andere eine haben */
      GS.D.meldeNegative(B, rows.filter((x) => GS.num(x.r.wert) < 0).length);
      const ohneS = rows.filter((x) => GS.zahlLesen(x.r.wert) == null).length; if (ohneS < rows.length) B.luecke(ohneS);
      const N = GS.strs(B.f('reihenfolge', '')); rows.forEach((x) => { [x.a, x.b].forEach((k) => { if (!N.includes(k)) N.push(k); }); });
      const hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), N), lab = B.fs('label'), sm = B.fs('klein'), box = B.box, n = N.length;
      const grad = N.map((k) => rows.filter((x) => x.a === k || x.b === k).length), gmax = GS.max(grad) || 1, vmax = GS.max(rows.map((x) => x.v)) || 1;
      const labH = lab * 3.2, y0 = box.y + box.h - labH - 20, x0 = box.x + 40, x1 = box.x + box.w - 40, xp = (i) => (n === 1 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (n - 1));
      const maxR = Math.min(y0 - box.y - 10, (x1 - x0) / 2);
      if (B.plan === 'einzeln') N.forEach((k, i) => B.schritt(i + 1, k));
      B.line({ id: 'basis', x1: x0 - 20, y1: y0, x2: x1 + 20, y2: y0, stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
      rows.sort((p, q) => Math.abs(N.indexOf(q.a) - N.indexOf(q.b)) - Math.abs(N.indexOf(p.a) - N.indexOf(p.b))).forEach((x, j) => {
        const i = N.indexOf(x.a), k = N.indexOf(x.b), xa = xp(Math.min(i, k)), xb = xp(Math.max(i, k)), r = (xb - xa) / 2, cxm = (xa + xb) / 2, sc = Math.min(1, maxR / Math.max(1, r));
        const hl = !hebe || x.a === hebe || x.b === hebe, st = B.plan === 'einzeln' ? Math.min(i, k) + 1 : 0, sw = 2 + 10 * (x.v / vmax);
        const segs = [['M', xa, y0]]; const arc = GS.P.arc(cxm, y0, r, -90, 90, true).slice(1); arc.forEach((s) => segs.push(s.map((v, ii) => (ii === 0 ? v : (ii % 2 ? v : y0 - (y0 - v) * sc)))));
        B.path({ id: 'b:' + x.a + ':' + x.b, segs, fill: null, stroke: hl ? (hebe ? T.c.accent : T.c.primary) : GS.mix(T.c.primary, T.c.bg, 0.7), sw, st, ord: j, grp: 'n' + i, kat: x.a + ' → ' + x.b, ef: 'zeichnen', dl: 0.08 * j, tip: GS.tip(x.a + ' → ' + x.b, [x.hat ? GS.fmt(x.v) : null]), bind: GS.D.cellBind(x.r, B, 'wert') });
      });
      N.forEach((k, i) => {
        const hl = hebe ? hebe === k : true, st = B.plan === 'einzeln' ? i + 1 : 0, r = 8 + 14 * Math.sqrt(grad[i] / gmax), x = xp(i);
        const base = { st, ord: 100 + i, grp: 'n' + i, kat: k, tip: GS.tip(k, [B.tn(grad[i], '1 Verbindung', '{n} Verbindungen')]) };
        B.circle(Object.assign({ id: 'n:' + k, cx: x, cy: y0, r, fill: hl ? (hebe ? T.c.accent : T.c.primary) : GS.mix(T.c.primary, T.c.bg, 0.5), stroke: 'bg', sw: 2, ef: 'wachsen', wvon: 0 }, base));
        B.text(Object.assign({ id: 'n:' + k + ':t', x: x - (x1 - x0) / (n - 1 || 1) / 2 - 10, y: y0 + r + 8, w: (x1 - x0) / (n - 1 || 1) + 20, text: k, size: n > 8 ? sm : lab, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', align: 'center', maxLines: 2, ef: 'einblenden' }, base));
        B.text(Object.assign({ id: 'n:' + k + ':g', x: x - 40, y: y0 + r + 8 + (n > 8 ? sm : lab) * 1.3 * Math.min(2, B.mass(k, n > 8 ? sm : lab, 700, (x1 - x0) / (n - 1 || 1) + 20).lines) + 2, w: 80, text: B.tn(grad[i], '1 Verb.', '{n} Verb.'), size: sm, color: 'muted', align: 'center', maxLines: 1, dl: 0.2 }, base));
      });
    }
  });

  /* ================================================================ 170 Statusverlauf je Thema (Ampelband) */
  GS.modul({
    key: 'ampelband', gruppe: 'risiko', name: 'Statusverlauf je Thema (Ampelband)', symbol: 'ampel',
    kurz: 'Themen als Zeilen, Zeitpunkte als Spalten, jeder Status in Form, Farbe und Wort; Verbesserungen und Rückfälle sind als Wechsel sichtbar, rechts der aktuelle Stand mit Trend.',
    daten: { spalten: [{ k: 'thema', label: 'Thema', typ: 'text' }, { k: 'zeitpunkt', label: 'Zeitpunkt', typ: 'text' }, { k: 'status', label: 'Status (gut, warnung, kritisch, offen)', typ: 'text' }, { k: 'hinweis', label: 'Hinweis', typ: 'text' }] },
    felder: [{ k: 'woerter', typ: 'bool', label: 'Statuswort in den Feldern', std: true }],
    plaene: [['zeitpunkt', 'Zeitpunkt für Zeitpunkt'], ['thema', 'Thema für Thema'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier von sechs Handlungsfeldern sind seit dem Frühjahr grün, der Lieferantenstatus fällt zurück', untertitel: 'Status der Handlungsfelder je Quartal, Q4 2025 bis Q4 2026', quelle: 'Lagebericht Informationssicherheit, Beispieldaten',
      daten: { spalten: [{ k: 'thema', label: 'Handlungsfeld', typ: 'text' }, { k: 'zeitpunkt', label: 'Quartal', typ: 'text' }, { k: 'status', label: 'Status', typ: 'text' }, { k: 'hinweis', label: 'Hinweis', typ: 'text' }],
        zeilen: (() => { const Q = ['Q4 25', 'Q1 26', 'Q2 26', 'Q3 26', 'Q4 26'], TH = { 'Identität und Zugriff': ['kritisch', 'warnung', 'warnung', 'gut', 'gut'], 'Schwachstellen': ['warnung', 'warnung', 'gut', 'gut', 'gut'], 'Erkennung und Reaktion': ['warnung', 'gut', 'gut', 'gut', 'gut'], 'Lieferanten': ['gut', 'gut', 'warnung', 'warnung', 'kritisch'], 'Awareness': ['kritisch', 'kritisch', 'warnung', 'gut', 'gut'], 'Notfallvorsorge': ['offen', 'warnung', 'warnung', 'warnung', 'warnung'] }; const z = []; Object.keys(TH).forEach((t) => Q.forEach((q, i) => z.push([t, q, TH[t][i], t === 'Lieferanten' && i === 4 ? 'Zwei Dienstleister ohne Prüfung' : '']))); return z; })() }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const themen = [], zeiten = []; rows.forEach((r) => { const t = String(r.thema || ''), z = String(r.zeitpunkt || ''); if (!themen.includes(t)) themen.push(t); if (!zeiten.includes(z)) zeiten.push(z); });
      const M = new Map(rows.map((r) => [String(r.thema) + '|' + String(r.zeitpunkt), r])), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      const norm = (s) => { s = String(s || '').trim().toLowerCase(); return s === 'grün' || s === 'gruen' || s === 'ok' || s === 'green' || s === 'good' ? 'gut' : s === 'gelb' || s === 'yellow' || s === 'amber' || s === 'warning' ? 'warnung' : s === 'rot' || s === 'red' || s === 'critical' ? 'kritisch' : (T.status[s] ? s : 'offen'); };
      const RANG = { kritisch: 0, warnung: 1, offen: 1, gut: 2 };
      const labW = Math.min(box.w * 0.26, GS.max(themen.map((t) => GS.textW(t, lab, 700, T))) + 24), trendW = 150, kopfH = lab * 1.8;
      const x0 = box.x + labW, x1 = box.x + box.w - trendW, cw = (x1 - x0) / zeiten.length, ch = (box.h - kopfH) / themen.length, gap = 4, wort = B.fb('woerter', true) && cw >= sm * 4.6 && ch >= sm * 2;
      zeiten.forEach((z, j) => { const st = B.plan === 'zeitpunkt' ? j + 1 : 0; if (B.plan === 'zeitpunkt') B.schritt(j + 1, z); B.text({ id: 'z:' + j, x: x0 + j * cw, y: box.y, w: cw, text: z, size: lab, weight: 700, color: 'title', align: 'center', st, dim: false, maxLines: 1 }); });
      B.text({ id: 'tr:h', x: x1 + 10, y: box.y, w: trendW - 10, text: B.t('Trend'), size: lab, weight: 700, color: 'title', align: 'center', st: 0, dim: false });
      themen.forEach((t, i) => {
        const stT = B.plan === 'thema' ? i + 1 : 0; if (B.plan === 'thema') B.schritt(i + 1, t);
        const y = box.y + kopfH + i * ch;
        B.text({ id: 't:' + i, x: box.x, y: y + ch / 2, vAnchor: 'middle', w: labW - 16, text: t, size: lab, weight: 700, align: 'right', maxLines: 2, st: stT, grp: 'r' + i, kat: t });
        let prev = null, erst = null, letzt = null;
        zeiten.forEach((z, j) => {
          const r = M.get(t + '|' + z); const st = B.plan === 'zeitpunkt' ? j + 1 : stT; if (!r) { prev = null; return; }
          const s = norm(r.status), col = T.status[s], x = x0 + j * cw; if (erst == null) erst = s; letzt = s;
          const wechsel = prev && RANG[s] !== RANG[prev] ? (RANG[s] > RANG[prev] ? 'besser' : 'schlechter') : null;
          const base = { st, ord: i * 100 + j, grp: 'r' + i, kat: B.t(STW[s]), filt: { feld: 'thema', wert: t }, tip: GS.tip(t + ', ' + z, [B.t(STW[s]), wechsel ? (wechsel === 'besser' ? B.t('Verbesserung gegenüber {z}', { z: zeiten[j - 1] }) : B.t('Rückfall gegenüber {z}', { z: zeiten[j - 1] })) : null, r.hinweis || null]), bind: GS.D.cellBind(r, B, 'status') };
          B.rect(Object.assign({ id: 'c:' + i + ':' + j, x: x + gap / 2, y: y + gap / 2, w: cw - gap, h: ch - gap, fill: GS.mix(col, T.c.bg, T.dark ? 0.55 : 0.72), stroke: wechsel === 'schlechter' ? col : null, sw: wechsel === 'schlechter' ? 3 : 0, rx: 3, ef: 'einblenden', dl: 0.04 * j }, base));
          const mitH = !!(r.hinweis && wort && ch >= sm * 4.2), wy = mitH ? y + sm * 1.3 : y + ch / 2;
          GS.statusMarke(B, 'c:' + i + ':' + j + ':m', wort ? x + 22 : x + cw / 2, wy, s, Object.assign({}, base, { dl: 0.1 + 0.04 * j }), Math.min(13, ch * 0.22));
          if (wort) B.text(Object.assign({ id: 'c:' + i + ':' + j + ':t', x: x + 40, y: wy, vAnchor: 'middle', w: cw - 48, text: B.t(STW[s]) + (wechsel ? (wechsel === 'besser' ? ' ▲' : ' ▼') : ''), size: sm, weight: wechsel ? 700 : 400, color: 'text', maxLines: 1, dl: 0.15 + 0.04 * j }, base));
          if (mitH) B.text(Object.assign({ id: 'c:' + i + ':' + j + ':h', x: x + 10, y: y + sm * 2.3, w: cw - 20, h: ch - sm * 2.3 - 6, text: String(r.hinweis), size: sm, color: 'muted', maxLines: 2, dl: 0.2 }, base));
          prev = s;
        });
        if (erst != null) { const d = RANG[letzt] - RANG[erst], w = d > 0 ? B.t('▲ besser') : d < 0 ? B.t('▼ schlechter') : B.t('■ gleich'), stE = B.plan === 'zeitpunkt' ? zeiten.length : stT;
          B.text({ id: 'tr:' + i, x: x1 + 10, y: y + ch / 2, vAnchor: 'middle', w: trendW - 10, text: w, size: sm, weight: 700, color: d > 0 ? 'posText' : d < 0 ? 'negText' : 'muted', align: 'center', st: stE, grp: 'r' + i, kat: t, maxLines: 1, dl: 0.3 }); }
      });
    }
  });

  /* ================================================================ 171 Alter offener Punkte nach Klassen */
  GS.modul({
    key: 'alterung', gruppe: 'risiko', name: 'Alter offener Punkte nach Klassen', symbol: 'frist',
    kurz: 'Je Klasse (etwa Schweregrad) ein gestapelter Balken der Altersklassen, älter ist dunkler; rechts der Anteil über der Frist. Zeigt, wo Rückstände altern statt abgebaut zu werden.',
    daten: { spalten: [{ k: 'klasse', label: 'Klasse', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'fristAb', typ: 'zahl', label: 'Altersklassen ab Spalte Nr. gelten als über der Frist (leer = letzte)', std: '' }, { k: 'einheit', typ: 'text', label: 'Einheit', std: '' }],
    plaene: [['alter', 'Altersklasse für Altersklasse (jung nach alt)'], ['klasse', 'Klasse für Klasse'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Jede dritte kritische Schwachstelle ist älter als 90 Tage und damit weit über der Frist', untertitel: 'Offene Schwachstellen nach Schweregrad und Alter in Tagen, Stand Oktober 2026', quelle: 'Schwachstellenmanagement, Beispieldaten',
      felder: { fristAb: 3 },
      daten: { spalten: [{ k: 'klasse', label: 'Schweregrad', typ: 'text' }, { k: 'a', label: 'bis 30 Tage', typ: 'zahl' }, { k: 'b', label: '31 bis 90 Tage', typ: 'zahl' }, { k: 'c', label: '91 bis 180 Tage', typ: 'zahl' }, { k: 'd', label: 'über 180 Tage', typ: 'zahl' }],
        zeilen: [['Kritisch', 18, 14, 9, 7], ['Hoch', 61, 48, 22, 15], ['Mittel', 140, 96, 51, 38], ['Niedrig', 210, 170, 88, 64]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.alleReihen(B), ein = B.f('einheit', ''); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const k = R.length, fristAb = leer(B.f('fristAb', '')) ? k : GS.clamp(Math.round(B.fn('fristAb', k)), 1, k), lab = B.fs('label'), sm = B.fs('klein'), box = B.box;
      B.legende(R.map((s, j) => ({ name: j + 1 >= fristAb ? B.t('{s} (über Frist)', { s: s.label }) : s.label, color: stufe(T.seq.slice(1), j / Math.max(1, k - 1)), grp: s.k })));
      const bx = B.box, V = D.mengen(B, rows, R.map((s) => s.k)), tot = rows.map((_, i) => GS.sum(V.map((v) => v[i]))), ueber = rows.map((_, i) => GS.sum(V.slice(fristAb - 1).map((v) => v[i])));
      const labW = Math.min(bx.w * 0.22, GS.max(rows.map((r) => GS.textW(String(r.klasse || ''), lab, 700, T))) + 24), rechtsW = Math.min(bx.w * 0.3, 360);
      const x0 = bx.x + labW, x1 = bx.x + bx.w - rechtsW, n = rows.length, rowH = Math.min(120, bx.h / n), barH = Math.max(22, rowH * 0.56), xs = GS.lin(0, GS.max(tot) || 1, x0, x1);
      const y0 = bx.y + (bx.h - n * rowH) / 2;
      if (B.plan === 'alter') R.forEach((s, j) => B.schritt(j + 1, s.label));
      rows.forEach((r, i) => {
        const name = String(r.klasse || ''), cy = y0 + i * rowH + rowH / 2, stK = B.plan === 'klasse' ? i + 1 : 0; if (B.plan === 'klasse') B.schritt(i + 1, name);
        B.text({ id: 'k:' + i, x: bx.x, y: cy, vAnchor: 'middle', w: labW - 16, text: name, size: lab, weight: 700, align: 'right', maxLines: 2, st: stK, grp: 'r' + i, kat: name });
        let x = x0;
        R.forEach((s, j) => {
          if (V[j][i] == null) return;
          const v = V[j][i], w = xs(v) - x0, st = B.plan === 'alter' ? j + 1 : stK, col = stufe(T.seq.slice(1), j / Math.max(1, k - 1)), alt = j + 1 >= fristAb;
          const base = { st, ord: i * 10 + j, grp: 'r' + i, kat: s.label, tip: GS.tip(name + ', ' + s.label, [fz(v, 0, ein), tot[i] ? B.t('{p} % der Klasse', { p: GS.fmt(v / tot[i] * 100, 0) }) : null, alt ? B.t('über der Frist') : null]), bind: D.cellBind(r, B, s.k) };
          B.rect(Object.assign({ id: 'b:' + i + ':' + j, x, y: cy - barH / 2, w, h: barH, fill: col, stroke: alt ? T.c.neg : null, sw: alt ? 2 : 0, ef: 'wachsen', ori: 'links', dl: 0.1 * j }, base));
          if (w >= GS.textW(GS.fmt(v), sm, 700, T) + 10) B.text(Object.assign({ id: 'b:' + i + ':' + j + ':t', x, y: cy - barH / 2, w, h: barH, text: GS.fmt(v), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', ef: 'zaehlen', zahl: { wert: v, dec: 0 }, dl: 0.3 }, base));
          x += w;
        });
        const q = tot[i] ? ueber[i] / tot[i] : 0, stE = B.plan === 'alter' ? k : stK;
        B.text({ id: 'u:' + i, x: x1 + 16, y: cy - lab * 0.7, w: rechtsW - 20, text: B.t('{p} % über der Frist', { p: GS.fmt(q * 100, 0) }), size: lab, weight: 700, color: q >= 0.3 ? 'negText' : q >= 0.15 ? 'text' : 'posText', st: stE, grp: 'r' + i, kat: name, ef: 'zaehlen', zahl: { wert: q * 100, dec: 0, suffix: B.t(' % über der Frist') }, maxLines: 1, dl: 0.4 });
        B.text({ id: 'u:' + i + ':n', x: x1 + 16, y: cy + lab * 0.7, w: rechtsW - 20, text: B.t('{a} von {b} offen', { a: fz(ueber[i], 0, ein), b: fz(tot[i], 0, ein) }), size: sm, color: 'muted', st: stE, grp: 'r' + i, maxLines: 1, dl: 0.45 });
      });
      const ga = GS.sum(ueber), gt = GS.sum(tot);
      B.text({ id: 'gesamt', x: x0, y: y0 + n * rowH + 4, w: x1 - x0, text: B.t('Gesamt {g} offen, davon {a} ({p} %) über der Frist.', { g: fz(gt, 0, ein), a: fz(ga, 0, ein), p: GS.fmt(gt ? ga / gt * 100 : 0, 0) }), size: sm, color: 'muted', st: B.plan === 'alter' ? k : 0, dim: false, maxLines: 1 });
    }
  });

  /* ================================================================ 172 Nutzwertanalyse mit Gewichtung */
  GS.modul({
    key: 'nutzwert', gruppe: 'entscheidung', name: 'Nutzwertanalyse mit Gewichtung', symbol: 'abwaegung',
    kurz: 'Kriterien mit Gewicht, Punkte je Option; die gewichtete Summe erscheint als gestapelter Balken je Kriterium, Optionen nach Nutzwert sortiert. Macht nachvollziehbar, woraus ein Rang entsteht.',
    daten: { spalten: [{ k: 'option', label: 'Option', typ: 'text' }], frei: 'zahl', min: 1 },
    felder: [{ k: 'gewichte', typ: 'strs', label: 'Gewichte je Kriterium in % (Reihenfolge der Spalten)', std: '' }, { k: 'skala', typ: 'zahl', label: 'Höchstpunktzahl je Kriterium', std: 10 }, { k: 'hebe', typ: 'text', label: 'Option hervorheben', std: '' }],
    plaene: [['kriterium', 'Kriterium für Kriterium'], ['option', 'Option für Option'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Plattformlösung gewinnt mit 7,8 von 10 Punkten vor allem durch Sicherheit und Betrieb', untertitel: 'Nutzwertanalyse der vier Angebote; Punkte 1 bis 10 je Kriterium, gewichtet', quelle: 'Bewertungsteam, Beispieldaten',
      felder: { gewichte: '30;25;20;15;10', skala: 10, hebe: 'Plattform A' },
      daten: { spalten: [{ k: 'option', label: 'Angebot', typ: 'text' }, { k: 'sich', label: 'Sicherheit', typ: 'zahl' }, { k: 'betrieb', label: 'Betrieb', typ: 'zahl' }, { k: 'kosten', label: 'Kosten', typ: 'zahl' }, { k: 'funk', label: 'Funktionen', typ: 'zahl' }, { k: 'zeit', label: 'Einführungszeit', typ: 'zahl' }],
        zeilen: [['Plattform A', 9, 8, 6, 8, 7], ['Suite B', 8, 6, 4, 9, 5], ['Baukasten C', 6, 5, 9, 6, 8], ['Eigenbau', 7, 4, 7, 5, 3]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), R = D.alleReihen(B); if (!rows.length || !R.length) return B.warnung('Keine Daten.');
      const k = R.length, lab = B.fs('label'), sm = B.fs('klein'), box = B.box, skala = B.fn('skala', 10) || 10;
      let G = GS.nums(B.f('gewichte', '')); if (G.length !== k || GS.sum(G) <= 0) { if (B.f('gewichte', '')) B.warnung('Gewichte passen nicht zu den Kriterien; gleiche Gewichte verwendet.'); G = R.map(() => 1); }
      const gs = GS.sum(G), W = G.map((w) => w / gs);
      /* fehlende Punkte zählen nicht als 0: Der Nutzwert ergibt sich aus den bewerteten Kriterien, deren Gewichte zusammen wieder 100 % sind; ganz ohne Punkte null */
      GS.D.meldeSkala(B, rows, [...R.map((s) => s.k)], 0, skala);
      const O = rows.map((r) => { const p = R.map((s) => { const v = GS.zahlLesen(r[s.k]); return v == null ? null : GS.clamp(v, 0, skala); }), gda = GS.sum(G.filter((_, j) => p[j] != null)), w = G.map((x, j) => (p[j] == null || !(gda > 0) ? 0 : x / gda)), teile = p.map((v, j) => (v || 0) * w[j]); return { r, name: String(r.option || ''), p, w, teile, nutz: gda > 0 ? GS.sum(teile) : null }; }).sort((a, b) => (b.nutz == null ? -1 : b.nutz) - (a.nutz == null ? -1 : a.nutz));
      B.luecke(GS.sum(O.map((o) => o.p.filter((v) => v == null).length)));
      const hebe = GS.D.hebeTreffer(B, B.f('hebe', ''), O.map((o) => o.name));
      B.legende(R.map((s, j) => ({ name: s.label + ' ' + pc(W[j] * 100, 0), color: B.ser(j), grp: 'k' + j })));
      const bx = B.box, labW = Math.min(bx.w * 0.24, GS.max(O.map((o) => GS.textW(o.name, lab, 700, T))) + 60), valW = GS.textW(B.t('{a} von {b}', { a: GS.fmt(88.8, 1).replace(/8/g, '0'), b: '00' }), lab, 700, T) + 30;
      const x0 = bx.x + labW, x1 = bx.x + bx.w - valW, n = O.length, rowH = Math.min(110, (bx.h - sm * 2) / n), barH = Math.max(24, rowH * 0.56), xs = GS.lin(0, skala, x0, x1), y0 = bx.y;
      if (B.plan === 'kriterium') R.forEach((s, j) => B.schritt(j + 1, s.label));
      GS.ticks(0, skala, 5).forEach((t, i) => { B.line({ id: 'gr:' + i, x1: xs(t), y1: y0, x2: xs(t), y2: y0 + n * rowH, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' }); B.text({ id: 'gr:' + i + ':t', x: xs(t), y: y0 + n * rowH + 6, anchor: 'middle', text: GS.fmt(t), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      O.forEach((o, i) => {
        const cy = y0 + i * rowH + rowH / 2, hl = hebe ? hebe === o.name : true, stO = B.plan === 'option' ? i + 1 : 0; if (B.plan === 'option') B.schritt(i + 1, o.name);
        S.nummer(B, 'o:' + i, bx.x, cy - 20, i + 1, { st: stO, grp: 'o' + i, kat: o.name }, { s: 40, fill: i === 0 ? 'primary' : 'lineStrong' });
        B.text({ id: 'o:' + i + ':t', x: bx.x + 52, y: cy, vAnchor: 'middle', w: labW - 68, text: o.name, size: lab, weight: hl && hebe ? 700 : 400, color: hl ? 'text' : 'muted', maxLines: 2, st: stO, grp: 'o' + i, kat: o.name, bind: D.cellBind(o.r, B, 'option') });
        let x = x0;
        R.forEach((s, j) => {
          if (o.p[j] == null) return;
          const w = xs(o.teile[j]) - x0, st = B.plan === 'kriterium' ? j + 1 : stO, col = hl ? B.ser(j) : GS.mix(B.ser(j), T.c.bg, 0.55);
          const base = { st, ord: i * 10 + j, grp: 'o' + i, kat: s.label, tip: GS.tip(o.name + ', ' + s.label, [B.t('{a} von {b} Punkten', { a: GS.fmt(o.p[j]), b: GS.fmt(skala) }), B.t('Gewicht {p}', { p: pc(o.w[j] * 100, 0) }), B.t('Beitrag {v}', { v: GS.fmt(o.teile[j], 2) })]), bind: D.cellBind(o.r, B, s.k) };
          B.rect(Object.assign({ id: 'b:' + i + ':' + j, x, y: cy - barH / 2, w, h: barH, fill: col, stroke: T.c.bg, sw: 1, ef: 'wachsen', ori: 'links', dl: 0.1 * j }, base));
          if (w >= GS.textW(GS.fmt(o.p[j]), sm, 700, T) + 8) B.text(Object.assign({ id: 'b:' + i + ':' + j + ':t', x, y: cy - barH / 2, w, h: barH, text: GS.fmt(o.p[j]), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', va: 'middle', dl: 0.3 }, base));
          x += w;
        });
        const stE = B.plan === 'kriterium' ? k : stO;
        if (o.nutz == null) B.text({ id: 'n:' + i, x: x1 + 14, y: cy, vAnchor: 'middle', text: '–', size: lab, weight: 700, color: 'muted', st: stE, grp: 'o' + i, kat: o.name });
        else B.text({ id: 'n:' + i, x: x1 + 14, y: cy, vAnchor: 'middle', text: B.t('{a} von {b}', { a: GS.fmt(o.nutz, 1), b: GS.fmt(skala) }), size: lab, weight: 700, color: hl ? 'text' : 'muted', st: stE, grp: 'o' + i, kat: o.name, ef: 'zaehlen', zahl: { wert: o.nutz, dec: 1, suffix: B.t(' von {b}', { b: GS.fmt(skala) }) }, dl: 0.4 });
      });
      B.text({ id: 'hinweis', x: x0, y: y0 + n * rowH + sm * 1.5 + 6, w: x1 - x0, text: B.t('Balkenlänge = Punkte × Gewicht je Kriterium; Summe = Nutzwert. Gewichte in Prozent, Punkte 0 bis {s}.', { s: GS.fmt(skala) }), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1 });
    }
  });

  /* ================================================================ 173 Balanced Scorecard */
  const PERSP = [['finanzen', 'Finanzen'], ['kunden', 'Kunden'], ['prozesse', 'Interne Prozesse'], ['lernen', 'Lernen und Entwicklung']];
  GS.modul({
    key: 'scorecard', gruppe: 'strategie', name: 'Balanced Scorecard mit vier Perspektiven', symbol: 'strategie',
    kurz: 'Vier Perspektiven als Felder, darin Ziele mit Kennzahl, Ist, Soll und Status in Form und Farbe; Perspektive für Perspektive aufgebaut. Für Strategieberichte und Zielvereinbarungen.',
    felder: [{ k: 'namen', typ: 'strs', label: 'Namen der Perspektiven (vier, durch ; getrennt)', std: '' }, { k: 'ziele', typ: 'liste', label: 'Ziele', sub: [{ k: 'perspektive', typ: 'auswahl', label: 'Perspektive', opt: PERSP }, { k: 'ziel', typ: 'text', label: 'Ziel' }, { k: 'kennzahl', typ: 'text', label: 'Kennzahl' }, { k: 'ist', typ: 'text', label: 'Ist' }, { k: 'soll', typ: 'text', label: 'Soll' }, { k: 'status', typ: 'auswahl', label: 'Status', opt: STOPT }] }],
    plaene: [['perspektive', 'Perspektive für Perspektive'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Sieben von zehn Zielen sind im Plan, die Lücken liegen bei Kosten je Vorfall und Fachkräften', untertitel: 'Balanced Scorecard der Informationssicherheit, Stand drittes Quartal 2026', quelle: 'Strategiecontrolling, Beispieldaten',
      felder: { ziele: [
        { perspektive: 'finanzen', ziel: 'Schaden je Jahr begrenzen', kennzahl: 'erwarteter Schaden', ist: '1,6 Mio. Euro', soll: 'unter 2 Mio. Euro', status: 'gut' }, { perspektive: 'finanzen', ziel: 'Kosten je Vorfall senken', kennzahl: 'Kosten je Vorfall', ist: '48 Tsd. Euro', soll: '35 Tsd. Euro', status: 'kritisch' }, { perspektive: 'finanzen', ziel: 'Budget im Plan halten', kennzahl: 'Abweichung Budget', ist: '+2 %', soll: '± 5 %', status: 'gut' },
        { perspektive: 'kunden', ziel: 'Keine Feststellung der Aufsicht', kennzahl: 'offene Feststellungen', ist: '0', soll: '0', status: 'gut' }, { perspektive: 'kunden', ziel: 'Vertrauen der Kundschaft', kennzahl: 'Zufriedenheit Sicherheit', ist: '4,2 von 5', soll: '4,3 von 5', status: 'warnung' },
        { perspektive: 'prozesse', ziel: 'Schneller erkennen', kennzahl: 'Zeit bis Erkennung', ist: '21 min', soll: '15 min', status: 'warnung' }, { perspektive: 'prozesse', ziel: 'Schwachstellen fristgerecht schließen', kennzahl: 'kritische in Frist', ist: '94 %', soll: '95 %', status: 'gut' }, { perspektive: 'prozesse', ziel: 'Alle Konten stark anmelden', kennzahl: 'zweiter Faktor', ist: '98 %', soll: '98 %', status: 'gut' },
        { perspektive: 'lernen', ziel: 'Fachkräfte halten und gewinnen', kennzahl: 'offene Stellen', ist: '6', soll: '2', status: 'kritisch' }, { perspektive: 'lernen', ziel: 'Sicherheitskultur stärken', kennzahl: 'Klickrate Phishing', ist: '6 %', soll: '5 %', status: 'gut' }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('ziele'); if (!L.length) return B.warnung('Keine Ziele.');
      const namen = GS.strs(B.f('namen', '')), P = PERSP.map((p, i) => [p[0], namen[i] || B.t(p[1])]), lab = B.fs('label'), sm = B.fs('klein'), box = B.box, gap = 16;
      const cw = (box.w - gap) / 2, ch = (box.h - gap) / 2;
      P.forEach(([pk, pname], pi) => {
        const x = box.x + (pi % 2) * (cw + gap), y = box.y + Math.floor(pi / 2) * (ch + gap), st = B.plan === 'perspektive' ? pi + 1 : 0; if (B.plan === 'perspektive') B.schritt(pi + 1, pname);
        const Z = L.map((z, i) => ({ z, i })).filter((o) => (o.z.perspektive || PERSP[0][0]) === pk), base = { st, ord: pi, grp: 'p' + pi, kat: pname };
        B.rect(Object.assign({ id: 'p:' + pk, x, y, w: cw, h: ch, fill: 'panel2', rx: 4 }, base));
        B.rect(Object.assign({ id: 'p:' + pk + ':k', x, y, w: cw, h: lab * 2, fill: 'primary', rx: 4 }, base));
        const g1 = Z.filter((o) => o.z.status === 'gut').length;
        B.text(Object.assign({ id: 'p:' + pk + ':t', x: x + 16, y, w: cw - 32, h: lab * 2, text: pname, size: lab, weight: 700, color: GS.auf(T.c.primary, T), va: 'middle' }, base));
        B.text(Object.assign({ id: 'p:' + pk + ':n', x: x + cw - 216, y, w: 200, h: lab * 2, text: Z.length ? B.t('{a} von {b} im Plan', { a: g1, b: Z.length }) : '', size: sm, color: GS.auf(T.c.primary, T), va: 'middle', align: 'right' }, base));
        if (!Z.length) { B.text(Object.assign({ id: 'p:' + pk + ':leer', x: x + 16, y: y + lab * 2 + 12, w: cw - 32, text: B.t('Keine Ziele hinterlegt.'), size: sm, color: 'muted' }, base)); return; }
        const zh = Math.min(96, (ch - lab * 2 - 12) / Z.length), c1 = 44, c2 = (cw - c1 - 24) * 0.42, c3 = (cw - c1 - 24 - c2) / 2;
        Z.forEach((o, j) => {
          const zy = y + lab * 2 + 6 + j * zh, s = o.z.status && T.status[o.z.status] ? o.z.status : 'offen', b2 = Object.assign({}, base, { ord: pi * 100 + j, kat: B.t(STW[s]), tip: GS.tip(String(o.z.ziel || ''), [String(o.z.kennzahl || ''), B.t('Ist {i}, Soll {s}', { i: String(o.z.ist || ''), s: String(o.z.soll || '') }), B.t(STW[s])]), dl: 0.1 * j });
          if (j) B.line(Object.assign({}, b2, { id: 'z:' + o.i + ':l', x1: x + 12, y1: zy, x2: x + cw - 12, y2: zy, stroke: 'line', sw: 1, role: 'tabelle' }));
          GS.statusMarke(B, 'z:' + o.i + ':s', x + 12 + c1 / 2, zy + zh / 2, s, Object.assign({}, b2, { bind: 'felder.ziele.' + o.i + '.status' }), 11);
          B.text(Object.assign({}, b2, { id: 'z:' + o.i + ':z', x: x + 12 + c1, y: zy + 4, w: c2, h: zh - 8, text: String(o.z.ziel || ''), size: sm, weight: 700, color: 'text', va: 'middle', maxLines: 2, bind: 'felder.ziele.' + o.i + '.ziel' }));
          B.text(Object.assign({}, b2, { id: 'z:' + o.i + ':k', x: x + 12 + c1 + c2 + 8, y: zy + 4, w: c3 - 8, h: zh - 8, text: String(o.z.kennzahl || ''), size: sm, color: 'muted', va: 'middle', maxLines: 2, bind: 'felder.ziele.' + o.i + '.kennzahl' }));
          B.text(Object.assign({}, b2, { id: 'z:' + o.i + ':v', x: x + 12 + c1 + c2 + c3 + 8, y: zy + 4, w: c3 - 16, h: zh - 8, text: B.t('Ist {i}\nSoll {s}', { i: String(o.z.ist || ''), s: String(o.z.soll || '') }), size: sm, color: s === 'kritisch' ? 'negText' : 'text', weight: s === 'kritisch' ? 700 : 400, va: 'middle', align: 'right', maxLines: 2, bind: 'felder.ziele.' + o.i + '.ist' }));
        });
      });
    }
  });

  /* ================================================================ 174 Pro und Kontra als Waage */
  GS.modul({
    key: 'waage', gruppe: 'strategie', name: 'Pro und Kontra als Waage', symbol: 'abwaegung',
    kurz: 'Argumente mit Gewicht auf zwei Seiten einer Waage; der Balken neigt sich zur schwereren Seite, die Gewichtsblöcke zeigen jedes Argument in seiner Stärke. Für Entscheidungsvorlagen mit Abwägung.',
    felder: [{ k: 'frage', typ: 'text', label: 'Frage oder Option', std: '' }, { k: 'proText', typ: 'text', label: 'Linke Seite', std: 'Dafür' }, { k: 'kontraText', typ: 'text', label: 'Rechte Seite', std: 'Dagegen' },
      { k: 'argumente', typ: 'liste', label: 'Argumente', sub: [{ k: 'text', typ: 'text', label: 'Argument' }, { k: 'seite', typ: 'auswahl', label: 'Seite', opt: [['pro', 'dafür'], ['kontra', 'dagegen']] }, { k: 'gewicht', typ: 'zahl', label: 'Gewicht 1 bis 5' }] }],
    plaene: [['seite', 'Erst dafür, dann dagegen, dann Ergebnis'], ['einzeln', 'Argument für Argument'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Argumente für den Wechsel in die Cloud überwiegen mit 13 zu 8 Gewichtspunkten', untertitel: 'Abwägung zur Migration der Auftragsverwaltung in die Cloud; Gewicht 1 (gering) bis 5 (entscheidend)', quelle: 'Entscheidungsvorlage, Beispielinhalte',
      felder: { frage: 'Auftragsverwaltung in die Cloud migrieren?', argumente: [
        { text: 'Betriebskosten sinken um ein Viertel', seite: 'pro', gewicht: 4 }, { text: 'Skalierung zu Spitzenzeiten ohne Vorlauf', seite: 'pro', gewicht: 3 }, { text: 'Sicherheitsdienste des Anbieters inklusive', seite: 'pro', gewicht: 4 }, { text: 'Ende der Wartung der alten Plattform 2028', seite: 'pro', gewicht: 2 },
        { text: 'Abhängigkeit von einem Anbieter', seite: 'kontra', gewicht: 3 }, { text: 'Aufsichtliche Anzeige und Prüfung nötig', seite: 'kontra', gewicht: 2 }, { text: 'Migration bindet das Kernteam zwölf Monate', seite: 'kontra', gewicht: 3 }] }
    },
    build(g, B) {
      const T = B.T, L = B.liste('argumente'); if (!L.length) return B.warnung('Keine Argumente.');
      const lab = B.fs('label'), sm = B.fs('klein'), txt = B.fs('text'), box = B.box, pT = B.f('proText', B.t('Dafür')), kT = B.f('kontraText', B.t('Dagegen'));
      const A = L.map((a, i) => ({ a, i, s: a.seite === 'kontra' ? 'kontra' : 'pro', w: GS.clamp(Math.round(GS.num(a.gewicht) || 1), 1, 5) })), pro = A.filter((x) => x.s === 'pro'), kon = A.filter((x) => x.s === 'kontra');
      const sp = GS.sum(pro.map((x) => x.w)), sk = GS.sum(kon.map((x) => x.w)), diff = sp - sk, neig = GS.clamp(diff / Math.max(1, sp + sk), -1, 1) * 9;
      const cx = box.x + box.w / 2, armL = Math.min(box.w * 0.3, 480), baseY = box.y + box.h - sm * 3.6, pivotY = baseY - 60 - lab * 1.2, listW = Math.min(box.w * 0.34, 520);
      const plan = B.plan === 'seite'; if (plan) { B.schritt(1, pT); B.schritt(2, kT); B.schritt(3, B.t('Ergebnis')); }
      if (B.plan === 'einzeln') A.forEach((x, i) => B.schritt(i + 1, String(x.a.text || '')));
      const stE = plan ? 3 : (B.plan === 'einzeln' ? A.length : 0);
      /* Frage oben */
      if (B.f('frage', '')) B.text({ id: 'frage', x: cx - box.w * 0.3, y: box.y, w: box.w * 0.6, text: B.f('frage', ''), size: txt, weight: 700, color: 'title', align: 'center', st: 0, dim: false, maxLines: 2, bind: 'felder.frage' });
      /* Waage: Sockel, Säule, Balken (geneigt), Schalen */
      const rad = neig * Math.PI / 180, yL = pivotY + Math.sin(rad) * armL, yR = pivotY - Math.sin(rad) * armL, xL = cx - Math.cos(rad) * armL, xR = cx + Math.cos(rad) * armL;
      B.poly({ id: 'sockel', pts: [[cx - 70, baseY], [cx + 70, baseY], [cx + 30, baseY - 30], [cx - 30, baseY - 30]], closed: true, fill: 'lineStrong', stroke: null, st: 0, dim: false });
      B.rect({ id: 'saeule', x: cx - 8, y: pivotY, w: 16, h: baseY - 30 - pivotY, fill: 'lineStrong', st: 0, dim: false });
      B.line({ id: 'balken', x1: xL, y1: yL, x2: xR, y2: yR, stroke: 'text', sw: 8, cap: 'round', st: stE, dim: false, ef: 'einblenden', tip: GS.tip(B.t('Ergebnis'), [pT + ' ' + sp + ', ' + kT + ' ' + sk]) });
      B.circle({ id: 'drehpunkt', cx, cy: pivotY, r: 14, fill: 'bg', stroke: 'text', sw: 4, st: 0, dim: false });
      [['pro', pro, xL, yL, pT, 1], ['kontra', kon, xR, yR, kT, 2]].forEach(([s, list, px, py, name, stS]) => {
        const col = s === 'pro' ? T.c.primary : T.c.accent, st = plan ? stS : 0, summe = GS.sum(list.map((x) => x.w));
        /* Schale */
        const sw = Math.min(listW * 0.9, armL * 0.9), sy = py + 40;
        B.line({ id: 'seil:' + s, x1: px, y1: py, x2: px, y2: sy, stroke: 'lineStrong', sw: 2, st, dim: false });
        const tiefe = Math.min(34, sm * 1.7);
        B.path({ id: 'schale:' + s, segs: [['M', px - sw / 2, sy], ['C', px - sw / 4, sy + 2 * tiefe, px + sw / 4, sy + 2 * tiefe, px + sw / 2, sy], ['Z']], fill: GS.mix(col, T.c.bg, 0.8), stroke: col, sw: 3, st, dim: false, ef: 'einblenden' });
        B.text({ id: 'schale:' + s + ':t', x: px - sw / 2, y: sy + tiefe * 1.5 + 4, w: sw, text: B.tn(summe, '{s}: 1 Punkt', '{s}: {n} Punkte', { s: name }), size: lab, weight: 700, color: GS.textFarbe(col, T), align: 'center', st, dim: false, maxLines: 1, ef: 'zaehlen', zahl: { wert: summe, dec: 0, praefix: name + ': ', suffix: summe === 1 ? B.t(' Punkt') : B.t(' Punkte') } });
        /* Gewichtsblöcke auf der Schale, gestapelt */
        let by = sy - 2; const bw0 = Math.min(sw * 0.5, 180);
        list.slice().sort((a, b) => b.w - a.w).forEach((x, j) => {
          const bh = 10 + x.w * 7, bw = bw0 * (0.5 + x.w / 10), stX = B.plan === 'einzeln' ? A.indexOf(x) + 1 : st;
          B.rect({ id: 'g:' + x.i, x: px - bw / 2, y: by - bh, w: bw, h: bh, fill: GS.mix(col, T.c.bg, 0.45 - x.w * 0.08), stroke: T.c.bg, sw: 1, rx: 2, st: stX, ord: j, grp: 'a' + x.i, kat: name, ef: 'gleiten', ori: 'oben', dl: 0.1 * j, tip: GS.tip(String(x.a.text || ''), [B.t('Gewicht {w} von 5', { w: x.w }), name]) });
          if (bh >= sm * 1.1 && bw >= 60) B.text({ id: 'g:' + x.i + ':w', x: px - bw / 2, y: by - bh, w: bw, h: bh, text: String(x.w), size: sm, weight: 700, color: GS.auf(GS.mix(col, T.c.bg, 0.45 - x.w * 0.08), T), align: 'center', va: 'middle', st: stX, grp: 'a' + x.i, dl: 0.2 });
          by -= bh + 2;
        });
        /* Argumentliste außen */
        const lx = s === 'pro' ? box.x : box.x + box.w - listW, ly0 = box.y + (B.f('frage', '') ? txt * 2.8 : 0) + 10, zh = Math.min(lab * 2.3, (pivotY - 40 - ly0) / Math.max(1, list.length));
        S.kopf(B, 'k:' + s, lx, ly0, listW, name, { st, dim: false }, { linie: s === 'pro' ? 'primary' : 'accent' });
        list.forEach((x, j) => {
          const y = ly0 + lab * 1.9 + j * zh, stX = B.plan === 'einzeln' ? A.indexOf(x) + 1 : st, base = { st: stX, ord: j, grp: 'a' + x.i, kat: name, dl: 0.1 * j };
          const sk5 = S.skala5(B, 'a:' + x.i + ':s', lx, y + (zh - 18) / 2 - 2, x.w, base, { s: 16, wort: false, fill: s === 'pro' ? 'primary' : 'accent' });
          B.text(Object.assign({ id: 'a:' + x.i + ':t', x: lx + sk5 + 12, y: y, w: listW - sk5 - 12, h: zh - 2, text: String(x.a.text || ''), size: sm, color: 'text', va: 'middle', maxLines: 2, bind: 'felder.argumente.' + x.i + '.text' }, base));
        });
      });
      const erg = diff > 0 ? B.t('{s} überwiegt mit {a} zu {b}', { s: pT, a: sp, b: sk }) : diff < 0 ? B.t('{s} überwiegt mit {a} zu {b}', { s: kT, a: sk, b: sp }) : B.t('Ausgeglichen mit je {n} Punkten', { n: sp });
      B.text({ id: 'ergebnis', x: cx - 240, y: pivotY - lab * 4.2, w: 480, text: erg, size: lab, weight: 700, color: 'title', align: 'center', st: stE, dim: false, maxLines: 2, ef: 'einblenden', dl: 0.3 });
    }
  });
})();
