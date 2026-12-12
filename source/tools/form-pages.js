// Erzeugt aus dem Modulkatalog (tools/catalog.js) eine statische Seite je Form, auf Englisch und Deutsch, für GitHub Pages.
// Aufruf: node tools/form-pages.js [--ziel ORDNER] [--nur key1,key2] [--katalog DATEI] [--app] [--edition ORDNER]
//   --ziel     Zielordner (Standard ../site, also site/ im Repo; liegt in .gitignore)
//   --nur      nur diese Formen (für schnelle Läufe; Übersicht und Sitemap enthalten dann nur sie)
//   --katalog  Katalog (Standard dist/catalog.json neben der App)
//   --app      die gebaute App als index.html in den Zielordner kopieren (lokale Vorschau; im Release liegt sie schon dort)
// Ergebnis: forms/<key>/index.html (englisch), de/forms/<key>/index.html (deutsch), forms/index.html und de/forms/index.html
//   als Übersicht nach Gruppen, forms/forms.css, forms/favicon.svg, sitemap.xml. Bilder je Form und Sprache: <key>.webp (Seite),
//   <key>.jpg (og:image) und <key>-small.webp (Übersicht), gezeichnet wie tools/modulbild.js in der Standardgestaltung.
// Die Seiten haben kein JavaScript und laden nichts von außen (Systemschriften). Absolute Adressen gibt es nur für canonical,
//   hreflang, og:image, Sitemap und die Links auf GitHub und das Handbuch.
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

/* ---------------------------------------------------------------- Einstellungen */
const SITE = 'https://gemujekt.github.io/vizfoo/';
const REPO = 'https://github.com/gemujekt/vizfoo';
/* Adresse der Seite „Legal notice and privacy“ (Impressum und Datenschutz). Leer: der Link entfällt. */
const LEGAL_URL = '';
const BREITE = 1200, BREITE_KLEIN = 480, Q_WEBP = 0.82, Q_JPEG = 0.8;

/* Suchbegriffe: so heißen die Formen, wenn Menschen danach suchen. Ohne Eintrag gilt der Name aus der App.
   [englisch, deutsch]; ein leerer deutscher Eintrag übernimmt den deutschen Namen der App. */
const SUCHNAMEN = {
  saeulen: ['Grouped and stacked column chart', 'Gruppiertes und gestapeltes Säulendiagramm'],
  balken: ['Ranked bar chart', 'Balkendiagramm als Rangfolge'],
  linie: ['Line chart with target line', 'Liniendiagramm mit Zielwert'],
  flaeche: ['Stacked area chart', 'Gestapeltes Flächendiagramm'],
  wasserfall: ['Waterfall chart', 'Wasserfalldiagramm'],
  planist: ['Plan vs. actual chart (IBCS)', 'Plan-Ist-Diagramm (IBCS)'],
  streuung: ['Scatter plot and bubble chart', 'Streudiagramm und Blasendiagramm'],
  heatmap: ['Heatmap', 'Heatmap'],
  kalender: ['Calendar heatmap', 'Kalender-Heatmap'],
  sankey: ['Sankey diagram', 'Sankey-Diagramm'],
  treemap: ['Treemap', 'Treemap'],
  verteilung: ['Histogram', 'Histogramm'],
  boxplot: ['Box plot', 'Boxplot'],
  neigung: ['Slope chart', 'Steigungsdiagramm (Slope Chart)'],
  hantel: ['Dumbbell chart', 'Hanteldiagramm'],
  bullet: ['Bullet chart', 'Bullet-Diagramm'],
  spinne: ['Radar chart for maturity', 'Netzdiagramm für Reifegrade'],
  vielfache: ['Small multiples', 'Small Multiples'],
  logskala: ['Log scale chart', 'Diagramm mit Log-Skala'],
  c4: ['C4 model diagram', 'C4-Diagramm'],
  bahnen: ['Swimlane diagram', 'Swimlane-Diagramm'],
  zustand: ['State machine diagram', 'Zustandsdiagramm'],
  hierarchie: ['Org chart', 'Organigramm'],
  matrix: ['2×2 matrix', 'Vier-Felder-Matrix'],
  eisberg: ['Iceberg diagram', 'Eisbergmodell'],
  explosion: ['Exploded view diagram', 'Explosionsdarstellung'],
  vorhernachher: ['Before and after slider', 'Vorher-Nachher-Vergleich mit Schieber'],
  entscheidungsbaum: ['Decision tree', 'Entscheidungsbaum'],
  liniennetz: ['Transit map roadmap', 'Roadmap als Liniennetzplan'],
  kpi: ['KPI tiles with sparklines', 'KPI-Kacheln mit Sparklines'],
  risikomatrix: ['Risk heat map', 'Risikomatrix'],
  kernbotschaft: ['Pyramid principle slide', 'Pyramidenprinzip'],
  scqa: ['SCQA storyline', 'SCQA-Storyline'],
  werttreiber: ['Value driver tree', 'Werttreiberbaum'],
  roadmap: ['Roadmap with workstreams and milestones', 'Roadmap mit Arbeitssträngen und Meilensteinen'],
  mekko: ['Marimekko chart', 'Marimekko-Diagramm'],
  fuenfkraefte: ['Five forces analysis', 'Fünf-Kräfte-Analyse'],
  raci: ['RACI matrix', 'RACI-Matrix'],
  tornado: ['Tornado chart', 'Tornado-Diagramm'],
  faecher: ['Fan chart', 'Fächerdiagramm'],
  stakeholder: ['Stakeholder map', 'Stakeholder-Landkarte'],
  marktgroesse: ['TAM SAM SOM chart', 'TAM-SAM-SOM-Diagramm'],
  waffel: ['Waffle chart', 'Waffeldiagramm'],
  isotype: ['Isotype pictogram chart', 'Piktogrammdiagramm (Isotype)'],
  streifen: ['Stripes chart', 'Streifendiagramm'],
  rangverlauf: ['Bump chart', 'Rangverlauf (Bump Chart)'],
  likert: ['Likert scale chart', 'Likert-Diagramm'],
  venn: ['Venn diagram', 'Venn-Diagramm'],
  ringe: ['Progress rings', 'Fortschrittsringe'],
  kamm: ['Ridgeline plot', 'Ridgeline-Diagramm'],
  kohorte: ['Cohort analysis chart', 'Kohortenanalyse'],
  pareto: ['Pareto chart', 'Pareto-Diagramm'],
  kontrollkarte: ['Control chart', 'Regelkarte'],
  korrelation: ['Correlation matrix', 'Korrelationsmatrix'],
  konfidenz: ['Confidence interval chart', 'Diagramm mit Konfidenzintervallen'],
  effizienz: ['Efficient frontier chart', 'Effizienzgrenze'],
  sunburst: ['Sunburst chart', 'Sunburst-Diagramm'],
  vergleichsprofil: ['Polarity profile', 'Polaritätsprofil'],
  earnedvalue: ['Earned value chart', 'Earned-Value-Diagramm'],
  swot: ['SWOT analysis', 'SWOT-Analyse'],
  umfeld: ['PESTEL analysis', 'PESTEL-Analyse'],
  bowtie: ['Bowtie diagram', 'Bowtie-Diagramm'],
  strategielandkarte: ['Strategy map', 'Strategielandkarte'],
  kundenreise: ['Customer journey map', 'Customer Journey Map'],
  dsm: ['Design structure matrix (DSM)', 'Abhängigkeitsmatrix (DSM)'],
  horizonte: ['Three horizons model', 'Drei-Horizonte-Modell'],
  profitpool: ['Profit pool chart', 'Profit-Pool-Diagramm'],
  kostenkurve: ['Marginal abatement cost curve', 'Maßnahmenkostenkurve (MAC-Kurve)'],
  wachstumsmatrix: ['Growth-share matrix', 'Wachstums-Marktanteils-Matrix'],
  horizont: ['Horizon chart', 'Horizontgraph'],
  zyklus: ['Radial line chart', 'Radiales Liniendiagramm'],
  index: ['Indexed line chart', 'Indexierter Verlauf (Basis 100)'],
  stufen: ['Step chart', 'Stufendiagramm'],
  spanne: ['Range chart with mean', 'Verlauf mit Spanne und Mittelwert'],
  tacho: ['Gauge chart', 'Tachodiagramm'],
  parallel: ['Parallel coordinates chart', 'Parallele Koordinaten'],
  radialbalken: ['Radial bar chart', 'Radiales Balkendiagramm'],
  donut: ['Donut chart', 'Donut-Diagramm'],
  alluvial: ['Alluvial diagram', 'Alluvial-Diagramm'],
  icicle: ['Icicle chart', 'Icicle-Diagramm'],
  kreispackung: ['Circle packing chart', 'Kreispackung'],
  burndown: ['Burndown chart', 'Burndown-Chart'],
  kumuliert: ['Cumulative flow diagram', 'Cumulative Flow Diagram (CFD)'],
  topo: ['Contour map of data', 'Datenlandschaft mit Höhenlinien'],
  hexbin: ['Hexbin chart', 'Hexbin-Diagramm'],
  violine: ['Violin plot', 'Violinplot'],
  schwarm: ['Beeswarm plot', 'Bienenschwarmdiagramm'],
  lorenz: ['Lorenz curve', 'Lorenzkurve'],
  streumatrix: ['Scatterplot matrix', 'Streudiagramm-Matrix'],
  dreieck: ['Ternary plot', 'Ternärdiagramm'],
  regression: ['Regression chart with residuals', 'Regressionsdiagramm mit Residuen'],
  chord: ['Chord diagram', 'Chord-Diagramm'],
  radialbaum: ['Radial tree', 'Radialer Baum'],
  bogen: ['Arc diagram', 'Bogendiagramm'],
  ampelband: ['RAG status timeline', 'Ampelband'],
  themenfluss: ['Streamgraph', 'Streamgraph (Themenfluss)'],
  renditedreieck: ['Return triangle', 'Renditedreieck'],
  upset: ['UpSet plot', 'UpSet-Diagramm'],
  konversion: ['Conversion funnel', 'Konversionstrichter'],
  bilanz: ['Balance sheet chart', 'Bilanzstruktur'],
  quantilpunkte: ['Quantile dot plot', 'Quantil-Punktdiagramm'],
  verweildauer: ['Survival curve', 'Überlebenskurve'],
  pfadstreuung: ['Connected scatter plot', 'Verbundenes Streudiagramm'],
  clustermatrix: ['Cluster heatmap', 'Cluster-Heatmap'],
  kachelkarte: ['Tile map', 'Kachelkarte'],
  fischgraete: ['Fishbone diagram', 'Ishikawa-Diagramm (Fischgräte)'],
  wertstrom: ['Value stream map', 'Wertstromdiagramm'],
  fehlerbaum: ['Fault tree', 'Fehlerbaum'],
  wardley: ['Wardley map', 'Wardley-Karte'],
  hops: ['Hypothetical outcome plots', 'Hypothetical Outcome Plots'],
  schaetzplot: ['Gardner-Altman estimation plot', 'Gardner-Altman-Diagramm'],
  forest: ['Forest plot', 'Forest-Plot'],
  pfadbuendel: ['Monte Carlo paths chart', 'Monte-Carlo-Pfade'],
  kalibrierung: ['Calibration plot', 'Kalibrierungsdiagramm'],
  roc: ['ROC curve', 'ROC-Kurve'],
  abtest: ['A/B test result chart', 'A/B-Test-Ergebnis'],
  haeufigkeiten: ['Icon array', 'Symbolfeld (Icon Array)'],
  aehnlichkeit: ['Multidimensional scaling map', 'Ähnlichkeitskarte (MDS)'],
  randverteilung: ['Scatter plot with marginal distributions', 'Streudiagramm mit Randverteilungen'],
  massstab: ['Powers of ten comparison', 'Größenordnungen im Vergleich (Zehnerpotenzen)'],
  zerlegung: ['Time series decomposition', 'Zeitreihenzerlegung'],
  pvm: ['Price volume mix analysis', 'Preis-Mengen-Mix-Analyse'],
  skalierung: ['Log-log scaling chart', 'Doppelt logarithmisches Diagramm'],
  skurve: ['S-curve', 'S-Kurve'],
  kano: ['Kano model', 'Kano-Modell'],
  gewinnschwelle: ['Break-even chart', 'Break-even-Diagramm'],
  sensitivitaet: ['Sensitivity spider chart', 'Sensitivitätsspinne'],
  kohortenschicht: ['Cohort layer chart', 'Kohortenschichtung'],
  wachstumsbilanz: ['Growth accounting chart', 'Wachstumsbilanz'],
  blasenzeit: ['Animated bubble chart', 'Animiertes Blasendiagramm'],
  unterwasser: ['Underwater chart (drawdown)', 'Unterwasserkurve (Drawdown)'],
  eventstudie: ['Event study chart', 'Ereignisstudie'],
  prozessvarianten: ['Process mining variants', 'Prozessvarianten (Process Mining)'],
  paarvergleich: ['AHP pairwise comparison', 'AHP-Paarvergleich'],
  halbkreis: ['Parliament chart', 'Sitzverteilung im Halbkreis'],
  zinskurve: ['Yield curve chart', 'Zinsstrukturkurve'],
  kerzen: ['Candlestick chart', 'Kerzendiagramm (Candlestick)'],
  qqplot: ['Q-Q plot', 'Q-Q-Diagramm'],
  rangrennen: ['Bar chart race', 'Bar Chart Race'],
  marey: ['Marey chart', 'Marey-Diagramm'],
  rose: ['Nightingale rose chart', 'Nightingale-Rose'],
  einflussmatrix: ['Influence matrix (Vester)', 'Einflussmatrix nach Vester'],
  netzwerk: ['Network graph', 'Netzwerkdiagramm'],
  kreiskarte: ['Dorling cartogram', 'Dorling-Kartogramm'],
  fieberkurve: ['Fever chart', 'Fieberkurve'],
  morphkasten: ['Morphological box', 'Morphologischer Kasten'],
  stroeme: ['Flow map', 'Pfeilkarte (Flow Map)'],
  entfernung: ['Distance rings map', 'Entfernungsringe'],
  bivariat: ['Bivariate tile map', 'Bivariate Kachelkarte'],
  hoehenvergleich: ['Height comparison chart', 'Höhenvergleich'],
  fuellform: ['Fill shape chart', 'Füllform-Diagramm'],
  prognosen: ['Hedgehog chart', 'Igeldiagramm'],
  blasenleiste: ['Bubble timeline', 'Blasen-Zeitleiste'],
  zeitprofil: ['Hour by weekday heatmap', 'Wochenprofil als Heatmap'],
  punktmatrix: ['Dot matrix chart', 'Punktmatrix']
};

/* ---------------------------------------------------------------- Aufruf */
const argv = process.argv.slice(2);
const opt = (n, std) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : std);
const ED = path.resolve(opt('--edition', path.join(__dirname, '..', '..', 'editions', 'neutral')));
const EDI = JSON.parse(fs.readFileSync(path.join(ED, 'edition.json'), 'utf8'));
const APP = path.resolve(ED, EDI.ausgabe || 'dist/vizfoo.html');
const KATALOG = path.resolve(opt('--katalog', path.join(path.dirname(APP), 'catalog.json')));
const ZIEL = path.resolve(opt('--ziel', path.join(__dirname, '..', '..', 'site')));
const NUR = String(opt('--nur', '')).split(',').map((s) => s.trim()).filter(Boolean);
const MIT_APP = argv.includes('--app');

/* ---------------------------------------------------------------- Texte */
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const Q = { en: ['“', '”'], de: ['„', '“'] };
const zit = (lang, s) => Q[lang][0] + s + Q[lang][1];
const oder = (lang, l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + (lang === 'de' ? ' oder ' : ' or ') + l[l.length - 1]);
/* Text am ersten Satzende teilen; Abkürzungen (z. B., vs., bzw.) und einzelne Buchstaben sind kein Satzende */
const ABK = /(^|\s)(z|B|d|h|u|a|vs|bzw|ca|etc|ggf|evtl|inkl|max|min|Nr|e\.g|i\.e|[A-Za-zÄÖÜäöü])$/;
const teilen = (s) => {
  const re = /([.!?])\s+(?=[A-ZÄÖÜ0-9„“"(])/g; let m;
  while ((m = re.exec(s))) { const vor = s.slice(0, m.index); if (m[1] === '.' && ABK.test(vor)) continue; return [s.slice(0, m.index + 1), s.slice(m.index + m[0].length)]; }
  return [s, ''];
};
const ersterSatz = (s, max) => { let t = teilen(s)[0]; if (t.length > max) t = t.slice(0, max - 1).replace(/[\s,;:]+\S*$/, '') + '…'; return t; };
const T = {
  en: {
    titel: (n, such) => such ? n + ' maker, free and offline · vizfoo' : n + ' · free and offline in vizfoo',
    beschr: (k) => ersterSatz(k, 150) + ' Create one for free in your browser with vizfoo, offline and without an account.',
    oeffnen: 'Open in vizfoo', oeffnenInfo: 'The app opens in your browser with sample content. Your data stays on your device.',
    alleFormen: 'All forms', sprache: 'Deutsch', spracheLang: 'de', spracheLabel: 'Diese Seite auf Deutsch',
    imApp: (n) => 'In the app: ' + n + '.',
    bildAlt: (n, k) => n + ', sample graphic made with vizfoo. ' + ersterSatz(k, 200),
    beispiel: (t) => 'Sample content: ' + zit('en', t),
    zeigt: 'What it shows',
    gruppe: (g, n) => 'It belongs to the group ' + zit('en', g) + (n > 0 ? ', together with ' + n + (n === 1 ? ' other form.' : ' other forms.') : '.'),
    plaene: (l) => 'When you present it, you can choose ' + (l.length > 1 ? 'between these animation plans: ' : 'this animation plan: ') + oder('en', l.map((x) => zit('en', x))) + '.',
    daten: 'Your data', datenInfo: 'These are the fields you fill in:',
    mehrZahl: 'More columns with numbers, one per series', mehrBeliebig: 'More columns as you need them', zahl: 'number',
    datenLeer: 'A title with your key message, a subtitle and the source',
    schritte: 'In three steps',
    s1: 'Click ' + zit('en', 'Open in vizfoo') + '. The app opens in your browser and shows this form with sample content.',
    s2d: 'Write your key message as the title and paste your numbers from Excel into the ' + zit('en', 'Data') + ' tab.',
    s2c: (f) => 'Write your key message as the title and ' + (f ? 'fill in the ' + zit('en', f) + ' list' : 'enter your text') + ' in the ' + zit('en', 'Content') + ' tab.',
    s3: 'Play it step by step, or export it to PowerPoint with animation, PDF, SVG, PNG or video.',
    verwandt: 'Related forms', verwandtInfo: (g) => 'More forms from the group ' + zit('en', g) + ':',
    ueber: 'About vizfoo',
    ueberText: 'vizfoo is a free, open-source app for animated graphics and slides. It runs as a single HTML file in Chrome, Edge, Firefox and Safari, works offline and needs no account.',
    download: 'Download vizfoo.html', alle: 'See all forms',
    github: 'Source code on GitHub', handbuch: 'User guide', lizenz: 'MIT license', legal: 'Legal notice and privacy',
    fuss: 'vizfoo is open source under the MIT license.',
    ue: { titel: 'Chart and diagram maker, free and offline: all forms · vizfoo', h1: 'All forms in vizfoo',
      beschr: 'Charts, diagrams and consulting slides you can animate and export to PowerPoint. Free in your browser, offline and without an account.',
      lead: 'Every form opens in vizfoo with sample content. Replace it with your message and numbers, play it step by step or export it to PowerPoint with animation.',
      gruppeN: (n) => n + (n === 1 ? ' form' : ' forms') },
    inhalt: 'Contents', start: 'Open vizfoo'
  },
  de: {
    titel: (n, such) => such ? n + ' erstellen, kostenlos und offline · vizfoo' : n + ' · kostenlos und offline in vizfoo',
    beschr: (k) => ersterSatz(k, 150) + ' Kostenlos im Browser mit vizfoo erstellen, offline und ohne Konto.',
    oeffnen: 'In vizfoo öffnen', oeffnenInfo: 'Die App öffnet sich im Browser mit einem Beispiel. Ihre Daten bleiben auf Ihrem Gerät.',
    alleFormen: 'Alle Formen', sprache: 'English', spracheLang: 'en', spracheLabel: 'This page in English',
    imApp: (n) => 'In der App: ' + n + '.',
    bildAlt: (n, k) => n + ', Beispielgrafik aus vizfoo. ' + ersterSatz(k, 200),
    beispiel: (t) => 'Beispielinhalt: ' + zit('de', t),
    zeigt: 'Was die Form zeigt',
    gruppe: (g, n) => 'Sie gehört zur Gruppe ' + zit('de', g) + (n > 0 ? ' mit ' + n + (n === 1 ? ' weiteren Form.' : ' weiteren Formen.') : '.'),
    plaene: (l) => 'Beim Präsentieren steht ' + (l.length > 1 ? 'einer dieser Animationspläne zur Wahl: ' : 'dieser Animationsplan zur Wahl: ') + oder('de', l.map((x) => zit('de', x))) + '.',
    daten: 'Ihre Daten', datenInfo: 'Diese Felder füllen Sie aus:',
    mehrZahl: 'Weitere Spalten mit Zahlen, je Reihe eine', mehrBeliebig: 'Weitere Spalten nach Bedarf', zahl: 'Zahl',
    datenLeer: 'Ein Titel mit Ihrer Kernaussage, ein Untertitel und die Quelle',
    schritte: 'In drei Schritten',
    s1: 'Auf ' + zit('de', 'In vizfoo öffnen') + ' klicken. Die App öffnet sich im Browser und zeigt diese Form mit einem Beispiel.',
    s2d: 'Die Kernaussage als Titel schreiben und die Zahlen aus Excel in den Reiter ' + zit('de', 'Daten') + ' einfügen.',
    s2c: (f) => 'Die Kernaussage als Titel schreiben und im Reiter ' + zit('de', 'Inhalt') + ' ' + (f ? 'die Liste ' + zit('de', f) + ' ausfüllen.' : 'die Texte eintragen.'),
    s3: 'Schritt für Schritt abspielen oder nach PowerPoint mit Animation, PDF, SVG, PNG oder Video exportieren.',
    verwandt: 'Verwandte Formen', verwandtInfo: (g) => 'Weitere Formen aus der Gruppe ' + zit('de', g) + ':',
    ueber: 'Über vizfoo',
    ueberText: 'vizfoo ist eine kostenlose Open-Source-App für animierte Grafiken und Folien. Sie läuft als eine einzige HTML-Datei in Chrome, Edge, Firefox und Safari, funktioniert offline und braucht kein Konto.',
    download: 'vizfoo.html herunterladen', alle: 'Alle Formen ansehen',
    github: 'Quellcode auf GitHub', handbuch: 'Benutzerhandbuch', lizenz: 'MIT-Lizenz', legal: 'Impressum und Datenschutz',
    fuss: 'vizfoo ist Open Source unter der MIT-Lizenz.',
    ue: { titel: 'Diagramme erstellen, kostenlos und offline: alle Formen · vizfoo', h1: 'Alle Formen in vizfoo',
      beschr: 'Diagramme, Schaubilder und Beratungsfolien zum Animieren und für PowerPoint. Kostenlos im Browser, offline und ohne Konto.',
      lead: 'Jede Form öffnet sich in vizfoo mit einem Beispiel. Ersetzen Sie es durch Ihre Aussage und Ihre Zahlen, spielen Sie es Schritt für Schritt ab oder exportieren Sie es nach PowerPoint mit Animation.',
      gruppeN: (n) => n + (n === 1 ? ' Form' : ' Formen') },
    inhalt: 'Inhalt', start: 'vizfoo öffnen'
  }
};
const LANGS = ['en', 'de'];
const PFAD = { en: 'forms/', de: 'de/forms/' };
const HANDBUCH = { en: SITE + 'guide/', de: SITE + 'guide/vizfoo-Benutzerhandbuch.html' };
const suchname = (f, lang) => { const s = SUCHNAMEN[f.key]; return (s && s[lang === 'en' ? 0 : 1]) || f.name[lang]; };
/* Felder, die nur die Darstellung steuern, gehören nicht in „Ihre Daten“ */
const NUR_DARSTELLUNG = new Set(['einheit', 'dec', 'hebe', 'hinweis', 'yOben', 'yUnten', 'xLinks', 'xRechts']);
const datenListe = (f, lang) => {
  const t = T[lang], out = [];
  if (f.data) {
    f.data.columns.forEach((c) => out.push(c.label[lang] + (c.typ === 'zahl' && !/\(/.test(c.label[lang]) ? ' (' + t.zahl + ')' : '')));
    if (f.data.free === 'zahl') out.push(t.mehrZahl); else if (f.data.free === 'beliebig') out.push(t.mehrBeliebig);
  }
  f.fields.forEach((x) => {
    if (x.typ === 'liste' && x.sub && x.sub.length) out.push(x.label[lang] + ': ' + x.sub.slice(0, 6).map((s) => s.label[lang]).join(', '));
    else if ((x.typ === 'strs' || x.typ === 'area') && !NUR_DARSTELLUNG.has(x.k)) out.push(x.label[lang]);
  });
  if (!out.length) f.fields.filter((x) => x.typ === 'text' && !NUR_DARSTELLUNG.has(x.k)).slice(0, 4).forEach((x) => out.push(x.label[lang]));
  if (!out.length) out.push(t.datenLeer);
  return out.slice(0, 9);
};
const verwandte = (f, alle) => {
  const g = alle.filter((x) => x.group.key === f.group.key && x.key !== f.key);
  return g.map((x) => [Math.abs(x.order - f.order), x]).sort((a, b) => a[0] - b[0] || a[1].order - b[1].order).slice(0, 6).map((a) => a[1]).sort((a, b) => a.order - b.order);
};

/* ---------------------------------------------------------------- Bausteine der Seiten */
/* Logo der Edition: Zeichen (logo.svg der Edition) und gezeichnete Wortmarke nebeneinander, wie in der Kopfleiste der App */
const ZEICHEN = fs.readFileSync(path.join(ED, EDI.logo || 'logo.svg'), 'utf8').trim().replace(/ xmlns="[^"]*"/, '').replace(/^<svg /, '<svg class="zeichen" aria-hidden="true" focusable="false" ');
const MARKE = ZEICHEN + '<svg class="marke" viewBox="-5 2 145 55" role="img" aria-label="vizfoo"><g fill="none" stroke="#16181D" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"><path d="M0 18L8 40L16 18 M25 18V40 M34 18H50L34 40H50 M59 18H72 M64 40V15.5C64 10.8 67 9 72 9"/><circle cx="91" cy="29" r="11"/><circle cx="121" cy="29" r="11"/></g><circle cx="25" cy="8.4" r="3.5" fill="#0B6E79"/></svg>';
const PFEIL = '<svg class="pfeil" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const kopf = (o) => [
  '<!DOCTYPE html>', '<html lang="' + o.lang + '">', '<head>', '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>' + esc(o.titel) + '</title>',
  '<meta name="description" content="' + esc(o.beschr) + '">',
  '<link rel="canonical" href="' + o.canonical + '">',
  ...o.alt.map(([l, u]) => '<link rel="alternate" hreflang="' + l + '" href="' + u + '">'),
  '<meta property="og:type" content="website">', '<meta property="og:site_name" content="vizfoo">',
  '<meta property="og:title" content="' + esc(o.ogTitel || o.titel) + '">', '<meta property="og:description" content="' + esc(o.beschr) + '">',
  '<meta property="og:url" content="' + o.canonical + '">', '<meta property="og:locale" content="' + (o.lang === 'de' ? 'de_DE' : 'en_US') + '">',
  '<meta property="og:locale:alternate" content="' + (o.lang === 'de' ? 'en_US' : 'de_DE') + '">',
  ...(o.bild ? ['<meta property="og:image" content="' + o.bild.url + '">', '<meta property="og:image:type" content="image/jpeg">', '<meta property="og:image:width" content="' + o.bild.w + '">', '<meta property="og:image:height" content="' + o.bild.h + '">', '<meta property="og:image:alt" content="' + esc(o.bild.alt) + '">'] : []),
  '<meta name="twitter:card" content="' + (o.bild ? 'summary_large_image' : 'summary') + '">',
  '<link rel="icon" href="' + o.css.replace(/forms\.css$/, 'favicon.svg') + '" type="image/svg+xml">',
  '<link rel="stylesheet" href="' + o.css + '">',
  '<script type="application/ld+json">' + JSON.stringify(o.ld).replace(/</g, '\\u003c') + '</script>',
  '</head>', '<body>'
].join('\n');
const leiste = (lang, o) => '<header class="leiste"><div class="innen">' +
  '<a class="heim" href="' + o.uebersicht + '">' + MARKE + '<span class="sr">' + esc(T[lang].alleFormen) + '</span></a>' +
  '<nav aria-label="' + (lang === 'de' ? 'Hauptnavigation' : 'Main') + '"><a href="' + o.uebersicht + '">' + esc(T[lang].alleFormen) + '</a>' +
  '<a href="' + o.app + '">' + esc(T[lang].start) + '</a>' +
  '<a href="' + o.wechsel + '" hreflang="' + T[lang].spracheLang + '" lang="' + T[lang].spracheLang + '" title="' + esc(T[lang].spracheLabel) + '">' + esc(T[lang].sprache) + '</a></nav></div></header>';
const fuss = (lang) => {
  const t = T[lang], l = [['github', REPO], ['handbuch', HANDBUCH[lang]], ['lizenz', REPO + '/blob/main/LICENSE']];
  if (LEGAL_URL) l.push(['legal', LEGAL_URL]);
  return '<footer class="fuss"><div class="innen"><p>' + esc(t.fuss) + '</p><ul>' + l.map(([k, u]) => '<li><a href="' + esc(u) + '">' + esc(t[k]) + '</a></li>').join('') + '</ul></div></footer>\n</body>\n</html>\n';
};
const ld = (lang, o) => ({
  '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'vizfoo', ...(o.name ? { alternateName: o.name } : {}), url: o.url, description: o.beschr,
  applicationCategory: 'DesignApplication', operatingSystem: 'Web browser (Chrome, Edge, Firefox, Safari)', inLanguage: lang,
  isAccessibleForFree: true, license: REPO + '/blob/main/LICENSE',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  ...(o.bild ? { image: o.bild } : {})
});

/* ---------------------------------------------------------------- Formseite */
const formSeite = (f, lang, kat, dims, formen) => {
  const bild = dims[f.key];
  const t = T[lang], tief = lang === 'de' ? '../../../' : '../../';
  const name = suchname(f, lang), appName = f.name[lang];
  const canonical = SITE + PFAD[lang] + f.key + '/';
  const beschr = t.beschr(f.kurz[lang]);
  const bildUrl = canonical + f.key + '.jpg', alt = t.bildAlt(name, f.kurz[lang]);
  const appLink = tief + '?lang=' + lang + '#module=' + f.key;
  const wechsel = (lang === 'en' ? '../../de/forms/' : '../../../forms/') + f.key + '/';
  const vw = verwandte(f, formen), nGruppe = kat.forms.filter((x) => x.group.key === f.group.key).length - 1;
  const plaene = f.plans.map((p) => p.name[lang]);
  const daten = datenListe(f, lang);
  /* erster Satz des Kurztexts neben dem Bild, der Rest unter „What it shows“, damit der Knopf oben bleibt */
  const [lead, rest] = teilen(f.kurz[lang]);
  const ersteListe = f.fields.find((x) => x.typ === 'liste');
  const s2 = f.data ? t.s2d : t.s2c(ersteListe ? ersteListe.label[lang] : '');
  const html = [
    kopf({ lang, titel: t.titel(name, !!SUCHNAMEN[f.key]), beschr, canonical, css: tief + 'forms/forms.css',
      alt: [['en', SITE + PFAD.en + f.key + '/'], ['de', SITE + PFAD.de + f.key + '/'], ['x-default', SITE + PFAD.en + f.key + '/']],
      bild: { url: bildUrl, w: bild.jpg.w, h: bild.jpg.h, alt }, ld: ld(lang, { name, url: canonical, beschr, bild: bildUrl }) }),
    leiste(lang, { uebersicht: '../', app: tief + '?lang=' + lang, wechsel }),
    '<main class="innen">',
    '<nav class="pfad" aria-label="' + (lang === 'de' ? 'Brotkrumen' : 'Breadcrumb') + '"><a href="../">' + esc(t.alleFormen) + '</a> <span aria-hidden="true">›</span> <a href="../#' + f.group.key + '">' + esc(f.group.name[lang]) + '</a></nav>',
    '<div class="held">', '<div class="held-text">',
    '<h1>' + esc(name) + '</h1>',
    name !== appName ? '<p class="appname">' + esc(t.imApp(appName)) + '</p>' : '',
    '<p class="kurz">' + esc(lead) + '</p>',
    '<p class="aktion"><a class="knopf" href="' + appLink + '">' + esc(t.oeffnen) + PFEIL + '</a></p>',
    '<p class="klein">' + esc(t.oeffnenInfo) + '</p>',
    '</div>',
    '<figure class="bild"><a href="' + appLink + '" tabindex="-1"><img src="' + f.key + '.webp" width="' + bild.webp.w + '" height="' + bild.webp.h + '" alt="' + esc(alt) + '"></a>' +
      (f.example[lang] ? '<figcaption>' + esc(t.beispiel(f.example[lang])) + '</figcaption>' : '') + '</figure>',
    '</div>',
    '<div class="spalten">',
    '<section><h2>' + esc(t.zeigt) + '</h2>' + (rest ? '<p>' + esc(rest) + '</p>' : '') + '<p>' + esc(t.gruppe(f.group.name[lang], nGruppe)) + '</p>' + (plaene.length ? '<p>' + esc(t.plaene(plaene)) + '</p>' : '') + '</section>',
    '<section><h2>' + esc(t.daten) + '</h2><p>' + esc(t.datenInfo) + '</p><ul class="daten">' + daten.map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul></section>',
    '<section><h2>' + esc(t.schritte) + '</h2><ol class="schritte"><li>' + esc(t.s1) + '</li><li>' + esc(s2) + '</li><li>' + esc(t.s3) + '</li></ol></section>',
    '</div>',
    vw.length ? '<section class="verwandt"><h2>' + esc(t.verwandt) + '</h2><p>' + esc(t.verwandtInfo(f.group.name[lang])) + '</p><ul class="karten">' +
      vw.map((x) => '<li><a href="../' + x.key + '/"><img src="../' + x.key + '/' + x.key + '-small.webp" width="' + dims[x.key].klein.w + '" height="' + dims[x.key].klein.h + '" alt=""" loading="lazy"><span>' + esc(suchname(x, lang)) + '</span></a></li>').join('') + '</ul></section>' : '',
    '<section class="ueber"><h2>' + esc(t.ueber) + '</h2><p>' + esc(t.ueberText) + '</p><p class="links"><a href="' + appLink + '">' + esc(t.oeffnen) + '</a><a href="' + REPO + '/releases/latest/download/vizfoo.html">' + esc(t.download) + '</a><a href="../">' + esc(t.alle) + '</a></p></section>',
    '</main>',
    fuss(lang)
  ].filter(Boolean).join('\n');
  return html;
};

/* ---------------------------------------------------------------- Übersicht */
const uebersicht = (lang, kat, formen, dims) => {
  const t = T[lang], u = t.ue, tief = lang === 'de' ? '../../' : '../';
  const canonical = SITE + PFAD[lang];
  const gruppen = kat.groups.map((g) => ({ g, l: formen.filter((f) => f.group.key === g.key) })).filter((x) => x.l.length);
  const html = [
    kopf({ lang, titel: u.titel, beschr: u.beschr, canonical, css: tief + 'forms/forms.css',
      alt: [['en', SITE + PFAD.en], ['de', SITE + PFAD.de], ['x-default', SITE + PFAD.en]],
      bild: formen.length ? { url: SITE + PFAD[lang] + formen[0].key + '/' + formen[0].key + '.jpg', w: dims[formen[0].key].jpg.w, h: dims[formen[0].key].jpg.h, alt: suchname(formen[0], lang) } : null,
      ld: ld(lang, { url: canonical, beschr: u.beschr }) }),
    leiste(lang, { uebersicht: './', app: tief + '?lang=' + lang, wechsel: lang === 'en' ? '../de/forms/' : '../../forms/' }),
    '<main class="innen">',
    '<div class="kopfzeile"><h1>' + esc(u.h1) + '</h1><p class="kurz">' + esc(u.lead) + '</p><p class="aktion"><a class="knopf" href="' + tief + '?lang=' + lang + '#gallery">' + esc(t.start) + PFEIL + '</a></p></div>',
    '<nav class="sprung" aria-label="' + esc(t.inhalt) + '"><ul>' + gruppen.map(({ g, l }) => '<li><a href="#' + g.key + '">' + esc(g.name[lang]) + ' <span>(' + l.length + ')</span></a></li>').join('') + '</ul></nav>',
    ...gruppen.map(({ g, l }) => '<section class="gruppe" id="' + g.key + '"><h2>' + esc(g.name[lang]) + '</h2><p class="klein">' + esc(u.gruppeN(l.length)) + '</p><ul class="karten">' +
      l.map((f) => '<li><a href="' + f.key + '/"><img src="' + f.key + '/' + f.key + '-small.webp" width="' + dims[f.key].klein.w + '" height="' + dims[f.key].klein.h + '" alt="" loading="lazy"><span>' + esc(suchname(f, lang)) + '</span><small>' + esc(ersterSatz(f.kurz[lang], 110)) + '</small></a></li>').join('') + '</ul></section>'),
    '</main>',
    fuss(lang)
  ].join('\n');
  return html;
};

/* ---------------------------------------------------------------- Gestaltung */
const CSS = `/* vizfoo · Formseiten. Systemschriften, keine externen Ressourcen. Erzeugt von source/tools/form-pages.js */
:root { --grund: #F4F4F5; --weiss: #FFFFFF; --tinte: #16181D; --tinte-700: #2B2F37; --text2: #4A4F59; --linie: #E1E5EA; --leit: #0B6E79; --leit-700: #084C54; --leit-100: #EEF5F6; --r: 10px; }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; background: var(--grund); color: var(--tinte); font: 17px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
a { color: var(--leit); text-underline-offset: 2px; }
a:hover { color: var(--leit-700); }
a:focus-visible, .knopf:focus-visible { outline: 3px solid var(--leit); outline-offset: 3px; border-radius: 4px; }
img { max-width: 100%; height: auto; display: block; }
.innen { max-width: 1160px; margin: 0 auto; padding: 0 24px; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.leiste { background: var(--weiss); border-bottom: 1px solid var(--linie); position: relative; }
.leiste::after { content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 3px; background: linear-gradient(90deg, #5B5FC7 0 20%, #C2416B 0 40%, #E07A1F 0 60%, #2E8B57 0 80%, #0B6E79 0); }
.leiste .innen { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 60px; flex-wrap: wrap; }
.heim { display: flex; align-items: center; gap: 8px; text-decoration: none; }
.zeichen { width: 36px; height: 36px; display: block; flex: none; }
.marke { width: 84px; height: 32px; display: block; }
.leiste nav { display: flex; gap: 20px; flex-wrap: wrap; }
.leiste nav a { color: var(--tinte); text-decoration: none; font-weight: 500; font-size: 15px; }
.leiste nav a:hover { color: var(--leit); text-decoration: underline; }
main.innen { padding: 32px 24px 56px; }
.pfad { font-size: 14px; color: var(--text2); margin-bottom: 20px; }
.pfad a { color: var(--text2); }
h1 { font-size: clamp(30px, 4.2vw, 44px); line-height: 1.12; margin: 0 0 10px; letter-spacing: -0.015em; font-weight: 700; }
h2 { font-size: 21px; line-height: 1.25; margin: 0 0 10px; font-weight: 650; }
p { margin: 0 0 12px; }
.appname { color: var(--text2); font-size: 15px; margin-bottom: 14px; }
.kurz { font-size: 19px; line-height: 1.5; max-width: 60ch; }
.klein { font-size: 14px; color: var(--text2); }
.held { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 36px; align-items: start; }
.aktion { margin: 22px 0 10px; }
.knopf { display: inline-flex; align-items: center; gap: 10px; background: var(--tinte); color: var(--weiss); text-decoration: none; font-weight: 600; font-size: 18px; padding: 13px 22px; border-radius: var(--r); border: 2px solid var(--tinte); }
.knopf:hover { background: var(--tinte-700); color: var(--weiss); }
.pfeil { width: 20px; height: 20px; }
.bild { margin: 0; }
.bild img { background: var(--weiss); border-radius: 4px; box-shadow: 0 1px 2px rgba(22,24,29,.06), 0 8px 24px rgba(22,24,29,.08); }
.bild figcaption { font-size: 14px; color: var(--text2); margin-top: 10px; }
.spalten { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-top: 40px; }
.spalten section, .ueber { background: var(--weiss); border: 1px solid var(--linie); border-radius: var(--r); padding: 20px 22px; }
.daten, .schritte { margin: 0; padding-left: 1.3em; }
.daten li, .schritte li { margin-bottom: 6px; }
.schritte li::marker { font-weight: 700; color: var(--leit); }
.verwandt, .ueber { margin-top: 40px; }
.karten { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; }
.karten a { display: block; height: 100%; background: var(--weiss); border: 1px solid var(--linie); border-radius: var(--r); overflow: hidden; color: var(--tinte); text-decoration: none; }
.karten a:hover { border-color: var(--leit); }
.karten a:hover span { text-decoration: underline; color: var(--leit-700); }
.karten img { border-bottom: 1px solid var(--linie); width: 100%; }
.karten span { display: block; padding: 10px 12px 12px; font-weight: 600; font-size: 15px; line-height: 1.35; }
.karten small { display: block; font-size: 14px; line-height: 1.4; color: var(--text2); padding: 0 12px 12px; margin-top: -6px; }
.ueber .links { display: flex; gap: 22px; flex-wrap: wrap; margin: 0; font-weight: 600; }
.kopfzeile { max-width: 760px; margin-bottom: 26px; }
.sprung ul { list-style: none; margin: 0 0 12px; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 22px; }
.sprung a { font-weight: 500; }
.sprung span { color: var(--text2); font-weight: 400; }
.gruppe { margin-top: 36px; scroll-margin-top: 16px; }
.gruppe h2 { margin-bottom: 2px; }
.fuss { border-top: 1px solid var(--linie); background: var(--weiss); padding: 22px 0 28px; font-size: 14px; color: var(--text2); }
.fuss ul { list-style: none; padding: 0; margin: 6px 0 0; display: flex; gap: 20px; flex-wrap: wrap; }
@media (max-width: 860px) { .held, .spalten { grid-template-columns: 1fr; } .held { gap: 24px; } }
@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }
`;

/* ---------------------------------------------------------------- Bilder */
const zeichnen = async (p, keys, theme) => p.evaluate(async ([keys, theme, B, BK, QW, QJ]) => {
  const out = [];
  for (const k of keys) {
    const r = { k };
    for (const lang of ['en', 'de']) {
      try {
        GS.inhaltFest(lang);
        const g = GS.neueGrafik(k), extra = [];
        /* Folie und Lagebild zeigen andere Grafiken; in der App wählt man sie selbst, für das Bild dienen Beispiele */
        if (k === 'folie') g.teile = [['saeulen', 0], ['textblock', 1]].map(([m, feld]) => Object.assign(GS.neueGrafik(m), { feld, format: '16:9' }));
        if (k === 'lagebild') {
          const lage = [['kpi', 1, 1, 3], ['linie', 1, 2, 2], ['balken', 3, 2, 1]];
          lage.forEach(([m]) => extra.push(GS.neueGrafik(m)));
          g.felder.kacheln = lage.map(([, spalte, zeile, breite], i) => ({ grafik: extra[i].id, spalte, zeile, breite }));
        }
        const projekt = Object.assign({}, GS.App.p, { grafiken: extra.concat([g]), meta: Object.assign({}, GS.App.p.meta, { sprache: lang }) });
        const sz = await GS.resolve(g, { theme, projekt });
        const fr = GS.endFrame(sz), T = GS.theme(theme);
        const bild = async (breite, typ, q) => {
          const sc = breite / sz.W, c = document.createElement('canvas'); c.width = breite; c.height = Math.round(sz.H * sc);
          const icons = await GS.iconBilder([fr], T, sc), bilder = await GS.bildBilder([fr]);
          GS.canvasFrame(c.getContext('2d'), fr, T, { scale: sc, icons, bilder });
          return { w: c.width, h: c.height, d: c.toDataURL(typ, q).split(',')[1] };
        };
        r[lang] = { webp: await bild(B, 'image/webp', QW), jpg: await bild(B, 'image/jpeg', QJ), klein: await bild(BK, 'image/webp', QW), warn: (sz.warn || []).slice(0, 3) };
      } catch (e) { r.fehler = (r.fehler ? r.fehler + ' | ' : '') + lang + ': ' + e.message; }
    }
    out.push(r);
  }
  GS.inhaltFest(null);
  return out;
}, [keys, theme, BREITE, BREITE_KLEIN, Q_WEBP, Q_JPEG]);

/* ---------------------------------------------------------------- Ablauf */
(async () => {
  const t0 = Date.now();
  if (!fs.existsSync(KATALOG)) { console.error('Katalog fehlt: ' + KATALOG + ' (vorher node tools/catalog.js)'); process.exit(1); }
  const kat = JSON.parse(fs.readFileSync(KATALOG, 'utf8'));
  const unbekannt = NUR.filter((k) => !kat.forms.some((f) => f.key === k));
  if (unbekannt.length) { console.error('Unbekannte Formen: ' + unbekannt.join(', ')); process.exit(1); }
  const formen = NUR.length ? kat.forms.filter((f) => NUR.includes(f.key)) : kat.forms;
  const fehlendeSuchnamen = Object.keys(SUCHNAMEN).filter((k) => !kat.forms.some((f) => f.key === k));
  if (fehlendeSuchnamen.length) console.log('Suchnamen ohne Form (bitte aufräumen): ' + fehlendeSuchnamen.join(', '));
  fs.mkdirSync(ZIEL, { recursive: true });
  for (const l of LANGS) fs.mkdirSync(path.join(ZIEL, PFAD[l]), { recursive: true });
  fs.writeFileSync(path.join(ZIEL, 'forms', 'forms.css'), CSS);
  fs.copyFileSync(path.join(ED, EDI.favicon || 'favicon.svg'), path.join(ZIEL, 'forms', 'favicon.svg'));
  if (MIT_APP) fs.copyFileSync(APP, path.join(ZIEL, 'index.html'));

  /* Bilder: mehrere Seiten parallel, je Seite ein Block von Formen */
  const b = require('../tests/browser-de')(await chromium.launch());
  const N = Math.max(1, Math.min(4, Math.ceil(formen.length / 8)));
  const seiten = [], fehler = [];
  for (let i = 0; i < N; i++) {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    p.on('pageerror', (e) => fehler.push(e.message));
    await p.goto('file://' + APP); await p.waitForFunction(() => window.__gsBereit === true, null, { timeout: 60000 });
    seiten.push(p);
  }
  const theme = kat.standardDesign || (await seiten[0].evaluate(() => GS.STANDARD));
  const dims = {}, probleme = [];
  const warteschlange = formen.map((f) => f.key);
  const arbeiter = async (p) => {
    while (warteschlange.length) {
      const block = warteschlange.splice(0, 4);
      for (const r of await zeichnen(p, block, theme)) {
        if (r.fehler || !r.en || !r.de) { probleme.push(r.k + ': ' + (r.fehler || 'ohne Bild')); continue; }
        for (const l of LANGS) {
          const dir = path.join(ZIEL, PFAD[l], r.k); fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(path.join(dir, r.k + '.webp'), Buffer.from(r[l].webp.d, 'base64'));
          fs.writeFileSync(path.join(dir, r.k + '.jpg'), Buffer.from(r[l].jpg.d, 'base64'));
          fs.writeFileSync(path.join(dir, r.k + '-small.webp'), Buffer.from(r[l].klein.d, 'base64'));
        }
        dims[r.k] = { webp: { w: r.en.webp.w, h: r.en.webp.h }, jpg: { w: r.en.jpg.w, h: r.en.jpg.h }, klein: { w: r.en.klein.w, h: r.en.klein.h } };
        if (r.en.warn.length || r.de.warn.length) console.log('  Hinweis ' + r.k + ': ' + [].concat(r.en.warn, r.de.warn).slice(0, 2).join(' / '));
      }
      if (process.stdout.isTTY) process.stdout.write('\r  Bilder: ' + Object.keys(dims).length + ' von ' + formen.length + '   ');
    }
  };
  await Promise.all(seiten.map(arbeiter));
  if (process.stdout.isTTY) process.stdout.write('\n');
  await b.close();
  if (probleme.length) { console.error('Ohne Bild: ' + probleme.join(' | ')); process.exit(1); }

  /* Seiten */
  for (const f of formen) {
    for (const l of LANGS) fs.writeFileSync(path.join(ZIEL, PFAD[l], f.key, 'index.html'), formSeite(f, l, kat, dims, formen));
  }
  for (const l of LANGS) fs.writeFileSync(path.join(ZIEL, PFAD[l], 'index.html'), uebersicht(l, kat, formen, dims));

  /* Sitemap mit Sprachfassungen */
  const eintrag = (pfadEn, pfadDe) => LANGS.map((l) => '<url><loc>' + SITE + (l === 'en' ? pfadEn : pfadDe) + '</loc>' +
    '<xhtml:link rel="alternate" hreflang="en" href="' + SITE + pfadEn + '"/><xhtml:link rel="alternate" hreflang="de" href="' + SITE + pfadDe + '"/>' +
    '<xhtml:link rel="alternate" hreflang="x-default" href="' + SITE + pfadEn + '"/></url>').join('\n');
  const sitemap = ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    '<url><loc>' + SITE + '</loc></url>', '<url><loc>' + SITE + 'guide/</loc></url>',
    eintrag(PFAD.en, PFAD.de), ...formen.map((f) => eintrag(PFAD.en + f.key + '/', PFAD.de + f.key + '/')), '</urlset>', ''].join('\n');
  fs.writeFileSync(path.join(ZIEL, 'sitemap.xml'), sitemap);

  console.log('Formseiten: ' + formen.length + ' Formen × 2 Sprachen -> ' + ZIEL + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  if (fehler.length) { console.error('Laufzeitfehler: ' + fehler.slice(0, 3).join(' | ')); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
