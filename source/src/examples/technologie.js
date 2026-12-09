/* vizfoo · Beispielprojekt Technologie: das erfundene Labor Feldwerk entwickelt die KI-Modellreihe Tessaro von der Forschung bis zum Einsatz;
   alle Werte sind Beispieldaten. Englische Texte: i18n/en-beispiel-technologie.js */
'use strict';
GS.Beispiele.add({
  id: 'technologie', rang: 5, titel: 'Beispielprojekt Technologie', kurz: 'Ein KI-Labor bringt seine Modellreihe in den Einsatz: Skalierung, Effizienz, Modellgüte, Verbreitung und Betrieb',
  module: ['skalierung', 'leistungskurve', 'roc', 'abtest', 'skurve', 'kano', 'szene', 'kontrollkarte', 'prozessvarianten', 'lagebild'],
  grafiken: ({ neu, tx, ut, rng }) => {
    const rz = rng(GS.FRUEHER + '-beispiel-technologie');
    /* 1 Skalierungsgesetz: Testfehler der Trainingsläufe nach Rechenaufwand */
    const S = tx('skalierung');
    const sk = neu('skalierung', {
      titel: 'Jede Verzehnfachung des Rechenaufwands senkt den Fehler um 12 %, das Ziel braucht das 4,5-Fache', untertitel: 'Testfehler der Trainingsläufe für die Modellreihe Tessaro nach Rechenaufwand, beide Achsen logarithmisch', quelle: 'Feldwerk Forschung, Trainingsprotokolle, Beispieldaten',
      felder: { xTitel: S('Rechenaufwand in Petaflop-Tagen'), yTitel: S('Testfehler (Verlust)'), ziel: 15000, grenze: 1.7, grenzeText: S('Ziel Tessaro 3') },
      daten: { spalten: [{ k: 'name', label: 'Lauf', typ: 'text' }, { k: 'x', label: 'Petaflop-Tage', typ: 'zahl' }, { k: 'y', label: 'Testfehler', typ: 'zahl' }],
        zeilen: [['Testlauf 1', 0.1, 3.34], ['Testlauf 2', 0.3, 3.08], ['Testlauf 3', 1, 2.92], ['Testlauf 4', 3, 2.7], ['Testlauf 5', 10, 2.57], ['Testlauf 6', 30, 2.39], ['Testlauf 7', 100, 2.26], ['Testlauf 8', 300, 2.09], ['Tessaro 1', 1000, 1.98], ['Tessaro 2', 3000, 1.85]] }
    });
    /* 2 Leistungskurve: Durchsatz je Leistungsaufnahme über drei Generationen */
    const LK = [['Tessaro 1', [1.6, 2.8, 3.7, 4.3, 4.7, 4.9]], ['Tessaro 2', [3.1, 5.4, 7.1, 8.3, 9.1, 9.6]], ['Tessaro 3', [4.6, 8.2, 10.9, 12.8, 14.1, 15.0]]];
    const L = tx('leistungskurve');
    const lk = neu('leistungskurve', {
      titel: 'Tessaro 3 schafft den Spitzendurchsatz des Vorgängers mit 59 % weniger Strom', untertitel: 'Erzeugte Tokens je Sekunde in Tausend nach Leistungsaufnahme des Servers in Kilowatt', quelle: 'Feldwerk Lastmessung im eigenen Rechenzentrum, Beispieldaten',
      felder: { alt: 'Tessaro 2', neu: 'Tessaro 3', xTitel: L('Leistungsaufnahme des Servers in Kilowatt'), yTitel: L('Tokens je Sekunde in Tausend'), xEinheit: 'kW', yEinheit: '' },
      daten: { spalten: [{ k: 'produkt', label: 'Generation', typ: 'text' }, { k: 'energie', label: 'Leistungsaufnahme in kW', typ: 'zahl' }, { k: 'leistung', label: 'Tokens je Sekunde in Tsd.', typ: 'zahl' }],
        zeilen: [].concat(...LK.map(([p, v]) => v.map((y, i) => [p, 2 + 2 * i, y]))) }
    });
    /* 3 ROC: Faktenprüfer trennt fehlerhafte von korrekten Antworten */
    const Q = (m, sd, x) => Math.exp(-0.5 * Math.pow((x - m) / sd, 2)) / (sd * Math.sqrt(2 * Math.PI)) * 0.05, rocZ = [];
    for (let i = 1; i <= 19; i++) {
      const s = Math.round(i * 5) / 100, p = Math.round(420 * Q(0.62, 0.15, s) * (0.9 + 0.2 * rz())), q = Math.round(2580 * Q(0.34, 0.15, s) * (0.9 + 0.2 * rz()));
      if (p > 0) rocZ.push([s, 1, p]); if (q > 0) rocZ.push([s, 0, q]);
    }
    const R = tx('roc');
    const rc = neu('roc', {
      titel: 'Der Faktenprüfer trennt gut: Beim besten Ausgleich fängt er 84 % der falschen Antworten ab', untertitel: 'Antworten von Tessaro 3 im Prüfdatensatz nach Score des Faktenprüfers und Urteil der Fachprüfer', quelle: 'Feldwerk Evaluierung, 2.914 begutachtete Antworten, Beispieldaten',
      felder: { positiv: R('fehlerhaft'), negativ: R('korrekt') },
      daten: { spalten: [{ k: 'score', label: 'Score', typ: 'zahl' }, { k: 'klasse', label: 'Fehlerhaft (1 = ja, 0 = nein)', typ: 'zahl' }, { k: 'anzahl', label: 'Antworten', typ: 'zahl' }], zeilen: rocZ }
    });
    /* 4 A/B-Test: Antworten mit Quellenangaben */
    const A = tx('abtest');
    const ab = neu('abtest', {
      titel: 'Mit Quellenangaben übernehmen Nutzende die Antwort öfter, Variante B gewinnt fast sicher', untertitel: 'Tessaro Assist im September 2026: Anteil der Antworten, die Nutzende übernehmen, je Variante', quelle: 'Produktanalyse Tessaro Assist, Beispieldaten',
      felder: { ziel: A('Übernahme'), quote: A('Übernahmequote'), schwelle: 95 },
      daten: { spalten: [{ k: 'variante', label: 'Variante', typ: 'text' }, { k: 'besucher', label: 'Antworten', typ: 'zahl' }, { k: 'konversionen', label: 'Übernommen', typ: 'zahl' }],
        zeilen: [['A (bisher)', 18420, 7368], ['B (Quellen)', 18390, 7852], ['C (Rückfrage)', 18405, 7601]] }
    });
    /* 5 S-Kurve: Verbreitung von Tessaro Assist bei Geschäftskunden */
    const sc = neu('skurve', {
      titel: 'Tessaro Assist hat den Wendepunkt hinter sich, die Nutzung sättigt bei rund drei Vierteln', untertitel: 'Anteil der Lizenzplätze, die Tessaro Assist mindestens einmal pro Woche nutzen, in %', quelle: 'Nutzungsstatistik Geschäftskunden, Beispieldaten',
      felder: { einheit: '%', modell: 'logistisch', bis: 30, zeitTitel: tx('skurve')('Monate seit Marktstart') },
      daten: { spalten: [{ k: 'zeit', label: 'Monat', typ: 'zahl' }, { k: 'wert', label: 'Aktive Plätze in %', typ: 'zahl' }],
        zeilen: [[1, 1.5], [2, 2], [3, 3.1], [4, 4.5], [5, 5.5], [6, 9.3], [7, 11.4], [8, 16.4], [9, 20.1], [10, 27.6], [11, 33.3], [12, 41.1], [13, 46.5], [14, 53.4], [15, 57.5], [16, 62.5], [17, 65.3], [18, 68.4], [19, 69.3], [20, 71.2]] }
    });
    /* 6 Kano: Merkmale von Tessaro Assist nach Wirkung auf die Zufriedenheit */
    const ka = neu('kano', {
      titel: 'Datenschutz und Quellen sind Pflicht, der Agent für Routineaufgaben begeistert am meisten', untertitel: 'Merkmale von Tessaro Assist nach Kano-Befragung, Antworten von 320 Nutzerinnen und Nutzern', quelle: 'Kundenbefragung Tessaro Assist, Beispieldaten',
      daten: { spalten: [{ k: 'merkmal', label: 'Merkmal', typ: 'text' }, { k: 'a', label: 'A', typ: 'zahl' }, { k: 'o', label: 'O', typ: 'zahl' }, { k: 'm', label: 'M', typ: 'zahl' }, { k: 'i', label: 'I', typ: 'zahl' }, { k: 'r', label: 'R', typ: 'zahl' }, { k: 'q', label: 'Q', typ: 'zahl' }, { k: 'kategorie', label: 'Kategorie', typ: 'text' }],
        zeilen: [['Keine Speicherung der Daten', 12, 58, 206, 38, 4, 2, ''], ['Quellen zu jeder Antwort', 30, 82, 168, 36, 2, 2, ''], ['Antwort in unter 2 Sekunden', 44, 164, 70, 38, 2, 2, ''], ['Eigene Dokumente einbinden', 72, 150, 48, 46, 2, 2, ''],
          ['Agent für Routineaufgaben', 188, 52, 10, 64, 4, 2, ''], ['Protokolle zusammenfassen', 152, 48, 12, 102, 4, 2, ''], ['Sprachsteuerung', 64, 18, 6, 220, 10, 2, ''], ['Avatar mit Gesicht', 22, 6, 4, 196, 90, 2, '']] }
    });
    /* 7 Freie Szene: Weg einer Anfrage durch Tessaro Assist */
    const sz = neu('szene', { titel: 'Eine Anfrage, sechs Stationen: Jede Antwort wird geprüft, bevor sie das Rechenzentrum verlässt', untertitel: 'Freie Szene: So beantwortet Tessaro Assist eine Frage', quelle: 'Feldwerk Produktarchitektur, vereinfacht' });
    const Z = tx('szene');
    sz.szene = {
      layout: { art: 'frei' },
      elemente: [
        { id: 'rz', typ: 'container', text: Z('Rechenzentrum Feldwerk in der EU'), enthaelt: ['filter', 'abruf', 'modell', 'pruef'], x: 24.5, y: 0, b: 75.5, h: 70 },
        { id: 'frage', typ: 'knoten', text: Z('Frage kommt an'), untertext: Z('Wie lange gilt die Kündigungsfrist?'), symbol: 'mensch', art: 'person', x: 0, y: 13, b: 21, h: 18 },
        { id: 'filter', typ: 'knoten', text: Z('Schutzfilter'), untertext: Z('prüft auf Missbrauch und Geheimnisse'), symbol: 'schutz', x: 26.5, y: 13, b: 22, h: 18 },
        { id: 'abruf', typ: 'knoten', text: Z('Wissensabruf'), untertext: Z('3 passende Stellen aus 12.000 Dokumenten'), symbol: 'daten', art: 'datenspeicher', x: 51.5, y: 13, b: 22, h: 18 },
        { id: 'modell', typ: 'knoten', text: Z('Tessaro 3 antwortet'), untertext: Z('formuliert mit Quellenangaben'), symbol: 'modell', art: 'fokus', x: 76.5, y: 13, b: 22, h: 18 },
        { id: 'pruef', typ: 'knoten', text: Z('Faktenprüfer'), untertext: Z('vergleicht Antwort und Quellen'), symbol: 'pruefung', x: 76.5, y: 45, b: 22, h: 18 },
        { id: 'antwort', typ: 'knoten', text: Z('Antwort mit Quellen'), untertext: Z('nach 1,4 Sekunden beim Nutzer'), symbol: 'assistent', art: 'fokus', x: 0, y: 45, b: 21, h: 18 },
        { id: 'zaehl', typ: 'zaehler', wert: 2.1, dezimalen: 1, text: '2,1', praefix: Z('Anfragen je Tag in Mio.: '), x: 0, y: 80, b: 45, h: 12, groesse: 'untertitel' },
        { id: 'quote', typ: 'zaehler', wert: 97.6, dezimalen: 1, text: '97,6', praefix: Z('Ohne Beanstandung in %: '), x: 52, y: 80, b: 46, h: 12, groesse: 'untertitel' },
        { id: 'k1', typ: 'kante', von: 'frage', nach: 'filter' }, { id: 'k2', typ: 'kante', von: 'filter', nach: 'abruf' }, { id: 'k3', typ: 'kante', von: 'abruf', nach: 'modell' },
        { id: 'k4', typ: 'kante', von: 'modell', nach: 'pruef' }, { id: 'k5', typ: 'kante', von: 'pruef', nach: 'antwort' }
      ],
      schritte: [
        { titel: Z('Frage'), zeige: ['frage'], hebe: ['frage'] }, { titel: Z('Schutz'), zeige: ['rz', 'k1', 'filter'], hebe: ['filter'] }, { titel: Z('Abruf'), zeige: ['k2', 'abruf'], hebe: ['abruf'] },
        { titel: Z('Antwort'), zeige: ['k3', 'modell'], hebe: ['modell'] }, { titel: Z('Prüfung'), zeige: ['k4', 'pruef'], hebe: ['pruef'] }, { titel: Z('Ausgabe'), zeige: ['k5', 'antwort'], hebe: ['antwort'] },
        { titel: Z('Betrieb'), zeige: ['zaehl', 'quote'], hebe: ['zaehl', 'quote'], kamera: 'voll' }
      ]
    };
    /* 8 Regelkarte: Antwortzeit im Betrieb, Grenzen aus den ersten zwei Wochen */
    const AZ = [1392, 1410, 1385, 1404, 1418, 1396, 1388, 1489, 1402, 1379, 1407, 1415, 1391, 1399, 1408, 1386, 1412, 1397, 1498, 1512, 1507, 1521, 1503, 1526, 1515, 1519, 1531, 1517];
    const kk = neu('kontrollkarte', {
      titel: 'Seit dem Update am 21. November antwortet Tessaro Assist systematisch langsamer', untertitel: 'Mittlere Antwortzeit je Tag im November 2026 in Millisekunden, Grenzen aus den ersten zwei Wochen', quelle: 'Betriebsüberwachung Tessaro Assist, Beispieldaten',
      felder: { basis: 14, dec: 0, einheit: 'ms' },
      daten: { spalten: [{ k: 'x', label: 'Tag', typ: 'text' }, { k: 'wert', label: 'Antwortzeit in ms', typ: 'zahl' }], zeilen: AZ.map((v, i) => [String(i + 3), v]) }
    });
    /* 9 Prozessvarianten: Freigabe von Modellupdates aus dem Ereignisprotokoll */
    const pv = (() => {
      const p2 = (n) => String(n).padStart(2, '0'), H = ['Training', 'Tests', 'Sicherheit', 'Entscheid', 'Rollout'];
      const V = [[22, H], [8, ['Training', 'Tests', 'Sicherheit', 'Nachtraining', 'Tests', 'Sicherheit', 'Entscheid', 'Rollout']],
        [6, ['Training', 'Tests', 'Sicherheit', 'Angriffstest', 'Entscheid', 'Rollout']], [3, ['Training', 'Tests', 'Sicherheit', 'Entscheid', 'Verworfen']],
        [1, ['Training', 'Tests', 'Sicherheit', 'Nachtraining', 'Tests', 'Sicherheit', 'Angriffstest', 'Entscheid', 'Rollout']]];
      const DAUER = { 'Training>Tests': 0.5, 'Tests>Sicherheit': 1.2, 'Sicherheit>Entscheid': 1.5, 'Sicherheit>Nachtraining': 0.8, 'Nachtraining>Tests': 6.5, 'Sicherheit>Angriffstest': 0.6, 'Angriffstest>Entscheid': 3.5, 'Entscheid>Rollout': 1, 'Entscheid>Verworfen': 0.5 };
      const F = []; V.forEach(([n, f]) => { for (let i = 0; i < n; i++) F.push(f); });
      for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(rz() * (i + 1)); const t = F[i]; F[i] = F[j]; F[j] = t; }
      const stempel = (h) => { const d = new Date(Date.UTC(2026, 0, 5) + Math.round(h * 4) * 9e5); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
      const z = [];
      F.forEach((f, i) => { let h = i * 190 + 9 + Math.floor(rz() * 4); f.forEach((a, k) => { if (k) h += DAUER[f[k - 1] + '>' + a] * 24 * (0.6 + 0.8 * rz()); z.push([101 + i, a, stempel(h)]); }); });
      return z;
    })();
    const pz = neu('prozessvarianten', {
      titel: 'Gut die Hälfte der Modellupdates geht glatt durch, ein Nachtraining kostet fast eine Woche', untertitel: 'Direkte Abfolgen bei der Freigabe von 40 Modellupdates 2026, Zahl der Updates und mittlere Dauer je Übergang', quelle: 'Ereignisprotokoll der Freigabestrecke, Beispieldaten',
      felder: { einheit: 'Tage', varianten: 4 },
      daten: { spalten: [{ k: 'fall', label: 'Update', typ: 'text' }, { k: 'aktivitaet', label: 'Aktivität', typ: 'text' }, { k: 'zeit', label: 'Zeitstempel', typ: 'text' }], zeilen: pv }
    });
    /* 10 Lagebild aus zwei Grafiken des Betriebs */
    const lb = neu('lagebild', { titel: 'Lagebild Betrieb: Das Update bremst, Nachtrainings verzögern', untertitel: 'Zwei Blickwinkel auf den Betrieb von Tessaro Assist im Jahr 2026', quelle: 'Betriebsüberwachung, Ereignisprotokoll der Freigabestrecke; Beispieldaten' });
    lb.felder = { spalten: 2, zeilen: 1, kacheln: [{ grafik: kk.id, spalte: 1, zeile: 1, titel: tx('lagebild')('Antwortzeit je Tag in Millisekunden, November') }, { grafik: pz.id, spalte: 2, zeile: 1, titel: tx('lagebild')('Freigabe von 40 Modellupdates') }] };
    const gs = [sk, lk, rc, ab, sc, ka, sz, kk, pz, lb];
    /* Bildunterschriften für Präsentation, Video und Lesefassung, je Schritt des Moduls */
    const UT = {
      skalierung: [['Ausgangslage', 'Beide Achsen sind logarithmisch: Jeder Gitterschritt steht für das Zehnfache.'], ['Messpunkte', 'Zehn Trainingsläufe von 0,1 bis 3.000 Petaflop-Tagen, vom ersten Testlauf bis Tessaro 2.'],
        ['Potenzgesetz', 'Die Punkte liegen fast genau auf einer Geraden: Je Verzehnfachung sinkt der Fehler um 12 %.'], ['Fortschreibung', 'Fortgeschrieben auf 15.000 Petaflop-Tage erwartet das Gesetz einen Fehler von 1,69.'],
        ['Ziel Tessaro 3', 'Das Ziel von 1,7 ist bei rund 14.000 Petaflop-Tagen erreicht, dem 4,5-Fachen von Tessaro 2.']],
      leistungskurve: [['Ausgangslage', 'Je mehr Strom der Server aufnimmt, desto mehr Tokens erzeugt er, aber mit abnehmendem Zuwachs.'], ['Bisher: Tessaro 2', 'Tessaro 2 erreicht bei 12 Kilowatt seine Spitze von 9.600 Tokens je Sekunde.'],
        ['Neu: Tessaro 3', 'Tessaro 3 liegt bei jeder Leistungsaufnahme deutlich darüber.'], ['Gleiche Leistung mit weniger Energie', 'Für den Spitzendurchsatz des Vorgängers braucht Tessaro 3 nur 5 statt 12 Kilowatt: 59 % weniger.'],
        ['Mehr Leistung bei gleicher Energie', 'Bei gleichen 12 Kilowatt erzeugt Tessaro 3 15.000 statt 9.600 Tokens je Sekunde, 56 % mehr.']],
      roc: [['Ausgangslage', 'Jede Schwelle des Faktenprüfers ergibt einen Punkt: erkannte falsche Antworten gegen Fehlalarme.'], ['Kurve und Fläche', 'Die Kurve liegt weit über der Diagonale, die Fläche darunter beträgt 0,91.'],
        ['Schwelle 0,65: streng', 'Streng eingestellt schlägt der Prüfer selten falsch an, übersieht aber jede zweite falsche Antwort.'], ['Schwelle 0,35: locker', 'Locker eingestellt fängt er 98 % ab, hält aber mehr als die Hälfte der korrekten Antworten auf.'],
        ['Schwelle 0,50: bester Ausgleich', 'Bei 0,50 erkennt er 84 % der falschen Antworten bei 18 % Fehlalarmen.']],
      abtest: [['Ausgangslage', 'Drei Varianten von Tessaro Assist, gemessen an der Quote übernommener Antworten.'], ['Wenige Antworten', 'Nach den ersten Tagen überlappen die Kurven noch stark, ein Urteil wäre verfrüht.'],
        ['Alle Antworten', 'Mit gut 18.000 Antworten je Variante werden die Kurven schmal.'], ['Überlappung', 'B mit Quellen liegt bei 42,7 %, A ohne Quellen bei 40,0 %, kaum Überlappung.'],
        ['Ergebnis', 'B schlägt A mit über 99,9 % Wahrscheinlichkeit, der erwartete Zuwachs beträgt 6,8 %.']],
      skurve: [['Ausgangslage', 'Gezeigt ist, welcher Anteil der Lizenzplätze Tessaro Assist jede Woche nutzt.'], ['Beobachtete Verbreitung', 'In 20 Monaten steigt die Nutzung von 1,5 auf 71 % der Plätze.'],
        ['Angepasste S-Kurve und Wendepunkt', 'Im Monat 12 war das Wachstum am stärksten, seitdem flacht es ab.'], ['Sättigung und Prognose', 'Die Kurve sättigt bei 74 %, heute sind 96 % davon erreicht.'],
        ['Phasen der Übernahme', 'Die frühe Mehrheit ist an Bord, jetzt folgen späte Mehrheit und Nachzügler.']],
      kano: [['Ausgangslage', '320 Nutzerinnen und Nutzer haben acht Merkmale von Tessaro Assist bewertet.'], ['Drei Arten von Merkmalen', 'Basismerkmale werden erwartet, Leistung zahlt sich linear aus, Begeisterung überrascht.'],
        ['Merkmale nach Befragung', 'Jedes Merkmal wandert dorthin, wo die meisten Antworten es einordnen.'], ['Koeffizienten nach Berger', 'Rechts unten steht, was beim Fehlen schadet, oben, was bei Erfüllung begeistert.'],
        ['Was zuerst zählt', 'Ohne Speicherverzicht sinkt die Zufriedenheit am stärksten, der Agent begeistert am meisten.'], ['Gesamtbild', 'Sprachsteuerung und Avatar sind den meisten gleichgültig.']],
      szene: [['Frage', 'Eine Nutzerin fragt nach der Kündigungsfrist in ihrem Vertrag.'], ['Schutz', 'Im Rechenzentrum prüft zuerst ein Schutzfilter auf Missbrauch und Geheimnisse.'],
        ['Abruf', 'Der Wissensabruf findet drei passende Stellen in 12.000 Dokumenten.'], ['Antwort', 'Tessaro 3 formuliert die Antwort und nennt die Quellen.'],
        ['Prüfung', 'Der Faktenprüfer vergleicht die Antwort mit den Quellen.'], ['Ausgabe', 'Nach 1,4 Sekunden erhält die Nutzerin die geprüfte Antwort.'],
        ['Betrieb', 'Täglich laufen 2,1 Millionen Anfragen so durch, 97,6 % ohne Beanstandung.'], ['Gesamtbild', 'Keine Antwort verlässt das Rechenzentrum ungeprüft.']],
      kontrollkarte: [['Verlauf', 'Die mittlere Antwortzeit schwankt Anfang November um 1.400 Millisekunden.'], ['Mittel und Grenzen', 'Aus den ersten zwei Wochen ergeben sich Mittel 1.405 und obere Grenze 1.485 Millisekunden.'],
        ['Auffälligkeiten', 'Seit dem Update am 21. November liegen alle zehn Tage über der Grenze, im Mittel bei 1.515.'], ['Gesamtbild', 'Der Ausreißer am 10. November ist ein Einzelfall, der Anstieg danach ist systematisch.']],
      prozessvarianten: [['Ausgangslage', 'Das Ereignisprotokoll zeigt, wie 40 Modellupdates 2026 von Training bis Rollout liefen.'], ['Hauptpfad', 'Der Hauptpfad führt über Tests, Sicherheit und Entscheid zum Rollout.'],
        ['Fälle auf dem Hauptpfad', '22 von 40 Updates laufen ohne Abweichung durch, das sind 55 %.'], ['Abweichungen', 'Neun Updates brauchen ein Nachtraining, sieben einen zusätzlichen Angriffstest.'],
        ['Häufigste Varianten', 'Fünf Varianten, drei Updates werden nach dem Entscheid verworfen.'], ['Längste Wartezeit', 'Nach einem Nachtraining dauert es im Mittel 6,6 Tage, bis die Tests wieder beginnen.']],
      lagebild: [['Überblick', 'Das Lagebild verbindet zwei Blickwinkel auf den Betrieb.'], ['Antwortzeit', 'Seit dem Update am 21. November antwortet Tessaro Assist rund 110 Millisekunden langsamer.'],
        ['Freigaben', 'Nachtrainings sind der größte Zeitfresser bei den Freigaben.']]
    };
    gs.forEach((g) => { if (UT[g.modul]) ut(g, UT[g.modul]); });
    return gs;
  }
});
