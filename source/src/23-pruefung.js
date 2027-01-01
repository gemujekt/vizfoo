/* vizfoo · Prüfung der Schreib- und Gestaltungsregeln mit automatischen Korrekturen
   Befunde tragen eine deutsche Vorlage mit Werten (vorlage, werte); angezeigt wird in der Sprache der Oberfläche (P.text).
   Die Schreibregeln richten sich nach der Sprache der Grafiken: Deutsch wie bisher, Englisch mit eigenen Regeln
   (Zahlenformat 1,234.5 und 12.5%, englische Anführungszeichen, Satzschreibung im Titel). Kennungen der Regeln bleiben gleich. */
'use strict';

/* Alternativtext in der Sprache der Grafiken */
GS.altText = (g) => {
  if (g.alt && String(g.alt).trim()) return String(g.alt).trim();
  const m = GS.MODULE[g.modul], key = m ? g.modul : null, tm = (s) => GS.tmg(key, s);
  const t = [(m ? tm(m.name) : GS.tg('Grafik')) + '.'];
  if (g.titel) t.push(g.titel.replace(/\.?$/, '.'));
  if (g.untertitel) t.push(g.untertitel.replace(/\.?$/, '.'));
  if (g.daten && g.daten.zeilen && g.daten.zeilen.length) {
    const sp = g.daten.spalten || [], z = g.daten.zeilen;
    const kat = sp.findIndex((s) => s.typ === 'text'), num = sp.map((s, i) => [s, i]).filter(([s]) => s.typ === 'zahl');
    if (kat >= 0 && num.length && z.length <= 12) t.push(z.map((r) => r[kat] + ': ' + num.map(([s, i]) => (num.length > 1 ? (s.label || s.k) + ' ' : '') + (GS.fehlt(r[i]) ? GS.tg('keine Angabe') : typeof r[i] === 'number' ? GS.fmt(r[i]) : r[i])).join(', ')).join('; ') + '.');
    else t.push(GS.tgn(z.length, 'Datentabelle mit 1 Zeile.', 'Datentabelle mit {n} Zeilen.'));
  }
  /* Listen: erstes Textfeld, das keine Kennung oder Verweis ist (bei Verbindungen also die Beschriftung statt „von“) */
  ((m && m.felder) || []).filter((f) => f.typ === 'liste' && g.felder && Array.isArray(g.felder[f.k]) && g.felder[f.k].length).slice(0, 2).forEach((f) => {
    const it = g.felder[f.k], tk = (f.sub || []).find((s) => s.typ === 'text' && !/^(id|von|nach)$/.test(s.k));
    if (!tk) return;
    const l = it.slice(0, 10).map((x) => x && x[tk.k]).filter(Boolean).join(', ');
    if (l) t.push(tm(f.label) + ': ' + (it.length > 10 ? GS.tg('{liste} und weitere', { liste: l }) : l) + '.');
  });
  if (g.quelle) t.push(GS.tg('Quelle: {q}', { q: String(g.quelle).replace(/^\s*(quelle|source):\s*/i, '').replace(/\.?$/, '.') }));
  return t.join(' ');
};

(() => {
  const A = GS.App, esc = GS.esc;
  const P = GS.Pruefung = {};
  P.ABK = ('FIDO2 PKCE MTTD MTTR MTTC ECC CVSS PESTEL FIPS CASB STRIDE MTPD FAIR TLPT DORA DSGVO GDPR NIST OWASP MITRE ATLAS ATT&CK CISA ZTMM ISMS BSI ISO IEC SIEM SOAR ITSM CMDB DSFA CNAPP CSPM CWPP CIEM IAM PAM IGA SSO MFA ' +
    'NHI LLM RAG MCP API APIS KPI KRI SLA OLA RACI CISO CIO CTO CEO CFO COO DPO ESG BCM BCMS BIA IKT MARISK BAIT VAIT KAIT EBA ESMA EIOPA ECB EZB RTO RPO EDR XDR NDR ' +
    'PPTX XLSX DOCX JSON HTML YAML CSV PDF SVG PNG GIF MP4 URL SDK CLI IDE SBOM SAST DAST SCA MDR SOC CERT CSIRT VPN ZTNA SASE SSE DNS TLS MTLS PKI HSM OIDC ' +
    'KMS IOC TTP CTI OSINT AWS GCP SAAS PAAS IAAS OAUTH SAML SCIM LDAP RBAC ABAC PBAC JIT JEA GPU CPU NPU TPM TEE USB WLAN LAN WAN NIS EUCS CRA AIA HIPAA SOX PCI DSS TISAX ' +
    'FMEA RPZ AIAG VDA VDI OEE TEEP OTIF ABC XYZ SPC EOQ CSRD ESRS EFRAG GHG CRREM GEG EPBD EPD LCA PCF SBTI TCFD CAPEX OPEX SMARD IPCC ' +
    'CCSP CISSP ISSAP ISSEP ISSMP CSSLP CGRC ITIL COBIT TOGAF SABSA SWOT SCQA MECE IBCS ADR OKR BAFIN DEVSECOPS FINOPS MLOPS SECOPS SSH SFTP HTTP HTTPS REST GRPC SQL ETL BI ML KI IT OT IOT ERP CRM HR ALE LEC EU DE IST PL CSF IDP RZ ' + (GS.EDITION.pruefung && GS.EDITION.pruefung.abkuerzungen || '')).split(' ').filter(Boolean);
  /* zusätzlich zulässig in englischen Texten (Finanz- und Wirtschaftsabkürzungen ab vier Buchstaben) */
  P.ABK_EN = 'EBITDA EBITA EBIT CAGR EMEA APAC LATAM DACH NATO OECD IFRS GAAP CAPEX OPEX ROCE ROIC WACC NOPAT SMART ASAP FIFO LIFO NYSE NASDAQ MSCI FTSE CCPA FINRA FDIC HMRC SWIFT SEPA IBAN ISIN CUSIP LIBOR SOFR EURIBOR FOMC UNESCO UNICEF'.split(' ');

  /* ---------------------------------------------------------------- Befunde in einer Sprache */
  P.zitat = (l, lang) => (lang === 'de' ? '„' + l.join('“, „') + '“' : '“' + l.join('”, “') + '”');
  P.werte = (w, lang) => {
    const o = {};
    Object.keys(w || {}).forEach((k) => { const v = w[k]; o[k] = Array.isArray(v) ? P.zitat(v.map(String), lang) : v && typeof v === 'object' ? GS.tl(lang, v.text, null, v.modul) : v; });
    return o;
  };
  /* Text eines Befunds; Meldungen anderer Bereiche ohne Vorlage werden nachgeschlagen, eine Zahl darin als {n} */
  P.text = (x, lang) => {
    lang = lang || GS.sprache;
    if (!x) return '';
    if (x.vorlage) return GS.tl(lang, x.vorlage, P.werte(x.werte, lang));
    const s = String(x.msg || '');
    if (lang === 'de' || GS.I18N.hat(lang, s)) return GS.tl(lang, s);
    const m = /\d+/.exec(s);
    if (m) { const v = s.slice(0, m.index) + '{n}' + s.slice(m.index + m[0].length); if (GS.I18N.hat(lang, v)) return GS.tl(lang, v, { n: m[0] }); }
    return s;
  };
  P.sprache = (proj) => { const l = proj && proj.meta && proj.meta.sprache; return GS.I18N.gueltig(l) ? l : GS.inhalt; };

  /* ---------------------------------------------------------------- Englische Schreibregeln */
  const KLEIN_EN = new Set('a an the and or but nor for so yet of in on at to by from with without into onto over under up vs via per as than off out'.split(' '));
  const VERB_EN = new Set(('is are was were be been being has have had will would can could should must may might do does did get gets got ' +
    'rise rises rose risen fall falls fell fallen grow grows grew grown reach reaches lead leads led need needs take takes took make makes made ' +
    'remain remains stay stays show shows drive drives drove cut cuts double doubles halve halves exceed exceeds outperform outperforms beat beats ' +
    'lose loses lost gain gains win wins won miss misses meet meets met hit hits pay pays paid save saves cost costs drop drops climb climbs jump jumps ' +
    'slow slows shift shifts move moves come comes came go goes went keep keeps kept see sees saw become becomes became require requires depend depends ' +
    'lag lags trail trails lift lifts boost boosts reduce reduces increase increases decrease decreases improve improves decline declines expand expands ' +
    'shrink shrinks shrank account accounts protect protects block blocks detect detects close closes stop stops start starts run runs ran').split(' '));
  P.EN = {
    /* Titel enthält ein Verb (Aussage statt Thema) */
    verb: (s) => String(s).toLowerCase().split(/[^a-z'’]+/).some((w) => VERB_EN.has(w) || (w.length > 4 && /ed$/.test(w)) || /n[’']t$/.test(w)),
    /* Title Case: fast alle Wörter nach dem ersten beginnen groß (kleine Wörter, Abkürzungen und Zahlen zählen nicht) */
    titleCase: (s) => {
      const w = String(s).trim().split(/\s+/).slice(1).filter((x) => x && !/\d/.test(x)).map((x) => x.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, ''))
        .filter((x) => x.length > 1 && !KLEIN_EN.has(x.toLowerCase()) && x !== x.toUpperCase());
      const gross = w.filter((x) => /^[A-Z]/.test(x)).length;
      return String(s).trim().split(/\s+/).length >= 4 && w.length >= 3 && gross >= 3 && gross / w.length >= 0.75;
    },
    /* deutsches Zahlenformat: 1.234,5 · 12,5 % · 3,5 Mio */
    EINHEIT: '(?:%|‰|pp\\b|Prozent|percent|Mio\\b|Mrd\\b|Tsd\\b|million|billion|bn\\b|€|EUR\\b|USD\\b|GBP\\b|\\$|£)',
    zahlDe: (s) => /\b\d{1,3}(\.\d{3})+,\d+\b/.test(s) || new RegExp('(^|[^\\d.,])\\d+,\\d{1,2}\\s?' + P.EN.EINHEIT).test(s) || /\d\s?(Mio|Mrd|Tsd)\.?(?=$|[\s,;:)])/.test(s),
    zahlFix: (v) => v.replace(/\b(\d{1,3}(?:\.\d{3})+),(\d+)\b/g, (a, g, d) => g.replace(/\./g, ',') + '.' + d)
      .replace(new RegExp('(^|[^\\d.,])(\\d+),(\\d{1,2})(?=\\s?' + P.EN.EINHEIT + ')', 'g'), '$1$2.$3'),
    zitatDe: (s) => /„|»[^«]*«|«[^»]*»|‚[^‘’']*[‘’']/.test(s),
    zitatFix: (v) => v.replace(/„([^“”"]*)[“”"]/g, '“$1”').replace(/‚([^‘’']*)[‘’']/g, '‘$1’').replace(/»([^«]*)«/g, '“$1”').replace(/«([^»]*)»/g, '“$1”')
  };

  /* ---------------------------------------------------------------- Texte einer Grafik einsammeln */
  P.texte = (g) => {
    const out = []; const push = (pfad, v, art) => { if (typeof v === 'string' && v.trim()) out.push({ pfad, v, art }); };
    push('titel', g.titel, 'satz'); push('untertitel', g.untertitel, 'satz'); push('quelle', g.quelle, 'kurz'); push('fussnote', g.fussnote, 'satz');
    const m = GS.MODULE[g.modul] || { felder: [] };
    const walk = (defs, obj, pre) => (defs || []).forEach((f) => { const v = obj ? obj[f.k] : undefined; const p = pre + f.k;
      if (f.typ === 'liste') (Array.isArray(v) ? v : []).forEach((it, i) => walk(f.sub, it, p + '.' + i + '.'));
      else if (['text', 'area', 'strs'].includes(f.typ)) push('felder.' + p, v, f.typ === 'area' ? 'satz' : 'kurz'); });
    walk(m.felder, g.felder || {}, '');
    if (g.daten && Array.isArray(g.daten.zeilen)) g.daten.zeilen.forEach((z, r) => (z || []).forEach((v, c) => { if (g.daten.spalten[c] && g.daten.spalten[c].typ !== 'zahl') push('daten.' + r + '.' + c, v, 'kurz'); }));
    (g.schritte || []).forEach((s, k) => { push('schritte.' + k + '.titel', s && s.titel, 'kurz'); push('schritte.' + k + '.text', s && s.text, 'satz'); });
    (g.extras || []).forEach((x) => push('extras.' + x.id + '.text', x.text, 'satz'));
    return out;
  };
  /* Ort eines Befunds als Bezeichnung der Oberfläche statt des internen Pfads (titel, felder.einheit, daten.2.1); unbekannte Pfade
     ergeben '' (die Zeile entfällt, „Anzeigen“ springt ohnehin hin). Der Pfad selbst bleibt im Befund für Korrekturen und Aufträge. */
  P.ORTE = { titel: 'Aussage-Titel', untertitel: 'Untertitel', quelle: 'Quelle', fussnote: 'Fußnote', alt: 'Alternativtext' };
  P.ort = (g, pfad) => {
    if (!g || typeof pfad !== 'string' || !pfad) return '';
    if (P.ORTE[pfad]) return GS.t(P.ORTE[pfad]);
    let m;
    if ((m = /^daten\.(\d+)\.(\d+)$/.exec(pfad))) return GS.t('Daten, Zeile {r}, Spalte {c}', { r: +m[1] + 1, c: +m[2] + 1 });
    if ((m = /^schritte\.(\d+)\.(titel|text)$/.exec(pfad))) return GS.t(m[2] === 'titel' ? 'Schritt {n}, Titel' : 'Schritt {n}, Bildunterschrift', { n: +m[1] + 1 });
    if (/^extras\./.test(pfad)) return GS.t('Zusatzelement');
    if (!/^felder\./.test(pfad)) return '';
    const teile = pfad.split('.').slice(1), mod = GS.MODULE[g.modul];
    const lab = (d) => GS.tm(g.modul, d.label || d.k).replace(/\s*\([^)]*\)\s*$/, '');
    const f = mod && (mod.felder || []).find((d) => d.k === teile[0]); if (!f) return '';
    if (f.typ !== 'liste' || !/^\d+$/.test(teile[1] || '')) return lab(f);
    const s = teile[2] && (f.sub || []).find((d) => d.k === teile[2]), n = +teile[1] + 1;
    return s ? GS.t('{liste}, Eintrag {n}: {feld}', { liste: lab(f), n, feld: lab(s) }) : GS.t('{liste}, Eintrag {n}', { liste: lab(f), n });
  };
  P.lesen = (g, pfad) => { if (/^daten\./.test(pfad) || /^extras\./.test(pfad) || /^(titel|untertitel|quelle|fussnote|alt)$/.test(pfad)) return A.bindLesen(g, pfad); return GS.get(g, pfad); };
  P.schreiben = (g, pfad, v) => { if (/^daten\./.test(pfad) || /^extras\./.test(pfad) || /^(titel|untertitel|quelle|fussnote|alt)$/.test(pfad)) return A.bindSchreiben(g, pfad, v); GS.set(g, pfad, v); };
  /* zeigt die Grafik Zahlen? (Datentabelle mit Zahlenspalte oder eine Gruppe, die Zahlen darstellt) */
  P.zeigtZahlen = (g, m) => {
    if (['zahlen', 'vergleich', 'anteile', 'verteilung'].includes(m.gruppe)) return true;
    const d = g.daten; if (!m.daten || !d || !Array.isArray(d.spalten) || !Array.isArray(d.zeilen) || !d.zeilen.length) return false;
    return d.spalten.some((s, i) => s && s.typ === 'zahl' && d.zeilen.some((z) => z && z[i] !== '' && z[i] != null));
  };

  /* Module, deren schräge oder radiale Linien zur Darstellung gehören (Führungslinien, Gräten, Wertkette, Wanderung): die Regel
     „Schräger Verbinder“ gilt dort nicht. Neue Module können das mit schraegErlaubt: true in ihrer Definition angeben.
     Im Lagebild zählt das Modul der Kachel, aus der das Element stammt. */
  P.SCHRAEG = new Set(['donut', 'kreislauf', 'radialbaum', 'bilanz', 'fischgraete', 'wardley', 'risikowanderung']);
  P.schraegErlaubt = (g, e, proj) => {
    let key = g.modul;
    if (key === 'lagebild' && e && e.kachel != null) { const k = (((g.felder || {}).kacheln) || []).filter((x) => x && typeof x === 'object')[e.kachel], g2 = k && ((proj && proj.grafiken) || []).find((x) => x && x.id === k.grafik); if (g2) key = g2.modul; }
    return P.SCHRAEG.has(key) || !!(GS.MODULE[key] && GS.MODULE[key].schraegErlaubt);
  };
  P.grafik = async (g, gi, proj) => {
    const res = [];
    /* add(sev, vorlage, werte, o): Vorlage deutsch mit {platzhaltern}; o.msg statt Vorlage für fertige Meldungen (Warnungen der Module) */
    const add = (sev, vorlage, werte, o) => { const x = Object.assign({ sev, gid: g.id, gi }, vorlage ? { vorlage, werte: werte || null } : {}, o || {}); x.msg = P.text(x); res.push(x); };
    const pl = (n, eins, mehr) => (n === 1 ? eins : mehr);
    const m = GS.MODULE[g.modul] || {};
    /* Teil einer Folie: Titel, Quelle und Kennzeichnung trägt die Folie; die Szene zeigt die Nachbarn nur als Umgebung */
    const fo = GS.folieVon(proj, g.id);
    const en = P.sprache(proj) === 'en';
    const allow = new Set(P.ABK.concat(en ? P.ABK_EN : [], String((proj.meta || {}).abkuerzungen || '').split(/[;,\s]+/)).map((a) => a.toUpperCase()).filter(Boolean));
    P.texte(g).forEach((t) => {
      if (/—/.test(t.v)) add('fehler', 'Geviertstrich: Doppelpunkt, Komma, Klammern oder Mitteltrennpunkt verwenden.', null, { pfad: t.pfad, regel: 'geviert', fix: (v) => (/^\s*—\s*$/.test(v) ? (en ? 'n/a' : 'entfällt') : t.art === 'satz' ? v.replace(/\s*—\s*/g, ', ') : v.replace(/\s*—\s*/g, '  ·  ')) });
      const caps = (t.v.match(/\b[A-ZÄÖÜ][A-ZÄÖÜß&]{3,}\b/g) || []).filter((w) => !allow.has(w.toUpperCase()) && !/\d/.test(w));
      if (caps.length) add('warnung', 'Versalschreibung {w}: Hervorhebung nur fett. Abkürzungen ggf. in den Projekt-Einstellungen ergänzen.', { w: caps.slice(0, 3) }, { pfad: t.pfad, regel: 'versal' });
      if (!en) {
        if (/\d%/.test(t.v)) add('warnung', 'Prozentzeichen ohne Leerzeichen („12 %“ statt „12%“).', null, { pfad: t.pfad, regel: 'prozent', fix: (v) => v.replace(/(\d)%/g, '$1 %') });
      } else if (/\d\s+%/.test(t.v)) add('warnung', 'Leerzeichen vor dem Prozentzeichen: im Englischen „12%“ ohne Leerzeichen.', null, { pfad: t.pfad, regel: 'prozent', fix: (v) => v.replace(/(\d)\s+%/g, '$1%') });
      if (/(^|[\s(])-(\d)/.test(t.v)) add('hinweis', 'Bindestrich als Minuszeichen: typografisches Minus „−“ verwenden.', null, { pfad: t.pfad, regel: 'minus', fix: (v) => v.replace(/(^|[\s(])-(\d)/g, '$1−$2') });
      if (!en) {
        if (/\b\d{1,3}(,\d{3})+\.\d+\b/.test(t.v) || /(^|[^\d.,\w])\d+\.\d{1,2}\s?(%|Prozent|Mio|Mrd|Tsd|Euro|EUR|€|Tage|Stunden|min|Punkte)/.test(t.v)) add('warnung', 'Englisches Zahlenformat vermutet: Dezimalkomma verwenden („3,5“).', null, { pfad: t.pfad, regel: 'zahl' });
      } else if (P.EN.zahlDe(t.v)) {
        const fix = (v) => P.EN.zahlFix(v);
        add('warnung', 'Deutsches Zahlenformat vermutet: im Englischen Dezimalpunkt und Tausenderkomma verwenden („12.5“, „1,234“).', null, Object.assign({ pfad: t.pfad, regel: 'zahl' }, fix(t.v) !== t.v ? { fix } : {}));
      }
      if (t.art === 'satz' && / -{1,2} /.test(t.v)) add('hinweis', 'Freistehender Bindestrich als Gedankenstrich: Doppelpunkt, Komma oder Klammern verwenden.', null, { pfad: t.pfad, regel: 'strich', fix: (v) => v.replace(/ -{1,2} /g, ', ') });
      if (en && P.EN.zitatDe(t.v)) add('warnung', 'Deutsche Anführungszeichen im englischen Text: englische Anführungszeichen “ ” verwenden.', null, { pfad: t.pfad, regel: 'anfuehrung', fix: P.EN.zitatFix });
      if (en && (t.pfad === 'titel' || t.pfad === 'untertitel') && P.EN.titleCase(t.v)) add('hinweis', 'Jedes Wort beginnt groß (Title Case): im Englischen nur Satzanfang und Eigennamen großschreiben.', null, { pfad: t.pfad, regel: 'titelschreibung' });
      if (en && /^schritte\.\d+\.text$/.test(t.pfad) && t.v.length > 200) add('hinweis', 'Bildunterschrift mit {n} Zeichen: Im Video erscheinen höchstens drei Zeilen; kürzen.', { n: t.v.length }, { pfad: t.pfad, regel: 'laenge' });
    });
    if ((g.rahmen || 'voll') === 'voll' && g.modul !== 'lagebild' && !fo) {
      const titel = String(g.titel || '').trim(), w = titel.split(/\s+/).filter(Boolean).length;
      if (!g.titel) add('fehler', 'Kein Aussage-Titel.', null, { pfad: 'titel', regel: 'titel' });
      else if (w < 5 && !(en && w >= 2 && P.EN.verb(titel))) add('warnung', 'Titel wirkt wie eine Themenüberschrift: Kernaussage als vollständigen Satz formulieren.', null, { pfad: 'titel', regel: 'titel' });
      else if (en && titel.length > 110) add('hinweis', 'Titel mit {n} Zeichen: Aussage-Titel möglichst unter 110 Zeichen halten.', { n: titel.length }, { pfad: 'titel', regel: 'laenge' });
    }
    if (P.zeigtZahlen(g, m) && !String(g.quelle || '').trim() && !g.kennzeichnung && !(fo && (String(fo.quelle || '').trim() || fo.kennzeichnung))) add('warnung', 'Datendiagramm ohne Quelle oder Kennzeichnung.', null, { pfad: 'quelle', regel: 'quelle' });
    /* Platzhalterwerte (etwa aus der KI-Brücke ohne Material) sollen nicht unbemerkt weitergegeben werden */
    if (g.kennzeichnung === 'annahme') add('hinweis', 'Als Annahme gekennzeichnet: vor der Weitergabe Werte und Einschätzungen belegen und die Kennzeichnung anpassen.', null, { pfad: 'kennzeichnung', regel: 'annahme' });
    /* Verbindungen müssen auf vorhandene Kennungen zeigen */
    const kennungen = new Set(); Object.values(g.felder || {}).forEach((l) => { if (Array.isArray(l)) l.forEach((x) => { if (x && typeof x === 'object' && x.id != null && x.id !== '') kennungen.add(String(x.id)); }); });
    (m.felder || []).filter((f) => f.typ === 'liste' && (f.sub || []).some((x) => x.k === 'von') && (f.sub || []).some((x) => x.k === 'nach')).forEach((f) => {
      ((g.felder || {})[f.k] || []).forEach((v, i) => { const fehlt = ['von', 'nach'].filter((k) => v && v[k] != null && String(v[k]).trim() !== '' && !kennungen.has(String(v[k]).trim())); if (fehlt.length) add('warnung', '{f} {i}: Kennung {k} gibt es nicht; die Verbindung wird nicht gezeichnet.', { f: { modul: g.modul, text: f.label }, i: i + 1, k: fehlt.map((k) => v[k]) }, { pfad: 'felder.' + f.k + '.' + i, regel: 'kennung' }); });
    });
    /* Kacheln im Lagebild müssen auf eine Grafik des Projekts zeigen (sonst bleibt eine Lücke, etwa nach dem Löschen oder Einzelexport) */
    if (g.modul === 'lagebild') {
      const ids = new Set((proj.grafiken || []).map((x) => x && x.id));
      (((g.felder || {}).kacheln) || []).forEach((k, i) => { if (!k || !ids.has(k.grafik)) add('warnung', 'Kachel {n} zeigt auf keine Grafik im Projekt.', { n: i + 1 }, { pfad: 'felder.kacheln.' + i, regel: 'kachelverweis' }); });
    }
    if (g.modul === 'folie') {
      const nF = GS.aufteilung(g).felder.length, ts = GS.teile(g);
      if (!ts.some((t) => t.feld < nF)) add('warnung', 'Die Folie hat noch keine Teile: Felder mit Darstellungen oder Textblöcken füllen.', null, { regel: 'folie' });
      else if (ts.some((t) => t.feld >= nF)) add('warnung', 'Ein Teil hat in dieser Aufteilung kein Feld und wird nicht gezeigt.', null, { pfad: 'felder.aufteilung', regel: 'folie' });
    }
    if (!g.alt && !fo) add('hinweis', 'Kein eigener Alternativtext; der automatische Text wird verwendet.', null, { pfad: 'alt', regel: 'alt', fix: () => GS.altText(Object.assign({}, g, { alt: '' })), fixAlt: true });
    let sz = null;
    try { sz = await GS.resolve(g, { theme: proj.meta.gestaltung, projekt: proj }); } catch (e) { add('fehler', 'Aufbau fehlgeschlagen: {f}', { f: e.message }, { regel: 'aufbau' }); }
    if (sz && sz.platzhalter === 'fehler') { add('fehler', 'Aufbau fehlgeschlagen: {f}', { f: sz.warn[sz.warn.length - 1] }, { regel: 'aufbau' }); sz = null; }
    if (sz) {
      if (!fo) sz.warn.forEach((w) => add('warnung', null, null, { msg: w, regel: 'aufbau' }));
      const T = GS.theme(proj.meta.gestaltung); let klein = 0, kachel = 0;
      /* verkleinerter Folienanteil: bewusst gewählt, aber vor der Weitergabe sichtbar machen */
      const tS = fo && GS.MASSSTAB.includes(+g.massstab) ? +g.massstab : 1;
      if (tS < 1) add('hinweis', 'Inhalte auf {p} % verkleinert: Die kleinste Schrift misst auf der Folie etwa {pt} pt.', { p: Math.round(tS * 100), pt: GS.fmt(10 * tS, 1) }, { pfad: 'massstab', regel: 'massstab' });
      if (GS.massstab(g) < 1) add('hinweis', 'Inhalte auf {p} % verkleinert: Die kleinste Schrift misst auf der Folie etwa {pt} pt.', { p: Math.round(GS.massstab(g) * 100), pt: GS.fmt(10 * GS.massstab(g), 1) }, { pfad: 'massstab', regel: 'massstab' });
      sz.els.forEach((e) => {
        if (fo ? e.kontext : (g.modul === 'folie' && e.teil)) return;
        if (e.t === 'text' && g.modul === 'lagebild' && /^k\d+:/.test(e.id)) { if (e.overflow || e.size < 19.5) kachel++; return; }
        if (e.t === 'text') {
          if (e.overflow) add('fehler', 'Text passt nicht in sein Feld ({t}): kürzen oder Darstellung wechseln.', { t: String(e.text || '').slice(0, 40) }, { el: e.id, pfad: e.bind, regel: 'ueberlauf' });
          if (e.size < 19.5 && !e.hit && !e.skaliert) klein++;
          /* Wort, Zahl oder Datum mitten getrennt, weil es auch in kleinster Schrift nicht in die Zeile passt */
          if (e.hart && !e.overflow) add('warnung', 'Wort oder Zahl mitten getrennt ({t}): kürzen, mehr Platz geben oder die Inhalte verkleinern.', { t: String(e.text || '').slice(0, 40) }, { el: e.id, pfad: e.bind, regel: 'trennung' });
          if (e.fill && GS.kontrast(e.fill, e.color) < 4.5) add('warnung', 'Kontrast unter 4,5 : 1 ({t}).', { t: String(e.text || '').slice(0, 30) }, { el: e.id, regel: 'kontrast' });
          else if (!e.fill && GS.kontrast(T.c.bg, e.color) < 3 && !e.clip) { /* Text auf Flächen wird gesondert gesetzt */ }
        }
        if ((e.role === 'connector') && (e.t === 'line' || e.t === 'poly') && !P.schraegErlaubt(g, e, proj)) {
          const pts = e.t === 'line' ? [[e.x1, e.y1], [e.x2, e.y2]] : e.pts;
          for (let i = 1; i < pts.length; i++) if (Math.abs(pts[i][0] - pts[i - 1][0]) > 0.6 && Math.abs(pts[i][1] - pts[i - 1][1]) > 0.6) { add('fehler', 'Schräger Verbinder: nur gerade oder rechtwinklige Linien.', null, { el: e.id, regel: 'linie' }); break; }
        }
        /* Linie und Pfeil der Einfügen-Leiste: mit dem Größengriff lassen sie sich schräg ziehen; die Korrektur richtet sie nach der längeren Seite aus */
        if (e.role === 'extra-linie' && e.t === 'line' && e.extra != null && Math.abs(e.x2 - e.x1) > 0.6 && Math.abs(e.y2 - e.y1) > 0.6) {
          const xid = e.extra;
          add('warnung', 'Schräge Zusatzlinie oder schräger Zusatzpfeil: waagerecht oder senkrecht ausrichten.', null, { el: e.id, pfad: 'extras.' + xid, regel: 'linie',
            fix: (g2) => { const x = ((g2 && g2.extras) || []).find((q) => q.id === xid); if (!x || !x.w || !x.h) return false; if (Math.abs(x.w) >= Math.abs(x.h)) x.h = 0; else x.w = 0; return true; }, fixGrafik: true });
        }
      });
      if (kachel) add('hinweis', pl(kachel, '1 Beschriftung in den Kacheln ist verkleinert oder gekürzt: Kachel größer ziehen oder die Einzelgrafik für Details verwenden.', '{n} Beschriftungen in den Kacheln sind verkleinert oder gekürzt: Kachel größer ziehen oder die Einzelgrafik für Details verwenden.'), { n: kachel }, { regel: 'kachel' });
      if (klein) add('warnung', pl(klein, '1 Text kleiner als 10 pt (20 px bei 1920 Breite): Inhalte kürzen oder größeres Format wählen.', '{n} Texte kleiner als 10 pt (20 px bei 1920 Breite): Inhalte kürzen oder größeres Format wählen.'), { n: klein }, { regel: 'mindest' });
      /* freizuhaltende Flächen: Elemente, die hineinragen (frei platzierte Zusätze, verschobene Elemente) */
      if (sz.sperre) {
        let n = 0;
        sz.els.forEach((e) => { const b = GS.bboxEl(e); if (!b || !isFinite(b.x + b.y + b.w + b.h) || b.w <= 0 || b.h <= 0) return;
          const tx = e.t === 'text' && Array.isArray(e.lines) && e.lh && !e.va && !e.vAnchor, h = tx ? Math.min(b.h, e.lines.length * e.size * e.lh) : b.h;
          if (sz.sperre.some((r) => Math.min(b.x + b.w, r.x + r.w) - Math.max(b.x, r.x) > 4 && Math.min(b.y + h, r.y + r.h) - Math.max(b.y, r.y) > 4)) n++; });
        if (n) add('warnung', pl(n, '1 Element ragt in eine freizuhaltende Fläche: verschieben, kürzen oder die Flächen im Design anpassen.', '{n} Elemente ragen in eine freizuhaltende Fläche: verschieben, kürzen oder die Flächen im Design anpassen.'), { n }, { regel: 'sperrflaeche' });
      }
      /* Folie aus mehreren Teilen: freie Felder und Teile, die ihr Feld kaum füllen */
      if (g.modul === 'folie' && sz.inhalt) {
        const fl = GS.folienFelder(g, sz.inhalt), ts = GS.teile(g);
        fl.forEach((f, i) => {
          const t = ts.find((x) => x.feld === i);
          if (!t) { if (ts.length) add('hinweis', 'Feld {n} der Folie ist frei: füllen oder eine Aufteilung mit weniger Feldern wählen.', { n: i + 1 }, { pfad: 'felder.aufteilung', regel: 'leerflaeche' }); return; }
          let x1 = -Infinity, y1 = -Infinity, da = false;
          sz.els.forEach((e) => { if (e.teil !== t.id || e.role === 'zwischentitel') return; const b = GS.bboxEl(e); if (!b || !isFinite(b.x + b.y + b.w + b.h)) return; da = true;
            /* Text: die gesetzten Zeilen zählen, nicht das reservierte Feld */
            const tx = e.t === 'text' && Array.isArray(e.lines) && e.lh && !e.va && !e.vAnchor, k = e.skaliert || 1;
            x1 = Math.max(x1, tx && e.lw ? b.x + Math.min(b.w, e.lw * k) : b.x + b.w); y1 = Math.max(y1, tx ? b.y + Math.min(b.h, e.lines.length * e.size * e.lh) : b.y + b.h); });
          if (!da) return;
          const ph = (y1 - f.y) / f.h, pw = (x1 - f.x) / f.w, name = GS.tm(t.modul, (GS.MODULE[t.modul] || {}).name || t.modul);
          if (f.h > 260 && ph < 0.55) add('hinweis', 'Feld {n} ({m}) füllt nur {p} % der Höhe: Inhalte ergänzen, das Feld wechseln oder eine andere Aufteilung wählen.', { n: i + 1, m: name, p: Math.round(Math.max(0, ph) * 100) }, { pfad: 'felder.aufteilung', regel: 'leerflaeche' });
          else if (f.w > 400 && pw < 0.5) add('hinweis', 'Feld {n} ({m}) füllt nur {p} % der Breite: Inhalte ergänzen, das Feld wechseln oder eine andere Aufteilung wählen.', { n: i + 1, m: name, p: Math.round(Math.max(0, pw) * 100) }, { pfad: 'felder.aufteilung', regel: 'leerflaeche' });
        });
      }
      const ohneText = sz.steps.filter((st) => !st.text).length;
      if (sz.steps.length > 1 && ohneText && !fo) add('hinweis', '{n} von {m} Schritten ohne Bildunterschrift: für Video, Präsentation mit Untertiteln und Lesefassung im Reiter „Schritte“ ergänzen.', { n: ohneText, m: sz.steps.length }, { regel: 'bildunterschrift' });
      if (sz.steps.length > 14) add('hinweis', '{n} Schritte: Für Präsentationen sind höchstens zwölf Schritte je Grafik gut zu folgen.', { n: sz.steps.length }, { regel: 'schritte' });
    }
    return res;
  };

  /* ---------------------------------------------------------------- Lauf über das Projekt
     Ergebnisse je Grafik zwischengespeichert (Inhalt, Gestaltung, Abkürzungen, Sprachen); Läufe nacheinander, nie parallel */
  P.cache = new Map();
  P.stand = () => GS.sprache + '|' + P.sprache(A.p);
  const lauf = async () => {
    const proj = A.p, all = [], stand = P.stand();
    if (P.cache.size > 800) P.cache.clear();
    for (let i = 0; i < proj.grafiken.length; i++) {
      /* eine Folie und ihre Teile: Befunde eines Teils stehen bei dem Teil, unter der Nummer der Folie */
      for (const g of [proj.grafiken[i]].concat(GS.teile(proj.grafiken[i]))) {
        const key = stand + '|' + proj.meta.gestaltung + '|' + proj.meta.abkuerzungen + '|' + GS.hash(JSON.stringify(g)) + (g.modul === 'lagebild' ? GS.hash(JSON.stringify(proj.grafiken)) : '') + (g !== proj.grafiken[i] ? GS.hash(JSON.stringify(proj.grafiken[i])) : '');
        let r = P.cache.get(key);
        if (!r) { r = await P.grafik(g, i, proj); P.cache.set(key, r); }
        r.forEach((x) => { x.gi = i; }); all.push(...r);
      }
    }
    const ord = { fehler: 0, warnung: 1, hinweis: 2 }; all.sort((a, b) => ord[a.sev] - ord[b.sev] || a.gi - b.gi);
    P.befunde = all; P._stand = stand;
    A.pruefZahl = { f: all.filter((x) => x.sev === 'fehler').length, w: all.filter((x) => x.sev === 'warnung').length, h: all.filter((x) => x.sev === 'hinweis').length };
    const n = A.pruefZahl.f + A.pruefZahl.w, art = A.pruefZahl.f ? 'f' : 'w';
    const b = document.querySelector('[data-act="pruefung"] .zahl-badge'); if (b) { b.textContent = n; b.className = 'zahl-badge ' + (A.pruefZahl.f ? 'f' : A.pruefZahl.w ? 'w' : ''); const k = b.closest('button'); if (k && A.pruefTitel) k.title = A.pruefTitel(); }
    /* Zahl am Reiter: nur die Plakette ändern, die Beschriftung des Reiters bleibt, wie die Oberfläche sie gesetzt hat */
    const tb = document.querySelector('[data-t="pruefung"]');
    if (tb) {
      let z = tb.querySelector('.zahl-badge');
      if (!n) { if (z) { if (z.previousSibling && z.previousSibling.nodeType === 3) z.previousSibling.textContent = z.previousSibling.textContent.replace(/\s+$/, ''); z.remove(); } }
      else { if (!z) { tb.appendChild(document.createTextNode(' ')); z = document.createElement('span'); tb.appendChild(z); } z.className = 'zahl-badge ' + art; z.textContent = n; }
    }
    return all;
  };
  P.laufen = () => { const r = (P._lauf || Promise.resolve()).catch(() => {}).then(lauf); P._lauf = r; return r; };
  A.pruefenLeicht = () => { if (!A.studio()) return; clearTimeout(P._t); P._t = setTimeout(async () => { await P.laufen(); if (A.tab === 'pruefung') P.rendern(document.querySelector('.inspektor')); }, 900); };
  P.SEV = { fehler: 'Fehler', warnung: 'Warnung', hinweis: 'Hinweis' };
  P.rendern = async (box) => {
    if (!box) return;
    let ziel = box.querySelector('.pruef-box') || box;
    if (!P.befunde || P._stand !== P.stand()) {
      if (!P.befunde) ziel.innerHTML = '<p class="leer">' + esc(GS.t('Prüfung läuft …')) + '</p>';
      await P.laufen();
      /* während des Laufs neu aufgebauter Reiter: in den neuen Kasten zeichnen, bei anderem Reiter gar nicht */
      if (!ziel.isConnected) { ziel = box.querySelector('.pruef-box'); if (!ziel) return; }
    }
    const all = P.befunde || [], fixbar = all.filter((x) => x.fix), nG = new Set(all.map((x) => x.gid)).size;
    let h = '<div class="abschnitt"><h3>' + esc(all.length ? GS.t('{befunde} in {grafiken}', { befunde: GS.tn(all.length, '1 Befund', '{n} Befunde'), grafiken: GS.tn(nG, '1 Grafik', '{n} Grafiken') }) : GS.t('Keine Befunde')) +
      (fixbar.length ? ' <button class="btn klein" data-act="pr-alle">' + esc(GS.tn(fixbar.length, 'Korrigieren', 'Alle {n} korrigieren')) + '</button>' : '') + '</h3>' +
      '<p class="pr-info">' + esc(P.sprache(A.p) === 'en' ? GS.t('Geprüft werden nach englischen Schreibregeln Geviertstriche, Versalien, Satzschreibung, Prozentzeichen, Minus- und Bindestriche, Zahlenformate, Anführungszeichen, Aussage-Titel, Quellen, Beispieltexte, Bildunterschriften, Alternativtext, Kennungen und Kacheln, Textüberlauf, Mindestschrift, Kontraste, schräge Verbinder und schräge Zusatzlinien.') : GS.t('Geprüft werden Geviertstriche, Versalien, Prozentzeichen, Minus- und Bindestriche, Zahlenformate, Aussage-Titel, Quellen, Beispieltexte, Bildunterschriften, Alternativtext, Kennungen und Kacheln, Textüberlauf, Mindestschrift, Kontraste, schräge Verbinder und schräge Zusatzlinien.')) + '</p>';
    let lastG = null, g = null;
    all.forEach((x, i) => {
      if (x.gid !== lastG) {
        g = GS.grafikVon(A.p, x.gid); const mod = g && GS.MODULE[g.modul];
        h += '<h3 class="pr-grafik"><span>' + (x.gi + 1) + '  ' + esc(g ? (g.titel || (mod ? GS.tm(g.modul, mod.name) : g.modul)) : '') + '</span>' +
          (GS.CP && A.studio() ? '<button class="btn klein" data-act="pr-copilot" data-gid="' + esc(x.gid) + '" title="' + esc(GS.t('Befunde dieser Grafik als Auftrag für {a} kopieren', { a: GS.ASSISTENT })) + '">' + GS.ikon('chatbot') + esc(GS.t('An {a}', { a: GS.ASSISTENT })) + '</button>' : '') + '</h3>';
        lastG = x.gid;
      }
      const ort = P.ort(g, x.pfad);
      h += '<div class="befund ' + x.sev + '"><div class="bk"><span class="sev ' + x.sev + '">' + esc(GS.t(P.SEV[x.sev] || x.sev)) + '</span><span class="pr-knoepfe">' + (x.fix ? '<button class="btn klein" data-act="pr-fix" data-i="' + i + '">' + esc(GS.t('Korrigieren')) + '</button>' : '') + '<button class="btn klein" data-act="pr-zeigen" data-i="' + i + '">' + esc(GS.t('Anzeigen')) + '</button></span></div>' + esc(P.text(x)) + (ort ? '<br><small class="pr-pfad">' + esc(ort) + '</small>' : '') + '</div>';
    });
    h += '</div>';
    ziel.innerHTML = h;
  };
  P.aktion = (act, b) => {
    const all = P.befunde || [];
    if (act === 'pr-zeigen') { const x = all[+b.getAttribute('data-i')]; if (!x) return true; if (x.gid !== A.cur) A.waehle(x.gid); if (x.el) { setTimeout(() => { A.sel = A.wurzel ? A.wurzel(x.el) : x.el; A.auswahlZeichnen(); }, 400); } else if (x.pfad) { A.tab = /^daten\./.test(x.pfad) ? 'daten' : /^schritte\./.test(x.pfad) ? 'schritte' : x.pfad === 'alt' ? 'grafik' : 'inhalt'; A.inspektorRendern(); } return true; }
    if (act === 'pr-copilot') { const gid = b.getAttribute('data-gid'), g = GS.grafikVon(A.p, gid); if (g && GS.CP) GS.CP.kopieren(GS.CP.befundAuftrag(g, all.filter((x) => x.gid === gid)), b); return true; }
    if (act === 'pr-fix' || act === 'pr-alle') {
      const list = (act === 'pr-fix' ? [all[+b.getAttribute('data-i')]] : all.filter((x) => x.fix)).filter((x) => x && x.fix);
      if (!list.length) return true;
      let n = 0;
      A.commit(() => list.forEach((x) => { const g = GS.grafikVon(A.p, x.gid); if (!g) return; if (x.fixGrafik) { if (x.fix(g)) n++; } else if (x.fixAlt) { g.alt = x.fix(); n++; } else { const v = P.lesen(g, x.pfad); if (typeof v === 'string') { const neu = x.fix(v); if (neu !== v) { P.schreiben(g, x.pfad, neu); n++; } } } }), { was: 'alles' });
      P.befunde = null; A.toast(GS.tn(n, '1 Befund korrigiert', '{n} Befunde korrigiert'), GS.t('Rückgängig'), A.undo);
      setTimeout(() => P.rendern(document.querySelector('.inspektor')), 300);
      return true;
    }
    return false;
  };
})();
