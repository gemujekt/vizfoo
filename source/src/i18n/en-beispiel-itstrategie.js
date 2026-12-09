/* Vizfoo · Englisch: Beispielprojekt IT-Strategie (src/examples/itstrategie.js). Anwendungen und Bausteine heißen in allen Modulen gleich. */
'use strict';
GS.I18N.add('en', {
  'Beispielprojekt IT-Strategie': 'IT strategy sample project',
  'Ein Pumpenhersteller ordnet seine IT neu: Reifegrad, Anwendungsportfolio, Zielarchitektur, Migrationswellen und Business Case': 'A pump manufacturer reorganizes its IT: maturity, application portfolio, target architecture, migration waves and business case'
});
GS.I18N.module('en', {
  capabilitymap: {
    'Acht große Reifegradlücken, sechs davon in Vertrieb, Service und Fertigung': 'Eight large maturity gaps, six of them in sales, service and manufacturing',
    'Fachliche Fähigkeiten nach Domänen, Reifegrad heute und Ziel 2030 auf fünf Stufen': 'Business capabilities by domain, maturity today and 2030 target on five levels',
    'Reifegradbewertung mit den Fachbereichen, Beispieldaten': 'Maturity assessment with the business units, sample data',
    'Vertrieb': 'Sales', 'Angebotskonfiguration': 'Quote configuration', 'Kundenportal': 'Customer portal', 'Kundenstammdaten': 'Customer master data',
    'Service': 'Service', 'Ferndiagnose': 'Remote diagnostics', 'Ersatzteilgeschäft': 'Spare parts business', 'Einsatzplanung': 'Field service scheduling',
    'Entwicklung': 'Engineering', 'Produktdaten': 'Product data', 'Simulation': 'Simulation', 'Variantenmanagement': 'Variant management',
    'Fertigung': 'Manufacturing', 'Fertigungssteuerung': 'Production control', 'Maschinendaten': 'Machine data', 'Qualitätsprüfung': 'Quality inspection', 'Instandhaltung': 'Maintenance',
    'Bedarfsplanung': 'Demand planning', 'Einkauf': 'Procurement', 'Lagerverwaltung': 'Warehouse management', 'Versand': 'Shipping',
    'Verwaltung': 'Administration', 'Rechnungswesen': 'Accounting', 'Controlling': 'Controlling', 'Personal': 'HR',
    'Jede Kachel ist eine Fähigkeit: gefüllt der Reifegrad heute, gerahmt die Stufen bis zum Ziel 2030.': 'Each tile is a capability: filled squares show maturity today, outlined squares the levels to the 2030 target.',
    'Das Kundenportal fehlt fast ganz, Angebote entstehen noch in Tabellen.': 'The customer portal is almost entirely missing, and quotes are still built in spreadsheets.',
    'Ferndiagnose steht bei Stufe 1, das Ziel ist Stufe 4.': 'Remote diagnostics is at level 1; the target is level 4.',
    'Nur das Variantenmanagement liegt zwei Stufen unter dem Ziel.': 'Only variant management is two levels below target.',
    'Maschinendaten und Fertigungssteuerung haben die größten Lücken der Fabrik.': 'Machine data and production control have the largest gaps on the shop floor.',
    'Die Bedarfsplanung muss zwei Stufen aufholen, Versand ist schon auf Ziel.': 'Demand planning has to catch up two levels; shipping is already on target.',
    'Die Verwaltung hat keine große Lücke: Hier reicht Pflege statt Umbau.': 'Administration has no large gap, so maintenance is enough instead of a rebuild.'
  },
  time: {
    'Vier von zehn Euro Betriebskosten stecken in fünf Anwendungen, die wir migrieren müssen': 'Four in ten euros of operating cost sit in five applications that we must migrate',
    'Anwendungen nach fachlichem Wert und technischem Zustand, Kreisgröße nach Betriebskosten in Mio. Euro je Jahr': 'Applications by business value and technical condition, circle size by operating cost in EUR m per year',
    'Anwendungsinventar 2026, Beispieldaten': 'Application inventory 2026, sample data',
    'ERP-Altsystem': 'Legacy ERP', 'Fertigungsleitstand': 'Shop floor control', 'Angebotsmakros': 'Quote macros', 'Service-Datenbank': 'Service database', 'Qualitätsdatenbank': 'Quality database',
    'CAD-Arbeitsplätze': 'CAD workstations', 'Produktdatenmanagement': 'Product data management', 'CRM': 'CRM', 'Lagerverwaltung': 'Warehouse management',
    'E-Mail und Zusammenarbeit': 'Email and collaboration', 'Personalverwaltung': 'HR administration', 'Zeiterfassung': 'Time tracking',
    'Archivsystem': 'Archive system', 'Dateiablage': 'File shares', 'Intranet': 'Intranet', 'Lieferantenportal': 'Supplier portal', 'Reisekosten': 'Travel expenses',
    'Oben steht hoher fachlicher Wert, rechts guter technischer Zustand.': 'High business value is at the top, good technical condition on the right.',
    '17 Anwendungen, die Kreisgröße zeigt die Betriebskosten je Jahr.': '17 applications; the circle size shows the operating cost per year.',
    '4,25 von 10,25 Mio. Euro fließen in fünf Anwendungen, die migriert werden müssen.': 'EUR 4.25m of EUR 10.25m goes into five applications that need to be migrated.',
    'Allein das ERP-Altsystem kostet 2,4 Mio. Euro im Jahr, fünf Anwendungen können weg.': 'The legacy ERP alone costs EUR 2.4m a year, and five applications can go.'
  },
  wardley: {
    'Die Ausfallvorhersage bauen wir selbst, Plattform, Identität und Rechenleistung kaufen wir': 'We build failure prediction ourselves and buy the platform, identity and compute',
    'Wertkette des neuen Pumpenservice nach Sichtbarkeit für den Kunden und Reifegrad': 'Value chain of the new pump service by visibility to the customer and evolution',
    'Strategieworkshop IT und Service, Beispielinhalte': 'IT and service strategy workshop, sample content',
    'sichtbar': 'visible', 'Pumpenservice mit Ferndiagnose': 'Pump service with remote diagnostics', 'Ausfallvorhersage': 'Failure prediction', 'Auftragsdaten': 'Order data',
    'Hydraulikmodelle': 'Hydraulic models', 'IoT-Plattform': 'IoT platform', 'Mobilfunk': 'Mobile network',
    'Oben steht, was der Kunde sieht, rechts, was als Massenware zu haben ist.': 'What the customer sees is at the top; what is available as a commodity is on the right.',
    'Der Pumpenservice braucht Portal, Ausfallvorhersage, Plattform und Rechenleistung.': 'The pump service needs a portal, failure prediction, a platform and compute.',
    'Die Ausfallvorhersage ist Neuland und unser Unterschied: Sie bauen wir selbst.': 'Failure prediction is new ground and our differentiator, so we build it ourselves.'
  },
  zielarchitektur: {
    'Acht neue Bausteine, drei Ablösungen: ERP und MES bilden den neuen Kern der Architektur': 'Eight new components, three replacements: ERP and MES form the new core of the architecture',
    'Zielarchitektur 2030 nach Schichten, Veränderung gegenüber heute': 'Target architecture 2030 by layer, change compared with today',
    'Identität und Zugriff': 'Identity and access', 'IT-Sicherheit': 'IT security', 'Betrieb und Monitoring': 'Operations and monitoring', 'Datenschutz': 'Data protection',
    'Kanäle': 'Channels', 'Kundenportal': 'Customer portal', 'mit Ferndiagnose': 'with remote diagnostics', 'Service-App': 'Service app', 'für Techniker': 'for technicians', 'Händlerportal': 'Dealer portal', 'Intranet': 'Intranet', 'bis Q4 2027': 'by Q4 2027',
    'Anwendungen': 'Applications', 'Standard-ERP': 'Standard ERP', 'ersetzt Altsystem': 'replaces legacy system', 'CRM mit Konfigurator': 'CRM with configurator', 'Produktdaten': 'Product data', 'ERP-Altsystem': 'Legacy ERP', 'bis Ende 2029': 'by end of 2029',
    'Fertigung': 'Manufacturing', 'MES': 'MES', 'ersetzt Leitstand': 'replaces control system', 'Maschinendaten': 'Machine data', 'Qualitätsprüfung': 'Quality inspection', 'Fertigungsleitstand': 'Shop floor control', 'bis Q2 2029': 'by Q2 2029',
    'Daten und Integration': 'Data and integration', 'Integrationsplattform': 'Integration platform', 'Datenplattform': 'Data platform', 'Stammdatenpflege': 'Master data maintenance',
    'Werksnetze': 'Plant networks', 'halbiert bis 2030': 'halved by 2030', 'Arbeitsplätze': 'Workplace devices',
    'Fünf Schichten, jede Kachel zeigt, ob ein Baustein neu kommt, wächst, bleibt oder geht.': 'Five layers; each tile shows whether a component is new, expanded, retained or replaced.',
    'Kundenportal und Service-App kommen neu, das Intranet geht bis Ende 2027.': 'The customer portal and service app are new, and the intranet goes by the end of 2027.',
    'Ein Standard-ERP ersetzt das Altsystem bis Ende 2029.': 'A standard ERP replaces the legacy system by the end of 2029.',
    'Ein MES und die Maschinendaten lösen den alten Fertigungsleitstand ab.': 'An MES and machine data replace the old shop floor control system.',
    'Integrations- und Datenplattform verbinden alle Bausteine.': 'The integration and data platforms connect all components.',
    'Die Cloud-Landezone kommt, das eigene Rechenzentrum wird halbiert.': 'The cloud landing zone arrives, and the in-house data center is halved.'
  },
  technologieradar: {
    'Cloud-ERP, Datenplattform und IoT-Gateway rücken in den Einsatz, Eigenbau wird zurückgestellt': 'Cloud ERP, data platform and IoT gateway move to adopt, while in-house builds go on hold',
    'Technologieradar der IT, Ausgabe Herbst 2026': 'IT technology radar, fall 2026 edition',
    'Plattformen': 'Platforms', 'Fabrik und IoT': 'Factory and IoT', 'Entwicklung und Betrieb': 'Development and operations',
    'ERP aus der Cloud': 'Cloud ERP', 'Integration als Dienst': 'Integration as a service', 'Low-Code für Fachbereiche': 'Low-code for business units', 'Eigenbau in 4GL-Sprachen': 'In-house builds in 4GL languages',
    'Datenplattform in der Cloud': 'Cloud data platform', 'Ausfallvorhersage mit ML': 'Failure prediction with ML', 'Generative KI für Angebote': 'Generative AI for quotes', 'Berichte aus Tabellen': 'Spreadsheet reporting',
    'IoT-Gateway': 'IoT gateway', 'OPC UA': 'OPC UA', 'Edge-Rechnen in der Halle': 'Edge computing on the shop floor', 'Digitaler Zwilling der Pumpe': 'Digital twin of the pump',
    'Infrastruktur als Code': 'Infrastructure as code', 'Container-Plattform': 'Container platform', 'Serverlose Dienste': 'Serverless services', 'Manuelle Bereitstellung': 'Manual deployment',
    'Vier Bereiche, vier Ringe: Je weiter innen, desto verbindlicher ist der Einsatz.': 'Four quadrants, four rings: the further in, the more binding the use.',
    'Sechs Technologien sind gesetzt, darunter ERP aus der Cloud und das IoT-Gateway.': 'Six technologies are set, including cloud ERP and the IoT gateway.',
    'Vier werden erprobt, etwa die Ausfallvorhersage mit maschinellem Lernen.': 'Four are on trial, such as failure prediction with machine learning.',
    'Generative KI und der digitale Zwilling werden zunächst geprüft.': 'Generative AI and the digital twin are assessed first.',
    'Eigenbau in 4GL-Sprachen und manuelle Bereitstellung laufen aus.': 'In-house builds in 4GL languages and manual deployment are phased out.'
  },
  dsm: {
    'Stammdaten, ERP und MES hängen wechselseitig voneinander ab und müssen als ein Block migrieren': 'Master data, ERP and MES depend on each other and must migrate as one block',
    'Abhängigkeiten zwischen Bausteinen der Zielarchitektur, Stärke 1 (gering) bis 3 (hoch)': 'Dependencies between components of the target architecture, strength 1 (low) to 3 (high)',
    'Cloud-Landezone': 'Cloud landing zone', 'Werksnetze': 'Plant networks', 'Integrationsplattform': 'Integration platform', 'Stammdaten': 'Master data', 'ERP': 'ERP', 'MES': 'MES',
    'Datenplattform': 'Data platform', 'Kundenportal': 'Customer portal', 'Ferndiagnose': 'Remote diagnostics', 'Service-App': 'Service app',
    'Jeder Punkt heißt: Die Zeile braucht die Spalte, unterhalb der Diagonale passt die Reihenfolge.': 'Each dot means the row needs the column; below the diagonal, the order works.',
    'Zwei Rückkopplungen verbinden Stammdaten, ERP und MES zu einem Block.': 'Two feedback loops tie master data, ERP and MES into one block.',
    'Landezone, Identität und Integration kommen zuerst, der Kern folgt gemeinsam.': 'Landing zone, identity and integration come first; the core follows together.'
  },
  migrationswellen: {
    'Drei Wellen bringen 16 von 19 Anwendungen bis Ende 2029 auf die Zielplattform, das ERP zuletzt': 'Three waves move 16 of 19 applications to the target platform by the end of 2029, ERP last',
    'Migration der Anwendungen auf SaaS, die Cloud-Landezone und das Standard-ERP': 'Migration of applications to SaaS, the cloud landing zone and the standard ERP',
    'Welle 1  ·  bis Q4 2027': 'Wave 1  ·  by Q4 2027', 'Welle 2  ·  bis Q4 2028': 'Wave 2  ·  by Q4 2028', 'Welle 3  ·  bis Q4 2029': 'Wave 3  ·  by Q4 2029', 'bleibt im Werk': 'stays in the plant',
    'Intranet': 'Intranet', 'Reisekosten': 'Travel expenses', 'Dateiablage': 'File shares', 'Archivsystem': 'Archive system', 'Lieferantenportal': 'Supplier portal', 'Zeiterfassung': 'Time tracking',
    'CRM': 'CRM', 'Personalverwaltung': 'HR administration', 'Service-Datenbank': 'Service database', 'Qualitätsdatenbank': 'Quality database', 'Produktdatenmanagement': 'Product data management',
    'ERP-Altsystem': 'Legacy ERP', 'Standard-ERP': 'Standard ERP', 'Angebotsmakros': 'Quote macros', 'Lagerverwaltung': 'Warehouse management', 'Bedarfsplanung': 'Demand planning', 'Fertigungsleitstand': 'Shop floor control',
    'Maschinensteuerungen': 'Machine controls', 'Werk': 'Plant', 'Prüfstände': 'Test benches', 'CAD-Arbeitsplätze': 'CAD workstations',
    '19 Anwendungen, die Form zeigt die Kritikalität.': '19 applications; the shape shows criticality.',
    'Sechs Anwendungen mit niedriger oder mittlerer Kritikalität wechseln zuerst auf SaaS.': 'Six applications of low or medium criticality move to SaaS first.',
    'Fünf weitere folgen, damit sind 58 % migriert.': 'Five more follow, bringing the migrated share to 58%.',
    'Zuletzt kommen ERP und Leitstand, dann sind 16 von 19 Anwendungen umgezogen.': 'ERP and the control system come last, and then 16 of 19 applications have moved.',
    'Maschinensteuerungen, Prüfstände und CAD bleiben im Werk.': 'Machine controls, test benches and CAD stay in the plant.'
  },
  businesscase: {
    'Die Investition von 12,8 Mio. Euro macht sich nach gut fünf Jahren bezahlt': 'The EUR 12.8m investment pays for itself after just over five years',
    'Investitionen, zusätzliche laufende Kosten und Nutzen des Programms je Jahr in Mio. Euro': 'Investments, additional running costs and benefits of the program per year in EUR m',
    'Business Case IT-Strategie 2030, Beispieldaten': 'Business case IT strategy 2030, sample data',
    'Gezeigt sind Investitionen, laufende Kosten und Nutzen des Programms je Jahr.': 'The chart shows the program’s investments, running costs and benefits per year.',
    '11,6 der 12,8 Mio. Euro Investition fallen von 2027 bis 2029 an.': 'EUR 11.6m of the EUR 12.8m investment falls between 2027 and 2029.',
    'Der Nutzen wächst bis 2033 auf 7,4 Mio. Euro im Jahr.': 'The benefit grows to EUR 7.4m a year by 2033.',
    'Der Saldo erreicht 2029 seinen Tiefpunkt bei minus 8,9 Mio. Euro.': 'The balance reaches its low point of minus EUR 8.9m in 2029.',
    'Nach 5,1 Jahren ist das Programm bezahlt, der Kapitalwert liegt bei 6,5 Mio. Euro.': 'After 5.1 years the program has paid for itself, with a net present value of EUR 6.5m.'
  },
  sunburst: {
    'Ein Drittel der Betriebskosten fließt in Kernprozesse, 2,4 Mio. Euro allein ins ERP-Altsystem': 'A third of operating cost goes into core processes, EUR 2.4m into the legacy ERP alone',
    'IT-Betriebskosten 2026 nach Bereich, TIME-Feld und Anwendung, in Mio. Euro': 'IT operating cost 2026 by area, TIME quadrant and application, in EUR m',
    'Anwendungsinventar 2026, Beispieldaten': 'Application inventory 2026, sample data', 'TIME-Feld': 'TIME quadrant', 'Anwendung': 'Application',
    'Kernprozesse': 'Core processes', 'Fertigung': 'Manufacturing', 'Verwaltung': 'Administration', 'Vertrieb': 'Sales',
    'Migrieren': 'Migrate', 'Investieren': 'Invest', 'Tolerieren': 'Tolerate', 'Eliminieren': 'Eliminate',
    'ERP-Altsystem': 'Legacy ERP', 'Angebotsmakros': 'Quote macros', 'Lagerverwaltung': 'Warehouse management', 'Lieferantenportal': 'Supplier portal',
    'CAD-Arbeitsplätze': 'CAD workstations', 'Produktdatenmanagement': 'Product data management', 'Fertigungsleitstand': 'Shop floor control', 'Qualitätsdatenbank': 'Quality database',
    'E-Mail und Zusammenarbeit': 'Email and collaboration', 'Personalverwaltung': 'HR administration', 'Zeiterfassung': 'Time tracking', 'Archivsystem': 'Archive system', 'Dateiablage': 'File shares',
    'Intranet': 'Intranet', 'Reisekosten': 'Travel expenses', 'CRM': 'CRM', 'Service-Datenbank': 'Service database',
    'TIME-Felder': 'TIME quadrants', 'Anwendungen': 'Applications',
    'Innen stehen die Bereiche, in der Mitte die TIME-Felder, außen die 17 Anwendungen.': 'The inner ring shows the areas, the middle ring the TIME quadrants, the outer ring the 17 applications.',
    'Kernprozesse und Fertigung binden zusammen 6,6 von 10,25 Mio. Euro.': 'Core processes and manufacturing together tie up EUR 6.6m of EUR 10.25m.',
    'In den Kernprozessen entfallen 2,7 Mio. Euro auf Anwendungen, die migriert werden müssen.': 'In core processes, EUR 2.7m goes to applications that need to be migrated.',
    'Das ERP-Altsystem ist mit 2,4 Mio. Euro die mit Abstand größte Position.': 'At EUR 2.4m, the legacy ERP is by far the largest item.'
  },
  strategiehaus: {
    'Ein ERP, ein MES, eine Datenplattform: Vier Säulen tragen die IT-Strategie 2030': 'One ERP, one MES, one data platform: four pillars support the 2030 IT strategy',
    'Strategiehaus der IT 2027 bis 2030': 'IT strategy house 2027 to 2030', 'IT-Strategie 2030, Entwurf für die Geschäftsführung': 'IT strategy 2030, draft for the executive board',
    'Jede Pumpe vernetzt, die IT im Takt der Fabrik': 'Every pump connected, IT in step with the factory',
    'Bis 2030 ein ERP, ein MES und eine Datenplattform für alle vier Werke': 'By 2030, one ERP, one MES and one data platform for all four plants',
    'Ein digitaler Kern': 'One digital core', 'Standard-ERP für alle Werke': 'Standard ERP for all plants', 'Stammdaten aus einer Hand': 'One source for master data', 'Altsystem abgeschaltet': 'Legacy system shut down', 'ERP-Altsystem Ende 2029 aus': 'Legacy ERP off by end of 2029',
    'Vernetzte Werke': 'Connected plants', 'MES in allen Werken': 'MES in all plants', 'Maschinendaten in Echtzeit': 'Machine data in real time', 'Qualität digital geprüft': 'Quality inspected digitally', '4 von 4 Werken am MES': '4 of 4 plants on the MES',
    'Service mit Daten': 'Data-driven service', 'Kundenportal': 'Customer portal', 'Ferndiagnose': 'Remote diagnostics', 'Ausfallvorhersage': 'Failure prediction', '5.000 Pumpen vernetzt': '5,000 pumps connected',
    'Schlank betrieben': 'Lean operations', 'Cloud zuerst': 'Cloud first', 'SaaS vor eigenem Betrieb': 'SaaS before self-hosting', 'Automatisierter Betrieb': 'Automated operations', '5 Altanwendungen abgeschaltet': '5 legacy apps retired',
    'Architekturboard': 'Architecture board', 'Produktteams mit Fachbereich': 'Product teams with the business', 'Kompetenz in Cloud und Daten': 'Cloud and data skills', 'Partnersteuerung': 'Partner management',
    'Standard vor Eigenbau': 'Standard before custom', 'Wirkung vor Technik': 'Impact before technology', 'Gemeinsam mit den Werken': 'Together with the plants',
    'Die Vision: jede Pumpe vernetzt, die IT im Takt der Fabrik.': 'The vision: every pump connected, IT in step with the factory.',
    'Bis 2030 ein ERP, ein MES und eine Datenplattform für alle vier Werke.': 'By 2030, one ERP, one MES and one data platform for all four plants.',
    'Vier Säulen mit messbarem Ziel, vom digitalen Kern bis zum schlanken Betrieb.': 'Four pillars with measurable targets, from the digital core to lean operations.',
    'Architekturboard, Produktteams und Kompetenzaufbau tragen die Umsetzung.': 'The architecture board, product teams and skills development carry the implementation.'
  }
});
