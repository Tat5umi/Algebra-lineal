/* Capítulo 4: polinomios, coordenadas, cambio de base, ecuaciones en diferencias, Markov */
window.addEventListener('DOMContentLoaded', () => {
  const { $, h, T, matrixEditor, stepper, Plane, slider, alpha, fmt, guard } = UI;
  const { F, texM, texV, rrefSteps, solveAug, nullBasis, inverseSteps, mul, fTex, transpose, hcat, rationalRoots, polyRootsNum, add, identity } = LA;

  // ======================= Polinomios =======================
  function parsePoly(s) {
    const src = s.replace(/\s+/g, '').replace(/−/g, '-').replace(/\*/g, '').replace(/x/g, 't'); if (!src) throw new Error('Polinomio vacío');
    const terms = src.replace(/-/g, '+-').split('+').filter((x) => x !== '');
    const c = {};
    terms.forEach((tm) => {
      const m = /^([+-]?[\d./]*)(t(?:\^(\d+))?)?$/.exec(tm); if (!m || (m[1] === '' && !m[2])) throw new Error(`No entiendo el término «${tm}»`);
      let coef = m[1]; if (coef === '' || coef === '+') coef = '1'; if (coef === '-') coef = '-1';
      const k = m[2] ? (m[3] ? +m[3] : 1) : 0; c[k] = (c[k] || Fr.ZERO).add(Fr.parse(coef));
    });
    return c;
  }
  const polyTexT = (v) => { let s = ''; v.forEach((a, k) => { if (a.isZero()) return; const sg = a.sign() < 0 ? '-' : s ? '+' : ''; const b = a.abs(); s += sg + (k === 0 ? b.tex() : (b.isOne() ? '' : b.tex()) + (k === 1 ? 't' : `t^{${k}}`)); }); return s || '0'; };
  const prePo = [
    ['Base de ℙ₂ y coordenadas', '1 + t^2\nt + t^2\n1 + 2t + t^2', '1 + 4t + 7t^2'],
    ['Conjunto dependiente en ℙ₂', '1 + t\n1 - t\n3 + t', ''],
    ['Polinomios de Legendre (ℙ₃)', '1\nt\n3t^2 - 1\n5t^3 - 3t', 't^3'],
    ['No genera ℙ₂', '1 + t\nt + t^2', '1 + t^2'],
  ];
  $('#po-pre').append(h('option', { value: '' }, 'Ejemplos…'), ...prePo.map((p, i) => h('option', { value: i }, p[0])));
  $('#po-pre').onchange = () => { const v = $('#po-pre').value; if (v === '') return; const p = prePo[+v]; $('#po-in').value = p[1]; $('#po-p').value = p[2]; $('#po-pre').value = ''; runPo(); };
  function runPo() {
    const out = $('#po-out'); out.replaceChildren(); guard(out, () => {
      const lines = $('#po-in').value.split('\n').map((x) => x.trim()).filter(Boolean); if (!lines.length) throw new Error('Escribe al menos un polinomio.');
      const ps = lines.map(parsePoly); const pStr = $('#po-p').value.trim(); const p = pStr ? parsePoly(pStr) : null;
      const deg = Math.max(...ps.concat(p ? [p] : []).flatMap((c) => Object.keys(c).map(Number)), 0);
      const vecOf = (c) => Array.from({ length: deg + 1 }, (_, k) => c[k] || Fr.ZERO);
      const V = ps.map(vecOf); const A = transpose(V); const nb = nullBasis(A); const res = rrefSteps(A);
      out.append(h('div', { class: 'lbl' }, `Vectores de coordenadas en la base estándar de ℙ${'₀₁₂₃₄₅₆₇₈₉'[deg] || deg}`),
        h('div', { class: 'mathbox' }, T(V.map((v, i) => `[\\mathbf{b}_{${i + 1}}]=${texV(v)}`).join(',\\quad '), true)),
        h('div', { class: 'mathbox' }, T(`${texM(A)}\\sim${texM(res.R, { pivots: res.pivots })}`, true)));
      const indep = nb.length === 0; const spans = res.rank === deg + 1;
      out.append(h('div', { class: 'row' }, h('span', { class: 'badge ' + (indep ? 'ok' : 'bad') }, indep ? 'Linealmente independiente' : 'Linealmente dependiente'), h('span', { class: 'badge ' + (spans ? 'ok' : 'bad') }, spans ? `Genera ℙ${deg}` : `No genera ℙ${deg}`), indep && spans ? h('span', { class: 'badge ok' }, `Es una base de ℙ${deg}`) : ''));
      if (!indep) { const c = nb[0]; out.append(h('div', { class: 'mathbox' }, T(c.map((x, i) => (x.isZero() ? '' : `${x.sign() < 0 ? '-' : '+'}${x.abs().isOne() ? '' : x.abs().tex()}\\mathbf{b}_{${i + 1}}`)).join('').replace(/^\+/, '') + '=\\mathbf{0}', true))); }
      if (p) {
        const pv = vecOf(p); const s = solveAug(A.map((r, i) => r.concat([pv[i]])));
        out.append(h('div', { class: 'lbl' }, 'Coordenadas de p'));
        if (!s.consistent) out.append(h('p', { class: 'err' }, 'p no está en el subespacio generado por estos polinomios.'));
        else { out.append(h('div', { class: 'mathbox' }, T(`${s.unique ? '[\\mathbf{p}]_{\\mathcal{B}}=' : '\\text{una solución: }'}${texV(s.part)}\\quad\\Longleftrightarrow\\quad ${polyTexT(pv)}=${s.part.map((x, i) => (x.isZero() ? '' : `${x.sign() < 0 ? '-' : '+'}${x.abs().isOne() ? '' : x.abs().tex()}(${polyTexT(V[i])})`)).join('').replace(/^\+/, '') || '0'}`, true))); }
      }
    });
  }
  $('#po-go').onclick = runPo; runPo();

  // ======================= Coordenadas en R2 =======================
  const C = { b1: [1, 0], b2: [1, 2], x: [4, 5] };
  const pc = new Plane('#co-cv', { span: 12, snap: 0.5 });
  ['b1', 'b2', 'x'].forEach((k, i) => pc.addHandle({ get: () => C[k], set: (x, y) => { C[k] = [x, y]; }, color: (P) => [P.a, P.b, P.c][i] }));
  pc.onDrag = () => runCo();
  pc.drawFn = (c, p) => {
    const P = p.P; const { b1, b2, x } = C; p.gridOf(b1, b2, alpha(P.a, 0.25), 14);
    const d = b1[0] * b2[1] - b1[1] * b2[0];
    if (Math.abs(d) > 1e-9) { const c1 = (x[0] * b2[1] - x[1] * b2[0]) / d, c2 = (b1[0] * x[1] - b1[1] * x[0]) / d; const a = [c1 * b1[0], c1 * b1[1]];
      p.arrow([0, 0], a, alpha(P.a, 0.6), null, { dash: [5, 4], width: 2 }); p.arrow(a, x, alpha(P.b, 0.6), null, { dash: [5, 4], width: 2 }); }
    p.arrow([0, 0], b1, P.a, 'b₁'); p.arrow([0, 0], b2, P.b, 'b₂'); p.point(x, P.c, 5); p.label('x', x, P.c);
  };
  function runCo() {
    pc.draw(); const out = $('#co-out'); out.replaceChildren(); const { b1, b2, x } = C;
    const PB = [[F(b1[0]), F(b2[0])], [F(b1[1]), F(b2[1])]]; const iv = inverseSteps(PB);
    if (!iv.invertible) { out.append(h('p', { class: 'err' }, 'b₁ y b₂ son colineales: no forman una base de ℝ².')); return; }
    const xv = x.map((v) => F(v)); const cB = mul(iv.inv, xv.map((v) => [v])).map((r) => r[0]);
    out.append(h('div', { class: 'mathbox' }, T(`P_{\\mathcal{B}}=${texM(PB)},\\quad P_{\\mathcal{B}}^{-1}=${texM(iv.inv)}`, true)),
      h('div', { class: 'mathbox' }, T(`[\\mathbf{x}]_{\\mathcal{B}}=P_{\\mathcal{B}}^{-1}${texV(xv)}=${texV(cB)}`, true)),
      h('div', { class: 'mathbox' }, T(`\\mathbf{x}=${fTex(cB[0])}\\,\\mathbf{b}_1${cB[1].sign() < 0 ? '' : '+'}${fTex(cB[1])}\\,\\mathbf{b}_2`, true)));
  }
  runCo();

  // ======================= Cambio de base =======================
  const edB = matrixEditor('#cb-B', { label: '\\mathcal{B}:\\ [\\mathbf{b}_1\\ \\cdots\\ \\mathbf{b}_n]', rows: 2, cols: 2, value: [[-9, -5], [1, -1]], maxR: 5, maxC: 5,
    presets: [{ name: 'Bases de ℝ²', value: [[-9, -5], [1, -1]], onPick: () => edCc.set([[1, 3], [-4, -5]]) }, { name: 'ℝ³', value: [[1, 0, 1], [1, 1, 0], [0, 1, 1]], onPick: () => edCc.set([[1, 0, 0], [0, 1, 0], [0, 0, 1]]) }],
    onChange: () => runCb() });
  const edCc = matrixEditor('#cb-C', { label: '\\mathcal{C}:\\ [\\mathbf{c}_1\\ \\cdots\\ \\mathbf{c}_n]', rows: 2, cols: 2, value: [[1, 3], [-4, -5]], maxR: 5, maxC: 5, onChange: () => runCb() });
  let edX = null;
  function syncX(n) { if (edX && edX.rows === n) return; const cur = edX ? edX.strings() : []; $('#cb-x').replaceChildren(); edX = matrixEditor('#cb-x', { label: '[\\mathbf{x}]_{\\mathcal{B}}', rows: n, cols: 1, resizable: false, value: Array.from({ length: n }, (_, i) => [cur[i] ? cur[i][0] : String(i + 1)]), onChange: () => runCb() }); }
  function runCb() {
    const out = $('#cb-out'); guard(out, () => {
      const B = edB.get(), Cm = edCc.get(); const n = B.length; out.replaceChildren();
      if (B[0].length !== n || Cm.length !== n || Cm[0].length !== n) throw new Error('B y C deben ser matrices n×n del mismo tamaño (n vectores de ℝⁿ).');
      syncX(n);
      const r = rrefSteps(hcat(Cm, B), { limitCols: n }); const left = r.R.map((row) => row.slice(0, n));
      if (!LA.eqM(left, identity(n))) throw new Error('Las columnas de C no son linealmente independientes: C no es una base.');
      if (!inverseSteps(B).invertible) throw new Error('Las columnas de B no son linealmente independientes: B no es una base.');
      const PCB = r.R.map((row) => row.slice(n));
      out.append(h('div', { class: 'mathbox' }, T(`[\\,C\\ \\ B\\,]=${texM(hcat(Cm, B), { aug: n })}\\sim${texM(r.R, { aug: n, pivots: r.pivots })}`, true)),
        h('div', { class: 'mathbox' }, T(`P_{\\mathcal{C}\\leftarrow\\mathcal{B}}=${texM(PCB)},\\qquad P_{\\mathcal{B}\\leftarrow\\mathcal{C}}=${texM(inverseSteps(PCB).inv)}`, true)));
      const xB = edX.get().map((v) => v[0]); const xC = mul(PCB, xB.map((v) => [v])).map((v) => v[0]); const xs = mul(B, xB.map((v) => [v])).map((v) => v[0]);
      out.append(h('div', { class: 'mathbox' }, T(`[\\mathbf{x}]_{\\mathcal{C}}=P_{\\mathcal{C}\\leftarrow\\mathcal{B}}${texV(xB)}=${texV(xC)},\\qquad\\mathbf{x}=${texV(xs)}\\ \\text{(coordenadas estándar)}`, true)));
    });
  }
  syncX(2); runCb();

  // ======================= Ecuaciones en diferencias =======================
  const preDf = [['Fibonacci: y_{k+2} = y_{k+1} + y_k', '-1, -1', '0, 1'], ['y_{k+2} − y_{k+1} − 2y_k = 0 (raíces 2 y −1)', '-1, -2', '1, 2'], ['Raíz doble: y_{k+2} − 4y_{k+1} + 4y_k = 0', '-4, 4', '1, 3'], ['Oscilante amortiguada', '-1, 0.5', '1, 0'], ['Orden 3: raíces 1, 2, 3', '-6, 11, -6', '1, 0, 0']];
  $('#df-pre').append(h('option', { value: '' }, 'Ejemplos…'), ...preDf.map((p, i) => h('option', { value: i }, p[0])));
  $('#df-pre').onchange = () => { const v = $('#df-pre').value; if (v === '') return; $('#df-a').value = preDf[+v][1]; $('#df-y').value = preDf[+v][2]; $('#df-pre').value = ''; runDf(); };
  ['#df-a', '#df-y'].forEach((s) => $(s).addEventListener('input', () => runDf()));
  const pd = new Plane('#df-cv', { span: 23, cx: 10, cy: 0 }); pd.panEnabled = true; let seq = [];
  pd.drawFn = (c, p) => { const P = p.P; seq.forEach((v, k) => { if (!isFinite(v)) return; const y = v * dfScale; c.strokeStyle = alpha(P.a, 0.5); c.lineWidth = 2; c.beginPath(); c.moveTo(p.X(k), p.Y(0)); c.lineTo(p.X(k), p.Y(y)); c.stroke(); p.point([k, y], P.a, 3.5); }); };
  let dfScale = 1;
  function runDf() {
    const res = $('#df-res'); const tab = $('#df-tab'); res.replaceChildren(); tab.replaceChildren();
    guard(res, () => {
      const a = $('#df-a').value.split(',').map((x) => x.trim()).filter(Boolean).map((x) => Fr.parse(x)); const y0 = $('#df-y').value.split(',').map((x) => x.trim()).filter(Boolean).map((x) => Fr.parse(x));
      const n = a.length; if (!n) throw new Error('Escribe al menos un coeficiente.'); if (y0.length !== n) throw new Error(`Hacen falta ${n} valores iniciales.`);
      const poly = [Fr.ONE].concat(a); const eq = `y_{k+${n}}` + a.map((c, i) => (c.isZero() ? '' : `${c.sign() < 0 ? '-' : '+'}${c.abs().isOne() ? '' : c.abs().tex()}y_{k${n - 1 - i ? '+' + (n - 1 - i) : ''}}`)).join('') + '=0';
      res.append(h('div', { class: 'mathbox' }, T(eq, true)), h('div', { class: 'lbl' }, 'Ecuación auxiliar'), h('div', { class: 'mathbox' }, T(LA.polyTex(poly, 'r') + '=0', true)));
      const { roots, rest } = rationalRoots(poly); const num = rest.length > 1 ? polyRootsNum(rest.map((x) => x.toNumber())) : [];
      const all = roots.map((r) => ({ re: r.toNumber(), im: 0, t: r.tex() })).concat(num.map((r) => ({ re: r.re, im: r.im, t: r.im ? `${fmt(r.re, 4)}${r.im < 0 ? '-' : '+'}${fmt(Math.abs(r.im), 4)}i` : fmt(r.re, 4) })));
      res.append(h('p', {}, 'Raíces: ', T(all.map((r) => r.t).join(',\\ '))));
      const distinctReal = all.every((r) => r.im === 0) && new Set(all.map((r) => r.re.toFixed(9))).size === all.length;
      if (distinctReal) {
        const V = Array.from({ length: n }, (_, k) => all.map((r) => Math.pow(r.re, k)));
        const Vf = all.every((r, i) => i < roots.length) ? Array.from({ length: n }, (_, k) => roots.map((r) => r.pow(k))) : null;
        let cs, csTex;
        if (Vf) { const s = solveAug(Vf.map((row, i) => row.concat([y0[i]]))); cs = s.part.map((x) => x.toNumber()); csTex = s.part.map(fTex); }
        else { const s = solveAug(V.map((row, i) => row.map((x) => Fr.parse(x.toFixed(12))).concat([y0[i]]))); cs = s.part.map((x) => x.toNumber()); csTex = cs.map((x) => fmt(x, 4)); }
        const parts = all.map((r, i) => ({ c: csTex[i], v: cs[i], r })).filter((q) => Math.abs(q.v) > 1e-12);
        const body = parts.map((q, i) => { const neg = q.c.startsWith('-'); const mag = neg ? q.c.slice(1) : q.c; return `${neg ? '-' : i ? '+' : ''}${mag === '1' ? '' : mag + '\\,'}(${q.r.t})^{k}`; }).join('') || '0';
        res.append(h('div', { class: 'lbl' }, 'Solución con esos valores iniciales'), h('div', { class: 'mathbox' }, T('y_k=' + body, true)));
      } else res.append(h('p', { class: 'muted' }, 'Hay raíces repetidas o complejas: la base del espacio solución incluye señales como ', T('k\\,r^k'), ' o ', T('\\rho^k\\cos k\\omega'), '. Abajo se ve la sucesión calculada directamente.'));
      seq = y0.map((v) => v.toNumber()); for (let k = n; k < 21; k++) { let s = 0; a.forEach((c, i) => { s -= c.toNumber() * seq[k - 1 - i]; }); seq.push(s); }
      const mx = Math.max(...seq.map(Math.abs).filter(isFinite), 1e-9); dfScale = 8 / mx; pd.view.cy = 0; pd.draw();
      const tb = h('table', { class: 'data' }, h('tr', {}, h('th', {}, 'k'), ...seq.slice(0, 11).map((_, k) => h('th', {}, String(k)))), h('tr', {}, h('td', {}, 'yₖ'), ...seq.slice(0, 11).map((v) => h('td', {}, fmt(v, 3)))));
      tab.append(h('div', { class: 'tablebox' }, tb), h('p', { class: 'muted' }, `Gráfica de y₀ … y₂₀ (escala vertical ajustada: 8 unidades ≈ ${fmt(mx, 3)}).`));
    });
  }
  runDf();

  // ======================= Markov =======================
  const edP = matrixEditor('#mk-P', { label: 'P', rows: 3, cols: 3, value: [['.5', '.2', '.3'], ['.3', '.8', '.3'], ['.2', '0', '.4']], maxR: 6, maxC: 6,
    presets: [{ name: 'Tres estados', value: [['.5', '.2', '.3'], ['.3', '.8', '.3'], ['.2', '0', '.4']] }, { name: 'Ej. 4.9: población ciudad/suburbio', value: [['.95', '.03'], ['.05', '.97']], onPick: () => edX0.set([['.6'], ['.4']]) }, { name: 'No regular (periódica)', value: [[0, 1], [1, 0]], onPick: () => edX0.set([[1], [0]]) }],
    onChange: () => runMk() });
  const edX0 = matrixEditor('#mk-x', { label: '\\mathbf{x}_0', rows: 3, cols: 1, value: [[1], [0], [0]], resizable: false, onChange: () => runMk() });
  let K = 10; slider('#mk-sl', { tex: 'k', min: 0, max: 40, step: 1, value: 10, onInput: (v) => { K = v; runMk(); } });
  function runMk() {
    const out = $('#mk-out'); guard(out, () => {
      const P = edP.get(); const n = P.length; if (P[0].length !== n) throw new Error('P debe ser cuadrada.');
      if (edX0.rows !== n) { edX0.set(Array.from({ length: n }, (_, i) => [i === 0 ? '1' : '0'])); return; }
      const x0 = edX0.get().map((r) => r[0]); out.replaceChildren();
      const colOK = P[0].every((_, j) => P.reduce((s, r) => s.add(r[j]), Fr.ZERO).eq(1) && P.every((r) => r[j].sign() >= 0));
      if (!colOK) out.append(h('p', { class: 'err' }, 'Cada columna de P debe tener entradas no negativas que sumen 1.'));
      if (!x0.reduce((s, v) => s.add(v), Fr.ZERO).eq(1)) out.append(h('p', { class: 'err' }, 'Las entradas de x₀ deben sumar 1.'));
      const Pn = LA.toNums(P); let x = x0.map((v) => v.toNumber()); const hist = [x];
      for (let k = 1; k <= 40; k++) { x = Pn.map((r) => r.reduce((s, v, j) => s + v * x[j], 0)); hist.push(x); }
      const nb = nullBasis(add(P, identity(n), -1)); let q = null;
      if (nb.length) { const v = nb[0]; const s = v.reduce((a, b) => a.add(b), Fr.ZERO); if (!s.isZero()) q = v.map((t) => t.div(s)); }
      let reg = false, M = Pn; for (let k = 1; k <= (n - 1) ** 2 + 1 && !reg; k++) { if (M.every((r) => r.every((v) => v > 1e-15))) reg = true; M = LA.mulN(M, Pn); }
      out.append(h('div', { class: 'row' }, h('span', { class: 'badge ' + (reg ? 'ok' : 'bad') }, reg ? 'Regular' : 'No regular'), nb.length > 1 ? h('span', { class: 'badge' }, 'Más de un estado estable') : ''));
      if (q) out.append(h('div', { class: 'mathbox' }, T(`(P-I)\\mathbf{x}=\\mathbf{0}\\Rightarrow\\mathbf{q}=${texV(q)}\\approx${texV(q.map((v) => v.toNumber()), { fmt: (v) => fmt(v, 4) })}`, true)));
      const xk = hist[K];
      out.append(h('div', { class: 'mathbox' }, T(`\\mathbf{x}_{${K}}=P^{${K}}\\mathbf{x}_0\\approx${texV(xk, { fmt: (v) => fmt(v, 4) })}`, true)));
      const bars = h('div', { class: 'bars', 'aria-label': 'Probabilidades de x_k' }); xk.forEach((v, i) => bars.append(h('div', { style: `height:${Math.max(1, v * 100)}%`, title: `estado ${i + 1}` }, h('span', {}, fmt(v, 3))))); out.append(bars);
      const tb = h('table', { class: 'data' }, h('tr', {}, h('th', {}, 'k'), ...x0.map((_, i) => h('th', {}, `estado ${i + 1}`))));
      [0, 1, 2, 3, 5, 10, 20, 40].forEach((k) => tb.append(h('tr', {}, h('td', {}, String(k)), ...hist[k].map((v) => h('td', {}, fmt(v, 4))))));
      out.append(h('div', { class: 'tablebox' }, tb));
    });
  }
  runMk();

  UI.chrome();
});
