/* Vizfoo · Beispielprojekt IT-Strategie: ein erfundener mittelständischer Pumpenhersteller mit vier Werken ordnet seine IT neu; alle Werte sind Beispieldaten.
   Englische Texte: i18n/en-beispiel-itstrategie.js */
'use strict';
GS.Beispiele.add({
  id: 'itstrategie', rang: 3, titel: 'Beispielprojekt IT-Strategie', kurz: 'Ein Pumpenhersteller ordnet seine IT neu: Reifegrad, Anwendungsportfolio, Zielarchitektur, Migrationswellen und Business Case',
  module: ['capabilitymap', 'time', 'wardley', 'zielarchitektur', 'technologieradar', 'dsm', 'migrationswellen', 'businesscase', 'sunburst', 'strategiehaus'],
  grafiken: ({ neu, tx, ut }) => {
    /* Listen in Feldern (mit ; oder Zeilenumbruch getrennt) Eintrag für Eintrag übersetzen */
    const liste = (k, a, sep) => a.map(tx(k)).join(sep || '\n');
    /* 1 Fähigkeitslandkarte: Reifegrad heute und Ziel 2030 je Domäne */
    const cm = neu('capabilitymap', {
      titel: 'Acht große Reifegradlücken, sechs davon in Vertrieb, Service und Fertigung', untertitel: 'Fachliche Fähigkeiten nach Domänen, Reifegrad heute und Ziel 2030 auf fünf Stufen', quelle: 'Reifegradbewertung mit den Fachbereichen, Beispieldaten',
      felder: { grenze: 2 },
      daten: { spalten: [{ k: 'domaene', label: 'Domäne', typ: 'text' }, { k: 'faehigkeit', label: 'Fähigkeit', typ: 'text' }, { k: 'ist', label: 'Ist', typ: 'zahl' }, { k: 'soll', label: 'Soll', typ: 'zahl' }],
        zeilen: [['Vertrieb', 'Angebotskonfiguration', 2, 4], ['Vertrieb', 'Kundenportal', 1, 4], ['Vertrieb', 'Kundenstammdaten', 3, 4],
          ['Service', 'Ferndiagnose', 1, 4], ['Service', 'Ersatzteilgeschäft', 2, 4], ['Service', 'Einsatzplanung', 2, 3],
          ['Entwicklung', 'Produktdaten', 3, 4], ['Entwicklung', 'Simulation', 3, 4], ['Entwicklung', 'Variantenmanagement', 2, 4],
          ['Fertigung', 'Fertigungssteuerung', 2, 4], ['Fertigung', 'Maschinendaten', 1, 4], ['Fertigung', 'Qualitätsprüfung', 3, 4], ['Fertigung', 'Instandhaltung', 3, 3],
          ['Lieferkette', 'Bedarfsplanung', 2, 4], ['Lieferkette', 'Einkauf', 3, 4], ['Lieferkette', 'Lagerverwaltung', 3, 3], ['Lieferkette', 'Versand', 4, 4],
          ['Verwaltung', 'Rechnungswesen', 4, 4], ['Verwaltung', 'Controlling', 3, 4], ['Verwaltung', 'Personal', 3, 3]] }
    });
    /* 2 Anwendungsportfolio nach TIME */
    const tm = neu('time', {
      titel: 'Vier von zehn Euro Betriebskosten stecken in fünf Anwendungen, die wir migrieren müssen', untertitel: 'Anwendungen nach fachlichem Wert und technischem Zustand, Kreisgröße nach Betriebskosten in Mio. Euro je Jahr', quelle: 'Anwendungsinventar 2026, Beispieldaten',
      felder: { einheit: tx('time')('Mio. Euro') },
      daten: { spalten: [{ k: 'anwendung', label: 'Anwendung', typ: 'text' }, { k: 'fachwert', label: 'Fachwert', typ: 'zahl' }, { k: 'technik', label: 'Technik', typ: 'zahl' }, { k: 'kosten', label: 'Kosten', typ: 'zahl' }],
        zeilen: [['ERP-Altsystem', 4.6, 1.5, 2.4], ['Fertigungsleitstand', 4.1, 1.8, 0.8], ['Angebotsmakros', 3.7, 1.2, 0.3], ['Service-Datenbank', 3.4, 1.6, 0.4], ['Qualitätsdatenbank', 3.2, 2.2, 0.35],
          ['CAD-Arbeitsplätze', 4.4, 4.2, 1.1], ['Produktdatenmanagement', 4.2, 3.7, 0.9], ['CRM', 3.8, 3.9, 0.7], ['Lagerverwaltung', 3.5, 3.4, 0.5],
          ['E-Mail und Zusammenarbeit', 2.8, 4.4, 0.6], ['Personalverwaltung', 2.6, 3.8, 0.4], ['Zeiterfassung', 2.2, 3.3, 0.2],
          ['Archivsystem', 1.5, 1.3, 0.5], ['Dateiablage', 2.4, 1.4, 0.4], ['Intranet', 1.8, 2.0, 0.3], ['Lieferantenportal', 2.7, 2.5, 0.25], ['Reisekosten', 1.9, 1.7, 0.15]] }
    });
    /* 3 Wardley-Karte: was selbst bauen, was kaufen */
    const W = tx('wardley');
    const wk = neu('wardley', {
      titel: 'Die Ausfallvorhersage bauen wir selbst, Plattform, Identität und Rechenleistung kaufen wir', untertitel: 'Wertkette des neuen Pumpenservice nach Sichtbarkeit für den Kunden und Reifegrad', quelle: 'Strategieworkshop IT und Service, Beispielinhalte',
      felder: { hebe: W('Ausfallvorhersage'), yOben: W('sichtbar'), komponenten: [
        { name: W('Pumpenservice mit Ferndiagnose'), sichtbarkeit: 96, reife: 32, nach: 50, braucht: liste('wardley', ['Kundenportal', 'Ausfallvorhersage'], '; ') },
        { name: W('Kundenportal'), sichtbarkeit: 80, reife: 60, braucht: liste('wardley', ['Identität', 'Auftragsdaten'], '; ') },
        { name: W('Ausfallvorhersage'), sichtbarkeit: 70, reife: 20, nach: 40, braucht: liste('wardley', ['Hydraulikmodelle', 'IoT-Plattform'], '; ') },
        { name: W('Hydraulikmodelle'), sichtbarkeit: 46, reife: 33, braucht: '' },
        { name: W('Identität'), sichtbarkeit: 50, reife: 80, nach: 92, braucht: '' },
        { name: W('Auftragsdaten'), sichtbarkeit: 42, reife: 70, nach: 86, braucht: W('Rechenleistung') },
        { name: W('IoT-Plattform'), sichtbarkeit: 30, reife: 52, nach: 74, braucht: liste('wardley', ['Mobilfunk', 'Rechenleistung'], '; ') },
        { name: W('Mobilfunk'), sichtbarkeit: 20, reife: 84, braucht: '' },
        { name: W('Rechenleistung'), sichtbarkeit: 6, reife: 96, braucht: '' }] }
    });
    /* 4 Zielarchitektur 2030 */
    const za = neu('zielarchitektur', {
      titel: 'Acht neue Bausteine, drei Ablösungen: ERP und MES bilden den neuen Kern der Architektur', untertitel: 'Zielarchitektur 2030 nach Schichten, Veränderung gegenüber heute', quelle: 'Architekturboard, Beispielinhalte',
      felder: { querschnitt: liste('zielarchitektur', ['Identität und Zugriff', 'IT-Sicherheit', 'Betrieb und Monitoring', 'Datenschutz']), querTitel: tx('zielarchitektur')('Querschnitt') },
      daten: { spalten: [{ k: 'schicht', label: 'Schicht', typ: 'text' }, { k: 'baustein', label: 'Baustein', typ: 'text' }, { k: 'art', label: 'Art', typ: 'text' }, { k: 'hinweis', label: 'Hinweis', typ: 'text' }],
        zeilen: [['Kanäle', 'Kundenportal', 'neu', 'mit Ferndiagnose'], ['Kanäle', 'Service-App', 'neu', 'für Techniker'], ['Kanäle', 'Händlerportal', 'ausbauen', ''], ['Kanäle', 'Intranet', 'abloesen', 'bis Q4 2027'],
          ['Anwendungen', 'Standard-ERP', 'neu', 'ersetzt Altsystem'], ['Anwendungen', 'CRM mit Konfigurator', 'ausbauen', ''], ['Anwendungen', 'Produktdaten', 'beibehalten', ''], ['Anwendungen', 'ERP-Altsystem', 'abloesen', 'bis Ende 2029'],
          ['Fertigung', 'MES', 'neu', 'ersetzt Leitstand'], ['Fertigung', 'Maschinendaten', 'neu', ''], ['Fertigung', 'Qualitätsprüfung', 'ausbauen', ''], ['Fertigung', 'Fertigungsleitstand', 'abloesen', 'bis Q2 2029'],
          ['Daten und Integration', 'Integrationsplattform', 'neu', ''], ['Daten und Integration', 'Datenplattform', 'neu', ''], ['Daten und Integration', 'Stammdatenpflege', 'ausbauen', ''],
          ['Infrastruktur', 'Cloud-Landezone', 'neu', ''], ['Infrastruktur', 'Werksnetze', 'ausbauen', ''], ['Infrastruktur', 'Rechenzentrum', 'beibehalten', 'halbiert bis 2030'], ['Infrastruktur', 'Arbeitsplätze', 'beibehalten', '']] }
    });
    /* 5 Technologieradar */
    const tr = neu('technologieradar', {
      titel: 'Cloud-ERP, Datenplattform und IoT-Gateway rücken in den Einsatz, Eigenbau wird zurückgestellt', untertitel: 'Technologieradar der IT, Ausgabe Herbst 2026', quelle: 'Architekturboard, Beispielinhalte',
      felder: { bereiche: liste('technologieradar', ['Plattformen', 'Daten und KI', 'Fabrik und IoT', 'Entwicklung und Betrieb']) },
      daten: { spalten: [{ k: 'name', label: 'Technologie', typ: 'text' }, { k: 'bereich', label: 'Bereich', typ: 'text' }, { k: 'ring', label: 'Ring', typ: 'auswahl' }, { k: 'bewegung', label: 'Bewegung', typ: 'auswahl' }],
        zeilen: [['ERP aus der Cloud', 'Plattformen', 'einsetzen', 'rein'], ['Integration als Dienst', 'Plattformen', 'einsetzen', 'neu'], ['Low-Code für Fachbereiche', 'Plattformen', 'erproben', 'gleich'], ['Eigenbau in 4GL-Sprachen', 'Plattformen', 'zurückstellen', 'raus'],
          ['Datenplattform in der Cloud', 'Daten und KI', 'einsetzen', 'rein'], ['Ausfallvorhersage mit ML', 'Daten und KI', 'erproben', 'neu'], ['Generative KI für Angebote', 'Daten und KI', 'prüfen', 'neu'], ['Berichte aus Tabellen', 'Daten und KI', 'zurückstellen', 'raus'],
          ['IoT-Gateway', 'Fabrik und IoT', 'einsetzen', 'rein'], ['OPC UA', 'Fabrik und IoT', 'einsetzen', 'gleich'], ['Edge-Rechnen in der Halle', 'Fabrik und IoT', 'erproben', 'gleich'], ['Digitaler Zwilling der Pumpe', 'Fabrik und IoT', 'prüfen', 'neu'],
          ['Infrastruktur als Code', 'Entwicklung und Betrieb', 'einsetzen', 'gleich'], ['Container-Plattform', 'Entwicklung und Betrieb', 'erproben', 'rein'], ['Serverlose Dienste', 'Entwicklung und Betrieb', 'prüfen', 'gleich'], ['Manuelle Bereitstellung', 'Entwicklung und Betrieb', 'zurückstellen', 'raus']] }
    });
    /* 6 Abhängigkeitsmatrix: Zeile hängt von Spalte ab, Stärke 1 bis 3 */
    const E = ['Cloud-Landezone', 'Werksnetze', 'Identität', 'Integrationsplattform', 'Stammdaten', 'ERP', 'MES', 'Datenplattform', 'Kundenportal', 'Ferndiagnose', 'Service-App'];
    const M = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 2, 0, 3, 0, 0, 0, 0, 0], [2, 0, 2, 3, 3, 0, 2, 0, 0, 0, 0], [0, 3, 0, 2, 2, 3, 0, 0, 0, 0, 0], [3, 0, 0, 2, 0, 2, 2, 0, 0, 0, 0],
      [0, 0, 3, 2, 0, 2, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 1, 3, 2, 0, 0], [0, 0, 2, 0, 0, 2, 0, 0, 0, 2, 0]];
    const ds = neu('dsm', {
      titel: 'Stammdaten, ERP und MES hängen wechselseitig voneinander ab und müssen als ein Block migrieren', untertitel: 'Abhängigkeiten zwischen Bausteinen der Zielarchitektur, Stärke 1 (gering) bis 3 (hoch)', quelle: 'Architekturanalyse, Beispieldaten',
      felder: { gruppen: '5-7', sortieren: false },
      daten: { spalten: [{ k: 'element', label: 'Element', typ: 'text' }].concat(E.map((e, i) => ({ k: 'e' + i, label: e, typ: 'zahl' }))), zeilen: E.map((e, i) => [e].concat(M[i].map((v) => v || ''))) }
    });
    /* 7 Migrationswellen */
    const mw = neu('migrationswellen', {
      titel: 'Drei Wellen bringen 16 von 19 Anwendungen bis Ende 2029 auf die Zielplattform, das ERP zuletzt', untertitel: 'Migration der Anwendungen auf SaaS, die Cloud-Landezone und das Standard-ERP', quelle: 'Migrationsplanung, Beispielinhalte',
      felder: { wellen: liste('migrationswellen', ['Welle 1  ·  bis Q4 2027', 'Welle 2  ·  bis Q4 2028', 'Welle 3  ·  bis Q4 2029']), bleibtText: tx('migrationswellen')('bleibt im Werk') },
      daten: { spalten: [{ k: 'anwendung', label: 'Anwendung', typ: 'text' }, { k: 'welle', label: 'Welle', typ: 'zahl' }, { k: 'ziel', label: 'Ziel', typ: 'text' }, { k: 'kritikalitaet', label: 'Kritikalität', typ: 'text' }],
        zeilen: [['Intranet', 1, 'SaaS', 'niedrig'], ['Reisekosten', 1, 'SaaS', 'niedrig'], ['Dateiablage', 1, 'SaaS', 'niedrig'], ['Archivsystem', 1, 'SaaS', 'niedrig'], ['Lieferantenportal', 1, 'SaaS', 'mittel'], ['Zeiterfassung', 1, 'SaaS', 'mittel'],
          ['CRM', 2, 'SaaS', 'mittel'], ['Personalverwaltung', 2, 'SaaS', 'mittel'], ['Service-Datenbank', 2, 'Landezone', 'mittel'], ['Qualitätsdatenbank', 2, 'Landezone', 'mittel'], ['Produktdatenmanagement', 2, 'Landezone', 'hoch'],
          ['ERP-Altsystem', 3, 'Standard-ERP', 'hoch'], ['Angebotsmakros', 3, 'Standard-ERP', 'mittel'], ['Lagerverwaltung', 3, 'Standard-ERP', 'hoch'], ['Bedarfsplanung', 3, 'Standard-ERP', 'hoch'], ['Fertigungsleitstand', 3, 'Landezone', 'hoch'],
          ['Maschinensteuerungen', 0, 'Werk', 'hoch'], ['Prüfstände', 0, 'Werk', 'hoch'], ['CAD-Arbeitsplätze', 0, 'Werk', 'mittel']] }
    });
    /* 8 Business Case des Programms */
    const bc = neu('businesscase', {
      titel: 'Die Investition von 12,8 Mio. Euro macht sich nach gut fünf Jahren bezahlt', untertitel: 'Investitionen, zusätzliche laufende Kosten und Nutzen des Programms je Jahr in Mio. Euro', quelle: 'Business Case IT-Strategie 2030, Beispieldaten',
      felder: { einheit: tx('businesscase')('Mio. Euro'), dec: 1, zins: 6, kennzahlen: true },
      daten: { spalten: [{ k: 'jahr', label: 'Jahr', typ: 'text' }, { k: 'investition', label: 'Investition', typ: 'zahl' }, { k: 'kosten', label: 'Laufende Kosten', typ: 'zahl' }, { k: 'nutzen', label: 'Nutzen', typ: 'zahl' }],
        zeilen: [['2027', 3.8, 0.4, 0.3], ['2028', 4.6, 0.9, 1.6], ['2029', 3.2, 1.3, 3.4], ['2030', 0.8, 1.5, 5.8], ['2031', 0.4, 1.6, 6.8], ['2032', 0, 1.6, 7.2], ['2033', 0, 1.6, 7.4]] }
    });
    /* 9 Sunburst: Betriebskosten nach Bereich, TIME-Feld und Anwendung (gleiche Werte wie im Anwendungsportfolio) */
    const sb = neu('sunburst', {
      titel: 'Ein Drittel der Betriebskosten fließt in Kernprozesse, 2,4 Mio. Euro allein ins ERP-Altsystem', untertitel: 'IT-Betriebskosten 2026 nach Bereich, TIME-Feld und Anwendung, in Mio. Euro', quelle: 'Anwendungsinventar 2026, Beispieldaten',
      felder: { einheit: tx('sunburst')('Mio. Euro'), dec: 2, mitteText: '2026', top: 6 },
      daten: { spalten: [{ k: 'ebene1', label: 'Bereich', typ: 'text' }, { k: 'ebene2', label: 'TIME-Feld', typ: 'text' }, { k: 'ebene3', label: 'Anwendung', typ: 'text' }, { k: 'wert', label: 'Mio. Euro', typ: 'zahl' }],
        zeilen: [['Kernprozesse', 'Migrieren', 'ERP-Altsystem', 2.4], ['Kernprozesse', 'Migrieren', 'Angebotsmakros', 0.3], ['Kernprozesse', 'Investieren', 'Lagerverwaltung', 0.5], ['Kernprozesse', 'Eliminieren', 'Lieferantenportal', 0.25],
          ['Fertigung', 'Investieren', 'CAD-Arbeitsplätze', 1.1], ['Fertigung', 'Investieren', 'Produktdatenmanagement', 0.9], ['Fertigung', 'Migrieren', 'Fertigungsleitstand', 0.8], ['Fertigung', 'Migrieren', 'Qualitätsdatenbank', 0.35],
          ['Verwaltung', 'Tolerieren', 'E-Mail und Zusammenarbeit', 0.6], ['Verwaltung', 'Tolerieren', 'Personalverwaltung', 0.4], ['Verwaltung', 'Tolerieren', 'Zeiterfassung', 0.2],
          ['Verwaltung', 'Eliminieren', 'Archivsystem', 0.5], ['Verwaltung', 'Eliminieren', 'Dateiablage', 0.4], ['Verwaltung', 'Eliminieren', 'Intranet', 0.3], ['Verwaltung', 'Eliminieren', 'Reisekosten', 0.15],
          ['Vertrieb', 'Investieren', 'CRM', 0.7], ['Vertrieb', 'Migrieren', 'Service-Datenbank', 0.4]] }
    });
    /* 10 Strategiehaus */
    const S = tx('strategiehaus');
    const sh = neu('strategiehaus', {
      titel: 'Ein ERP, ein MES, eine Datenplattform: Vier Säulen tragen die IT-Strategie 2030', untertitel: 'Strategiehaus der IT 2027 bis 2030', quelle: 'IT-Strategie 2030, Entwurf für die Geschäftsführung',
      felder: { vision: S('Jede Pumpe vernetzt, die IT im Takt der Fabrik'), ambition: S('Bis 2030 ein ERP, ein MES und eine Datenplattform für alle vier Werke'),
        saeulen: [{ titel: S('Ein digitaler Kern'), inhalte: liste('strategiehaus', ['Standard-ERP für alle Werke', 'Stammdaten aus einer Hand', 'Altsystem abgeschaltet'], ';'), ziel: S('ERP-Altsystem Ende 2029 aus') },
          { titel: S('Vernetzte Werke'), inhalte: liste('strategiehaus', ['MES in allen Werken', 'Maschinendaten in Echtzeit', 'Qualität digital geprüft'], ';'), ziel: S('4 von 4 Werken am MES') },
          { titel: S('Service mit Daten'), inhalte: liste('strategiehaus', ['Kundenportal', 'Ferndiagnose', 'Ausfallvorhersage'], ';'), ziel: S('5.000 Pumpen vernetzt') },
          { titel: S('Schlank betrieben'), inhalte: liste('strategiehaus', ['Cloud zuerst', 'SaaS vor eigenem Betrieb', 'Automatisierter Betrieb'], ';'), ziel: S('5 Altanwendungen abgeschaltet') }],
        befaehiger: liste('strategiehaus', ['Architekturboard', 'Produktteams mit Fachbereich', 'Kompetenz in Cloud und Daten', 'Partnersteuerung'], ';'), werte: liste('strategiehaus', ['Standard vor Eigenbau', 'Wirkung vor Technik', 'Gemeinsam mit den Werken'], ';') }
    });
    const gs = [cm, tm, wk, za, tr, ds, mw, bc, sb, sh];
    /* Bildunterschriften für Präsentation, Video und Lesefassung, je Schritt des Moduls */
    const UT = {
      capabilitymap: [['Ausgangslage', 'Jede Kachel ist eine Fähigkeit: gefüllt der Reifegrad heute, gerahmt die Stufen bis zum Ziel 2030.'], ['Vertrieb', 'Das Kundenportal fehlt fast ganz, Angebote entstehen noch in Tabellen.'],
        ['Service', 'Ferndiagnose steht bei Stufe 1, das Ziel ist Stufe 4.'], ['Entwicklung', 'Nur das Variantenmanagement liegt zwei Stufen unter dem Ziel.'], ['Fertigung', 'Maschinendaten und Fertigungssteuerung haben die größten Lücken der Fabrik.'],
        ['Lieferkette', 'Die Bedarfsplanung muss zwei Stufen aufholen, Versand ist schon auf Ziel.'], ['Verwaltung', 'Die Verwaltung hat keine große Lücke: Hier reicht Pflege statt Umbau.']],
      time: [['Felder', 'Oben steht hoher fachlicher Wert, rechts guter technischer Zustand.'], ['Anwendungen', '17 Anwendungen, die Kreisgröße zeigt die Betriebskosten je Jahr.'],
        ['Kosten je Feld', '4,25 von 10,25 Mio. Euro fließen in fünf Anwendungen, die migriert werden müssen.'], ['Gesamtbild', 'Allein das ERP-Altsystem kostet 2,4 Mio. Euro im Jahr, fünf Anwendungen können weg.']],
      wardley: [['Ausgangslage', 'Oben steht, was der Kunde sieht, rechts, was als Massenware zu haben ist.'], ['Wertkette', 'Der Pumpenservice braucht Portal, Ausfallvorhersage, Plattform und Rechenleistung.'],
        ['Erwartete Entwicklung', 'Die Ausfallvorhersage ist Neuland und unser Unterschied: Sie bauen wir selbst.']],
      zielarchitektur: [['Ausgangslage', 'Fünf Schichten, jede Kachel zeigt, ob ein Baustein neu kommt, wächst, bleibt oder geht.'], ['Kanäle', 'Kundenportal und Service-App kommen neu, das Intranet geht bis Ende 2027.'],
        ['Anwendungen', 'Ein Standard-ERP ersetzt das Altsystem bis Ende 2029.'], ['Fertigung', 'Ein MES und die Maschinendaten lösen den alten Fertigungsleitstand ab.'],
        ['Daten und Integration', 'Integrations- und Datenplattform verbinden alle Bausteine.'], ['Infrastruktur', 'Die Cloud-Landezone kommt, das eigene Rechenzentrum wird halbiert.']],
      technologieradar: [['Ausgangslage', 'Vier Bereiche, vier Ringe: Je weiter innen, desto verbindlicher ist der Einsatz.'], ['einsetzen', 'Sechs Technologien sind gesetzt, darunter ERP aus der Cloud und das IoT-Gateway.'],
        ['erproben', 'Vier werden erprobt, etwa die Ausfallvorhersage mit maschinellem Lernen.'], ['prüfen', 'Generative KI und der digitale Zwilling werden zunächst geprüft.'], ['zurückstellen', 'Eigenbau in 4GL-Sprachen und manuelle Bereitstellung laufen aus.']],
      dsm: [['Abhängigkeiten', 'Jeder Punkt heißt: Die Zeile braucht die Spalte, unterhalb der Diagonale passt die Reihenfolge.'], ['Rückkopplungen und Gruppen', 'Zwei Rückkopplungen verbinden Stammdaten, ERP und MES zu einem Block.'],
        ['Gesamtbild', 'Landezone, Identität und Integration kommen zuerst, der Kern folgt gemeinsam.']],
      migrationswellen: [['Ausgangslage', '19 Anwendungen, die Form zeigt die Kritikalität.'], ['Welle 1  ·  bis Q4 2027', 'Sechs Anwendungen mit niedriger oder mittlerer Kritikalität wechseln zuerst auf SaaS.'],
        ['Welle 2  ·  bis Q4 2028', 'Fünf weitere folgen, damit sind 58 % migriert.'], ['Welle 3  ·  bis Q4 2029', 'Zuletzt kommen ERP und Leitstand, dann sind 16 von 19 Anwendungen umgezogen.'], ['bleibt im Werk', 'Maschinensteuerungen, Prüfstände und CAD bleiben im Werk.']],
      businesscase: [['Ausgangslage', 'Gezeigt sind Investitionen, laufende Kosten und Nutzen des Programms je Jahr.'], ['Investitionen und Kosten', '11,6 der 12,8 Mio. Euro Investition fallen von 2027 bis 2029 an.'],
        ['Nutzen', 'Der Nutzen wächst bis 2033 auf 7,4 Mio. Euro im Jahr.'], ['Kumulierter Saldo', 'Der Saldo erreicht 2029 seinen Tiefpunkt bei minus 8,9 Mio. Euro.'], ['Amortisation', 'Nach 5,1 Jahren ist das Programm bezahlt, der Kapitalwert liegt bei 6,5 Mio. Euro.']],
      sunburst: [['Ausgangslage', 'Innen stehen die Bereiche, in der Mitte die TIME-Felder, außen die 17 Anwendungen.'], ['Bereiche', 'Kernprozesse und Fertigung binden zusammen 6,6 von 10,25 Mio. Euro.'],
        ['TIME-Felder', 'In den Kernprozessen entfallen 2,7 Mio. Euro auf Anwendungen, die migriert werden müssen.'], ['Anwendungen', 'Das ERP-Altsystem ist mit 2,4 Mio. Euro die mit Abstand größte Position.']],
      strategiehaus: [['Vision', 'Die Vision: jede Pumpe vernetzt, die IT im Takt der Fabrik.'], ['Ambition', 'Bis 2030 ein ERP, ein MES und eine Datenplattform für alle vier Werke.'],
        ['Säulen', 'Vier Säulen mit messbarem Ziel, vom digitalen Kern bis zum schlanken Betrieb.'], ['Fundament', 'Architekturboard, Produktteams und Kompetenzaufbau tragen die Umsetzung.']]
    };
    gs.forEach((g) => { if (UT[g.modul]) ut(g, UT[g.modul]); });
    return gs;
  }
});
