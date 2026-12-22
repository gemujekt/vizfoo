/* vizfoo · Automatische Sicherung: ungespeicherte Änderungen überstehen Absturz, Neuladen und versehentliches Schließen
   Der Stand liegt nur im Browser dieses Geräts (IndexedDB) und verlässt es nicht. Er wird kurz nach jeder Änderung geschrieben und beim
   Speichern der Datei gelöscht. Beim nächsten Öffnen derselben Datei fragt vizfoo, ob der Stand wiederhergestellt werden soll.
   Am KI-Server (MCP) hält der Server den Stand, dort ist die Sicherung aus. Abschaltbar unter „Weitere Funktionen“. */
'use strict';

(() => {
  const A = GS.App, tr = GS.t, esc = GS.esc;
  const C = GS.Sicherung = { id: GS.uid('t'), VERZUG: 1200, TAGE: 30, MAX: 5, SCHALTER: GS.PRODUKT + '-sicherung' };
  const LAGER = 'staende';
  C.ort = () => location.origin + location.pathname;
  C.an = () => {
    if (!A.studio() || !window.indexedDB || document.querySelector('meta[name="vizfoo-bruecke"]')) return false;
    try { return localStorage.getItem(C.SCHALTER) !== 'aus'; } catch (e) { return true; }
  };
  C.schalten = (an) => {
    try { if (an) localStorage.removeItem(C.SCHALTER); else localStorage.setItem(C.SCHALTER, 'aus'); } catch (e) { /* ohne Speicher */ }
    if (an) { if (A.dirty) C.planen(); } else { clearTimeout(C._t); C.alle().then((l) => l.forEach((x) => C.loeschen(x.id))); }
  };
  /* ---------------------------------------------------------------- Datenbank */
  const db = () => C._db || (C._db = new Promise((gut, schlecht) => {
    const r = indexedDB.open(GS.PRODUKT + '-sicherung', 1);
    r.onupgradeneeded = () => r.result.createObjectStore(LAGER, { keyPath: 'id' });
    r.onsuccess = () => gut(r.result); r.onerror = () => schlecht(r.error); r.onblocked = () => schlecht(new Error('blockiert'));
  }));
  const tun = async (art, f) => {
    try {
      const d = await db();
      return await new Promise((gut, schlecht) => { const t = d.transaction(LAGER, art), q = f(t.objectStore(LAGER)); t.oncomplete = () => gut(q && q.result); t.onerror = t.onabort = () => schlecht(t.error); });
    } catch (e) { C.fehler = String((e && e.message) || e); return null; }
  };
  C.alle = async () => (await tun('readonly', (l) => l.getAll())) || [];
  C.loeschen = (id) => tun('readwrite', (l) => l.delete(id));
  /* ---------------------------------------------------------------- Schreiben */
  C.planen = () => { if (!C.an()) return; clearTimeout(C._t); C._t = setTimeout(C.schreiben, C.VERZUG); };
  C.schreiben = async () => {
    clearTimeout(C._t); if (!C.an() || !A.dirty) return;
    const stand = A.stand;
    await tun('readwrite', (l) => l.put({ id: C.id, ort: C.ort(), zeit: Date.now(), titel: String(A.p.meta.titel || ''), version: GS.VERSION, stand: JSON.stringify({ cfg: A.cfg, projekt: A.p, ansicht: { cur: A.cur } }) }));
    /* inzwischen gespeichert: die eben geschriebene Sicherung ist überholt */
    if (!A.dirty) C.loeschen(C.id); else if (A.stand !== stand) C.planen();
  };
  C.erledigt = () => { clearTimeout(C._t); return C.loeschen(C.id); };
  /* ---------------------------------------------------------------- Beim Start */
  /* Ein offenes Fenster hält eine Sperre mit seiner Kennung; Stände ohne Sperre gehören zu geschlossenen oder abgestürzten Fenstern */
  C.offeneFenster = async () => {
    try { const q = await navigator.locks.query(); return new Set(q.held.map((x) => x.name)); } catch (e) { return new Set(); }
  };
  C.start = async () => {
    if (!C.an()) return;
    try { navigator.locks.request(GS.PRODUKT + '-' + C.id, () => new Promise(() => {})).catch(() => {}); } catch (e) { /* ohne Sperren */ }
    const zu = () => { if (document.visibilityState === 'hidden') C.schreiben(); };
    document.addEventListener('visibilitychange', zu); window.addEventListener('pagehide', () => C.schreiben());
    const jetzt = Date.now(), offen = await C.offeneFenster(), l = (await C.alle()).sort((a, b) => b.zeit - a.zeit);
    l.forEach((x, i) => { if (jetzt - x.zeit > C.TAGE * 864e5 || i >= C.MAX) C.loeschen(x.id); });
    const hier = l.filter((x, i) => i < C.MAX && x.ort === C.ort() && jetzt - x.zeit <= C.TAGE * 864e5 && x.id !== C.id && !offen.has(GS.PRODUKT + '-' + x.id));
    if (hier.length && !A.dirty) C.anbieten(hier);
  };
  C.anbieten = (l) => {
    const x = l[0], wann = A.zeitText(new Date(x.zeit).toISOString());
    A.dialog({ titel: tr('Nicht gespeicherte Änderungen gefunden'), schmal: true,
      inhalt: '<p>' + esc(tr('Das Projekt „{t}“ hat Änderungen vom {z}, die nicht in der Datei stehen.', { t: x.titel || tr('Ohne Titel'), z: wann })) + '</p><p>' + esc(tr('Die Sicherung liegt nur in diesem Browser.')) + '</p>',
      knoepfe: [[tr('Verwerfen'), () => { l.forEach((y) => C.loeschen(y.id)); }], [tr('Wiederherstellen'), () => {
        let s = null; try { s = JSON.parse(x.stand); } catch (e) { return A.toast(tr('Die Sicherung ist nicht lesbar.')); }
        A.commit(() => { A.p = A.normalize(s.projekt); A.cur = s.ansicht && A.p.grafiken.some((g) => g.id === s.ansicht.cur) ? s.ansicht.cur : (A.p.grafiken[0] || {}).id; A.sel = null; A.auswahl.clear(); }, { was: 'alles' });
        A.titelSetzen(); C.schreiben().then(() => l.forEach((y) => C.loeschen(y.id)));
        A.toast(tr('Stand vom {z} wiederhergestellt', { z: wann }));
      }, true]] });
  };
  /* Beschädigter Stand in der Datei: melden und die Rohdaten anbieten, statt still mit dem Beispielprojekt weiterzumachen */
  C.unlesbar = (roh) => {
    A.dialog({ titel: tr('Das gespeicherte Projekt ist nicht lesbar'), schmal: true,
      inhalt: '<p>' + esc(tr('Die Datei ist vermutlich unvollständig übertragen oder gespeichert worden. Angezeigt wird deshalb das Beispielprojekt.')) + '</p><p>' + esc(tr('Sichern Sie zuerst die Rohdaten. Speichern Sie nicht über diese Datei, sonst gehen die Reste verloren.')) + '</p>',
      knoepfe: [[tr('Schließen'), null], [tr('Rohdaten sichern'), () => { A.download(new Blob([roh], { type: 'application/json;charset=utf-8' }), GS.dateiname(tr('Rohdaten'), '.json')); }, true]] });
  };
})();
