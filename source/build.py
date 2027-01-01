# vizfoo · Build: setzt Kern und Edition zu einer einzigen, offline lauffähigen HTML-Datei zusammen.
# Aufruf: python3 build.py [--edition ORDNER] [--ausgabe DATEI]
#   ORDNER   Edition mit edition.json (Standard: ../editions/neutral)
#   DATEI    Zieldatei (Standard: "ausgabe" aus edition.json, relativ zum Edition-Ordner)
#
# Der Kern (src/) enthält keine Marke. Gestaltungen, Schriften, Symbolsätze, Logo, Oberflächenfarben,
# Vorgaben und Texte kommen aus der Edition; siehe DEVELOPMENT.de.md, Abschnitt „Editionen“ (englisch: DEVELOPMENT.md, „Editions“).
#
# Aufbau der Datei
#   - Programmteile und Symbole liegen gzip-komprimiert und base64-kodiert in <script type="application/x-gs-gzip">.
#   - Ein kleiner Lader entpackt sie beim Start (DecompressionStream) und fügt sie in fester Reihenfolge ein.
#   - Eine Inhaltssicherheitsrichtlinie erlaubt nur den Lader und die entpackten Programmteile (sha256).
#   - Eingefügte Teile tragen data-z und werden beim Speichern wieder entfernt; die Datei bleibt kompakt.
import argparse, base64, gzip, hashlib, json, re, os, struct, subprocess, sys, urllib.parse, zlib
H = os.path.dirname(os.path.abspath(__file__))
P = lambda *a: os.path.join(H, *a)
# Bibliotheken: aus node_modules (nach npm install) oder aus der mitgelieferten Kopie in vendor/ (offline, ohne npm)
NM = P('node_modules') if os.path.exists(P('node_modules', 'd3-array')) else P('vendor')
ESB = os.path.join(P('node_modules'), '.bin', 'esbuild')

ap = argparse.ArgumentParser(description='vizfoo bauen')
ap.add_argument('--edition', default=P('..', 'editions', 'neutral'), help='Ordner der Edition (mit edition.json)')
ap.add_argument('--ausgabe', default=None, help='Zieldatei')
arg = ap.parse_args()
ED = os.path.abspath(arg.edition)
if not os.path.exists(os.path.join(ED, 'edition.json')): sys.exit('Keine edition.json in ' + ED)
EDI = json.load(open(os.path.join(ED, 'edition.json'), encoding='utf-8'))
NAME = EDI.get('name', 'vizfoo')
esc = lambda t: str(t).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;').replace("'", '&#39;')
def pfad(p):
    """kern:… relativ zu source/, npm:… aus node_modules oder vendor/, sonst relativ zum Edition-Ordner"""
    if p.startswith('kern:'): return P(p[5:])
    if p.startswith('npm:'): return os.path.join(NM, p[4:])
    return os.path.join(ED, p)

def lese(p):
    t = open(p, encoding='utf-8').read()
    t = re.sub(r'^//# sourceMappingURL=.*$', '', t, flags=re.M)
    assert '</script' not in t.lower(), p
    return t

def minifiziere(code, name):
    """Eigenen Code mit esbuild verdichten (Leerraum und Syntax; Namen bleiben lesbar). Ohne esbuild bleibt der Code unverändert."""
    exe = ESB
    if not os.path.exists(exe): print('  esbuild fehlt, ' + name + ' unverdichtet'); return code
    r = subprocess.run([exe, '--minify-whitespace', '--minify-syntax', '--target=es2020', '--charset=utf8', '--legal-comments=none'], input=code.encode('utf-8'), capture_output=True)
    if r.returncode: raise SystemExit(name + ': ' + r.stderr.decode())
    out = r.stdout.decode('utf-8'); assert '</script' not in out.lower(); return out

D3 = ['d3-array/dist/d3-array.min.js', 'd3-path/dist/d3-path.min.js', 'd3-shape/dist/d3-shape.min.js', 'd3-hierarchy/dist/d3-hierarchy.min.js',
      'd3-dispatch/dist/d3-dispatch.min.js', 'd3-quadtree/dist/d3-quadtree.min.js', 'd3-timer/dist/d3-timer.min.js', 'd3-force/dist/d3-force.min.js', 'd3-sankey/dist/d3-sankey.min.js']
KERN = ['00-core.js', '00b-sprache.js', '01-szene.js', '02-render.js', '03-anim.js', '04-rahmen.js', '09b-geo-daten.js', '09-geo.js', '10-m-daten.js', '11-m-schaubild.js', '12-m-erklaer.js', '13-m-lage.js', '15-m-strategie.js', '15b-m-strategie.js', '16-m-sonderformen.js','17-m-analyse.js','18-m-steuerung.js','18b-m-steuerung.js','19-m-vorlagen.js','19b-m-vorlagen.js','10b-m-verlaeufe.js','10c-m-anteile.js','17b-m-topo.js','19c-m-vorlagen.js','10d-m-einblicke.js','19d-m-einblicke.js', '10e-m-evidenz.js', '10f-m-modelle.js', '10g-m-erklaeren.js', '10h-m-produkt.js', '10i-m-wachstum.js', '19e-m-entscheiden.js', '19f-m-entscheiden.js', '19g-m-abwaegen.js', '19h-m-beschliessen.js', '19i-m-folie.js', '10j-m-maerkte.js', '10k-m-zeitraffer.js', '17c-m-muster.js', '19j-m-netze.js', '19k-m-steuern.js', '10l-m-karten.js', '10m-m-zeit.js', '10n-m-laender.js', '19l-m-felder.js', '19n-m-betrieb.js', '19o-m-nachhaltigkeit.js',
        '14-szene-frei.js', '20-player.js', '20d-zeichenschutz.js', '20a-annahme.js', '20b-regelwerk.js', '20c-buch.js', '21-app.js', '21b-sprache.js', '21c-sicherung.js', '21d-anschluss.js', '22-inspektor.js', '23-pruefung.js', '24-sammel.js', '25-design.js', '26-buehne.js', '27-beispiele.js', '28-folien.js', '28b-sperre.js', '29-fassungen.js', '29b-datei.js', '30-export.js']
# Beispielprojekte (src/examples/*.js): melden sich bei GS.Beispiele an (27-beispiele.js)
# VIZFOO_BEISPIELE=id,id baut nur diese Beispielprojekte ein (zum Entwickeln einzelner Projekte nebeneinander)
NUR_BSP = [x for x in os.environ.get('VIZFOO_BEISPIELE', '').split(',') if x]
KERN += sorted('examples/' + f for f in os.listdir(P('src', 'examples')) if f.endswith('.js') and (not NUR_BSP or f[:-3] in NUR_BSP))
# Wörterbücher (src/i18n/*.js, alphabetisch): reine Daten, nach allen Modulen geladen. Eingebunden werden nur Sprachen,
# die in GS.SPRACHEN (src/00b-sprache.js) stehen; Übersetzervorlagen einer weiteren Sprache (tools/sprache.js vorlage --lang xx)
# vergrößern die App also erst, wenn die Sprache dort eingetragen ist.
SPRACHEN = re.findall(r"\['([a-z]{2,3})'", re.search(r'GS\.SPRACHEN\s*=\s*\[(.*?)\];', lese(P('src', '00b-sprache.js')), re.S).group(1))
KERN += sorted('i18n/' + f for f in os.listdir(P('src', 'i18n')) if f.endswith('.js') and f.split('-')[0] in SPRACHEN and not (NUR_BSP and f.startswith('en-beispiel-') and f[12:-3] not in NUR_BSP))
# Neue Formen (src/forms/, alphabetisch): je Form eine Moduldatei <key>.js, eingebunden nach den übrigen Modulen und vor
# 14-szene-frei.js; ihre Wörterbücher <key>.<sprache>.js (etwa <key>.en.js) nach allen anderen Wörterbüchern.
# Ohne Dateien im Ordner bleibt die Ausgabe bitgleich. Anlegen und entfernen mit tools/new-form.js (npm run new:form).
FORMEN = sorted(os.listdir(P('src', 'forms'))) if os.path.isdir(P('src', 'forms')) else []
FORM_MOD = [f for f in FORMEN if re.fullmatch(r'[a-z][a-z0-9_]*\.js', f)]
FORM_WB = [f for f in FORMEN if re.fullmatch(r'[a-z][a-z0-9_]*\.[a-z]{2}\.js', f)]
for f in FORMEN:
    if f.endswith('.js') and f not in FORM_MOD and f not in FORM_WB:
        sys.exit('src/forms/' + f + ': Name passt nicht (erwartet <key>.js oder <key>.<sprache>.js, Kleinbuchstaben)')
KERN[KERN.index('14-szene-frei.js'):KERN.index('14-szene-frei.js')] = ['forms/' + f for f in FORM_MOD]
KERN += ['forms/' + f for f in FORM_WB if f.split('.')[-2] in SPRACHEN]
STUDIO = ['40-copilot.js', '41-ki.js']

d3 = ';\n'.join(lese(os.path.join(NM, f)) for f in D3) + ';'
elk = lese(os.path.join(NM, 'elkjs/lib/elk.bundled.js')) + ';'
kern = minifiziere('\n'.join(lese(P('src', f)) for f in KERN), 'gs-core')
studio = minifiziere('\n'.join(lese(P('src', f)) for f in STUDIO), 'gs-studio')
office = ';\n'.join([lese(os.path.join(NM, 'pptxgenjs/dist/pptxgen.bundle.js')), lese(os.path.join(NM, 'jspdf/dist/jspdf.umd.min.js')), lese(os.path.join(NM, 'svg2pdf.js/dist/svg2pdf.umd.min.js'))]) + ';'
gif = lese(os.path.join(NM, 'gifenc/dist/gifenc.js'))
media = ';\n'.join([lese(os.path.join(NM, 'mp4-muxer/build/mp4-muxer.js')), lese(os.path.join(NM, 'webm-muxer/build/webm-muxer.js')),
                   '(function(){var exports={};\n' + gif + '\nwindow.gifenc=exports;})();'])
css = open(P('src/app.css'), encoding='utf-8').read()
# zusätzliche Stilblätter je Bereich (src/styles/*.css, alphabetisch) nach app.css
if os.path.isdir(P('src', 'styles')):
    for f in sorted(os.listdir(P('src', 'styles'))):
        if f.endswith('.css'): css += '\n' + open(P('src', 'styles', f), encoding='utf-8').read()
if EDI.get('oberflaeche'): css += '\n' + open(pfad(EDI['oberflaeche']), encoding='utf-8').read()
fonts = ''
for f in EDI.get('webschriften', []):
    b = base64.b64encode(open(pfad(f['datei']), 'rb').read()).decode()
    fonts += f"@font-face{{font-family:'{f['familie']}';font-weight:{f['schnitt']};font-style:normal;font-display:block;src:url(data:font/woff2;base64,{b}) format('woff2');}}\n"
b64 = lambda p: base64.b64encode(open(pfad(p), 'rb').read()).decode()
pdffonts = json.dumps({fam: {k: b64(v) for k, v in d.items()} for fam, d in EDI.get('pdfschriften', {}).items()})

# Gestaltungen und Symbolsätze der Edition
gest = json.load(open(pfad(EDI['gestaltungen']), encoding='utf-8'))
symcfg = json.load(open(pfad(EDI['symbole']), encoding='utf-8')) if EDI.get('symbole') else {'saetze': [], 'begriffe': {}}
symbole = {}
for st in symcfg.get('saetze', []):
    roh = json.load(open(pfad(st['datei']), encoding='utf-8'))
    if st.get('format') == 'svg-meta':      # {"svg": {schluessel: svg}, "meta": [[schluessel, name, tags], …]}
        symbole[st['id']] = {'svg': roh.get('svg', {}), 'meta': {m[0]: [m[1], m[2] if len(m) > 2 else ''] for m in roh.get('meta', [])}}
    elif st.get('format') == 'begriffe':    # {schluessel: {"b": name, "svg": svg}}
        symbole[st['id']] = {'svg': {k: v['svg'] for k, v in roh.items()}, 'meta': {k: [v.get('b', k), v.get('f', '')] for k, v in roh.items()}}
    else:                                   # {schluessel: svg}
        symbole[st['id']] = {'svg': roh, 'meta': {}}
edition = {
    'id': EDI['id'], 'name': NAME, 'format': EDI.get('format'),
    'logo': open(pfad(EDI['logo']), encoding='utf-8').read().strip() if EDI.get('logo') else '',
    'gestaltungen': gest['gestaltungen'], 'schriften': gest.get('schriften', {}),
    'symbole': {'begriffe': symcfg.get('begriffe', {}), 'oberflaeche': symcfg.get('oberflaeche'),
                'saetze': [{k: v for k, v in st.items() if k not in ('datei', 'format')} for st in symcfg.get('saetze', [])]},
    'vorgaben': EDI.get('vorgaben', {}), 'pruefung': EDI.get('pruefung', {}), 'texte': EDI.get('texte', {})
}
edition_json = json.dumps(edition, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
symbole_json = json.dumps(symbole, ensure_ascii=False, separators=(',', ':'))

# Lader: entpackt alle komprimierten Teile der Reihe nach und fügt sie ein (JSON vor Programmcode)
LADER = ("(async function(){var L=document.querySelectorAll('script[type=\"application/x-gs-gzip\"]');"
         "async function ent(t){var s=atob(t.trim()),b=new Uint8Array(s.length);for(var i=0;i<s.length;i++)b[i]=s.charCodeAt(i);"
         "return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();}"
         "try{for(var i=0;i<L.length;i++){var q=L[i],txt=await ent(q.textContent),e=document.createElement('script');e.id=q.getAttribute('data-ziel');e.setAttribute('data-z','');"
         "if(q.getAttribute('data-art')==='json')e.type='application/json';e.textContent=txt;document.body.appendChild(e);}}"
         "catch(x){var a=document.getElementById('app');if(a){var l=null;"
         # Sprache der Meldung: Empfängerfassung nach dem Projekt, sonst gemerkte Wahl im Browser, sonst Browsersprache, sonst beide
         "try{var s=JSON.parse((document.getElementById('app-state')||{}).textContent||'null');if(s&&s.cfg&&s.cfg.modus==='empfaenger'&&s.projekt&&s.projekt.meta)l=s.projekt.meta.sprache;}catch(y){}"
         "if(l!=='de'&&l!=='en'){try{l=localStorage.getItem('vizfoo-sprache')||localStorage.getItem('vizpat-sprache');}catch(y){}}"
         "if(l!=='de'&&l!=='en'){var n=String(navigator.language||'').slice(0,2).toLowerCase();l=n==='de'||n==='en'?n:'';}"
         "var T={de:'" + esc(NAME) + " konnte nicht entpackt werden. Bitte öffnen Sie die Datei in einem aktuellen Chrome, Edge, Firefox oder Safari.',"
         "en:'" + esc(NAME) + " could not be unpacked. Please open the file in a current version of Chrome, Edge, Firefox or Safari.'};"
         "a.innerHTML='<div style=\"font:16px Arial;color:#B3261E;padding:40px\">'+(l?[l]:['de','en']).map(function(k){return '<p lang=\"'+k+'\" style=\"margin:0 0 12px\">'+T[k]+'</p>';}).join('')+'</div>';}"
         "console.error(x);}})();")

TEILE = [  # Reihenfolge = Ladereihenfolge
    ('data-symbole', 'json', symbole_json),
    ('lib-d3', 'js', d3), ('lib-elk', 'js', elk), ('gs-core', 'js', kern), ('gs-studio', 'js', studio),
    ('lib-office', 'js', office), ('lib-media', 'js', media)]

def z(text):
    # gzip mit festem Kopf (mtime 0, XFL 2, Betriebssystem 255 = unbekannt) und reinem Deflate-Strom, damit jede
    # Python-Version und jedes Betriebssystem dieselben Bytes erzeugt (gzip.compress trägt je nach Version das System ein).
    roh = text.encode('utf-8')
    c = zlib.compressobj(9, zlib.DEFLATED, -15)
    daten = b'\x1f\x8b\x08\x00\x00\x00\x00\x00\x02\xff' + c.compress(roh) + c.flush() + struct.pack('<II', zlib.crc32(roh) & 0xffffffff, len(roh) & 0xffffffff)
    return base64.b64encode(daten).decode()
sha = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode('utf-8')).digest()).decode() + "'"
hashes = [sha(LADER)] + [sha(t) for (_, art, t) in TEILE if art == 'js']
csp = ("default-src 'none'; script-src " + ' '.join(hashes) + "; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; "
       "media-src data: blob:; connect-src data: blob:; worker-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")

fav = open(pfad(EDI.get('favicon') or EDI['logo']), encoding='utf-8').read().strip()
vers = re.search(r"GS\.VERSION = '([^']+)'", open(P('src', '00-core.js'), encoding='utf-8').read()).group(1)
gz = ''.join(f'<script type="application/x-gs-gzip" data-ziel="{i}" data-art="{art}">{z(t)}</script>\n' for (i, art, t) in TEILE)

# Linkvorschau der veröffentlichten Fassung (edition.json „vorschau“: url, titel, text, bild, bildtext); ohne Angabe entfällt sie
VO = EDI.get('vorschau') or {}
OG = [('og:type', 'website' if VO else None), ('og:site_name', NAME if VO else None), ('og:url', VO.get('url')), ('og:title', VO.get('titel')), ('og:description', VO.get('text')),
      ('og:image', VO.get('bild')), ('og:image:width', VO.get('breite')), ('og:image:height', VO.get('hoehe')), ('og:image:alt', VO.get('bildtext'))]
vorschau = ''.join(f'\n<meta property="{k}" content="{esc(str(v))}">' for k, v in OG if v) + ('\n<meta name="twitter:card" content="summary_large_image">' if VO.get('bild') else '')
html = f'''<!doctype html>
<html lang="{esc(EDI.get('vorgaben', {}).get('sprache', 'de'))}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{csp}">
<meta name="description" content="{esc(EDI.get('beschreibung', ''))}">
<meta name="generator" content="{esc(NAME)} {vers}">{vorschau}
<title>{esc(NAME)}</title>
<link rel="icon" href="data:image/svg+xml,{urllib.parse.quote(fav)}">
<style id="gs-fonts">{fonts}</style>
<style id="gs-css">{css}</style>
</head>
<body>
<div id="app" aria-busy="true"><div style="display:flex;align-items:center;justify-content:center;height:100vh;color:var(--leit);font-weight:700;font-family:var(--font)">{esc(NAME)} wird geladen …</div></div>
<script type="application/json" id="app-state"></script>
<script type="application/json" id="data-edition">{edition_json}</script>
<script type="application/json" id="data-pdf-fonts">{pdffonts}</script>
{gz}<script id="gs-lader">{LADER}</script>
</body>
</html>
'''
ziel = os.path.abspath(arg.ausgabe or os.path.join(ED, EDI.get('ausgabe', 'dist/vizfoo.html')))
os.makedirs(os.path.dirname(ziel), exist_ok=True)
open(ziel, 'w', encoding='utf-8').write(html)
groessen = ', '.join(f'{i} {len(t) // 1024}→{len(z(t)) // 1024} KB' for (i, _, t) in TEILE)
print(ziel, len(html) // 1024, 'KB', 'Version', vers, 'Edition', EDI['id'])
print('  ' + groessen)
