/* vizfoo · Annahme fremder Änderungen
   Prüft Pakete und ganze Stände, bevor sie in das gemeinsame Projekt gelangen. Die Prüfung ist absichtlich grob: Sie gehört zur Nummer des
   Regelwerks und muss in jeder Fassung gleich entscheiden, sonst laufen die Stände auseinander. Was je Fassung verschieden sein darf
   (Wertebereiche einzelner Formen), begrenzt erst der Zeichenschutz vor dem Zeichnen.
   Rückgabe: null = angenommen, sonst ein kurzer Grund. */
'use strict';

(() => {
  const VERBOTEN = new Set(['__proto__', 'constructor', 'prototype']);
  const GRENZE = { ops: 20000, tiefe: 24, text: 400000, knoten: 600000, pfad: 24, name: 300, schluessel: 20000 };
  const istO = (x) => x !== null && typeof x === 'object';
  const hat = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const FARBTEILE = new Set(['c', 'series', 'seq', 'seq2', 'div', 'risk', 'status', 'grau']);
  const TEXTE = new Set(['titel', 'untertitel', 'quelle', 'fussnote', 'alt']);
  const OBJEKTE = new Set(['felder', 'anpassungen', 'anim', 'interaktion', 'daten']);
  const LISTEN = new Set(['extras', 'schritte', 'teile']);
  const PFLICHT = new Set(['id', 'modul', 'felder', 'anpassungen', 'extras', 'schritte']);

  /* verpackte Werte ({$l}, {$o}) durchsichtig lesen */
  const auf = (x) => (istO(x) && Array.isArray(x.$l) ? x.$l : istO(x) && istO(x.$o) ? x.$o : x);
  /* Aufbau beliebiger Werte: nur JSON, begrenzte Tiefe und Menge, keine gefährlichen Namen */
  const wert = (x, zaehler, tiefe) => {
    if (++zaehler.n > GRENZE.knoten) return 'zu viele Angaben';
    if (x === null || x === undefined || typeof x === 'boolean') return null;
    if (typeof x === 'number') return Number.isFinite(x) ? null : 'keine Zahl';
    if (typeof x === 'string') return x.length > GRENZE.text ? 'Text zu lang' : null;
    if (typeof x !== 'object') return 'unzulässige Art';
    if (tiefe > GRENZE.tiefe) return 'zu tief verschachtelt';
    if (Array.isArray(x)) { for (const y of x) { const g = wert(y, zaehler, tiefe + 1); if (g) return g; } return null; }
    for (const k of Object.keys(x)) {
      if (VERBOTEN.has(k) || k.length > GRENZE.schluessel) return 'unzulässiger Name';
      const g = wert(x[k], zaehler, tiefe + 1); if (g) return g;
    }
    return null;
  };
  const farbe = (x) => {
    x = auf(x);
    if (istO(x)) { for (const k of Object.keys(x)) { const g = farbe(x[k]); if (g) return g; } return null; }
    return x === undefined || x === null || /^#[0-9a-f]{3,8}$/i.test(String(x)) ? null : 'keine Farbe';
  };
  const design = (d) => {
    d = auf(d); if (!istO(d) || Array.isArray(d) || typeof d.id !== 'string') return 'Design unvollständig';
    const th = auf(d.theme); if (!istO(th) || !istO(auf(th.c)) || !Array.isArray(auf(th.series))) return 'Design unvollständig';
    for (const k of Object.keys(th)) if (FARBTEILE.has(k)) { const g = farbe(th[k]); if (g) return g; }
    return null;
  };
  const tabelle = (d) => {
    d = auf(d); if (d === undefined || d === null) return null;
    if (!istO(d) || Array.isArray(d)) return 'Tabelle unvollständig';
    const sp = auf(d.spalten), z = auf(d.zeilen);
    if (sp !== undefined && !(Array.isArray(sp) && sp.every((x) => istO(auf(x)) && !Array.isArray(auf(x))))) return 'Spalten unvollständig';
    if (z !== undefined && !(Array.isArray(z) && z.every((x) => Array.isArray(auf(x))))) return 'Zeilen unvollständig';
    return null;
  };
  /* Feld k einer Grafik: stimmt die Art? */
  const feld = (k, v) => {
    v = auf(v);
    if (v === undefined || v === null) return PFLICHT.has(k) ? 'Pflichtangabe fehlt' : null;
    if (k === 'id') return typeof v === 'string' && v && v.length <= GRENZE.name && !VERBOTEN.has(v) ? null : 'Kennung unzulässig';
    if (k === 'modul') return typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v) && !VERBOTEN.has(v) ? null : 'Form unzulässig';
    if (TEXTE.has(k)) return typeof v === 'string' || typeof v === 'number' ? null : 'kein Text';
    if (k === 'daten') return tabelle(v);
    if (k === 'teile') return Array.isArray(v) ? v.reduce((g, x) => g || grafik(x), null) : 'keine Liste';
    if (OBJEKTE.has(k)) return istO(v) && !Array.isArray(v) ? null : 'Angaben unvollständig';
    if (LISTEN.has(k)) return Array.isArray(v) && v.every((x) => istO(auf(x)) && !Array.isArray(auf(x))) ? null : 'keine Liste';
    return null;
  };
  const grafik = (g) => {
    g = auf(g); if (!istO(g) || Array.isArray(g)) return 'Grafik unvollständig';
    for (const k of PFLICHT) if (!hat(g, k)) { if (k === 'id' || k === 'modul') return 'Grafik unvollständig'; }
    for (const k of Object.keys(g)) { if (g[k] === undefined) continue; const f = feld(k, g[k]); if (f) return f; }
    return null;
  };
  /* Tiefe des Pfads, an der eine Grafik oder ein Teil steht; danach folgt deren Feld */
  const grafikTiefe = (p) => (p[0] !== 'grafiken' ? -1 : p[2] === 'teile' && p.length > 3 ? 3 : p.length > 1 ? 1 : -1);

  const eine = (op, z) => {
    if (!Array.isArray(op) || typeof op[0] !== 'string' || op.length > 9) return 'unlesbar';
    const [t, p] = op;
    if (!Array.isArray(p) || p.length > GRENZE.pfad) return 'Ort unzulässig';
    for (const s of p) if (!((typeof s === 'string' && s.length <= GRENZE.name && !VERBOTEN.has(s) && !(s[0] === '#' && VERBOTEN.has(s.slice(1)))) || Number.isInteger(s))) return 'Ort unzulässig';
    const g0 = wert(op.slice(2), z, 0); if (g0) return g0;
    if (t === 'f') return typeof op[2] === 'string' && Array.isArray(op[3]) ? null : 'unlesbar';
    if (t === 'x') return typeof op[2] === 'string' ? null : 'unlesbar';
    if (t === 'h') return typeof op[2] === 'string' && fassung(op[3]) ? null : 'unlesbar';
    if (t === 'K') return istO(op[2]) && korbEintrag(op[2]) ? null : 'unlesbar';
    if (p[0] !== 'grafiken' && p[0] !== 'meta') return 'Ort unzulässig';
    const tief = grafikTiefe(p), rest = p.slice(tief + 1), liste = p[p.length - 1];
    if (t === 's' || t === 'l') {
      if (p.length < 2) return 'Ort unzulässig';
      if (p[0] === 'meta') {
        if (p[1] === 'designs' && t === 's') { if (p.length === 2) { const l = auf(op[2]); return Array.isArray(l) ? l.reduce((g, d) => g || design(d), null) : 'keine Liste'; } if (p.length === 3) return design(op[2]); if (p[3] === 'theme') { if (p.length === 4) return design({ id: 'x', theme: op[2] }); if (FARBTEILE.has(p[4])) return farbe(op[2]); } }
        if ((p[1] === 'designs' || p[1] === 'bausteine') && p.length === 2 && t === 'l') return null;
        if (p.length === 2 && ['titel', 'gestaltung', 'sprache', 'abkuerzungen', 'autor'].includes(p[1]) && t === 's' && typeof op[2] !== 'string') return 'kein Text';
        return null;
      }
      if (tief < 0 || !rest.length) return 'Ort unzulässig';
      if (rest.length === 1) return rest[0] === 'id' ? 'Kennung bleibt' : t === 'l' ? (PFLICHT.has(rest[0]) ? 'Pflichtangabe' : null) : feld(rest[0], op[2]);
      if (rest[0] === 'daten' && rest.length === 2) return t === 'l' ? 'Pflichtangabe' : tabelle({ [rest[1]]: op[2] });
      if (rest[0] === 'daten' && rest[1] === 'zeilen' && rest.length === 3) return Array.isArray(auf(op[2])) ? null : 'Zeile unvollständig';
      return null;
    }
    if (t === 'z') return typeof op[2] === 'string' && !Array.isArray(auf(op[3])) ? null : 'Zelle unzulässig';
    if (t === 'e') {
      if (typeof op[2] !== 'string' || !op[2] || VERBOTEN.has(op[2])) return 'Kennung unzulässig';
      if (liste === 'grafiken' && p.length === 1) return grafik(op[4]) || (auf(op[4]).id === op[2] ? null : 'Kennung unzulässig');
      if (liste === 'teile' && p.length === 3) return grafik(op[4]) || (auf(op[4]).id === op[2] ? null : 'Kennung unzulässig');
      if (p[0] === 'meta' && liste === 'designs') return design(op[4]);
      if (rest[0] === 'daten' && liste === 'zeilen') return Array.isArray(auf(op[4])) ? null : 'Zeile unvollständig';
      return istO(op[4]) ? null : 'Eintrag unvollständig';
    }
    if (t === 'u' || t === 'g') return tief >= 0 && !rest.length ? grafik(op[2]) || ('#' + auf(op[2]).id === liste ? null : 'Kennung unzulässig') : 'Ort unzulässig';
    if (t === 'w') return typeof op[2] === 'string' ? null : 'unlesbar';
    if (t === 'v') return typeof op[2] === 'string' ? null : 'unlesbar';
    if (t === 'o') return Array.isArray(op[2]) && op[2].every((x) => typeof x === 'string') && (op[3] == null || Array.isArray(op[3])) ? null : 'unlesbar';
    if (t === 'k') return Number.isInteger(op[2]) && op[2] >= 0 ? null : 'unlesbar';
    return 'unbekannte Änderung';
  };
  const fassung = (f) => istO(f) && Array.isArray(f.pfad) && f.pfad.every((s) => !VERBOTEN.has(s)) && Array.isArray(f.l) && f.l.every((x) => istO(x));
  const korbEintrag = (k) => {
    if (!Array.isArray(k.pfad) || typeof k.id !== 'string' || k.pfad.some((s) => VERBOTEN.has(s))) return false;
    const l = k.pfad[k.pfad.length - 1];
    return (k.pfad[0] === 'grafiken' && k.pfad.length === 1) || l === 'teile' ? !grafik(k.inhalt) : istO(k.inhalt);
  };

  const Annahme = {
    /* Paket: { ops, … } */
    paket: (paket) => {
      if (!istO(paket) || !Array.isArray(paket.ops) || paket.ops.length > GRENZE.ops) return 'unlesbar';
      if (paket.art !== undefined && !['n', 'r', 'b'].includes(paket.art)) return 'unlesbar';
      const z = { n: 0 };
      for (const op of paket.ops) { const g = eine(op, z); if (g) return g; }
      return null;
    },
    /* verpackter Stand: { p, korb, fass, abg, ges } */
    stand: (o) => {
      if (!istO(o) || !istO(o.p) || !Array.isArray(o.korb) || !istO(o.fass) || !istO(o.abg) || !istO(o.ges)) return 'unlesbar';
      const g = wert(o, { n: 0 }, 0); if (g) return g;
      const p = auf(o.p), gr = auf(p.grafiken), meta = auf(p.meta);
      if (!Array.isArray(gr) || !istO(meta)) return 'Projekt unvollständig';
      for (const x of gr) { const f = grafik(x); if (f) return f; }
      const ds = auf(meta.designs); if (ds !== undefined) { if (!Array.isArray(ds)) return 'keine Liste'; for (const d of ds) { const f = design(d); if (f) return f; } }
      if (!o.korb.every(korbEintrag)) return 'Entferntes unlesbar';
      if (!Object.keys(o.fass).every((k) => fassung(o.fass[k]))) return 'Fassungen unlesbar';
      if (!Object.keys(o.ges).every((k) => Number.isInteger(o.ges[k]) && o.ges[k] >= 0)) return 'unlesbar';
      return null;
    }
  };
  if (typeof GS !== 'undefined') GS.Annahme = Annahme;
  if (typeof module !== 'undefined' && module.exports) module.exports = Annahme;
})();
