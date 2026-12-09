# Vizfoo · Werkzeug: erzeugt die Gestaltungen der neutralen Edition aus wenigen Grundfarben und prüft sie.
# Aufruf: python3 tools/gestaltungen-erzeugen.py   ->  ../editions/neutral/designs.json
#
# Je Gestaltung werden Leitfarbe, Akzent, Grauskala und Datenreihen festgelegt; alle Farbrollen, Paletten,
# Grautöne und das PowerPoint-Farbschema werden daraus abgeleitet. Geprüft wird:
#   - Textrollen mindestens 4,5:1 auf Hintergrund, heller Fläche und Fläche (WCAG AA)
#   - Schrift auf der Leitfarbe mindestens 4,5:1
#   - die ersten sechs Datenreihen mindestens 3:1 zum Hintergrund und untereinander unterscheidbar
import json, math, os, sys

H = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(H, '..', '..', 'editions', 'neutral', 'designs.json')

def rgb(h): h = h.lstrip('#'); return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
def hexf(c): return '#' + ''.join('%02X' % max(0, min(255, round(v))) for v in c)
def mix(a, b, t): x, y = rgb(a), rgb(b); return hexf([x[i] + (y[i] - x[i]) * t for i in range(3)])
def lum(h):
    c = [v / 255 for v in rgb(h)]; c = [v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def kontrast(a, b): x, y = lum(a), lum(b); return (max(x, y) + 0.05) / (min(x, y) + 0.05)
def lab(h):
    def f(t): return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116
    c = [v / 255 for v in rgb(h)]; c = [((v + 0.055) / 1.055) ** 2.4 if v > 0.04045 else v / 12.92 for v in c]
    x = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047; y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722; z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]
def de(a, b): return math.dist(lab(a), lab(b))
def lesbar(c, gruende, ziel, gegen):
    """c so lange Richtung 'gegen' mischen, bis es auf allen Gründen den Zielkontrast erreicht"""
    t = 0
    while min(kontrast(mix(c, gegen, t), g) for g in gruende) < ziel and t < 1: t += 0.02
    return mix(c, gegen, t)

GRAU_KUEHL = {'25': '#F7F8FA', '50': '#F1F3F6', '100': '#E6EAF0', '150': '#EEF0F3', '200': '#DDE1E6', '300': '#C4C9D0', '400': '#A9AFB8', '500': '#7A818C', '600': '#5F6673', '700': '#4A505C', '900': '#16181D'}
GRAU_WARM = {'25': '#F9F8F6', '50': '#F3F1EE', '100': '#EAE6E0', '150': '#EFECE7', '200': '#DDD8D0', '300': '#C7C0B6', '400': '#ADA59A', '500': '#857D72', '600': '#6B645A', '700': '#534D45', '900': '#1C1A17'}
W = '#FFFFFF'

def hell(id, name, schrift, P, Pd, A, N, reihen, pos='#2E8B57', neg='#C0392B', warn='#E0A21F', info=None):
    gr = [W, N['50'], N['100']]
    c = {'bg': W, 'text': N['900'], 'muted': N['700'], 'subtle': N['600'], 'line': N['200'], 'lineStrong': N['500'], 'achse': N['500'],
         'panel': W, 'panel2': N['50'], 'panel3': N['25'], 'flaeche': N['100'], 'primary': P, 'primaryDark': Pd, 'onPrimary': W,
         'accent': A, 'accentText': lesbar(A, gr, 4.6, N['900']), 'accentSoft': mix(P, W, 0.88), 'title': N['900'], 'focus': P,
         'compare': N['300'], 'context': N['100'], 'pos': pos, 'neg': neg, 'posText': lesbar(pos, gr, 4.6, N['900']), 'negText': lesbar(neg, gr, 4.6, N['900']),
         'grenze': neg, 'hinweis': '#FCE9B2'}
    return {'id': id, 'name': name, 'kurz': name, 'dark': False, 'symbolsatz': 'lucide', 'schrift': schrift, 'c': c, 'series': reihen,
            'seq': [mix(P, W, 0.93), mix(P, W, 0.75), mix(P, W, 0.5), mix(P, W, 0.25), P, Pd],
            'seq2': [N['25'], mix(A, W, 0.7), mix(A, W, 0.4), A, c['accentText']],
            'div': [neg, mix(neg, W, 0.55), N['50'], mix(P, W, 0.5), P],
            'risk': [mix(pos, W, 0.85), '#FBE7A6', '#F0AE6E', neg],
            'status': {'gut': pos, 'warnung': warn, 'kritisch': neg, 'offen': N['400'], 'info': info or reihen[2]},
            'grau': {'g100': N['50'], 'g150': N['150'], 'g200': N['100'], 'g300': N['200'], 'g400': N['300'], 'g800': N['700'], 'g1000': N['900']},
            'themeXml': {'dk1': N['900'][1:], 'lt1': 'FFFFFF', 'dk2': P[1:], 'lt2': N['50'][1:], 'acc': [r[1:] for r in reihen[:6]], 'hl': P[1:], 'fhl': (info or reihen[2])[1:]}}

def dunkel(id, name, schrift, bg, text, P, Pd, A, D, reihen, pos, neg, warn, info):
    """D: Flächen und Linien der dunklen Bühne von dunkel nach hell"""
    gr = [bg, D['panel2'], D['flaeche']]
    c = {'bg': bg, 'text': text, 'muted': D['muted'], 'subtle': D['subtle'], 'line': D['line'], 'lineStrong': D['lineStrong'], 'achse': D['lineStrong'],
         'panel': D['panel'], 'panel2': D['panel2'], 'panel3': D['panel3'], 'flaeche': D['flaeche'], 'primary': P, 'primaryDark': Pd, 'onPrimary': bg,
         'accent': A, 'accentText': lesbar(P, gr, 4.6, text), 'accentSoft': mix(P, bg, 0.82), 'title': text, 'focus': P, 'compare': D['compare'], 'context': D['line'],
         'pos': pos, 'neg': neg, 'posText': lesbar(pos, gr, 4.6, text), 'negText': lesbar(neg, gr, 4.6, text), 'grenze': neg, 'hinweis': D['hinweis']}
    return {'id': id, 'name': name, 'kurz': name, 'dark': True, 'symbolsatz': 'lucide', 'schrift': schrift, 'c': c, 'series': reihen,
            'seq': [D['panel2'], mix(P, bg, 0.82), mix(P, bg, 0.6), mix(P, bg, 0.35), P, Pd],
            'seq2': [D['panel2'], mix(A, bg, 0.7), mix(A, bg, 0.45), A, mix(A, text, 0.5)],
            'div': [neg, mix(neg, bg, 0.55), D['panel2'], mix(P, bg, 0.55), P],
            'risk': [mix(pos, bg, 0.75), mix(warn, bg, 0.6), mix('#E07A3F', bg, 0.45), mix(neg, bg, 0.2)],
            'status': {'gut': pos, 'warnung': warn, 'kritisch': neg, 'offen': D['offen'], 'info': info},
            'themeXml': {'dk1': bg[1:], 'lt1': text[1:], 'dk2': P[1:], 'lt2': D['panel2'][1:], 'acc': [r[1:] for r in reihen[:6]], 'hl': P[1:], 'fhl': info[1:]}}

GESTALTUNGEN = [
    hell('petrol', 'Petrol', 'inter', '#0B6E79', '#084C54', '#E07A1F', GRAU_KUEHL, ['#0B6E79', '#E07A1F', '#5B5FC7', '#2E8B57', '#C2416B', '#8A6D1F', '#5F6673']),
    hell('blau', 'Blau', 'arial', '#1F4F9C', '#15376E', '#D98E04', GRAU_KUEHL, ['#1F4F9C', '#B97800', '#2A9D8F', '#9B4F96', '#C8553D', '#6A7F2A', '#5F6673'], info='#3A7BD5'),
    hell('gruen', 'Grün', 'inter', '#2D6A4F', '#1E4A37', '#C77B30', GRAU_WARM, ['#2D6A4F', '#C77B30', '#3D6FA8', '#A23E6B', '#8C8A2E', '#6B4FA0', '#6B645A'], pos='#2F8F4E', info='#3D6FA8'),
    hell('violett', 'Violett', 'inter', '#5B3FA8', '#3F2B78', '#1B998B', GRAU_KUEHL, ['#5B3FA8', '#1B998B', '#E07A1F', '#C2416B', '#3D7DCA', '#8A6D1F', '#5F6673']),
    hell('terrakotta', 'Terrakotta', 'inter', '#A9492A', '#7A331D', '#2F6F8F', GRAU_WARM, ['#A9492A', '#2F6F8F', '#6E8B3D', '#A9801C', '#7B4F9D', '#3C8C82', '#6B645A'], neg='#A11D3A', info='#2F6F8F'),
    hell('graphit', 'Graphit', 'inter', '#2F3640', '#1C2128', '#E4572E', GRAU_KUEHL, ['#2F3640', '#E4572E', '#3A7CA5', '#5A8A3A', '#B8860B', '#7D4E9E', '#5F6673'], info='#3A7CA5'),
    dunkel('petrolDunkel', 'Petrol dunkel', 'inter', '#121417', '#ECEEF1', '#5CC4CF', '#A6E3E9', '#F0A15A',
           {'muted': '#B8BEC8', 'subtle': '#9AA1AC', 'line': '#2E333B', 'lineStrong': '#6B727D', 'panel': '#1B1F24', 'panel2': '#22272E', 'panel3': '#181B20', 'flaeche': '#2A3038', 'compare': '#4A515B', 'hinweis': '#4A4126', 'offen': '#8A919C'},
           ['#5CC4CF', '#F0A15A', '#9DA0F0', '#5FCB8E', '#EE86A6', '#D9B95A', '#B8BEC8'], '#5FCB8E', '#EE7B6E', '#E0B54E', '#9DA0F0'),
    dunkel('blauDunkel', 'Blau dunkel', 'inter', '#0E1726', '#EAF0F8', '#7FB3FF', '#C3DBFF', '#FFC857',
           {'muted': '#B5C1D3', 'subtle': '#97A5BA', 'line': '#26334A', 'lineStrong': '#5F6F88', 'panel': '#152036', 'panel2': '#1B2840', 'panel3': '#121C2F', 'flaeche': '#22314D', 'compare': '#3F4D66', 'hinweis': '#4A4022', 'offen': '#8592A8'},
           ['#7FB3FF', '#FFC857', '#6FD3B4', '#F28CA8', '#C3A6FF', '#FF9F6B', '#B5C1D3'], '#6FD3A0', '#FF8A80', '#FFC857', '#C3A6FF'),
]

SCHRIFTEN = {
    'inter': {'css': 'Inter, Arial, sans-serif', 'pdf': 'Inter', 'pdfErsatz': 'helvetica', 'lh': 1.22, 'metrik': {'asc': 0.96875, 'desc': 0.2421},
              'schnitte': [{'ab': 600, 'css': 600, 'office': 'Inter SemiBold'}, {'ab': 500, 'css': 500, 'office': 'Inter Medium'}, {'ab': 0, 'css': 400, 'office': 'Inter'}]},
    'arial': {'css': "Arial, 'Liberation Sans', Helvetica, sans-serif", 'pdf': 'LiberationSans', 'pdfErsatz': 'helvetica', 'lh': 1.2, 'metrik': {'asc': 0.905, 'desc': 0.212},
              'schnitte': [{'ab': 600, 'css': 700, 'office': 'Arial', 'officeFett': True}, {'ab': 0, 'css': 400, 'office': 'Arial', 'officeFett': False}]},
}

def pruefen(t):
    c, p = t['c'], []
    for rolle in ('text', 'muted', 'subtle', 'title', 'accentText', 'posText', 'negText', 'primary'):
        for grund in ('bg', 'panel2', 'flaeche'):
            k = kontrast(c[rolle], c[grund])
            if k < 4.5: p.append('%s auf %s %.2f' % (rolle, grund, k))
    if kontrast(c['onPrimary'], c['primary']) < 4.5: p.append('Schrift auf Leitfarbe %.2f' % kontrast(c['onPrimary'], c['primary']))
    s = t['series'][:6]
    for i, r in enumerate(s):
        if kontrast(r, c['bg']) < 3: p.append('Reihe %d auf Hintergrund %.2f' % (i + 1, kontrast(r, c['bg'])))
        for j in range(i):
            if de(r, s[j]) < 22: p.append('Reihen %d und %d zu ähnlich (ΔE %.0f)' % (j + 1, i + 1, de(r, s[j])))
    return p

fehler = False
for t in GESTALTUNGEN:
    p = pruefen(t)
    print('%-14s %s' % (t['id'], 'ok' if not p else '; '.join(p)))
    fehler = fehler or bool(p)
if fehler and '--trotzdem' not in sys.argv: sys.exit('Prüfung nicht bestanden, nichts geschrieben.')
json.dump({'schriften': SCHRIFTEN, 'gestaltungen': GESTALTUNGEN}, open(ZIEL, 'w', encoding='utf-8'), indent=2, ensure_ascii=False)
open(ZIEL, 'a').write('\n')
print('geschrieben:', os.path.relpath(ZIEL))
