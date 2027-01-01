/* vizfoo · Abspieler: zeigt eine Grafik, spielt Schritte und Perioden ab, Interaktion
   Wird im Studio, im Präsentationsmodus und im exportierten HTML verwendet. */
'use strict';

GS.Player = class {
  constructor(host, opt) {
    this.opt = opt || {};
    this.host = host;
    host.classList.add('gs-buehne');
    this.flaeche = document.createElement('div'); this.flaeche.className = 'gs-flaeche'; host.appendChild(this.flaeche);
    this.ansicht = new GS.Ansicht(this.flaeche);
    this.beschreibung = document.createElement('div'); this.beschreibung.id = GS.uid('besch'); this.beschreibung.className = 'sr'; this.flaeche.appendChild(this.beschreibung);
    this.ansicht.svg.setAttribute('role', 'group'); this.ansicht.svg.setAttribute('aria-describedby', this.beschreibung.id);
    this.tip = document.createElement('div'); this.tip.className = 'gs-tip'; this.tip.setAttribute('role', 'tooltip'); this.tip.hidden = true; document.body.appendChild(this.tip);
    this.chips = document.createElement('div'); this.chips.className = 'gs-chips'; this.flaeche.appendChild(this.chips);
    this.g = null; this.sz = null; this.zp = null; this.t = 0; this.k = 0; this.playing = false; this.modus = 'schritte';
    this.ctx = { aus: {}, filter: null, periode: null, platzhalter: !!(this.opt && this.opt.platzhalter && this.opt.platzhalter()) }; this.hover = null; this.schieber = {}; this.verlauf = [];
    this._seq = 0; this._raf = null; this._last = null;
    this.bindEvents();
    this.ro = new ResizeObserver(() => this.einpassen()); this.ro.observe(host);
  }
  get T() { return GS.theme(this.themeId()); }
  themeId() { return this.opt.theme ? this.opt.theme() : GS.STANDARD; }
  projekt() { return this.opt.projekt ? this.opt.projekt() : { grafiken: [this.g], meta: {} }; }
  tempo() { return (this.g && this.g.anim && this.g.anim.tempo) || 'normal'; }
  halten() { const h = this.g && this.g.anim && this.g.anim.halten; return h == null || h === '' ? 2 : GS.num(h); }
  /* Grafik laden und anzeigen */
  async laden(g, o) {
    /* Merker für die Dauer des Zeichnens (20d-zeichenschutz.js); bei einem Teil gilt er der ganzen Folie */
    const ganz = g && (GS.folieVon(this.projekt(), g.id) || g), fertig = GS.Zeichenschutz.merken(ganz);
    try { return await this.zeichnenLassen(g, o); } finally { fertig(); }
  }
  async zeichnenLassen(g, o) {
    o = o || {};
    if (this.trotzdem) { this.trotzdem.remove(); this.trotzdem = null; }
    const seq = ++this._seq;
    const wechsel = !this.g || !g || this.g.id !== g.id;
    /* laufende Wiedergabe oder Übergang anhalten: sonst zeichnet die alte Schleife mit dem alten Zeitplan weiter und setzt am Ende
       das alte Endbild (Sprachwechsel, Rückgängig während der Wiedergabe). Ohne Grafikwechsel läuft sie danach mit dem neuen Plan weiter. */
    if (this.playing) { const plan = this.pp || this.zp; this._weiter = { t: this.t, bis: this.bis, ende: !plan || this.bis >= plan.dauer - 1e-6, o: this._spielO || {} }; }
    this.anhalten();
    if (wechsel) this._weiter = null;
    if (wechsel) { this.ctx = { aus: {}, filter: null, periode: null, platzhalter: !!(this.opt && this.opt.platzhalter && this.opt.platzhalter()) }; this.schieber = {}; if (g && !o.modusBehalten) this.modus = g.perioden && g.perioden.an && GS.perioden(g).length > 1 ? 'perioden' : 'schritte'; }
    const vorher = this.fr;
    this.g = g;
    if (!g) { this.ansicht.leeren(); this.sz = null; return; }
    const pj = this.projekt();
    const per = this.modus === 'perioden' && GS.perioden(g).length > 1;
    let sz;
    if (per) {
      const P = await GS.resolvePerioden(g, { theme: this.themeId(), projekt: pj, ctx: this.ctx });
      if (seq !== this._seq) return;
      this.pp = new GS.PeriodenPlan(P, { tempo: this.tempo(), halten: Math.max(0.6, this.halten() * 0.6) });
      sz = P.length ? P[P.length - 1].szene : await GS.resolve(g, { theme: this.themeId(), projekt: pj, ctx: this.ctx });
      if (seq !== this._seq) return;
    } else {
      sz = await GS.resolve(g, { theme: this.themeId(), projekt: pj, ctx: Object.assign({}, this.ctx, { periode: this.ctx.periode != null ? this.ctx.periode : (GS.perioden(g).length ? GS.perioden(g).slice(-1)[0] : null) }) });
      if (seq !== this._seq) return;
      this.pp = null;
    }
    this.sz = sz;
    this.zp = new GS.Zeitplan(sz, { tempo: this.tempo(), halten: this.halten() });
    this.byId = new Map(sz.els.map((e) => [e.id, e]));
    this.einpassen();
    this.ansicht.svg.setAttribute('aria-label', g.titel || GS.t('Grafik'));
    /* Alternativtext mit allen Werten für Vorleseprogramme (GS.altText steht in 23-pruefung.js) */
    this.beschreibung.textContent = GS.altText ? GS.altText(g) : (g.alt || '');
    if (wechsel) this.ansicht.leeren();
    let k = o.schritt != null ? o.schritt : (wechsel ? (o.start === 'ende' ? this.zp.N - 1 : 0) : this.k);
    k = GS.clamp(k, 0, this.zp.N - 1); this.k = k;
    /* weiterspielen nur beim Neuzeichnen derselben Grafik ohne Übergang (Sprachwechsel, Rückgängig), nicht bei gezieltem Schritt */
    const w = !wechsel && o.morph === false && o.schritt == null && !o.animiert && !o.anfang ? this._weiter : null; this._weiter = null;
    if (w) { const plan = this.pp || this.zp; this.t = GS.clamp(w.t, 0, plan.dauer); if (!this.pp) this.k = this.zp.schrittBei(this.t); this.zeichne(plan.bei(this.t)); this.abspielen(Object.assign({}, w.o, { bis: w.ende ? plan.dauer : Math.min(w.bis, plan.dauer) })); }
    else if (per) { this.t = o.anfang ? 0 : this.pp.dauer; this.zeichne(this.pp.bei(this.t)); }
    else if (o.animiert) { this.t = this.zp.startVon(k); this.abspielen({ bis: this.zp.endeVon(k) }); }
    else if (vorher && !wechsel && o.morph !== false && !GS.reduziert()) { this.t = this.zp.endeVon(k); this.uebergang(vorher, this.zp.bei(this.t)); }
    else { this.t = this.zp.endeVon(k); this.zeichne(this.zp.bei(this.t)); }
    this.chipsZeigen();
    this.melde();
  }
  einpassen() {
    if (!this.sz) return;
    const W = this.sz.W, H = this.sz.H, r = this.host.getBoundingClientRect();
    const pad = this.opt.rand != null ? this.opt.rand : 24;
    const aw = Math.max(50, r.width - 2 * pad), ah = Math.max(50, r.height - 2 * pad);
    const s = Math.min(aw / W, ah / H);
    this.scale = s;
    this.flaeche.style.width = Math.round(W * s) + 'px'; this.flaeche.style.height = Math.round(H * s) + 'px';
  }
  /* Rahmen zeichnen mit nachgelagerten Zuständen (Hover, Schieber) */
  zeichne(fr) {
    this.fr = fr;
    let f = fr;
    if (this.hover && this.hover.size) f = Object.assign({}, fr, { items: fr.items.map((it) => (this.hover.has(it.e.id) || it.e.dim === false || it.e.role === 'legende' ? it : { e: it.e, s: Object.assign({}, it.s, { op: it.s.op * 0.18 }) })) });
    const sk = Object.keys(this.schieber);
    if (sk.length) {
      f = Object.assign({}, f, { clips: Object.assign({}, f.clips) });
      sk.forEach((n) => { const c = f.clips[n]; if (!c) return; const w = GS.clamp(this.schieber[n], 0, 1) * (this.sz.clips[n] ? (this.sz.inhalt.w) : c.w); const dx = c.x + w - (c.x + c.w); f.clips[n] = Object.assign({}, c, { w }); f.items = f.items.map((it) => (it.e.schieber === n ? { e: it.e, s: Object.assign({}, it.s, { tx: (it.s.tx || 0) + dx }) } : it)); });
    }
    this.ansicht.zeichne(f, this.T);
    if (this.opt.nachZeichnen) this.opt.nachZeichnen(f);
  }
  uebergang(von, nach, dauer) {
    cancelAnimationFrame(this._raf); this.playing = false;
    const d = (dauer || 0.6) * 1000, t0 = performance.now();
    const step = (now) => {
      const f = GS.clamp((now - t0) / d, 0, 1);
      this.zeichne(f >= 1 ? nach : GS.morph(von, nach, GS.ease(f)));
      if (f < 1) this._raf = requestAnimationFrame(step); else this.melde();
    };
    this._raf = requestAnimationFrame(step);
  }
  /* Abspielen bis zu einem Zeitpunkt (oder bis zum Ende) */
  abspielen(o) {
    o = o || {};
    cancelAnimationFrame(this._raf);
    const plan = this.pp || this.zp; if (!plan) return;
    if (this.t >= plan.dauer - 1e-3 && !o.bis) this.t = 0;
    this.playing = true; this.bis = o.bis != null ? o.bis : plan.dauer; this._last = null; this._spielO = { schleife: o.schleife };
    const rate = this.opt.rate ? this.opt.rate() : 1;
    const tick = (now) => {
      /* nie mit einem veralteten Zeitplan weiterzeichnen (laden() hat inzwischen einen neuen gesetzt) */
      if (!this.playing || plan !== (this.pp || this.zp)) return;
      const dt = this._last == null ? 0 : (now - this._last) / 1000; this._last = now;
      this.t = Math.min(this.bis, this.t + dt * rate);
      const fr = plan.bei(this.t);
      if (!this.pp) { const k = this.zp.schrittBei(this.t); if (k !== this.k) { this.k = k; this.melde(); } }
      this.zeichne(fr);
      if (this.opt.zeit) this.opt.zeit(this.t, plan.dauer);
      if (this.t >= this.bis - 1e-6) { this.playing = false; if (o.schleife && this.t >= plan.dauer - 1e-6) { this.t = 0; this.abspielen(o); return; } this.melde(); return; }
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
    this.melde();
  }
  pause() { this.playing = false; cancelAnimationFrame(this._raf); this.melde(); }
  /* Wiedergabe und Übergang ohne Meldung beenden (vor dem Laden eines neuen Zeitplans) */
  anhalten() { this.playing = false; cancelAnimationFrame(this._raf); this._raf = null; }
  /* Schrittsteuerung */
  zuSchritt(k, animiert) {
    if (!this.zp) return;
    if (this.pp) { this.pause(); const i = GS.clamp(k, 0, this.pp.N - 1); this.t = this.pp.zeitVon(i); this.zeichne(this.pp.bei(this.t)); this.melde(); return; }
    k = GS.clamp(k, 0, this.zp.N - 1); this.pause(); this.k = k;
    if (animiert) { this.t = this.zp.startVon(k); this.abspielen({ bis: this.zp.endeVon(k) }); }
    else { this.t = this.zp.endeVon(k); this.zeichne(this.zp.bei(this.t)); }
    this.melde();
  }
  weiter() {
    if (this.pp) { const i = this.pp.indexBei(this.t); if (i < this.pp.N - 1) { this.pause(); this.t = this.pp.zeitVon(i) + this.pp.H; this.abspielen({ bis: this.pp.zeitVon(i + 1) + 0.01 }); return true; } return false; }
    if (!this.zp) return false;
    if (this.playing) { this.pause(); this.t = this.zp.endeVon(this.k); this.zeichne(this.zp.bei(this.t)); return true; }
    if (this.k < this.zp.N - 1) { this.zuSchritt(this.k + 1, true); return true; }
    return false;
  }
  zurueck() {
    if (this.pp) { const i = this.pp.indexBei(this.t - 0.01); this.pause(); this.t = this.pp.zeitVon(Math.max(0, i - (this.t - this.pp.zeitVon(i) < 0.05 ? 1 : 0))); this.zeichne(this.pp.bei(this.t)); this.melde(); return true; }
    if (!this.zp) return false;
    if (this.k > 0) { this.zuSchritt(this.k - 1, false); return true; }
    return false;
  }
  setzeZeit(t) { const plan = this.pp || this.zp; if (!plan) return; this.pause(); this.t = GS.clamp(t, 0, plan.dauer); if (!this.pp) this.k = this.zp.schrittBei(this.t); this.zeichne(plan.bei(this.t)); this.melde(); }
  async setzeModus(m) { if (this.modus === m) return; this.modus = m; await this.laden(this.g, { schritt: this.k, morph: false, anfang: true }); }
  melde() { if (this.opt.status) this.opt.status(this); }
  /* aktuelle Schrittinfo */
  info() {
    const plan = this.pp || this.zp;
    return { k: this.k, N: this.zp ? this.zp.N : 0, t: this.t, dauer: plan ? plan.dauer : 0, playing: this.playing, steps: this.sz ? this.sz.steps : [], periode: this.fr && this.fr.periode, perioden: this.pp ? this.pp.P.map((p) => p.periode) : [], pi: this.fr && this.fr.pi };
  }
  /* ---------------------------------------------------------------- Interaktion */
  elementAus(node) { const g = node && node.closest ? node.closest('[data-id]') : null; if (!g || !this.byId) return null; return this.frameEl(g.getAttribute('data-id')); }
  frameEl(id) { if (this.fr) { const it = this.fr.items.find((x) => x.e.id === id); if (it) return it.e; } return this.byId.get(id) || null; }
  bindEvents() {
    const svg = this.ansicht.svg;
    svg.addEventListener('pointermove', (ev) => {
      if (this.ziehen) return;
      const e = this.elementAus(ev.target);
      const ia = this.interaktiv();
      if (e && e.tip && ia.hinweise !== false) this.tipZeigen(e, ev.clientX, ev.clientY); else this.tipVerbergen();
      let hv = null;
      if (e && ia.hervorheben !== false) {
        if (e.nb && e.nb.length) hv = new Set([e.id, ...e.nb].concat(this.fr.items.filter((x) => x.e.id.indexOf(e.id + ':') === 0 || e.nb.some((n) => x.e.id.indexOf(n + ':') === 0)).map((x) => x.e.id)));
        else if (e.legende != null) hv = new Set(this.fr.items.filter((x) => x.e.grp === e.legende || x.e.legende === e.legende).map((x) => x.e.id));
      }
      const key = hv ? Array.from(hv).join('|') : '';
      if (key !== (this._hvKey || '')) { this._hvKey = key; this.hover = hv; if (this.fr && !this.playing) this.zeichne(this.fr); }
      svg.style.cursor = e && (e.link || e.filt || e.legende != null || e.schieber || (this.opt.bearbeiten && this.opt.bearbeiten())) ? 'pointer' : '';
    });
    svg.addEventListener('pointerleave', () => { this.tipVerbergen(); if (this.hover) { this.hover = null; this._hvKey = ''; if (this.fr && !this.playing) this.zeichne(this.fr); } });
    svg.addEventListener('pointerdown', (ev) => {
      const e = this.elementAus(ev.target);
      if (e && e.schieber) { ev.preventDefault(); this.schieberStart(e, ev); return; }
      if (this.opt.drueck && this.opt.drueck(e, ev)) return;
    });
    svg.addEventListener('click', (ev) => {
      const e = this.elementAus(ev.target);
      if (this.opt.klick && this.opt.klick(e, ev)) return;
      if (!e) return;
      this.aktion(e, ev);
    });
    svg.addEventListener('dblclick', (ev) => { const e = this.elementAus(ev.target); if (this.opt.doppelklick) this.opt.doppelklick(e, ev); });
    svg.addEventListener('focusin', (ev) => { const e = this.elementAus(ev.target); if (e && e.tip) { const r = ev.target.getBoundingClientRect(); this.tipZeigen(e, r.right, r.top); } });
    svg.addEventListener('focusout', () => this.tipVerbergen());
    svg.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { const e = this.elementAus(ev.target); if (e && (e.link || e.filt || e.legende != null)) { ev.preventDefault(); this.aktion(e, ev); } } });
  }
  interaktiv() { return (this.g && this.g.interaktion) || {}; }
  aktion(e, ev) {
    const ia = this.interaktiv();
    if (e.legende != null && ia.legende !== false) { this.ctx.aus = Object.assign({}, this.ctx.aus); if (this.ctx.aus[e.legende]) delete this.ctx.aus[e.legende]; else this.ctx.aus[e.legende] = true; this.laden(this.g, { schritt: this.k }); return true; }
    if (e.filt && ia.filter !== false) { const f = this.ctx.filter; this.ctx.filter = f && f.feld === e.filt.feld && f.wert === e.filt.wert ? null : e.filt; this.laden(this.g, { schritt: this.k }); return true; }
    if (e.link && e.link.grafik && this.opt.wechsle) { this.verlauf.push(this.g.id); this.opt.wechsle(e.link.grafik); return true; }
    return false;
  }
  chipsZeigen() {
    const c = this.chips; c.innerHTML = '';
    const add = (txt, fn, titel) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'gs-chip'; b.innerHTML = GS.esc(txt) + ' <span aria-hidden="true">×</span>'; b.title = titel || GS.t('Aufheben'); b.setAttribute('aria-label', titel || GS.t('{t}, aufheben', { t: txt })); b.onclick = fn; c.appendChild(b); };
    if (this.ctx.filter) add(GS.t('Filter: {w}', { w: this.ctx.filter.wert }), () => { this.ctx.filter = null; this.laden(this.g, { schritt: this.k }); });
    Object.keys(this.ctx.aus || {}).forEach((k) => add(GS.t('ausgeblendet: {k}', { k }), () => { delete this.ctx.aus[k]; this.laden(this.g, { schritt: this.k }); }));
    /* nach einem Hänger steht hier ein Platzhalter; gezeichnet wird die Grafik erst auf Wunsch */
    if (this.sz && this.sz.platzhalter === 'gesperrt') {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primaer gs-trotzdem'; b.textContent = GS.t('Trotzdem zeichnen');
      b.onclick = (ev) => { ev.stopPropagation(); const g = this.g; GS.Zeichenschutz.freigeben(GS.folieVon(this.projekt(), g.id) || g); this.laden(g, { morph: false }).then(() => { if (this.opt.freigegeben) this.opt.freigegeben(g); }); };
      this.trotzdem = b; this.flaeche.appendChild(b);
    }
    if (this.verlauf.length && this.opt.wechsle) add(GS.t('Zurück'), () => { const id = this.verlauf.pop(); this.opt.wechsle(id, true); }, GS.t('Zurück zur vorigen Grafik'));
  }
  tipZeigen(e, x, y) {
    const t = e.tip; if (!t) return;
    this.tip.innerHTML = '<strong>' + GS.esc(t.titel) + '</strong>' + (t.zeilen || []).map((z) => '<span>' + GS.esc(z) + '</span>').join('');
    this.tip.hidden = false;
    const r = this.tip.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
    let lx = x + 16, ly = y + 16; if (lx + r.width > vw - 8) lx = x - r.width - 16; if (ly + r.height > vh - 8) ly = y - r.height - 16;
    this.tip.style.left = Math.max(8, lx) + 'px'; this.tip.style.top = Math.max(8, ly) + 'px';
  }
  tipVerbergen() { this.tip.hidden = true; }
  schieberStart(e, ev) {
    const name = e.schieber, svg = this.ansicht.svg, c = this.sz.clips[name]; if (!c) return;
    const box = this.sz.inhalt;
    const mv = (m) => { const pt = this.svgPunkt(m.clientX, m.clientY); this.schieber[name] = GS.clamp((pt[0] - c.x) / box.w, 0, 1); this.zeichne(this.fr); };
    const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); this.ziehen = false; };
    this.ziehen = true; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); mv(ev);
    void svg;
  }
  svgPunkt(cx, cy) { const svg = this.ansicht.svg, p = svg.createSVGPoint(); p.x = cx; p.y = cy; const m = svg.getScreenCTM(); if (!m) return [0, 0]; const q = p.matrixTransform(m.inverse()); return [q.x, q.y]; }
  zerstoeren() { this.pause(); this.ro.disconnect(); this.tip.remove(); }
};

/* ---------------------------------------------------------------- Lesefassung mit Scroll-Steuerung */
GS.Lesefassung = class {
  constructor(host, projekt, ids, opt) {
    this.host = host; this.projekt = projekt; this.opt = opt || {};
    host.classList.add('gs-lese');
    host.innerHTML = '';
    const grafiken = ids.map((id) => projekt.grafiken.find((g) => g.id === id)).filter(Boolean);
    this.abschnitte = [];
    grafiken.forEach((g, gi) => {
      const sec = document.createElement('section'); sec.className = 'gs-lese-abschnitt';
      const bild = document.createElement('div'); bild.className = 'gs-lese-bild';
      const text = document.createElement('div'); text.className = 'gs-lese-text';
      sec.appendChild(text); sec.appendChild(bild); host.appendChild(sec);
      const pl = new GS.Player(bild, { projekt: () => projekt, theme: () => (projekt.meta && projekt.meta.gestaltung) || GS.STANDARD, rand: 8 });
      this.abschnitte.push({ g, pl, text, sec });
    });
  }
  async starten() {
    for (const a of this.abschnitte) {
      await a.pl.laden(a.g, { schritt: 0 });
      const steps = a.pl.sz.steps;
      a.text.innerHTML = '<div class="gs-lese-kopf"><h2>' + GS.esc(a.g.titel || '') + '</h2>' + (a.g.untertitel ? '<p>' + GS.esc(a.g.untertitel) + '</p>' : '') + '</div>' +
        steps.map((s, k) => '<div class="gs-lese-schritt" data-k="' + k + '"><h3>' + GS.esc(s.titel) + '</h3>' + (s.text ? '<p>' + GS.esc(s.text) + '</p>' : '') + '</div>').join('');
      const io = new IntersectionObserver((entries) => { entries.forEach((en) => { if (en.isIntersecting) { const k = +en.target.getAttribute('data-k'); a.text.querySelectorAll('.gs-lese-schritt').forEach((n) => n.classList.toggle('aktiv', n === en.target)); if (k !== a.pl.k) a.pl.zuSchritt(k, k > a.pl.k); } }); }, { rootMargin: '-45% 0px -45% 0px' });
      a.text.querySelectorAll('.gs-lese-schritt').forEach((n) => io.observe(n));
    }
  }
};
