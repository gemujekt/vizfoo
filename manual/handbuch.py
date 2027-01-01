#!/usr/bin/env python3
"""Erzeugt das Benutzerhandbuch und die Kurzanleitung einer Edition als eigenständige HTML-Dateien.

Aufruf (im Ordner manual des Kerns):
  python3 handbuch.py                              neutrale Edition
  python3 handbuch.py --edition ../../meine        andere Edition
  python3 handbuch.py --pruefen                    nur prüfen: fehlende Bilder, Platzhalter, Schreibregeln
  python3 handbuch.py --sprache en                 nur eine Sprache (Standard: alle Sprachen der Edition)

Voraussetzungen: Python 3 mit Pillow; die Abbildungen erzeugt vorher
  cd ../source && node ../manual/bilder.js [--edition …] [--sprache en]

Inhalt: Die Kapitel stehen in chapters/*.py (Aufrufe von kap()), die englischen in chapters-en/*.py.
Editionsspezifische Angaben (Gestaltungen, Regeln, Farben des Handbuchs, Sprachen) liefert <edition>/manual/manual.json;
"sprachen": ["en", "de"] erzeugt beide Sprachen (Standard: nur Deutsch), "en": {...} ersetzt Angaben für Englisch.
Ergebnis neben der gebauten App: englisch „<Name>-User-Guide.html“ und „<Name>-Quick-Guide.html“, deutsch
„<Name>-Benutzerhandbuch.html“ und „<Name>-Kurzanleitung.html“. Eine nur deutsche Edition behält die englischen Dateinamen.
"""
import argparse, base64, glob, html, io, json, os, re, subprocess, sys

KERN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HIER = os.path.dirname(os.path.abspath(__file__))
E = html.escape

ap = argparse.ArgumentParser()
ap.add_argument('--edition', default=os.path.join(KERN, 'editions', 'neutral'))
ap.add_argument('--ausgabe', help='Zielordner (Standard: Ordner der gebauten App)')
ap.add_argument('--pruefen', action='store_true', help='nur prüfen, nichts schreiben')
ap.add_argument('--sprache', choices=['de', 'en'], help='nur diese Sprache (Standard: alle Sprachen der Edition)')
arg = ap.parse_args()

ED = os.path.abspath(arg.edition)
edj = json.load(open(os.path.join(ED, 'edition.json'), encoding='utf-8'))
gsj = json.load(open(os.path.join(ED, edj.get('gestaltungen', 'designs.json')), encoding='utf-8'))
hbj_pfad = os.path.join(ED, 'manual', 'manual.json')
hbj = json.load(open(hbj_pfad, encoding='utf-8')) if os.path.exists(hbj_pfad) else {}
SPRACHEN = hbj.get('sprachen', ['de'])
if not arg.sprache:
    # je Sprache ein eigener Lauf, damit Kapitel, Abbildungen und Prüfung getrennt bleiben
    code = 0
    for sp in SPRACHEN:
        code = max(code, subprocess.call([sys.executable, os.path.abspath(__file__)] + sys.argv[1:] + ['--sprache', sp]))
    sys.exit(code)
SP = arg.sprache
EN = SP == 'en'
if EN:
    hbj = dict(hbj, **hbj.get('en', {}))
def T(de, en):
    return en if EN else de
BILDER = os.path.join(ED, 'manual', 'images-en' if EN else 'images')
APP = os.path.normpath(os.path.join(ED, edj.get('ausgabe', 'dist/app.html')))
ZIEL = os.path.abspath(arg.ausgabe) if arg.ausgabe else os.path.dirname(APP)
NAME = edj.get('name', 'vizfoo')
VERSION = json.load(open(os.path.join(KERN, 'source', 'package.json'), encoding='utf-8')).get('version', '')
modjson = os.path.join(BILDER, 'module.json')
MOD = json.load(open(modjson, encoding='utf-8')) if os.path.exists(modjson) else {'fakten': {}, 'gruppen': []}
FAKTEN = MOD.get('fakten', {})

# ------------------------------------------------------------------ Gestaltungen der Edition
GEST = gsj.get('gestaltungen', [])
std_id = edj.get('vorgaben', {}).get('gestaltung') or (GEST[0]['id'] if GEST else '')
std = next((g for g in GEST if g['id'] == std_id), GEST[0] if GEST else {'name': '', 'c': {}})
dunkel = next((g for g in GEST if g.get('dark')), None)
beschr = hbj.get('gestaltungen', {})

GNAME = {g['id']: g['name'] for g in FAKTEN.get('gestaltungen', [])}  # Namen in der Sprache der Abbildungen
def gname(g):
    return GNAME.get(g['id'], g['name']) if EN else g['name']
AUF, ZU = T('„', '“'), T('“', '”')

def aufzaehlung(teile):
    teile = list(teile)
    return teile[0] if len(teile) == 1 else ', '.join(teile[:-1]) + T(' und ', ' and ') + teile[-1]

def gestaltungen_satz():
    if hbj.get('gestaltungenSatz'):
        return hbj['gestaltungenSatz']
    if beschr:
        return aufzaehlung('<b>%s%s%s</b> (%s)' % (AUF, E(gname(g)), ZU, beschr[g['id']]) if beschr.get(g['id']) else '<b>%s%s%s</b>' % (AUF, E(gname(g)), ZU) for g in GEST)
    hell = [g for g in GEST if not g.get('dark')]; dk = [g for g in GEST if g.get('dark')]
    zahl = T({1: 'ein', 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 7: 'sieben', 8: 'acht'},
             {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight'})
    s = T('%s helle Designs (%s)', '%s light designs (%s)') % (zahl.get(len(hell), str(len(hell))), aufzaehlung(AUF + E(gname(g)) + ZU for g in hell))
    if dk:
        s += T(' und %s dunkle für Bühne und Bildschirm (%s)', ' and %s dark ones for stage and screen (%s)') % (zahl.get(len(dk), str(len(dk))), aufzaehlung(AUF + E(gname(g)) + ZU for g in dk))
    return s

FARBE = dict({'leit': std['c'].get('primary', '#0B6E79'), 'leit2': std['c'].get('primaryDark', '#084C54'), 'akzent': std['c'].get('accent', '#E07A1F'), 'leit100': std['c'].get('accentSoft', '#E2EEEF')}, **hbj.get('farben', {}))
TEXTE = dict(edj.get('texte', {}), **(edj.get('texte', {}).get('en', {}) if EN else {}))
# Dateinamen: Englisch und eine nur deutsche Edition „-User-Guide“/„-Quick-Guide“, Deutsch neben Englisch eigene Namen
DATEIEN = {'en': ('%s-User-Guide.html', '%s-Quick-Guide.html'), 'de': ('%s-Benutzerhandbuch.html', '%s-Kurzanleitung.html')}
HB_DATEI, KURZ_DATEI = (n % NAME for n in (DATEIEN['en'] if EN or SPRACHEN == ['de'] else DATEIEN['de']))
# Verweis auf dieselbe Anleitung in der anderen Sprache (nur wenn die Edition beide Sprachen liefert; Dateien liegen nebeneinander)
ANDERE = [sp for sp in SPRACHEN if sp != SP and sp in DATEIEN]
GEGEN = (tuple(n % NAME for n in DATEIEN[ANDERE[0]]), {'de': 'Deutsch', 'en': 'English'}[ANDERE[0]], ANDERE[0]) if ANDERE else None
TOKENS = {
    # Satzanfang: der Produktname bleibt, wie die Edition ihn schreibt (vizfoo klein); eine Umschreibung beginnt groß
    '§SATZNAME§': E((lambda t: t if t == NAME else t[:1].upper() + t[1:])(TEXTE.get('produktImSatz', NAME))),
    '§NAME§': E(NAME),
    '§DATEI§': E(os.path.basename(APP)),
    '§SYMBOLE§': E(TEXTE.get('symbolbibliothek', T('Symbolbibliothek', 'Symbol library'))),
    '§STD§': E(gname(std) if std.get('id') else std.get('name', '')),
    '§DUNKEL§': E(gname(dunkel) if dunkel else ''),
    '§GESTALTUNGEN§': gestaltungen_satz(),
    '§HANDBUCH§': E(HB_DATEI),
    '§ANLEITUNG§': E(KURZ_DATEI),
    '§VERSION§': E(VERSION),
    '§MODULE§': str(FAKTEN.get('module', 236)),
    '§GRUPPEN§': str(len(MOD.get('gruppen', [])) or 11),
    '§VORLAGEN§': str(len(FAKTEN.get('vorlagen', [])) or 21),
}

# ------------------------------------------------------------------ Hilfen für die Kapitel
FEHLEND, BENUTZT = [], set()
def bild(name, alt, breite=1200, cap=None, klasse=''):
    name = name[:-4] if name.endswith('.png') else name
    BENUTZT.add(name)
    pfad = os.path.join(BILDER, name + '.png')
    if not os.path.exists(pfad):
        FEHLEND.append(name)
        return '<figure class="%s fehlt"><div class="platz">%s</div>%s</figure>' % (klasse, T('Abbildung „%s“ fehlt', 'Figure “%s” is missing') % E(name), '<figcaption>%s</figcaption>' % cap if cap else '')
    if arg.pruefen:
        return '<figure></figure>'
    from PIL import Image
    im = Image.open(pfad).convert('RGB')
    # Quellbilder haben doppelte Pixeldichte
    # die Inhaltsspalte ist rund 840 Pixel breit; 1,6-fach reicht für scharfe Darstellung auf hochauflösenden Bildschirmen
    ziel = min(im.width, round(min(breite, 840) * 1.6))
    anzeige_b = min(breite, round(im.width / 2) if im.width > 1000 or klasse == 'schmal' else im.width)
    if im.width > ziel:
        im = im.resize((ziel, round(im.height * ziel / im.width)), Image.LANCZOS)
    buf = io.BytesIO(); im.save(buf, 'JPEG', quality=80, optimize=True, progressive=True)
    src = 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode()
    h = round(im.height * anzeige_b / im.width)
    return '<figure class="%s"><img src="%s" alt="%s" width="%d" height="%d" loading="lazy">%s</figure>' % (klasse, src, E(alt), anzeige_b, h, '<figcaption>%s</figcaption>' % cap if cap else '')

def zwei(*teile, spalten=None):
    st = ' style="grid-template-columns:%s"' % spalten if spalten else ''
    return '<div class="zwei-bild"%s>%s</div>' % (st, ''.join(teile))

def ed(schluessel, standard=''):
    """Editionsspezifischer Textbaustein aus manual.json"""
    return hbj.get(schluessel, standard)

def modultabelle():
    h = ''
    for g in MOD.get('gruppen', []):
        h += '<h3>%s (%d)</h3><div class="tab"><table><thead><tr><th>%s</th><th>%s</th><th>%s</th></tr></thead><tbody>' % ((E(g['gruppe']), len(g['module'])) + T(('Modul', 'Wofür', 'Schrittfolgen'), ('Module', 'Purpose', 'Animation plans')))
        for m in g['module']:
            zus = T(' Zeitregler möglich.', ' Time slider available.') if m.get('perioden') else ''
            h += '<tr><td><b>%s</b><br><code>%s</code></td><td>%s%s</td><td>%s</td></tr>' % (E(m['name']), E(m['key']), E(m.get('kurz') or ''), zus, E(', '.join(m.get('plaene') or [])))
        h += '</tbody></table></div>'
    return h

def vorlagentabelle():
    v = FAKTEN.get('vorlagen', [])
    return '<div class="tab"><table><thead><tr><th>%s</th><th>%s</th><th>%s</th></tr></thead><tbody>' % T(('Vorlage', 'Grafiken', 'Enthält'), ('Template', 'Graphics', 'Contains')) + ''.join('<tr><td><b>%s</b></td><td>%d</td><td>%s</td></tr>' % (E(x['name']), x['n'], E(x['kurz'])) for x in v) + '</tbody></table></div>'

KAP = []
def kap(id_, titel, inhalt, kurz=False):
    KAP.append({'id': id_, 'titel': titel, 'inhalt': inhalt, 'kurz': kurz})

REIHENFOLGE = ['einfuehrung', 'neu', 'schnellstart', 'oberflaeche', 'sprache', 'anlegen', 'liste', 'inhalt', 'direkt', 'daten', 'animation', 'element', 'grafik', 'gestaltung', 'pruefung', 'praesentieren', 'projekt', 'gemeinsam', 'pc', 'export', 'empfaenger', 'regeln', 'module', 'tasten', 'probleme', 'grenzen', 'betrieb', 'glossar']
KURZ = ['schnellstart', 'oberflaeche', 'direkt', 'tasten', 'probleme']
NAVTITEL = {'einfuehrung': 'Einführung', 'neu': 'Version §VERSION§ im Überblick', 'schnellstart': 'Schnellstart', 'oberflaeche': 'Oberfläche', 'sprache': 'Deutsch und Englisch', 'anlegen': 'Grafiken anlegen', 'liste': 'Grafikliste', 'inhalt': 'Inhalt', 'direkt': 'Direkt auf der Grafik', 'daten': 'Daten', 'animation': 'Schritte und Animation', 'element': 'Element', 'grafik': 'Grafik', 'gestaltung': 'Gestaltung und Designs', 'pruefung': 'Prüfung', 'praesentieren': 'Präsentieren', 'projekt': 'Projekt und Speichern', 'gemeinsam': 'Gemeinsam arbeiten', 'pc': 'p&c', 'export': 'Exportieren', 'empfaenger': 'Empfänger', 'regeln': 'Gestaltungsregeln', 'module': 'Alle Module', 'tasten': 'Tastenkürzel', 'probleme': 'Häufige Fragen', 'grenzen': 'Bekannte Grenzen', 'betrieb': 'Für Betreuende', 'glossar': 'Glossar'}
if EN:
    NAVTITEL = {'einfuehrung': 'Introduction', 'neu': 'Version §VERSION§ at a glance', 'schnellstart': 'Quick start', 'oberflaeche': 'Interface', 'sprache': 'German and English', 'anlegen': 'Creating graphics', 'liste': 'Graphics list', 'inhalt': 'Content', 'direkt': 'Directly on the graphic', 'daten': 'Data', 'animation': 'Steps and animation', 'element': 'Element', 'grafik': 'Graphic', 'gestaltung': 'Designs', 'pruefung': 'Check', 'praesentieren': 'Presenting', 'projekt': 'Project and saving', 'gemeinsam': 'Working together', 'pc': 'p&c', 'export': 'Exporting', 'empfaenger': 'Recipients', 'regeln': 'Design rules', 'module': 'All modules', 'tasten': 'Keyboard shortcuts', 'probleme': 'Frequently asked questions', 'grenzen': 'Known limits', 'betrieb': 'For maintainers', 'glossar': 'Glossary'}

umgebung = {'kap': kap, 'bild': bild, 'zwei': zwei, 'ed': ed, 'E': E, 'modultabelle': modultabelle, 'vorlagentabelle': vorlagentabelle, 'FAKTEN': FAKTEN, 'NAME': NAME, 'EDITION': edj, 'HB': hbj}
for f in sorted(glob.glob(os.path.join(HIER, 'chapters-en' if EN else 'chapters', '*.py'))):
    exec(compile(open(f, encoding='utf-8').read(), f, 'exec'), umgebung)
# Zusatzkapitel einer Edition (optional): <edition>/manual/zusatz.py
zus = os.path.join(ED, 'manual', 'zusatz-en.py' if EN else 'zusatz.py')
if os.path.exists(zus):
    exec(compile(open(zus, encoding='utf-8').read(), zus, 'exec'), umgebung)

pos = {k: i for i, k in enumerate(REIHENFOLGE)}
KAP.sort(key=lambda k: pos.get(k['id'], 999))
ids = [k['id'] for k in KAP]
doppelt = sorted({i for i in ids if ids.count(i) > 1})

def ersetzen(s):
    for k, v in TOKENS.items():
        s = s.replace(k, v)
    return s

# ------------------------------------------------------------------ Prüfung
def pruefen(seite, kap_ids):
    meldungen = []
    rest = sorted(set(re.findall(r'§[A-ZÄÖÜ]+§', seite)))
    if rest: meldungen.append('Unbekannte Platzhalter: ' + ', '.join(rest))
    text = re.sub(r'<script\b.*?</script[^>]*>|<style\b.*?</style[^>]*>', '', seite, flags=re.S | re.I)
    text = re.sub(r'data:image/[^"]+', '', text)
    gv = re.sub(r'[(„]—[)“]', '', text)  # das Zeichen selbst, etwa in der Prüfregel „Geviertstrich (—)“
    if '—' in gv: meldungen.append('Geviertstrich im Text (%d×)' % gv.count('—'))
    for m in sorted(set(re.findall(r'href="#([a-z0-9-]+)"', text))):
        if m not in kap_ids: meldungen.append('Verweis auf unbekanntes Kapitel: #' + m)
    if doppelt: meldungen.append('Kapitel doppelt: ' + ', '.join(doppelt))
    if FEHLEND: meldungen.append('Fehlende Abbildungen: ' + ', '.join(sorted(set(FEHLEND))))
    return meldungen

# ------------------------------------------------------------------ Seite
CSS = '''
:root { --leit: %(leit)s; --leit2: %(leit2)s; --akzent: %(akzent)s; --leit100: %(leit100)s; --g100: #F5F6F7; --g200: #E7E9EC; --g300: #D5D8DD; --g700: #555B64; --text: #15171A; --gelb100: #FFF3C4; --gelbtext: #7A5A00; --rot: #B4232F; --flaeche: #FFFFFF; }
* { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body { margin: 0; background: var(--flaeche); color: var(--text); font: 16px/1.6 %(schrift)s; }
.kopf { background: var(--leit); color: #fff; padding: 44px 32px 36px; }
.kopf .in { max-width: 1180px; margin: 0 auto; display: flex; gap: 22px; align-items: center; }
.kopf .logo svg { width: 56px; height: 56px; display: block; }
.kopf h1 { font-size: 34px; line-height: 1.2; margin: 0 0 8px; text-wrap: balance; }
.kopf p { margin: 0; font-size: 17px; opacity: 0.92; }
.kopf .sprache { margin-left: auto; align-self: flex-start; color: #fff; border: 1px solid rgba(255,255,255,0.6); border-radius: 4px; padding: 4px 12px; font-size: 14px; font-weight: 600; text-decoration: none; white-space: nowrap; }
.kopf .sprache:hover, .kopf .sprache:focus-visible { background: rgba(255,255,255,0.15); outline: none; }
.rahmen { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: 270px minmax(0, 1fr); gap: 40px; padding: 32px; }
nav { position: sticky; top: 16px; align-self: start; max-height: calc(100vh - 32px); overflow: auto; font-size: 14px; }
nav h2 { font-size: 13px; color: var(--g700); margin: 0 0 8px; letter-spacing: 0.02em; }
nav ol { list-style: none; margin: 0; padding: 0; }
nav a { display: flex; gap: 8px; padding: 5px 8px; color: var(--text); text-decoration: none; border-radius: 4px; line-height: 1.35; }
nav a span { color: var(--leit); font-weight: 700; min-width: 22px; }
nav a:hover, nav a:focus-visible { background: var(--leit100); outline: none; }
main { min-width: 0; }
section { padding-bottom: 24px; border-bottom: 1px solid var(--g200); margin-bottom: 32px; }
h2 { color: var(--leit); font-size: 25px; line-height: 1.25; margin: 8px 0 16px; display: flex; gap: 12px; align-items: baseline; text-wrap: balance; }
h2 .nr { background: var(--leit); color: #fff; font-size: 15px; border-radius: 4px; padding: 2px 9px; flex: 0 0 auto; }
h3 { font-size: 18px; color: var(--leit2); margin: 26px 0 8px; }
p, li { max-width: 78ch; }
li { margin-bottom: 6px; }
ol.schritte { counter-reset: s; list-style: none; padding: 0; }
ol.schritte li { counter-increment: s; position: relative; padding: 4px 0 8px 44px; }
ol.schritte li::before { content: counter(s); position: absolute; left: 0; top: 4px; width: 30px; height: 30px; border-radius: 50%%; background: var(--leit); color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; }
figure { margin: 16px 0 20px; }
figure img { max-width: 100%%; height: auto; border: 1px solid var(--g300); border-radius: 4px; display: block; }
figure.fehlt .platz { border: 2px dashed var(--rot); color: var(--rot); padding: 24px; border-radius: 4px; }
figcaption { font-size: 13.5px; color: var(--g700); margin-top: 6px; }
.zwei-bild { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: 28px; align-items: start; }
.zwei-bild > * { min-width: 0; }
.zwei-bild figure { margin-top: 0; }
.zwei-bild.handy { grid-template-columns: minmax(0, 300px) minmax(0, 300px); }
.tab { overflow-x: auto; margin: 12px 0 16px; }
table { width: 100%%; border-collapse: collapse; font-size: 15px; }
th { text-align: left; color: var(--leit); border-bottom: 2px solid var(--leit); padding: 8px 12px 8px 0; vertical-align: bottom; }
td { border-bottom: 1px solid var(--g300); padding: 8px 12px 8px 0; vertical-align: top; }
code { background: var(--g100); padding: 1px 5px; border-radius: 3px; font-size: 13.5px; font-family: ui-monospace, Consolas, 'Courier New', monospace; }
pre { background: var(--g100); padding: 12px 14px; border-radius: 4px; overflow-x: auto; font-size: 13.5px; }
kbd { border: 1px solid var(--g300); border-bottom-width: 2px; border-radius: 4px; padding: 0 6px; font-size: 13px; background: var(--g100); font-family: inherit; white-space: nowrap; }
/* Hinweiskasten: Rahmen ringsum und ein Zeichen (i = Hinweis, ! = wichtig); keine Balken am linken Rand */
.box { position: relative; background: var(--leit100); border: 1px solid var(--g300); padding: 12px 16px 12px 50px; margin: 16px 0; border-radius: 6px; }
.box::before { content: 'i'; position: absolute; left: 15px; top: 13px; width: 22px; height: 22px; border-radius: 50%%; background: var(--leit); color: #fff; font-size: 14px; font-weight: 700; line-height: 22px; text-align: center; }
.box.warn { background: var(--gelb100); border-color: var(--gelbtext); }
.box.warn::before { content: '!'; background: var(--gelbtext); }
.chip { font-size: 12px; font-weight: 700; border-radius: 9px; padding: 2px 9px; white-space: nowrap; }
.chip.hinweis { background: var(--leit100); color: var(--leit2); } .chip.warnung { background: var(--gelb100); color: var(--gelbtext); } .chip.fehler { background: var(--rot); color: #fff; }
.faq details { border: 1px solid var(--g300); border-radius: 4px; margin-bottom: 8px; padding: 10px 14px; }
.faq summary { cursor: pointer; font-weight: 700; color: var(--leit); }
.faq details p, .faq details ul { margin: 8px 0 0; }
.fuss { max-width: 1180px; margin: 0 auto; padding: 0 32px 48px; color: var(--g700); font-size: 13px; }
a { color: var(--leit); }
@media (max-width: 900px) { .rahmen { grid-template-columns: 1fr; padding: 16px; gap: 16px; } nav { position: static; max-height: none; } .zwei-bild, .zwei-bild.handy { grid-template-columns: 1fr !important; } .kopf { padding: 28px 16px; } .kopf h1 { font-size: 26px; } }
@media print { nav, .kopf p { display: none; } .rahmen { display: block; padding: 0; } .kopf { background: none; color: var(--leit); padding: 0 0 16px; } section { break-inside: auto; border: 0; } h2 { break-after: avoid; } figure, table { break-inside: avoid; } .faq details { border: 0; padding: 0; } }
'''

def logo_svg():
    try:
        s = open(os.path.join(ED, edj.get('logo', 'logo.svg')), encoding='utf-8').read()
        return re.sub(r'<\?xml.*?\?>', '', s)
    except OSError:
        return ''

def favicon():
    try:
        s = open(os.path.join(ED, edj.get('favicon', 'favicon.svg')), encoding='utf-8').read()
        return '<link rel="icon" href="data:image/svg+xml;base64,%s">' % base64.b64encode(s.encode()).decode()
    except OSError:
        return ''

def seite(kapitel, titel, art, h1, unterzeile, beschreibung, gegen=''):
    sprachlink = '<a class="sprache" href="%s" hreflang="%s" lang="%s">%s</a>' % (E(gegen), GEGEN[2], GEGEN[2], GEGEN[1]) if gegen else ''
    nav = ''.join('<li><a href="#%s"><span>%d</span>%s</a></li>' % (k['id'], n + 1, E(re.sub('<[^>]+>', '', ersetzen(NAVTITEL.get(k['id']) or k['titel'])))) for n, k in enumerate(kapitel))
    inhalt = ''.join('<section id="%s"><h2><span class="nr">%d</span>%s</h2>%s</section>' % (k['id'], n + 1, E(ersetzen(k['titel'])), k['inhalt']) for n, k in enumerate(kapitel))
    css = CSS % dict(FARBE, schrift=hbj.get('schrift', "Inter, 'Segoe UI', Arial, sans-serif"))
    fuss = '%s %s · %s · %s %s · %s' % (E(NAME), E(VERSION), E(art), T('Stand', 'As of'), E(hbj.get('stand', 'November 2026')), ed('fuss', T('Die Abbildungen zeigen das Beispielprojekt „Stadtmobilität“ mit Beispielwerten.', 'The figures show the “Urban mobility” sample project with sample values.')))
    s = '''<!doctype html>
<html lang="%s">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%s</title>
<meta name="description" content="%s">
%s
<style>%s</style>
</head>
<body>
<header class="kopf"><div class="in"><div class="logo" aria-hidden="true">%s</div><div><h1>%s</h1><p>%s</p></div>%s</div></header>
<div class="rahmen">
<nav aria-label="%s"><h2>%s</h2><ol>%s</ol></nav>
<main>%s</main>
</div>
<p class="fuss">%s</p>
<script>window.addEventListener('beforeprint', function () { document.querySelectorAll('details').forEach(function (d) { d.open = true; }); });</script>
</body>
</html>
''' % (SP, E(titel), E(beschreibung), favicon(), css, logo_svg(), E(h1), E(unterzeile), sprachlink, T('Inhaltsverzeichnis', 'Table of contents'), T('Inhalt', 'Contents'), nav, inhalt, fuss)
    return ersetzen(s)

if not KAP:
    sys.exit('Keine Kapitel in %s/*.py gefunden.' % ('chapters-en' if EN else 'chapters'))

h1 = ersetzen(ed('titel', T('Mit §NAME§ gestalten Sie animierte Grafiken, ohne zu zeichnen', 'With §NAME§ you design animated graphics without drawing')))
voll = seite(KAP, T('Benutzerhandbuch %s', '%s User Guide') % NAME, T('Benutzerhandbuch', 'User guide'), h1,
             T('Benutzerhandbuch · Version %s · für Erstellende, Empfänger, p&c-Nutzende und Betreuende', 'User guide · Version %s · for creators, recipients, p&c users and maintainers') % VERSION,
             T('Benutzerhandbuch zu %s %s: Grafiken anlegen, Inhalte und Daten pflegen, animieren, prüfen, mit p&c befüllen, in Deutsch und Englisch arbeiten und exportieren.',
               'User guide for %s %s: create graphics, maintain content and data, animate, check, fill with p&c, work in German and English, and export.') % (NAME, VERSION),
             GEGEN[0][0] if GEGEN else '')
kurzkap = [k for k in KAP if k['id'] in KURZ]
kurz = seite(kurzkap, T('Anleitung %s', '%s Quick Guide') % NAME, T('Kurzanleitung', 'Quick guide'), T('Kurzanleitung: die ersten Schritte mit %s', 'Quick guide: your first steps with %s') % NAME,
             T('Kurzanleitung · Version %s · ausführlich im Benutzerhandbuch', 'Quick guide · Version %s · full details in the user guide') % VERSION,
             T('Kurzanleitung zu %s %s: erste Grafik, Oberfläche, Arbeiten direkt auf der Grafik, Tastenkürzel und häufige Fragen.',
               'Quick guide for %s %s: first graphic, interface, working directly on the graphic, keyboard shortcuts and frequently asked questions.') % (NAME, VERSION),
             GEGEN[0][1] if GEGEN else '')

meld = pruefen(voll, set(ids))
unbenutzt = sorted({os.path.splitext(os.path.basename(f))[0] for f in glob.glob(os.path.join(BILDER, '*.png'))} - BENUTZT)
for m in meld:
    print('!', m)
if unbenutzt:
    print('  nicht verwendete Abbildungen:', ', '.join(unbenutzt))
if arg.pruefen:
    print('[%s] %d Kapitel, %d Abbildungen verwendet' % (SP, len(KAP), len(BENUTZT)))
    sys.exit(1 if meld else 0)

os.makedirs(ZIEL, exist_ok=True)
for name, inhalt in ((HB_DATEI, voll), (KURZ_DATEI, kurz)):
    pfad = os.path.join(ZIEL, name)
    open(pfad, 'w', encoding='utf-8').write(inhalt)
    print('%s  %d KB' % (pfad, len(inhalt.encode('utf-8')) // 1024))
print('[%s] %d Kapitel, Kurzanleitung %d Kapitel' % (SP, len(KAP), len(kurzkap)))
sys.exit(1 if meld else 0)
