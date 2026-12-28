/* vizfoo · Module: Projekte, Risiko und Strategie (Teil 2)
   Bowtie, Strategielandkarte, Technologieradar, Kundenreise, Abdeckungsmatrix, Abhängigkeitsmatrix, Risikoappetit. */
'use strict';

(() => {
  const S = GS.S, stufe = GS.A.stufe, marke = GS.A.marke;
  const leer = (v) => v === '' || v == null;
  const STOPT = [['gut', 'im Plan'], ['warnung', 'gefährdet'], ['kritisch', 'kritisch'], ['offen', 'offen']];
  const STW = { gut: 'im Plan', warnung: 'gefährdet', kritisch: 'kritisch', offen: 'offen' };
  /* Barrieren als Text „Name: Wirksamkeit 0 bis 4“ je Zeile */
  const barrieren = (s) => GS.strs(s).map((x) => { const m = /^(.*?)[:|]\s*([0-4])\s*$/.exec(x); return m ? { n: m[1].trim(), w: +m[2] } : { n: x, w: null }; });
  const WIRK = ['unwirksam', 'schwach', 'teilweise', 'weitgehend', 'voll wirksam'];
  /* Zahlen in Textfeldern bei englischen Inhalten im englischen Format zeigen (6,1 → 6.1; 1.200 → 1,200; 41 % → 41%) */
  const zahlText = (s) => { s = String(s == null ? '' : s); if (GS.inhalt !== 'en') return s; return s.replace(/^([−-]?\d{1,3}(?:\.\d{3})+|[−-]?\d+)(,\d+)?(\s?%)?$/, (a, x, y, p) => x.replace(/\./g, ',') + (y ? '.' + y.slice(1) : '') + (p ? '%' : '')); };

  /* ================================================================ 118 Bowtie */
  GS.modul({
    key: 'bowtie', gruppe: 'risiko', name: 'Ursachen, Barrieren und Folgen (Bowtie)', symbol: 'risiko',
    kurz: 'Links Bedrohungen mit vorbeugenden Barrieren, in der Mitte Gefahr und Schadensereignis, rechts Folgen mit begrenzenden Barrieren; Wirksamkeit als Harvey Ball.',
    felder: [{ k: 'gefahr', typ: 'text', label: 'Gefahr', std: '' }, { k: 'ereignis', typ: 'text', label: 'Schadensereignis (Mitte)', std: '' },
      { k: 'bedrohungen', typ: 'liste', label: 'Bedrohungen', sub: [{ k: 'text', typ: 'text', label: 'Bedrohung' }, { k: 'barrieren', typ: 'area', label: 'Barrieren (Name: Wirksamkeit 0 bis 4)' }] },
      { k: 'folgen', typ: 'liste', label: 'Folgen', sub: [{ k: 'text', typ: 'text', label: 'Folge' }, { k: 'barrieren', typ: 'area', label: 'Barrieren (Name: Wirksamkeit 0 bis 4)' }] }],
    plaene: [['std', 'Ereignis, Ursachen, Folgen, Schwachstellen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Gegen Erpressung schützen viele Barrieren, doch die Wiederherstellung ist nur teilweise wirksam', untertitel: 'Bowtie-Analyse Ransomware im Kernbankensystem, Wirksamkeit der Barrieren von 0 bis 4', quelle: 'Risikoworkshop, Beispielinhalte',
      felder: { gefahr: 'Kriminelle Gruppen mit Erpressungssoftware', ereignis: 'Kernsystem verschlüsselt',
        bedrohungen: [{ text: 'Phishing mit Schadanhang', barrieren: 'Mailfilter: 3\nSchulung: 2' }, { text: 'Gestohlene Zugangsdaten', barrieren: 'Passkeys: 4\nAnomalie­erkennung: 2' }, { text: 'Lücke im Fernzugang', barrieren: 'Patch­prozess: 2\nSegmen­tierung: 3' }],
        folgen: [{ text: 'Ausfall des Zahlungsverkehrs', barrieren: 'Ausweich­betrieb: 2\nWieder­herstellung: 1' }, { text: 'Abfluss von Kundendaten', barrieren: 'Verschlüs­selung: 3\nAbfluss­kontrolle: 2' }, { text: 'Meldepflicht und Aufsicht', barrieren: 'Krisenstab: 3\nMelde­prozess: 4' }] }
    },
    build(g, B) {
      const T = B.T, LB = B.liste('bedrohungen'), LF = B.liste('folgen'); if (!LB.length || !LF.length) return B.warnung('Bedrohungen und Folgen nötig.');
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan === 'std', sp = (k) => (plan ? k : 0);
      if (plan) ['Gefahr und Ereignis', 'Bedrohungen und Vorbeugung', 'Folgen und Begrenzung', 'Schwache Barrieren'].forEach((t, i) => B.schritt(i, B.t(t)));
      const legH = sm * 2, cx = box.x + box.w / 2, R = Math.min(96, box.h * 0.15), gefH = lab * 3.9, top = box.y + gefH + 20, bot = box.y + box.h - legH;
      const cy = (top + bot) / 2 + 10, endW = Math.min(220, box.w * 0.14), bW = Math.min(190, (box.w / 2 - R - endW - 60) / 2 - 12), bH = sm * 4.4;
      /* Gefahr oben, Ereignis in der Mitte */
      B.rect({ id: 'gef', x: cx - 300, y: box.y, w: 600, h: gefH, fill: 'panel2', stroke: 'text', sw: 2, dash: 'dash', rx: 4, st: 0, dim: false });
      B.text({ id: 'gef:k', x: cx - 284, y: box.y + 8, w: 568, text: B.t('Gefahr'), size: sm, weight: 700, color: 'muted', align: 'center', st: 0, dim: false });
      B.text({ id: 'gef:t', x: cx - 284, y: box.y + 8 + sm * 1.3, w: 568, h: gefH - 16 - sm * 1.3, text: B.f('gefahr', ''), size: lab, weight: 700, align: 'center', va: 'middle', maxLines: 2, st: 0, dim: false, bind: 'felder.gefahr' });
      B.line({ id: 'gef:v', x1: cx, y1: box.y + gefH, x2: cx, y2: cy - R, stroke: 'lineStrong', sw: 2, arrow: 'end', role: 'connector', st: 0, dim: false });
      B.circle({ id: 'ev', cx, cy, r: R, fill: 'neg', st: 0, ef: 'wachsen', wvon: 0.4, dim: false });
      B.text({ id: 'ev:t', x: cx - R * 0.8, y: cy - R * 0.6, w: R * 1.6, h: R * 1.2, text: B.f('ereignis', ''), size: lab, weight: 700, color: GS.auf(T.c.neg, T), align: 'center', va: 'middle', maxLines: 3, st: 0, dim: false, bind: 'felder.ereignis' });
      const schwach = [];
      const seite = (L, links, st, pre) => {
        const n = L.length, rh = (bot - top) / n, xEnd = links ? box.x : box.x + box.w - endW, xBus = links ? cx - R - 40 : cx + R + 40;
        L.forEach((z, i) => {
          const y = top + (i + 0.5) * rh, base = { st, ord: i, grp: pre + i, kat: z.text }, bs = barrieren(z.barrieren);
          B.rect(Object.assign({}, base, { id: pre + i, x: xEnd, y: y - bH * 0.6, w: endW, h: bH * 1.2, fill: links ? 'panel2' : 'bg', stroke: links ? null : 'neg', sw: 2.5, rx: 4 }));
          B.text(Object.assign({}, base, { id: pre + i + ':t', x: xEnd + 12, y: y - bH * 0.6, w: endW - 24, h: bH * 1.2, text: String(z.text || ''), size: sm, weight: 700, va: 'middle', maxLines: 3, bind: 'felder.' + (links ? 'bedrohungen' : 'folgen') + '.' + i + '.text' }));
          const xa = links ? xEnd + endW : xBus, xb = links ? xBus : xEnd;
          B.line(Object.assign({}, base, { id: pre + i + ':l', x1: xa, y1: y, x2: xb, y2: y, stroke: 'lineStrong', sw: 2.5, role: 'connector', ef: 'aufdecken', ori: links ? 'links' : 'rechts', arrow: links ? null : 'end' }));
          const slot = (Math.abs(xb - xa) - 20) / Math.max(1, bs.length);
          bs.forEach((b, q) => {
            const bx = Math.min(xa, xb) + 10 + (links ? q : bs.length - 1 - q) * slot + (slot - bW) / 2, b2 = Object.assign({}, base, { ord: i + 0.1 + q * 0.01, dl: 0.2 + q * 0.1, tip: GS.tip(b.n, [b.w != null ? B.t('Wirksamkeit {w} von 4: {s}', { w: b.w, s: B.t(WIRK[b.w]) }) : B.t('Wirksamkeit offen')]) });
            const weak = b.w != null && b.w <= 1; if (weak) schwach.push(pre + i + ':b' + q);
            B.rect(Object.assign({}, b2, { id: pre + i + ':b' + q, x: bx, y: y - bH / 2, w: bW, h: bH, fill: 'bg', stroke: weak ? 'grenze' : 'primary', sw: weak ? 3.5 : 2.5, dash: weak ? 'dash' : null, rx: 2 }));
            B.text(Object.assign({}, b2, { id: pre + i + ':b' + q + ':t', x: bx + 8, y: y - bH / 2 + 4, w: bW - 16, h: bH - sm * 1.5 - 6, text: b.n, size: sm, align: 'center', va: 'middle', maxLines: 2 }));
            if (b.w != null) S.harvey(B, pre + i + ':b' + q + ':h', bx + bW / 2, y + bH / 2 - sm * 0.75, sm * 0.5, b.w, 4, b2);
          });
        });
        const ys = L.map((_, i) => top + (i + 0.5) * rh);
        B.line({ id: pre + 'bus', x1: xBus, y1: Math.min(ys[0], cy), x2: xBus, y2: Math.max(ys[ys.length - 1], cy), stroke: 'lineStrong', sw: 2.5, role: 'connector', st, ef: 'zeichnen' });
        B.line({ id: pre + 'in', x1: links ? xBus : cx + R, y1: cy, x2: links ? cx - R : xBus, y2: cy, stroke: 'lineStrong', sw: 2.5, arrow: links ? 'end' : null, role: 'connector', st, ef: 'zeichnen' });
        B.text({ id: pre + 'k', x: links ? xEnd : xEnd + endW, y: top - sm * 1.7, anchor: links ? 'start' : 'end', text: links ? B.t('Bedrohungen  ·  vorbeugende Barrieren →') : B.t('← begrenzende Barrieren  ·  Folgen'), size: sm, weight: 700, color: 'muted', st, dim: false });
      };
      seite(LB, true, sp(1), 'u'); seite(LF, false, sp(2), 'f');
      if (plan) B.hebe(3, schwach);
      let lx = box.x; const ly = box.y + box.h - legH / 2;
      [0, 2, 4].forEach((w) => { S.harvey(B, 'lg:' + w, lx + 11, ly, 10, w, 4, { st: 0, dim: false, role: 'legende' }); const t = B.text({ id: 'lg:' + w + ':t', x: lx + 28, y: ly, vAnchor: 'middle', text: B.t(WIRK[w]), size: sm, st: 0, dim: false, role: 'legende' }); lx += 28 + t.w + 26; });
      B.rect({ id: 'lg:s', x: lx, y: ly - 11, w: 34, h: 22, fill: 'bg', stroke: 'grenze', sw: 3, dash: 'dash', st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:s:t', x: lx + 44, y: ly, vAnchor: 'middle', text: B.t('Barriere mit Wirksamkeit 0 oder 1 ({n})', { n: schwach.length }), size: sm, st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 119 Strategielandkarte */
  GS.modul({
    key: 'strategielandkarte', gruppe: 'strategie', name: 'Strategielandkarte mit Ursache und Wirkung', symbol: 'strategie',
    kurz: 'Vier Perspektiven der Balanced Scorecard als Bänder; Ziele mit Kennzahl, Ist, Ziel und Status, verbunden über Ursache-Wirkungs-Ketten nach oben.',
    daten: { spalten: [{ k: 'perspektive', label: 'Perspektive', typ: 'text' }, { k: 'id', label: 'Kürzel', typ: 'text' }, { k: 'ziel', label: 'Strategisches Ziel', typ: 'text' }, { k: 'kpi', label: 'Kennzahl', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'text' }, { k: 'soll', label: 'Ziel', typ: 'text' }, { k: 'status', label: 'Status', typ: 'text' }, { k: 'wirkt', label: 'Wirkt auf (Kürzel ; getrennt)', typ: 'text' }] },
    felder: [{ k: 'perspektiven', typ: 'strs', label: 'Perspektiven von oben nach unten', std: 'Finanzen\nKunden und Aufsicht\nProzesse\nLernen und Entwicklung' }],
    plaene: [['band', 'Von unten nach oben'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Kette von Kompetenz über Erkennung bis zum vermiedenen Schaden ist geschlossen, nur die Automatisierung hinkt', untertitel: 'Strategielandkarte Informationssicherheit 2027 mit Kennzahlen, Stand drittes Quartal', quelle: 'Strategieplanung, Beispielinhalte',
      daten: { spalten: [{ k: 'perspektive', label: 'Perspektive', typ: 'text' }, { k: 'id', label: 'Kürzel', typ: 'text' }, { k: 'ziel', label: 'Ziel', typ: 'text' }, { k: 'kpi', label: 'Kennzahl', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'text' }, { k: 'soll', label: 'Ziel', typ: 'text' }, { k: 'status', label: 'Status', typ: 'text' }, { k: 'wirkt', label: 'Wirkt auf', typ: 'text' }],
        zeilen: [['Finanzen', 'F1', 'Erwarteten Schaden senken', 'Schaden in Mio. Euro', '6,1', '4,0', 'warnung', ''], ['Finanzen', 'F2', 'Kosten je Fall senken', 'Euro je Fall', '410', '350', 'gut', ''],
          ['Kunden und Aufsicht', 'K1', 'Keine Feststellung der Aufsicht', 'offene Feststellungen', '2', '0', 'warnung', 'F1'], ['Kunden und Aufsicht', 'K2', 'Vertrauen der Fachbereiche', 'Zufriedenheit 1 bis 5', '4,1', '4,3', 'gut', 'F2'],
          ['Prozesse', 'P1', 'Schneller erkennen', 'Minuten bis Erkennung', '18', '15', 'gut', 'K1'], ['Prozesse', 'P2', 'Automatisch reagieren', 'Anteil automatisiert', '41 %', '70 %', 'kritisch', 'K2'], ['Prozesse', 'P3', 'Lieferanten steuern', 'Lieferanten bewertet', '68 %', '100 %', 'warnung', 'K1'],
          ['Lernen und Entwicklung', 'L1', 'Kompetenz im SOC', 'Zertifizierte Analysten', '9', '12', 'gut', 'P1; P2'], ['Lernen und Entwicklung', 'L2', 'Daten als Grundlage', 'Quellen angebunden', '74 %', '90 %', 'warnung', 'P1; P3']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Ziele.');
      /* Status als Kennung; englische Daten (good, warning, critical, open, on track, at risk) werden zugeordnet */
      const statusCode = (v) => { const t = String(v || 'offen').trim(), k = t.toLowerCase(); return { good: 'gut', 'on track': 'gut', warning: 'warnung', 'at risk': 'warnung', critical: 'kritisch', open: 'offen' }[k] || t; };
      const P = GS.strs(B.f('perspektiven', '')); rows.forEach((r) => { if (!P.includes(String(r.perspektive))) P.push(String(r.perspektive)); });
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, gap = 54, labW = 210, plan = B.plan, nP = P.length;
      const bh = (box.h - gap * (nP - 1)) / nP, ids = GS.listeIds(rows.map((r) => ({ id: r.id, text: r.ziel })), 'Z'), node = new Map();
      P.forEach((p, k) => {
        const y = box.y + k * (bh + gap), st = plan === 'band' ? nP - k : 0, arr = rows.map((r, i) => ({ r, i })).filter((x) => String(x.r.perspektive) === p); if (plan === 'band') B.schritt(st, p);
        B.rect({ id: 'p:' + k, x: box.x, y: y - 8, w: box.w, h: bh + 16, fill: 'panel3', rx: 4, st, dim: false, grp: 'p' + k });
        B.text({ id: 'p:' + k + ':t', x: box.x + 14, y: y - 8, w: labW - 24, h: bh + 16, text: p, size: lab, weight: 700, color: 'title', va: 'middle', maxLines: 3, st, dim: false });
        const nw = Math.min(440, (box.w - labW - 20 * (arr.length + 1)) / Math.max(1, arr.length)), tot = arr.length * nw + (arr.length - 1) * 30, x0 = box.x + labW + (box.w - labW - tot) / 2;
        arr.forEach((x, q) => {
          const r = x.r, nx = x0 + q * (nw + 30), s = statusCode(r.status), base = { st, ord: q, grp: 'p' + k, kat: String(r.ziel), tip: GS.tip(ids[x.i] + ' ' + r.ziel, [r.kpi ? B.t('{k}: Ist {i}, Ziel {z}', { k: r.kpi, i: zahlText(r.ist), z: zahlText(r.soll) }) : null, STW[s] ? B.t(STW[s]) : s]) };
          node.set(ids[x.i], { x: nx, y, w: nw, h: bh, k, st });
          B.rect(Object.assign({}, base, { id: 'z:' + ids[x.i], x: nx, y, w: nw, h: bh, fill: 'bg', stroke: s === 'kritisch' ? 'grenze' : 'primary', sw: s === 'kritisch' ? 3.5 : 2, rx: 6 }));
          B.text(Object.assign({}, base, { id: 'z:' + ids[x.i] + ':t', x: nx + 14, y: y + 10, w: nw - 60, text: String(r.ziel || ''), size: lab, weight: 700, color: 'title', maxLines: 2, bind: GS.D.cellBind(r, B, 'ziel') }));
          GS.statusMarke(B, 'z:' + ids[x.i] + ':s', nx + nw - 24, y + 22, s, Object.assign({}, base, { dl: 0.2, bind: GS.D.cellBind(r, B, 'status') }), 11);
          if (r.kpi) B.text(Object.assign({}, base, { id: 'z:' + ids[x.i] + ':k', x: nx + 14, y: y + bh - sm * 1.45 - 8, w: nw - 28, text: B.t('{k}: {i} (Ziel {z})', { k: r.kpi, i: zahlText(r.ist), z: zahlText(r.soll) }), size: sm, color: 'muted', maxLines: 1, dl: 0.2 }));
        });
      });
      /* Ursache-Wirkung: je Ziel eine Sammelschiene unterhalb, Quellen münden senkrecht hinein */
      const ziele = new Map(); rows.forEach((r, i) => GS.strs(r.wirkt).forEach((t) => { if (!node.has(t)) { B.warnung('Ziel „{z}“ unbekannt.', { z: t }); return; } if (!ziele.has(t)) ziele.set(t, []); ziele.get(t).push(ids[i]); }));
      const lane = new Map(); [...ziele.keys()].forEach((t) => { const n = node.get(t); const c = lane.get(n.k) || 0; lane.set(n.k, c + 1); n.lane = c; });
      ziele.forEach((src, t) => {
        const n = node.get(t), yBus = n.y + n.h + 14 + n.lane * 12, xt = n.x + n.w / 2, xs = src.map((sid, q) => { const m = node.get(sid); return m.x + m.w * (0.3 + 0.4 * ((q + 1) / (src.length + 1))); });
        const st = plan === 'band' ? Math.min(...src.map((sid) => node.get(sid).st)) : 0, base = { st, ord: 20, role: 'connector', ef: 'zeichnen', dim: false };
        src.forEach((sid, q) => { const m = node.get(sid); B.line(Object.assign({}, base, { id: 'w:' + sid + '>' + t, x1: xs[q], y1: m.y, x2: xs[q], y2: yBus, stroke: 'lineStrong', sw: 2 })); });
        const x0 = Math.min(xt, ...xs), x1 = Math.max(xt, ...xs);
        if (x1 - x0 > 1) B.line(Object.assign({}, base, { id: 'w:' + t + ':b', x1: x0, y1: yBus, x2: x1, y2: yBus, stroke: 'lineStrong', sw: 2 }));
        B.line(Object.assign({}, base, { id: 'w:' + t + ':z', x1: xt, y1: yBus, x2: xt, y2: n.y + n.h, stroke: 'lineStrong', sw: 2, arrow: 'end' }));
      });
    }
  });

  /* ================================================================ 120 Technologieradar */
  /* Ring und Bewegung als Auswahl: Werte ohne Umlaut, Bezeichnungen je Sprache (Adopt, Trial, Assess, Hold) */
  const RINGE = ['einsetzen', 'erproben', 'prüfen', 'zurückstellen'], RINGK = ['einsetzen', 'erproben', 'pruefen', 'zurueckstellen'];
  const BEWK = ['neu', 'rein', 'raus', 'gleich'], BEWL = ['neu', 'nach innen gerückt', 'nach außen gerückt', 'unverändert'];
  /* frühere Textwerte und englische Begriffe (auch aus Antworten von p&c) */
  const RING_EN = ['adopt', 'trial', 'assess', 'hold'], BEW_EN = [['new'], ['in', 'moved in', 'moving in'], ['out', 'moved out', 'moving out'], ['unchanged', 'same']];
  GS.modul({
    key: 'technologieradar', gruppe: 'strategie', name: 'Technologieradar', symbol: 'sicht',
    kurz: 'Vier Bereiche mal vier Ringe von „einsetzen“ bis „zurückstellen“; nummerierte Punkte zeigen Neuzugänge und Bewegungen durch Form, die Listen daneben erklären sie.',
    daten: { spalten: [{ k: 'name', label: 'Technologie', typ: 'text' }, { k: 'bereich', label: 'Bereich', typ: 'text' }, { k: 'ring', label: 'Ring', typ: 'auswahl', opt: RINGK.map((k, i) => [k, RINGE[i]]) }, { k: 'bewegung', label: 'Bewegung', typ: 'auswahl', opt: BEWK.map((k, i) => [k, BEWL[i]]) }] },
    felder: [{ k: 'bereiche', typ: 'strs', label: 'Bereiche (4, im Uhrzeigersinn ab oben rechts)', std: '' }],
    plaene: [['ring', 'Ring für Ring von innen'], ['bereich', 'Bereich für Bereich'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Passkeys und KI-gestützte Analyse rücken in den Einsatz, klassische Proxys werden zurückgestellt', untertitel: 'Technologieradar Informationssicherheit, Ausgabe Herbst 2026', quelle: 'Architekturboard, Beispielinhalte', felder: { bereiche: 'Identität\nErkennung\nInfrastruktur\nDaten und KI' },
      daten: { spalten: [{ k: 'name', label: 'Technologie', typ: 'text' }, { k: 'bereich', label: 'Bereich', typ: 'text' }, { k: 'ring', label: 'Ring', typ: 'auswahl' }, { k: 'bewegung', label: 'Bewegung', typ: 'auswahl' }],
        zeilen: [['Passkeys', 'Identität', 'einsetzen', 'rein'], ['Zugriff nach Risiko', 'Identität', 'erproben', 'neu'], ['Dezentrale Identitäten', 'Identität', 'pruefen', 'gleich'], ['Statische Passwörter', 'Identität', 'zurueckstellen', 'raus'],
          ['EDR auf Servern', 'Erkennung', 'einsetzen', 'gleich'], ['KI-gestützte Analyse', 'Erkennung', 'einsetzen', 'rein'], ['Täuschungssysteme', 'Erkennung', 'erproben', 'gleich'], ['Erkennung als Code', 'Erkennung', 'pruefen', 'neu'],
          ['Mikrosegmentierung', 'Infrastruktur', 'erproben', 'rein'], ['SASE', 'Infrastruktur', 'pruefen', 'gleich'], ['Klassischer Proxy', 'Infrastruktur', 'zurueckstellen', 'raus'], ['Vertrauliches Rechnen', 'Infrastruktur', 'pruefen', 'neu'],
          ['Datenklassifizierung mit KI', 'Daten und KI', 'erproben', 'neu'], ['Schutz vor Prompt-Angriffen', 'Daten und KI', 'erproben', 'neu'], ['Quantensichere Verfahren', 'Daten und KI', 'pruefen', 'gleich'], ['Tokenisierung', 'Daten und KI', 'einsetzen', 'gleich']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Technologien.');
      /* Ring und Bewegung erkennen: Auswahlwert, deutsche oder englische Bezeichnung, frühere Textwerte in beiden Sprachen */
      const norm = (v) => String(v == null ? '' : v).trim().toLowerCase();
      const ringNr = (v) => { v = norm(v); return RINGK.findIndex((k, i) => [k, RINGE[i], B.t(RINGE[i]), GS.tl('en', RINGE[i], null, 'technologieradar'), RING_EN[i]].some((x) => norm(x) === v)); };
      const bewegung = (v) => { v = norm(v); const i = BEWK.findIndex((k, j) => [k, BEWL[j], B.t(BEWL[j]), B.t(k), GS.tl('en', BEWL[j], null, 'technologieradar'), GS.tl('en', k, null, 'technologieradar')].concat(BEW_EN[j]).some((x) => norm(x) === v)); return i < 0 ? v : BEWK[i]; };
      let Q = GS.strs(B.f('bereiche', '')); rows.forEach((r) => { if (!Q.includes(String(r.bereich)) && Q.length < 4) Q.push(String(r.bereich)); }); Q = Q.slice(0, 4); while (Q.length < 4) Q.push(B.t('Bereich {n}', { n: Q.length + 1 }));
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan, R = Math.min(box.h / 2 - sm * 1.5, box.w * 0.24), cx = box.x + box.w / 2, cy = box.y + box.h / 2, rw = R / 4.2;
      const rr = [R * 0.42, R * 0.64, R * 0.83, R];
      const ri = (k) => (k ? rr[k - 1] : 0);
      if (plan === 'ring') RINGE.forEach((r, k) => B.schritt(k + 1, B.t(r))); if (plan === 'bereich') Q.forEach((q, k) => B.schritt(k + 1, q));
      RINGE.slice().reverse().forEach((_, q) => { const k = 3 - q; B.circle({ id: 'r:' + k, cx, cy, r: rr[k], fill: stufe(T.seq.slice(0, 3), (3 - k) / 3 * 0.9), stroke: 'bg', sw: 3, st: 0, dim: false, role: 'raster' }); });
      B.line({ id: 'ah', x1: cx - R - 10, y1: cy, x2: cx + R + 10, y2: cy, stroke: 'bg', sw: 5, st: 0, dim: false, role: 'raster' }); B.line({ id: 'av', x1: cx, y1: cy - R - 10, x2: cx, y2: cy + R + 10, stroke: 'bg', sw: 5, st: 0, dim: false, role: 'raster' });
      RINGE.forEach((r, k) => B.text({ id: 'r:' + k + ':t', x: cx, y: k ? cy + (ri(k) + rr[k]) / 2 : cy, anchor: 'middle', vAnchor: 'middle', text: B.t(r), size: sm, weight: 700, color: 'title', fill: GS.mix(T.seq[0], T.c.bg, 0.2), st: 0, dim: false }));
      /* Quadrantenwinkel: 0 = oben, im Uhrzeigersinn */
      const listW = (box.w - 2 * R) / 2 - 50, ecken = [[1, -1], [1, 1], [-1, 1], [-1, -1]], nr = []; let z = 0;
      Q.forEach((q, k) => { rows.forEach((r, i) => { if (String(r.bereich) === q) nr.push({ r, i, k, n: ++z }); }); });
      Q.forEach((q, k) => {
        const [sx, sy] = ecken[k], arr = nr.filter((x) => x.k === k), lx = sx > 0 ? cx + R + 50 : box.x, ly0 = sy < 0 ? box.y : cy + 20, st = plan === 'bereich' ? k + 1 : 0;
        B.text({ id: 'q:' + k, x: lx, y: ly0, w: listW, text: q, size: lab, weight: 700, color: 'title', st: plan === 'bereich' ? k + 1 : 0, dim: false });
        RINGE.forEach((ring, rk) => {
          const im = arr.filter((x) => ringNr(x.r.ring) === rk), a0 = k * 90, n = im.length;
          im.forEach((x, j) => {
            const rm = (ri(rk) + rr[rk]) / 2, lw2 = GS.textW(B.t(ring), sm, 700, T) / 2 + 22, rand = (b) => (rk === 0 ? (b % 180 === 90 ? 24 : 10) : (b === 180 ? Math.asin(Math.min(0.95, lw2 / rm)) * 180 / Math.PI + 4 : 10)), u0 = a0 + rand(a0), u1 = a0 + 90 - rand(a0 + 90);
            const ang = u0 + (u1 - u0) * (n > 1 ? j / (n - 1) : 0.5), rad = rk === 0 ? rr[0] * 0.7 : ri(rk) + (rr[rk] - ri(rk)) * (n > 2 && j % 2 ? 0.68 : 0.42), a = (ang - 90) * Math.PI / 180;
            const px = cx + rad * Math.cos(a), py = cy + rad * Math.sin(a), bw = bewegung(x.r.bewegung || 'gleich'), stB = plan === 'ring' ? rk + 1 : st, base = { st: stB, ord: x.n * 0.01, grp: 'q' + k, kat: ring, tip: GS.tip(x.n + '  ' + x.r.name, [q + ', ' + B.t(ring), B.t({ neu: 'neu im Radar', rein: 'nach innen gerückt', raus: 'nach außen gerückt' }[bw] || 'unverändert')]) };
            if (bw === 'rein' || bw === 'raus') { const s = 16, inn = bw === 'rein', ux = Math.cos(a), uy = Math.sin(a), d = inn ? -1 : 1; B.poly(Object.assign({}, base, { id: 'b:' + x.n, pts: [[px + d * ux * s * 1.2, py + d * uy * s * 1.2], [px - d * ux * s * 0.7 - uy * s, py - d * uy * s * 0.7 + ux * s], [px - d * ux * s * 0.7 + uy * s, py - d * uy * s * 0.7 - ux * s]], closed: true, fill: 'primary', ef: 'wachsen', wvon: 0 })); }
            else B.circle(Object.assign({}, base, { id: 'b:' + x.n, cx: px, cy: py, r: 15, fill: 'primary', ef: 'wachsen', wvon: 0 }));
            if (bw === 'neu') B.circle(Object.assign({}, base, { id: 'b:' + x.n + ':n', cx: px, cy: py, r: 21, fill: null, stroke: 'primary', sw: 2.5, ef: 'wachsen', wvon: 0, dl: 0.1 }));
            B.text(Object.assign({}, base, { id: 'b:' + x.n + ':t', x: px - 15, y: py - 15, w: 30, h: 30, text: String(x.n), size: sm, weight: 700, color: GS.auf(T.c.primary, T), align: 'center', va: 'middle', dl: 0.1, noshrink: true }));
            x.ring = rk;
          });
        });
        const zl = sm * 1.32; let y = ly0 + lab * 1.5;
        if (k === 1) B.text({ id: 'lg', x: lx, y: box.y + box.h - sm * 2.7, w: listW, text: B.t('Kreis: unverändert. Mit Ring: neu. Dreieck: rückt vor oder zurück, die Spitze zeigt die Richtung.'), size: sm, color: 'muted', maxLines: 2, st: 0, dim: false, role: 'legende' });
        arr.slice().sort((a, b) => a.ring - b.ring || a.n - b.n).forEach((x) => { const bw = bewegung(x.r.bewegung);
          B.text({ id: 'l:' + x.n, x: lx, y, w: listW, text: x.n + '  ' + x.r.name + (bw === 'neu' ? ' ' + B.t('(neu)') : bw === 'rein' ? ' ' + B.t('(rückt vor)') : bw === 'raus' ? ' ' + B.t('(zurück)') : ''), size: sm, weight: x.ring === 0 ? 700 : 400, maxLines: 1, st: plan === 'ring' ? x.ring + 1 : st, grp: 'q' + k, bind: GS.D.cellBind(x.r, B, 'name') }); y += zl; });
      });
    }
  });

  /* ================================================================ 121 Kundenreise */
  GS.modul({
    key: 'kundenreise', gruppe: 'ablauf', name: 'Kundenreise mit Erlebenskurve', symbol: 'mensch',
    kurz: 'Phasen als Kopf, darunter Handlungen, Kontaktpunkte, die Erlebenskurve von −2 bis +2, Schmerzpunkte und Chancen je Phase.',
    felder: [{ k: 'person', typ: 'text', label: 'Person oder Rolle', std: '' }, { k: 'phasen', typ: 'liste', label: 'Phasen', sub: [{ k: 'name', typ: 'text', label: 'Phase' }, { k: 'handlung', typ: 'area', label: 'Handlungen' }, { k: 'kontakt', typ: 'text', label: 'Kontaktpunkte' }, { k: 'erleben', typ: 'zahl', label: 'Erleben −2 bis +2' }, { k: 'schmerz', typ: 'text', label: 'Schmerzpunkt' }, { k: 'chance', typ: 'text', label: 'Chance' }] }],
    plaene: [['phase', 'Phase für Phase'], ['zeile', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Beim Zugang zu neuen Systemen kippt das Erleben, dort liegt der größte Hebel', untertitel: 'Reise einer neuen Fondsmanagerin durch die Sicherheitsprozesse in den ersten acht Wochen', quelle: 'Interviews mit Neueingestellten, Beispielinhalte',
      felder: { person: 'Neue Fondsmanagerin', phasen: [
        { name: 'Vertrag', handlung: 'Unterlagen unterschreiben', kontakt: 'Personalportal', erleben: 1, schmerz: 'Doppelte Angaben', chance: 'Daten einmal erfassen' },
        { name: 'Erster Tag', handlung: 'Gerät abholen, anmelden', kontakt: 'IT-Ausgabe', erleben: 1, schmerz: 'Wartezeit am Schalter', chance: 'Gerät vorab zusenden' },
        { name: 'Zugänge', handlung: 'Rechte für Handelssysteme beantragen', kontakt: 'Antragsportal, Vorgesetzte', erleben: -2, schmerz: 'Neun Tage bis zum Handelszugang', chance: 'Rollenpaket je Funktion' },
        { name: 'Schulung', handlung: 'Pflichtschulungen absolvieren', kontakt: 'Lernplattform', erleben: -1, schmerz: 'Sechs Stunden ohne Bezug zur Rolle', chance: 'Kurze Lernpfade je Rolle' },
        { name: 'Alltag', handlung: 'Mit Passkey arbeiten, Fragen klären', kontakt: 'Servicedesk, Chat', erleben: 2, schmerz: 'Wenige', chance: 'Paten für Sicherheitsfragen' }] }
    },
    build(g, B) {
      const T = B.T, P = B.liste('phasen'); if (!P.length) return B.warnung('Keine Phasen.');
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, labW = 200, plan = B.plan, cw = (box.w - labW) / P.length, x0 = box.x + labW;
      const kopf = lab * 2.4, zeilen = [['handlung', 'Handlungen', 1.15], ['kontakt', 'Kontaktpunkte', 0.8], ['erleben', 'Erleben', 1.6], ['schmerz', 'Schmerzpunkte', 0.95], ['chance', 'Chancen', 0.95]];
      const tot = GS.sum(zeilen.map((z) => z[2])), hAv = box.h - kopf - 10 - (B.f('person', '') ? 0 : 0), ry = []; let y = box.y + kopf + 10; zeilen.forEach((z) => { ry.push([y, hAv * z[2] / tot]); y += hAv * z[2] / tot; });
      if (plan === 'phase') P.forEach((p, i) => B.schritt(i + 1, String(p.name || ''))); if (plan === 'zeile') zeilen.forEach((z, k) => B.schritt(k + 1, B.t(z[1])));
      const stPZ = (i, k) => (plan === 'phase' ? i + 1 : plan === 'zeile' ? k + 1 : 0);
      if (B.f('person', '')) B.text({ id: 'person', x: box.x, y: box.y, w: labW - 20, h: kopf, text: B.f('person', ''), size: sm, weight: 700, color: 'muted', va: 'middle', maxLines: 2, st: 0, dim: false, bind: 'felder.person' });
      P.forEach((p, i) => { const st = plan === 'phase' ? i + 1 : 0;
        B.poly({ id: 'ph:' + i, pts: S.chevron(x0 + i * cw, box.y, cw - 4, kopf, 22, i === 0), closed: true, fill: 'primary', st, ord: i, ef: 'einblenden' });
        B.text({ id: 'ph:' + i + ':t', x: x0 + i * cw + (i ? 26 : 12), y: box.y, w: cw - 56, h: kopf, text: String(p.name || ''), size: lab, weight: 700, color: GS.auf(T.c.primary, T), va: 'middle', maxLines: 1, st, ord: i, bind: 'felder.phasen.' + i + '.name' }); });
      zeilen.forEach(([k, l], q) => { const [yy, hh] = ry[q];
        B.line({ id: 'z:' + q, x1: box.x, y1: yy, x2: box.x + box.w, y2: yy, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle' });
        B.text({ id: 'z:' + q + ':t', x: box.x, y: yy + 10, w: labW - 20, text: B.t(l), size: lab, weight: 700, color: k === 'schmerz' ? 'negText' : 'text', st: plan === 'zeile' ? q + 1 : 0, dim: false }); });
      const [ey, eh] = ry[2], ys = GS.lin(-2, 2, ey + eh - 18, ey + 18);
      [-2, 0, 2].forEach((v) => { B.line({ id: 'e:g' + v, x1: x0, y1: ys(v), x2: box.x + box.w, y2: ys(v), stroke: v ? 'line' : 'lineStrong', sw: v ? 1 : 2, dash: v ? 'fein' : null, st: 0, dim: false, role: 'raster' }); B.text({ id: 'e:l' + v, x: x0 - 12, y: ys(v), vAnchor: 'middle', anchor: 'end', text: v > 0 ? '+2' : v < 0 ? '−2' : '0', size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      const pts = P.map((p, i) => [x0 + (i + 0.5) * cw, ys(GS.clamp(GS.num(p.erleben), -2, 2))]);
      if (plan === 'phase') { for (let i = 1; i < pts.length; i++) B.line({ id: 'e:k' + i, x1: pts[i - 1][0], y1: pts[i - 1][1], x2: pts[i][0], y2: pts[i][1], stroke: 'primary', sw: 4, st: i + 1, ef: 'zeichnen' }); }
      else B.poly({ id: 'e:k', pts, stroke: 'primary', sw: 4, st: plan === 'zeile' ? 3 : 0, ef: 'zeichnen' });
      P.forEach((p, i) => {
        const x = x0 + i * cw, v = GS.clamp(GS.num(p.erleben), -2, 2), neg = v < 0;
        B.text({ id: 'h:' + i, x: x + 12, y: ry[0][0] + 10, w: cw - 24, h: ry[0][1] - 20, text: String(p.handlung || ''), size: sm, st: stPZ(i, 0), grp: 'p' + i, bind: 'felder.phasen.' + i + '.handlung' });
        B.text({ id: 'k:' + i, x: x + 12, y: ry[1][0] + 10, w: cw - 24, h: ry[1][1] - 20, text: String(p.kontakt || ''), size: sm, color: 'muted', st: stPZ(i, 1), grp: 'p' + i, bind: 'felder.phasen.' + i + '.kontakt' });
        marke(B, 'e:' + i, neg ? 'quadrat' : 'kreis', pts[i][0], pts[i][1], 11, neg ? T.c.neg : T.c.primary, { st: stPZ(i, 2), grp: 'p' + i, dl: 0.3, tip: GS.tip(String(p.name || ''), [B.t('Erleben {v}', { v: GS.fmtS(v, 0) })]), bind: 'felder.phasen.' + i + '.erleben' });
        B.text({ id: 'e:' + i + ':t', x: pts[i][0], y: pts[i][1] + (neg ? 16 : -16 - sm * 1.25), anchor: 'middle', text: v > 0 ? '+' + GS.fmt(v) : GS.fmtS(v), size: sm, weight: 700, color: neg ? 'negText' : 'text', st: stPZ(i, 2), grp: 'p' + i, dl: 0.35 });
        const sch = String(p.schmerz || ''), crit = neg && sch;
        if (crit) GS.statusMarke(B, 's:' + i + ':m', x + 22, ry[3][0] + 22, 'kritisch', { st: stPZ(i, 3), grp: 'p' + i }, 9);
        B.text({ id: 's:' + i, x: x + (crit ? 42 : 12), y: ry[3][0] + 10, w: cw - (crit ? 54 : 24), h: ry[3][1] - 20, text: sch, size: sm, weight: crit ? 700 : 400, st: stPZ(i, 3), grp: 'p' + i, bind: 'felder.phasen.' + i + '.schmerz' });
        if (p.chance) { B.circle({ id: 'c:' + i + ':m', cx: x + 22, cy: ry[4][0] + 22, r: 9, fill: null, stroke: 'primary', sw: 3, st: stPZ(i, 4), grp: 'p' + i });
          B.text({ id: 'c:' + i, x: x + 42, y: ry[4][0] + 10, w: cw - 54, h: ry[4][1] - 20, text: String(p.chance), size: sm, st: stPZ(i, 4), grp: 'p' + i, bind: 'felder.phasen.' + i + '.chance' }); }
        if (i) B.line({ id: 'v:' + i, x1: x, y1: box.y + kopf + 10, x2: x, y2: box.y + box.h, stroke: 'line', sw: 1, st: 0, dim: false, role: 'raster' });
      });
    }
  });

  /* ================================================================ 122 Abdeckungsmatrix */
  GS.modul({
    key: 'abdeckung', gruppe: 'risiko', name: 'Abdeckung von Kontrollen über Regelwerke', symbol: 'pruefung',
    kurz: 'Kontrollen gegen Regelwerke mit voller, teilweiser oder fehlender Abdeckung als Harvey Ball; Abdeckungsquote je Regelwerk und je Kontrolle, Lücken markiert.',
    daten: { spalten: [{ k: 'kontrolle', label: 'Kontrolle', typ: 'text' }], frei: 'beliebig', min: 1 },
    felder: [{ k: 'grenze', typ: 'zahl', label: 'Lücke unter Abdeckung in %', std: 50 }, { k: 'hinweis', typ: 'text', label: 'Werte', std: 'voll, teil oder leer' }],
    plaene: [['spalte', 'Regelwerk für Regelwerk'], ['std', 'Matrix, dann Lücken'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Eine Kontrolle deckt im Mittel drei Regelwerke ab, Lücken bestehen bei Lieferanten und KI', untertitel: 'Abbildung des internen Kontrollsystems auf Regelwerke, Stand Oktober 2026', quelle: 'Kontrollregister, Beispieldaten', felder: { grenze: 55 },
      daten: { spalten: [{ k: 'kontrolle', label: 'Kontrolle', typ: 'text' }, { k: 'dora', label: 'DORA', typ: 'text' }, { k: 'nis2', label: 'NIS2', typ: 'text' }, { k: 'iso', label: 'ISO 27001', typ: 'text' }, { k: 'bait', label: 'BAIT', typ: 'text' }, { k: 'aiact', label: 'EU AI Act', typ: 'text' }],
        zeilen: [['Zugriffsrechte prüfen', 'voll', 'voll', 'voll', 'voll', 'teil'], ['Patchmanagement', 'voll', 'voll', 'voll', 'voll', ''], ['Notfallübungen', 'voll', 'teil', 'teil', 'voll', ''], ['Lieferanten bewerten', 'teil', 'teil', 'voll', 'teil', ''], ['Protokollierung', 'voll', 'voll', 'voll', 'voll', 'teil'],
          ['Meldung von Vorfällen', 'voll', 'voll', 'teil', 'teil', 'teil'], ['Risikobewertung KI', '', '', 'teil', '', 'teil'], ['Datensicherung testen', 'voll', 'teil', 'voll', 'voll', ''], ['Schulung', 'teil', 'voll', 'voll', 'voll', 'teil']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), C = B.spalten().slice(1); if (!rows.length || !C.length) return B.warnung('Kontrollen und Regelwerke nötig.');
      /* voll/teil, auf Englisch full/partial */
      const wert = (v) => { v = String(v == null ? '' : v).trim().toLowerCase(); return v.startsWith('v') || v.startsWith('full') || v === '2' || v === 'x' ? 1 : v.startsWith('t') || v.startsWith('part') || v === '1' ? 0.5 : 0; };
      const V = rows.map((r) => C.map((c) => wert(r[c.k]))), gr = B.fn('grenze', 50) / 100, sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan;
      const labW = Math.min(360, GS.max(rows.map((r) => GS.textW(String(r.kontrolle), lab, 400, T))) + 30), qW = 230, kopf = lab * 2.6, fussH = lab * 2.6, legH = sm * 1.9;
      const cw = Math.min(190, (box.w - labW - qW - 40) / C.length), rh = Math.min(64, (box.h - kopf - fussH - legH) / rows.length), x0 = box.x + labW, xq = x0 + C.length * cw + 30, r0 = Math.min(16, rh * 0.3);
      if (plan === 'spalte') C.forEach((c, j) => B.schritt(j + 1, c.label)); const sL = plan === 'spalte' ? C.length + 1 : plan === 'std' ? 1 : 0; if (plan !== 'alles') B.schritt(sL, B.t('Lücken'));
      C.forEach((c, j) => B.text({ id: 'h:' + j, x: x0 + j * cw, y: box.y, w: cw, h: kopf - 8, text: c.label, size: sm, weight: 700, color: 'muted', align: 'center', va: 'bottom', maxLines: 2, st: plan === 'spalte' ? j + 1 : 0, dim: false }));
      B.text({ id: 'h:q', x: xq, y: box.y, w: qW - 30, h: kopf - 8, text: B.t('Abdeckung je Kontrolle'), size: sm, weight: 700, color: 'muted', va: 'bottom', maxLines: 2, st: sL, dim: false });
      B.line({ id: 'h:l', x1: box.x, y1: box.y + kopf, x2: box.x + box.w, y2: box.y + kopf, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      const luecken = [];
      rows.forEach((r, i) => {
        const y = box.y + kopf + i * rh, cy = y + rh / 2, q = GS.sum(V[i]) / C.length, luecke = q < gr, base = { grp: 'k' + i, kat: String(r.kontrolle) };
        if (i % 2) B.rect({ id: 'z:' + i, x: box.x, y, w: box.w, h: rh, fill: 'panel3', st: 0, dim: false, role: 'raster' });
        B.text(Object.assign({}, base, { id: 'k:' + i, x: box.x, y: cy, vAnchor: 'middle', w: labW - 16, text: String(r.kontrolle), size: lab, weight: luecke ? 700 : 400, color: luecke ? 'negText' : 'text', maxLines: 1, st: 0, dim: false, bind: GS.D.cellBind(r, B, 'kontrolle') }));
        C.forEach((c, j) => { const v = V[i][j], st = plan === 'spalte' ? j + 1 : 0, b2 = Object.assign({}, base, { st, ord: i * 0.01, tip: GS.tip(r.kontrolle + ', ' + c.label, [v === 1 ? B.t('voll abgedeckt') : v ? B.t('teilweise abgedeckt') : B.t('nicht abgedeckt')]), bind: GS.D.cellBind(r, B, c.k) });
          if (v) S.harvey(B, 'c:' + i + ':' + j, x0 + j * cw + cw / 2, cy, r0, v * 4, 4, b2);
          else B.line(Object.assign({}, b2, { id: 'c:' + i + ':' + j, x1: x0 + j * cw + cw / 2 - 8, y1: cy, x2: x0 + j * cw + cw / 2 + 8, y2: cy, stroke: 'lineStrong', sw: 2.5 })); });
        const bw = qW - 90;
        B.rect(Object.assign({}, base, { id: 'q:' + i + ':b', x: xq, y: cy - 7, w: bw, h: 14, fill: 'panel2', st: sL, dim: false }));
        B.rect(Object.assign({}, base, { id: 'q:' + i, x: xq, y: cy - 7, w: Math.max(2, bw * q), h: 14, fill: luecke ? 'neg' : 'primary', st: sL, ef: 'wachsen', ori: 'links' }));
        B.text(Object.assign({}, base, { id: 'q:' + i + ':t', x: xq + bw + 10, y: cy, vAnchor: 'middle', text: GS.mitEinheit(GS.fmt(q * 100, 0), '%'), size: sm, weight: luecke ? 700 : 400, color: luecke ? 'negText' : 'text', st: sL }));
        if (luecke) { luecken.push('k:' + i, 'q:' + i); B.rect({ id: 'l:' + i, x: box.x - 6, y: y + 2, w: box.w + 12, h: rh - 4, fill: null, stroke: 'grenze', sw: 2.5, dash: 'dash', rx: 4, st: sL, ef: 'zeichnen', dim: false }); }
      });
      const yf = box.y + kopf + rows.length * rh;
      B.line({ id: 'f:l', x1: box.x, y1: yf, x2: box.x + box.w, y2: yf, stroke: 'achse', sw: 2, st: 0, dim: false, role: 'tabelle' });
      B.text({ id: 'f:t', x: box.x, y: yf + fussH / 2, vAnchor: 'middle', w: labW - 16, text: B.t('Abdeckung je Regelwerk'), size: sm, weight: 700, st: 0, dim: false });
      C.forEach((c, j) => { const q = GS.sum(V.map((v) => v[j])) / rows.length; B.text({ id: 'f:' + j, x: x0 + j * cw, y: yf + fussH / 2, vAnchor: 'middle', w: cw, text: GS.mitEinheit(GS.fmt(q * 100, 0), '%'), size: lab, weight: 700, color: q < gr ? 'negText' : 'text', align: 'center', st: plan === 'spalte' ? j + 1 : 0, dim: false }); });
      if (plan !== 'alles') B.hebe(sL, luecken.concat(rows.map((_, i) => 'l:' + i)));
      let lx = box.x; const ly = box.y + box.h - legH / 2;
      [[4, 'voll'], [2, 'teilweise']].forEach(([v, t]) => { S.harvey(B, 'lg:' + v, lx + 11, ly, 10, v, 4, { st: 0, dim: false, role: 'legende' }); const tt = B.text({ id: 'lg:' + v + ':t', x: lx + 28, y: ly, vAnchor: 'middle', text: B.t(t), size: sm, st: 0, dim: false, role: 'legende' }); lx += 28 + tt.w + 26; });
      B.line({ id: 'lg:0', x1: lx, y1: ly, x2: lx + 16, y2: ly, stroke: 'lineStrong', sw: 2.5, st: 0, dim: false, role: 'legende' }); const t0 = B.text({ id: 'lg:0:t', x: lx + 26, y: ly, vAnchor: 'middle', text: B.t('keine'), size: sm, st: 0, dim: false, role: 'legende' }); lx += 26 + t0.w + 26;
      B.rect({ id: 'lg:l', x: lx, y: ly - 11, w: 34, h: 22, fill: null, stroke: 'grenze', sw: 2.5, dash: 'dash', rx: 3, st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:l:t', x: lx + 44, y: ly, vAnchor: 'middle', text: B.t('Lücke: Abdeckung unter {p}', { p: GS.mitEinheit(GS.fmt(gr * 100, 0), '%') }), size: sm, st: 0, dim: false, role: 'legende' });
    }
  });

  /* ================================================================ 123 Abhängigkeitsmatrix (DSM) */
  GS.modul({
    key: 'dsm', gruppe: 'struktur', name: 'Abhängigkeitsmatrix (DSM)', symbol: 'integration',
    kurz: 'Elemente in Zeilen und Spalten; ein Punkt zeigt, dass die Zeile von der Spalte abhängt, Größe nach Stärke. Rückkopplungen oberhalb der Diagonale sind hinterlegt, Gruppen gerahmt.',
    daten: { spalten: [{ k: 'element', label: 'Element', typ: 'text' }], frei: 'zahl', min: 2 },
    felder: [{ k: 'sortieren', typ: 'bool', label: 'Reihenfolge so ordnen, dass Rückkopplungen sinken', std: false }, { k: 'gruppen', typ: 'text', label: 'Gruppen (von bis ; getrennt, zum Beispiel 1-3; 4-6)', std: '' }],
    plaene: [['std', 'Abhängigkeiten, dann Rückkopplungen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei Rückkopplungen binden Identität, Protokollierung und SIEM zu einem Block, der gemeinsam geplant werden muss', untertitel: 'Abhängigkeiten zwischen Bausteinen der Sicherheitsarchitektur, Stärke 1 (gering) bis 3 (hoch)', quelle: 'Architekturanalyse, Beispieldaten', felder: { gruppen: '3-5' },
      daten: (() => { const E = ['Netzwerk', 'Verzeichnis', 'Identität', 'Protokollierung', 'SIEM', 'Reaktion', 'Berichte'];
        const M = [[0, 0, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0], [1, 3, 0, 2, 0, 0, 0], [2, 1, 3, 0, 2, 0, 0], [1, 0, 2, 3, 0, 0, 0], [0, 0, 2, 1, 3, 0, 1], [0, 0, 0, 1, 2, 2, 0]];
        return { spalten: [{ k: 'element', label: 'Element', typ: 'text' }].concat(E.map((e, i) => ({ k: 'e' + i, label: e, typ: 'zahl' }))), zeilen: E.map((e, i) => [e].concat(M[i].map((v) => v || ''))) }; })()
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), C = B.reihen(); if (rows.length < 2) return B.warnung('Mindestens zwei Elemente nötig.');
      const n = Math.min(rows.length, C.length); if (rows.length !== C.length) B.warnung('Zeilen und Spalten sollten dieselben Elemente enthalten.');
      /* leere Zelle heißt keine Abhängigkeit, so wird eine Abhängigkeitsmatrix notiert; deshalb keine Meldung */
      GS.D.meldeNegative(B, GS.sum(rows.map((r) => C.filter((c) => GS.num(r[c.k]) < 0).length)));
      const M = rows.slice(0, n).map((r) => C.slice(0, n).map((c) => Math.max(0, GS.num(r[c.k]) || 0)));
      let ord = GS.range(n);
      if (B.fb('sortieren')) { const rest = new Set(ord), out = []; while (rest.size) { let best = null, bs = Infinity; rest.forEach((i) => { let s = 0; rest.forEach((j) => { if (j !== i && M[i][j]) s += M[i][j]; }); if (s < bs) { bs = s; best = i; } }); out.push(best); rest.delete(best); } ord = out; }
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, legW = Math.min(420, box.w * 0.3), name = (i) => String(rows[i].element);
      const labW = Math.min(300, GS.max(ord.map((i) => GS.textW(name(i), lab, 400, T))) + 50), cs = Math.min((box.h - lab * 1.6) / n, (box.w - labW - legW - 30) / n), x0 = box.x + labW, y0 = box.y + lab * 1.6, mx = GS.max([].concat(...M)) || 1;
      const plan = B.plan === 'std', s1 = plan ? 1 : 0; if (plan) { B.schritt(0, B.t('Abhängigkeiten')); B.schritt(1, B.t('Rückkopplungen und Gruppen')); }
      let fb = 0, fw = 0; const fbIds = [];
      ord.forEach((i, a) => {
        B.text({ id: 'r:' + a, x: box.x, y: y0 + a * cs, h: cs, w: labW - 44, text: name(i), size: lab, align: 'right', va: 'middle', maxLines: 1, st: 0, dim: false, bind: GS.D.cellBind(rows[i], B, 'element') });
        B.text({ id: 'rn:' + a, x: x0 - 40, y: y0 + a * cs, h: cs, w: 32, text: String(a + 1), size: sm, weight: 700, color: 'muted', align: 'right', va: 'middle', st: 0, dim: false });
        B.text({ id: 'cn:' + a, x: x0 + a * cs, y: box.y, w: cs, text: String(a + 1), size: sm, weight: 700, color: 'muted', align: 'center', st: 0, dim: false });
        ord.forEach((j, b) => {
          const x = x0 + b * cs, y = y0 + a * cs, v = M[i][j], oben = b > a;
          if (a === b) { B.rect({ id: 'd:' + a, x: x + 1, y: y + 1, w: cs - 2, h: cs - 2, fill: 'compare', st: 0, dim: false }); return; }
          B.rect({ id: 'g:' + a + ':' + b, x: x + 1, y: y + 1, w: cs - 2, h: cs - 2, fill: 'panel3', zv: oben && v && plan ? { [s1]: { fill: GS.mix(T.c.neg, T.c.bg, 0.78) } } : undefined, st: 0, dim: false, role: 'raster' });
          if (oben && v && !plan) { const e = { id: 'g2:' + a + ':' + b, x: x + 1, y: y + 1, w: cs - 2, h: cs - 2, fill: GS.mix(T.c.neg, T.c.bg, 0.78), st: 0, dim: false }; B.rect(e); }
          if (!v) return;
          if (oben) { fb++; fbIds.push('p:' + a + ':' + b); } else fw++;
          const base = { st: 0, ord: a + b * 0.01, kat: oben ? 'Rückkopplung' : 'vorwärts', tip: GS.tip(B.t('{a} hängt von {b} ab', { a: name(i), b: name(j) }), [B.t('Stärke {v}', { v: GS.fmt(v) }), oben ? B.t('Rückkopplung: wirkt gegen die Reihenfolge') : B.t('in Reihenfolge')]), bind: GS.D.cellBind(rows[i], B, C[j].k) };
          if (oben) B.rect(Object.assign({}, base, { id: 'p:' + a + ':' + b, x: x + cs / 2 - cs * 0.18 * Math.sqrt(v / mx) * 1.6, y: y + cs / 2 - cs * 0.18 * Math.sqrt(v / mx) * 1.6, w: cs * 0.36 * Math.sqrt(v / mx) * 1.6, h: cs * 0.36 * Math.sqrt(v / mx) * 1.6, fill: 'neg', ef: 'wachsen', wvon: 0 }));
          else B.circle(Object.assign({}, base, { id: 'p:' + a + ':' + b, cx: x + cs / 2, cy: y + cs / 2, r: cs * 0.32 * Math.sqrt(v / mx), fill: 'primary', ef: 'wachsen', wvon: 0 }));
        });
      });
      GS.strs(String(B.f('gruppen', '')).replace(/;/g, '\n')).forEach((gp, q) => { const m = /^(\d+)\s*[-–]\s*(\d+)$/.exec(gp); if (!m) return; const a = Math.max(1, +m[1]) - 1, b = Math.min(n, +m[2]) - 1; if (b < a) return;
        B.rect({ id: 'gr:' + q, x: x0 + a * cs - 3, y: y0 + a * cs - 3, w: (b - a + 1) * cs + 6, h: (b - a + 1) * cs + 6, fill: null, stroke: 'text', sw: 3.5, rx: 2, st: s1, ef: 'zeichnen', dim: false }); });
      if (plan) B.hebe(s1, fbIds);
      const lx = x0 + n * cs + 50; let ly = y0;
      B.text({ id: 'lg:t', x: lx, y: ly, w: box.x + box.w - lx, text: B.t('Lesart: Zeile hängt von Spalte ab'), size: sm, weight: 700, color: 'muted', st: 0, dim: false }); ly += sm * 2;
      B.circle({ id: 'lg:v', cx: lx + 12, cy: ly + 12, r: 11, fill: 'primary', st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:v:t', x: lx + 34, y: ly + 12, vAnchor: 'middle', text: B.t('in Reihenfolge ({n})', { n: fw }), size: sm, st: 0, dim: false, role: 'legende' }); ly += 40;
      B.rect({ id: 'lg:r', x: lx + 2, y: ly + 2, w: 20, h: 20, fill: 'neg', st: s1, dim: false, role: 'legende' }); B.text({ id: 'lg:r:t', x: lx + 34, y: ly + 12, vAnchor: 'middle', text: B.t('Rückkopplung ({n})', { n: fb }), size: sm, weight: 700, st: s1, dim: false, role: 'legende' }); ly += 40;
      B.text({ id: 'lg:g', x: lx, y: ly, w: box.x + box.w - lx, text: B.t('Größe nach Stärke. Gerahmte Blöcke gemeinsam planen.'), size: sm, color: 'muted', maxLines: 3, st: s1, dim: false });
    }
  });

  /* ================================================================ 124 Risikoappetit */
  GS.modul({
    key: 'risikoappetit', gruppe: 'risiko', name: 'Risikoappetit, Toleranz und Kapazität', symbol: 'risiko',
    kurz: 'Je Risikokategorie drei Zonen bis Appetit, Toleranz und Kapazität; aktueller Wert gegen Vorperiode mit Pfeil und Einordnung in Form und Wort. Fallen die Grenzen, gilt höher ist besser, etwa bei Liquidität.',
    daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'kennzahl', label: 'Kennzahl', typ: 'text' }, { k: 'appetit', label: 'Appetit', typ: 'zahl' }, { k: 'toleranz', label: 'Toleranz', typ: 'zahl' }, { k: 'kapazitaet', label: 'Kapazität', typ: 'zahl' }, { k: 'vorher', label: 'Vorperiode', typ: 'zahl' }, { k: 'aktuell', label: 'Aktuell', typ: 'zahl' }], pflicht: ['appetit', 'toleranz', 'kapazitaet', 'aktuell'] },
    felder: [{ k: 'vorText', typ: 'text', label: 'Bezeichnung Vorperiode', std: 'Vorquartal' }, { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '' }],
    plaene: [['zeile', 'Kategorie für Kategorie'], ['std', 'Zonen, dann Werte'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei Risiken liegen über der Toleranz, das Lieferantenrisiko ist binnen eines Quartals gesprungen', untertitel: 'Risikokennzahlen gegen Appetit, Toleranz und Kapazität laut Risikostrategie, drittes Quartal 2026', quelle: 'Risikobericht, Beispieldaten',
      daten: { spalten: [{ k: 'kategorie', label: 'Kategorie', typ: 'text' }, { k: 'kennzahl', label: 'Kennzahl', typ: 'text' }, { k: 'appetit', label: 'Appetit', typ: 'zahl' }, { k: 'toleranz', label: 'Toleranz', typ: 'zahl' }, { k: 'kapazitaet', label: 'Kapazität', typ: 'zahl' }, { k: 'vorher', label: 'Vorquartal', typ: 'zahl' }, { k: 'aktuell', label: 'Aktuell', typ: 'zahl' }],
        zeilen: [['Cyberrisiko', 'Erwarteter Schaden, Mio. Euro', 4, 6, 10, 6.4, 5.8], ['Ausfall IT-Dienste', 'Stunden Ausfall kritischer Dienste', 8, 16, 30, 6, 7], ['Lieferanten', 'Kritische Lieferanten ohne Prüfung', 2, 5, 10, 3, 7], ['Datenschutz', 'Meldepflichtige Vorfälle', 1, 3, 6, 2, 2], ['Betrug', 'Schaden, Mio. Euro', 0.5, 1, 2, 0.4, 0.6], ['Modellrisiko KI', 'Ungeprüfte KI-Anwendungen', 0, 2, 5, 4, 3]] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Kategorien.');
      const sm = B.fs('klein'), lab = B.fs('label'), box = B.box, plan = B.plan, vt = B.f('vorText', B.t('Vorperiode'));
      const labW = Math.min(380, box.w * 0.25), stW = 230, legH = sm * 2.2, kopf = sm * 1.8, x0 = box.x + labW, x1 = box.x + box.w - stW, rh = (box.h - kopf - legH) / rows.length, bh = Math.min(34, rh * 0.36);
      const Z = [GS.mix(T.seq[1], T.c.bg, 0.3), T.seq[2], T.seq[3]];
      /* Richtung aus der Reihenfolge der Grenzen: Liegt der Appetit über der Kapazität (Liquidität, Eigenkapital, Verfügbarkeit), ist höher besser.
         −1 Untergrenze, 1 Obergrenze, 0 widersprüchlich */
      const richtung = (r) => { const [a, t, k] = [r.appetit, r.toleranz, r.kapazitaet].map(GS.num); return a <= t && t <= k ? 1 : a >= t && t >= k ? -1 : 0; };
      const quer = rows.filter((r) => !richtung(r)), unten = rows.some((r) => richtung(r) < 0);
      if (quer.length) B.warnung('Appetit, Toleranz und Kapazität müssen durchgehend steigen oder durchgehend fallen. Ohne Einordnung: {n}.', { n: quer.map((r) => String(r.kategorie)).join(', ') });
      B.text({ id: 'h:z', x: x0, y: box.y, w: x1 - x0, text: B.t(unten ? 'Zonen für Appetit, Toleranz und Kapazität' : 'Zonen bis Appetit, Toleranz und Kapazität'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      B.text({ id: 'h:s', x: x1 + 30, y: box.y, text: B.t('Einordnung'), size: sm, weight: 700, color: 'muted', st: 0, dim: false });
      if (plan === 'zeile') rows.forEach((r, i) => B.schritt(i + 1, String(r.kategorie))); if (plan === 'std') { B.schritt(0, B.t('Zonen')); B.schritt(1, B.t('Vorperiode')); B.schritt(2, B.t('Aktuell und Einordnung')); }
      const uber = [];
      rows.forEach((r, i) => {
        const y = box.y + kopf + i * rh, cy = y + rh * 0.55, ap = GS.num(r.appetit), to = GS.num(r.toleranz), ka = GS.num(r.kapazitaet), vo = GS.zahlLesen(r.vorher), ak = GS.num(r.aktuell);
        const ri = richtung(r), alle = [ap, to, ka, ak].concat(vo != null ? [vo] : []);
        /* so viele Nachkommastellen, dass verschiedene Werte verschieden dastehen (99,95 und 99,99 nicht beide als 100,0) */
        const arten = new Set(alle).size, dA = GS.decFor(alle), d = leer(B.f('dec', '')) ? [dA, 1, 2, 3, 4].find((q) => q >= dA && new Set(alle.map((v) => GS.fmt(v, q))).size === arten) || dA : B.fn('dec', 0);
        /* Untergrenzen: Ausschnitt um die Grenzen, denn 99,0 und 99,9 lägen auf einer Skala ab 0 übereinander; die Farben zeigen Zonen, keine Längen ab 0 */
        const kl = GS.min(alle), gr = GS.max(alle), rand = (gr - kl) * 0.2 || 1, lo = ri < 0 ? (kl >= 0 ? Math.max(0, kl - rand) : kl - rand) : kl < 0 ? kl - rand : 0, mx = ri < 0 || gr <= 0 ? gr + rand : gr * 1.12 || 1, xs = GS.lin(lo, mx, x0 + 10, x1 - 20);
        const stZ = plan === 'zeile' ? i + 1 : 0, stV = plan === 'std' ? 1 : stZ, stA = plan === 'std' ? 2 : stZ, base = { grp: 'r' + i, kat: String(r.kategorie) };
        const zone = !ri ? -1 : ak * ri <= ap * ri ? 0 : ak * ri <= to * ri ? 1 : ak * ri <= ka * ri ? 2 : 3, s = ['offen', 'gut', 'warnung', 'kritisch', 'kritisch'][zone + 1], wort = !ri ? '–' : B.t((ri < 0 ? ['im Appetit', 'unter Appetit', 'unter Toleranz', 'unter Kapazität'] : ['im Appetit', 'über Appetit', 'über Toleranz', 'über Kapazität'])[zone]); if (zone >= 2) uber.push('a:' + i, 's:' + i);
        B.text(Object.assign({}, base, { id: 'k:' + i, x: box.x, y: y + 6, w: labW - 20, text: String(r.kategorie), size: lab, weight: 700, maxLines: 1, st: stZ, bind: GS.D.cellBind(r, B, 'kategorie') }));
        B.text(Object.assign({}, base, { id: 'k:' + i + ':k', x: box.x, y: y + 6 + lab * 1.3, w: labW - 20, text: String(r.kennzahl || ''), size: sm, color: 'muted', maxLines: 2, st: stZ, bind: GS.D.cellBind(r, B, 'kennzahl') }));
        (ri < 0 ? [[ap, mx], [to, ap], [ka, to]] : ri ? [[lo, ap], [ap, to], [to, ka]] : []).forEach(([a, b], q) => B.rect(Object.assign({}, base, { id: 'z:' + i + ':' + q, x: xs(a), y: cy - bh / 2, w: Math.max(0, xs(b) - xs(a)), h: bh, fill: Z[q], st: stZ, ord: q * 0.1, ef: 'wachsen', ori: 'links', tip: GS.tip(String(r.kategorie), ri < 0 ? [B.t('Appetit ab {v}', { v: GS.fmt(ap, d) }), B.t('Toleranz ab {v}', { v: GS.fmt(to, d) }), B.t('Kapazität ab {v}', { v: GS.fmt(ka, d) })] : [B.t('Appetit bis {v}', { v: GS.fmt(ap, d) }), B.t('Toleranz bis {v}', { v: GS.fmt(to, d) }), B.t('Kapazität bis {v}', { v: GS.fmt(ka, d) })]) })));
        B.line(Object.assign({}, base, { id: 'z:' + i + ':k', x1: xs(ka), y1: cy - bh / 2 - 8, x2: xs(ka), y2: cy + bh / 2 + 8, stroke: 'grenze', sw: 3, st: stZ }));
        [[ap, 'a'], [to, 't'], [ka, 'k']].forEach(([v, k]) => B.text(Object.assign({}, base, { id: 'z:' + i + ':' + k + 't', x: xs(v), y: cy + bh / 2 + 6, anchor: 'middle', text: GS.fmt(v, d), size: sm, color: 'muted', st: stZ })));
        if (vo != null) { B.circle(Object.assign({}, base, { id: 'v:' + i, cx: xs(vo), cy, r: 10, fill: 'bg', stroke: 'text', sw: 3, st: stV, ef: 'wachsen', wvon: 0, tip: GS.tip(String(r.kategorie), [vt + ': ' + GS.fmt(vo, d)]), bind: GS.D.cellBind(r, B, 'vorher') }));
          if (Math.abs(xs(ak) - xs(vo)) > 26) B.line(Object.assign({}, base, { id: 'p:' + i, x1: xs(vo) + Math.sign(ak - vo) * 12, y1: cy - bh / 2 - 14, x2: xs(ak) - Math.sign(ak - vo) * 4, y2: cy - bh / 2 - 14, stroke: (ri < 0 ? ak < vo : ak > vo) ? 'grenze' : 'text', sw: 3, arrow: 'end', st: stA, ef: 'zeichnen' })); }
        B.poly(Object.assign({}, base, { id: 'a:' + i, pts: [[xs(ak), cy - 16], [xs(ak) + 16, cy], [xs(ak), cy + 16], [xs(ak) - 16, cy]], closed: true, fill: 'text', stroke: 'bg', sw: 2, st: stA, ef: 'wachsen', wvon: 0, dl: 0.2, tip: GS.tip(String(r.kategorie), [B.t('aktuell {v}', { v: GS.fmt(ak, d) }), vo != null ? vt + ' ' + GS.fmt(vo, d) : null, wort]), bind: GS.D.cellBind(r, B, 'aktuell') }));
        B.text(Object.assign({}, base, { id: 'a:' + i + ':t', x: xs(ak), y: cy - bh / 2 - 14 - sm * 1.5, anchor: 'middle', text: GS.fmt(ak, d), size: sm, weight: 700, st: stA, dl: 0.3, fill: 'bg' }));
        GS.statusMarke(B, 's:' + i, x1 + 42, cy, s, Object.assign({}, base, { st: stA, dl: 0.3 }), 12);
        B.text(Object.assign({}, base, { id: 's:' + i + ':t', x: x1 + 64, y: cy, vAnchor: 'middle', w: stW - 64, text: wort, size: lab, weight: zone >= 2 ? 700 : 400, color: zone >= 2 ? 'negText' : 'text', maxLines: 1, st: stA, dl: 0.3 }));
        if (i) B.line({ id: 'r:' + i, x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 1, st: 0, dim: false, role: 'tabelle' });
      });
      if (plan === 'std') B.hebe(2, uber);
      let lx = box.x; const ly = box.y + box.h - legH / 2;
      (unten ? [['Appetit', Z[0]], ['Toleranz', Z[1]], ['Kapazität', Z[2]]] : [['bis Appetit', Z[0]], ['bis Toleranz', Z[1]], ['bis Kapazität', Z[2]]]).forEach(([t, c], q) => { B.rect({ id: 'lg:' + q, x: lx, y: ly - 9, w: 30, h: 18, fill: c, st: 0, dim: false, role: 'legende' }); const tt = B.text({ id: 'lg:' + q + ':t', x: lx + 40, y: ly, vAnchor: 'middle', text: B.t(t), size: sm, st: 0, dim: false, role: 'legende' }); lx += 40 + tt.w + 28; });
      B.circle({ id: 'lg:v', cx: lx + 10, cy: ly, r: 9, fill: 'bg', stroke: 'text', sw: 3, st: 0, dim: false, role: 'legende' }); const tv = B.text({ id: 'lg:v:t', x: lx + 28, y: ly, vAnchor: 'middle', text: vt, size: sm, st: 0, dim: false, role: 'legende' }); lx += 28 + tv.w + 28;
      B.poly({ id: 'lg:a', pts: [[lx + 12, ly - 12], [lx + 24, ly], [lx + 12, ly + 12], [lx, ly]], closed: true, fill: 'text', st: 0, dim: false, role: 'legende' }); B.text({ id: 'lg:a:t', x: lx + 34, y: ly, vAnchor: 'middle', text: B.t('aktuell'), size: sm, st: 0, dim: false, role: 'legende' });
    }
  });
})();
