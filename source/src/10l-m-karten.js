/* vizfoo · Module: Karten und anschauliche Vergleiche (5)
   Ströme zwischen Orten (Pfeilkarte mit Gradnetz), Entfernung und Richtung um einen Mittelpunkt, zwei Merkmale je Region (bivariate Kachelkarte),
   Höhen und Tiefen neben bekannten Bauwerken, Anteile oder Füllstand in einer Silhouette.
   Ohne Geodaten: Orte kommen aus einer eingebauten Tabelle (Breite, Länge) oder aus eigenen Koordinaten; Entfernungen und Richtungen werden auf der Kugel berechnet. */
'use strict';

(() => {
  const D = GS.D, S = GS.S, stufe = GS.A.stufe;
  const leer = (v) => v === '' || v == null;
  const quantil = (s, q) => { if (!s.length) return 0; const p = (s.length - 1) * q, i = Math.floor(p); return i + 1 < s.length ? s[i] + (s[i + 1] - s[i]) * (p - i) : s[i]; };
  const fz = (v, dec, ein) => GS.mitEinheit(GS.fmt(v, dec), ein);
  const F = {
    einheit: { k: 'einheit', typ: 'text', label: 'Einheit', std: '', hilfe: 'zum Beispiel %, Mio. Euro, Tage' },
    dec: { k: 'dec', typ: 'zahl', label: 'Nachkommastellen', std: '', hilfe: 'leer = automatisch' }
  };
  /* Beschriftungen senkrecht entzerren: items [{ y (Mitte), h }] zwischen lo und hi */
  const stapeln = (items, lo, hi) => {
    const a = items.slice().sort((p, q) => p.y - q.y);
    a.forEach((p, i) => { p.y = Math.max(p.y, i ? a[i - 1].y + (a[i - 1].h + p.h) / 2 : lo + p.h / 2); });
    for (let i = a.length - 1; i >= 0; i--) a[i].y = Math.min(a[i].y, i === a.length - 1 ? hi - a[i].h / 2 : a[i + 1].y - (a[i + 1].h + a[i].h) / 2);
    return items;
  };

  /* ================================================================ Orte: eingebaute Koordinaten (Breite, Länge in Grad) */
  /* [Art, Kürzel, deutscher Name, englischer Name, Breite, Länge]; Art: bl = Bundesland, st = Staat, ort = Stadt */
  const ORTE = [
    ['bl', 'SH', 'Schleswig-Holstein', 'Schleswig-Holstein', 54.2, 9.8], ['bl', 'HH', 'Hamburg', 'Hamburg', 53.55, 10.0], ['bl', 'HB', 'Bremen', 'Bremen', 53.08, 8.8],
    ['bl', 'MV', 'Mecklenburg-Vorpommern', 'Mecklenburg-Western Pomerania', 53.7, 12.6], ['bl', 'NI', 'Niedersachsen', 'Lower Saxony', 52.75, 9.4], ['bl', 'NW', 'Nordrhein-Westfalen', 'North Rhine-Westphalia', 51.45, 7.55],
    ['bl', 'ST', 'Sachsen-Anhalt', 'Saxony-Anhalt', 51.95, 11.7], ['bl', 'BB', 'Brandenburg', 'Brandenburg', 52.3, 13.75], ['bl', 'BE', 'Berlin', 'Berlin', 52.52, 13.4],
    ['bl', 'RP', 'Rheinland-Pfalz', 'Rhineland-Palatinate', 49.9, 7.4], ['bl', 'HE', 'Hessen', 'Hesse', 50.6, 9.0], ['bl', 'TH', 'Thüringen', 'Thuringia', 50.9, 11.0],
    ['bl', 'SN', 'Sachsen', 'Saxony', 51.05, 13.3], ['bl', 'SL', 'Saarland', 'Saarland', 49.38, 6.95], ['bl', 'BW', 'Baden-Württemberg', 'Baden-Württemberg', 48.6, 9.0], ['bl', 'BY', 'Bayern', 'Bavaria', 48.95, 11.4],
    ['st', 'DE', 'Deutschland', 'Germany', 51.2, 10.4], ['st', 'FR', 'Frankreich', 'France', 46.6, 2.4], ['st', 'IT', 'Italien', 'Italy', 42.8, 12.6], ['st', 'ES', 'Spanien', 'Spain', 40.2, -3.6],
    ['st', 'PT', 'Portugal', 'Portugal', 39.6, -8.0], ['st', 'NL', 'Niederlande', 'Netherlands', 52.2, 5.6], ['st', 'BE', 'Belgien', 'Belgium', 50.6, 4.6], ['st', 'LU', 'Luxemburg', 'Luxembourg', 49.8, 6.1],
    ['st', 'AT', 'Österreich', 'Austria', 47.6, 14.1], ['st', 'CH', 'Schweiz', 'Switzerland', 46.8, 8.2], ['st', 'PL', 'Polen', 'Poland', 52.1, 19.4], ['st', 'CZ', 'Tschechien', 'Czechia', 49.8, 15.5],
    ['st', 'SK', 'Slowakei', 'Slovakia', 48.7, 19.5], ['st', 'HU', 'Ungarn', 'Hungary', 47.2, 19.4], ['st', 'SI', 'Slowenien', 'Slovenia', 46.1, 14.8], ['st', 'HR', 'Kroatien', 'Croatia', 45.1, 15.4],
    ['st', 'RO', 'Rumänien', 'Romania', 45.9, 25.0], ['st', 'BG', 'Bulgarien', 'Bulgaria', 42.7, 25.3], ['st', 'GR', 'Griechenland', 'Greece', 39.3, 22.0], ['st', 'DK', 'Dänemark', 'Denmark', 56.0, 9.6],
    ['st', 'SE', 'Schweden', 'Sweden', 62.5, 16.0], ['st', 'FI', 'Finnland', 'Finland', 64.0, 26.0], ['st', 'NO', 'Norwegen', 'Norway', 61.5, 9.5], ['st', 'EE', 'Estland', 'Estonia', 58.7, 25.5],
    ['st', 'LV', 'Lettland', 'Latvia', 56.9, 24.7], ['st', 'LT', 'Litauen', 'Lithuania', 55.3, 23.9], ['st', 'IE', 'Irland', 'Ireland', 53.2, -8.1], ['st', 'GB', 'Vereinigtes Königreich', 'United Kingdom', 53.5, -1.9],
    ['st', 'IS', 'Island', 'Iceland', 64.9, -18.6], ['st', 'MT', 'Malta', 'Malta', 35.9, 14.4], ['st', 'CY', 'Zypern', 'Cyprus', 35.0, 33.2], ['st', 'RS', 'Serbien', 'Serbia', 44.0, 20.8],
    ['st', 'BA', 'Bosnien und Herzegowina', 'Bosnia and Herzegovina', 44.2, 17.8], ['st', 'AL', 'Albanien', 'Albania', 41.1, 20.1], ['st', 'MK', 'Nordmazedonien', 'North Macedonia', 41.6, 21.7],
    ['st', 'ME', 'Montenegro', 'Montenegro', 42.8, 19.3], ['st', 'MD', 'Moldau', 'Moldova', 47.2, 28.5], ['st', 'UA', 'Ukraine', 'Ukraine', 49.0, 31.4], ['st', 'BY', 'Belarus', 'Belarus', 53.7, 28.0],
    ['st', 'TR', 'Türkei', 'Türkiye', 39.0, 35.2], ['st', 'RU', 'Russland', 'Russia', 61.5, 98.0], ['st', 'US', 'Vereinigte Staaten', 'United States', 39.8, -98.6], ['st', 'CA', 'Kanada', 'Canada', 56.1, -106.3],
    ['st', 'MX', 'Mexiko', 'Mexico', 23.6, -102.5], ['st', 'BR', 'Brasilien', 'Brazil', -10.3, -53.1], ['st', 'AR', 'Argentinien', 'Argentina', -35.4, -65.2], ['st', 'CL', 'Chile', 'Chile', -35.7, -71.5],
    ['st', 'CO', 'Kolumbien', 'Colombia', 4.0, -72.9], ['st', 'ZA', 'Südafrika', 'South Africa', -29.0, 25.1], ['st', 'NG', 'Nigeria', 'Nigeria', 9.1, 8.7], ['st', 'EG', 'Ägypten', 'Egypt', 26.8, 30.8],
    ['st', 'KE', 'Kenia', 'Kenya', 0.2, 37.9], ['st', 'MA', 'Marokko', 'Morocco', 31.8, -7.1], ['st', 'SA', 'Saudi-Arabien', 'Saudi Arabia', 23.9, 45.1], ['st', 'AE', 'Vereinigte Arabische Emirate', 'United Arab Emirates', 23.4, 53.8],
    ['st', 'IL', 'Israel', 'Israel', 31.0, 34.9], ['st', 'IN', 'Indien', 'India', 22.0, 79.0], ['st', 'CN', 'China', 'China', 35.9, 104.2], ['st', 'JP', 'Japan', 'Japan', 36.2, 138.3],
    ['st', 'KR', 'Südkorea', 'South Korea', 36.5, 127.9], ['st', 'TW', 'Taiwan', 'Taiwan', 23.7, 121.0], ['st', 'SG', 'Singapur', 'Singapore', 1.35, 103.82], ['st', 'AU', 'Australien', 'Australia', -25.3, 133.8],
    ['st', 'NZ', 'Neuseeland', 'New Zealand', -41.0, 174.0], ['st', 'ID', 'Indonesien', 'Indonesia', -2.5, 118.0], ['st', 'TH', 'Thailand', 'Thailand', 15.9, 100.9], ['st', 'VN', 'Vietnam', 'Vietnam', 14.1, 108.3],
    ['st', 'PH', 'Philippinen', 'Philippines', 12.9, 121.8], ['st', 'MY', 'Malaysia', 'Malaysia', 4.2, 102.0], ['st', 'PK', 'Pakistan', 'Pakistan', 30.4, 69.3], ['st', 'KZ', 'Kasachstan', 'Kazakhstan', 48.0, 67.0],
    ['ort', '', 'Berlin', 'Berlin', 52.52, 13.4], ['ort', '', 'Hamburg', 'Hamburg', 53.55, 9.99], ['ort', '', 'München', 'Munich', 48.14, 11.58], ['ort', '', 'Köln', 'Cologne', 50.94, 6.96],
    ['ort', '', 'Frankfurt am Main', 'Frankfurt', 50.11, 8.68], ['ort', '', 'Stuttgart', 'Stuttgart', 48.78, 9.18], ['ort', '', 'Düsseldorf', 'Düsseldorf', 51.23, 6.78], ['ort', '', 'Leipzig', 'Leipzig', 51.34, 12.37],
    ['ort', '', 'Dortmund', 'Dortmund', 51.51, 7.47], ['ort', '', 'Essen', 'Essen', 51.46, 7.01], ['ort', '', 'Bremen', 'Bremen', 53.08, 8.8], ['ort', '', 'Dresden', 'Dresden', 51.05, 13.74],
    ['ort', '', 'Hannover', 'Hanover', 52.37, 9.73], ['ort', '', 'Nürnberg', 'Nuremberg', 49.45, 11.08], ['ort', '', 'Mainz', 'Mainz', 50.0, 8.27], ['ort', '', 'Wiesbaden', 'Wiesbaden', 50.08, 8.24],
    ['ort', '', 'Darmstadt', 'Darmstadt', 49.87, 8.65], ['ort', '', 'Offenbach am Main', 'Offenbach', 50.1, 8.77], ['ort', '', 'Karlsruhe', 'Karlsruhe', 49.01, 8.4], ['ort', '', 'Mannheim', 'Mannheim', 49.49, 8.47],
    ['ort', '', 'Bonn', 'Bonn', 50.73, 7.1], ['ort', '', 'Münster', 'Münster', 51.96, 7.63], ['ort', '', 'Kiel', 'Kiel', 54.32, 10.13], ['ort', '', 'Rostock', 'Rostock', 54.09, 12.1],
    ['ort', '', 'Magdeburg', 'Magdeburg', 52.13, 11.63], ['ort', '', 'Erfurt', 'Erfurt', 50.98, 11.03], ['ort', '', 'Saarbrücken', 'Saarbrücken', 49.24, 6.99], ['ort', '', 'Potsdam', 'Potsdam', 52.39, 13.07],
    ['ort', '', 'Schwerin', 'Schwerin', 53.63, 11.41], ['ort', '', 'Augsburg', 'Augsburg', 48.37, 10.9], ['ort', '', 'Freiburg im Breisgau', 'Freiburg', 47.99, 7.85], ['ort', '', 'Aachen', 'Aachen', 50.78, 6.08],
    ['ort', '', 'Kassel', 'Kassel', 51.31, 9.48], ['ort', '', 'Würzburg', 'Würzburg', 49.79, 9.95], ['ort', '', 'Regensburg', 'Regensburg', 49.01, 12.1], ['ort', '', 'Ulm', 'Ulm', 48.4, 9.99],
    ['ort', '', 'Bielefeld', 'Bielefeld', 52.02, 8.53], ['ort', '', 'Braunschweig', 'Brunswick', 52.27, 10.52], ['ort', '', 'Paris', 'Paris', 48.86, 2.35], ['ort', '', 'London', 'London', 51.51, -0.13],
    ['ort', '', 'Amsterdam', 'Amsterdam', 52.37, 4.9], ['ort', '', 'Luxemburg (Stadt)', 'Luxembourg City', 49.61, 6.13], ['ort', '', 'Dublin', 'Dublin', 53.35, -6.26], ['ort', '', 'Zürich', 'Zurich', 47.37, 8.54],
    ['ort', '', 'Wien', 'Vienna', 48.21, 16.37], ['ort', '', 'Mailand', 'Milan', 45.46, 9.19], ['ort', '', 'Madrid', 'Madrid', 40.42, -3.7], ['ort', '', 'Lissabon', 'Lisbon', 38.72, -9.14],
    ['ort', '', 'Brüssel', 'Brussels', 50.85, 4.35], ['ort', '', 'Kopenhagen', 'Copenhagen', 55.68, 12.57], ['ort', '', 'Stockholm', 'Stockholm', 59.33, 18.07], ['ort', '', 'Oslo', 'Oslo', 59.91, 10.75],
    ['ort', '', 'Helsinki', 'Helsinki', 60.17, 24.94], ['ort', '', 'Warschau', 'Warsaw', 52.23, 21.01], ['ort', '', 'Prag', 'Prague', 50.08, 14.44], ['ort', '', 'Budapest', 'Budapest', 47.5, 19.04],
    ['ort', '', 'Rom', 'Rome', 41.9, 12.5], ['ort', '', 'Athen', 'Athens', 37.98, 23.73], ['ort', '', 'Bukarest', 'Bucharest', 44.43, 26.1], ['ort', '', 'Sofia', 'Sofia', 42.7, 23.32],
    ['ort', '', 'Tallinn', 'Tallinn', 59.44, 24.75], ['ort', '', 'Riga', 'Riga', 56.95, 24.11], ['ort', '', 'Vilnius', 'Vilnius', 54.69, 25.28], ['ort', '', 'Bratislava', 'Bratislava', 48.15, 17.11],
    ['ort', '', 'Ljubljana', 'Ljubljana', 46.06, 14.51], ['ort', '', 'Zagreb', 'Zagreb', 45.81, 15.98], ['ort', '', 'Valletta', 'Valletta', 35.9, 14.51], ['ort', '', 'Nikosia', 'Nicosia', 35.19, 33.38],
    ['ort', '', 'Reykjavík', 'Reykjavík', 64.15, -21.94], ['ort', '', 'Edinburgh', 'Edinburgh', 55.95, -3.19], ['ort', '', 'Istanbul', 'Istanbul', 41.01, 28.98], ['ort', '', 'Kiew', 'Kyiv', 50.45, 30.52],
    ['ort', '', 'Moskau', 'Moscow', 55.76, 37.62], ['ort', '', 'New York', 'New York', 40.71, -74.01], ['ort', '', 'Chicago', 'Chicago', 41.88, -87.63], ['ort', '', 'Washington', 'Washington', 38.91, -77.04],
    ['ort', '', 'San Francisco', 'San Francisco', 37.77, -122.42], ['ort', '', 'Seattle', 'Seattle', 47.61, -122.33], ['ort', '', 'Austin', 'Austin', 30.27, -97.74], ['ort', '', 'Toronto', 'Toronto', 43.65, -79.38],
    ['ort', '', 'São Paulo', 'São Paulo', -23.55, -46.63], ['ort', '', 'Tokio', 'Tokyo', 35.68, 139.69], ['ort', '', 'Hongkong', 'Hong Kong', 22.32, 114.17], ['ort', '', 'Shanghai', 'Shanghai', 31.23, 121.47],
    ['ort', '', 'Peking', 'Beijing', 39.9, 116.4], ['ort', '', 'Mumbai', 'Mumbai', 19.08, 72.88], ['ort', '', 'Bengaluru', 'Bengaluru', 12.97, 77.59], ['ort', '', 'Pune', 'Pune', 18.52, 73.86],
    ['ort', '', 'Sydney', 'Sydney', -33.87, 151.21], ['ort', '', 'Dubai', 'Dubai', 25.2, 55.27], ['ort', '', 'Tel Aviv', 'Tel Aviv', 32.09, 34.78], ['ort', '', 'Johannesburg', 'Johannesburg', -26.2, 28.05],
    ['ort', '', 'Kapstadt', 'Cape Town', -33.92, 18.42]
  ];
  const norm = (s) => String(s == null ? '' : s).trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[éè]/g, 'e').replace(/á/g, 'a').replace(/í/g, 'i').replace(/ã/g, 'a').replace(/[^a-z0-9]+/g, ' ').trim();
  const NAMEN = new Map(); ORTE.forEach((o) => { [o[2], o[3]].forEach((n) => { const k = norm(n); if (!NAMEN.has(k)) NAMEN.set(k, o); }); });
  /* Zusatznamen ohne Klammern und Kurzformen */
  [['frankfurt', 'Frankfurt am Main'], ['offenbach', 'Offenbach am Main'], ['freiburg', 'Freiburg im Breisgau'], ['luxemburg stadt', 'Luxemburg (Stadt)'], ['usa', 'Vereinigte Staaten'], ['uk', 'Vereinigtes Königreich'], ['grossbritannien', 'Vereinigtes Königreich'], ['vae', 'Vereinigte Arabische Emirate'], ['tuerkei', 'Türkei'], ['turkey', 'Türkei'], ['czech republic', 'Tschechien']]
    .forEach(([k, n]) => { const o = NAMEN.get(norm(n)); if (o && !NAMEN.has(k)) NAMEN.set(k, o); });
  /* Kürzel: Bundesländer oder Staaten (ISO); kollidierende Kürzel (BE, BY, TH …) entscheidet der Zusammenhang */
  const KUERZEL = { bl: new Map(), st: new Map() }; ORTE.forEach((o) => { if (o[1]) KUERZEL[o[0]].set(o[1], o); });
  const ortName = (o) => (GS.inhalt === 'en' ? o[3] : o[2]);
  /* Ort finden: eigene Koordinaten zuerst, dann Name, dann Kürzel (bl: Bundesländer bevorzugt) */
  const finder = (eigene, namenListe) => {
    const E = new Map(); (eigene || []).forEach((e) => { if (!leer(e.name) && GS.isNum(e.breite) && GS.isNum(e.laenge)) E.set(norm(e.name), { name: String(e.name).trim(), lat: GS.num(e.breite), lon: GS.num(e.laenge), art: 'eigen' }); });
    const codes = (namenListe || []).map((n) => String(n || '').trim()).filter((n) => /^[A-Za-z]{2}$/.test(n)).map((n) => n.toUpperCase());
    const blZuerst = codes.length > 0 && codes.every((c) => KUERZEL.bl.has(c));
    return (name) => {
      const k = norm(name); if (!k) return null;
      if (E.has(k)) return E.get(k);
      const c = String(name).trim().toUpperCase();
      let o = /^[A-Z]{2}$/.test(c) ? (blZuerst ? KUERZEL.bl.get(c) || KUERZEL.st.get(c) : KUERZEL.st.get(c) || KUERZEL.bl.get(c)) : null;
      if (!o) o = NAMEN.get(k);
      return o ? { name: /^[A-Z]{2}$/.test(String(name).trim()) ? String(name).trim() : String(name).trim(), voll: ortName(o), lat: o[4], lon: o[5], art: o[0] } : null;
    };
  };
  const RAD = Math.PI / 180;
  /* Großkreisentfernung in km und Anfangsrichtung in Grad (0 = Nord, im Uhrzeigersinn) */
  const kugel = (a, b) => {
    const p1 = a.lat * RAD, p2 = b.lat * RAD, dl = (b.lon - a.lon) * RAD, dp = p2 - p1;
    const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2, km = 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
    const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return { km, grad: (Math.atan2(y, x) / RAD + 360) % 360 };
  };
  /* Projektionen: Equal Earth für die Welt, sonst abstandstreu in Nord-Süd mit Breitenkorrektur */
  const EE = [1.340264, -0.081106, 0.000893, 0.003796];
  const projektion = (art, lat0) => {
    if (art === 'welt') return (lon, lat) => { const l = lon * RAD, t = Math.asin(Math.sqrt(3) / 2 * Math.sin(lat * RAD)), t2 = t * t, t6 = t2 * t2 * t2;
      const x = 2 * Math.sqrt(3) * l * Math.cos(t) / (3 * (9 * EE[3] * t6 * t2 + 7 * EE[2] * t6 + 3 * EE[1] * t2 + EE[0])), y = t * (EE[0] + EE[1] * t2 + t6 * (EE[2] + EE[3] * t2)); return [x / RAD, -y / RAD]; };
    const k = Math.cos(lat0 * RAD); return (lon, lat) => [lon * k, -lat];
  };
  GS.KARTE = { ORTE, finder, kugel, projektion, norm, ortName };
  const KOMPASS = { de: ['N', 'NNO', 'NO', 'ONO', 'O', 'OSO', 'SO', 'SSO', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'], en: ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'] };
  const richtungAus = (v) => {
    if (leer(v)) return null; if (GS.isNum(v)) return ((GS.num(v) % 360) + 360) % 360;
    const s = String(v).trim().toUpperCase(); let i = KOMPASS.de.indexOf(s); if (i < 0) i = KOMPASS.en.indexOf(s); return i < 0 ? null : i * 22.5;
  };
  const kompass = (g) => KOMPASS[GS.inhalt === 'en' ? 'en' : 'de'][Math.round(((g % 360) + 360) % 360 / 22.5) % 16];

  /* ================================================================ 247 Ströme zwischen Orten (Pfeilkarte) */
  GS.modul({
    key: 'stroeme', gruppe: 'anteile', name: 'Ströme zwischen Orten (Pfeilkarte)', symbol: 'netz', schraegErlaubt: true,
    kurz: 'Mengen, die von Ort zu Ort fließen, als gebogene Pfeile auf einem Gradnetz: Breite nach Menge, Orte an ihrer geografischen Lage (eingebaute Tabelle für Bundesländer, Staaten und Städte oder eigene Koordinaten). Gegenläufige Ströme bleiben getrennt oder werden verrechnet; je Ort Zufluss, Abfluss und Saldo, dazu der Anteil der größten Ströme.',
    daten: { spalten: [{ k: 'von', label: 'Von (Ort)', typ: 'text' }, { k: 'nach', label: 'Nach (Ort)', typ: 'text' }, { k: 'wert', label: 'Menge', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [F.einheit, F.dec,
      { k: 'karte', typ: 'auswahl', label: 'Kartenausschnitt', std: 'auto', opt: [['auto', 'Automatisch nach den Orten'], ['de', 'Deutschland'], ['europa', 'Europa'], ['welt', 'Welt']] },
      { k: 'richtung', typ: 'auswahl', label: 'Gegenläufige Ströme', std: 'beide', opt: [['beide', 'Beide Richtungen zeigen'], ['netto', 'Verrechnen (nur der Überschuss)']] },
      { k: 'top', typ: 'zahl', label: 'Größte Ströme beschriften', std: 5 },
      { k: 'hebe', typ: 'text', label: 'Ort hervorheben', std: '', hilfe: 'zeigt seine Zu- und Abflüsse farbig' },
      { k: 'netz', typ: 'bool', label: 'Gradnetz zeigen', std: true }, { k: 'rangliste', typ: 'bool', label: 'Größte Ströme und Saldo auflisten', std: true },
      { k: 'orte', typ: 'liste', label: 'Eigene Orte mit Koordinaten', sub: [{ k: 'name', typ: 'text', label: 'Name' }, { k: 'breite', typ: 'zahl', label: 'Breite (Grad Nord)' }, { k: 'laenge', typ: 'zahl', label: 'Länge (Grad Ost)' }] }],
    plaene: [['std', 'Orte, Ströme nach Größe, größte Ströme, Saldo'], ['einzeln', 'Die größten Ströme einzeln'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Zwei von fünf Datensätzen aus Deutschland gehen nach Irland, ein Fünftel davon fließt weiter ins Vereinigte Königreich',
      untertitel: 'Übermittlungen personenbezogener Daten an Auftragsverarbeiter 2026 nach Zielland, in Mio. Datensätzen',
      quelle: 'Verzeichnis der Verarbeitungstätigkeiten, Beispieldaten',
      felder: { einheit: 'Mio.', karte: 'auto', richtung: 'beide', top: 5, hebe: 'Deutschland' },
      daten: { spalten: [{ k: 'von', label: 'Von', typ: 'text' }, { k: 'nach', label: 'Nach', typ: 'text' }, { k: 'wert', label: 'Mio. Datensätze', typ: 'zahl' }],
        zeilen: [['Deutschland', 'Irland', 48], ['Deutschland', 'Schweden', 24], ['Deutschland', 'Niederlande', 16], ['Deutschland', 'Polen', 14], ['Deutschland', 'Frankreich', 8],
          ['Deutschland', 'Österreich', 6], ['Deutschland', 'Schweiz', 4], ['Irland', 'Vereinigtes Königreich', 10], ['Niederlande', 'Deutschland', 4], ['Polen', 'Deutschland', 5],
          ['Frankreich', 'Deutschland', 6], ['Niederlande', 'Irland', 8], ['Schweden', 'Finnland', 3]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), ein = D.einheit(B), plan = B.plan;
      const rows = D.ohneNegative(B, B.zeilen(), 'wert'); if (!rows.length) return B.warnung('Keine Daten.');
      const finde = finder(B.liste('orte'), rows.map((r) => r.von).concat(rows.map((r) => r.nach)));
      const knoten = new Map(), fehlt = new Set();
      const kn = (n) => { const o = finde(n); if (!o) { if (!leer(n)) fehlt.add(String(n)); return null; } const k = norm(n); if (!knoten.has(k)) knoten.set(k, { id: 'o' + knoten.size, name: String(n).trim(), o, ein: 0, aus: 0 }); return knoten.get(k); };
      const roh = new Map();
      rows.forEach((r) => { const a = kn(r.von), b = kn(r.nach), v = GS.num(r.wert); if (!a || !b || a === b || !(v > 0)) return; const k = a.id + '>' + b.id; if (!roh.has(k)) roh.set(k, { a, b, v: 0, r }); roh.get(k).v += v; });
      if (fehlt.size) B.warnung('Ort nicht gefunden und nicht gezeigt: {o}. Eigene Orte mit Koordinaten im Feld „Eigene Orte“ ergänzen.', { o: Array.from(fehlt).slice(0, 5).join(', ') });
      let L = Array.from(roh.values());
      if (B.f('richtung', 'beide') === 'netto') {
        const fertig = new Set(), out = [];
        L.forEach((s) => { const k = s.b.id + '>' + s.a.id; if (fertig.has(s.a.id + '>' + s.b.id)) return; const g2 = roh.get(k); fertig.add(k); fertig.add(s.a.id + '>' + s.b.id); const net = s.v - (g2 ? g2.v : 0); if (Math.abs(net) < 1e-9) return; out.push(net > 0 ? { a: s.a, b: s.b, v: net, r: s.r, brutto: s.v + (g2 ? g2.v : 0) } : { a: s.b, b: s.a, v: -net, r: g2.r, brutto: s.v + g2.v }); });
        L = out;
      }
      if (!L.length) return B.warnung('Keine Ströme mit bekannten Orten und positiver Menge.');
      L.sort((p, q) => q.v - p.v);
      L.forEach((s) => { s.a.aus += s.v; s.b.ein += s.v; });
      const N = Array.from(knoten.values()).filter((k) => k.ein + k.aus > 0), summe = GS.sum(L.map((s) => s.v)), vmax = L[0].v, dec = D.dec(B, L.map((s) => s.v));
      const nTop = GS.clamp(Math.round(B.fn('top', 5)), 0, Math.min(12, L.length)), top = L.slice(0, nTop);
      const hk = leer(B.f('hebe', '')) ? null : N.find((k) => norm(k.name) === norm(B.f('hebe', '')) || norm(k.o.voll || '') === norm(B.f('hebe', '')) || norm(k.name) === norm(B.f('hebe', '')));
      if (!leer(B.f('hebe', '')) && !hk) B.warnung('Hervorhebung „{h}“ kommt in den Daten nicht vor und wird ignoriert: Feld „Kategorie hervorheben“ leeren oder anpassen.', { h: B.f('hebe', '') });
      /* Fläche: Karte links, Liste rechts */
      const mitL = B.fb('rangliste', true), listW = mitL ? Math.min(500, box.w * 0.31) : 0, mapW = box.w - listW - (mitL ? 40 : 0), mapH = box.h - sm * 1.8;
      /* Ausschnitt */
      const art = B.f('karte', 'auto'), lons = N.map((k) => k.o.lon), lats = N.map((k) => k.o.lat);
      const AUS = { de: [5.6, 15.3, 47.2, 55.1], europa: [-24, 42, 34, 71], welt: [-170, 180, -56, 78] };
      let ext = AUS[art];
      if (!ext) { const lo0 = GS.min(lons), lo1 = GS.max(lons), la0 = GS.min(lats), la1 = GS.max(lats), pl = Math.max(1.2, (lo1 - lo0) * 0.12), pa = Math.max(0.8, (la1 - la0) * 0.12); ext = [lo0 - pl, lo1 + pl, la0 - pa, la1 + pa]; }
      else ext = [Math.min(ext[0], GS.min(lons) - 1), Math.max(ext[1], GS.max(lons) + 1), Math.min(ext[2], GS.min(lats) - 1), Math.max(ext[3], GS.max(lats) + 1)];
      const welt = art === 'welt' || ext[1] - ext[0] > 75, pr = projektion(welt ? 'welt' : 'regional', (ext[2] + ext[3]) / 2);
      const ecken = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) ecken.push(pr(ext[0] + (ext[1] - ext[0]) * i / 8, ext[2] + (ext[3] - ext[2]) * j / 8));
      const ex0 = GS.min(ecken.map((p) => p[0])), ex1 = GS.max(ecken.map((p) => p[0])), ey0 = GS.min(ecken.map((p) => p[1])), ey1 = GS.max(ecken.map((p) => p[1]));
      const rand = 28, sk = Math.min((mapW - 2 * rand) / (ex1 - ex0), (mapH - 2 * rand) / (ey1 - ey0)), ox = box.x + (mapW - (ex1 - ex0) * sk) / 2, oy = box.y + (mapH - (ey1 - ey0) * sk) / 2;
      const P = (lon, lat) => { const p = pr(lon, lat); return [ox + (p[0] - ex0) * sk, oy + (p[1] - ey0) * sk]; };
      const kart = { x: box.x, y: box.y, w: mapW, h: mapH };
      const innen = (p) => p[0] >= kart.x && p[0] <= kart.x + kart.w && p[1] >= kart.y && p[1] <= kart.y + kart.h;
      /* Schritte */
      const stO = plan === 'alles' ? 0 : 1, stS = plan === 'alles' ? 0 : 2, nEinzeln = plan === 'einzeln' ? Math.max(1, nTop) : 0;
      const stTop = plan === 'alles' ? 0 : plan === 'einzeln' ? 0 : 3, stBil = plan === 'alles' ? 0 : plan === 'einzeln' ? 3 + nEinzeln : 4;
      if (plan !== 'alles') {
        B.schritt(1, B.t('Orte'));
        if (plan === 'einzeln') { top.forEach((s, i) => B.schritt(2 + i, B.t('{a} nach {b}', { a: s.a.name, b: s.b.name }))); B.schritt(2 + nEinzeln, B.t('Alle weiteren Ströme')); }
        else { B.schritt(2, B.t('Ströme nach Größe')); if (nTop) B.schritt(3, B.tn(nTop, 'Größter Strom', 'Die {n} größten Ströme')); }
        if (mitL) B.schritt(stBil, B.t('Saldo je Ort'));
      }
      /* Gradnetz */
      if (B.fb('netz', true)) {
        const span = ext[1] - ext[0], schr = span <= 14 ? 2 : span <= 34 ? 5 : span <= 90 ? 10 : 30;
        const lat0 = Math.ceil(ext[2] / schr) * schr, lon0 = Math.ceil(ext[0] / schr) * schr, NS = (v) => GS.fmt(Math.abs(v), 0) + '° ' + (v >= 0 ? B.t('N') : B.t('S')), OW = (v) => GS.fmt(Math.abs(v), 0) + '° ' + (v >= 0 ? B.t('O') : B.t('W'));
        for (let la = lat0, i = 0; la <= ext[3]; la += schr, i++) {
          const pts = GS.range(41).map((j) => P(ext[0] + (ext[1] - ext[0]) * j / 40, la)).filter(innen); if (pts.length < 2) continue;
          B.poly({ id: 'gn:b' + i, pts, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
          const l0 = pts[0]; if (l0[1] > kart.y + sm && l0[1] < kart.y + kart.h - sm * 2) B.text({ id: 'gn:bt' + i, x: l0[0] + 6, y: l0[1] - sm * 1.25, text: NS(la), size: sm, color: 'muted', st: 0, dim: false, role: 'raster', ef: 'einblenden' });
        }
        for (let lo = lon0, i = 0; lo <= ext[1]; lo += schr, i++) {
          const pts = GS.range(41).map((j) => P(lo, ext[2] + (ext[3] - ext[2]) * j / 40)).filter(innen); if (pts.length < 2) continue;
          B.poly({ id: 'gn:l' + i, pts, stroke: 'line', sw: 1.5, st: 0, dim: false, role: 'raster', ef: 'einblenden' });
          const u = pts[0]; if (u[0] > kart.x + 30 && u[0] < kart.x + kart.w - 60) B.text({ id: 'gn:lt' + i, x: u[0] + 6, y: Math.min(u[1], kart.y + kart.h) - sm * 1.3, text: OW(lo), size: sm, color: 'muted', st: 0, dim: false, role: 'raster', ef: 'einblenden' });
        }
      }
      /* Knoten */
      N.forEach((k) => { k.p = P(k.o.lon, k.o.lat); k.saldo = k.ein - k.aus; });
      /* Kreisgröße nach Umschlag, begrenzt durch den kürzesten Strom, damit nahe Orte Platz für den Pfeil lassen */
      const dMin = GS.min(L.map((s) => Math.hypot(s.b.p[0] - s.a.p[0], s.b.p[1] - s.a.p[1]) || 1e9)), rMax = GS.clamp(0.21 * dMin, 11, 26);
      const tmax = GS.max(N.map((k) => k.ein + k.aus)), rK = (k) => 6 + (rMax - 6) * Math.sqrt((k.ein + k.aus) / tmax);
      N.forEach((k) => { k.r = rK(k); });
      const belegt = N.map((k) => ({ x: k.p[0] - k.r, y: k.p[1] - k.r, w: 2 * k.r, h: 2 * k.r }));
      /* Ströme als Bogen nach rechts, Pfeilspitze am Ziel */
      const laengen = L.map((s) => Math.hypot(s.b.p[0] - s.a.p[0], s.b.p[1] - s.a.p[1])).sort((a, b) => a - b);
      /* kein Strom unter den größten soll breiter als ein gutes Fünftel seiner Länge sein */
      const lang0 = (s) => Math.hypot(s.b.p[0] - s.a.p[0], s.b.p[1] - s.a.p[1]) || 1, grenzeK = top.length ? GS.min(top.map((s) => 0.22 * lang0(s) * vmax / s.v)) : 32;
      const wmax = GS.clamp(Math.min(Math.min(mapW, mapH) * 0.034, 0.2 * quantil(laengen, 0.25), grenzeK), 8, 32), breite = (v) => Math.max(3, wmax * v / vmax);
      const farbeS = (s) => (hk ? (s.a === hk ? T.c.primary : s.b === hk ? T.c.accent : T.c.compare) : T.c.primary);
      const bez = (p0, c, p1, t) => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]];
      const idsVon = new Map(); const merke = (k, id) => { if (!idsVon.has(k)) idsVon.set(k, []); idsVon.get(k).push(id); };
      /* Geometrie, größter Strom zuerst: Gegenläufige Paare biegen beide nach rechts,
         alle anderen auf die Seite, auf der sie bisherige Ströme und fremde Orte am wenigsten überdecken */
      const paar = new Set(L.map((s) => s.a.id + '>' + s.b.id)), proben = [];
      const kosten = (pts, w, s) => {
        let k = 0; pts.forEach((q) => {
          proben.forEach((o) => { const g = (w + o.w) / 2 + 8, dd = Math.hypot(q[0] - o.q[0], q[1] - o.q[1]); if (dd < g) k += (g - dd) / g * (o.a === s.a.id || o.a === s.b.id ? 0.4 : 1); });
          N.forEach((n) => { if (n === s.a || n === s.b) return; const dd = Math.hypot(q[0] - n.p[0], q[1] - n.p[1]), g = n.r + w / 2 + 6; if (dd < g) k += 3 * (g - dd) / g; });
        }); return k;
      };
      L.forEach((s) => {
        const p0 = s.a.p, p1 = s.b.p, dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.hypot(dx, dy) || 1, w = breite(s.v);
        const bg = d < laengen[laengen.length - 1] * 0.22 ? 0.34 : 0.2, kopf = Math.min(Math.max(14, w * 1.35), Math.max(14, d * 0.26)), hb = Math.min(Math.max(9, w * 1.05), kopf * 0.8);
        const variante = (seite) => {
          const c = [(p0[0] + p1[0]) / 2 + dy * bg * seite, (p0[1] + p1[1]) / 2 - dx * bg * seite], kurve = GS.range(41).map((j) => bez(p0, c, p1, j / 40)), lang = GS.polyLaenge(kurve);
          const t0 = (s.a.r + 3) / lang, t1 = 1 - (s.b.r + 4 + kopf) / lang; if (t1 <= t0 + 0.05) return null;
          return { c, t0, t1, pts: GS.range(25).map((j) => bez(p0, c, p1, t0 + (t1 - t0) * j / 24)) };
        };
        const rechts = variante(1), links = paar.has(s.b.id + '>' + s.a.id) ? null : variante(-1);
        const v = !links ? rechts : !rechts ? links : (kosten(links.pts, w, s) < kosten(rechts.pts, w, s) - 0.5 ? links : rechts); if (!v) return;
        const e = v.pts[v.pts.length - 1], vor = bez(p0, v.c, p1, Math.max(v.t0, v.t1 - 0.02)), ang = Math.atan2(e[1] - vor[1], e[0] - vor[0]);
        Object.assign(s, { w, kopf, hb, geo: v, e, ang, bz: (t) => bez(p0, v.c, p1, v.t0 + (v.t1 - v.t0) * t) });
        v.pts.forEach((q) => proben.push({ q, w, a: s.a.id }));
        /* Verlauf als belegte Fläche, damit Namen den Strömen ausweichen */
        if (w >= 5) v.pts.forEach((q, j) => { if (j % 3 === 0) belegt.push({ x: q[0] - w / 2 - 2, y: q[1] - w / 2 - 2, w: w + 4, h: w + 4 }); });
      });
      /* Zeichnen: große Ströme unten, kleine obenauf */
      L.forEach((s, i) => {
        if (!s.geo) return;
        const { w, kopf, hb, e, ang } = s, spitze = [e[0] + Math.cos(ang) * kopf, e[1] + Math.sin(ang) * kopf], nx = -Math.sin(ang), ny = Math.cos(ang);
        const col = farbeS(s), istTop = i < nTop, ei = plan === 'einzeln' && istTop ? 2 + i : plan === 'einzeln' ? 2 + nEinzeln : stS;
        const tip = GS.tip(B.t('{a} nach {b}', { a: s.a.name, b: s.b.name }), [fz(s.v, dec, ein), B.t('Anteil am Gesamtvolumen: {p}', { p: D.pz(s.v / summe * 100, 1) }), s.brutto != null ? B.t('verrechnet aus {v} in beiden Richtungen', { v: fz(s.brutto, dec, ein) }) : null]);
        const base = { st: ei, ord: plan === 'einzeln' ? 0 : i * 0.6, grp: 'f' + i, kat: s.a.name, tip, bind: D.cellBind(s.r, B, 'wert') };
        const kol = istTop || hk ? col : GS.mix(col, T.c.bg, 0.35);
        /* heller Saum trennt übereinanderliegende Ströme */
        B.path(Object.assign({ id: 'fl:' + i + ':s', segs: GS.P.fromPts(s.geo.pts), fill: null, stroke: 'bg', sw: w + 4, cap: 'butt', ef: 'zeichnen', role: 'saum' }, base, { tip: null, bind: null }));
        B.path(Object.assign({ id: 'fl:' + i, segs: GS.P.fromPts(s.geo.pts), fill: null, stroke: kol, sw: w, cap: 'butt', ef: 'zeichnen' }, base));
        B.poly(Object.assign({ id: 'fl:' + i + ':k', pts: [[e[0] + nx * hb, e[1] + ny * hb], spitze, [e[0] - nx * hb, e[1] - ny * hb]], closed: true, fill: kol, stroke: 'bg', sw: 2, ef: 'einblenden', dl: 0.45 }, base));
        ['fl:' + i, 'fl:' + i + ':k', 'fl:' + i + ':s'].forEach((id) => { merke(s.a.id, id); merke(s.b.id, id); });
      });
      /* Knoten zeichnen: gefüllt = mehr Zufluss, Ring = mehr Abfluss; Namen vor den Werten platzieren */
      N.slice().sort((a, b) => (b.ein + b.aus) - (a.ein + a.aus)).forEach((k, i) => {
        const empf = k.saldo > 1e-9, hl = hk === k, col = hl ? T.c.accent : T.c.text;
        const tip = GS.tip(k.name, [B.t('Zufluss: {v}', { v: fz(k.ein, dec, ein) }), B.t('Abfluss: {v}', { v: fz(k.aus, dec, ein) }), B.t('Saldo: {v}', { v: GS.mitEinheit(GS.fmtS(k.saldo, dec), ein) })]);
        B.circle({ id: 'kn:' + k.id, cx: k.p[0], cy: k.p[1], r: k.r, fill: empf ? col : T.c.bg, stroke: col, sw: empf ? 2 : 4, st: stO, ord: i * 0.05, ef: 'wachsen', wvon: 0, kat: k.name, grp: 'k' + k.id, tip });
        const t = k.name, tw = GS.textW(t, sm, hl || empf ? 700 : 400, T) + 8, th = sm * 1.3;
        const sei = ['r', 'l', 'o', 'u', 'ro', 'lo', 'ru', 'lu'], b = S.platziere(belegt, S.umMarke(k.p[0], k.p[1], k.r, tw, th, sei).concat(S.umMarke(k.p[0], k.p[1], k.r + sm * 0.9, tw, th, sei), S.umMarke(k.p[0], k.p[1], k.r + sm * 1.9, tw, th, sei)), kart);
        B.text({ id: 'kt:' + k.id, x: b.x, y: b.y, w: tw, text: t, size: sm, weight: hl || empf ? 700 : 400, color: hl ? 'accentText' : 'text', fill: T.c.bg, rx: 3, align: 'center', st: stO, ord: 1 + i * 0.05, ef: 'einblenden', kat: k.name, grp: 'k' + k.id, tip, maxLines: 1 });
      });
      /* Werte der größten Ströme an der Kurve; ohne freien Platz entfällt die Zahl (sie steht in der Liste) */
      const fvDa = new Set();
      top.forEach((s, i) => {
        if (!s.geo) return; const t = fz(s.v, dec, ein), tw = GS.textW(t, sm, 700, T) + 12, th = sm * 1.3;
        const kand = [0.5, 0.38, 0.62, 0.28, 0.72].flatMap((tt) => { const q = s.bz(tt); return S.umMarke(q[0], q[1], s.w / 2 + 3, tw, th, ['o', 'u', 'r', 'l']).concat(S.umMarke(q[0], q[1], s.w / 2 + 3 + sm * 0.8, tw, th, ['o', 'u', 'r', 'l'])); });
        const b = kand.find((bb) => bb.x >= kart.x && bb.y >= kart.y && bb.x + bb.w <= kart.x + kart.w && bb.y + bb.h <= kart.y + kart.h && S.frei(belegt, bb)); if (!b) return; belegt.push(b); fvDa.add('fv:' + i);
        B.text({ id: 'fv:' + i, x: b.x, y: b.y, w: tw, text: t, size: sm, weight: 700, color: 'text', fill: T.c.bg, rx: 3, align: 'center', st: plan === 'einzeln' ? 2 + i : stTop, ord: 1 + i * 0.1, ef: 'einblenden', dl: plan === 'einzeln' ? 0.5 : 0.1 * i, grp: 'f' + i, tip: GS.tip(B.t('{a} nach {b}', { a: s.a.name, b: s.b.name }), [t]) });
      });
      if (plan === 'std' && nTop) B.hebe(3, top.flatMap((s) => ['fl:' + L.indexOf(s), 'fl:' + L.indexOf(s) + ':k', 'fl:' + L.indexOf(s) + ':s'].concat(fvDa.has('fv:' + L.indexOf(s)) ? ['fv:' + L.indexOf(s)] : [])).concat(N.map((k) => 'kn:' + k.id), N.map((k) => 'kt:' + k.id)));
      /* Zeichenerklärung unter der Karte */
      const ly = box.y + box.h - sm * 1.35; let lx = box.x;
      B.circle({ id: 'le:e', cx: lx + 10, cy: ly + sm * 0.62, r: 9, fill: 'text', st: 0, dim: false, role: 'legende' });
      const t1 = B.t('Ort mit mehr Zufluss'), t2 = B.t('Ort mit mehr Abfluss'), t3 = B.t('Breite nach Menge');
      B.text({ id: 'le:et', x: lx + 26, y: ly, text: t1, size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); lx += 26 + GS.textW(t1, sm, 400, T) + 30;
      B.circle({ id: 'le:a', cx: lx + 10, cy: ly + sm * 0.62, r: 8, fill: 'bg', stroke: 'text', sw: 4, st: 0, dim: false, role: 'legende' });
      B.text({ id: 'le:at', x: lx + 26, y: ly, text: t2, size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); lx += 26 + GS.textW(t2, sm, 400, T) + 30;
      if (lx + 60 + GS.textW(t3, sm, 400, T) < box.x + mapW) { B.line({ id: 'le:b', x1: lx, y1: ly + sm * 0.62, x2: lx + 44, y2: ly + sm * 0.62, stroke: 'primary', sw: wmax * 0.6, st: 0, dim: false, role: 'legende' }); B.text({ id: 'le:bt', x: lx + 54, y: ly, text: t3, size: sm, color: 'muted', st: 0, dim: false, role: 'legende' }); }
      if (hk && plan !== 'alles') {
        const sH = (plan === 'einzeln' ? 3 + nEinzeln : 4) + (mitL ? 1 : 0); B.schritt(sH, B.t('Ströme von und nach {o}', { o: hk.name })); B.hebe(sH, (idsVon.get(hk.id) || []).concat(['kn:' + hk.id, 'kt:' + hk.id]));
      }
      /* Liste rechts */
      if (!mitL) return;
      const lx0 = box.x + box.w - listW; let y = box.y + 4;
      const zeile = (id, links, rechts, st, ord, fett, farbe, tip) => {
        const rw = GS.textW(rechts, lab, 700, T);
        B.text({ id: id + ':l', x: lx0, y, w: listW - rw - 16, text: links, size: lab, weight: fett ? 700 : 400, color: 'text', st, ord, ef: 'einblenden', maxLines: 1, tip });
        B.text({ id: id + ':r', x: lx0 + listW, y, anchor: 'end', text: rechts, size: lab, weight: 700, color: farbe || 'text', st, ord: ord + 0.01, ef: 'einblenden', tip });
        B.line({ id: id + ':s', x1: lx0, y1: y + lab * 1.45, x2: lx0 + listW, y2: y + lab * 1.45, stroke: 'line', sw: 1, st, ord, ef: 'einblenden', role: 'tabelle' }); y += lab * 1.72;
      };
      if (nTop) {
        B.text({ id: 'lt:top', x: lx0, y, w: listW, text: B.tn(nTop, 'Größter Strom', 'Die {n} größten Ströme'), size: sm, weight: 700, color: 'muted', st: plan === 'einzeln' ? 2 : stTop, ef: 'einblenden', maxLines: 1 }); y += sm * 1.7;
        top.forEach((s, i) => zeile('lz:' + i, s.a.name + ' → ' + s.b.name, fz(s.v, dec, ein), plan === 'einzeln' ? 2 + i : stTop, 2 + i * 0.1, false, 'title'));
        const anteil = GS.sum(top.map((s) => s.v)) / summe * 100;
        const satz = B.tn(nTop, 'Der größte Strom trägt {p} des Volumens.', 'Die {n} größten Ströme tragen {p} des Volumens.', { p: D.pz(anteil, 0) });
        B.text({ id: 'lt:satz', x: lx0, y: y + 4, w: listW, text: satz, size: sm, color: 'muted', st: plan === 'einzeln' ? 1 + nTop : stTop, ord: 4, ef: 'einblenden', maxLines: 2 }); y += sm * 1.35 * 2 + 30;
      }
      /* Saldo: größte Empfänger und Absender */
      const nach = N.slice().sort((a, b) => b.saldo - a.saldo), empf = nach.filter((k) => k.saldo > 1e-9).slice(0, 3), abs = nach.filter((k) => k.saldo < -1e-9).reverse().slice(0, 3);
      if (y + lab * 1.72 * (empf.length + abs.length) + sm * 4 < box.y + box.h) {
        B.text({ id: 'lt:bil', x: lx0, y, w: listW, text: B.t('Saldo je Ort (Zufluss minus Abfluss)'), size: sm, weight: 700, color: 'muted', st: stBil, ef: 'einblenden', maxLines: 1 }); y += sm * 1.7;
        empf.concat(abs).forEach((k, i) => zeile('ls:' + i, k.name, GS.mitEinheit(GS.fmtS(k.saldo, dec), ein), stBil, 1 + i * 0.1, false, k.saldo > 0 ? 'posText' : 'negText'));
      }
    }
  });

  /* ================================================================ 248 Entfernung und Richtung um einen Mittelpunkt */
  GS.modul({
    key: 'entfernung', gruppe: 'verteilung', name: 'Entfernung und Richtung um einen Mittelpunkt (Entfernungsringe)', symbol: 'standort', schraegErlaubt: true,
    kurz: 'Orte um einen Mittelpunkt nach Entfernung (Ringe) und Himmelsrichtung, berechnet auf der Kugel aus Ortsnamen oder Koordinaten oder direkt eingetragen. Eine Grenze (Mindest- oder Höchstabstand) wird als Zone gezeigt, Orte auf der falschen Seite werden gezählt und markiert; daneben die Liste nach Entfernung.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'ort', label: 'Ort (für Koordinaten)', typ: 'text' }, { k: 'breite', label: 'Breite', typ: 'zahl' }, { k: 'laenge', label: 'Länge', typ: 'zahl' },
      { k: 'entfernung', label: 'Entfernung (sonst berechnet)', typ: 'zahl' }, { k: 'richtung', label: 'Richtung (Grad oder N, NO …)', typ: 'text' }, { k: 'gruppe', label: 'Gruppe', typ: 'text' }] },
    felder: [{ k: 'mitte', typ: 'text', label: 'Mittelpunkt (Ort)', std: '', hilfe: 'Name aus der Ortstabelle, zum Beispiel Frankfurt am Main' },
      { k: 'mitteName', typ: 'text', label: 'Beschriftung des Mittelpunkts', std: '' },
      { k: 'mitteBreite', typ: 'zahl', label: 'Mittelpunkt Breite', std: '', hilfe: 'nur, wenn der Ort nicht in der Tabelle steht' }, { k: 'mitteLaenge', typ: 'zahl', label: 'Mittelpunkt Länge', std: '' },
      { k: 'einheit', typ: 'text', label: 'Einheit', std: 'km', hilfe: 'km; bei mi rechnet die Grafik in Meilen um' }, F.dec,
      { k: 'grenze', typ: 'zahl', label: 'Grenze', std: '', hilfe: 'zum Beispiel 200 für einen Mindestabstand von 200 km' },
      { k: 'grenzeArt', typ: 'auswahl', label: 'Art der Grenze', std: 'mindest', opt: [['mindest', 'Mindestabstand: näher ist ein Befund'], ['hoechst', 'Höchstabstand: weiter ist ein Befund']] },
      { k: 'grenzeText', typ: 'text', label: 'Bezeichnung der Grenze', std: '' },
      { k: 'skala', typ: 'auswahl', label: 'Maßstab der Ringe', std: 'auto', opt: [['auto', 'Automatisch'], ['linear', 'Linear (abstandstreu)'], ['wurzel', 'Wurzel (Nahbereich größer)']] },
      { k: 'liste', typ: 'bool', label: 'Liste nach Entfernung', std: true }, { k: 'hebe', typ: 'text', label: 'Ort hervorheben', std: '' }],
    plaene: [['std', 'Mittelpunkt, Orte von innen nach außen, Grenze, Befund'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Vier der neun Ausweich- und Sicherungsstandorte liegen näher als 200 Kilometer am Hauptrechenzentrum',
      untertitel: 'Standorte für Ausfallbetrieb und Datensicherung nach Luftlinie und Richtung vom Hauptrechenzentrum Frankfurt',
      quelle: 'Standortverzeichnis, Beispieldaten; Mindestabstand nach den BSI-Kriterien für georedundante Rechenzentren',
      felder: { mitte: 'Frankfurt am Main', mitteName: 'Hauptrechenzentrum', einheit: 'km', grenze: 200, grenzeArt: 'mindest', grenzeText: 'Mindestabstand für Georedundanz', skala: 'auto' },
      daten: { spalten: [{ k: 'name', label: 'Standort', typ: 'text' }, { k: 'ort', label: 'Ort', typ: 'text' }, { k: 'breite', label: 'Breite', typ: 'zahl' }, { k: 'laenge', label: 'Länge', typ: 'zahl' }, { k: 'entfernung', label: 'Entfernung', typ: 'zahl' }, { k: 'richtung', label: 'Richtung', typ: 'text' }, { k: 'gruppe', label: 'Art', typ: 'text' }],
        zeilen: [['Ausweich-RZ Offenbach', 'Offenbach am Main', '', '', '', '', 'Ausweichrechenzentrum'], ['Bandarchiv Darmstadt', 'Darmstadt', '', '', '', '', 'Datensicherung'], ['Druckzentrum Köln', 'Köln', '', '', '', '', 'Dienstleister'],
          ['Ausweich-RZ Nürnberg', 'Nürnberg', '', '', '', '', 'Ausweichrechenzentrum'], ['Leipzig', 'Leipzig', '', '', '', '', 'Ausweichrechenzentrum'], ['Cloud-Region Berlin', 'Berlin', '', '', '', '', 'Cloud-Region'],
          ['Cloud-Region Amsterdam', 'Amsterdam', '', '', '', '', 'Cloud-Region'], ['Tresor München', 'München', '', '', '', '', 'Datensicherung'], ['Callcenter Hamburg', 'Hamburg', '', '', '', '', 'Dienstleister']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, ein = B.f('einheit', 'km'), meilen = /^(mi|meilen|miles)$/i.test(String(ein).trim());
      const rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const finde = finder([], [B.f('mitte', '')].concat(rows.map((r) => r.ort)));
      let mitte = !leer(B.f('mitteBreite', '')) && !leer(B.f('mitteLaenge', '')) ? { lat: B.fn('mitteBreite', 0), lon: B.fn('mitteLaenge', 0), name: B.f('mitte', '') } : finde(B.f('mitte', ''));
      const fehlt = [];
      const P = rows.map((r, i) => {
        const name = String(r.name || r.ort || ''); let pos = GS.isNum(r.breite) && GS.isNum(r.laenge) ? { lat: GS.num(r.breite), lon: GS.num(r.laenge) } : (finde(r.ort) || finde(r.name));
        let d = GS.isNum(r.entfernung) ? GS.num(r.entfernung) : null, rg = richtungAus(r.richtung);
        if (pos && mitte) { const k = kugel(mitte, pos); if (d == null) d = meilen ? k.km * 0.621371 : k.km; if (rg == null) rg = k.grad; }
        if (d == null) fehlt.push(name);
        return { r, i, name, d, rg, gr: String(r.gruppe || '') };
      }).filter((p) => p.d != null && p.d >= 0);
      if (!mitte && P.some((p) => p.rg == null)) B.warnung('Mittelpunkt nicht gefunden: Ort im Feld „Mittelpunkt“ oder dessen Koordinaten angeben.');
      if (fehlt.length) B.warnung('Ohne Entfernung und nicht gezeigt: {o}.', { o: fehlt.slice(0, 5).join(', ') });
      if (!P.length) return B.warnung('Keine Entfernung bekannt.');
      const gruppen = Array.from(new Set(P.map((p) => p.gr)));
      /* fehlende Richtungen: je Gruppe ein Sektor, darin gleichmäßig verteilt */
      const ohneR = P.filter((p) => p.rg == null);
      if (ohneR.length) gruppen.forEach((gname, gi) => { const L = ohneR.filter((p) => p.gr === gname); L.forEach((p, j) => { p.rg = (gi + (j + 0.5) / L.length) * 360 / gruppen.length; }); });
      const dec = D.dec(B, P.map((p) => Math.round(p.d))) || 0, dmax = GS.max(P.map((p) => p.d)), med = GS.A.median ? GS.A.median(P.map((p) => p.d)) : P.map((p) => p.d).sort((a, b) => a - b)[Math.floor(P.length / 2)];
      const grenze = leer(B.f('grenze', '')) ? null : B.fn('grenze', 0), art = B.f('grenzeArt', 'mindest');
      const skA = B.f('skala', 'auto'), wurzel = skA === 'wurzel' || (skA === 'auto' && dmax / Math.max(1e-9, med) > 5);
      const ticks0 = GS.ticks(0, Math.max(dmax, grenze || 0) * 1.02, 4), rmaxD = ticks0[ticks0.length - 1] < Math.max(dmax, grenze || 0) ? ticks0[ticks0.length - 1] + (ticks0[1] - ticks0[0]) : ticks0[ticks0.length - 1];
      const mitL = B.fb('liste', true), listW = mitL ? Math.min(520, box.w * 0.34) : 0, aw = box.w - listW - (mitL ? 40 : 0);
      const R = Math.min(aw / 2 - lab * 2.2, (box.h - sm * 1.8) / 2 - lab * 1.5), cx = box.x + aw / 2, cy = box.y + (box.h - sm * 1.8) / 2;
      const rS = (d) => R * (wurzel ? Math.sqrt(Math.max(0, d) / rmaxD) : Math.max(0, d) / rmaxD);
      const pos = (d, g2) => [cx + rS(d) * Math.sin(g2 * RAD), cy - rS(d) * Math.cos(g2 * RAD)];
      const zuNah = (p) => grenze != null && (art === 'hoechst' ? p.d > grenze : p.d < grenze);
      const stM = plan === 'alles' ? 0 : 1, stP = plan === 'alles' ? 0 : 2, stG = plan === 'alles' ? 0 : 3, stB = plan === 'alles' ? 0 : 4;
      if (plan !== 'alles') { B.schritt(1, B.t('Mittelpunkt und Entfernungsringe')); B.schritt(2, B.t('Orte von innen nach außen')); if (grenze != null) { B.schritt(3, B.t('Grenze')); B.schritt(4, B.t('Befund')); } }
      /* Grenzzone */
      if (grenze != null) {
        const rg = rS(grenze), zone = art === 'hoechst' ? GS.P.sektor(cx, cy, R + 8, rg, 0, 359.999) : GS.P.sektor(cx, cy, rg, 0, 0, 359.999);
        B.path({ id: 'zone', segs: zone, fill: GS.mix(T.c.neg, T.c.bg, T.dark ? 0.78 : 0.9), fr: 'evenodd', st: stG, ord: 0, dim: false, ef: 'einblenden', tip: GS.tip(B.f('grenzeText', '') || B.t('Grenze'), [fz(grenze, 0, ein)]) });
        B.circle({ id: 'zone:r', cx, cy, r: rg, fill: null, stroke: 'grenze', sw: 3, dash: 'dash', st: stG, ord: 1, dim: false, ef: 'zeichnen' });
      }
      /* Ringe, Achsen, Himmelsrichtungen */
      const ringe = GS.ticks(0, rmaxD, 4).filter((t) => t > 0), ringLab = [];
      ringe.forEach((t, i) => {
        B.circle({ id: 'ring:' + i, cx, cy, r: rS(t), fill: null, stroke: 'line', sw: i === ringe.length - 1 ? 2 : 1.5, st: stM, ord: i * 0.1, dim: false, role: 'raster', ef: 'zeichnen' });
        const tt = fz(t, GS.decFor(ringe), ein), tw = GS.textW(tt, sm, 400, T) + 8, q = [cx + rS(t) * Math.sin(-28 * RAD), cy - rS(t) * Math.cos(-28 * RAD)];
        const bR = { x: q[0] - tw / 2, y: q[1] - sm * 0.65, w: tw, h: sm * 1.3 }; ringLab.push(bR);
        B.text({ id: 'ring:' + i + ':t', x: bR.x, y: bR.y, w: tw, text: tt, size: sm, color: 'muted', fill: T.c.bg, rx: 2, align: 'center', st: stM, ord: 0.5 + i * 0.1, dim: false, role: 'raster', ef: 'einblenden' });
      });
      [0, 45, 90, 135, 180, 225, 270, 315].forEach((w, i) => { const a = pos(0, w), b = [cx + (R + 6) * Math.sin(w * RAD), cy - (R + 6) * Math.cos(w * RAD)]; B.line({ id: 'ach:' + i, x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: 'line', sw: 1, st: stM, dim: false, role: 'raster', ef: 'einblenden' }); });
      const kompB = [];
      [[0, B.t('N')], [90, B.t('O')], [180, B.t('S')], [270, B.t('W')]].forEach(([w, t], i) => { const q = [cx + (R + lab * 0.95) * Math.sin(w * RAD), cy - (R + lab * 0.95) * Math.cos(w * RAD)], b = { x: q[0] - lab * 0.8, y: q[1] - lab * 0.7, w: lab * 1.6, h: lab * 1.4 }; kompB.push(b); B.text({ id: 'komp:' + i, x: b.x, y: b.y, w: b.w, text: t, size: lab, weight: 700, color: 'muted', align: 'center', st: stM, dim: false, role: 'raster', ef: 'einblenden' }); });
      /* Mittelpunkt */
      const mName = B.f('mitteName', '') || (mitte ? mitte.voll || mitte.name || '' : '');
      B.circle({ id: 'mitte', cx, cy, r: 11, fill: 'text', stroke: 'bg', sw: 3, st: stM, ord: 0, dim: false, ef: 'wachsen', wvon: 0, tip: GS.tip(mName, mitte && mitte.voll && mitte.voll !== mName ? [mitte.voll] : []) });
      const belegt = [{ x: cx - 14, y: cy - 14, w: 28, h: 28 }].concat(ringLab, kompB);
      /* Marken aller Orte vorab belegen, damit der Mittelpunkt und die Namen ihnen ausweichen */
      P.forEach((p) => { const q = pos(p.d, p.rg); belegt.push({ x: q[0] - 13, y: q[1] - 13, w: 26, h: 26 }); });
      if (mName) { const mw = GS.textW(mName, sm, 700, T) + 10, mh = sm * 1.3, b = S.platziere(belegt, [{ x: cx - mw / 2, y: cy + 16, w: mw, h: mh }, { x: cx - mw / 2, y: cy - 16 - mh, w: mw, h: mh }, { x: cx - mw - 16, y: cy - mh / 2, w: mw, h: mh }, { x: cx + 16, y: cy - mh / 2, w: mw, h: mh }, { x: cx - mw - 10, y: cy + 12, w: mw, h: mh }, { x: cx + 10, y: cy - 12 - mh, w: mw, h: mh }, { x: cx - mw / 2, y: cy + 16 + mh, w: mw, h: mh }]);
        B.text({ id: 'mitte:t', x: b.x, y: b.y, w: mw, text: mName, size: sm, weight: 700, color: 'text', fill: T.c.bg, rx: 3, align: 'center', st: stM, ord: 0.2, dim: false, ef: 'einblenden', maxLines: 1 }); }
      /* Orte von innen nach außen */
      const hebe = D.hebeTreffer(B, B.f('hebe', ''), P.map((p) => p.name));
      const sortiert = P.slice().sort((a, b) => a.d - b.d), befund = [];
      sortiert.forEach((p, i) => {
        const q = pos(p.d, p.rg), gi = gruppen.indexOf(p.gr), col = B.ser(gi), nah = zuNah(p), hl = hebe === p.name, form = GS.A.FORMEN[gi % GS.A.FORMEN.length];
        const tip = GS.tip(p.name, [fz(p.d, dec, ein) + ' · ' + kompass(p.rg) + ' (' + GS.fmt(p.rg, 0) + '°)', p.gr, nah ? (art === 'hoechst' ? B.t('weiter als die Grenze') : B.t('näher als die Grenze')) : null]);
        const base = { st: stP, ord: i, kat: p.gr || p.name, grp: 'p' + p.i, tip, bind: D.cellBind(p.r, B, 'name') };
        B.line(Object.assign({ id: 'strahl:' + p.i, x1: cx, y1: cy, x2: q[0], y2: q[1], stroke: GS.mix(col, T.c.bg, 0.55), sw: 2, ef: 'zeichnen', role: 'connector' }, base));
        GS.A.marke(B, 'pt:' + p.i, form, q[0], q[1], hl ? 11 : 9, col, Object.assign({}, base, { dl: 0.25 }));
        if (nah) { B.circle(Object.assign({ id: 'pt:' + p.i + ':b', cx: q[0], cy: q[1], r: 17, fill: null, stroke: 'grenze', sw: 3 }, base, { st: grenze != null ? stB : stP, ef: 'wachsen', wvon: 0.3, dl: 0.1 })); befund.push('pt:' + p.i, 'pt:' + p.i + ':b', 'pl:' + p.i); }
        const t = p.name + ' · ' + fz(p.d, dec, ein), tw = GS.textW(t, sm, hl || nah ? 700 : 400, T) + 8, th = sm * 1.3;
        const seite = q[0] >= cx ? ['r', 'ro', 'ru', 'o', 'u', 'l'] : ['l', 'lo', 'lu', 'o', 'u', 'r'];
        const eigen = belegt.findIndex((bb) => Math.abs(bb.x + 13 - q[0]) < 0.01 && Math.abs(bb.y + 13 - q[1]) < 0.01 && bb.w === 26); if (eigen >= 0) belegt.splice(eigen, 1);
        const b = S.platziere(belegt, S.umMarke(q[0], q[1], 12, tw, th, seite), { x: box.x, y: box.y, w: aw, h: box.h - sm * 1.6 }); belegt.push({ x: q[0] - 13, y: q[1] - 13, w: 26, h: 26 });
        B.text(Object.assign({ id: 'pl:' + p.i, x: b.x, y: b.y, w: tw, text: t, size: sm, weight: hl || nah ? 700 : 400, color: 'text', fill: T.c.bg, rx: 3, align: 'center', ef: 'einblenden', dl: 0.35, maxLines: 1 }, base));
      });
      const nBef = befund.length / 3;
      if (grenze != null && plan !== 'alles') B.hebe(4, befund.concat(['zone', 'zone:r', 'mitte']));
      /* Hinweis zum Maßstab */
      B.text({ id: 'hinweis', x: box.x, y: box.y + box.h - sm * 1.3, w: aw, text: wurzel ? B.t('Ringe nach der Wurzel der Entfernung: der Nahbereich ist vergrößert, die Beschriftung zeigt die wahre Entfernung.') : B.t('Ringe abstandstreu: gleiche Abstände bedeuten gleiche Entfernungen.'), size: sm, color: 'muted', st: 0, dim: false, maxLines: 1 });
      /* Liste */
      if (!mitL) return;
      const lx = box.x + box.w - listW; let y = box.y + 4;
      if (gruppen.length > 1 || gruppen[0]) {
        const sp = GS.max(gruppen.map((gname) => GS.textW(gname || B.t('ohne Gruppe'), sm, 400, T))) + 34 <= listW / 2 ? 2 : 1;
        gruppen.forEach((gname, gi) => { const yy = y + Math.floor(gi / sp) * sm * 1.6, xx = lx + (gi % sp) * listW / sp; GS.A.marke(B, 'lg:' + gi, GS.A.FORMEN[gi % GS.A.FORMEN.length], xx + 9, yy + sm * 0.65, 7, B.ser(gi), { st: 0, dim: false, role: 'legende', ef: 'einblenden' }); B.text({ id: 'lg:' + gi + ':t', x: xx + 24, y: yy, w: listW / sp - 30, text: gname || B.t('ohne Gruppe'), size: sm, color: 'muted', st: 0, dim: false, role: 'legende', maxLines: 1 }); });
        y += Math.ceil(gruppen.length / sp) * sm * 1.6 + 18;
      }
      const platz = box.y + box.h - y - sm * 4.6, zeilen = Math.max(1, Math.min(sortiert.length, Math.floor(platz / (lab * 1.62))));
      sortiert.slice(0, zeilen).forEach((p, i) => {
        const nah = zuNah(p), rt = fz(p.d, dec, ein), rw = GS.textW(rt, lab, 700, T), zw = nah ? lab * 1.1 : 0;
        if (nah) B.text({ id: 'lz:' + p.i + ':x', x: lx, y, w: zw, text: '×', size: lab, weight: 700, color: 'negText', st: grenze != null ? stB : stP, ord: i, ef: 'einblenden' });
        B.text({ id: 'lz:' + p.i, x: lx + zw, y, w: listW - rw - zw - 14, text: p.name, size: lab, weight: nah ? 700 : 400, color: 'text', st: stP, ord: i, ef: 'einblenden', maxLines: 1, kat: p.gr || p.name });
        B.text({ id: 'lz:' + p.i + ':d', x: lx + listW, y, anchor: 'end', text: rt, size: lab, weight: 700, color: nah ? 'negText' : 'text', st: stP, ord: i + 0.01, ef: 'zaehlen', zahl: D.zahl(p.d, dec, ein) });
        B.line({ id: 'lz:' + p.i + ':s', x1: lx, y1: y + lab * 1.42, x2: lx + listW, y2: y + lab * 1.42, stroke: 'line', sw: 1, st: stP, ord: i, ef: 'einblenden', role: 'tabelle' }); y += lab * 1.62;
      });
      if (grenze != null) {
        const g0 = B.f('grenzeText', ''), satz = art === 'hoechst' ? B.t('{n} von {m} Orten liegen weiter als {g} entfernt.', { n: nBef, m: P.length, g: fz(grenze, 0, ein) }) : B.t('{n} von {m} Orten liegen näher als {g}.', { n: nBef, m: P.length, g: fz(grenze, 0, ein) });
        B.text({ id: 'befund', x: lx, y: box.y + box.h - sm * 4.2, w: listW, text: satz + (g0 ? ' ' + B.t('Grenze: {g}.', { g: g0 }) : ''), size: sm, weight: 700, color: nBef ? 'negText' : 'posText', st: stB, ord: 1, ef: 'einblenden', maxLines: 3 });
      }
    }
  });

  /* ================================================================ 249 Zwei Merkmale je Region (bivariate Kachelkarte) */
  const KACHELN = {
    de: { sp: 5, ze: 5, k: [['SH', 2, 0], ['HB', 1, 1], ['HH', 2, 1], ['MV', 3, 1], ['NW', 0, 2], ['NI', 1, 2], ['ST', 2, 2], ['BB', 3, 2], ['BE', 4, 2], ['RP', 0, 3], ['HE', 1, 3], ['TH', 2, 3], ['SN', 3, 3], ['SL', 0, 4], ['BW', 1, 4], ['BY', 2, 4]] },
    eu: { sp: 8, ze: 7, k: [['SE', 4, 0], ['FI', 5, 0], ['IE', 0, 1], ['DK', 3, 1], ['EE', 5, 1], ['NL', 2, 2], ['DE', 3, 2], ['PL', 4, 2], ['LV', 5, 2], ['LT', 6, 2], ['BE', 2, 3], ['LU', 3, 3], ['CZ', 4, 3], ['SK', 5, 3],
      ['FR', 2, 4], ['AT', 4, 4], ['HU', 5, 4], ['RO', 6, 4], ['PT', 0, 5], ['ES', 1, 5], ['IT', 3, 5], ['SI', 4, 5], ['HR', 5, 5], ['BG', 6, 5], ['MT', 3, 6], ['GR', 6, 6], ['CY', 7, 6]] }
  };
  const raenge = (v) => { const o = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), r = new Array(v.length); let i = 0; while (i < o.length) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; };
  const pearson = (a, b) => { const n = a.length, ma = GS.sum(a) / n, mb = GS.sum(b) / n; let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return sa && sb ? s / Math.sqrt(sa * sb) : 0; };
  GS.modul({
    key: 'bivariat', gruppe: 'verteilung', name: 'Zwei Merkmale je Region (bivariate Kachelkarte)', symbol: 'netz',
    kurz: 'Jede Region trägt zwei Merkmale zugleich: beide werden in drei Klassen geteilt (Terzile oder eigene Grenzen) und zu neun Farben gemischt, dazu stehen beide Werte als Zahl auf jeder Kachel, damit die Farbe nicht das einzige Merkmal ist. Der Farbschlüssel zählt die Regionen je Klasse; berechnet werden der Rangzusammenhang (Spearman) und die auffälligen Ecken „beides hoch“ und „hoch, aber niedrig“.',
    daten: { spalten: [{ k: 'region', label: 'Region (Kürzel oder Name)', typ: 'text' }, { k: 'a', label: 'Merkmal A', typ: 'zahl' }, { k: 'b', label: 'Merkmal B', typ: 'zahl' }] },
    felder: [{ k: 'karte', typ: 'auswahl', label: 'Karte', std: 'de', opt: [['de', 'Deutschland: Bundesländer'], ['eu', 'Europäische Union: Länder']] },
      { k: 'aTitel', typ: 'text', label: 'Name Merkmal A', std: 'Merkmal A' }, { k: 'aEinheit', typ: 'text', label: 'Einheit A', std: '' },
      { k: 'bTitel', typ: 'text', label: 'Name Merkmal B', std: 'Merkmal B' }, { k: 'bEinheit', typ: 'text', label: 'Einheit B', std: '' },
      { k: 'aGrenzen', typ: 'text', label: 'Klassengrenzen A', std: '', hilfe: 'zwei Werte, zum Beispiel 30; 60; leer = Terzile' },
      { k: 'bGrenzen', typ: 'text', label: 'Klassengrenzen B', std: '', hilfe: 'leer = Terzile' }, F.dec, { k: 'hebe', typ: 'text', label: 'Region hervorheben', std: '' }],
    plaene: [['aufbau', 'Merkmal A, Merkmal B, beide zusammen, Auffälligkeiten'], ['std', 'Karte, dann Auffälligkeiten'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Im Süden große Depots und viel Nachhaltigkeit, im Osten kleine Depots mit hohem Anteil nachhaltiger Fonds',
      untertitel: 'Mittleres Depotvolumen in Tsd. Euro und Anteil nachhaltiger Fonds am Depot in % je Bundesland, Ende 2026',
      quelle: 'Kundenbestand, Beispieldaten',
      felder: { karte: 'de', aTitel: 'Depotvolumen', aEinheit: 'Tsd. Euro', bTitel: 'Anteil nachhaltig', bEinheit: '%', bGrenzen: '25; 32' },
      daten: { spalten: [{ k: 'region', label: 'Bundesland', typ: 'text' }, { k: 'a', label: 'Depotvolumen', typ: 'zahl' }, { k: 'b', label: 'Anteil nachhaltig', typ: 'zahl' }],
        zeilen: [['SH', 41, 24], ['HH', 58, 31], ['HB', 39, 26], ['MV', 27, 36], ['NI', 40, 22], ['NW', 44, 21], ['ST', 26, 35], ['BB', 30, 37], ['BE', 45, 33], ['HE', 52, 25], ['TH', 28, 34], ['SN', 31, 38], ['RP', 43, 19], ['SL', 37, 18], ['BW', 61, 39], ['BY', 63, 37]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, K = KACHELN[B.f('karte', 'de')] || KACHELN.de;
      const finde = (s) => { const n = norm(s), c = String(s || '').trim().toUpperCase(); return K.k.find((k) => k[0] === c) || K.k.find((k) => { const o = (B.f('karte', 'de') === 'de' ? KUERZEL.bl : KUERZEL.st).get(k[0]); return o && (norm(o[2]) === n || norm(o[3]) === n); }); };
      const R = [], fremd = [];
      let offen = 0;
      B.zeilen().forEach((r) => { const k = finde(r.region); if (k && (D.fehlt(r.a) || D.fehlt(r.b))) offen++; if (k && GS.isNum(r.a) && GS.isNum(r.b)) R.push({ k, r, a: GS.num(r.a), b: GS.num(r.b) }); else if (!leer(r.region) && !k) fremd.push(String(r.region)); });
      B.luecke(offen); /* die Kachel bleibt als „kein Wert“ stehen */
      if (fremd.length) B.warnung('Nicht erkannt und nicht gezeigt: {r}.', { r: fremd.slice(0, 5).join(', ') });
      if (R.length < 3) return B.warnung('Mindestens drei Regionen mit beiden Werten nötig.');
      const voll = (k) => { const o = (B.f('karte', 'de') === 'de' ? KUERZEL.bl : KUERZEL.st).get(k[0]); return o ? ortName(o) : k[0]; };
      const grenzen = (feld, vals) => { const z = GS.nums(B.f(feld, '')).filter((v) => isFinite(v)).sort((a, b) => a - b); if (z.length >= 2) return z.slice(0, 2); const s = vals.slice().sort((a, b) => a - b); return [quantil(s, 1 / 3), quantil(s, 2 / 3)]; };
      const gA = grenzen('aGrenzen', R.map((x) => x.a)), gB = grenzen('bGrenzen', R.map((x) => x.b)), kl = (v, gz) => (v <= gz[0] ? 0 : v <= gz[1] ? 1 : 2);
      R.forEach((x) => { x.i = kl(x.a, gA); x.j = kl(x.b, gB); });
      const aT = B.f('aTitel', B.t('Merkmal A')), bT = B.f('bTitel', B.t('Merkmal B')), aE = B.f('aEinheit', ''), bE = B.f('bEinheit', '');
      const decA = leer(B.f('dec', '')) ? GS.decFor(R.map((x) => x.a)) : B.fn('dec', 0), decB = leer(B.f('dec', '')) ? GS.decFor(R.map((x) => x.b)) : B.fn('dec', 0);
      /* neun Farben: grau unten links, Leitfarbe für A, Akzent für B, gemischt und abgedunkelt für beides hoch */
      const ll = T.dark ? T.c.panel2 : GS.mix(T.c.panel2, T.c.line, 0.5), hA = T.c.primary, hB = T.c.accent, hh = GS.mix(GS.mix(hA, hB, 0.45), T.dark ? '#FFFFFF' : '#000000', T.dark ? 0.2 : 0.28);
      const farbe = (i, j) => { const u = i / 2, v = j / 2; return GS.mix(GS.mix(ll, hA, u), GS.mix(hB, hh, u), v); };
      const rho = pearson(raenge(R.map((x) => x.a)), raenge(R.map((x) => x.b))), staerke = Math.abs(rho) < 0.3 ? B.t('schwach') : Math.abs(rho) < 0.7 ? B.t('mittel') : B.t('stark');
      /* Fläche */
      const panelW = Math.min(560, box.w * 0.38), s = Math.min((box.w - panelW - 40) / K.sp, box.h / K.ze), mx = box.x + (box.w - panelW - 40 - s * K.sp) / 2, my = box.y + (box.h - s * K.ze) / 2;
      const aufbau = plan === 'aufbau', sK = aufbau ? 1 : plan === 'std' ? 1 : 0, sB = aufbau ? 2 : sK, sAB = aufbau ? 3 : sK, sEck = aufbau ? 4 : plan === 'std' ? 2 : 0;
      if (aufbau) { B.schritt(1, aT); B.schritt(2, bT); B.schritt(3, B.t('Beide Merkmale zusammen')); B.schritt(4, B.t('Auffällige Regionen')); }
      else if (plan === 'std') { B.schritt(1, B.t('Beide Merkmale zusammen')); B.schritt(2, B.t('Auffällige Regionen')); }
      const hk = finde(B.f('hebe', '')), D0 = new Map(R.map((x) => [x.k[0], x]));
      K.k.forEach((k, n) => {
        const x = mx + k[1] * s, y = my + k[2] * s, d = D0.get(k[0]), hl = hk && hk[0] === k[0];
        if (!d) { B.rect({ id: 't:' + k[0], x: x + 3, y: y + 3, w: s - 6, h: s - 6, rx: 4, fill: 'context', st: sK, ord: 0, ef: 'einblenden', tip: GS.tip(voll(k), [B.t('kein Wert')]) }); B.text({ id: 'tc:' + k[0], x, y, w: s, h: s, text: k[0], size: sm, weight: 700, color: 'muted', align: 'center', va: 'middle', st: sK, ord: 0, ef: 'einblenden' }); return; }
        const fA = farbe(d.i, 0), fB = farbe(0, d.j), fAB = farbe(d.i, d.j);
        const tip = GS.tip(voll(k), [aT + ': ' + fz(d.a, decA, aE) + ' (' + [B.t('niedrig'), B.t('mittel'), B.t('hoch')][d.i] + ')', bT + ': ' + fz(d.b, decB, bE) + ' (' + [B.t('niedrig'), B.t('mittel'), B.t('hoch')][d.j] + ')']);
        const zv = aufbau ? { 2: { fill: fB }, 3: { fill: fAB } } : undefined, f0 = aufbau ? fA : fAB;
        const base = { st: sK, ord: k[2] + k[1] * 0.1, kat: voll(k), grp: 'r' + k[0], tip };
        B.rect(Object.assign({ id: 't:' + k[0], x: x + 3, y: y + 3, w: s - 6, h: s - 6, rx: 4, fill: f0, stroke: hl ? 'text' : null, sw: hl ? 4 : 0, ef: 'einblenden', dl: 0.03 * n, zv, zvdl: 0.03 * n, bind: D.cellBind(d.r, B, 'a') }, base));
        const colT = GS.auf(fAB, T), colT0 = GS.auf(f0, T);
        B.text(Object.assign({ id: 'tc:' + k[0], x, y: y + s * 0.16, w: s, text: k[0], size: s >= 100 ? lab : sm, weight: 700, color: colT0, align: 'center', ef: 'einblenden', dl: 0.03 * n + 0.1, maxLines: 1, zv: aufbau ? { 2: { color: GS.auf(fB, T) }, 3: { color: colT } } : undefined }, base));
        /* beide Werte als Zahl (zweites Merkmal neben der Farbe): A | B */
        const wt = GS.fmt(d.a, decA) + ' | ' + GS.fmt(d.b, decB);
        if (s >= GS.textW(wt, sm, 400, T) + 12 && s >= sm * 3.2) B.text(Object.assign({ id: 'tv:' + k[0], x, y: y + s * 0.16 + (s >= 100 ? lab : sm) * 1.35, w: s, text: wt, size: sm, color: colT0, align: 'center', ef: 'einblenden', dl: 0.03 * n + 0.15, maxLines: 1, zv: aufbau ? { 2: { color: GS.auf(fB, T) }, 3: { color: colT } } : undefined }, base));
      });
      /* Farbschlüssel als Raute mit Anzahl je Klasse */
      const px = box.x + box.w - panelW; let y = box.y + 2;
      const cell = Math.min(62, panelW / 7.2), dia = cell * 3 * Math.SQRT2, kx = px + panelW / 2, ky = y + lab * 0.4 + dia / 2 + 6;
      const nKl = (i, j) => R.filter((x) => x.i === i && x.j === j).length;
      GS.range(3).forEach((i) => GS.range(3).forEach((j) => {
        /* Raute: A nach rechts oben, B nach links oben */
        const c = [kx + (i - j) * cell / Math.SQRT2, ky + dia / 2 - (i + j + 1) * cell / Math.SQRT2], h = cell / Math.SQRT2;
        const f = farbe(i, j), n = nKl(i, j);
        B.poly({ id: 'sch:' + i + j, pts: [[c[0], c[1] - h], [c[0] + h, c[1]], [c[0], c[1] + h], [c[0] - h, c[1]]], closed: true, fill: f, stroke: 'bg', sw: 2, st: sAB, ord: 0, dim: false, role: 'legende', ef: 'wachsen', wvon: 0.3, tip: GS.tip(B.t('{a} {i}, {b} {j}', { a: aT, i: [B.t('niedrig'), B.t('mittel'), B.t('hoch')][i], b: bT, j: [B.t('niedrig'), B.t('mittel'), B.t('hoch')][j] }), [B.tn(n, '1 Region', '{n} Regionen')]) });
        if (n) B.text({ id: 'sch:' + i + j + ':n', x: c[0] - h, y: c[1] - h, w: 2 * h, h: 2 * h, text: String(n), size: sm, weight: 700, color: GS.auf(f, T), align: 'center', va: 'middle', st: sAB, ord: 1, dim: false, role: 'legende', ef: 'einblenden' });
      }));
      const rx0 = kx + dia / 4 + 10, lx0 = kx - dia / 4 - 10, ay0 = ky + dia / 4 + 4;
      B.text({ id: 'sch:a', x: rx0, y: ay0, w: panelW / 2 - dia / 4 - 10, text: aT + ' →', size: sm, weight: 700, color: 'text', st: sK, dim: false, role: 'legende', maxLines: 2 });
      B.text({ id: 'sch:b', x: px, y: ay0, w: lx0 - px, text: '← ' + bT, size: sm, weight: 700, color: 'text', align: 'right', st: aufbau ? 2 : sK, dim: false, role: 'legende', maxLines: 2 });
      y = ky + dia / 2 + sm * 0.6;
      const gtext = (t, gz, dec, e) => B.t('{t}: Klassen bis {a}, bis {b}, darüber', { t, a: fz(gz[0], dec, e), b: fz(gz[1], dec, e) });
      B.text({ id: 'gr:a', x: px, y, w: panelW, text: gtext(aT, gA, decA, aE), size: sm, color: 'muted', st: sK, dim: false, maxLines: 2 }); y += B.mass(gtext(aT, gA, decA, aE), sm, 400, panelW).lines * sm * 1.3 + 4;
      B.text({ id: 'gr:b', x: px, y, w: panelW, text: gtext(bT, gB, decB, bE), size: sm, color: 'muted', st: aufbau ? 2 : sK, dim: false, maxLines: 2 }); y += B.mass(gtext(bT, gB, decB, bE), sm, 400, panelW).lines * sm * 1.3 + 16;
      /* Auffällige Ecken */
      const ecke = (i, j) => R.filter((x) => x.i === i && x.j === j).map((x) => x.k[0]);
      const beide = ecke(2, 2), nurA = ecke(2, 0), nurB = ecke(0, 2), ids = [];
      const satz = (titel, L, f, id) => {
        if (!L.length || y > box.y + box.h - sm * 3) return;
        B.rect({ id: id + ':m', x: px, y: y + 3, w: sm * 0.9, h: sm * 0.9, fill: f, st: sEck, ord: 0, dim: false, ef: 'einblenden' });
        const t = titel + ': ' + L.map((c) => voll(K.k.find((k) => k[0] === c))).join(', '), m = B.mass(t, sm, 400, panelW - sm * 1.5);
        B.text({ id, x: px + sm * 1.5, y, w: panelW - sm * 1.5, text: t, size: sm, color: 'text', st: sEck, ord: 1, ef: 'einblenden', maxLines: 3 }); y += Math.min(3, m.lines) * sm * 1.3 + 10;
        L.forEach((c) => ids.push('t:' + c, 'tc:' + c));
      };
      satz(B.t('Beides hoch'), beide, farbe(2, 2), 'ek:hh'); satz(B.t('{a} hoch, {b} niedrig', { a: aT, b: bT }), nurA, farbe(2, 0), 'ek:a'); satz(B.t('{b} hoch, {a} niedrig', { a: aT, b: bT }), nurB, farbe(0, 2), 'ek:b');
      if (y < box.y + box.h - sm * 2.8) B.text({ id: 'rho', x: px, y: Math.max(y, box.y + box.h - sm * 2.8), w: panelW, text: B.t('Zusammenhang der Rangfolgen {s} (Spearman ρ = {r})', { s: staerke, r: GS.fmt(rho, 2) }), size: sm, color: 'muted', st: sEck, ord: 2, ef: 'einblenden', maxLines: 2 });
      if (sEck && ids.length) B.hebe(sEck, ids.concat(['ek:hh', 'ek:a', 'ek:b', 'ek:hh:m', 'ek:a:m', 'ek:b:m']));
    }
  });

  /* ================================================================ 250 Höhen im Vergleich mit Bekanntem */
  /* bekannte Höhen in Metern (Tiefen negativ); Form der Silhouette */
  const BEKANNT = [
    ['Mensch', 'Person', 1.8, 'person'], ['Einfamilienhaus', 'Family house', 10, 'haus'], ['Brandenburger Tor', 'Brandenburg Gate', 26, 'tor'], ['Kölner Dom', 'Cologne Cathedral', 157, 'dom'],
    ['Commerzbank-Tower', 'Commerzbank Tower', 259, 'hochhaus'], ['Eiffelturm', 'Eiffel Tower', 330, 'eiffel'], ['Berliner Fernsehturm', 'Berlin TV Tower', 368, 'fernsehturm'],
    ['Burj Khalifa', 'Burj Khalifa', 828, 'nadel'], ['Zugspitze', 'Zugspitze', 2962, 'berg'], ['Mont Blanc', 'Mont Blanc', 4806, 'berg'], ['Mount Everest', 'Mount Everest', 8849, 'berg'],
    ['Bodensee, tiefste Stelle', 'Lake Constance, deepest point', -251, 'see'], ['Ostsee, tiefste Stelle', 'Baltic Sea, deepest point', -459, 'see'], ['Wrack der Titanic', 'Wreck of the Titanic', -3800, 'see']
  ];
  /* englische Formnamen in Daten */
  const FORM_ALIAS = { stack: 'stapel', column: 'saeule', pillar: 'saeule', tower: 'turm', house: 'haus', gate: 'tor', cathedral: 'dom', highrise: 'hochhaus', skyscraper: 'hochhaus', mountain: 'berg', needle: 'nadel', 'tv tower': 'fernsehturm', lake: 'see' };
  const ASPEKT = { person: 0.32, haus: 1.0, tor: 1.5, dom: 0.62, hochhaus: 0.2, nadel: 0.24, eiffel: 0.42, fernsehturm: 0.13, berg: 2.2, see: 0.7, stapel: 0.55, saeule: 0.4, turm: 0.22 };
  /* Silhouette auf Grundlinie y0 (oben = kleiner y), Breite w, Höhe h, Mitte x; liefert Polygone */
  const silhouette = (form, x, y0, w, h) => {
    const L = x - w / 2, Rr = x + w / 2, top = y0 - h, P = (fx, fy) => [L + fx * w, y0 - fy * h];
    switch (form) {
      case 'person': { const kr = Math.min(w * 0.5, h * 0.13); const kreis = GS.range(20).map((i) => [x + kr * Math.cos(i / 20 * 2 * Math.PI), top + kr + kr * Math.sin(i / 20 * 2 * Math.PI)]);
        return [kreis, [P(0.08, 0), P(0.08, 0.55), P(0, 0.58), P(0, 0.72), P(0.2, 0.76), P(0.8, 0.76), P(1, 0.72), P(1, 0.58), P(0.92, 0.55), P(0.92, 0)]]; }
      case 'haus': return [[P(0, 0), P(0, 0.6), P(0.5, 1), P(1, 0.6), P(1, 0)]];
      case 'tor': return [[P(0, 0), P(0, 0.72), P(0.42, 0.72), P(0.42, 0.86), P(0.5, 1), P(0.58, 0.86), P(0.58, 0.72), P(1, 0.72), P(1, 0), P(0.86, 0), P(0.86, 0.5), P(0.7, 0.5), P(0.7, 0), P(0.58, 0), P(0.58, 0.5), P(0.42, 0.5), P(0.42, 0), P(0.3, 0), P(0.3, 0.5), P(0.14, 0.5), P(0.14, 0)]];
      case 'dom': return [[P(0, 0), P(0, 0.62), P(0.04, 0.8), P(0.09, 1), P(0.14, 0.8), P(0.18, 0.62), P(0.18, 0.42), P(0.82, 0.42), P(0.82, 0.62), P(0.86, 0.8), P(0.91, 1), P(0.96, 0.8), P(1, 0.62), P(1, 0)]];
      case 'hochhaus': return [[P(0, 0), P(0, 0.72), P(0.12, 0.72), P(0.12, 0.86), P(0.3, 0.86), P(0.3, 0.94), P(0.46, 0.94), P(0.46, 1), P(0.54, 1), P(0.54, 0.94), P(0.7, 0.94), P(0.7, 0.86), P(0.88, 0.86), P(0.88, 0.72), P(1, 0.72), P(1, 0)]];
      case 'eiffel': { const out = [P(0, 0)]; GS.range(9).forEach((i) => { const t = (i + 1) / 10; out.push(P(0.5 - 0.5 * Math.pow(1 - t, 2.2) - 0.02, t * 0.92)); }); out.push(P(0.49, 1), P(0.51, 1)); GS.range(9).reverse().forEach((i) => { const t = (i + 1) / 10; out.push(P(0.5 + 0.5 * Math.pow(1 - t, 2.2) + 0.02, t * 0.92)); }); out.push(P(1, 0), P(0.72, 0), P(0.62, 0.12), P(0.38, 0.12), P(0.28, 0)); return [out]; }
      case 'fernsehturm': { const kr = Math.min(w * 1.6, h * 0.07), ky = y0 - h * 0.6; const kugel = GS.range(24).map((i) => [x + kr * Math.cos(i / 24 * 2 * Math.PI), ky + kr * Math.sin(i / 24 * 2 * Math.PI)]);
        return [[P(0.3, 0), P(0.38, 0.6), P(0.44, 0.6), P(0.47, 1), P(0.53, 1), P(0.56, 0.6), P(0.62, 0.6), P(0.7, 0)], kugel]; }
      case 'berg': return [[P(0, 0), P(0.28, 0.55), P(0.36, 0.5), P(0.52, 1), P(0.7, 0.62), P(0.78, 0.68), P(1, 0)]];
      case 'saeule': return [[P(0, 0), P(0, 1), P(1, 1), P(1, 0)]];
      case 'turm': return [[P(0.1, 0), P(0.2, 0.86), P(0, 0.86), P(0.5, 1), P(1, 0.86), P(0.8, 0.86), P(0.9, 0)]];
      case 'nadel': return [[P(0.06, 0), P(0.12, 0.3), P(0.22, 0.3), P(0.28, 0.52), P(0.36, 0.52), P(0.4, 0.7), P(0.45, 0.7), P(0.47, 0.84), P(0.495, 1), P(0.505, 1), P(0.53, 0.84), P(0.55, 0.7), P(0.6, 0.7), P(0.64, 0.52), P(0.72, 0.52), P(0.78, 0.3), P(0.88, 0.3), P(0.94, 0)]];
      default: return [[P(0, 0), P(0, 1), P(1, 1), P(1, 0)]]; /* stapel */
    }
  };
  GS.modul({
    key: 'hoehenvergleich', gruppe: 'vergleich', name: 'Höhen und Tiefen neben bekannten Bauwerken (Größenvergleich)', symbol: 'kennzahl',
    kurz: 'Werte als Silhouetten auf einer gemeinsamen Grundlinie neben bekannten Höhen wie Kölner Dom, Fernsehturm oder Zugspitze (Tiefen unter der Grundlinie, etwa Bodensee oder Titanic). Mengen lassen sich in Meter umrechnen (Blatt Papier, Münzen), die Grafik wählt passende Vergleiche selbst und nennt den Faktor: „so hoch wie 2,2 Fernsehtürme“.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'hoehe', label: 'Höhe (Wert)', typ: 'zahl' }, { k: 'form', label: 'Form (stapel, saeule, turm …)', typ: 'text' }], pflicht: ['hoehe'] },
    felder: [{ k: 'umrechnung', typ: 'zahl', label: 'Meter je Einheit des Werts', std: 1, hilfe: 'zum Beispiel 100 bei Mio. Blatt Papier (0,1 mm je Blatt)' },
      { k: 'werteinheit', typ: 'text', label: 'Einheit des Werts (für die Beschriftung)', std: '', hilfe: 'leer = Meter' }, F.dec,
      { k: 'bezug', typ: 'bool', label: 'Bekannte Höhen zum Vergleich', std: true },
      { k: 'vergleich', typ: 'text', label: 'Vergleiche (; getrennt)', std: '', hilfe: 'leer = automatisch; zum Beispiel Kölner Dom; Eiffelturm' },
      { k: 'faktor', typ: 'bool', label: 'Faktor zum Vergleich nennen', std: true }, { k: 'hebe', typ: 'text', label: 'Hervorheben', std: '' }],
    plaene: [['std', 'Bekannte Höhen, Werte nacheinander, Einordnung'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Auf Papier gestapelt wären die Depotauszüge von 2016 fast so hoch wie der Burj Khalifa, 2026 reicht es nur noch für den Kölner Dom',
      untertitel: 'Gedruckte Depot- und Kontoauszüge je Jahr in Mio. Blatt, als Stapel bei 0,1 mm je Blatt',
      quelle: 'Druck- und Versanddienst, Beispieldaten; Höhen der Bauwerke ohne Antennen außer Fernsehturm und Eiffelturm',
      felder: { umrechnung: 100, werteinheit: 'Mio. Blatt', bezug: true, vergleich: '', faktor: true },
      daten: { spalten: [{ k: 'name', label: 'Jahr', typ: 'text' }, { k: 'hoehe', label: 'Mio. Blatt', typ: 'zahl' }, { k: 'form', label: 'Form', typ: 'text' }],
        zeilen: [['2016', 8.2, 'stapel'], ['2021', 5.1, 'stapel'], ['2026', 1.8, 'stapel']] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan;
      const rows = B.zeilen(); if (!rows.length) return B.warnung('Keine Daten.');
      const um = B.fn('umrechnung', 1) || 1, wE = B.f('werteinheit', ''), mE = B.t('m');
      const I = rows.map((r, i) => ({ r, i, name: String(r.name || ''), wert: GS.num(r.hoehe), m: GS.num(r.hoehe) * um, form: FORM_ALIAS[String(r.form || '').trim().toLowerCase()] || String(r.form || '').trim().toLowerCase() || 'stapel', ref: false })).filter((x) => isFinite(x.m) && x.m !== 0);
      if (!I.length) return B.warnung('Keine Höhen.');
      const hmax = GS.max(I.map((x) => Math.abs(x.m))), neg = I.some((x) => x.m < 0), pos = I.some((x) => x.m > 0);
      /* Vergleiche wählen */
      let refs = [];
      if (B.fb('bezug', true)) {
        const wunsch = GS.strs(B.f('vergleich', ''));
        if (wunsch.length) wunsch.forEach((w) => { const b = BEKANNT.find((x) => norm(x[0]) === norm(w) || norm(x[1]) === norm(w)); if (b) refs.push(b); else B.warnung('Vergleich „{v}“ unbekannt. Bekannt sind: {l}.', { v: w, l: BEKANNT.map((x) => x[0]).join(', ') }); });
        else {
          /* je Wert der bekannte Vergleich mit dem kleinsten Größenabstand (logarithmisch, höchstens Faktor 2,5), dann ein kleinerer Maßstab */
          const abst = (b, m) => Math.abs(Math.log(Math.abs(m) / Math.abs(b[2])));
          I.slice().sort((a, b) => Math.abs(b.m) - Math.abs(a.m)).forEach((x) => { const L = BEKANNT.filter((b) => Math.sign(b[2]) === Math.sign(x.m)).sort((a, b) => abst(a, x.m) - abst(b, x.m)); if (L[0] && abst(L[0], x.m) < Math.log(2.5) && !refs.includes(L[0])) refs.push(L[0]); });
          refs = refs.slice(0, 4);
          const kl = GS.min(I.map((x) => Math.abs(x.m))), klein = BEKANNT.filter((b) => b[2] > 0 && b[2] < kl / 2.5 && b[2] >= hmax / 30).sort((a, b) => b[2] - a[2])[0];
          if (klein && refs.length < 4 && !refs.includes(klein)) refs.push(klein);
        }
      }
      refs = Array.from(new Set(refs));
      const A = I.concat(refs.map((b, j) => ({ i: 'r' + j, name: GS.inhalt === 'en' ? b[1] : b[0], m: b[2], form: b[3], ref: true }))).sort((a, b) => Math.abs(a.m) - Math.abs(b.m));
      /* Skala: Grundlinie, oben positive, unten negative Höhen */
      const top = box.y + lab * 2.6 + sm * 1.4, bot = box.y + box.h - lab * 1.7 - (B.fb('faktor', true) ? sm * 1.4 : 0) - (neg ? sm * 1.4 : 0);
      const maxP = GS.max(A.filter((x) => x.m > 0).map((x) => x.m)), maxN = GS.max(A.filter((x) => x.m < 0).map((x) => -x.m));
      const tW = 0, axW = GS.textW(fz(Math.max(maxP, maxN), 0, mE), sm, 400, T) + 26, x0 = box.x + axW, x1 = box.x + box.w;
      const hP = pos || refs.some((b) => b[2] > 0) ? (bot - top) * maxP / (maxP + maxN || 1) : 0, base0 = top + hP, sc = (bot - top) / ((maxP + maxN) || 1);
      const yv = (m) => base0 - m * sc;
      /* Gitterlinien */
      const tk = GS.ticks(-maxN, maxP, 5); const decT = GS.decFor(tk);
      tk.forEach((t, i) => { const y = yv(t); if (y < top - 2 || y > bot + 2) return; B.line({ id: 'gl:' + i, x1: x0, y1: y, x2: x1, y2: y, stroke: Math.abs(t) < 1e-9 ? 'achse' : 'line', sw: Math.abs(t) < 1e-9 ? 3 : 1, st: 0, dim: false, role: Math.abs(t) < 1e-9 ? 'achse' : 'raster', ef: 'einblenden' });
        B.text({ id: 'gl:' + i + ':t', x: x0 - 10, y, vAnchor: 'middle', anchor: 'end', text: fz(Math.abs(t), decT, mE), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' }); });
      if (neg) B.text({ id: 'tief', x: x0 + 8, y: base0 + 8, text: B.t('unter der Grundlinie: Tiefe'), size: sm, color: 'muted', st: 0, dim: false, role: 'achse' });
      /* Plätze */
      const n = A.length, slot = (x1 - x0) / n, hebe = D.hebeTreffer(B, B.f('hebe', ''), I.map((x) => x.name)), dec = D.dec(B, I.map((x) => x.wert));
      const stR = plan === 'alles' ? 0 : 1, nI = I.length, stF = plan === 'alles' ? 0 : 2 + nI;
      if (plan !== 'alles') { if (refs.length) B.schritt(1, B.t('Bekannte Höhen')); I.slice().sort((a, b) => Math.abs(a.m) - Math.abs(b.m)).forEach((x, k) => B.schritt(2 + k, x.name)); if (B.fb('faktor', true) && refs.length) B.schritt(stF, B.t('Einordnung')); }
      const reihenfolge = I.slice().sort((a, b) => Math.abs(a.m) - Math.abs(b.m));
      A.forEach((x, k) => {
        const cxk = x0 + slot * (k + 0.5), hpx = Math.abs(x.m) * sc, oben = x.m > 0, asp = ASPEKT[x.form] || 0.5;
        const w = x.ref ? GS.clamp(hpx * asp, Math.min(18, slot * 0.4), slot * 0.78) : (x.form === 'stapel' || !(x.form in ASPEKT) ? slot * 0.44 : GS.clamp(hpx * asp, Math.min(24, slot * 0.4), slot * 0.7)), hl = !x.ref && hebe === x.name;
        const st = x.ref ? stR : (plan === 'alles' ? 0 : 2 + reihenfolge.indexOf(x));
        const col = x.ref ? T.c.compare : hl ? T.c.accent : T.c.primary;
        const wt = x.ref ? fz(Math.abs(x.m), Math.abs(x.m) < 10 ? 1 : 0, mE) : (wE ? fz(x.wert, dec, wE) + ' = ' : '') + fz(Math.abs(x.m), Math.abs(x.m) < 10 ? 1 : 0, mE);
        const tip = GS.tip(x.name, [wt, x.m < 0 ? B.t('Tiefe') : null]);
        const base = { st, ord: 0, kat: x.name, grp: 'h' + k, tip, bind: x.ref ? undefined : D.cellBind(x.r, B, 'hoehe') };
        if (oben) {
          silhouette(x.ref ? x.form : (x.form in ASPEKT ? x.form : 'stapel'), cxk, base0, w, Math.max(2, hpx)).forEach((pts, q) => B.poly(Object.assign({ id: 'si:' + x.i + ':' + q, pts, closed: true, fill: col, stroke: null, ef: 'wachsen', ori: 'unten', ankerY: base0 }, base)));
          if (!x.ref && x.form === 'stapel' && hpx > 60) GS.range(Math.min(12, Math.floor(hpx / 28))).forEach((q) => { const yy = base0 - (q + 1) * hpx / (Math.min(12, Math.floor(hpx / 28)) + 1); B.line(Object.assign({ id: 'si:' + x.i + ':l' + q, x1: cxk - w / 2 + 4, y1: yy, x2: cxk + w / 2 - 4, y2: yy, stroke: GS.mix(col, T.c.bg, 0.4), sw: 1.5, ef: 'einblenden', dl: 0.4 }, base)); });
        } else {
          /* Tiefe: Wassersäule bis zur Tiefe, Marke am Grund */
          B.rect(Object.assign({ id: 'si:' + x.i + ':w', x: cxk - w / 2, y: base0, w, h: hpx, fill: GS.mix(x.ref ? T.c.compare : col, T.c.bg, 0.55), ef: 'wachsen', ori: 'oben' }, base));
          B.rect(Object.assign({ id: 'si:' + x.i + ':g', x: cxk - w / 2, y: base0 + hpx - 6, w, h: 6, fill: col, ef: 'einblenden', dl: 0.5 }, base));
        }
        /* Beschriftung über (oder unter) der Silhouette */
        const ty = oben ? base0 - hpx - 8 : base0 + hpx + 8, nt = x.name, tw = Math.min(slot - 8, Math.max(GS.textW(nt, sm, 700, T), GS.textW(wt, sm, 400, T)) + 8);
        const nl = B.mass(nt, sm, x.ref ? 400 : 700, tw).lines > 1 ? 2 : 1, hT = (nl + 1) * sm * 1.28;
        B.text(Object.assign({ id: 'nm:' + x.i, x: cxk - tw / 2, y: oben ? ty - hT : ty, w: tw, text: nt, size: sm, weight: x.ref ? 400 : 700, color: x.ref ? 'muted' : 'text', align: 'center', maxLines: 2, ef: 'einblenden', dl: 0.35 }, base));
        B.text(Object.assign({ id: 'wt:' + x.i, x: cxk - tw / 2, y: oben ? ty - hT + nl * sm * 1.28 : ty + nl * sm * 1.28, w: tw, text: wt, size: sm, color: x.ref ? 'muted' : (hl ? 'accentText' : 'title'), weight: x.ref ? 400 : 700, align: 'center', maxLines: 1, ef: 'einblenden', dl: 0.4 }, base, { bind: undefined }));
        /* Einordnung unter der Grundlinie: Faktor zum nächstkleineren bekannten Wert gleichen Vorzeichens */
        if (!x.ref && B.fb('faktor', true) && refs.length) {
          const gleich = A.filter((y2) => y2.ref && Math.sign(y2.m) === Math.sign(x.m)); if (!gleich.length) return;
          const r0 = gleich.slice().sort((a, b) => Math.abs(Math.log(Math.abs(x.m) / Math.abs(a.m))) - Math.abs(Math.log(Math.abs(x.m) / Math.abs(b.m))))[0], f = Math.abs(x.m) / Math.abs(r0.m);
          const ft = B.t('{f} × {r}', { f: GS.fmt(f, f < 10 ? 1 : 0), r: r0.name }), fw = Math.min(slot - 6, GS.textW(ft, sm, 400, T) + 8);
          B.text({ id: 'ft:' + x.i, x: cxk - fw / 2, y: oben ? base0 + (neg ? sm * 2.6 : 10) : bot + 6, w: fw, text: ft, size: sm, color: hl ? 'accentText' : 'text', align: 'center', maxLines: 2, st: stF, ord: reihenfolge.indexOf(x), ef: 'einblenden', kat: x.name, grp: 'h' + k, tip: GS.tip(x.name, [B.t('entspricht {f}-mal {r} ({h})', { f: GS.fmt(f, f < 10 ? 1 : 0), r: r0.name, h: fz(Math.abs(r0.m), 0, mE) })]) });
        }
      });
      if (refs.length && plan !== 'alles') B.text({ id: 'legref', x: box.x, y: box.y, w: box.w, text: B.t('Grau: bekannte Höhen zum Vergleich'), size: sm, color: 'muted', st: stR, dim: false, role: 'legende', maxLines: 1 });
    }
  });

  /* ================================================================ 251 Anteile oder Füllstand in einer Silhouette */
  /* Formen als Polygone im Rahmen x, y, w, h (y nach unten); weitere Linien als Verzierung */
  const kreisPts = (cx, cy, rx, ry, n, a0, a1) => GS.range(n + 1).map((i) => { const a = (a0 == null ? 0 : a0) + ((a1 == null ? 2 * Math.PI : a1) - (a0 == null ? 0 : a0)) * i / n; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const FORM = {
    muenze: { asp: 1, teile: (x, y, w, h) => [kreisPts(x + w / 2, y + h / 2, w / 2, h / 2, 72).slice(0, -1)], deko: (x, y, w, h) => [kreisPts(x + w / 2, y + h / 2, w * 0.42, h * 0.42, 72)] },
    glas: { asp: 0.72, teile: (x, y, w, h) => [[[x, y], [x + w, y], [x + w * 0.84, y + h], [x + w * 0.16, y + h]]] },
    flasche: { asp: 0.42, teile: (x, y, w, h) => { const o = [[x + w * 0.36, y], [x + w * 0.64, y], [x + w * 0.64, y + h * 0.2]]; kreisPts(x + w * 0.64, y + h * 0.38, w * 0.36, h * 0.18, 10, -Math.PI / 2, 0).forEach((p) => o.push(p)); o.push([x + w, y + h * 0.97], [x + w * 0.97, y + h], [x + w * 0.03, y + h], [x, y + h * 0.97]); kreisPts(x + w * 0.36, y + h * 0.38, w * 0.36, h * 0.18, 10, Math.PI, Math.PI * 1.5).forEach((p) => o.push(p)); o.push([x + w * 0.36, y + h * 0.2]); return [o]; } },
    akku: { asp: 0.5, teile: (x, y, w, h) => [[[x, y + h * 0.08], [x + w, y + h * 0.08], [x + w, y + h], [x, y + h]], [[x + w * 0.32, y], [x + w * 0.68, y], [x + w * 0.68, y + h * 0.08], [x + w * 0.32, y + h * 0.08]]] },
    tropfen: { asp: 0.72, teile: (x, y, w, h) => { const r = w / 2, cy = y + h - r, o = [[x + w / 2, y]]; kreisPts(x + w / 2, cy, r, r, 40, -Math.PI * 0.18, Math.PI * 1.18).forEach((p) => o.push(p)); return [o]; } },
    haus: { asp: 0.92, teile: (x, y, w, h) => [[[x + w / 2, y], [x + w, y + h * 0.42], [x + w, y + h], [x, y + h], [x, y + h * 0.42]]] },
    person: { asp: 0.42, teile: (x, y, w, h) => { const kr = w * 0.27; return [kreisPts(x + w / 2, y + kr, kr, kr, 36).slice(0, -1), [[x + w * 0.1, y + h * 0.28], [x + w * 0.9, y + h * 0.28], [x + w, y + h * 0.36], [x + w, y + h * 0.62], [x + w * 0.82, y + h * 0.62], [x + w * 0.8, y + h], [x + w * 0.2, y + h], [x + w * 0.18, y + h * 0.62], [x, y + h * 0.62], [x, y + h * 0.36]]]; } },
    schild: { asp: 0.8, teile: null },
    server: { asp: 0.56, teile: (x, y, w, h) => [[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]], deko: (x, y, w, h) => GS.range(5).map((i) => [[x + w * 0.1, y + h * (i + 1) / 6], [x + w * 0.9, y + h * (i + 1) / 6]]) },
    zylinder: { asp: 0.66, teile: (x, y, w, h) => { const ry = w * 0.16, o = kreisPts(x + w / 2, y + ry, w / 2, ry, 24, Math.PI, 2 * Math.PI); kreisPts(x + w / 2, y + h - ry, w / 2, ry, 24, 0, Math.PI).forEach((p) => o.push(p)); return [o]; }, deko: (x, y, w, h) => { const ry = w * 0.16; return [kreisPts(x + w / 2, y + ry, w / 2, ry, 24, 0, Math.PI), kreisPts(x + w / 2, y + h * 0.4, w / 2, ry, 24, 0, Math.PI), kreisPts(x + w / 2, y + h * 0.7, w / 2, ry, 24, 0, Math.PI)]; } }
  };
  /* Sutherland-Hodgman: Polygon auf das Band y0..y1 beschneiden (das Band ist konvex, die Form darf es nicht sein) */
  const schneide = (pts, keep, inter) => { const out = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], ia = keep(a), ib = keep(b); if (ia) out.push(a); if (ia !== ib) out.push(inter(a, b)); } return out; };
  const band = (pts, y0, y1) => {
    const ix = (yy) => (a, b) => [a[0] + (b[0] - a[0]) * (yy - a[1]) / ((b[1] - a[1]) || 1e-9), yy];
    let o = schneide(pts, (p) => p[1] >= y0, ix(y0)); if (o.length < 3) return null; o = schneide(o, (p) => p[1] <= y1, ix(y1)); return o.length >= 3 ? o : null;
  };
  const breiteBei = (teile, yy) => { const xs = []; teile.forEach((pts) => { for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] - yy) * (b[1] - yy) < 0 || (a[1] === yy && b[1] !== yy)) xs.push(a[0] + (b[0] - a[0]) * (yy - a[1]) / ((b[1] - a[1]) || 1e-9)); } }); return xs.length >= 2 ? [GS.min(xs), GS.max(xs)] : null; };
  const formBox = (teile) => { const p = teile.flat(); return { x0: GS.min(p.map((q) => q[0])), x1: GS.max(p.map((q) => q[0])), y0: GS.min(p.map((q) => q[1])), y1: GS.max(p.map((q) => q[1])) }; };
  /* Höhe, unter der der Anteil f der Fläche liegt: eine Füllung zeigt ihren Anteil als Fläche, nicht als Höhe */
  const pegelBei = (teile, bb, f) => {
    if (f <= 0) return bb.y1; if (f >= 1) return bb.y0;
    const unter = (y) => GS.sum(teile.map((t) => { const p = band(t, y, bb.y1 + 1); return p ? Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2 : 0; }));
    const ziel = f * unter(bb.y0 - 1); let a = bb.y0, b = bb.y1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (unter(m) > ziel) a = m; else b = m; } return (a + b) / 2;
  };
  /* Schild: oben gerade Schultern, unten zur Spitze gerundet */
  FORM.schild.teile = (x, y, w, h) => { const o = [[x + w / 2, y], [x + w, y + h * 0.13], [x + w, y + h * 0.5]]; GS.range(14).forEach((i) => { const t = (i + 1) / 14; o.push([x + w - (w / 2) * Math.sin(t * Math.PI / 2), y + h * 0.5 + h * 0.5 * (1 - Math.cos(t * Math.PI / 2)) ** 0.7]); }); GS.range(13).forEach((i) => { const t = 1 - (i + 1) / 14; o.push([x + (w / 2) * Math.sin(t * Math.PI / 2), y + h * 0.5 + h * 0.5 * (1 - Math.cos(t * Math.PI / 2)) ** 0.7]); }); o.push([x, y + h * 0.5], [x, y + h * 0.13]); return [o]; };
  GS.modul({
    key: 'fuellform', gruppe: 'anteile', name: 'Anteile oder Füllstand in einer Silhouette (Füllform)', symbol: 'daten',
    kurz: 'Eine bekannte Form, etwa Münze, Glas, Akku, Schild, Server oder Datenbank, füllt sich von unten: als Zusammensetzung („wohin jeder Euro geht“) mit Schichten nach Anteil und Beschriftung an der Seite, oder als Füllstand mehrerer Formen nebeneinander mit Zielmarke und Warnschwelle.',
    daten: { spalten: [{ k: 'name', label: 'Name', typ: 'text' }, { k: 'wert', label: 'Wert', typ: 'zahl' }], pflicht: ['wert'] },
    felder: [{ k: 'modus', typ: 'auswahl', label: 'Darstellung', std: 'anteile', opt: [['anteile', 'Zusammensetzung in einer Form'], ['pegel', 'Füllstand je Zeile, Formen nebeneinander']] },
      { k: 'form', typ: 'auswahl', label: 'Form', std: 'muenze', opt: [['muenze', 'Münze'], ['glas', 'Glas'], ['flasche', 'Flasche'], ['akku', 'Akku'], ['tropfen', 'Tropfen'], ['haus', 'Haus'], ['person', 'Person'], ['schild', 'Schild'], ['server', 'Server'], ['zylinder', 'Datenbank (Zylinder)']] },
      F.einheit, F.dec, { k: 'maximum', typ: 'zahl', label: 'Voll bei (Füllstand)', std: 100, hilfe: 'Wert für eine ganz gefüllte Form' },
      { k: 'ziel', typ: 'zahl', label: 'Zielmarke (Füllstand)', std: '' }, { k: 'warnAb', typ: 'zahl', label: 'Warnschwelle (Füllstand)', std: '', hilfe: 'ab diesem Wert kritisch gefärbt und mit ! markiert' },
      { k: 'hebe', typ: 'text', label: 'Hervorheben', std: '' }],
    plaene: [['std', 'Form, dann Schicht für Schicht'], ['alles', 'Alles auf einmal']],
    beispiel: {
      titel: 'Von jedem Euro Verwaltungsvergütung gehen 41 Cent an den Vertrieb',
      untertitel: 'Verwendung der laufenden Verwaltungsvergütung eines Aktienfonds 2026, in Cent je Euro',
      quelle: 'Kostenrechnung Fondsgeschäft, Beispieldaten',
      felder: { modus: 'anteile', form: 'muenze', einheit: 'Cent', hebe: 'Vertrieb' },
      daten: { spalten: [{ k: 'name', label: 'Verwendung', typ: 'text' }, { k: 'wert', label: 'Cent je Euro', typ: 'zahl' }],
        zeilen: [['Vertrieb', 41], ['Fondsmanagement', 33], ['Verwaltung und Verwahrstelle', 12], ['Research und Daten', 9], ['Aufsicht und Prüfung', 5]] }
    },
    build(g, B) {
      const T = B.T, box = B.box, lab = B.fs('label'), sm = B.fs('klein'), plan = B.plan, ein = D.einheit(B), modus = B.f('modus', 'anteile'), fd = FORM[B.f('form', 'muenze')] || FORM.muenze;
      const rows = D.ohneNegative(B, B.zeilen(), 'wert').map((r) => ({ r, name: String(r.name || ''), v: GS.num(r.wert) }));
      if (!rows.length) return B.warnung('Keine Daten.');
      const dec = D.dec(B, rows.map((x) => x.v)), hebe = D.hebeTreffer(B, B.f('hebe', ''), rows.map((x) => x.name)), st0 = plan === 'alles' ? 0 : 1;
      const umriss = (teile, id, st) => teile.forEach((pts, q) => B.poly({ id: id + ':u' + q, pts, closed: true, fill: null, stroke: T.dark ? T.c.text : T.c.title, sw: 4, st, ord: 0, dim: false, ef: 'zeichnen' }));
      /* Verzierung (Münzrand, Einschübe, Ringe) über der Füllung in Hintergrundfarbe, im leeren Teil als feine Linie */
      const deko = (x, y, w, h, id, st) => (fd.deko ? fd.deko(x, y, w, h) : []).forEach((pts, q) => { B.poly({ id: id + ':d' + q, pts, closed: false, fill: null, stroke: T.c.line, sw: 2, st, ord: 0.5, dim: false, ef: 'zeichnen', role: 'raster' }); });
      const dekoOben = (x, y, w, h, id) => (fd.deko ? fd.deko(x, y, w, h) : []).forEach((pts, q) => { B.poly({ id: id + ':o' + q, pts, closed: false, fill: null, stroke: T.c.bg, sw: 2.5, st: plan === 'alles' ? 0 : 1, ord: 0.6, dim: false, ef: 'einblenden', role: 'raster', op: 0.85 }); });
      if (modus === 'pegel') {
        const max = B.fn('maximum', 100) || 100, ziel = leer(B.f('ziel', '')) ? null : B.fn('ziel', 0), warn = leer(B.f('warnAb', '')) ? null : B.fn('warnAb', 0), n = rows.length;
        const slot = box.w / n, hS = Math.min(box.h - lab * 4.4 - sm * 1.4, (slot * 0.74) / fd.asp), wS = hS * fd.asp, y = box.y + lab * 1.6 + sm * 1.4;
        if (plan !== 'alles') { B.schritt(1, B.t('Formen')); B.schritt(2, B.t('Füllstand')); if (warn != null) B.schritt(3, B.t('Über der Warnschwelle')); }
        const kritIds = [];
        rows.forEach((x, i) => {
          const xs = box.x + slot * (i + 0.5) - wS / 2, teile = fd.teile(xs, y, wS, hS), bb = formBox(teile), f = GS.clamp(x.v / max, 0, 1), krit = warn != null && x.v >= warn, hl = hebe === x.name;
          const col = krit ? T.status.kritisch : hl ? T.c.accent : T.c.primary, yL = pegelBei(teile, bb, f);
          const tip = GS.tip(x.name, [fz(x.v, dec, ein), B.t('Füllstand: {p}', { p: D.pz(x.v / max * 100, 0) }), krit ? B.t('über der Warnschwelle {w}', { w: fz(warn, dec, ein) }) : null]);
          const base = { st: plan === 'alles' ? 0 : 2, ord: i, kat: x.name, grp: 'p' + i, tip, bind: D.cellBind(x.r, B, 'wert') };
          deko(xs, y, wS, hS, 'pu:' + i, st0);
          teile.forEach((pts, q) => { const b = band(pts, yL, bb.y1 + 1); if (b) B.poly(Object.assign({ id: 'pf:' + i + ':' + q, pts: b, closed: true, fill: col, stroke: null, ef: 'aufdecken', ori: 'unten' }, base)); });
          umriss(teile, 'pu:' + i, st0);
          const vt = (krit ? '! ' : '') + fz(x.v, dec, ein), vw = GS.textW(vt, lab, 700, T) + 8;
          B.text(Object.assign({ id: 'pv:' + i, x: box.x + slot * (i + 0.5) - Math.max(vw, slot - 8) / 2, y: y - lab * 1.5, w: Math.max(vw, slot - 8), text: vt, size: lab, weight: 700, color: krit ? 'negText' : hl ? 'accentText' : 'title', align: 'center', maxLines: 1, ef: 'zaehlen', zahl: D.zahl(x.v, dec, ein) }, base, { zahl: krit ? undefined : D.zahl(x.v, dec, ein), ef: krit ? 'einblenden' : 'zaehlen' }));
          B.text({ id: 'pn:' + i, x: box.x + slot * i + 4, y: bb.y1 + 12, w: slot - 8, text: x.name, size: sm, weight: hl ? 700 : 400, color: 'text', align: 'center', maxLines: 2, st: st0, ord: i, kat: x.name, ef: 'einblenden' });
          if (ziel != null) { const yz = pegelBei(teile, bb, ziel / max), br = breiteBei(teile, yz) || [bb.x0, bb.x1]; B.line({ id: 'pz:' + i, x1: br[0] - 10, y1: yz, x2: br[1] + 10, y2: yz, stroke: 'text', sw: 3, dash: 'dash', st: st0, ord: 2, dim: false, ef: 'zeichnen', tip: GS.tip(B.t('Zielmarke'), [fz(ziel, dec, ein)]) }); }
          if (krit) kritIds.push('pf:' + i + ':0', 'pf:' + i + ':1', 'pv:' + i, 'pn:' + i);
        });
        const nK = kritIds.filter((id) => /^pv:/.test(id)).length;
        const satz = warn != null ? B.t('{n} von {m} über der Warnschwelle von {w}.', { n: nK, m: n, w: fz(warn, dec, ein) }) : B.t('Im Mittel {p} gefüllt.', { p: D.pz(GS.sum(rows.map((x) => Math.min(1, x.v / max))) / n * 100, 0) });
        B.text({ id: 'satz', x: box.x, y: box.y + box.h - sm * 1.3, w: box.w, text: satz + (ziel != null ? ' ' + B.t('Gestrichelt: Zielmarke {z}.', { z: fz(ziel, dec, ein) }) : ''), size: sm, color: 'muted', st: warn != null && plan !== 'alles' ? 3 : st0, dim: false, maxLines: 1 });
        if (warn != null && plan !== 'alles' && kritIds.length) B.hebe(3, kritIds.concat(['satz']));
        return;
      }
      /* Zusammensetzung: Schichten von unten nach oben in Reihenfolge der Daten */
      const summe = GS.sum(rows.map((x) => x.v)); if (!(summe > 0)) return B.warnung('Summe der Werte ist null.');
      const labW = Math.min(560, box.w * 0.42), hS = Math.min(box.h - 16, (box.w - labW - 120) / fd.asp), wS = hS * fd.asp, xs = box.x + (box.w - labW - 120 - wS) / 2 + 20, y = box.y + (box.h - hS) / 2;
      const teile = fd.teile(xs, y, wS, hS), bb = formBox(teile);
      if (plan !== 'alles') { B.schritt(1, B.t('Form')); rows.forEach((x, i) => B.schritt(2 + i, x.name)); }
      deko(xs, y, wS, hS, 'fu', st0);
      let acc = 0; const labels = [];
      rows.forEach((x, i) => {
        const yA = pegelBei(teile, bb, acc / summe), yB = pegelBei(teile, bb, i === rows.length - 1 ? 1 : (acc + x.v) / summe); acc += x.v;
        const hl = hebe ? hebe === x.name : false, col = hl ? T.c.accent : (hebe ? stufe([GS.mix(T.c.primary, T.c.bg, 0.7), T.c.primary], 1 - i / Math.max(1, rows.length - 1)) : stufe(T.seq.slice(1).reverse(), i / Math.max(1, rows.length - 1)));
        const st = plan === 'alles' ? 0 : 2 + i, p = x.v / summe * 100;
        const tip = GS.tip(x.name, [fz(x.v, dec, ein), B.t('Anteil: {p}', { p: D.pz(p, 1) })]), base = { st, ord: 0, kat: x.name, grp: 's' + i, tip, bind: D.cellBind(x.r, B, 'wert') };
        teile.forEach((pts, q) => { const b = band(pts, yB, yA); if (b) B.poly(Object.assign({ id: 'sch:' + i + ':' + q, pts: b, closed: true, fill: col, stroke: T.c.bg, sw: 2, ef: 'aufdecken', ori: 'unten' }, base)); });
        const ym = (yA + yB) / 2, br = breiteBei(teile, ym) || [bb.x0, bb.x1];
        if (yA - yB >= sm * 1.25 && br[1] - br[0] > GS.textW(D.pz(p, 0), sm, 700, T) + 16) B.text(Object.assign({ id: 'sch:' + i + ':p', x: br[0], y: ym, vAnchor: 'middle', w: br[1] - br[0], text: D.pz(p, 0), size: sm, weight: 700, color: GS.auf(col, T), align: 'center', ef: 'einblenden', dl: 0.3 }, base, { bind: undefined }));
        labels.push({ i, y: ym, h: lab * 1.3 + sm * 1.3 + 8, ym, xr: br[1], x, col, base, hl });
      });
      dekoOben(xs, y, wS, hS, 'fu'); umriss(teile, 'fu', st0);
      stapeln(labels, box.y, box.y + box.h);
      const lx = bb.x1 + 70;
      labels.forEach((l) => {
        const vt = fz(l.x.v, dec, ein), xk = bb.x1 + 34;
        B.poly(Object.assign({ id: 'll:' + l.i, pts: [[l.xr + 6, l.ym], [xk, l.ym], [xk, l.y], [lx - 10, l.y]], stroke: l.hl ? 'accent' : 'lineStrong', sw: 2, fill: null, ef: 'zeichnen', role: 'connector', dl: 0.2 }, l.base));
        B.text(Object.assign({ id: 'lv:' + l.i, x: lx, y: l.y - l.h / 2 + 2, w: labW, text: vt, size: lab, weight: 700, color: l.hl ? 'accentText' : 'title', ef: 'zaehlen', zahl: D.zahl(l.x.v, dec, ein), dl: 0.3, maxLines: 1 }, l.base, { bind: undefined }));
        B.text(Object.assign({ id: 'ln:' + l.i, x: lx, y: l.y - l.h / 2 + lab * 1.3 + 2, w: labW, text: l.x.name, size: sm, color: 'text', ef: 'einblenden', dl: 0.35, maxLines: 1 }, l.base, { bind: D.cellBind(l.x.r, B, 'name') }));
      });
    }
  });
})();
