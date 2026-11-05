/* Componentes de interfaz compartidos: LaTeX, editor de matrices, reproductor de pasos, plano cartesiano interactivo. */
(function (global) {
  'use strict';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  function h(tag, attrs = {}, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach((c) => { if (c === null || c === undefined || c === false) return; el.append(c instanceof Node ? c : document.createTextNode(String(c))); });
    return el;
  }

  // ---------------- LaTeX ----------------
  const kopts = (display) => ({ displayMode: !!display, throwOnError: false, strict: false, trust: (c) => c.command === '\\htmlClass' });
  function tex(el, s, display) {
    if (typeof el === 'string') el = $(el);
    if (!el) return;
    if (global.katex) { try { global.katex.render(s, el, kopts(display)); return el; } catch (e) { /* cae abajo */ } }
    el.textContent = s; return el;
  }
  function T(s, display) { const sp = h(display ? 'div' : 'span', { class: display ? 'math-d' : 'math-i' }); tex(sp, s, display); return sp; }
  /* Renderiza \( \) y \[ \] dentro de un elemento */
  function prose(el) {
    if (!global.renderMathInElement) return;
    global.renderMathInElement(el, { delimiters: [{ left: '\\[', right: '\\]', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false, strict: false, trust: (c) => c.command === '\\htmlClass' });
  }

  // ---------------- editor de matrices ----------------
  /* opts: rows, cols, value (strings), aug (barra antes de la última columna), label, min/max, presets [{name, value}], onChange */
  function matrixEditor(host, opts) {
    if (typeof host === 'string') host = $(host);
    const o = Object.assign({ rows: 3, cols: 3, minR: 1, maxR: 8, minC: 1, maxC: 8, label: 'A', aug: false, resizable: true }, opts);
    let R = o.rows, C = o.cols; let vals = o.value ? o.value.map((r) => r.map(String)) : Array.from({ length: R }, () => Array(C).fill('0'));
    const wrap = h('div', { class: 'medit' });
    const bar = h('div', { class: 'medit-bar' });
    const lab = h('span', { class: 'medit-lab' }); tex(lab, o.label + (o.showSize === false ? '' : ''));
    const size = h('span', { class: 'medit-size' });
    const grid = h('div', { class: 'medit-grid' + (o.aug ? ' aug' : '') });
    const err = h('p', { class: 'medit-err', hidden: true });
    bar.append(lab, size);
    if (o.resizable) {
      const mk = (txt, title, fn) => h('button', { class: 'chip', type: 'button', title, onclick: fn }, txt);
      bar.append(h('span', { class: 'medit-ctl' }, 'filas', mk('−', 'Quitar fila', () => resize(R - 1, C)), mk('+', 'Agregar fila', () => resize(R + 1, C))),
        h('span', { class: 'medit-ctl' }, 'columnas', mk('−', 'Quitar columna', () => resize(R, C - 1)), mk('+', 'Agregar columna', () => resize(R, C + 1))));
    }
    if (o.presets && o.presets.length) {
      const sel = h('select', { class: 'medit-preset', 'aria-label': 'Ejemplos' }, h('option', { value: '' }, 'Ejemplos…'), ...o.presets.map((p, i) => h('option', { value: i }, p.name)));
      sel.addEventListener('change', () => { if (sel.value === '') return; const p = o.presets[+sel.value]; set(p.value); sel.value = ''; if (p.onPick) p.onPick(); });
      bar.append(sel);
    }
    bar.append(h('button', { class: 'chip', type: 'button', title: 'Llenar con enteros aleatorios', onclick: () => { set(vals.map((r) => r.map(() => String(Math.floor(Math.random() * 11) - 5)))); } }, 'Aleatoria'));
    wrap.append(bar, grid, err); host.append(wrap);
    let timer = null;
    function build() {
      grid.replaceChildren(); grid.style.gridTemplateColumns = `repeat(${C}, minmax(3.2em, 4.6em))`;
      size.textContent = `${R}×${C}`;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
        const inp = h('input', { type: 'text', inputmode: 'text', value: vals[i][j], 'aria-label': `${o.label} fila ${i + 1} columna ${j + 1}`, class: o.aug && j === C - 1 ? 'augc' : '' });
        inp.addEventListener('input', () => { vals[i][j] = inp.value; inp.classList.remove('bad'); clearTimeout(timer); timer = setTimeout(() => o.onChange && o.onChange(), 250); });
        inp.addEventListener('focus', () => inp.select());
        inp.addEventListener('keydown', (e) => {
          const idx = i * C + j; let t = null;
          if (e.key === 'Enter' || (e.key === 'ArrowDown' && !e.shiftKey)) t = idx + C; else if (e.key === 'ArrowUp') t = idx - C;
          else if (e.key === 'ArrowRight' && inp.selectionStart === inp.value.length) t = idx + 1; else if (e.key === 'ArrowLeft' && inp.selectionStart === 0) t = idx - 1;
          if (t !== null && grid.children[t]) { e.preventDefault(); grid.children[t].focus(); }
        });
        grid.append(inp);
      }
    }
    function resize(r, c) {
      r = Math.max(o.minR, Math.min(o.maxR, r)); c = Math.max(o.minC, Math.min(o.maxC, c));
      vals = Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => (vals[i] && vals[i][j] !== undefined ? vals[i][j] : '0')));
      R = r; C = c; build(); o.onChange && o.onChange();
    }
    function set(v) { R = v.length; C = v[0].length; vals = v.map((r) => r.map(String)); build(); o.onChange && o.onChange(); }
    function get() {
      err.hidden = true; const out = []; let bad = null;
      for (let i = 0; i < R; i++) { const row = []; for (let j = 0; j < C; j++) { try { row.push(Fr.parse(vals[i][j])); } catch (e) { row.push(Fr.ZERO); grid.children[i * C + j].classList.add('bad'); if (!bad) bad = `Fila ${i + 1}, columna ${j + 1}: ${e.message}. Usa enteros, fracciones (3/4) o decimales (0.5).`; } } out.push(row); }
      if (bad) { err.textContent = bad; err.hidden = false; throw new Error(bad); }
      return out;
    }
    build();
    return { get, set, resize, el: wrap, get rows() { return R; }, get cols() { return C; }, strings: () => vals.map((r) => r.slice()) };
  }

  // ---------------- reproductor de pasos ----------------
  /* steps: [{title (tex), note (texto), body (Node | función que devuelve Node)}] */
  function stepper(host, steps, opts = {}) {
    if (typeof host === 'string') host = $(host);
    host.replaceChildren();
    if (!steps.length) { host.append(h('p', { class: 'muted' }, opts.empty || 'No hace falta ningún paso.')); return; }
    let k = opts.start ?? steps.length - 1; let all = !!opts.all;
    const nav = h('div', { class: 'step-nav' });
    const prev = h('button', { class: 'chip', type: 'button', 'aria-label': 'Paso anterior' }, '←');
    const next = h('button', { class: 'chip', type: 'button', 'aria-label': 'Paso siguiente' }, '→');
    const first = h('button', { class: 'chip', type: 'button' }, 'Inicio');
    const lab = h('span', { class: 'step-lab' });
    const range = h('input', { type: 'range', min: 0, max: steps.length - 1, value: k, 'aria-label': 'Paso' });
    const tog = h('button', { class: 'chip', type: 'button' });
    nav.append(first, prev, range, next, lab, tog);
    const view = h('div', { class: 'step-view' });
    host.append(nav, view);
    function card(s, i) {
      const c = h('div', { class: 'step' + (i === k && !all ? ' cur' : '') });
      const head = h('div', { class: 'step-head' }, h('span', { class: 'step-num' }, String(i + 1)));
      if (s.title) head.append(T(s.title));
      if (s.tag) head.append(h('span', { class: 'tag' }, s.tag));
      c.append(head);
      if (s.note) c.append(h('p', { class: 'step-note' }, s.note));
      const b = typeof s.body === 'function' ? s.body() : s.body; if (b) c.append(h('div', { class: 'step-body' }, b));
      return c;
    }
    function render() {
      view.replaceChildren(); range.value = k; lab.textContent = all ? `${steps.length} pasos` : `Paso ${k + 1} de ${steps.length}`;
      tog.textContent = all ? 'Uno por uno' : 'Ver todos'; prev.disabled = all || k === 0; next.disabled = all || k === steps.length - 1; range.disabled = all; first.disabled = all || k === 0;
      if (all) steps.forEach((s, i) => view.append(card(s, i))); else view.append(card(steps[k], k));
    }
    prev.onclick = () => { k = Math.max(0, k - 1); render(); }; next.onclick = () => { k = Math.min(steps.length - 1, k + 1); render(); };
    first.onclick = () => { k = 0; render(); }; range.oninput = () => { k = +range.value; render(); }; tog.onclick = () => { all = !all; render(); };
    render();
  }

  // ---------------- colores del tema ----------------
  function cssv(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  const palette = () => ({ bg: cssv('--panel'), ink: cssv('--ink'), muted: cssv('--muted'), grid: cssv('--grid'), grid2: cssv('--grid-2'), axis: cssv('--axis'),
    a: cssv('--c1'), b: cssv('--c2'), c: cssv('--c3'), d: cssv('--c4'), e: cssv('--c5'), soft: cssv('--soft') });

  // ---------------- plano cartesiano interactivo ----------------
  class Plane {
    constructor(canvas, o = {}) {
      this.cv = typeof canvas === 'string' ? $(canvas) : canvas; this.ctx = this.cv.getContext('2d');
      this.view = { cx: o.cx ?? 0, cy: o.cy ?? 0, span: o.span ?? 10 }; // span: ancho mínimo visible en unidades
      this.handles = []; this.drawFn = null; this.drag = null; this.onDrag = null; this.snap = o.snap ?? 0; this.onClick = null; this.hover = null; this.onHover = null;
      this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.cv);
      const pos = (e) => { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      this.cv.addEventListener('pointerdown', (e) => {
        const [px, py] = pos(e); const hnd = this.pick(px, py); this.cv.setPointerCapture(e.pointerId);
        if (hnd) { this.drag = { h: hnd }; } else { this.drag = { pan: true, px, py, cx: this.view.cx, cy: this.view.cy, moved: false }; }
      });
      this.cv.addEventListener('pointermove', (e) => {
        const [px, py] = pos(e);
        if (!this.drag) { const hnd = this.pick(px, py); this.cv.style.cursor = hnd ? 'grab' : 'crosshair'; this.hover = [this.wx(px), this.wy(py)]; if (this.onHover) { this.onHover(this.hover); this.draw(); } return; }
        if (this.drag.h) { let x = this.wx(px), y = this.wy(py); if (this.snap) { x = Math.round(x / this.snap) * this.snap; y = Math.round(y / this.snap) * this.snap; } this.drag.h.set(x, y); this.onDrag && this.onDrag(this.drag.h); this.draw(); this.cv.style.cursor = 'grabbing'; }
        else if (this.drag.pan) { const d = Math.hypot(px - this.drag.px, py - this.drag.py); if (d > 3) this.drag.moved = true; if (this.drag.moved && this.panEnabled !== false) { this.view.cx = this.drag.cx - (px - this.drag.px) / this.s; this.view.cy = this.drag.cy + (py - this.drag.py) / this.s; this.draw(); } }
      });
      const up = (e) => { if (this.drag && this.drag.pan && !this.drag.moved && this.onClick) { const [px, py] = pos(e); this.onClick([this.wx(px), this.wy(py)], e); this.draw(); } this.drag = null; };
      this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', () => { this.drag = null; });
      this.cv.addEventListener('pointerleave', () => { this.hover = null; if (this.onHover) { this.onHover(null); this.draw(); } });
      this.cv.addEventListener('wheel', (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); this.zoom(Math.pow(1.0025, e.deltaY)); }, { passive: false });
      new MutationObserver(() => this.draw()).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.draw());
    }
    zoom(f) { this.view.span = Math.min(400, Math.max(0.5, this.view.span * f)); this.draw(); }
    resize() { const r = this.cv.getBoundingClientRect(); this.dpr = devicePixelRatio || 1; this.W = r.width; this.H = r.height; this.cv.width = Math.round(this.W * this.dpr); this.cv.height = Math.round(this.H * this.dpr); this.draw(); }
    get s() { return Math.min(this.W, this.H) / this.view.span; }
    X(x) { return this.W / 2 + (x - this.view.cx) * this.s; }
    Y(y) { return this.H / 2 - (y - this.view.cy) * this.s; }
    wx(px) { return this.view.cx + (px - this.W / 2) / this.s; }
    wy(py) { return this.view.cy - (py - this.H / 2) / this.s; }
    get bounds() { return { x0: this.wx(0), x1: this.wx(this.W), y0: this.wy(this.H), y1: this.wy(0) }; }
    pick(px, py) { let best = null, bd = 16; this.handles.forEach((hd) => { if (hd.hidden && hd.hidden()) return; const [x, y] = hd.get(); const d = Math.hypot(this.X(x) - px, this.Y(y) - py); if (d < bd) { bd = d; best = hd; } }); return best; }
    addHandle(hd) { this.handles.push(hd); return hd; }
    draw() {
      if (!this.W) return; const c = this.ctx; const P = (this.P = palette());
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.fillStyle = P.bg; c.fillRect(0, 0, this.W, this.H);
      if (this.gridFn) this.gridFn(c, this); else this.grid();
      this.drawFn && this.drawFn(c, this);
      this.handles.forEach((hd) => { if (hd.hidden && hd.hidden()) return; const [x, y] = hd.get(); c.beginPath(); c.arc(this.X(x), this.Y(y), hd.r || 6, 0, 2 * Math.PI); c.fillStyle = P.bg; c.fill(); c.lineWidth = 2.5; c.strokeStyle = hd.color ? hd.color(P) : P.ink; c.stroke(); });
    }
    step() { const raw = this.view.span / 10; const m = 10 ** Math.floor(Math.log10(raw)); const n = raw / m; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * m; }
    grid() {
      const c = this.ctx, P = this.P, { x0, x1, y0, y1 } = this.bounds, st = this.step();
      c.lineWidth = 1; c.strokeStyle = P.grid; c.beginPath();
      for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) { const p = Math.round(this.X(x)) + 0.5; c.moveTo(p, 0); c.lineTo(p, this.H); }
      for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) { const p = Math.round(this.Y(y)) + 0.5; c.moveTo(0, p); c.lineTo(this.W, p); }
      c.stroke(); c.strokeStyle = P.axis; c.lineWidth = 1.3; c.beginPath();
      c.moveTo(0, Math.round(this.Y(0)) + 0.5); c.lineTo(this.W, Math.round(this.Y(0)) + 0.5); c.moveTo(Math.round(this.X(0)) + 0.5, 0); c.lineTo(Math.round(this.X(0)) + 0.5, this.H); c.stroke();
      c.fillStyle = P.muted; c.font = '11px "IBM Plex Mono", ui-monospace, monospace'; c.textAlign = 'center'; c.textBaseline = 'top';
      const ly = Math.min(Math.max(this.Y(0) + 4, 4), this.H - 14);
      for (let x = Math.ceil(x0 / st) * st; x <= x1; x += st) if (Math.abs(x) > st / 2) c.fillText(fmtTick(x), this.X(x), ly);
      c.textAlign = 'right'; c.textBaseline = 'middle'; const lx = Math.min(Math.max(this.X(0) - 4, 26), this.W - 4);
      for (let y = Math.ceil(y0 / st) * st; y <= y1; y += st) if (Math.abs(y) > st / 2) c.fillText(fmtTick(y), lx, this.Y(y));
    }
    /* Rejilla deformada por una matriz 2×2 (columnas b1, b2) */
    gridOf(b1, b2, color, range = 10, width = 1) {
      const c = this.ctx; c.save(); c.strokeStyle = color; c.lineWidth = width; c.beginPath();
      for (let k = -range; k <= range; k++) {
        c.moveTo(this.X(k * b1[0] - range * b2[0]), this.Y(k * b1[1] - range * b2[1])); c.lineTo(this.X(k * b1[0] + range * b2[0]), this.Y(k * b1[1] + range * b2[1]));
        c.moveTo(this.X(k * b2[0] - range * b1[0]), this.Y(k * b2[1] - range * b1[1])); c.lineTo(this.X(k * b2[0] + range * b1[0]), this.Y(k * b2[1] + range * b1[1]));
      }
      c.stroke(); c.restore();
    }
    arrow(from, to, color, label, o = {}) {
      const c = this.ctx; const x0 = this.X(from[0]), y0 = this.Y(from[1]), x1 = this.X(to[0]), y1 = this.Y(to[1]);
      const len = Math.hypot(x1 - x0, y1 - y0); c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = o.width || 2.5; c.lineCap = 'round';
      if (o.dash) c.setLineDash(o.dash);
      if (len > 1) { const ux = (x1 - x0) / len, uy = (y1 - y0) / len; const hl = Math.min(12, len * 0.4);
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - ux * hl * 0.7, y1 - uy * hl * 0.7); c.stroke(); c.setLineDash([]);
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - ux * hl - uy * hl * 0.45, y1 - uy * hl + ux * hl * 0.45); c.lineTo(x1 - ux * hl + uy * hl * 0.45, y1 - uy * hl - ux * hl * 0.45); c.closePath(); c.fill(); }
      if (label) this.label(label, to, color, o.labelOffset);
      c.restore();
    }
    label(text, at, color, off = [8, -8]) {
      const c = this.ctx; c.save(); c.font = '600 13px "IBM Plex Sans", system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
      const x = this.X(at[0]) + off[0], y = this.Y(at[1]) + off[1]; const w = c.measureText(text).width;
      c.fillStyle = this.P.bg; c.globalAlpha = 0.85; c.fillRect(x - 3, y - 9, w + 6, 18); c.globalAlpha = 1; c.fillStyle = color; c.fillText(text, x, y); c.restore();
    }
    point(p, color, r = 4) { const c = this.ctx; c.beginPath(); c.arc(this.X(p[0]), this.Y(p[1]), r, 0, 2 * Math.PI); c.fillStyle = color; c.fill(); }
    poly(pts, fill, stroke, width = 2, close = true) {
      const c = this.ctx; if (!pts.length) return; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(this.X(p[0]), this.Y(p[1])) : c.moveTo(this.X(p[0]), this.Y(p[1])))); if (close) c.closePath();
      if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
    }
    /* Recta infinita en dirección d que pasa por p */
    line(p, d, color, width = 1.5, dash) {
      const n = Math.hypot(d[0], d[1]); if (n < 1e-12) return; const L = this.view.span * 4 / n; const c = this.ctx; c.save(); c.strokeStyle = color; c.lineWidth = width; if (dash) c.setLineDash(dash);
      c.beginPath(); c.moveTo(this.X(p[0] - d[0] * L), this.Y(p[1] - d[1] * L)); c.lineTo(this.X(p[0] + d[0] * L), this.Y(p[1] + d[1] * L)); c.stroke(); c.restore();
    }
    curve(fn, color, width = 2) { const c = this.ctx; c.save(); c.strokeStyle = color; c.lineWidth = width; c.beginPath(); let pen = false; for (let px = 0; px <= this.W; px++) { const y = fn(this.wx(px)); if (!isFinite(y)) { pen = false; continue; } const py = this.Y(y); if (!pen) { c.moveTo(px, py); pen = true; } else c.lineTo(px, py); } c.stroke(); c.restore(); }
  }
  function fmtTick(v) { const s = Math.abs(v) < 1e-9 ? '0' : String(parseFloat(v.toPrecision(6))); return s.replace('-', '−'); }
  const alpha = (hex, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); if (!m) return hex; const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const fmt = (x, d = 4) => (Math.abs(x) < 1e-12 ? '0' : String(parseFloat(x.toFixed(d)))).replace('-', '−');

  /* Controles numéricos con deslizador y caja de texto sincronizados */
  function slider(host, o) {
    if (typeof host === 'string') host = $(host);
    const id = 'sl-' + Math.random().toString(36).slice(2, 8);
    const lab = h('label', { for: id, class: 'sl-lab' }); if (o.tex) tex(lab, o.tex); else lab.textContent = o.label;
    const rng = h('input', { type: 'range', id, min: o.min, max: o.max, step: o.step, value: o.value });
    const box = h('input', { type: 'text', class: 'sl-box', value: o.value, 'aria-label': o.label || o.tex });
    const wrap = h('div', { class: 'sl' }, lab, rng, box); host.append(wrap);
    const set = (v, fire = true) => { rng.value = v; box.value = v; if (fire) o.onInput && o.onInput(+v); };
    rng.addEventListener('input', () => { box.value = rng.value; o.onInput && o.onInput(+rng.value); });
    box.addEventListener('change', () => { let v; try { v = Fr.parse(box.value).toNumber(); } catch (e) { box.value = rng.value; return; } set(v); });
    return { get value() { return +rng.value; }, set, el: wrap };
  }

  // ---------------- página ----------------
  const CHAPTERS = [
    ['cap1', '1', 'Ecuaciones lineales'], ['cap2', '2', 'Álgebra de matrices'], ['cap3', '3', 'Determinantes'], ['cap4', '4', 'Espacios vectoriales'],
    ['cap5', '5', 'Valores propios'], ['cap6', '6', 'Ortogonalidad'], ['cap7', '7', 'Simétricas y SVD'], ['cap8', '8', 'Geometría'],
  ];
  function chrome() {
    const page = document.body.dataset.page || '';
    const inSub = location.pathname.includes('/capitulos/');
    const base = inSub ? '../' : '';
    const nav = h('nav', { class: 'topnav', 'aria-label': 'Capítulos' },
      h('a', { class: 'brand', href: base + 'index.html' }, h('span', { class: 'brand-mark' }, 'A'), h('span', {}, 'Álgebra lineal')),
      h('div', { class: 'chap-links' }, ...CHAPTERS.map(([id, n, name]) => h('a', { href: base + 'capitulos/' + id + '.html', class: page === id ? 'cur' : '', title: name }, h('b', {}, n), h('span', {}, name)))),
      h('button', { class: 'theme', type: 'button', 'aria-label': 'Cambiar tema', onclick: () => {
        const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        const nx = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = nx; try { localStorage.setItem('al-theme', nx); } catch (e) {}
      } }, '◐'));
    document.body.prepend(nav);
    // índice lateral de herramientas
    const toc = $('#toc');
    if (toc) { $$('section.tool').forEach((s) => { const t = $('h2', s); const sec = $('.secref', s); toc.append(h('a', { href: '#' + s.id }, sec ? h('small', {}, sec.textContent) : '', t.textContent)); }); }
    prose(document.body);
  }
  try { const t = localStorage.getItem('al-theme'); if (t) document.documentElement.dataset.theme = t; } catch (e) {}

  /* Ejecuta fn y muestra un error amable dentro de out si algo falla */
  function guard(out, fn) {
    try { return fn(); } catch (e) { if (out) { out.replaceChildren(h('p', { class: 'err' }, e.message || String(e))); } return null; }
  }

  global.UI = { $, $$, h, tex, T, prose, matrixEditor, stepper, Plane, slider, palette, alpha, fmt, chrome, guard, CHAPTERS };
})(window);
