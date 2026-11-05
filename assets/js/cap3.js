/* Capítulo 3: cofactores, reducción por filas, Cramer, área */
window.addEventListener('DOMContentLoaded', () => {
  const { $, h, T, matrixEditor, stepper, Plane, alpha, fmt, guard } = UI;
  const { F, texM, texV, det, cofactorExpansion, detByRows, cramer, minor, fTex, mul, identity } = LA;

  // ======================= Cofactores =======================
  const edC = matrixEditor('#c-ed', { label: 'A', rows: 3, cols: 3, value: [[1, 5, 0], [2, 4, -1], [0, -2, 0]], maxR: 6, maxC: 6,
    presets: [{ name: 'Ej. 3.1 (3×3)', value: [[1, 5, 0], [2, 4, -1], [0, -2, 0]] }, { name: 'Ej. 3.1 (5×5, muchos ceros)', value: [[3, -7, 8, 9, -6], [0, 2, -5, 7, 3], [0, 0, 1, 5, 0], [0, 0, 2, 4, -1], [0, 0, 0, -2, 0]] }, { name: 'Triangular', value: [[2, 1, 7], [0, -3, 4], [0, 0, 5]] }],
    onChange: () => { fillBy(); runC(); } });
  const by = $('#c-by');
  function fillBy() {
    const n = edC.rows; const cur = by.value; by.replaceChildren(...Array.from({ length: n }, (_, i) => h('option', { value: 'r' + i }, `la fila ${i + 1}`)), ...Array.from({ length: n }, (_, j) => h('option', { value: 'c' + j }, `la columna ${j + 1}`)));
    if (cur && by.querySelector(`option[value="${cur}"]`)) by.value = cur;
  }
  by.onchange = () => runC();
  function runC() {
    const out = $('#c-out'); const A = guard(out, () => edC.get()); if (!A) return; out.replaceChildren();
    if (A.length !== A[0].length) { out.append(h('p', { class: 'err' }, 'El determinante solo está definido para matrices cuadradas.')); return; }
    const n = A.length; const zr = A.map((r) => r.filter((v) => v.isZero()).length), zc = A[0].map((_, j) => A.filter((r) => r[j].isZero()).length);
    const bi = zr.indexOf(Math.max(...zr)), bj = zc.indexOf(Math.max(...zc));
    $('#c-tip').textContent = n > 1 ? `Sugerencia: la ${zr[bi] >= zc[bj] ? 'fila ' + (bi + 1) : 'columna ' + (bj + 1)} tiene ${Math.max(zr[bi], zc[bj])} ceros.` : '';
    if (n === 1) { out.append(h('div', { class: 'mathbox' }, T(`\\det A=${fTex(A[0][0])}`, true))); return; }
    const byCol = by.value[0] === 'c'; const idx = +by.value.slice(1);
    const E = cofactorExpansion(A, idx, byCol);
    const sgnM = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => ((i + j) % 2 ? '-' : '+')));
    out.append(h('div', { class: 'lbl' }, 'Patrón de signos (−1)^(i+j)'), h('div', { class: 'mathbox' }, T(`\\begin{bmatrix}${sgnM.map((r) => r.join('&')).join('\\\\')}\\end{bmatrix}`, true)));
    const sym = E.terms.map((t) => `${t.sgn < 0 ? '-' : '+'}a_{${t.i + 1}${t.j + 1}}\\det A_{${t.i + 1}${t.j + 1}}`).join('').replace(/^\+/, '');
    out.append(h('div', { class: 'mathbox' }, T(`\\det A=${texM(A, { hlRows: byCol ? [] : [idx], hlCols: byCol ? [idx] : [] })}=${sym}`, true)));
    const tb = h('div', { class: 'stack' });
    E.terms.forEach((t) => {
      const lab = `${t.sgn < 0 ? '-' : '+'}(${fTex(t.a)})`;
      if (t.a.isZero()) tb.append(h('div', { class: 'mathbox muted' }, T(`${lab}\\det A_{${t.i + 1}${t.j + 1}}=0\\quad\\text{(no hace falta calcular el menor)}`)));
      else tb.append(h('div', { class: 'mathbox' }, T(`${lab}\\det${texM(t.M)}=${lab}(${fTex(t.detM)})=${fTex(t.a.mul(t.C))}`)));
    });
    out.append(tb, h('p', { class: 'verdict' }, T(`\\det A=${E.terms.map((t) => fTex(t.a.mul(t.C))).join('+').replace(/\+-/g, '-')}=${fTex(E.value)}`)));
  }
  fillBy(); runC();

  // ======================= Reducción por filas =======================
  const edD = matrixEditor('#d-ed', { label: 'A', rows: 4, cols: 4, value: [[1, -4, 2, -2], [-2, 8, -9, 6], [-1, 7, 0, 3], [0, 1, 2, 4]], maxR: 7, maxC: 7,
    presets: [{ name: 'Ej. 3.2 (3×3)', value: [[1, -4, 2], [-2, 8, -9], [-1, 7, 0]] }, { name: 'Ej. 3.2 (4×4)', value: [[2, -8, 6, 8], [3, -9, 5, 10], [-3, 0, 1, -2], [1, -4, 0, 6]] }, { name: 'Necesita intercambios', value: [[0, 1, 2], [3, 4, 5], [6, 7, 9]] }],
    onChange: () => runD() });
  function runD() {
    const sum = $('#d-sum'); const A = guard(sum, () => edD.get()); if (!A) return; sum.replaceChildren();
    if (A.length !== A[0].length) { sum.append(h('p', { class: 'err' }, 'La matriz debe ser cuadrada.')); return; }
    const r = detByRows(A); const n = A.length;
    const diag = r.zeroCol !== undefined ? null : r.E.map((row, i) => fTex(row[i]));
    sum.append(h('div', { class: 'lbl' }, 'Resultado'), h('div', { class: 'mathbox' }, T(diag ? `\\det A=(-1)^{${r.swaps}}\\cdot(${diag.join(')(')})=${fTex(r.det)}` : `\\text{La columna ${r.zeroCol + 1} no tiene pivote: }\\det A=0`, true)),
      h('p', { class: 'muted' }, r.det.isZero() ? 'det A = 0: A no es invertible (teorema 4).' : 'det A ≠ 0: A es invertible (teorema 4).'));
    const steps = [{ title: 'A', body: () => T(texM(A), true) }].concat(r.steps.map((s) => ({ title: s.tex, note: s.note, body: () => T(texM(s.M), true) })));
    stepper('#d-steps', steps, { start: steps.length - 1 });
  }
  runD();

  // ======================= Cramer =======================
  const edK = matrixEditor('#k-A', { label: 'A', rows: 2, cols: 2, value: [[3, -2], [-5, 4]], maxR: 5, maxC: 5, presets: [{ name: 'Ej. 3.3', value: [[3, -2], [-5, 4]] }, { name: '3×3', value: [[2, 1, 1], [1, -1, 2], [3, 2, -1]] }], onChange: () => { syncK(); runK(); } });
  let edKb = null;
  function syncK() { const m = edK.rows; const cur = edKb ? edKb.strings() : []; $('#k-b').replaceChildren(); edKb = matrixEditor('#k-b', { label: '\\mathbf{b}', rows: m, cols: 1, resizable: false, value: Array.from({ length: m }, (_, i) => [cur[i] ? cur[i][0] : ['6', '8', '3'][i] || '1']), onChange: () => runK() }); }
  function runK() {
    const out = $('#k-out'); guard(out, () => {
      const A = edK.get(); const b = edKb.get().map((r) => r[0]); out.replaceChildren(); const n = A.length;
      if (A[0].length !== n) throw new Error('A debe ser cuadrada.');
      const c = cramer(A, b);
      out.append(h('div', { class: 'mathbox' }, T(`\\det A=${fTex(c.det)}`, true)));
      if (!c.ok) { out.append(h('p', { class: 'err' }, 'det A = 0: la regla de Cramer no aplica (el sistema no tiene solución única).')); return; }
      c.parts.forEach((p, i) => out.append(h('div', { class: 'mathbox' }, T(`x_{${i + 1}}=\\frac{\\det A_{${i + 1}}(\\mathbf{b})}{\\det A}=\\frac{\\det${texM(p.Ai, { hlCols: [i] })}}{${fTex(c.det)}}=\\frac{${fTex(p.di)}}{${fTex(c.det)}}=${fTex(p.x)}`, true))));
      // adjunta
      const adj = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (n === 1 ? Fr.ONE : det(minor(A, j, i)).mul((i + j) % 2 ? -1 : 1))));
      const inv = adj.map((r) => r.map((v) => v.div(c.det)));
      out.append(h('div', { class: 'lbl' }, 'Inversa por la adjunta (teorema 8)'), h('div', { class: 'mathbox' }, T(`A^{-1}=\\frac{1}{\\det A}\\operatorname{adj}A=\\frac{1}{${fTex(c.det)}}${texM(adj)}=${texM(inv)}`, true)));
    });
  }
  syncK(); runK();

  // ======================= Área =======================
  const S = { a1: [3, 1], a2: [1, 2] };
  const pa = new Plane('#a-cv', { span: 10, snap: 0.5 });
  pa.addHandle({ get: () => S.a1, set: (x, y) => { S.a1 = [x, y]; }, color: (P) => P.a });
  pa.addHandle({ get: () => S.a2, set: (x, y) => { S.a2 = [x, y]; }, color: (P) => P.b });
  pa.onDrag = () => runA();
  pa.drawFn = (c, p) => {
    const P = p.P; const { a1, a2 } = S; const d = a1[0] * a2[1] - a1[1] * a2[0]; const col = d >= 0 ? P.c : P.d;
    p.poly([[0, 0], a1, [a1[0] + a2[0], a1[1] + a2[1]], a2], alpha(col, 0.2), col, 2);
    if ($('#a-circ').checked) {
      const circ = Array.from({ length: 121 }, (_, k) => [Math.cos(k * Math.PI / 60), Math.sin(k * Math.PI / 60)]);
      p.poly(circ, null, alpha(P.ink, 0.4), 1.2, false); p.poly(circ.map(([x, y]) => [a1[0] * x + a2[0] * y, a1[1] * x + a2[1] * y]), alpha(P.e, 0.12), P.e, 1.5, false);
    }
    // arco de orientación de a1 hacia a2
    const t1 = Math.atan2(a1[1], a1[0]); let t2 = Math.atan2(a2[1], a2[0]); let dt = t2 - t1; while (dt > Math.PI) dt -= 2 * Math.PI; while (dt < -Math.PI) dt += 2 * Math.PI;
    const arc = Array.from({ length: 30 }, (_, k) => { const t = t1 + dt * k / 29; return [0.7 * Math.cos(t), 0.7 * Math.sin(t)]; }); p.poly(arc, null, col, 2, false);
    p.arrow([0, 0], a1, P.a, 'a₁'); p.arrow([0, 0], a2, P.b, 'a₂');
  };
  $('#a-circ').onchange = () => pa.draw();
  function runA() {
    pa.draw(); const { a1, a2 } = S; const A = [[F(a1[0]), F(a2[0])], [F(a1[1]), F(a2[1])]]; const d = det(A);
    const out = $('#a-out'); out.replaceChildren(
      h('div', { class: 'mathbox' }, T(`A=[\\,\\mathbf{a}_1\\ \\mathbf{a}_2\\,]=${texM(A)},\\quad\\det A=${fTex(d)}`, true)),
      h('p', {}, 'Área del paralelogramo: ', h('b', {}, fmt(Math.abs(d.toNumber()), 4)), ' · área de la elipse: ', T(`\\pi\\cdot${fTex(d.abs())}\\approx${fmt(Math.PI * Math.abs(d.toNumber()), 3)}`)),
      h('p', { class: 'verdict' }, h('span', { class: 'badge ' + (d.sign() > 0 ? 'ok' : d.sign() < 0 ? 'bad' : '') }, d.sign() > 0 ? 'Conserva la orientación' : d.sign() < 0 ? 'Invierte la orientación' : 'Área cero'), ' ', d.sign() === 0 ? 'Los vectores son colineales: A no es invertible.' : d.sign() > 0 ? 'Para ir de a₁ a a₂ se gira en sentido antihorario.' : 'Para ir de a₁ a a₂ se gira en sentido horario.'));
  }
  runA();

  UI.chrome();
});
