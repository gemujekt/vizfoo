# vizfoo · Teilschriften für die PDF-Einbettung aus den vollen Inter-Dateien erzeugen (nur Python-Standardbibliothek).
# Aufruf: python3 tools/schrift-teilmenge.py [--pruefen]      (vorher: npm install, Quelle @expo-google-fonts/inter)
#   --pruefen   nur vergleichen: Endet mit Fehler, wenn die Dateien in assets/ nicht zu Quelle und Zeichenvorrat passen
#
# Die Ausgabe ist reproduzierbar: gleiche Quelle und gleicher Zeichenvorrat ergeben dieselben Bytes.
#   - übernommen werden cmap (nur Format 4, mehr liest jsPDF nicht), glyf, loca, hmtx, hhea, head, maxp, name, OS/2 und post;
#     GSUB und GPOS entfallen, weil jsPDF weder Ligaturen noch Unterschneidung setzt
#   - Bestandteile zusammengesetzter Glyphen (etwa Buchstabe und Akzent) kommen mit
#   - jedes Zeichen bekommt eine eigene Glyphe, auch wenn die Schrift für zwei Zeichen dieselbe Form nutzt (Δ und ∆). Sonst stünde
#     beim Kopieren aus dem PDF das falsche Zeichen, denn jsPDF führt je Glyphe nur ein Zeichen in seiner Rücktabelle (ToUnicode).
# Für Liberation Sans liegt keine volle Quelle vor; fehlende Zeichen setzt der PDF-Export in Inter (src/30-export.js, E.pdfText).
import os, struct, sys

H = os.path.dirname(os.path.abspath(__file__))
QUELLE = os.path.join(H, '..', 'node_modules', '@expo-google-fonts', 'inter')
ZIEL = os.path.join(H, '..', 'assets')
DATEIEN = [('Inter_400Regular.ttf', 'Inter-400Regular-subset.ttf'), ('Inter_600SemiBold.ttf', 'Inter-600SemiBold-subset.ttf')]

# Zeichenvorrat (Bereiche einschließlich); Zeichen, die Inter nicht hat, werden übergangen
BEREICHE = [
    (0x0020, 0x007E), (0x00A0, 0x017F),                                       # Latin-1, Latin Extended-A
    (0x0180, 0x024F), (0x0259, 0x0259),                                       # Latin Extended-B: Rumänisch, Vietnamesisch, Pinyin, Aserbaidschanisch
    (0x02B9, 0x02BC), (0x02C6, 0x02C7), (0x02C9, 0x02CB), (0x02D8, 0x02DD),   # einzeln stehende Zeichen und Akzente
    (0x0370, 0x03E1), (0x03F0, 0x03FF),                                       # Griechisch, Formelzeichen
    (0x0400, 0x04FF),                                                         # Kyrillisch
    (0x1E00, 0x1EFF),                                                         # Latin Extended Additional: Vietnamesisch, Umschriften
    (0x2000, 0x200A), (0x2010, 0x2027), (0x202F, 0x205E),                     # Leerzeichen, Satzzeichen
    (0x2070, 0x209C), (0x20A0, 0x20BF), (0x2100, 0x218B),                     # Hoch- und Tiefstellung, Währungen, Einheiten, Brüche
    (0x2190, 0x21FF), (0x2200, 0x22FF), (0x2318, 0x2318),                     # Pfeile, Rechenzeichen, Befehlstaste
    (0x2460, 0x2468), (0x25A0, 0x25FF), (0x2600, 0x27BF), (0x27F5, 0x27FA), (0x2B06, 0x2B1C),   # Ziffern im Kreis, Formen, Haken, Kreuze
]


def tabellen(d):
    n = struct.unpack('>H', d[4:6])[0]; t = {}
    for i in range(n):
        name, _, o, l = struct.unpack('>4sIII', d[12 + 16 * i:28 + 16 * i]); t[name.decode()] = d[o:o + l]
    return t


def zeichen(c):
    """Zuordnung Zeichen → Glyphe aus der Tabelle cmap, Format 12 (Windows, volles Unicode)"""
    for i in range(struct.unpack('>H', c[2:4])[0]):
        p, e, o = struct.unpack('>HHI', c[4 + 8 * i:12 + 8 * i])
        if (p, e) == (3, 10) and struct.unpack('>H', c[o:o + 2])[0] == 12:
            m = {}
            for k in range(struct.unpack('>I', c[o + 12:o + 16])[0]):
                a, b, g = struct.unpack('>III', c[o + 16 + 12 * k:o + 28 + 12 * k])
                for z in range(a, b + 1): m[z] = g + z - a
            return m
    sys.exit('cmap ohne Format 12')


def bestandteile(g):
    """Lage und Glyphe der Bestandteile einer zusammengesetzten Glyphe"""
    out = []
    if len(g) < 10 or struct.unpack('>h', g[:2])[0] >= 0: return out
    p = 10
    while True:
        f, gid = struct.unpack('>HH', g[p:p + 4]); out.append((p + 2, gid)); p += 4
        p += 4 if f & 1 else 2
        p += 8 if f & 0x80 else 4 if f & 0x40 else 2 if f & 8 else 0
        if not f & 0x20: return out


def cmap4(m):
    """Tabelle cmap mit einer Untertabelle im Format 4; m: Zeichen → Glyphe, Glyphen folgen der Reihenfolge der Zeichen"""
    seg = []
    for z in sorted(m):
        if seg and z == seg[-1][1] + 1 and m[z] - z == seg[-1][2]: seg[-1][1] = z
        else: seg.append([z, z, m[z] - z])
    seg.append([0xFFFF, 0xFFFF, 1]); n = len(seg); e = n.bit_length() - 1
    t = struct.pack('>HHHHHHH', 4, 16 + 8 * n, 0, 2 * n, 2 << e, e, 2 * n - (2 << e))
    t += b''.join(struct.pack('>H', s[1]) for s in seg) + b'\0\0' + b''.join(struct.pack('>H', s[0]) for s in seg) + b''.join(struct.pack('>H', s[2] & 0xFFFF) for s in seg) + b'\0\0' * n
    return struct.pack('>HHHHI', 0, 1, 3, 1, 12) + t


def pruefsumme(b):
    b += b'\0' * (-len(b) % 4)
    return sum(struct.unpack('>%dI' % (len(b) // 4), b)) & 0xFFFFFFFF


def teilmenge(d):
    t = tabellen(d); m = zeichen(t['cmap'])
    n = struct.unpack('>H', t['maxp'][4:6])[0]; lang = struct.unpack('>h', t['head'][50:52])[0]; nh = struct.unpack('>H', t['hhea'][34:36])[0]
    loca = struct.unpack('>%d%s' % (n + 1, 'I' if lang else 'H'), t['loca'][:(n + 1) * (4 if lang else 2)]); f = 1 if lang else 2
    form = lambda g: t['glyf'][loca[g] * f:loca[g + 1] * f]
    mass = lambda g: struct.unpack('>Hh', t['hmtx'][4 * g:4 * g + 4]) if g < nh else (struct.unpack('>H', t['hmtx'][4 * nh - 4:4 * nh - 2])[0], struct.unpack('>h', t['hmtx'][4 * nh + 2 * (g - nh):4 * nh + 2 * (g - nh) + 2])[0])
    # Glyphen in der Reihenfolge der Zeichen, danach fehlende Bestandteile; quelle[neu] = Glyphe der vollen Schrift
    quelle, neu, zu, doppelt = [0], {0: 0}, {}, {}
    for z in sorted(z for a, b in BEREICHE for z in range(a, b + 1) if z in m):
        g = m[z]; zu[z] = len(quelle)
        if g in neu: doppelt[len(quelle)] = neu[g]
        else: neu[g] = len(quelle)
        quelle.append(g)
    i = 0
    while i < len(quelle):
        for _, g in bestandteile(form(quelle[i])):
            if g not in neu: neu[g] = len(quelle); quelle.append(g)
        i += 1
    glyf, orte, hmtx = b'', [], b''
    for i, g in enumerate(quelle):
        orte.append(len(glyf)); hmtx += struct.pack('>Hh', *mass(g)); b = form(g)
        # zweites Zeichen mit derselben Form: Verweis auf die erste Glyphe (Bestandteil ohne Versatz, Dickte des Bestandteils)
        if i in doppelt and b: b = struct.pack('>h', -1) + b[2:10] + struct.pack('>HHbb', 0x0202, doppelt[i], 0, 0)
        elif b:
            b = bytearray(b)
            for p, k in bestandteile(bytes(b)): b[p:p + 2] = struct.pack('>H', neu[k])
        glyf += bytes(b) + b'\0' * (len(b) % 2)
    orte.append(len(glyf))
    if len(glyf) > 0x1FFFE: sys.exit('glyf zu groß für kurze Verweise')
    os2 = t['OS/2'][:64] + struct.pack('>HH', min(zu), max(zu)) + t['OS/2'][68:]
    neu_t = {
        'OS/2': os2, 'cmap': cmap4(zu), 'glyf': glyf, 'head': t['head'][:8] + b'\0\0\0\0' + t['head'][12:50] + b'\0\0' + t['head'][52:], 'hhea': t['hhea'][:34] + struct.pack('>H', len(quelle)),
        'hmtx': hmtx, 'loca': struct.pack('>%dH' % len(orte), *[o // 2 for o in orte]), 'maxp': t['maxp'][:4] + struct.pack('>H', len(quelle)) + t['maxp'][6:],
        'name': t['name'], 'post': struct.pack('>I', 0x00030000) + t['post'][4:32],
    }
    # Zusammengesetzte Glyphen aus einem Verweis können eine Ebene tiefer reichen als in der Quelle
    neu_t['maxp'] = neu_t['maxp'][:30] + struct.pack('>H', struct.unpack('>H', neu_t['maxp'][30:32])[0] + 1)
    k = len(neu_t); e = k.bit_length() - 1; kopf = struct.pack('>IHHHH', 0x00010000, k, 16 << e, e, 16 * k - (16 << e)); o = 12 + 16 * k; rumpf = b''
    for name in sorted(neu_t):
        b = neu_t[name]; kopf += struct.pack('>4sIII', name.encode(), pruefsumme(b), o + len(rumpf), len(b)); rumpf += b + b'\0' * (-len(b) % 4)
    ganz = kopf + rumpf; h = ganz.index(b'head'); ho = struct.unpack('>I', ganz[h + 8:h + 12])[0]
    return ganz[:ho + 8] + struct.pack('>I', (0xB1B0AFBA - pruefsumme(ganz)) & 0xFFFFFFFF) + ganz[ho + 12:], len(zu), len(quelle)


if __name__ == '__main__':
    pruefen = '--pruefen' in sys.argv; anders = []
    for von, nach in DATEIEN:
        p = os.path.join(QUELLE, von)
        if not os.path.exists(p): sys.exit('Quelle fehlt: ' + p + ' (npm install)')
        b, nz, ng = teilmenge(open(p, 'rb').read()); ziel = os.path.join(ZIEL, nach)
        gleich = os.path.exists(ziel) and open(ziel, 'rb').read() == b
        if pruefen and not gleich: anders.append(nach)
        if not pruefen: open(ziel, 'wb').write(b)
        print(nach + ':', nz, 'Zeichen,', ng, 'Glyphen,', len(b), 'Byte' + (', unverändert' if gleich else ', weicht ab' if pruefen else ''))
    if anders: sys.exit('Neu erzeugen: python3 tools/schrift-teilmenge.py')
