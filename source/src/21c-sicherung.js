/* vizfoo · Automatische Sicherung: ungespeicherte Änderungen überstehen Absturz, Neuladen und versehentliches Schließen
   Der Stand liegt nur im Browser dieses Geräts (IndexedDB) und verlässt es nicht. Er wird kurz nach jeder Änderung geschrieben. Nach dem
   Speichern bleibt er, bis ein späteres Öffnen die eigene Arbeit in der Datei findet: Speichert jemand im selben Augenblick, kann sie dort
   fehlen. Er hängt an der Kennung der Präsentation; Stände ohne Kennung (vor 2.9) und nie gespeicherte Projekte findet vizfoo über den Ort.
   Wiederherstellen arbeitet ein, statt zu ersetzen. Steht alles schon in der Datei, wird nichts angeboten.
   Am KI-Server (MCP) hält der Server den Stand, dort ist die Sicherung aus. Abschaltbar unter „Weitere Funktionen“. */
'use strict';

(() => {
  const A = GS.App, tr = GS.t, esc = GS.esc;
  const C = GS.Sicherung = { id: GS.uid('t'), VERZUG: 1200, TAGE: 30, MAX: 20, SCHALTER: GS.PRODUKT + '-sicherung' };
  const LAGER = 'staende';
  C.ort = () => location.origin + location.pathname;
  C.an = () => {
    /* von der Platte geöffnet gibt es keine Brücke; Dateien bis 2.8.1 können ihren Pfad noch mitgespeichert haben */
    if (!A.studio() || !window.indexedDB || (location.protocol !== 'file:' && document.querySelector('meta[name="vizfoo-bruecke"]'))) return false;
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
  const eintrag = (mehr) => Object.assign({ id: C.id, ort: C.ort(), zeit: Date.now(), titel: String(A.p.meta.titel || ''), version: GS.VERSION, stand: JSON.stringify(A.standDatei()), kennung: A.buch ? A.buch.id : undefined }, mehr);
  C.schreiben = async () => {
    clearTimeout(C._t); if (!C.an() || !A.dirty) return;
    const x = eintrag(), stand = A.stand;
    await tun('readwrite', (l) => l.put(x));
    /* inzwischen gespeichert: die eben geschriebene Sicherung ist überholt */
    if (!A.dirty) { if (C._gespeichert) C.gespeichert(); else C.loeschen(C.id); } else if (A.stand !== stand) C.planen();
  };
  /* nichts mehr offen, ohne dass gespeichert wurde (etwa Esc im Textfeld) */
  C.erledigt = () => { clearTimeout(C._t); C._gespeichert = false; return C.loeschen(C.id); };
  /* gespeichert: Der Stand bleibt und nennt die Datei, in der die Arbeit stehen muss */
  C.gespeichert = () => { if (!C.an()) return null; C._gespeichert = true; const x = eintrag({ gespeichert: true, datei: GS.Datei.name() }); return tun('readwrite', (l) => l.put(x)); };
  /* ---------------------------------------------------------------- Beim Start */
  /* Ein offenes Fenster hält eine Sperre mit seiner Kennung; Stände ohne Sperre gehören zu geschlossenen oder abgestürzten Fenstern */
  C.offeneFenster = async () => {
    try { const q = await navigator.locks.query(); return new Set(q.held.map((x) => x.name)); } catch (e) { return new Set(); }
  };
  C.start = async () => {
    if (!C.an()) return;
    try { navigator.locks.request(GS.PRODUKT + '-' + C.id, () => new Promise(() => {})).catch(() => {}); } catch (e) { /* ohne Sperren */ }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') C.schreiben(); }); window.addEventListener('pagehide', () => C.schreiben());
    const jetzt = Date.now(), offen = await C.offeneFenster(), l = (await C.alle()).sort((a, b) => b.zeit - a.zeit);
    /* Stände offener Fenster gehören zu laufender Arbeit: weder anbieten noch aufräumen. Gezählt wird je Datei, damit die Arbeit an einer
       Datei nicht die Stände einer anderen verdrängt */
    const zu = l.filter((x) => x.id !== C.id && !offen.has(GS.PRODUKT + '-' + x.id)), jeOrt = {}, bleibt = zu.filter((x) => jetzt - x.zeit <= C.TAGE * 864e5 && (jeOrt[x.ort] = (jeOrt[x.ort] || 0) + 1) <= C.MAX);
    zu.forEach((x) => { if (!bleibt.includes(x)) C.loeschen(x.id); });
    const hier = [];
    bleibt.forEach((x) => { const u = C.urteil(x); if (u === 'drin') C.loeschen(x.id); else if (u) hier.push(x); });
    if (hier.length && !A.dirty) C.anbieten(hier);
  };
  const lese = (x) => { try { return GS.Datei.ausStand(JSON.parse(x.stand)); } catch (e) { return null; } };
  const nfc = (s) => String(s || '').normalize('NFC');
  /* Gehört ein Stand zu dieser Datei? 'drin' (steht alles schon da), 'offen' (anbieten), null (betrifft sie nicht) */
  C.urteil = (x) => {
    const hierGespeichert = x.gespeichert && x.datei && nfc(x.datei) === nfc(GS.Datei.ausAdresse());
    if (x.kennung && x.kennung === A.buch.id) {
      if (x.gespeichert && !hierGespeichert) return null;      /* gespeichert in einer anderen Kopie, etwa nach „Speichern unter“ */
      const l = lese(x); if (!l || l.neuer) return 'offen';
      const r = GS.Buch.vereinen(A.buch, l.buch);
      return r.art === 'gleich' || (r.art === 'vereint' && GS.Datei.unterschied(A.buch.S, r.buch.S).leer) ? 'drin' : 'offen';
    }
    if (!x.gespeichert) return x.ort === C.ort() ? 'offen' : null;
    /* Eine ältere Fassung hat die Datei inzwischen ohne Buch gespeichert: Fehlt dort etwas von hier, bleibt nur der Vergleich */
    if (!hierGespeichert || !A.ausDatei || A.buch.herkunft !== 'ohne') return null;
    const l = lese(x), r = l && !l.neuer ? GS.Buch.vereinen(A.buch, l.buch) : null;
    return !r || r.art !== 'vergleich' ? null : r.ops.length ? 'offen' : 'drin';
  };
  /* Mehrere Fenster derselben Datei hinterlassen je einen eigenen Stand. Zur Wahl stehen alle; wiederhergestellt und gelöscht wird nur der
     gewählte, die übrigen bietet vizfoo beim nächsten Öffnen wieder an */
  C.zeit = (x) => A.zeitText(new Date(x.zeit).toISOString());
  C.wiederherstellen = (x, uebrig) => {
    let s = null; try { s = JSON.parse(x.stand); } catch (e) { return A.toast(tr('Die Sicherung ist nicht lesbar.')); }
    const D = GS.Datei, l = s.buch ? lese(x) : null, e = l && !l.neuer ? D.pruefe(l) : null, cur = s.ansicht && s.ansicht.cur;
    if (e && (x.gespeichert || l.buch.id === A.buch.id) && e.art !== 'fremd') {
      /* dieselbe Präsentation: einarbeiten. Was das andere Fenster schrieb, war eigene Arbeit */
      l.buch.pakete.forEach((p) => { if (!(A.buch.S.ges[p.f] >= p.n)) GS.Fassungen.eigene.add(p.wer || p.f); });
      D.uebernehmen(e, l); if (A.p.grafiken.some((g) => g.id === cur)) A.waehle(cur); A.setDirty(true);
    } else {
      /* anderes, nie gespeichertes Projekt oder Stand aus einer älteren Fassung: an die Stelle des jetzigen setzen */
      const eigen = !!(l && !l.neuer);
      A.commit(() => { A.p = A.normalize(s.projekt); A.cur = A.p.grafiken.some((g) => g.id === cur) ? cur : (A.p.grafiken[0] || {}).id; A.sel = null; A.auswahl.clear(); }, { was: 'alles', neuesProjekt: eigen, buch: eigen ? l.buch : undefined });
    }
    /* erst löschen, wenn der Stand unter der Kennung dieses Fensters liegt */
    A.titelSetzen(); C.schreiben().then(async () => { if ((await C.alle()).some((y) => y.id === C.id)) C.loeschen(x.id); });
    A.toast((x.gespeichert ? tr('Ihre Arbeit vom {z} ist wieder da. Speichern Sie die Datei erneut', { z: C.zeit(x) }) : tr('Stand vom {z} wiederhergestellt', { z: C.zeit(x) })) + (uebrig ? '. ' + GS.tn(uebrig, 'Ein weiterer Stand bleibt gesichert und wird beim nächsten Öffnen angeboten.', '{n} weitere Stände bleiben gesichert und werden beim nächsten Öffnen angeboten.') : ''));
  };
  C.anbieten = (l) => {
    const titel = (x) => x.titel || tr('Ohne Titel'), weg = () => { l.forEach((y) => C.loeschen(y.id)); };
    if (l.length === 1 && l[0].gespeichert) return A.dialog({ titel: tr('In der Datei fehlt Ihre Arbeit'), schmal: true,
      inhalt: '<p>' + esc(tr('Sie haben „{t}“ am {z} in dieser Datei gespeichert. Ein Teil davon steht nicht mehr darin, vermutlich hat jemand im selben Moment gespeichert.', { t: titel(l[0]), z: C.zeit(l[0]) })) + '</p><p>' + esc(tr('Die Sicherung liegt nur in diesem Browser.')) + '</p>',
      knoepfe: [[tr('Verwerfen'), weg], [tr('Einarbeiten'), () => C.wiederherstellen(l[0], 0), true]] });
    if (l.length === 1) return A.dialog({ titel: tr('Nicht gespeicherte Änderungen gefunden'), schmal: true,
      inhalt: '<p>' + esc(tr('Das Projekt „{t}“ hat Änderungen vom {z}, die nicht in der Datei stehen.', { t: titel(l[0]), z: C.zeit(l[0]) })) + '</p><p>' + esc(tr('Die Sicherung liegt nur in diesem Browser.')) + '</p>',
      knoepfe: [[tr('Verwerfen'), weg], [tr('Wiederherstellen'), () => C.wiederherstellen(l[0], 0), true]] });
    /* Zahl der Grafiken und die zuletzt bearbeitete, damit sich Stände gleichen Titels unterscheiden */
    const angabe = (x) => { try { const s = JSON.parse(x.stand), gs = s.projekt.grafiken, g = gs.find((q) => q.id === (s.ansicht || {}).cur); return GS.tn(gs.length, '1 Grafik', '{n} Grafiken') + (g && g.titel ? ' · ' + tr('zuletzt „{t}“', { t: g.titel.length > 60 ? g.titel.slice(0, 58) + ' …' : g.titel }) : ''); } catch (e) { return ''; } };
    const box = document.createElement('div'); box.innerHTML = '<p>' + esc(tr('{n} Fenster wurden ohne Speichern geschlossen. Wählen Sie den Stand, mit dem Sie weiterarbeiten; die anderen bleiben gesichert.', { n: GS.fmt(l.length, 0) })) + '</p><ul class="si-liste">' +
      l.map((x, i) => '<li><span><b>' + esc(titel(x)) + '</b><small>' + esc([C.zeit(x), angabe(x)].filter(Boolean).join(' · ')) + '</small></span><button type="button" class="btn' + (i ? '' : ' primaer') + '" data-i="' + i + '" aria-label="' + esc(tr('„{t}“ vom {z} wiederherstellen', { t: titel(x), z: C.zeit(x) }) + (angabe(x) ? ', ' + angabe(x) : '')) + '">' + esc(tr('Wiederherstellen')) + '</button></li>').join('') + '</ul><p>' + esc(tr('Die Sicherung liegt nur in diesem Browser.')) + '</p>';
    A.dialog({ titel: tr('Nicht gespeicherte Änderungen gefunden'), schmal: true, inhalt: box, knoepfe: [[tr('Alle verwerfen'), weg], [tr('Später entscheiden'), null]] });
    box.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => { b.closest('.dlg').querySelector('[data-zu]').click(); C.wiederherstellen(l[+b.getAttribute('data-i')], l.length - 1); }; });
  };
  /* Beschädigter Stand in der Datei: melden und die Rohdaten anbieten, statt still mit dem Beispielprojekt weiterzumachen */
  C.unlesbar = (roh) => {
    A.dialog({ titel: tr('Das gespeicherte Projekt ist nicht lesbar'), schmal: true,
      inhalt: '<p>' + esc(tr('Die Datei ist vermutlich unvollständig übertragen oder gespeichert worden. Angezeigt wird deshalb das Beispielprojekt.')) + '</p><p>' + esc(tr('Sichern Sie zuerst die Rohdaten. Speichern Sie nicht über diese Datei, sonst gehen die Reste verloren.')) + '</p>',
      knoepfe: [[tr('Schließen'), null], [tr('Rohdaten sichern'), () => { A.download(new Blob([roh], { type: 'application/json;charset=utf-8' }), GS.dateiname(tr('Rohdaten'), '.json')); }, true]] });
  };
})();
