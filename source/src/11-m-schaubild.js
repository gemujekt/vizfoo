/* vizfoo · Module: Strukturen, Architekturen und Abläufe als Schaubild (15), gemeinsames Graph-Layout */
'use strict';

/* ---------------------------------------------------------------- Graph-Layout (ELK, sonst einfache Ebenen) */
GS._elk = null; GS._layoutCache = new Map();
GS.graphLayout = async (spec) => {
  GS._elkBenutzt = true;
  const key = JSON.stringify(spec);
  if (GS._layoutCache.has(key)) return GS._layoutCache.get(key);
  let res = null;
  if (window.ELK) {
    try { res = await GS._elkLayout(spec); } catch (e) { console.warn('ELK', e); res = null; }
  }
  if (!res) res = GS._ebenenLayout(spec);
  if (GS._layoutCache.size > 200) GS._layoutCache.clear();
  GS._layoutCache.set(key, res);
  return res;
};
GS._elkLayout = async (spec) => {
  if (!GS._elk) GS._elk = new ELK();
  const dir = spec.richtung || 'RIGHT';
  const byParent = new Map();
  const mk = (n) => ({ id: n.id, width: n.w, height: n.h });
  (spec.gruppen || []).forEach((g) => byParent.set(g.id, []));
  const root = { id: '__root', layoutOptions: {
    'elk.algorithm': 'layered', 'elk.direction': dir, 'elk.edgeRouting': 'ORTHOGONAL', 'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
    'elk.spacing.nodeNode': String(spec.abstand || 50), 'elk.layered.spacing.nodeNodeBetweenLayers': String(spec.ebenenAbstand || 90),
    'elk.spacing.edgeNode': '28', 'elk.spacing.edgeEdge': '18', 'elk.layered.spacing.edgeNodeBetweenLayers': '28', 'elk.layered.spacing.edgeEdgeBetweenLayers': '16',
    'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF', 'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP', 'elk.padding': '[top=4,left=4,bottom=4,right=4]',
    'elk.edgeLabels.placement': 'CENTER', 'elk.layered.edgeLabels.sideSelection': 'SMART_UP', 'elk.layered.mergeEdges': 'false', 'elk.separateConnectedComponents': 'false'
  }, children: [], edges: [] };
  if (spec.buendeln) root.layoutOptions['elk.layered.mergeEdges'] = 'true';
  if (spec.umbruch) { root.layoutOptions['elk.layered.wrapping.strategy'] = 'MULTI_EDGE'; root.layoutOptions['elk.aspectRatio'] = String(GS.round(spec.umbruch, 2)); }
  const nodeObj = new Map();
  (spec.gruppen || []).forEach((g) => { const o = { id: g.id, children: [], layoutOptions: { 'elk.padding': '[top=' + (g.kopf || 56) + ',left=28,bottom=28,right=28]' } }; nodeObj.set(g.id, o); });
  (spec.gruppen || []).forEach((g) => { const o = nodeObj.get(g.id); (g.parent && nodeObj.get(g.parent) ? nodeObj.get(g.parent).children : root.children).push(o); });
  spec.knoten.forEach((n) => { const o = mk(n); if (n.layer != null) o.layoutOptions = { 'elk.layered.layering.layerChoiceConstraint': String(n.layer) }; nodeObj.set(n.id, o); (n.parent && nodeObj.get(n.parent) ? nodeObj.get(n.parent).children : root.children).push(o); });
  spec.kanten.forEach((k) => { if (!nodeObj.has(k.von) || !nodeObj.has(k.nach)) return; const e = { id: k.id, sources: [k.von], targets: [k.nach] }; if (k.label) e.labels = [{ id: k.id + '_l', text: 'x', width: k.label.w, height: k.label.h }]; root.edges.push(e); });
  const out = await GS._elk.layout(root);
  const abs = new Map(); abs.set('__root', { x: 0, y: 0 });
  const nodes = new Map(), groups = new Map(), edges = new Map();
  const walk = (n, ox, oy) => {
    (n.children || []).forEach((c) => {
      const ax = ox + (c.x || 0), ay = oy + (c.y || 0);
      abs.set(c.id, { x: ax, y: ay });
      const r = { x: ax, y: ay, w: c.width, h: c.height };
      if (nodeObj.has(c.id) && (spec.gruppen || []).some((g) => g.id === c.id)) groups.set(c.id, r); else nodes.set(c.id, r);
      walk(c, ax, ay);
    });
  };
  walk(out, 0, 0);
  const walkE = (n) => {
    (n.edges || []).forEach((e) => {
      const off = abs.get(e.container || n.id) || { x: 0, y: 0 };
      const sec = (e.sections || [])[0]; if (!sec) return;
      const pts = [[sec.startPoint.x + off.x, sec.startPoint.y + off.y]].concat((sec.bendPoints || []).map((p) => [p.x + off.x, p.y + off.y]), [[sec.endPoint.x + off.x, sec.endPoint.y + off.y]]);
      const l = (e.labels || [])[0];
      edges.set(e.id, { pts, label: l ? { x: l.x + off.x, y: l.y + off.y, w: l.width, h: l.height } : null });
    });
    (n.children || []).forEach(walkE);
  };
  walkE(out);
  return { nodes, groups, edges, w: out.width, h: out.height };
};
/* beste Anordnung für eine Fläche: normal, mit Zeilenumbruch, andere Richtung */
GS.graphLayoutPasst = async (spec, box, opt) => {
  opt = opt || {};
  const fit = (l) => Math.min(box.w / Math.max(1, l.w), box.h / Math.max(1, l.h));
  let best = await GS.graphLayout(spec), bf = fit(best), richtung = spec.richtung;
  if (bf >= 0.999) return Object.assign(best, { richtung });
  if (opt.richtungFrei) { let l = null; const t = Object.assign({}, spec, { richtung: spec.richtung === 'DOWN' ? 'RIGHT' : 'DOWN' }); try { l = await GS.graphLayout(t); } catch (e) { l = null; } if (l && fit(l) > bf * 1.1) { best = l; bf = fit(l); richtung = t.richtung; } }
  if (bf < 0.74 && window.ELK && best.w / Math.max(1, best.h) > box.w / box.h * 1.2) {
    let l = null; const t = Object.assign({}, spec, { richtung, umbruch: box.w / box.h }); try { l = await GS.graphLayout(t); } catch (e) { l = null; }
    if (l && fit(l) > bf * 1.3) { best = l; bf = fit(l); }
  }
  return Object.assign(best, { richtung });
};
/* einfache Ebenenanordnung ohne ELK (Rückfallebene) */
GS._ebenenLayout = (spec) => {
  const dir = spec.richtung || 'RIGHT', horiz = dir === 'RIGHT' || dir === 'LEFT';
  const ids = spec.knoten.map((n) => n.id), lay = new Map(ids.map((i) => [i, 0]));
  for (let it = 0; it < ids.length; it++) spec.kanten.forEach((k) => { if (lay.has(k.von) && lay.has(k.nach) && lay.get(k.nach) <= lay.get(k.von) && lay.get(k.von) < ids.length) lay.set(k.nach, lay.get(k.von) + 1); });
  spec.knoten.forEach((n) => { if (n.layer != null) lay.set(n.id, n.layer); });
  const L = []; spec.knoten.forEach((n) => { const l = lay.get(n.id); (L[l] = L[l] || []).push(n); });
  const gap = spec.abstand || 50, lg = spec.ebenenAbstand || 90; const nodes = new Map(); let pos = 0, maxCross = 0;
  L.forEach((layer) => {
    if (!layer) return; let c = 0; const th = GS.max(layer.map((n) => (horiz ? n.w : n.h)));
    layer.forEach((n) => { nodes.set(n.id, horiz ? { x: pos, y: c, w: n.w, h: n.h } : { x: c, y: pos, w: n.w, h: n.h }); c += (horiz ? n.h : n.w) + gap; });
    maxCross = Math.max(maxCross, c - gap); pos += th + lg;
  });
  nodes.forEach((r, id) => { const l = L[lay.get(id)]; const tot = GS.sum(l.map((n) => (horiz ? n.h : n.w))) + gap * (l.length - 1); if (horiz) r.y += (maxCross - tot) / 2; else r.x += (maxCross - tot) / 2; });
  const groups = new Map();
  (spec.gruppen || []).forEach((g) => { const m = spec.knoten.filter((n) => n.parent === g.id).map((n) => nodes.get(n.id)); if (!m.length) return; const x0 = GS.min(m.map((r) => r.x)) - 28, y0 = GS.min(m.map((r) => r.y)) - (g.kopf || 56), x1 = GS.max(m.map((r) => r.x + r.w)) + 28, y1 = GS.max(m.map((r) => r.y + r.h)) + 28; groups.set(g.id, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }); });
  const edges = new Map(); spec.kanten.forEach((k) => { const a = nodes.get(k.von), b = nodes.get(k.nach); if (a && b) { const pts = GS.route(a, b, { mode: horiz ? 'h' : 'v' }); const m = GS.polyPunkt(pts, 0.5); edges.set(k.id, { pts, label: k.label ? { x: m[0] - k.label.w / 2, y: m[1] - k.label.h - 4, w: k.label.w, h: k.label.h } : null }); } });
  let mx = 0, my = 0, nx = 1e9, ny = 1e9; nodes.forEach((r) => { mx = Math.max(mx, r.x + r.w); my = Math.max(my, r.y + r.h); nx = Math.min(nx, r.x); ny = Math.min(ny, r.y); }); groups.forEach((r) => { nx = Math.min(nx, r.x); ny = Math.min(ny, r.y); mx = Math.max(mx, r.x + r.w); my = Math.max(my, r.y + r.h); });
  const sh = (r) => { r.x -= nx; r.y -= ny; }; nodes.forEach(sh); groups.forEach(sh); edges.forEach((e) => { e.pts = e.pts.map((p) => [p[0] - nx, p[1] - ny]); if (e.label) { e.label.x -= nx; e.label.y -= ny; } });
  return { nodes, groups, edges, w: mx - nx, h: my - ny };
};
/* Layout in den Inhaltsbereich einpassen: verschiebt (zentriert) */
GS.einpassen = (lay, box) => {
  const dx = box.x + Math.max(0, (box.w - lay.w) / 2), dy = box.y + Math.max(0, (box.h - lay.h) / 2);
  const mv = (r) => ({ x: r.x + dx, y: r.y + dy, w: r.w, h: r.h });
  const nodes = new Map(), groups = new Map(), edges = new Map();
  lay.nodes.forEach((r, k) => nodes.set(k, mv(r))); lay.groups.forEach((r, k) => groups.set(k, mv(r)));
  lay.edges.forEach((e, k) => edges.set(k, { pts: e.pts.map((p) => [p[0] + dx, p[1] + dy]), label: e.label ? mv(e.label) : null }));
  return { nodes, groups, edges, w: lay.w, h: lay.h, passt: lay.w <= box.w + 1 && lay.h <= box.h + 1 };
};

/* ---------------------------------------------------------------- Knoten (Karte mit Symbol, Titel, Untertitel) */
GS.KNOTEN_ARTEN = [['standard', 'Standard'], ['fokus', 'Im Fokus'], ['extern', 'Extern'], ['person', 'Person'], ['datenspeicher', 'Datenspeicher'], ['kritisch', 'Kritisch'], ['hinweis', 'Hinweis']];
GS.knotenStil = (B, art) => {
  const T = B.T;
  switch (art) {
    case 'fokus': case 'system': return { fill: T.c.primary, stroke: null, text: T.c.onPrimary, sub: GS.mix(T.c.onPrimary, T.c.primary, 0.2), icon: T.c.onPrimary };
    case 'extern': return { fill: T.dark ? T.c.panel3 : T.grau.g200, stroke: null, text: T.c.text, sub: T.c.muted, icon: T.dark ? T.c.muted : T.grau.g800 };
    case 'person': return { fill: T.c.panel2, stroke: T.c.primary, text: T.c.text, sub: T.c.muted, icon: null };
    case 'datenspeicher': case 'speicher': return { fill: T.c.bg, stroke: T.c.lineStrong, text: T.c.text, sub: T.c.muted, icon: null, speicher: true };
    case 'kritisch': return { fill: T.c.bg, stroke: T.c.grenze, text: T.c.text, sub: T.c.muted, icon: T.c.grenze, sw: 3 };
    case 'hinweis': return { fill: T.c.hinweis, stroke: null, text: GS.auf(T.c.hinweis, T), sub: GS.auf(T.c.hinweis, T), icon: null };
    default: return { fill: T.c.panel2, stroke: null, text: T.c.text, sub: T.c.muted, icon: null };
  }
};
GS.knotenMass = (B, n, opt) => {
  opt = opt || {};
  const w = opt.w || 300, pad = 18, is = n.symbol ? (opt.iconSize || 40) : 0;
  const tw = w - 2 * pad - (is && opt.iconLinks !== false ? is + 14 : 0);
  let h = 2 * pad + B.mass(n.text || '', B.fs(opt.size || 'label'), 700, tw).h;
  if (n.untertext) h += 6 + B.mass(n.untertext, B.fs('klein'), 400, tw).h;
  if (is) h = Math.max(h, is + 2 * pad);
  return { w, h: Math.ceil(Math.max(h, opt.minH || 0)) };
};
GS.knotenZeichnen = (B, n, r, base, opt) => {
  opt = opt || {};
  const T = B.T, st = GS.knotenStil(B, n.art), pad = 18, is = n.symbol ? (opt.iconSize || 40) : 0;
  const b = Object.assign({ grp: n.gruppe || n.id, sem: { kind: 'knoten', id: n.id }, tip: n.tip || (n.untertext ? GS.tip(n.text, [n.untertext]) : GS.tip(n.text, [])), nb: n.nb }, base);
  if (st.speicher) {
    B.rect(Object.assign({}, b, { id: 'kn:' + n.id, x: r.x, y: r.y, w: r.w, h: r.h, fill: st.fill, ef: 'einblenden' }));
    B.line(Object.assign({}, b, { id: 'kn:' + n.id + ':o', x1: r.x, y1: r.y, x2: r.x + r.w, y2: r.y, stroke: st.stroke, sw: 3, ef: 'zeichnen', sem: null }));
    B.line(Object.assign({}, b, { id: 'kn:' + n.id + ':u', x1: r.x, y1: r.y + r.h, x2: r.x + r.w, y2: r.y + r.h, stroke: st.stroke, sw: 3, ef: 'zeichnen', sem: null }));
  } else B.rect(Object.assign({}, b, { id: 'kn:' + n.id, x: r.x, y: r.y, w: r.w, h: r.h, fill: st.fill, stroke: st.stroke, sw: st.stroke ? (st.sw || 2) : 0, rx: opt.rx != null ? opt.rx : 6, ef: opt.ef || 'einblenden' }));
  let tx = r.x + pad, tw = r.w - 2 * pad;
  if (is) { B.icon(Object.assign({}, b, { id: 'kn:' + n.id + ':i', x: r.x + pad, y: r.y + (r.h - is) / 2, s: is, ref: n.symbol, color: st.icon, ef: 'einblenden', dl: 0.08, sem: null })); tx += is + 14; tw -= is + 14; }
  const fsT = B.fs(opt.size || 'label'), fsU = B.fs('klein');
  const th = B.mass(n.text || '', fsT, 700, tw).h + (n.untertext ? 6 + B.mass(n.untertext, fsU, 400, tw).h : 0);
  const tT = { id: 'kn:' + n.id + ':t', x: tx, w: tw, text: n.text || '', size: fsT, weight: 700, color: st.text, ef: 'einblenden', dl: 0.08, bind: n.bindText, sem: null, align: opt.align || 'left' };
  const tU = { id: 'kn:' + n.id + ':u', x: tx, w: tw, text: n.untertext, size: fsU, color: st.sub, ef: 'einblenden', dl: 0.12, bind: n.bindUnter, sem: null, align: opt.align || 'left' };
  /* Der Text passt mit dem üblichen Rand: Höhe frei, mittig im Kasten */
  if (th <= r.h - pad - 4) {
    const t = B.text(Object.assign({}, b, tT, { y: r.y + Math.max(pad, (r.h - th) / 2) }));
    if (n.untertext) B.text(Object.assign({}, b, tU, { y: t.y + t.h + 6 }));
    return;
  }
  /* Der Text ist höher als der Kasten: mit kleinem Rand einpassen. Passt er auch dann nicht, verkleinert und kürzt GS.fit und setzt
     overflow; so meldet die Prüfung den Überlauf, statt dass Text unbemerkt über den Kasten hinausläuft. */
  const rand = 6, frei = Math.max(0, r.h - 2 * rand), lh = T.font.lh;
  if (th <= frei) {
    const t = B.text(Object.assign({}, b, tT, { y: r.y + (r.h - th) / 2 }));
    if (n.untertext) B.text(Object.assign({}, b, tU, { y: t.y + t.h + 6 }));
    return;
  }
  const zU = n.untertext ? fsU * lh : 0;
  const t = B.text(Object.assign({}, b, tT, { y: r.y + rand, h: Math.max(fsT * lh, frei - (n.untertext ? 6 + zU : 0)) }));
  const hT = t.lines.length * t.size * t.lh;
  if (n.untertext) B.text(Object.assign({}, b, tU, { y: r.y + rand + hT + 6, h: Math.max(zU, frei - hT - 6) }));
};
GS.kanteZeichnen = (B, k, e, base, opt) => {
  opt = opt || {};
  if (!e || !e.pts || e.pts.length < 2) return;
  const b = Object.assign({ grp: k.gruppe, sem: { kind: 'kante', von: k.von, nach: k.nach, text: k.text || '' }, tip: k.text ? GS.tip(k.text, []) : null }, base);
  B.poly(Object.assign({}, b, { id: 'ka:' + k.id, pts: e.pts, stroke: opt.stroke || 'lineStrong', sw: opt.sw || 2.5, arrow: opt.arrow === undefined ? 'end' : opt.arrow, dash: k.dash || opt.dash, role: 'connector', ef: 'zeichnen' }));
  if (k.text && e.label) {
    const T = B.T, sz = B.fs('klein');
    B.text(Object.assign({}, b, { id: 'ka:' + k.id + ':t', x: e.label.x - 4, y: e.label.y, w: e.label.w + 8, h: e.label.h, text: k.text, size: sz, color: 'muted', fill: T.c.bg, align: 'center', va: 'middle', dl: 0.5, ef: 'einblenden', sem: null, bind: k.bindText }));
  }
};
/* Kantenbeschriftung: Maß */
GS.kantenLabel = (B, text, maxW) => { if (!text) return null; const sz = B.fs('klein'); maxW = Math.min(maxW || 150, 150); const m = B.mass(text, sz, 400, maxW); return { w: Math.ceil(Math.min(maxW, m.w + 4)), h: Math.ceil(m.h + 4) }; };
/* Schritte nach Ebene (Position entlang der Flussrichtung) */
GS.ebenenSchritte = (nodes, horiz) => {
  const keys = Array.from(nodes.keys()); const pos = keys.map((k) => Math.round((horiz ? nodes.get(k).x : nodes.get(k).y) / 20));
  const uniq = Array.from(new Set(pos)).sort((a, b) => a - b); const m = new Map(); keys.forEach((k, i) => m.set(k, uniq.indexOf(pos[i]))); return m;
};
GS.listeIds = (arr, pre) => { const seen = new Set(); return arr.map((x, i) => { let id = String(x.id || x.text || (pre + i)).trim() || (pre + i); while (seen.has(id)) id += '_'; seen.add(id); return id; }); };

(() => {
  const KN = { k: 'knoten', typ: 'liste', label: 'Knoten', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'untertext', typ: 'text', label: 'Beschreibung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: GS.KNOTEN_ARTEN }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }, { k: 'zone', typ: 'text', label: 'Zone (Kennung)' }] };
  const KA = { k: 'kanten', typ: 'liste', label: 'Verbindungen', sub: [{ k: 'von', typ: 'text', label: 'Von (Kennung)' }, { k: 'nach', typ: 'text', label: 'Nach (Kennung)' }, { k: 'text', typ: 'text', label: 'Beschriftung' }] };
  const ZO = { k: 'zonen', typ: 'liste', label: 'Zonen und Grenzen', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['grenze', 'System- oder Vertrauensgrenze'], ['bereich', 'Bereich']] }] };
  const PL_GRAPH = [['ebene', 'Ebene für Ebene'], ['fluss', 'Verbindung für Verbindung'], ['alles', 'Alles auf einmal']];

  /* gemeinsamer Aufbau für Knoten-Kanten-Schaubilder mit ELK */
  const graphBuild = async (g, B, o) => {
    const T = B.T, list = B.liste('knoten'), ids = GS.listeIds(list, 'k');
    const nodes = list.map((n, i) => Object.assign({}, n, { id: ids[i], bindText: 'felder.knoten.' + i + '.text', bindUnter: 'felder.knoten.' + i + '.untertext' }));
    const zl = B.liste('zonen'), zids = GS.listeIds(zl, 'z'); const zonen = zl.map((z, i) => Object.assign({}, z, { id: zids[i] }));
    const zset = new Set(zids);
    const kanten = B.liste('kanten').map((k, i) => ({ id: 'e' + i, von: String(k.von || '').trim(), nach: String(k.nach || '').trim(), text: k.text || '', dash: k.art === 'antwort' || k.art === 'optional' ? 'dash' : null, bindText: 'felder.kanten.' + i + '.text', i })).filter((k) => ids.includes(k.von) && ids.includes(k.nach));
    if (!nodes.length) return B.warnung('Keine Knoten.');
    const nb = new Map(ids.map((id) => [id, []])); kanten.forEach((k) => { nb.get(k.von).push('kn:' + k.nach); nb.get(k.nach).push('kn:' + k.von); });
    const box = B.box, T2 = B.T;
    const wOf = (n) => GS.clamp(Math.max(GS.textW(n.text || '', B.fs('label'), 700, T2) * (GS.textW(n.text || '', B.fs('label'), 700, T2) > 300 ? 0.55 : 1), GS.max(String(n.text || '').split(/\s+/).map((w) => GS.textW(w, B.fs('label'), 700, T2))), n.untertext ? Math.min(GS.textW(n.untertext, B.fs('klein'), 400, T2), 190) : 0) + 40 + (n.symbol ? 54 : 0), 190, Math.max(o.w || 270, GS.max(String(n.text || '').split(/\s+/).map((w) => GS.textW(w, B.fs('label'), 700, T2))) + 40 + (n.symbol ? 54 : 0)));
    const mkSpec = (dir) => ({ richtung: dir, abstand: 46, ebenenAbstand: o.ebenen || 110,
      knoten: nodes.map((n) => { const m = GS.knotenMass(B, n, { w: wOf(n), size: 'label' }); return { id: n.id, w: m.w, h: m.h, parent: n.zone && zset.has(String(n.zone)) ? String(n.zone) : null }; }),
      kanten: kanten.map((e, i) => ({ id: e.id, von: e.von, nach: e.nach, label: GS.kantenLabel(B, (o.nummern ? (i + 1) + '  ' : '') + e.text, o.labelW || 220) })),
      gruppen: zonen.map((z) => ({ id: z.id, kopf: 60 })) });
    const lay = await GS.graphLayoutPasst(mkSpec(o.richtung || 'RIGHT'), box, { richtungFrei: !!o.autoRichtung });
    o.richtung = lay.richtung || o.richtung;
    const sub = B; const i0 = B.root.els.length;
    const L = GS.einpassen(lay, box);
    const horiz = (o.richtung || 'RIGHT') === 'RIGHT';
    const lvl = GS.ebenenSchritte(L.nodes, horiz);
    const plan = B.plan;
    const nStep = (id) => (plan === 'ebene' ? lvl.get(id) : 0);
    const maxL = GS.max(Array.from(lvl.values()));
    if (plan === 'ebene') GS.range(maxL + 1).forEach((i) => B.schritt(i, i === 0 ? B.t('Ausgangspunkt') : B.t('Ebene {n}', { n: i + 1 })));
    zonen.forEach((z, i) => {
      const r = L.groups.get(z.id); if (!r) return;
      const grenze = z.art !== 'bereich';
      sub.rect({ id: 'zo:' + z.id, x: r.x, y: r.y, w: r.w, h: r.h, fill: grenze ? null : (T.dark ? T.c.panel3 : T.c.panel3), stroke: grenze ? (o.grenzFarbe || 'grenze') : 'line', sw: grenze ? 3 : 2, dash: grenze ? 'dash' : null, rx: 8, st: 0, dim: false, sem: { kind: 'container', id: z.id, text: z.text }, ef: 'aufdecken', tip: GS.tip(z.text, []) });
      sub.text({ id: 'zo:' + z.id + ':t', x: r.x + 20, y: r.y + 14, w: r.w - 40, text: z.text || '', size: sub.fs('label'), weight: 700, color: grenze ? GS.textFarbe(GS.farbe(T, o.grenzFarbe || 'grenze'), T) : 'muted', st: 0, dim: false, bind: 'felder.zonen.' + i + '.text', maxLines: 1 });
    });
    nodes.forEach((n, i) => {
      const r = L.nodes.get(n.id); if (!r) return;
      GS.knotenZeichnen(sub, Object.assign({}, n, { nb: nb.get(n.id) }), r, { st: nStep(n.id), ord: i }, { size: 'label' });
    });
    kanten.forEach((e, i) => {
      const st = plan === 'fluss' ? i + 1 : plan === 'ebene' ? Math.max(nStep(e.von), nStep(e.nach)) : 0;
      if (plan === 'fluss') { B.schritt(i + 1, e.text || B.t('{a} zu {b}', { a: (nodes.find((n) => n.id === e.von) || {}).text, b: (nodes.find((n) => n.id === e.nach) || {}).text })); B.hebe(i + 1, ['ka:' + e.id, 'kn:' + e.von, 'kn:' + e.nach]); }
      GS.kanteZeichnen(sub, o.nummern ? Object.assign({}, e, { text: (i + 1) + '  ' + e.text }) : e, L.edges.get(e.id), { st, ord: 10 + i, dl: plan === 'ebene' ? 0.3 : 0 }, { stroke: o.kantenFarbe });
    });
    GS.einpassenEls(B, i0, box);
    return { L, nodes, kanten, sub };
  };

  /* Werte auf einer festen Skala (0 bis 100, 1 bis 5): Was außerhalb liegt, steht am Rand und wird einmal je Grafik gemeldet; weg = nicht gezeigt */
  GS.D.meldeSkala = (B, rows, keys, lo, hi, weg) => {
    const n = GS.sum(rows.map((r) => keys.filter((k) => { const v = GS.zahlLesen(r[k]); return v != null && (v < lo || v > hi); }).length)); if (!n) return;
    const p = { n: GS.fmt(n, 0), a: GS.fmt(lo), b: GS.fmt(hi) };
    if (weg) B.warnung(n === 1 ? 'Ein Wert liegt außerhalb der Skala von {a} bis {b} und ist nicht gezeigt.' : '{n} Werte liegen außerhalb der Skala von {a} bis {b} und sind nicht gezeigt.', p);
    else B.warnung(n === 1 ? 'Ein Wert liegt außerhalb der Skala von {a} bis {b} und ist am Rand gezeigt.' : '{n} Werte liegen außerhalb der Skala von {a} bis {b} und sind am Rand gezeigt.', p);
  };

  /* ================================================================ 21 Systemkontext und Container (C4) */
  GS.modul({
    key: 'c4', gruppe: 'struktur', name: 'Systemkontext und Container (C4)', symbol: 'architektur',
    kurz: 'Personen, Systeme und Container mit Systemgrenze nach dem C4-Modell.',
    felder: [KN, KA, ZO, { k: 'richtung', typ: 'auswahl', label: 'Richtung', std: 'RIGHT', opt: [['RIGHT', 'Von links nach rechts'], ['DOWN', 'Von oben nach unten']] }],
    plaene: PL_GRAPH,
    beispiel: {
      titel: 'Das Kundenportal erreicht die Auftragsverwaltung nur über eine geprüfte Schnittstelle', untertitel: 'Container-Sicht Kundenportal nach C4-Modell', quelle: 'Architekturdokumentation, Beispiel',
      felder: {
        knoten: [
          { id: 'kunde', text: 'Kundin oder Kunde', untertext: 'Person, nutzt das Portal im Browser', art: 'person', symbol: 'mensch' },
          { id: 'web', text: 'Webanwendung', untertext: 'Container: Single-Page-App', art: 'standard', symbol: 'code', zone: 'portal' },
          { id: 'api', text: 'Portal-API', untertext: 'Container: REST-Dienst', art: 'fokus', symbol: 'schnittstelle', zone: 'portal' },
          { id: 'db', text: 'Portal-Datenbank', untertext: 'Container: Sitzungen und Einstellungen', art: 'datenspeicher', symbol: 'daten', zone: 'portal' },
          { id: 'idp', text: 'Identitätsanbieter', untertext: 'Externes System: Anmeldung mit MFA', art: 'extern', symbol: 'identitaet' },
          { id: 'depot', text: 'Auftragsverwaltung', untertext: 'Bestandssystem im Rechenzentrum', art: 'extern', symbol: 'server' }
        ],
        kanten: [{ von: 'kunde', nach: 'web', text: 'nutzt (HTTPS)' }, { von: 'web', nach: 'idp', text: 'Anmeldung (OIDC)' }, { von: 'web', nach: 'api', text: 'ruft auf (JSON)' }, { von: 'api', nach: 'db', text: 'liest und schreibt' }, { von: 'api', nach: 'depot', text: 'Bestände (mTLS)' }],
        zonen: [{ id: 'portal', text: 'Kundenportal', art: 'grenze' }]
      }
    },
    async build(g, B) { await graphBuild(g, B, { richtung: B.f('richtung', 'RIGHT'), w: 190, labelW: 100, grenzFarbe: 'primary', autoRichtung: !(g.felder && g.felder.richtung), ebenen: 28 }); }
  });

  /* ================================================================ 22 Netzzonen und Segmentierung */
  GS.modul({
    key: 'netzzonen', gruppe: 'struktur', name: 'Netzzonen und Segmentierung', symbol: 'segmentierung',
    kurz: 'Zonen nebeneinander, Systeme darin, erlaubte Verbindungen mit Port über Filterpunkte.',
    felder: [{ k: 'zonen', typ: 'liste', label: 'Zonen (von außen nach innen)', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'schutz', typ: 'auswahl', label: 'Schutzbedarf', opt: [['niedrig', 'niedrig'], ['normal', 'normal'], ['hoch', 'hoch'], ['sehrhoch', 'sehr hoch']] }] },
      { k: 'knoten', typ: 'liste', label: 'Systeme', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'zone', typ: 'text', label: 'Zone (Kennung)' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] },
      { k: 'kanten', typ: 'liste', label: 'Erlaubte Verbindungen', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }, { k: 'text', typ: 'text', label: 'Protokoll und Port' }] },
      { k: 'filterText', typ: 'text', label: 'Bezeichnung der Filterpunkte', std: 'Filter' }],
    plaene: [['zone', 'Zone für Zone, dann Verbindungen'], ['fluss', 'Verbindung für Verbindung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vom Internet führt kein direkter Weg in die Zone mit sehr hohem Schutzbedarf', untertitel: 'Netzzonen und erlaubte Verbindungen der Handelsplattform', quelle: 'Netzsicherheitskonzept, Beispiel',
      felder: {
        zonen: [{ id: 'inet', text: 'Internet', schutz: 'niedrig' }, { id: 'dmz', text: 'Grenznetz', schutz: 'normal' }, { id: 'app', text: 'Anwendungszone', schutz: 'hoch' }, { id: 'kern', text: 'Kernzone', schutz: 'sehrhoch' }],
        knoten: [{ id: 'nutzer', text: 'Nutzer', zone: 'inet', symbol: 'gruppe' }, { id: 'waf', text: 'Web Application Firewall', zone: 'dmz', symbol: 'schutz' }, { id: 'proxy', text: 'Reverse Proxy', zone: 'dmz', symbol: 'netz' }, { id: 'app1', text: 'Handels-API', zone: 'app', symbol: 'schnittstelle' }, { id: 'app2', text: 'Lagerverwaltung', zone: 'app', symbol: 'prozess' }, { id: 'db', text: 'Lagerdatenbank', zone: 'kern', symbol: 'daten' }, { id: 'hsm', text: 'Schlüsseltresor (HSM)', zone: 'kern', symbol: 'tresor' }],
        kanten: [{ von: 'nutzer', nach: 'waf', text: 'HTTPS 443' }, { von: 'waf', nach: 'proxy', text: 'HTTPS 443' }, { von: 'proxy', nach: 'app1', text: 'HTTPS 8443' }, { von: 'app1', nach: 'app2', text: 'gRPC 9090' }, { von: 'app2', nach: 'db', text: 'SQL 1433' }, { von: 'app1', nach: 'hsm', text: 'PKCS#11' }]
      }
    },
    build(g, B) {
      const T = B.T, zl = B.liste('zonen'), zids = GS.listeIds(zl, 'z'), kl = B.liste('knoten'), kids = GS.listeIds(kl, 'k');
      if (!zl.length) return B.warnung('Keine Zonen.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = zl.length;
      const gapX = Math.max(70, box.w * 0.05), zw = (box.w - gapX * (n - 1)) / n;
      const schutzF = { niedrig: T.dark ? T.c.panel3 : T.grau.g100, normal: T.c.panel2, hoch: T.seq[1], sehrhoch: T.seq[2] };
      const plan = B.plan; const zst = (i) => (plan === 'zone' ? i : 0);
      if (plan === 'zone') zl.forEach((z, i) => B.schritt(i, z.text));
      const head = lab * 2.6, top = box.y, nodes = new Map();
      zl.forEach((z, i) => {
        const x = box.x + i * (zw + gapX), fill = schutzF[z.schutz] || T.c.panel2;
        const sb = B.t({ niedrig: 'niedrig', normal: 'normal', hoch: 'hoch', sehrhoch: 'sehr hoch' }[z.schutz] || ''), sbT = B.t('Schutzbedarf {s}', { s: sb });
        B.rect({ id: 'zo:' + zids[i], x, y: top, w: zw, h: box.h, fill, rx: 6, st: zst(i), ord: 0, sem: { kind: 'container', id: zids[i], text: z.text }, tip: GS.tip(z.text, sb ? [sbT] : []) });
        B.text({ id: 'zo:' + zids[i] + ':t', x: x + 18, y: top + 14, w: zw - 36, text: z.text || '', size: lab, weight: 700, color: GS.auf(fill, T) === T.c.text ? 'title' : GS.auf(fill, T), st: zst(i), bind: 'felder.zonen.' + i + '.text', maxLines: 1 });
        if (sb) B.text({ id: 'zo:' + zids[i] + ':s', x: x + 18, y: top + 14 + lab * 1.25, w: zw - 36, text: sbT, size: sm, color: GS.auf(fill, T) === T.c.text ? 'muted' : GS.auf(fill, T), st: zst(i) });
        const inZ = kl.map((k, j) => [k, j]).filter(([k]) => String(k.zone) === zids[i]);
        const nw = Math.min(zw - 40, 300), ms = inZ.map(([k]) => GS.knotenMass(B, k, { w: nw }));
        const tot = GS.sum(ms.map((m) => m.h)) + 40 * Math.max(0, inZ.length - 1);
        let y = top + head + Math.max(10, (box.h - head - tot) / 2);
        inZ.forEach(([k, j], q) => { const r = { x: x + (zw - nw) / 2, y, w: nw, h: ms[q].h }; nodes.set(kids[j], r); y += ms[q].h + 40;
          GS.knotenZeichnen(B, Object.assign({}, k, { id: kids[j], art: k.art || 'standard', bindText: 'felder.knoten.' + j + '.text' }), r, { st: zst(i), ord: 1 + q }, {}); });
        if (i < n - 1) {
          const fx = x + zw + gapX / 2;
          B.line({ id: 'fw:' + i, x1: fx, y1: top + 6, x2: fx, y2: top + box.h - 6, stroke: 'grenze', sw: 3, dash: 'fein', st: zst(i + 1), dim: false, role: 'grenze' });
          GS.badge(B, { id: 'fwb:' + i, cx: fx, cy: top + 34, r: 26, fill: 'bg', stroke: 'grenze', ref: 'schutz', color: T.c.grenze, base: { st: zst(i + 1), dim: false, tip: GS.tip(B.f('filterText', B.t('Filter')), [B.t('zwischen {a} und {b}', { a: zl[i].text, b: zl[i + 1].text })]) } });
        }
      });
      const kanten = B.liste('kanten').filter((k) => nodes.has(String(k.von)) && nodes.has(String(k.nach)));
      const zoneOf = new Map(kl.map((k, j) => [kids[j], zids.indexOf(String(k.zone))]));
      kanten.forEach((k, i) => {
        const a = nodes.get(String(k.von)), b = nodes.get(String(k.nach));
        const za = zoneOf.get(String(k.von)), zb = zoneOf.get(String(k.nach));
        let pts;
        if (za !== zb) { const bx = za < zb ? box.x + (za + 1) * (zw + gapX) - gapX / 2 : box.x + za * (zw + gapX) - gapX / 2; pts = GS.route(a, b, { mode: 'h', mx: Math.abs(zb - za) === 1 ? bx : undefined }); }
        else pts = GS.route(a, b, {});
        const st = plan === 'fluss' ? i + 1 : plan === 'zone' ? n : 0;
        if (plan === 'fluss') { B.schritt(i + 1, k.text || B.t('Verbindung {n}', { n: i + 1 })); B.hebe(i + 1, ['ka:n' + i, 'kn:' + k.von, 'kn:' + k.nach]); }
        else if (plan === 'zone') B.schritt(n, B.t('Erlaubte Verbindungen'));
        const m = GS.polyPunkt(pts, 0.5), lw = GS.textW(k.text || '', sm, 400, T) + 14;
        GS.kanteZeichnen(B, { id: 'n' + i, von: String(k.von), nach: String(k.nach), text: k.text, bindText: 'felder.kanten.' + i + '.text' }, { pts, label: k.text ? { x: m[0] - lw / 2, y: m[1] - sm * 1.5 - 6, w: lw, h: sm * 1.4 } : null }, { st, ord: i }, { stroke: 'primary' });
      });
    }
  });

  /* ================================================================ 23 Datenfluss mit Vertrauensgrenzen */
  GS.modul({
    key: 'datenfluss', gruppe: 'struktur', name: 'Datenfluss mit Vertrauensgrenzen', symbol: 'daten',
    kurz: 'Akteure, Prozesse und Speicher mit nummerierten Flüssen und Vertrauensgrenzen (Grundlage für STRIDE).',
    felder: [KN, KA, ZO],
    plaene: [['fluss', 'Fluss für Fluss'], ['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Personenbezogene Daten überqueren zwei Vertrauensgrenzen, beide sind verschlüsselt', untertitel: 'Datenfluss der Kreditantragsstrecke mit Vertrauensgrenzen', quelle: 'Bedrohungsmodellierung, Beispiel',
      felder: {
        knoten: [{ id: 'antrag', text: 'Antragstellende', art: 'person', symbol: 'mensch' }, { id: 'portal', text: 'Antragsportal', untertext: 'Prozess', art: 'standard', symbol: 'code', zone: 'dmz' }, { id: 'pruef', text: 'Bonitätsprüfung', untertext: 'Prozess', art: 'fokus', symbol: 'pruefung', zone: 'intern' }, { id: 'akte', text: 'Antragsakte', untertext: 'Datenspeicher', art: 'datenspeicher', zone: 'intern' }, { id: 'auskunft', text: 'Auskunftei', untertext: 'Externer Dienst', art: 'extern', symbol: 'partner' }],
        kanten: [{ von: 'antrag', nach: 'portal', text: 'Antragsdaten (TLS)' }, { von: 'portal', nach: 'pruef', text: 'Antrag (mTLS)' }, { von: 'pruef', nach: 'auskunft', text: 'Anfrage Score' }, { von: 'auskunft', nach: 'pruef', text: 'Score' }, { von: 'pruef', nach: 'akte', text: 'Ergebnis speichern' }],
        zonen: [{ id: 'dmz', text: 'Grenznetz', art: 'grenze' }, { id: 'intern', text: 'Internes Netz', art: 'grenze' }]
      }
    },
    async build(g, B) { await graphBuild(g, B, { richtung: 'RIGHT', w: 260, nummern: true, ebenen: 80 }); }
  });

  /* ================================================================ 24 Prozess in Bahnen */
  GS.modul({
    key: 'bahnen', gruppe: 'ablauf', name: 'Prozess in Bahnen', symbol: 'prozess',
    kurz: 'Ablauf über Rollen hinweg mit Entscheidungen, Start und Ende.',
    felder: [{ k: 'bahnen', typ: 'liste', label: 'Bahnen (Rollen)', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }] },
      { k: 'schritte', typ: 'liste', label: 'Schritte', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'bahn', typ: 'text', label: 'Bahn (Kennung)' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['aufgabe', 'Aufgabe'], ['entscheidung', 'Entscheidung'], ['start', 'Start'], ['ende', 'Ende']] }, { k: 'nach', typ: 'text', label: 'Weiter zu (Kennungen; getrennt)' }, { k: 'nachText', typ: 'text', label: 'Beschriftungen der Wege (; getrennt)' }] }],
    plaene: [['spalte', 'Schritt für Schritt entlang des Ablaufs'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein Notfall-Zugriff ist erst nach Freigabe durch die zweite Person möglich', untertitel: 'Ablauf für den privilegierten Notfall-Zugriff (Break Glass)', quelle: 'Berechtigungskonzept, Beispiel',
      felder: {
        bahnen: [{ id: 'adm', text: 'Administration' }, { id: 'frei', text: 'Freigebende Person' }, { id: 'pam', text: 'Tresor für privilegierte Zugänge' }, { id: 'soc', text: 'SOC' }],
        schritte: [
          { id: 's', text: 'Störung', bahn: 'adm', art: 'start', nach: 'a1' }, { id: 'a1', text: 'Notfall-Zugriff beantragen', bahn: 'adm', art: 'aufgabe', nach: 'e1' },
          { id: 'e1', text: 'Begründung schlüssig?', bahn: 'frei', art: 'entscheidung', nach: 'a2;a5', nachText: 'ja;nein' }, { id: 'a2', text: 'Zugang für 2 Stunden freigeben', bahn: 'pam', art: 'aufgabe', nach: 'a3' },
          { id: 'a3', text: 'Sitzung aufzeichnen und melden', bahn: 'soc', art: 'aufgabe', nach: 'a4' }, { id: 'a4', text: 'Zugang automatisch entziehen', bahn: 'pam', art: 'aufgabe', nach: 'x' },
          { id: 'a5', text: 'Antrag ablehnen', bahn: 'frei', art: 'aufgabe', nach: 'x' }, { id: 'x', text: 'Ende', bahn: 'adm', art: 'ende' }
        ]
      }
    },
    build(g, B) {
      const T = B.T, bl = B.liste('bahnen'), bids = GS.listeIds(bl, 'b'), sl = B.liste('schritte'), sids = GS.listeIds(sl, 's');
      if (!bl.length || !sl.length) return B.warnung('Bahnen und Schritte angeben.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const nach = sl.map((s) => GS.strs(String(s.nach || '').replace(/,/g, ';')).filter((x) => sids.includes(x)));
      const nt = sl.map((s) => String(s.nachText || '').split(';').map((x) => x.trim()));
      /* Spalten: längster Weg vom Start */
      const col = new Map(sids.map((id) => [id, 0]));
      for (let it = 0; it < sids.length; it++) sl.forEach((s, i) => nach[i].forEach((t) => { if (col.get(t) <= col.get(sids[i]) && col.get(sids[i]) < sids.length) col.set(t, col.get(sids[i]) + 1); }));
      const lane = new Map(sl.map((s, i) => [sids[i], Math.max(0, bids.indexOf(String(s.bahn)))]));
      const occ = new Set(); sids.slice().sort((a, b) => col.get(a) - col.get(b)).forEach((id) => { while (occ.has(col.get(id) + '|' + lane.get(id))) col.set(id, col.get(id) + 1); occ.add(col.get(id) + '|' + lane.get(id)); });
      const nCol = GS.max(Array.from(col.values())) + 1;
      const labW = Math.min(240, GS.max(bl.map((b) => GS.textW(b.text || '', lab, 700, T))) / 1.6 + 50);
      const laneH = box.h / bl.length, cw = (box.w - labW) / nCol;
      const nw = Math.min(cw - 36, 260), nh = Math.min(laneH - 36, 110);
      bl.forEach((b, i) => {
        const y = box.y + i * laneH;
        B.rect({ id: 'bahn:' + bids[i], x: box.x, y, w: box.w, h: laneH, fill: i % 2 ? 'bg' : 'panel3', st: 0, dim: false, sem: { kind: 'container', id: bids[i], text: b.text } });
        B.line({ id: 'bahn:' + bids[i] + ':l', x1: box.x, y1: y, x2: box.x + box.w, y2: y, stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
        B.text({ id: 'bahn:' + bids[i] + ':t', x: box.x + 14, y: y + 10, w: labW - 28, h: laneH - 20, text: b.text || '', size: lab, weight: 700, color: 'title', va: 'middle', st: 0, dim: false, bind: 'felder.bahnen.' + i + '.text' });
      });
      B.line({ id: 'bahn:end', x1: box.x, y1: box.y + box.h, x2: box.x + box.w, y2: box.y + box.h, stroke: 'line', sw: 2, st: 0, dim: false, role: 'achse' });
      const R = new Map();
      sl.forEach((s, i) => {
        const id = sids[i], c = col.get(id), l = lane.get(id), cx = box.x + labW + c * cw + cw / 2, cy = box.y + l * laneH + laneH / 2;
        const art = s.art || 'aufgabe';
        if (art === 'start' || art === 'ende') { const r = Math.min(30, nh / 2.4); R.set(id, { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r }); }
        else if (art === 'entscheidung') { const d = Math.min(nh * 1.25, nw * 0.62, laneH - 24); R.set(id, { x: cx - Math.min(nw, d * 2.2) / 2, y: cy - d / 2, w: Math.min(nw, d * 2.2), h: d }); }
        else R.set(id, { x: cx - nw / 2, y: cy - nh / 2, w: nw, h: nh });
      });
      const stOf = (id) => (B.plan === 'spalte' ? col.get(id) : 0);
      if (B.plan === 'spalte') GS.range(nCol).forEach((c) => { const f = sl.find((s, i) => col.get(sids[i]) === c); if (f) B.schritt(c, f.text); });
      /* Kanten zuerst (unter den Knoten), Beschriftungen zuletzt */
      const labels = [];
      sl.forEach((s, i) => nach[i].forEach((t, j) => {
        const a = R.get(sids[i]), b = R.get(t); let pts;
        if (col.get(t) > col.get(sids[i])) pts = GS.route(a, b, { mode: lane.get(t) === lane.get(sids[i]) ? 'h' : 'auto' });
        else { const yb = box.y + (Math.max(lane.get(t), lane.get(sids[i])) + 1) * laneH - 14; pts = [[a.x + a.w / 2, a.y + a.h], [a.x + a.w / 2, yb], [b.x + b.w / 2, yb], [b.x + b.w / 2, b.y + b.h]]; }
        if (lane.get(t) !== lane.get(sids[i]) && col.get(t) === col.get(sids[i]) + 1 && (s.art === 'entscheidung')) pts = GS.route(a, b, { mode: 'v' });
        const txt = nt[i][j] || '';
        const p0 = pts[0], p1 = pts[1] || pts[0];
        const lw = GS.textW(txt, sm, 400, T) + 12;
        const lx = Math.abs(p1[1] - p0[1]) < 1 ? p0[0] + 10 : p0[0] + 8, ly = Math.abs(p1[1] - p0[1]) < 1 ? p0[1] - sm * 1.5 : p0[1] + (p1[1] > p0[1] ? 6 : -sm * 1.5);
        GS.kanteZeichnen(B, { id: sids[i] + '>' + t, von: sids[i], nach: t, text: '' }, { pts, label: null }, { st: Math.max(stOf(sids[i]), stOf(t)), ord: 5 }, {});
        if (txt) labels.push({ id: 'ka:' + sids[i] + '>' + t + ':t', x: lx, y: ly, w: lw, h: sm * 1.4, text: txt, st: Math.max(stOf(sids[i]), stOf(t)) });
      }));
      sl.forEach((s, i) => {
        const id = sids[i], r = R.get(id), art = s.art || 'aufgabe', st = stOf(id), base = { st, ord: 0, sem: { kind: 'knoten', id }, tip: GS.tip(s.text, [bl[lane.get(id)] ? bl[lane.get(id)].text : '']) };
        if (art === 'start' || art === 'ende') {
          B.circle(Object.assign({ id: 'kn:' + id, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.w / 2, fill: art === 'start' ? 'primary' : 'bg', stroke: art === 'ende' ? 'primary' : null, sw: art === 'ende' ? 7 : 0, ef: 'wachsen', wvon: 0 }, base));
          B.text(Object.assign({ id: 'kn:' + id + ':t', x: r.x + r.w / 2, y: r.y + r.h + 12, anchor: 'middle', text: s.text || '', size: sm, color: 'muted', maxW: cw - 10, bind: 'felder.schritte.' + i + '.text' }, base, { sem: null }));
        } else if (art === 'entscheidung') {
          const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
          B.poly(Object.assign({ id: 'kn:' + id, pts: [[cx, r.y], [r.x + r.w, cy], [cx, r.y + r.h], [r.x, cy]], closed: true, fill: 'hinweis', stroke: null, ef: 'wachsen', wvon: 0.3 }, base));
          B.text(Object.assign({ id: 'kn:' + id + ':t', x: r.x + r.w * 0.18, y: r.y + r.h * 0.16, w: r.w * 0.64, h: r.h * 0.68, text: s.text || '', size: sm, weight: 700, color: GS.auf(T.c.hinweis, T), align: 'center', va: 'middle', bind: 'felder.schritte.' + i + '.text', dl: 0.1 }, base, { sem: null }));
        } else GS.knotenZeichnen(B, { id, text: s.text, art: 'standard', bindText: 'felder.schritte.' + i + '.text' }, r, base, { align: 'center' });
      });
      labels.forEach((l) => B.text({ id: l.id, x: l.x, y: l.y, w: l.w, h: l.h, text: l.text, size: sm, color: 'muted', fill: T.c.bg, align: 'center', va: 'middle', st: l.st, ord: 6, dl: 0.5 }));
    }
  });

  /* ================================================================ 25 Sequenzdiagramm */
  GS.modul({
    key: 'sequenz', gruppe: 'ablauf', name: 'Sequenzdiagramm', symbol: 'schnittstelle',
    kurz: 'Nachrichten zwischen Beteiligten in zeitlicher Folge, Schritt für Schritt.',
    felder: [{ k: 'teilnehmer', typ: 'liste', label: 'Beteiligte', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] },
      { k: 'nachrichten', typ: 'liste', label: 'Nachrichten', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }, { k: 'text', typ: 'text', label: 'Nachricht' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['aufruf', 'Aufruf'], ['antwort', 'Antwort']] }] }],
    plaene: [['einzeln', 'Nachricht für Nachricht'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der KI-Agent erhält für jede Abfrage ein eigenes, kurzlebiges Token', untertitel: 'Ablauf einer Werkzeugabfrage über einen MCP-Server mit Token-Austausch', quelle: 'Agentensicherheit, Beispiel',
      felder: {
        teilnehmer: [{ id: 'nutzer', text: 'Nutzerin', symbol: 'mensch' }, { id: 'agent', text: 'KI-Agent', symbol: 'agent' }, { id: 'idp', text: 'Identitätsanbieter', symbol: 'identitaet' }, { id: 'mcp', text: 'MCP-Server', symbol: 'schnittstelle' }, { id: 'crm', text: 'Kundendaten', symbol: 'daten' }],
        nachrichten: [{ von: 'nutzer', nach: 'agent', text: 'Auftrag mit Kontext', art: 'aufruf' }, { von: 'agent', nach: 'idp', text: 'Token-Austausch im Namen der Nutzerin', art: 'aufruf' }, { von: 'idp', nach: 'agent', text: 'Token, 5 Minuten, nur Lesen', art: 'antwort' }, { von: 'agent', nach: 'mcp', text: 'Werkzeugaufruf mit Token', art: 'aufruf' }, { von: 'mcp', nach: 'crm', text: 'Abfrage mit geprüftem Umfang', art: 'aufruf' }, { von: 'crm', nach: 'mcp', text: 'Datensätze', art: 'antwort' }, { von: 'mcp', nach: 'agent', text: 'Ergebnis, protokolliert', art: 'antwort' }]
      }
    },
    build(g, B) {
      const T = B.T, tl = B.liste('teilnehmer'), tids = GS.listeIds(tl, 't'), ml = B.liste('nachrichten').filter((m) => tids.includes(String(m.von)) && tids.includes(String(m.nach)));
      if (!tl.length) return B.warnung('Keine Beteiligten.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = tl.length;
      const cw = box.w / n, hw = Math.min(cw - 30, 260);
      const heads = tl.map((t) => GS.knotenMass(B, t, { w: hw, iconSize: 36 }).h), headH = GS.max(heads);
      const y0 = box.y + headH + 30, rowH = Math.min(120, (box.h - headH - 40) / Math.max(1, ml.length));
      const cx = (i) => box.x + i * cw + cw / 2;
      tl.forEach((t, i) => {
        GS.knotenZeichnen(B, Object.assign({}, t, { id: tids[i], art: 'standard', bindText: 'felder.teilnehmer.' + i + '.text' }), { x: cx(i) - hw / 2, y: box.y, w: hw, h: headH }, { st: 0, ord: i }, { iconSize: 36 });
        B.line({ id: 'll:' + tids[i], x1: cx(i), y1: box.y + headH, x2: cx(i), y2: box.y + box.h, stroke: 'line', sw: 3, dash: 'dash', st: 0, ord: i, dim: false, role: 'lebenslinie' });
      });
      ml.forEach((m, j) => {
        const a = tids.indexOf(String(m.von)), b = tids.indexOf(String(m.nach)), y = y0 + j * rowH + rowH * 0.6;
        const st = B.plan === 'einzeln' ? j + 1 : 0; if (B.plan === 'einzeln') { B.schritt(j + 1, m.text); B.hebe(j + 1, ['msg:' + j, 'kn:' + tids[a], 'kn:' + tids[b]]); }
        const ant = m.art === 'antwort', dir = b >= a ? 1 : -1;
        const base = { st, ord: 0, tip: GS.tip((j + 1) + '. ' + m.text, [B.t('{a} an {b}', { a: tl[a].text, b: tl[b].text })]) };
        B.line(Object.assign({ id: 'msg:' + j, x1: cx(a) + dir * 6, y1: y, x2: cx(b) - dir * 6, y2: y, stroke: ant ? 'lineStrong' : 'primary', sw: 3, dash: ant ? 'dash' : null, arrow: 'end', role: 'connector', ef: ant ? 'aufdecken' : 'zeichnen', ori: dir > 0 ? 'links' : 'rechts', sem: { kind: 'kante', von: tids[a], nach: tids[b], text: m.text } }, base));
        const lx = Math.min(cx(a), cx(b)), lw = Math.abs(cx(b) - cx(a));
        const mw = Math.max(lw - 24, 120), mh = B.mass((j + 1) + '  ' + m.text, sm, ant ? 400 : 700, mw).h;
        B.text(Object.assign({ id: 'msg:' + j + ':t', x: lx + 12, y: y - Math.min(mh, sm * 2.5) - 6, w: mw, text: (j + 1) + '  ' + m.text, size: sm, color: ant ? 'muted' : 'text', weight: ant ? 400 : 700, align: 'center', maxLines: 2, dl: 0.3, bind: 'felder.nachrichten.' + j + '.text' }, base));
      });
    }
  });

  /* ================================================================ 26 Zustandsautomat */
  GS.modul({
    key: 'zustand', gruppe: 'ablauf', name: 'Zustandsautomat', symbol: 'lebenszyklus',
    kurz: 'Zustände und Übergänge mit Auslösern, etwa im Lebenszyklus einer Identität.',
    felder: [{ k: 'zustaende', typ: 'liste', label: 'Zustände', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['normal', 'Zustand'], ['start', 'Start'], ['ende', 'Ende'], ['kritisch', 'Kritisch']] }] },
      { k: 'uebergaenge', typ: 'liste', label: 'Übergänge', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }, { k: 'text', typ: 'text', label: 'Auslöser' }] }],
    plaene: PL_GRAPH,
    beispiel: {
      titel: 'Jede nicht-menschliche Identität endet geplant oder wird nach 90 Tagen ohne Nutzung gesperrt', untertitel: 'Lebenszyklus eines Dienstkontos', quelle: 'Identitätsrichtlinie, Beispiel',
      felder: {
        zustaende: [{ id: 'start', text: 'Start', art: 'start' }, { id: 'beantragt', text: 'Beantragt', art: 'normal' }, { id: 'aktiv', text: 'Aktiv', art: 'normal' }, { id: 'ruhend', text: 'Ruhend', art: 'kritisch' }, { id: 'gesperrt', text: 'Gesperrt', art: 'normal' }, { id: 'geloescht', text: 'Gelöscht', art: 'ende' }],
        uebergaenge: [{ von: 'start', nach: 'beantragt', text: 'Antrag mit Verantwortlichem' }, { von: 'beantragt', nach: 'aktiv', text: 'Freigabe' }, { von: 'aktiv', nach: 'ruhend', text: '30 Tage ohne Nutzung' }, { von: 'ruhend', nach: 'aktiv', text: 'Nutzung' }, { von: 'ruhend', nach: 'gesperrt', text: '90 Tage ohne Nutzung' }, { von: 'aktiv', nach: 'gesperrt', text: 'Rezertifizierung abgelehnt' }, { von: 'gesperrt', nach: 'geloescht', text: 'nach 30 Tagen' }]
      }
    },
    async build(g, B) {
      const T = B.T, zl = B.liste('zustaende'), ids = GS.listeIds(zl, 'z');
      const kn = zl.map((z, i) => ({ id: ids[i], text: z.text, art: z.art || 'normal', i }));
      const ka = B.liste('uebergaenge').map((u, i) => ({ id: 'u' + i, von: String(u.von), nach: String(u.nach), text: u.text || '', i })).filter((u) => ids.includes(u.von) && ids.includes(u.nach));
      if (!kn.length) return B.warnung('Keine Zustände.');
      const box = B.box, lab = B.fs('label');
      const size = (z) => (z.art === 'start' || z.art === 'ende' ? { w: 44, h: 44 } : { w: Math.max(170, GS.textW(z.text || '', lab, 700, T) + 56), h: 78 });
      const lay = await GS.graphLayoutPasst({ richtung: 'RIGHT', abstand: 60, ebenenAbstand: 130, knoten: kn.map((z) => Object.assign({ id: z.id }, size(z))), kanten: ka.map((u) => ({ id: u.id, von: u.von, nach: u.nach, label: GS.kantenLabel(B, u.text, 200) })), gruppen: [] }, box, { richtungFrei: true });
      const L = GS.einpassen(lay, box); const i0 = B.root.els.length;
      const lvl = GS.ebenenSchritte(L.nodes, true), plan = B.plan, stN = (id) => (plan === 'ebene' ? lvl.get(id) : 0);
      if (plan === 'ebene') GS.range(GS.max(Array.from(lvl.values())) + 1).forEach((i) => B.schritt(i, B.t('Ebene {n}', { n: i + 1 })));
      ka.forEach((u, i) => {
        const st = plan === 'fluss' ? i + 1 : Math.max(stN(u.von), stN(u.nach));
        if (plan === 'fluss') { B.schritt(i + 1, u.text); B.hebe(i + 1, ['ka:' + u.id, 'kn:' + u.von, 'kn:' + u.nach]); }
        GS.kanteZeichnen(B, Object.assign({}, u, { bindText: 'felder.uebergaenge.' + u.i + '.text' }), L.edges.get(u.id), { st, ord: 5 + i }, {});
      });
      kn.forEach((z) => {
        const r = L.nodes.get(z.id), base = { st: stN(z.id), ord: z.i, sem: { kind: 'knoten', id: z.id }, tip: GS.tip(z.text, []) };
        if (z.art === 'start') return B.circle(Object.assign({ id: 'kn:' + z.id, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.w / 2 - 4, fill: 'primary', ef: 'wachsen', wvon: 0 }, base));
        if (z.art === 'ende') { B.circle(Object.assign({ id: 'kn:' + z.id, cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.w / 2 - 2, fill: 'bg', stroke: 'primary', sw: 4, ef: 'wachsen', wvon: 0 }, base)); B.circle(Object.assign({ id: 'kn:' + z.id + ':i', cx: r.x + r.w / 2, cy: r.y + r.h / 2, r: r.w / 2 - 11, fill: 'primary', ef: 'wachsen', wvon: 0, dl: 0.1 }, base, { sem: null })); B.text(Object.assign({ id: 'kn:' + z.id + ':t', x: r.x + r.w / 2, y: r.y + r.h + 6, anchor: 'middle', text: z.text || '', size: B.fs('klein'), color: 'muted' }, base, { sem: null })); return; }
        const krit = z.art === 'kritisch';
        B.rect(Object.assign({ id: 'kn:' + z.id, x: r.x, y: r.y, w: r.w, h: r.h, rx: r.h / 2, fill: krit ? 'bg' : 'panel2', stroke: krit ? 'grenze' : 'primary', sw: 3 }, base));
        B.text(Object.assign({ id: 'kn:' + z.id + ':t', x: r.x + 10, y: r.y, w: r.w - 20, h: r.h, text: z.text || '', size: lab, weight: 700, color: krit ? GS.textFarbe(T.c.grenze, T) : 'title', align: 'center', va: 'middle', dl: 0.1, bind: 'felder.zustaende.' + z.i + '.text' }, base, { sem: null }));
      });
      GS.einpassenEls(B, i0, box);
    }
  });

  /* ================================================================ 27 Abhängigkeitsgraph */
  GS.modul({
    key: 'abhaengigkeit', gruppe: 'struktur', name: 'Abhängigkeitsgraph', symbol: 'netz',
    kurz: 'Netz aus Elementen und Abhängigkeiten; beim Darüberfahren werden Nachbarn hervorgehoben.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Elemente', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'gruppe', typ: 'text', label: 'Gruppe' }, { k: 'gewicht', typ: 'zahl', label: 'Gewicht' }] },
      { k: 'kanten', typ: 'liste', label: 'Abhängigkeiten', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }] }],
    plaene: [['gruppe', 'Je Gruppe ein Schritt'], ['std', 'Gemeinsamer Aufbau'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Der Identitätsdienst ist der zentrale Knoten: Fällt er aus, stehen elf Anwendungen still', untertitel: 'Technische Abhängigkeiten der Kernanwendungen; Größe = Anzahl abhängiger Elemente', quelle: 'CMDB, Beispieldaten',
      felder: {
        knoten: [['idp', 'Identitätsdienst', 'Basisdienst'], ['dns', 'DNS', 'Basisdienst'], ['pki', 'PKI', 'Basisdienst'], ['siem', 'SIEM', 'Sicherheit'], ['pam', 'PAM-Tresor', 'Sicherheit'], ['depot', 'Auftragsverwaltung', 'Fachanwendung'], ['handel', 'Lagersystem', 'Fachanwendung'], ['portal', 'Kundenportal', 'Fachanwendung'], ['crm', 'CRM', 'Fachanwendung'], ['dwh', 'Datenplattform', 'Fachanwendung'], ['mail', 'E-Mail', 'Arbeitsplatz'], ['teams', 'Zusammenarbeit', 'Arbeitsplatz'], ['hr', 'Personalsystem', 'Fachanwendung'], ['erp', 'Finanzbuchhaltung', 'Fachanwendung']].map((x) => ({ id: x[0], text: x[1], gruppe: x[2] })),
        kanten: [['depot', 'idp'], ['handel', 'idp'], ['portal', 'idp'], ['crm', 'idp'], ['dwh', 'idp'], ['mail', 'idp'], ['teams', 'idp'], ['hr', 'idp'], ['erp', 'idp'], ['pam', 'idp'], ['siem', 'idp'], ['depot', 'dns'], ['portal', 'dns'], ['mail', 'dns'], ['portal', 'pki'], ['handel', 'pki'], ['pam', 'pki'], ['depot', 'siem'], ['handel', 'siem'], ['dwh', 'depot'], ['dwh', 'crm'], ['portal', 'depot'], ['handel', 'depot'], ['hr', 'erp']].map((x) => ({ von: x[0], nach: x[1] }))
      }
    },
    async build(g, B) {
      const T = B.T, kl = B.liste('knoten'), ids = GS.listeIds(kl, 'n'); if (!kl.length) return B.warnung('Keine Elemente.');
      const ka = B.liste('kanten').map((k) => ({ von: String(k.von), nach: String(k.nach) })).filter((k) => ids.includes(k.von) && ids.includes(k.nach) && k.von !== k.nach);
      const grp = Array.from(new Set(kl.map((k) => String(k.gruppe || '')))).filter(Boolean);
      if (grp.length > 1) B.legende(grp.map((gname, i) => ({ name: gname, color: B.ser(i), marker: 'quadrat', grp: gname })));
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const deg = new Map(ids.map((id) => [id, 0])); ka.forEach((k) => { deg.set(k.nach, deg.get(k.nach) + 1); });
      const w = (i) => (kl[i].gewicht !== '' && kl[i].gewicht != null ? GS.num(kl[i].gewicht) : deg.get(ids[i]));
      const wmax = GS.max(ids.map((_, i) => w(i))) || 1;
      const mass = (i) => { const t = String(kl[i].text || ''), u = String(kl[i].gruppe || ''); const bw = GS.clamp(Math.max(GS.textW(t, lab, 700, T), GS.textW(u, sm, 400, T)) + 44 + (deg.get(ids[i]) > 0 ? 44 : 0), 150, 320); return { w: bw, h: Math.round(lab * 1.25 + (u ? sm * 1.25 : 0) + 26) }; };
      const M = ids.map((_, i) => mass(i));
      const spec = { richtung: 'DOWN', abstand: 20, ebenenAbstand: 110, buendeln: true, knoten: ids.map((id, i) => ({ id, w: M[i].w, h: M[i].h })), kanten: ka.map((k) => ({ id: k.von + '>' + k.nach, von: k.von, nach: k.nach })) };
      const lay = await GS.graphLayoutPasst(spec, box, { richtungFrei: true });
      const L = GS.einpassen(lay, box), i0 = B.root.els.length;
      const nb = new Map(ids.map((id) => [id, []])); ka.forEach((k) => { nb.get(k.von).push('kn:' + k.nach, 'ka:' + k.von + '>' + k.nach); nb.get(k.nach).push('kn:' + k.von, 'ka:' + k.von + '>' + k.nach); });
      const stOf = (i) => (B.plan === 'gruppe' && grp.length ? grp.indexOf(String(kl[i].gruppe || '')) + 1 : 0);
      if (B.plan === 'gruppe') grp.forEach((gname, i) => B.schritt(i + 1, gname));
      ka.forEach((k) => {
        const e = L.edges.get(k.von + '>' + k.nach); if (!e) return;
        B.poly({ id: 'ka:' + k.von + '>' + k.nach, pts: e.pts, stroke: 'lineStrong', sw: 2, arrow: 'end', op: 0.8, st: Math.max(stOf(ids.indexOf(k.von)), stOf(ids.indexOf(k.nach))), ord: 50, ef: 'zeichnen', role: 'connector', sem: { kind: 'kante', von: k.von, nach: k.nach } });
      });
      ids.forEach((id, i) => {
        const r = L.nodes.get(id); if (!r) return;
        const k = kl[i], gname = String(k.gruppe || ''), col = grp.length ? B.ser(grp.indexOf(gname)) : T.c.primary, d = Math.round(deg.get(id)), zentral = w(i) >= wmax * 0.5 && w(i) > 0;
        const base = { st: stOf(i), ord: Math.round(100 - w(i)), grp: gname, nb: nb.get(id), tip: GS.tip(k.text, [gname, B.t('abhängige Elemente: {d}', { d })]) };
        B.rect(Object.assign({ id: 'kn:' + id, x: r.x, y: r.y, w: r.w, h: r.h, rx: 6, fill: zentral ? 'primary' : 'panel2', stroke: col, sw: 3, ef: 'wachsen', sem: { kind: 'knoten', id } }, base));
        B.text(Object.assign({ id: 'kn:' + id + ':t', x: r.x + 22, y: r.y + 13, w: r.w - 30 - (d > 0 ? 44 : 0), text: k.text || '', size: lab, weight: 700, color: zentral ? 'onPrimary' : 'text', dl: 0.15, maxLines: 1, bind: 'felder.knoten.' + i + '.text' }, base, { tip: null }));
        if (gname) B.text(Object.assign({ id: 'kn:' + id + ':u', x: r.x + 22, y: r.y + 13 + lab * 1.25, w: r.w - 30 - (d > 0 ? 44 : 0), text: gname, size: sm, color: zentral ? 'onPrimary' : 'muted', dl: 0.2, maxLines: 1 }, base, { tip: null }));
        if (d > 0) GS.badge(B, { id: 'kn:' + id + ':n', cx: r.x + r.w - 26, cy: r.y + r.h / 2, r: 17, fill: zentral ? 'bg' : 'primary', color: zentral ? T.c.primary : T.c.onPrimary, text: String(d), size: sm, base: Object.assign({}, base, { tip: null, dl: 0.3 }) });
      });
      GS.einpassenEls(B, i0, box);
    }
  });

  /* Baum-Hilfe: Eltern-Kind aus Liste */
  const baum = (B, key) => {
    const kl = B.liste(key), ids = GS.listeIds(kl, 'n');
    const el = kl.map((k) => String(k.eltern || '').trim());
    const roots = ids.filter((id, i) => !el[i] || !ids.includes(el[i]));
    const kids = new Map(ids.map((id) => [id, []])); ids.forEach((id, i) => { if (el[i] && ids.includes(el[i]) && el[i] !== id) kids.get(el[i]).push(id); });
    return { kl, ids, roots, kids, idx: new Map(ids.map((id, i) => [id, i])) };
  };

  /* ================================================================ 28 Hierarchie und Organigramm */
  GS.modul({
    key: 'hierarchie', gruppe: 'struktur', name: 'Hierarchie und Organigramm', symbol: 'organisation',
    kurz: 'Baum von oben nach unten mit Sammelschienen zwischen den Ebenen.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Einheiten', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'untertext', typ: 'text', label: 'Beschreibung' }, { k: 'eltern', typ: 'text', label: 'Übergeordnet (Kennung)' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: GS.KNOTEN_ARTEN }] }],
    plaene: [['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Informationssicherheit berichtet unabhängig an den Vorstand, der Betrieb liegt in der IT', untertitel: 'Organisation der Informationssicherheit nach dem Modell der drei Verteidigungslinien', quelle: 'Organisationshandbuch, Beispiel',
      felder: { knoten: [
        { id: 'vs', text: 'Vorstand', untertext: 'Gesamtverantwortung', art: 'fokus' },
        { id: 'ciso', text: 'Informationssicherheit', untertext: 'Zweite Linie: Vorgaben und Überwachung', eltern: 'vs' }, { id: 'it', text: 'IT-Bereich', untertext: 'Erste Linie: Betrieb und Umsetzung', eltern: 'vs' }, { id: 'rev', text: 'Interne Revision', untertext: 'Dritte Linie: unabhängige Prüfung', eltern: 'vs', art: 'extern' },
        { id: 'isms', text: 'ISMS und Richtlinien', eltern: 'ciso' }, { id: 'risk', text: 'IKT-Risiko', eltern: 'ciso' }, { id: 'soc', text: 'SOC', eltern: 'it' }, { id: 'iam', text: 'Identität und Zugriff', eltern: 'it' }, { id: 'cloud', text: 'Cloud-Plattform', eltern: 'it' }] }
    },
    build(g, B) {
      const T = B.T, t = baum(B, 'knoten'); if (!t.ids.length) return B.warnung('Keine Einheiten.');
      const box = B.box, depth = new Map(), order = [];
      const visit = (id, d) => { depth.set(id, d); order.push(id); t.kids.get(id).forEach((c) => visit(c, d + 1)); };
      t.roots.forEach((r) => visit(r, 0));
      const leaves = order.filter((id) => !t.kids.get(id).length); const D0 = GS.max(Array.from(depth.values())) + 1;
      let nw = Math.min(300, (box.w - 30 * (leaves.length - 1)) / Math.max(1, leaves.length)); nw = Math.max(nw, 150);
      const vgap = 56;
      const hOf = (id) => GS.knotenMass(B, Object.assign({}, t.kl[t.idx.get(id)], { symbol: null }), { w: nw }).h;
      const rowH = GS.range(D0).map((d) => GS.max(order.filter((id) => depth.get(id) === d).map(hOf)));
      const totalH = GS.sum(rowH) + vgap * (D0 - 1);
      const k = Math.min(1, box.h / totalH);
      const pos = new Map(); let li = 0; const gapX = (box.w - nw * leaves.length) / Math.max(1, leaves.length - 1);
      const sx = leaves.length > 1 ? Math.min(nw + Math.max(24, gapX), (box.w - nw) / (leaves.length - 1)) : 0;
      const totW = (leaves.length - 1) * sx + nw, x0 = box.x + (box.w - totW) / 2;
      const place = (id) => { const ch = t.kids.get(id); if (!ch.length) { pos.set(id, x0 + (li++) * sx); return; } ch.forEach(place); pos.set(id, (pos.get(ch[0]) + pos.get(ch[ch.length - 1])) / 2); };
      t.roots.forEach(place);
      const yOf = (d) => box.y + (GS.sum(rowH.slice(0, d)) + vgap * d) * k + Math.max(0, (box.h - totalH * k) / 2);
      const R = new Map(); order.forEach((id) => R.set(id, { x: pos.get(id), y: yOf(depth.get(id)), w: nw, h: rowH[depth.get(id)] * k }));
      const st = (id) => (B.plan === 'ebene' ? depth.get(id) : 0); if (B.plan === 'ebene') GS.range(D0).forEach((d) => B.schritt(d, B.t('Ebene {n}', { n: d + 1 })));
      order.forEach((id) => {
        const ch = t.kids.get(id); if (!ch.length) return; const p = R.get(id), yb = p.y + p.h + vgap * k / 2;
        ch.forEach((c, j) => { const q = R.get(c); B.poly({ id: 'ka:' + id + '>' + c, pts: [[p.x + p.w / 2, p.y + p.h], [p.x + p.w / 2, yb], [q.x + q.w / 2, yb], [q.x + q.w / 2, q.y]], stroke: 'lineStrong', sw: 2.5, st: st(c), ord: j, role: 'connector', ef: 'zeichnen', sem: { kind: 'kante', von: id, nach: c } }); });
      });
      order.forEach((id, i) => { const n = t.kl[t.idx.get(id)]; GS.knotenZeichnen(B, Object.assign({}, n, { id, symbol: null, art: n.art || (depth.get(id) === 0 ? 'fokus' : 'standard'), bindText: 'felder.knoten.' + t.idx.get(id) + '.text', bindUnter: 'felder.knoten.' + t.idx.get(id) + '.untertext' }), R.get(id), { st: st(id), ord: i }, { align: 'center' }); });
    }
  });

  /* ================================================================ 29 Themenbaum */
  GS.modul({
    key: 'themenbaum', gruppe: 'struktur', name: 'Themenbaum', symbol: 'strategie',
    kurz: 'Logikbaum von links nach rechts: Frage, Treiber, Hebel (überschneidungsfrei gegliedert).',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Themen', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'eltern', typ: 'text', label: 'Übergeordnet (Kennung)' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: GS.KNOTEN_ARTEN }] }],
    plaene: [['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei Hebel senken die Zeit bis zur Eindämmung, der größte liegt in der Automatisierung', untertitel: 'Treiberbaum für die mittlere Zeit bis zur Eindämmung (MTTC)', quelle: 'Analyse SOC, Beispiel',
      felder: { knoten: [
        { id: 'z', text: 'Zeit bis zur Eindämmung halbieren', art: 'fokus' },
        { id: 'a', text: 'Schneller erkennen', eltern: 'z' }, { id: 'b', text: 'Schneller entscheiden', eltern: 'z' }, { id: 'c', text: 'Schneller handeln', eltern: 'z' },
        { id: 'a1', text: 'Erkennungsregeln für Identität', eltern: 'a' }, { id: 'a2', text: 'Telemetrie aus der Cloud vollständig', eltern: 'a' },
        { id: 'b1', text: 'Vorab genehmigte Eindämmungsschritte', eltern: 'b' }, { id: 'b2', text: 'Bereitschaft mit Entscheidungsbefugnis', eltern: 'b' },
        { id: 'c1', text: 'Konten automatisch sperren', eltern: 'c', art: 'hinweis' }, { id: 'c2', text: 'Endgeräte automatisch isolieren', eltern: 'c', art: 'hinweis' }] }
    },
    build(g, B) {
      const T = B.T, t = baum(B, 'knoten'); if (!t.ids.length) return B.warnung('Keine Themen.');
      const box = B.box, depth = new Map(), order = [];
      const visit = (id, d) => { depth.set(id, d); order.push(id); t.kids.get(id).forEach((c) => visit(c, d + 1)); };
      t.roots.forEach((r) => visit(r, 0));
      const D0 = GS.max(Array.from(depth.values())) + 1, gapX = 70, cw = (box.w - gapX * (D0 - 1)) / D0;
      const leaves = order.filter((id) => !t.kids.get(id).length);
      const hOf = (id) => GS.knotenMass(B, t.kl[t.idx.get(id)], { w: cw }).h;
      const lh = GS.max(leaves.map(hOf)), gapY = Math.max(10, Math.min(30, (box.h - lh * leaves.length) / Math.max(1, leaves.length - 1)));
      const tot = leaves.length * lh + (leaves.length - 1) * gapY, y0 = box.y + Math.max(0, (box.h - tot) / 2);
      const pos = new Map(); let li = 0;
      const place = (id) => { const ch = t.kids.get(id); if (!ch.length) { pos.set(id, y0 + (li++) * (lh + gapY) + lh / 2); return; } ch.forEach(place); pos.set(id, (pos.get(ch[0]) + pos.get(ch[ch.length - 1])) / 2); };
      t.roots.forEach(place);
      const R = new Map(); order.forEach((id) => { const h = Math.max(hOf(id), Math.min(lh, hOf(id))); R.set(id, { x: box.x + depth.get(id) * (cw + gapX), y: pos.get(id) - h / 2, w: cw, h }); });
      const st = (id) => (B.plan === 'ebene' ? depth.get(id) : 0); if (B.plan === 'ebene') GS.range(D0).forEach((d) => B.schritt(d, B.t('Ebene {n}', { n: d + 1 })));
      order.forEach((id) => {
        const ch = t.kids.get(id); if (!ch.length) return; const p = R.get(id), xm = p.x + p.w + gapX / 2;
        ch.forEach((c, j) => { const q = R.get(c); B.poly({ id: 'ka:' + id + '>' + c, pts: [[p.x + p.w, p.y + p.h / 2], [xm, p.y + p.h / 2], [xm, q.y + q.h / 2], [q.x, q.y + q.h / 2]], stroke: 'lineStrong', sw: 2.5, st: st(c), ord: j, role: 'connector', ef: 'zeichnen', sem: { kind: 'kante', von: id, nach: c } }); });
      });
      order.forEach((id, i) => { const n = t.kl[t.idx.get(id)]; GS.knotenZeichnen(B, Object.assign({}, n, { id, art: n.art || (depth.get(id) === 0 ? 'fokus' : 'standard'), bindText: 'felder.knoten.' + t.idx.get(id) + '.text' }), R.get(id), { st: st(id), ord: i }, {}); });
    }
  });

  /* ================================================================ 30 Schichtenmodell (Tiefenschutz) */
  GS.modul({
    key: 'schichten', gruppe: 'struktur', name: 'Schichtenmodell (Tiefenschutz)', symbol: 'schichten',
    kurz: 'Verschachtelte Schutzschichten um einen Kern, jede mit ihren Maßnahmen.',
    felder: [{ k: 'kern', typ: 'text', label: 'Kern (zu schützen)', std: 'Kundendaten' }, { k: 'kernSymbol', typ: 'symbol', label: 'Symbol des Kerns', std: 'daten' },
      { k: 'schichten', typ: 'liste', label: 'Schichten (von außen nach innen)', sub: [{ k: 'text', typ: 'text', label: 'Schicht' }, { k: 'massnahmen', typ: 'text', label: 'Maßnahmen (; getrennt)' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] }],
    plaene: [['schicht', 'Von außen nach innen'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Fünf unabhängige Schichten schützen die Kundendaten, keine allein muss perfekt sein', untertitel: 'Tiefenschutz für das Kundenportal', quelle: 'Sicherheitsarchitektur, Beispiel',
      felder: { kern: 'Kundendaten', kernSymbol: 'daten', schichten: [
        { text: 'Rand', massnahmen: 'DDoS-Schutz; Web Application Firewall', symbol: 'cloud' }, { text: 'Netz', massnahmen: 'Segmentierung; private Endpunkte', symbol: 'segmentierung' },
        { text: 'Identität', massnahmen: 'Phishing-resistente Anmeldung; bedingter Zugriff', symbol: 'identitaet' }, { text: 'Anwendung', massnahmen: 'Eingabeprüfung; Geheimnisse im Tresor', symbol: 'code' },
        { text: 'Daten', massnahmen: 'Verschlüsselung mit eigenem Schlüssel; Zugriffsprotokoll', symbol: 'gesperrt' }] }
    },
    build(g, B) {
      const T = B.T, sl = B.liste('schichten'); if (!sl.length) return B.warnung('Keine Schichten.');
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = sl.length;
      const lw = Math.min(box.w * 0.52, box.h * 1.6), lx = box.x, ly = box.y, lh = box.h;
      const inset = Math.min((lw * 0.5 - 90) / (n + 0.5), (lh * 0.5 - 50) / (n + 0.5));
      const cols = T.seq.slice(0).concat(T.seq);
      const st = (i) => (B.plan === 'schicht' ? i + 1 : 0);
      const rx0 = box.x + lw + 50, rw = box.w - lw - 50, rh = (box.h - 14 * (n - 1)) / n;
      sl.forEach((s, i) => {
        if (B.plan === 'schicht') { B.schritt(i + 1, s.text); B.hebe(i + 1, ['sch:' + i, 'schk:' + i]); }
        const r = { x: lx + i * inset, y: ly + i * inset, w: lw - 2 * i * inset, h: lh - 2 * i * inset };
        const col = GS.mix(T.c.primary, T.c.bg, 0.92 - i * (0.55 / n));
        B.rect({ id: 'sch:' + i, x: r.x, y: r.y, w: r.w, h: r.h, fill: col, stroke: 'bg', sw: 3, rx: 14, st: st(i), ef: 'wachsen', ori: 'mitte', wvon: 0.9, ord: 0, hgrp: 'sch:' + i, tip: GS.tip(s.text, GS.strs(s.massnahmen)) });
        B.text({ id: 'sch:' + i + ':t', x: r.x + 18, y: r.y + inset * 0.18, w: r.w - 36, h: inset * 0.8, text: (i + 1) + '  ' + (s.text || ''), size: Math.min(lab, inset * 0.55), weight: 700, color: GS.auf(col, T), va: 'middle', st: st(i), dl: 0.2, bind: 'felder.schichten.' + i + '.text', hgrp: 'sch:' + i });
        const ry = box.y + i * (rh + 14);
        GS.karte(B, { id: 'schk:' + i, x: rx0, y: ry, w: rw, h: rh, fill: 'panel3', akzent: col === T.c.bg ? 'primary' : GS.mix(T.c.primary, T.c.bg, 0.6 - i * (0.5 / n)), titel: (i + 1) + '  ' + (s.text || ''), text: GS.strs(s.massnahmen).join('  ·  '), icon: s.symbol, iconLinks: true, iconSize: Math.min(44, rh - 30), titelSize: lab, textSize: sm, st: st(i), ord: 1, pad: 16, titelLines: 1, base: { hgrp: 'schk:' + i } });
      });
      const c = { x: lx + n * inset, y: ly + n * inset, w: lw - 2 * n * inset, h: lh - 2 * n * inset };
      const stK = B.plan === 'schicht' ? n + 1 : 0; if (B.plan === 'schicht') B.schritt(n + 1, B.f('kern', B.t('Kern')));
      B.rect({ id: 'kern', x: c.x, y: c.y, w: c.w, h: c.h, fill: 'primary', rx: 12, st: stK, ef: 'wachsen', wvon: 0.4 });
      const is = Math.min(56, c.h * 0.45);
      B.icon({ id: 'kern:i', x: c.x + c.w / 2 - is / 2, y: c.y + c.h / 2 - is / 2 - lab * 0.6, s: is, ref: B.f('kernSymbol', 'daten'), color: T.c.onPrimary, akzent: T.c.onPrimary, st: stK, dl: 0.2 });
      B.text({ id: 'kern:t', x: c.x + 8, y: c.y + c.h / 2 + is / 2 - lab * 0.4, w: c.w - 16, text: B.f('kern', ''), size: lab, weight: 700, color: T.c.onPrimary, align: 'center', st: stK, dl: 0.25, bind: 'felder.kern' });
    }
  });

  /* ================================================================ 31 Nabe mit Satelliten */
  GS.modul({
    key: 'nabe', gruppe: 'struktur', name: 'Zentrum mit verbundenen Elementen', symbol: 'integration',
    kurz: 'Ein zentrales Element und seine Bausteine ringsum.',
    felder: [{ k: 'zentrum', typ: 'text', label: 'Zentrum', std: 'Zentrum' }, { k: 'zentrumText', typ: 'text', label: 'Zentrum, Beschreibung', std: '' }, { k: 'zentrumSymbol', typ: 'symbol', label: 'Symbol Zentrum', std: 'ziel' },
      { k: 'satelliten', typ: 'liste', label: 'Satelliten', sub: [{ k: 'text', typ: 'text', label: 'Titel' }, { k: 'untertext', typ: 'text', label: 'Beschreibung' }, { k: 'symbol', typ: 'symbol', label: 'Symbol' }] }],
    plaene: [['einzeln', 'Zentrum, dann je Satellit'], ['std', 'Zentrum, dann alle Satelliten'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Das Identitätsmanagement verbindet sechs Sicherheitsdisziplinen', untertitel: 'Identität als neue Sicherheitsgrenze', quelle: 'Sicherheitsstrategie, Beispiel',
      felder: { zentrum: 'Identität', zentrumText: 'Wer oder was darf worauf zugreifen?', zentrumSymbol: 'identitaet', satelliten: [
        { text: 'Anmeldung', untertext: 'phishing-resistent, ohne Passwort', symbol: 'auth' }, { text: 'Berechtigungen', untertext: 'minimal und zeitlich begrenzt', symbol: 'gesperrt' }, { text: 'Privilegierte Zugänge', untertext: 'im Tresor, mit Aufzeichnung', symbol: 'tresor' },
        { text: 'Nicht-menschliche Identitäten', untertext: 'Dienstkonten und Agenten im Inventar', symbol: 'nhi' }, { text: 'Erkennung', untertext: 'Identitätsangriffe im SOC', symbol: 'erkennung' }, { text: 'Rezertifizierung', untertext: 'jährlich, risikobasiert öfter', symbol: 'pruefung' }] }
    },
    build(g, B) {
      const T = B.T, sl = B.liste('satelliten'), box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = Math.max(1, sl.length);
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2, rc = Math.min(box.h * 0.2, 150);
      const cw = Math.min(330, box.w / 3.6), chs = sl.map((s) => GS.karteH(B, { w: cw, titel: s.text, text: s.untertext, icon: s.symbol, iconLinks: true, iconSize: 40, titelSize: lab, textSize: sm, pad: 16 }));
      const ch = GS.max(chs.concat([80]));
      const links = Math.ceil(n / 2), seiten = [sl.slice(0, links).map((s, i) => [s, i]), sl.slice(links).map((s, i) => [s, links + i])];
      const reihen = Math.max(1, links), gapY = Math.min(36, Math.max(10, (box.h - reihen * ch) / Math.max(1, reihen))), totH = reihen * ch + (reihen - 1) * gapY;
      const busAb = Math.max(46, Math.min(90, (box.w / 2 - rc - cw - 20) / 2));
      B.circle({ id: 'zentrum', cx, cy, r: rc, fill: 'primary', st: 0, ef: 'wachsen', wvon: 0.3, tip: GS.tip(B.f('zentrum'), [B.f('zentrumText', '')]) });
      const is = rc * 0.5; B.icon({ id: 'zentrum:i', x: cx - is / 2, y: cy - rc * 0.62, s: is, ref: B.f('zentrumSymbol', 'ziel'), color: T.c.onPrimary, akzent: T.c.onPrimary, st: 0, dl: 0.2 });
      B.text({ id: 'zentrum:t', x: cx - rc * 0.85, y: cy - rc * 0.05, w: rc * 1.7, text: B.f('zentrum', ''), size: lab, weight: 700, color: T.c.onPrimary, align: 'center', st: 0, dl: 0.25, maxLines: 2, bind: 'felder.zentrum' });
      if (B.f('zentrumText')) B.text({ id: 'zentrum:u', x: cx - rc * 0.8, y: cy + rc * 0.32, w: rc * 1.6, h: rc * 0.55, text: B.f('zentrumText'), size: sm, color: T.c.onPrimary, align: 'center', st: 0, dl: 0.3, bind: 'felder.zentrumText' });
      const stVon = (i) => (B.plan === 'einzeln' ? i + 1 : B.plan === 'std' ? 1 : 0);
      if (B.plan === 'std') B.schritt(1, B.t('Bausteine'));
      seiten.forEach((liste, sIdx) => {
        if (!liste.length) return;
        const re = sIdx === 1, sg = re ? 1 : -1;
        const kx = re ? box.x + box.w - cw : box.x, busX = re ? kx - busAb : kx + cw + busAb;
        const hRow = liste.length * ch + (liste.length - 1) * gapY, y0 = cy - hRow / 2;
        const mids = liste.map((_, j) => y0 + j * (ch + gapY) + ch / 2);
        const stBus = Math.min.apply(null, liste.map(([, i]) => stVon(i)));
        const yTop = Math.min(mids[0], cy), yBot = Math.max(mids[mids.length - 1], cy);
        if (yBot - yTop > 1) B.line({ id: 'bus:' + sIdx, x1: busX, y1: yTop, x2: busX, y2: yBot, stroke: 'lineStrong', sw: 2.5, st: stBus, ord: -1, ef: 'zeichnen', role: 'connector' });
        B.line({ id: 'bus:' + sIdx + ':z', x1: busX, y1: cy, x2: cx + sg * rc, y2: cy, stroke: 'lineStrong', sw: 2.5, st: stBus, ord: -0.5, ef: 'zeichnen', role: 'connector', arrow: null });
        liste.forEach(([s, i], j) => {
          const st = stVon(i); if (B.plan === 'einzeln') B.schritt(i + 1, s.text);
          const my = mids[j];
          B.line({ id: 'sp:' + i, x1: re ? kx : kx + cw, y1: my, x2: busX, y2: my, stroke: 'lineStrong', sw: 2.5, st, ord: i, ef: 'zeichnen', role: 'connector' });
          GS.karte(B, { id: 'sat:' + i, x: kx, y: my - ch / 2, w: cw, h: ch, fill: 'panel2', titel: s.text, text: s.untertext, icon: s.symbol, iconLinks: true, iconSize: 40, titelSize: lab, textSize: sm, pad: 16, st, ord: i + 0.5, bindTitel: 'felder.satelliten.' + i + '.text', bindText: 'felder.satelliten.' + i + '.untertext' });
        });
      });
      if (totH > box.h) B.warnung('Viele Satelliten: Karten werden eng.');
    }
  });

  /* ================================================================ 32 Vier-Felder-Matrix */
  GS.modul({
    key: 'matrix', gruppe: 'entscheidung', name: 'Vier-Felder-Matrix mit Positionen', symbol: 'abwaegung',
    kurz: 'Zwei Achsen, vier Felder, Elemente darin positioniert; mit Zeitregler wandern sie.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'x', label: 'X (0 bis 100)', typ: 'zahl' }, { k: 'y', label: 'Y (0 bis 100)', typ: 'zahl' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }], pflicht: ['x', 'y'] },
    felder: [{ k: 'xAchse', typ: 'text', label: 'X-Achse', std: 'Aufwand' }, { k: 'xNiedrig', typ: 'text', label: 'X niedrig', std: 'niedrig' }, { k: 'xHoch', typ: 'text', label: 'X hoch', std: 'hoch' },
      { k: 'yAchse', typ: 'text', label: 'Y-Achse', std: 'Wirkung' }, { k: 'yNiedrig', typ: 'text', label: 'Y niedrig', std: 'niedrig' }, { k: 'yHoch', typ: 'text', label: 'Y hoch', std: 'hoch' },
      { k: 'felder', typ: 'liste', label: 'Felder (oben links, oben rechts, unten links, unten rechts)', sub: [{ k: 'titel', typ: 'text', label: 'Titel' }, { k: 'text', typ: 'text', label: 'Beschreibung' }] }, { k: 'fokus', typ: 'zahl', label: 'Hervorgehobenes Feld (1 bis 4)', std: 2 }],
    plaene: [['std', 'Felder, dann Elemente'], ['einzeln', 'Felder, dann je Element'], ['alles', 'Alles auf einmal']],
    perioden: true, filter: 'gruppe',
    beispiel: {
      titel: 'Vier Maßnahmen bringen viel Wirkung bei geringem Aufwand und gehören in das erste Halbjahr', untertitel: 'Maßnahmen des Sicherheitsprogramms nach Aufwand und Risikominderung', quelle: 'Programmplanung, Beispieldaten',
      felder: { xAchse: 'Aufwand', yAchse: 'Risikominderung', fokus: 1, felder: [{ titel: 'Sofort umsetzen', text: 'hohe Wirkung, geringer Aufwand' }, { titel: 'Planen', text: 'hohe Wirkung, hoher Aufwand' }, { titel: 'Nebenbei', text: 'geringe Wirkung, geringer Aufwand' }, { titel: 'Hinterfragen', text: 'geringe Wirkung, hoher Aufwand' }] },
      daten: { spalten: [{ k: 'name', label: 'Maßnahme', typ: 'text' }, { k: 'x', label: 'Aufwand', typ: 'zahl' }, { k: 'y', label: 'Wirkung', typ: 'zahl' }, { k: 'gruppe', label: 'Bereich', typ: 'text' }],
        zeilen: [['MFA für Admins', 18, 86, 'Identität'], ['Makros sperren', 12, 64, 'Endgeräte'], ['Notfallkonten prüfen', 22, 58, 'Identität'], ['Backup-Isolation', 38, 78, 'Resilienz'], ['Zero-Trust-Netz', 82, 81, 'Netz'], ['SIEM-Neuaufbau', 88, 62, 'Erkennung'], ['Bildschirmschoner', 8, 12, 'Endgeräte'], ['Eigenes Krypto-Verfahren', 72, 18, 'Daten']] }
    },
    build(g, B) {
      const T = B.T, rows = B.zeilen(), box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const all = B.zeilen({ alle: true, ungefiltert: true }); const grp = Array.from(new Set(all.map((r) => String(r.gruppe || '')))).filter(Boolean);
      if (grp.length > 1) B.legende(grp.map((gname, i) => ({ name: gname, color: B.ser(i), marker: 'kreis', grp: gname })), { rechts: true });
      const bx = B.box, ax = GS.clamp(Math.max(GS.textW(B.f('yAchse', ''), sm, 700, T), GS.textW(B.f('yHoch', ''), sm, 400, T), GS.textW(B.f('yNiedrig', ''), sm, 400, T)) + 30, 60, 220), ay = sm * 3;
      const x0 = bx.x + ax, y0 = bx.y, w = bx.w - ax, h = bx.h - ay;
      GS.D.meldeSkala(B, rows, ['x', 'y'], 0, 100);
      const fl = B.liste('felder'), fok = B.fn('fokus', 0) - 1;
      const Q = [[0, 0], [1, 0], [0, 1], [1, 1]];
      Q.forEach((q, i) => {
        const f = fl[i] || {}, x = x0 + q[0] * w / 2, y = y0 + q[1] * h / 2, focus = i === fok;
        B.rect({ id: 'q:' + i, x: x + 3, y: y + 3, w: w / 2 - 6, h: h / 2 - 6, fill: focus ? T.c.panel2 : T.c.panel3, stroke: focus ? 'primary' : null, sw: focus ? 3 : 0, rx: 6, st: 0, ord: i, dim: false });
        if (f.titel) B.text({ id: 'q:' + i + ':t', x: x + 22, y: y + 18, w: w / 2 - 44, text: f.titel, size: lab, weight: 700, color: focus ? 'title' : 'muted', st: 0, ord: i, dim: false, bind: 'felder.felder.' + i + '.titel' });
        if (f.text) B.text({ id: 'q:' + i + ':x', x: x + 22, y: y + 18 + lab * 1.3, w: w / 2 - 44, text: f.text, size: sm, color: 'muted', st: 0, ord: i, dim: false, bind: 'felder.felder.' + i + '.text' });
      });
      B.line({ id: 'ax', x1: x0, y1: y0 + h + 10, x2: x0 + w, y2: y0 + h + 10, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, role: 'achse' });
      B.line({ id: 'ay', x1: x0 - 10, y1: y0 + h, x2: x0 - 10, y2: y0, stroke: 'achse', sw: 2, arrow: 'end', st: 0, dim: false, role: 'achse' });
      B.text({ id: 'ax:t', x: x0 + w / 2, y: y0 + h + 20, anchor: 'middle', text: B.f('xAchse', ''), size: lab, weight: 700, color: 'muted', st: 0, dim: false, bind: 'felder.xAchse' });
      B.text({ id: 'ax:n', x: x0, y: y0 + h + 20, text: B.f('xNiedrig', ''), size: sm, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ax:h', x: x0 + w, y: y0 + h + 20, anchor: 'end', text: B.f('xHoch', ''), size: sm, color: 'muted', st: 0, dim: false });
      B.text({ id: 'ay:t', x: bx.x, y: y0 + h / 2 - lab, w: ax - 18, text: B.f('yAchse', ''), size: sm, weight: 700, color: 'muted', align: 'right', st: 0, dim: false, bind: 'felder.yAchse' });
      B.text({ id: 'ay:h', x: bx.x, y: y0, w: ax - 18, text: B.f('yHoch', ''), size: sm, color: 'muted', align: 'right', st: 0, dim: false });
      B.text({ id: 'ay:n', x: bx.x, y: y0 + h - sm * 1.3, w: ax - 18, text: B.f('yNiedrig', ''), size: sm, color: 'muted', align: 'right', st: 0, dim: false });
      const placed = [];
      rows.forEach((r, i) => {
        const gname = String(r.gruppe || ''), col = grp.length ? B.ser(grp.indexOf(gname)) : T.c.primary;
        const px = x0 + GS.clamp(GS.num(r.x), 0, 100) / 100 * w, py = y0 + h - GS.clamp(GS.num(r.y), 0, 100) / 100 * h;
        const st = B.plan === 'einzeln' ? i + 1 : B.plan === 'std' ? 1 : 0; if (B.plan === 'einzeln') B.schritt(i + 1, r.name); if (B.plan === 'std') B.schritt(1, B.t('Positionen'));
        const tip = GS.tip(r.name, [B.f('xAchse', 'X') + ': ' + GS.fmt(GS.num(r.x)), B.f('yAchse', 'Y') + ': ' + GS.fmt(GS.num(r.y)), gname || null]);
        B.circle({ id: 'p:' + r.name, cx: px, cy: py, r: 13, fill: col, stroke: 'bg', sw: 3, st, ord: i, grp: gname, kat: gname, filt: gname ? { feld: 'gruppe', wert: gname } : null, ef: 'wachsen', wvon: 0, tip, bind: GS.D.cellBind(r, B, 'name') });
        const tw = GS.textW(r.name, lab, 400, T); let lx = px + 20; if (lx + tw > x0 + w - 6) lx = px - 20 - tw;
        let ly = py - lab * 0.62; const bb = () => ({ x: lx, y: ly, w: tw, h: lab * 1.2 });
        let tries = 0; while (placed.some((p) => { const b2 = bb(); return !(b2.x > p.x + p.w || b2.x + b2.w < p.x || b2.y > p.y + p.h || b2.y + b2.h < p.y); }) && tries < 6) { ly += lab * 1.2 * (tries % 2 ? -(tries + 1) : (tries + 1)); tries++; }
        placed.push(bb());
        B.text({ id: 'p:' + r.name + ':t', x: lx, y: ly, text: r.name, size: lab, st, ord: i, grp: gname, dl: 0.2 });
      });
    }
  });

  /* ================================================================ 33 Liefer- und Dienstleisterkette */
  GS.modul({
    key: 'lieferkette', gruppe: 'struktur', name: 'Liefer- und Dienstleisterkette', symbol: 'lieferkette',
    kurz: 'Dienstleister und Unterauftragnehmer in Ebenen; Konzentrationen und kritische Glieder werden sichtbar.',
    felder: [{ k: 'ebenen', typ: 'strs', label: 'Ebenen (; getrennt)', std: 'Unternehmen;Dienstleister;Unterauftragnehmer;Infrastruktur' },
      { k: 'knoten', typ: 'liste', label: 'Glieder', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'untertext', typ: 'text', label: 'Funktion' }, { k: 'ebene', typ: 'zahl', label: 'Ebene (1 bis n)', grenze: [0, 50] }, { k: 'kritisch', typ: 'bool', label: 'Kritisch' }] },
      { k: 'kanten', typ: 'liste', label: 'Beziehungen', sub: [{ k: 'von', typ: 'text', label: 'Auftraggeber' }, { k: 'nach', typ: 'text', label: 'Auftragnehmer' }] }],
    plaene: [['ebene', 'Ebene für Ebene'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Drei kritische Dienstleistungen hängen am selben Rechenzentrumsbetreiber', untertitel: 'IT-Dienstleisterkette für kritische und wichtige Funktionen', quelle: 'Informationsregister, Beispieldaten',
      felder: { knoten: [
        { id: 'u', text: 'Unternehmen', ebene: 1 },
        { id: 'd1', text: 'Lagerverwaltungssoftware', untertext: 'Kernsystem als Dienst', ebene: 2, kritisch: true }, { id: 'd2', text: 'Cloud-Anbieter', untertext: 'Plattform', ebene: 2, kritisch: true }, { id: 'd3', text: 'Zahlungsdienst', untertext: 'Zahlungsabwicklung', ebene: 2, kritisch: true }, { id: 'd4', text: 'Personalabrechnung', untertext: 'Lohn und Gehalt', ebene: 2 },
        { id: 's1', text: 'Rechenzentrum Nord', untertext: 'Betreiber', ebene: 3 }, { id: 's2', text: 'Monitoring-Dienst', untertext: 'Betriebsüberwachung', ebene: 3 }, { id: 's3', text: 'Druckdienst', ebene: 3 },
        { id: 'i1', text: 'Stromnetz Region', ebene: 4 }, { id: 'i2', text: 'Glasfaser-Anbieter', ebene: 4 }],
        kanten: [['u', 'd1'], ['u', 'd2'], ['u', 'd3'], ['u', 'd4'], ['d1', 's1'], ['d3', 's1'], ['d2', 's1'], ['d1', 's2'], ['d4', 's3'], ['s1', 'i1'], ['s1', 'i2']].map((x) => ({ von: x[0], nach: x[1] })) }
    },
    build(g, B) {
      const T = B.T, kl = B.liste('knoten'), ids = GS.listeIds(kl, 'k'); if (!kl.length) return B.warnung('Keine Glieder.');
      const ebenen = GS.strs(B.f('ebenen', '')), box = B.box, lab = B.fs('label'), sm = B.fs('klein');
      const ka = B.liste('kanten').map((k) => ({ von: String(k.von), nach: String(k.nach) })).filter((k) => ids.includes(k.von) && ids.includes(k.nach));
      const ev = kl.map((k) => Math.max(1, Math.round(GS.num(k.ebene) || 1)));
      const nE = Math.max(GS.max(ev), ebenen.length), headH = lab * 1.8, gapX = 90, cw = (box.w - gapX * (nE - 1)) / nE, nw = Math.min(cw, 300);
      const inc = new Map(ids.map((id) => [id, 0])); ka.forEach((k) => inc.set(k.nach, inc.get(k.nach) + 1));
      const order = []; GS.range(nE).forEach((e) => {
        let col = ids.map((id, i) => [id, i]).filter(([, i]) => ev[i] === e + 1);
        if (e > 0) { const prev = order[e - 1].map((x) => x[0]); col.sort((a, b) => { const bc = (id) => { const ps = ka.filter((k) => k.nach === id).map((k) => prev.indexOf(k.von)).filter((x) => x >= 0); return ps.length ? GS.sum(ps) / ps.length : 99; }; return bc(a[0]) - bc(b[0]); }); }
        order.push(col);
      });
      const R = new Map();
      order.forEach((col, e) => {
        const x = box.x + e * (cw + gapX) + (cw - nw) / 2;
        const hs = col.map(([id, i]) => GS.knotenMass(B, kl[i], { w: nw }).h), tot = GS.sum(hs) + 24 * (col.length - 1);
        let y = box.y + headH + Math.max(0, (box.h - headH - tot) / 2);
        col.forEach(([id], q) => { R.set(id, { x, y, w: nw, h: hs[q] }); y += hs[q] + 24; });
      });
      const st = (e) => (B.plan === 'ebene' ? e : 0);
      GS.range(nE).forEach((e) => { if (B.plan === 'ebene') B.schritt(e, ebenen[e] || B.t('Ebene {n}', { n: e + 1 })); B.text({ id: 'eb:' + e, x: box.x + e * (cw + gapX), y: box.y, w: cw, text: ebenen[e] || B.t('Ebene {n}', { n: e + 1 }), size: lab, weight: 700, color: 'muted', align: 'center', st: st(e), dim: false }); });
      ka.forEach((k, i) => { const a = R.get(k.von), b = R.get(k.nach); if (!a || !b) return; const e = ev[ids.indexOf(k.nach)] - 1;
        GS.kanteZeichnen(B, { id: k.von + '>' + k.nach, von: k.von, nach: k.nach }, { pts: GS.route(a, b, { mode: 'h', mx: a.x + a.w + gapX / 2 }) }, { st: st(e), ord: i }, {}); });
      kl.forEach((k, i) => {
        const id = ids[i], r = R.get(id); if (!r) return;
        const krit = GS.D ? (k.kritisch === true || k.kritisch === 'true' || k.kritisch === 'ja') : false;
        GS.knotenZeichnen(B, Object.assign({}, k, { id, symbol: null, art: krit ? 'kritisch' : (ev[i] === 1 ? 'fokus' : 'standard'), bindText: 'felder.knoten.' + i + '.text', tip: GS.tip(k.text, [k.untertext, krit ? B.t('kritische oder wichtige Funktion') : null, inc.get(id) > 1 ? B.t('Konzentration: {n} Auftraggeber', { n: inc.get(id) }) : null]) }), r, { st: st(ev[i] - 1), ord: i }, {});
        if (inc.get(id) > 1) GS.badge(B, { id: 'konz:' + id, cx: r.x + r.w - 6, cy: r.y + 4, r: 20, fill: 'grenze', text: String(inc.get(id)), size: sm, base: { st: st(ev[i] - 1), dl: 0.4, tip: GS.tip(B.t('Konzentration'), [B.t('{n} Auftraggeber hängen an {t}', { n: inc.get(id), t: k.text })]) } });
      });
    }
  });

  /* ================================================================ 34 Angriffs- und Rechtepfade */
  GS.modul({
    key: 'angriffspfad', gruppe: 'ablauf', name: 'Angriffs- und Rechtepfade', symbol: 'akteur',
    kurz: 'Wege vom Einstieg zum Kronjuwel über Identitäten und Systeme; der kritische Pfad läuft sichtbar ab.',
    felder: [{ k: 'knoten', typ: 'liste', label: 'Stationen', sub: [{ k: 'id', typ: 'text', label: 'Kennung' }, { k: 'text', typ: 'text', label: 'Bezeichnung' }, { k: 'untertext', typ: 'text', label: 'Beschreibung' }, { k: 'art', typ: 'auswahl', label: 'Art', opt: [['einstieg', 'Einstieg'], ['identitaet', 'Identität'], ['system', 'System'], ['ziel', 'Ziel']] }] },
      { k: 'kanten', typ: 'liste', label: 'Schritte des Angreifers', sub: [{ k: 'von', typ: 'text', label: 'Von' }, { k: 'nach', typ: 'text', label: 'Nach' }, { k: 'text', typ: 'text', label: 'Technik' }] },
      { k: 'pfad', typ: 'strs', label: 'Kritischer Pfad (Kennungen ; getrennt)', std: '' }],
    plaene: [['pfad', 'Pfad Schritt für Schritt'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Ein einziges Dienstkonto mit Domänenrechten öffnet den Weg vom Phishing-Opfer zur Datenbank', untertitel: 'Angriffspfade aus der Identitätsanalyse, kritischer Pfad hervorgehoben', quelle: 'Rechteanalyse, Beispiel',
      felder: { knoten: [
        { id: 'mail', text: 'Phishing-E-Mail', untertext: 'Einstieg', art: 'einstieg' }, { id: 'pc', text: 'Arbeitsplatz Vertrieb', art: 'system' }, { id: 'user', text: 'Konto Vertrieb', art: 'identitaet' },
        { id: 'helpdesk', text: 'Helpdesk-Konto', art: 'identitaet' }, { id: 'svc', text: 'Dienstkonto Backup', untertext: 'Domänen-Admin', art: 'identitaet' }, { id: 'srv', text: 'Backup-Server', art: 'system' }, { id: 'db', text: 'Kundendatenbank', untertext: 'Kronjuwel', art: 'ziel' }],
        kanten: [{ von: 'mail', nach: 'pc', text: 'Makro ausführen' }, { von: 'pc', nach: 'user', text: 'Sitzungs-Token stehlen' }, { von: 'user', nach: 'helpdesk', text: 'Passwort zurücksetzen lassen' }, { von: 'pc', nach: 'svc', text: 'Kennwort im Skript' }, { von: 'svc', nach: 'srv', text: 'Anmeldung' }, { von: 'helpdesk', nach: 'srv', text: 'Fernwartung' }, { von: 'srv', nach: 'db', text: 'Sicherung auslesen' }],
        pfad: 'mail;pc;svc;srv;db' }
    },
    async build(g, B) {
      const T = B.T, kl = B.liste('knoten'), ids = GS.listeIds(kl, 'k'); if (!kl.length) return B.warnung('Keine Stationen.');
      const ka = B.liste('kanten').map((k, i) => ({ id: 'a' + i, i, von: String(k.von), nach: String(k.nach), text: k.text || '' })).filter((k) => ids.includes(k.von) && ids.includes(k.nach));
      const pfad = GS.strs(B.f('pfad', '')).filter((p) => ids.includes(p));
      const sym = { einstieg: 'akteur', identitaet: 'identitaet', system: 'server', ziel: 'daten' };
      const nodes = kl.map((k, i) => ({ id: ids[i], text: k.text, untertext: k.untertext, symbol: k.symbol || sym[k.art] || 'server', art: k.art === 'ziel' ? 'kritisch' : k.art === 'einstieg' ? 'hinweis' : 'standard', i }));
      const box = B.box;
      const lay = await GS.graphLayoutPasst({ richtung: 'RIGHT', abstand: 46, ebenenAbstand: 110, knoten: nodes.map((n) => Object.assign({ id: n.id }, GS.knotenMass(B, n, { w: GS.clamp(GS.textW(n.text || '', B.fs('label'), 700, T) + 100, 190, 260), iconSize: 36 }))), kanten: ka.map((k) => ({ id: k.id, von: k.von, nach: k.nach, label: GS.kantenLabel(B, k.text, 180) })), gruppen: [] }, box, {});
      const L = GS.einpassen(lay, box); const i0 = B.root.els.length;
      const onPath = (k) => { const i = pfad.indexOf(k.von); return i >= 0 && pfad[i + 1] === k.nach; };
      const plan = B.plan;
      ka.forEach((k, i) => GS.kanteZeichnen(B, Object.assign({}, k, { bindText: 'felder.kanten.' + k.i + '.text' }), L.edges.get(k.id), { st: 0, ord: 10 + i, dim: true }, {}));
      nodes.forEach((n) => GS.knotenZeichnen(B, n, L.nodes.get(n.id), { st: 0, ord: n.i }, { iconSize: 36 }));
      const pk = ka.filter(onPath).sort((a, b) => pfad.indexOf(a.von) - pfad.indexOf(b.von));
      let all = [];
      pk.forEach((k, j) => {
        const e = L.edges.get(k.id); if (!e) return; all = all.concat(all.length ? e.pts.slice(1) : e.pts);
        const st = plan === 'pfad' ? j + 1 : 0; if (plan === 'pfad') { B.schritt(j + 1, k.text || B.t('Schritt {n}', { n: j + 1 })); B.hebe(j + 1, ['krit:' + k.id, 'kn:' + k.von, 'kn:' + k.nach, 'ka:' + k.id]); }
        B.poly({ id: 'krit:' + k.id, pts: e.pts, stroke: 'grenze', sw: 6, arrow: 'end', st, ord: 30, ef: 'zeichnen', role: 'connector', cap: 'round', tip: GS.tip(k.text, [B.t('kritischer Pfad')]) });
      });
      if (all.length > 1) {
        const stE = plan === 'pfad' ? pk.length + 1 : 0; if (plan === 'pfad') B.schritt(stE, B.t('Gesamter Pfad'));
        B.circle({ id: 'angreifer', cx: all[0][0], cy: all[0][1], r: 15, fill: 'grenze', stroke: 'bg', sw: 4, st: stE, ord: 40, ef: 'pfad', pfad: all, dim: false });
      }
      GS.einpassenEls(B, i0, box);
    }
  });

  /* ================================================================ 35 Fähigkeitslandkarte */
  GS.modul({
    key: 'faehigkeiten', gruppe: 'struktur', name: 'Fähigkeitslandkarte', symbol: 'plattform',
    kurz: 'Fähigkeiten je Bereich, eingefärbt nach Reifegrad.',
    felder: [{ k: 'bereiche', typ: 'liste', label: 'Bereiche', sub: [{ k: 'text', typ: 'text', label: 'Bereich' }, { k: 'faehigkeiten', typ: 'area', label: 'Fähigkeiten (je Zeile „Name: Reifegrad 0 bis 5“)' }] }, { k: 'skalaText', typ: 'text', label: 'Bezeichnung der Skala', std: 'Reifegrad' }],
    plaene: [['bereich', 'Bereich für Bereich'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Die Schwächen liegen in der Wiederherstellung, nicht in der Prävention', untertitel: 'Sicherheitsfähigkeiten nach Bereich und Reifegrad (0 bis 5)', quelle: 'Reifegradbewertung 2026, Beispiel',
      felder: { bereiche: [
        { text: 'Steuern', faehigkeiten: 'Richtlinien: 4\nRisikomanagement: 3\nDienstleistersteuerung: 2' },
        { text: 'Schützen', faehigkeiten: 'Identität und Zugriff: 4\nDatenschutz: 3\nHärtung: 4\nSichere Entwicklung: 3' },
        { text: 'Erkennen', faehigkeiten: 'Protokollierung: 3\nErkennungsregeln: 2\nBedrohungsjagd: 1' },
        { text: 'Reagieren', faehigkeiten: 'Vorfallbehandlung: 3\nKommunikation: 3\nForensik: 2' },
        { text: 'Wiederherstellen', faehigkeiten: 'Datensicherung: 2\nWiederanlaufpläne: 1\nWiederanlauftests: 1' }] }
    },
    build(g, B) {
      const T = B.T, bl = B.liste('bereiche'); if (!bl.length) return B.warnung('Keine Bereiche.');
      const pal = [T.c.neg, GS.mix(T.c.neg, T.c.bg, 0.45), T.dark ? T.c.panel2 : T.grau.g150, T.seq[2], T.seq[3], T.seq[4]];
      const lbl = ['0 nicht vorhanden', '1 initial', '2 wiederholbar', '3 definiert', '4 gesteuert', '5 optimiert'].map((l) => B.t(l));
      B.legende(lbl.map((l, i) => ({ name: l, color: pal[i], stroke: i === 2 ? T.c.line : null })), { rechts: false });
      const box = B.box, lab = B.fs('label'), sm = B.fs('klein'), n = bl.length, gap = 24, cw = (box.w - gap * (n - 1)) / n;
      const parsed = bl.map((b) => String(b.faehigkeiten || '').split('\n').map((z) => { const m = /^(.*?)(?::\s*([0-5](?:[.,]\d)?))?\s*$/.exec(z.trim()); return m && m[1] ? { name: m[1].trim(), r: m[2] != null ? GS.num(m[2]) : null } : null; }).filter(Boolean));
      const maxN = GS.max(parsed.map((p) => p.length)) || 1, headH = lab * 2.4, ch = Math.min(110, (box.h - headH - 12 * (maxN - 1)) / maxN);
      bl.forEach((b, i) => {
        const x = box.x + i * (cw + gap), st = B.plan === 'bereich' ? i + 1 : 0; if (B.plan === 'bereich') B.schritt(i + 1, b.text);
        B.rect({ id: 'fb:' + i, x, y: box.y, w: cw, h: headH - 10, fill: 'primary', rx: 4, st, ord: 0 });
        B.text({ id: 'fb:' + i + ':t', x: x + 12, y: box.y, w: cw - 24, h: headH - 10, text: b.text || '', size: lab, weight: 700, color: T.c.onPrimary, va: 'middle', align: 'center', st, ord: 0, bind: 'felder.bereiche.' + i + '.text' });
        parsed[i].forEach((f, j) => {
          const y = box.y + headH + j * (ch + 12), lv = f.r == null ? 2 : GS.clamp(Math.round(f.r), 0, 5), col = pal[lv];
          const tip = GS.tip(f.name, [B.f('skalaText', B.t('Reifegrad')) + ': ' + (f.r == null ? B.t('ohne Angabe') : GS.fmt(f.r, 1)), lbl[lv].replace(/^\d /, '')]);
          B.rect({ id: 'fz:' + i + ':' + j, x, y, w: cw, h: ch, fill: col, stroke: lv === 2 ? 'line' : null, sw: lv === 2 ? 2 : 0, rx: 4, st, ord: 1 + j, ef: 'gleiten', tip, kat: b.text });
          B.text({ id: 'fz:' + i + ':' + j + ':t', x: x + 14, y: y + 6, w: cw - 28 - 36, h: ch - 12, text: f.name, size: sm, weight: 700, color: GS.auf(col, T), va: 'middle', st, ord: 1 + j, ef: 'gleiten', tip });
          if (f.r != null) B.text({ id: 'fz:' + i + ':' + j + ':r', x: x + cw - 46, y, w: 34, h: ch, text: GS.fmt(f.r, f.r % 1 ? 1 : 0), size: lab, weight: 700, color: GS.auf(col, T), va: 'middle', align: 'right', st, ord: 1 + j, ef: 'gleiten' });
        });
      });
    }
  });
})();
