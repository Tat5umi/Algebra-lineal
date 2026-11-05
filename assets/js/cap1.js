/* Capítulo 1: reducción por filas, Gen, independencia, transformaciones, balanceo químico */
window.addEventListener('DOMContentLoaded', () => {
  const { $, h, tex, T, matrixEditor, stepper, Plane, slider, alpha, fmt, guard } = UI;
  const { F, texM, texV, rrefSteps, solveAug, paramTex, generalTex, applyOp, opTex, nullBasis, fTex } = LA;

  // ======================= Reducción por filas =======================
  const isEchelon = (M) => { let last = -1, zeroSeen = false; for (const r of M) { const j = r.findIndex((v) => !v.isZero()); if (j < 0) { zeroSeen = true; continue; } if (zeroSeen || j <= last) return false; last = j; } return true; };
  const isRREF = (M) => { if (!isEchelon(M)) return false; for (let i = 0; i < M.length; i++) { const j = M[i].findIndex((v) => !v.isZero()); if (j < 0) continue; if (!M[i][j].isOne()) return false; for (let k = 0; k < M.length; k++) if (k !== i && !M[k][j].isZero()) return false; } return true; };
  const presetsR = [
    { name: 'Ej. 1.1: solución única', value: [[1, -2, 1, 0], [0, 2, -8, 8], [5, 0, -5, 10]] },
    { name: 'Ej. 1.1: sistema inconsistente', value: [[0, 1, -4, 8], [2, -3, 2, 1], [4, -8, 12, 1]] },
    { name: 'Ej. 1.2: con variables libres', value: [[0, 3, -6, 6, 4, -5], [3, -7, 8, -5, 8, 9], [3, -9, 12, -9, 6, 15]] },
    { name: 'Sistema homogéneo (1.5)', value: [[3, 5, -4, 0], [-3, -2, 4, 0], [6, 1, -8, 0]] },
    { name: 'Con fracciones', value: [['1/2', '1/3', '1'], ['1/4', '-1', '2/3']] },
  ];
  let mode = 'auto', man = null;
  const edR = matrixEditor('#r-ed', { label: '[A\\;\\mathbf{b}]', rows: 3, cols: 4, value: presetsR[0].value, aug: true, presets: presetsR, onChange: () => runR() });
  $('#r-aug').addEventListener('change', () => runR());
  $('#r-auto').onclick = () => { mode = 'auto'; $('#r-auto').setAttribute('aria-pressed', 'true'); $('#r-man').setAttribute('aria-pressed', 'false'); runR(); };
  $('#r-man').onclick = () => { mode = 'man'; $('#r-man').setAttribute('aria-pressed', 'true'); $('#r-auto').setAttribute('aria-pressed', 'false'); runR(); };
  function summary(M, aug) {
    const box = $('#r-sum'); box.replaceChildren();
    const res = rrefSteps(M); const n = M[0].length;
    const pc = res.pivots.map((p) => p[1] + 1);
    box.append(h('div', { class: 'lbl' }, 'Resumen'), h('div', {}, 'Columnas pivote: ', h('b', {}, pc.join(', ') || 'ninguna'), ` · rango ${res.rank}`));
    if (!aug) { box.append(h('div', { class: 'mathbox' }, T('\\text{Forma escalonada reducida: }' + texM(res.R, { pivots: res.pivots })))); return; }
    const s = solveAug(M);
    if (!s.consistent) { box.append(h('div', { class: 'verdict' }, h('span', { class: 'badge bad' }, 'Inconsistente'), ' La última columna es columna pivote: aparece una fila ', T('[\\,0\\ \\cdots\\ 0\\ \\ b\\,]'), ' con ', T('b\\neq0'), '.')); return; }
    box.append(h('div', { class: 'verdict' }, h('span', { class: 'badge ok' }, 'Consistente'), ' ', s.unique ? 'Solución única.' : `Infinitas soluciones: ${s.free.length} variable${s.free.length > 1 ? 's' : ''} libre${s.free.length > 1 ? 's' : ''}.`));
    box.append(h('div', { class: 'mathbox' }, T(`\\begin{aligned}${generalTex(s).join('\\\\')}\\end{aligned}`, true)));
    box.append(h('div', { class: 'lbl' }, 'Forma vectorial paramétrica'), h('div', { class: 'mathbox' }, T(paramTex(s), true)));
  }
  function runR() {
    const M = guard($('#r-sum'), () => edR.get()); if (!M) return;
    const aug = $('#r-aug').checked; const augCols = aug ? M[0].length - 1 : undefined;
    summary(M, aug);
    $('#r-autobox').hidden = mode !== 'auto'; $('#r-manbox').hidden = mode !== 'man';
    if (mode === 'auto') {
      const res = rrefSteps(M); const piv = res.pivots;
      const steps = [{ title: '\\text{Matriz inicial}', body: () => T(texM(M, { aug: augCols }), true) }];
      res.steps.forEach((s, i) => steps.push({ title: s.tex, tag: s.phase === 'progresiva' ? 'fase progresiva' : 'fase regresiva', note: s.note + (i === res.echelonAt - 1 ? ' Ya está en forma escalonada.' : ''), body: () => T(texM(s.M, { aug: augCols, pivots: piv, hlRows: [s.i] }), true) }));
      steps.push({ title: '\\text{Forma escalonada reducida}', note: 'Los pivotes aparecen resaltados.', body: () => T(texM(res.R, { aug: augCols, pivots: piv }), true) });
      stepper('#r-steps', steps, { start: 0 });
    } else { man = { M0: M, cur: M, hist: [], aug: augCols }; renderMan(); }
  }
  function renderMan() {
    const m = man.cur.length; const opt = (sel) => { const v = sel.value; sel.replaceChildren(...Array.from({ length: m }, (_, i) => h('option', { value: i }, 'F' + (i + 1)))); if (v && +v < m) sel.value = v; };
    opt($('#r-i')); opt($('#r-j')); if ($('#r-j').value === $('#r-i').value && m > 1) $('#r-j').value = String((+$('#r-i').value + 1) % m);
    const ty = $('#r-op').value; $('#r-jl').hidden = ty === 'scale'; $('#r-kl').hidden = ty === 'swap';
    tex($('#r-cur'), texM(man.cur, { aug: man.aug }), true);
    const st = $('#r-state'); st.replaceChildren(
      h('span', { class: 'badge ' + (isEchelon(man.cur) ? 'ok' : '') }, isEchelon(man.cur) ? '✓ Forma escalonada' : 'Aún no escalonada'),
      h('span', { class: 'badge ' + (isRREF(man.cur) ? 'ok' : '') }, isRREF(man.cur) ? '✓ Forma escalonada reducida' : 'Aún no reducida'));
    const hist = $('#r-hist'); hist.replaceChildren();
    if (man.hist.length) hist.append(h('div', { class: 'lbl' }, 'Operaciones aplicadas'), h('div', { class: 'row' }, ...man.hist.map((s, i) => h('span', { class: 'chip' }, `${i + 1}. `, T(s.tex)))));
  }
  $('#r-op').addEventListener('change', renderMan);
  $('#r-apply').onclick = () => {
    const err = $('#r-merr'); err.hidden = true;
    try {
      const type = $('#r-op').value, i = +$('#r-i').value, j = +$('#r-j').value; const s = { type, i, j };
      if (type !== 'swap') { s.k = Fr.parse($('#r-k').value); if (type === 'scale' && s.k.isZero()) throw new Error('El escalamiento debe usar k ≠ 0.'); }
      if (type !== 'scale' && i === j) throw new Error('Elige dos filas distintas.');
      s.tex = opTex[type](s); man.hist.push(Object.assign({ prev: man.cur }, s)); man.cur = applyOp(man.cur, s); renderMan();
    } catch (e) { err.textContent = e.message; err.hidden = false; }
  };
  $('#r-undo').onclick = () => { const s = man.hist.pop(); if (s) { man.cur = s.prev; renderMan(); } };
  $('#r-restart').onclick = () => { man.cur = man.M0; man.hist = []; renderMan(); };
  runR();

  // ======================= Gen{v1, v2} =======================
  const G = { v1: [2, 1], v2: [-1, 2], b: [3, 4], x1: 1, x2: 1 };
  const pg = new Plane('#g-cv', { span: 12, snap: 0.5 });
  const s1 = slider('#g-sl', { tex: 'x_1', min: -4, max: 4, step: 0.05, value: 1, onInput: (v) => { G.x1 = v; updG(); } });
  const s2 = slider('#g-sl', { tex: 'x_2', min: -4, max: 4, step: 0.05, value: 1, onInput: (v) => { G.x2 = v; updG(); } });
  ['v1', 'v2', 'b'].forEach((k, i) => pg.addHandle({ get: () => G[k], set: (x, y) => { G[k] = [x, y]; }, color: (P) => [P.a, P.b, P.c][i] }));
  pg.onDrag = () => updG();
  pg.drawFn = (c, p) => {
    const P = p.P; const { v1, v2, b, x1, x2 } = G;
    p.gridOf(v1, v2, alpha(P.a, 0.18), 12);
    const det = v1[0] * v2[1] - v1[1] * v2[0];
    if (Math.abs(det) < 1e-9) p.line([0, 0], Math.hypot(...v1) > 1e-9 ? v1 : v2, alpha(P.a, 0.6), 3);
    const a = [x1 * v1[0], x1 * v1[1]], s = [a[0] + x2 * v2[0], a[1] + x2 * v2[1]];
    p.arrow([0, 0], v1, P.a, 'v₁'); p.arrow([0, 0], v2, P.b, 'v₂');
    p.arrow([0, 0], a, alpha(P.a, 0.55), null, { width: 2, dash: [5, 4] }); p.arrow(a, s, alpha(P.b, 0.55), null, { width: 2, dash: [5, 4] });
    p.arrow([0, 0], s, P.d, 'x₁v₁ + x₂v₂', { labelOffset: [8, 12] }); p.arrow([0, 0], b, P.c, 'b');
  };
  function updG() {
    pg.draw(); const out = $('#g-out'); out.replaceChildren();
    const fv = (v) => v.map((x) => F(x));
    const v1 = fv(G.v1), v2 = fv(G.v2), b = fv(G.b);
    const comb = [G.x1 * G.v1[0] + G.x2 * G.v2[0], G.x1 * G.v1[1] + G.x2 * G.v2[1]];
    out.append(h('div', { class: 'mathbox' }, T(`${fmt(G.x1, 2)}${texV(v1)} + ${fmt(G.x2, 2)}${texV(v2)} = \\begin{bmatrix}${fmt(comb[0], 2)}\\\\${fmt(comb[1], 2)}\\end{bmatrix}`, true)));
    const s = solveAug([[v1[0], v2[0], b[0]], [v1[1], v2[1], b[1]]]);
    const Atex = texM([[v1[0], v2[0]], [v1[1], v2[1]]]);
    out.append(h('div', { class: 'lbl' }, '¿Está b en Gen{v₁, v₂}?'));
    if (!s.consistent) out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge bad' }, 'No'), ' v₁ y v₂ son colineales y b no está en la recta que generan.'));
    else if (s.unique) out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge ok' }, 'Sí'), ' Solución única de ', T('A\\mathbf{x}=\\mathbf{b}'), ':'), h('div', { class: 'mathbox' }, T(`${Atex}\\mathbf{x}=${texV(b)}\\;\\Rightarrow\\; x_1=${fTex(s.part[0])},\\ x_2=${fTex(s.part[1])}`, true)));
    else out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge ok' }, 'Sí'), ' Pero v₁ y v₂ son colineales: hay infinitas maneras de escribir b.'));
    G.sol = s;
  }
  $('#g-solve').onclick = () => { const s = G.sol; if (s && s.consistent) { const x = s.part.map((v) => v.toNumber()); G.x1 = x[0]; G.x2 = x[1]; s1.set(+x[0].toFixed(3), false); s2.set(+x[1].toFixed(3), false); updG(); } };
  updG();

  // ======================= Independencia =======================
  const edI = matrixEditor('#i-ed', { label: '[\\mathbf{v}_1\\ \\cdots\\ \\mathbf{v}_p]', rows: 3, cols: 3, value: [[1, 4, 2], [2, 5, 1], [3, 6, 0]],
    presets: [{ name: 'Ej. 1.7: dependientes', value: [[1, 4, 2], [2, 5, 1], [3, 6, 0]] }, { name: 'Independientes', value: [[1, 0, 2], [0, 1, 1], [1, 1, 4]] }, { name: 'Más vectores que entradas', value: [[2, 4, -2, 1], [1, -1, 3, 5]] }, { name: 'Contiene el vector cero', value: [[1, 0, 3], [2, 0, 1], [4, 0, 2]] }],
    onChange: () => runI() });
  function runI() {
    const out = $('#i-out'); const A = guard(out, () => edI.get()); if (!A) return; out.replaceChildren();
    const [m, p] = [A.length, A[0].length]; const res = rrefSteps(A); const nb = nullBasis(A);
    out.append(h('div', { class: 'mathbox' }, T(`${texM(A.map((r) => r.concat([Fr.ZERO])), { aug: p })} \\sim ${texM(res.R.map((r) => r.concat([Fr.ZERO])), { aug: p, pivots: res.pivots })}`, true)));
    if (!nb.length) { out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge ok' }, 'Linealmente independiente'), ` Las ${p} columnas son columnas pivote: solo existe la solución trivial.`)); return; }
    const c = nb[0]; let L = 1n; c.forEach((x) => { const g = (a, b) => (b ? g(b, a % b) : a); L = (L * x.d) / g(L, x.d); }); const ci = c.map((x) => x.mul(new Fr(L)));
    const terms = ci.map((x, i) => (x.isZero() ? null : `${x.sign() < 0 ? '-' : '+'}${x.abs().isOne() ? '' : x.abs().tex()}\\mathbf{v}_{${i + 1}}`)).filter(Boolean).join('').replace(/^\+/, '');
    const why = p > m ? ` Hay más vectores (${p}) que entradas (${m}): teorema 8.` : A[0].some((_, j) => A.every((r) => r[j].isZero())) ? ' Uno de los vectores es el vector cero: teorema 9.' : '';
    out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge bad' }, 'Linealmente dependiente'), ` Hay ${nb.length} variable${nb.length > 1 ? 's' : ''} libre${nb.length > 1 ? 's' : ''}.${why}`),
      h('div', { class: 'lbl' }, 'Una relación de dependencia lineal'), h('div', { class: 'mathbox' }, T(terms + ' = \\mathbf{0}', true)));
  }
  runI();

  // ======================= Transformaciones del plano =======================
  const Tr = { A: [[1, 0.5], [0, 1]], t: 1, x: [1.5, 1] };
  const presetsT = [
    ['Corte horizontal (k = 1/2)', [[1, 0.5], [0, 1]]], ['Rotación', null], ['Reflexión sobre el eje x₁', [[1, 0], [0, -1]]], ['Reflexión sobre el eje x₂', [[-1, 0], [0, 1]]],
    ['Reflexión sobre x₂ = x₁', [[0, 1], [1, 0]]], ['Reflexión sobre x₂ = −x₁', [[0, -1], [-1, 0]]], ['Reflexión en el origen', [[-1, 0], [0, -1]]],
    ['Contracción horizontal (k = 1/2)', [[0.5, 0], [0, 1]]], ['Expansión vertical (k = 2)', [[1, 0], [0, 2]]], ['Corte vertical (k = 1)', [[1, 0], [1, 1]]],
    ['Proyección sobre el eje x₁', [[1, 0], [0, 0]]], ['Proyección sobre el eje x₂', [[0, 0], [0, 1]]], ['Matriz singular (columnas colineales)', [[1, 2], [0.5, 1]]],
  ];
  const tsel = $('#t-preset'); tsel.append(...presetsT.map(([n], i) => h('option', { value: i }, n)));
  let phi = 30; const rotSl = slider('#t-sl', { tex: '\\varphi\\ (^{\\circ})', min: -180, max: 180, step: 1, value: 30, onInput: (v) => { phi = v; if (presetsT[+tsel.value][1] === null) setRot(); } }); rotSl.el.hidden = true;
  const tSl = slider('#t-sl', { tex: 't', min: 0, max: 1, step: 0.01, value: 1, onInput: (v) => { Tr.t = v; pt.draw(); } });
  const edT = matrixEditor('#t-ed', { label: 'A', rows: 2, cols: 2, value: Tr.A, resizable: false, onChange: () => { try { Tr.A = LA.toNums(edT.get()); } catch (e) { return; } updT(); } });
  function setRot() { const r = phi * Math.PI / 180; const c = +Math.cos(r).toFixed(4), s = +Math.sin(r).toFixed(4); edT.set([[c, -s], [s, c]]); }
  tsel.addEventListener('change', () => { const A = presetsT[+tsel.value][1]; rotSl.el.hidden = A !== null; if (A) edT.set(A); else setRot(); });
  const pt = new Plane('#t-cv', { span: 7, snap: 0.25 });
  pt.addHandle({ get: () => Tr.x, set: (x, y) => { Tr.x = [x, y]; }, color: (P) => P.c });
  pt.onDrag = () => updT(false);
  const shapeF = [[0, 0], [0.4, 0], [0.4, 0.9], [1.1, 0.9], [1.1, 1.25], [0.4, 1.25], [0.4, 1.65], [1.3, 1.65], [1.3, 2], [0, 2]];
  const cur = () => { const t = Tr.t, A = Tr.A; return [[1 + t * (A[0][0] - 1), t * A[0][1]], [t * A[1][0], 1 + t * (A[1][1] - 1)]]; };
  const ap = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
  pt.drawFn = (c, p) => {
    const P = p.P, M = cur(); const e1 = [M[0][0], M[1][0]], e2 = [M[0][1], M[1][1]];
    p.gridOf(e1, e2, alpha(P.a, 0.22), 10);
    p.poly([[0, 0], [1, 0], [1, 1], [0, 1]], null, alpha(P.ink, 0.35), 1.2);
    p.poly([[0, 0], e1, [e1[0] + e2[0], e1[1] + e2[1]], e2], alpha(P.a, 0.12), P.a, 1.5);
    p.poly(shapeF, null, alpha(P.ink, 0.4), 1.2); p.poly(shapeF.map((v) => ap(M, v)), alpha(P.d, 0.18), P.d, 2);
    p.arrow([0, 0], e1, P.a, 'T(e₁)'); p.arrow([0, 0], e2, P.b, 'T(e₂)');
    p.arrow([0, 0], Tr.x, alpha(P.c, 0.6), 'x', { dash: [4, 4], width: 2 }); p.arrow([0, 0], ap(M, Tr.x), P.c, 'T(x)');
  };
  function updT(full = true) {
    pt.draw(); if (!full && !$('#t-out').firstChild) return;
    const out = $('#t-out'); out.replaceChildren(); const A = Tr.A; const d = A[0][0] * A[1][1] - A[0][1] * A[1][0];
    const Ax = ap(A, Tr.x);
    out.append(h('div', { class: 'mathbox' }, T(`A=[\\,T(\\mathbf{e}_1)\\ \\ T(\\mathbf{e}_2)\\,]=\\begin{bmatrix}${fmt(A[0][0])}&${fmt(A[0][1])}\\\\${fmt(A[1][0])}&${fmt(A[1][1])}\\end{bmatrix}`, true)), h('div', { class: 'mathbox' }, T(`T\\!\\begin{bmatrix}${fmt(Tr.x[0], 2)}\\\\${fmt(Tr.x[1], 2)}\\end{bmatrix}=\\begin{bmatrix}${fmt(Ax[0], 3)}\\\\${fmt(Ax[1], 3)}\\end{bmatrix}`, true)));
    const inj = Math.abs(d) > 1e-12;
    out.append(h('div', { class: 'row' }, h('span', { class: 'badge ' + (inj ? 'ok' : 'bad') }, inj ? 'Uno a uno' : 'No es uno a uno'), h('span', { class: 'badge ' + (inj ? 'ok' : 'bad') }, inj ? 'Sobre ℝ²' : 'No es sobre ℝ²'), h('span', { class: 'badge' }, `det A = ${fmt(d, 4)}`)));
    out.append(h('p', { class: 'muted' }, inj ? 'Las columnas de A son linealmente independientes y generan ℝ²: la rejilla se deforma pero no colapsa.' : 'Las columnas de A son colineales: todo el plano cae sobre una recta (o un punto).'));
  }
  let animT = null;
  $('#t-anim').onclick = () => { cancelAnimationFrame(animT); const t0 = performance.now(); const run = (now) => { const t = Math.min(1, (now - t0) / 1400); Tr.t = t; tSl.set(+t.toFixed(2), false); pt.draw(); if (t < 1) animT = requestAnimationFrame(run); }; animT = requestAnimationFrame(run); };
  updT();

  // ======================= Balanceo químico =======================
  const reactions = [['C3H8 + O2', 'CO2 + H2O', 'Propano (sección 1.6)'], ['Na3PO4 + Ba(NO3)2', 'Ba3(PO4)2 + NaNO3', 'Ejercicio 1.6'], ['KMnO4 + MnSO4 + H2O', 'MnO2 + K2SO4 + H2SO4', 'Ejercicio 1.6'], ['Fe + O2', 'Fe2O3', 'Óxido de hierro'], ['C6H12O6 + O2', 'CO2 + H2O', 'Respiración'], ['Al + HCl', 'AlCl3 + H2', 'Aluminio y ácido']];
  const qsel = $('#q-preset'); qsel.append(h('option', { value: '' }, 'Ejemplos…'), ...reactions.map((r, i) => h('option', { value: i }, r[2] + ': ' + r[0] + ' → ' + r[1])));
  qsel.onchange = () => { if (qsel.value === '') return; const r = reactions[+qsel.value]; $('#q-l').value = r[0]; $('#q-r').value = r[1]; qsel.value = ''; runQ(); };
  function parseFormula(s) {
    let i = 0; const src = s.replace(/\s+/g, '');
    function group() { const out = {}; while (i < src.length && src[i] !== ')') { let part; if (src[i] === '(') { i++; part = group(); if (src[i] !== ')') throw new Error('Falta «)» en ' + s); i++; } else { const m = /^[A-Z][a-z]?/.exec(src.slice(i)); if (!m) throw new Error('No reconozco «' + src.slice(i, i + 3) + '» en ' + s); i += m[0].length; part = { [m[0]]: 1 }; } const n = /^\d+/.exec(src.slice(i)); const k = n ? (i += n[0].length, +n[0]) : 1; for (const [e, c] of Object.entries(part)) out[e] = (out[e] || 0) + c * k; } return out; }
    const r = group(); if (i < src.length) throw new Error('Sobra «)» en ' + s); return r;
  }
  function runQ() {
    const out = $('#q-out'); out.replaceChildren();
    guard(out, () => {
      const L = $('#q-l').value.split('+').map((x) => x.trim()).filter(Boolean), R = $('#q-r').value.split('+').map((x) => x.trim()).filter(Boolean);
      if (!L.length || !R.length) throw new Error('Escribe al menos un reactivo y un producto.');
      const comps = L.concat(R).map(parseFormula); const elems = [...new Set(comps.flatMap((c) => Object.keys(c)))];
      const A = elems.map((e) => comps.map((c, j) => F((c[e] || 0) * (j < L.length ? 1 : -1))));
      const nb = nullBasis(A);
      out.append(h('div', { class: 'lbl' }, 'Sistema homogéneo (una fila por elemento)'), h('div', { class: 'mathbox' }, T(texM(A.map((r) => r.concat([Fr.ZERO])), { aug: comps.length }) + '\\quad\\begin{matrix}' + elems.map((e) => `\\text{${e}}`).join('\\\\') + '\\end{matrix}', true)));
      if (nb.length !== 1) { out.append(h('p', { class: 'err' }, nb.length === 0 ? 'Solo existe la solución trivial: la reacción no se puede balancear así.' : 'Hay más de una variable libre: la reacción admite varios balanceos independientes.')); return; }
      let v = nb[0]; let Lc = 1n; v.forEach((x) => { const g = (a, b) => (b ? g(b, a % b) : a); Lc = (Lc * x.d) / g(Lc, x.d); }); v = v.map((x) => x.mul(new Fr(Lc)));
      if (v.some((x) => x.sign() < 0)) v = v.map((x) => x.neg());
      if (v.some((x) => x.sign() <= 0)) { out.append(h('p', { class: 'err' }, 'La solución tiene coeficientes nulos o negativos: revisa la reacción.')); return; }
      const g = v.reduce((a, x) => { const gg = (p, q) => (q ? gg(q, p % q) : p); return gg(a, x.n); }, 0n); v = v.map((x) => new Fr(x.n / g));
      const fx = (c) => c.replace(/(\d+)/g, '_{$1}');
      const side = (arr, off) => arr.map((c, j) => `${v[off + j].isOne() ? '' : v[off + j].tex()}\\,\\mathrm{${fx(c)}}`).join(' + ');
      out.append(h('div', { class: 'lbl' }, 'Ecuación balanceada'), h('div', { class: 'mathbox' }, T(`${side(L, 0)} \\;\\longrightarrow\\; ${side(R, L.length)}`, true)),
        h('p', { class: 'muted' }, 'Es el vector del espacio nulo con entradas enteras positivas más pequeñas.'));
    });
  }
  $('#q-go').onclick = runQ; ['#q-l', '#q-r'].forEach((s) => $(s).addEventListener('keydown', (e) => { if (e.key === 'Enter') runQ(); }));
  runQ();

  UI.chrome();
});
