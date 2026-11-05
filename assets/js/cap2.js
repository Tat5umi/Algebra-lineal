/* Capítulo 2: operaciones, inversa, teorema de la matriz invertible, LU, Leontief, coordenadas homogéneas, subespacios */
window.addEventListener('DOMContentLoaded', () => {
  const { $, h, tex, T, matrixEditor, stepper, Plane, alpha, fmt, guard } = UI;
  const { F, texM, texV, mul, add, scale, transpose, matPow, identity, inverseSteps, rrefSteps, luSteps, subspaces, solveAug, det, fTex, eqM, toNums } = LA;
  const vec = (v) => v.map((x) => [x]);

  // ======================= Producto =======================
  const edA = matrixEditor('#p-A', { label: 'A', rows: 2, cols: 3, value: [[2, 3, -1], [0, 1, 4]], onChange: () => runP(), presets: [{ name: 'Ej. 2.1', value: [[2, 3], [1, -5]] }] });
  const edB = matrixEditor('#p-B', { label: 'B', rows: 3, cols: 2, value: [[1, 0], [-2, 5], [3, 1]], onChange: () => runP(), presets: [{ name: 'Ej. 2.1', value: [[4, 3, 6], [1, -2, 3]] }] });
  $('#p-op').onchange = () => runP(); $('#p-k').oninput = () => runP();
  function runP() {
    const out = $('#p-out'); const cell = $('#p-cell'); cell.hidden = true; const op = $('#p-op').value; $('#p-kl').hidden = !['kA', 'pow'].includes(op);
    guard(out, () => {
      const A = edA.get(), B = edB.get(); out.replaceChildren(); let R, name;
      if (op === 'mul' || op === 'bmul') {
        const [X, Y, nx, ny] = op === 'mul' ? [A, B, 'A', 'B'] : [B, A, 'B', 'A'];
        R = mul(X, Y); name = nx + ny;
        out.append(h('div', { class: 'mathbox' }, T(`${name}=${texM(X)}${texM(Y)}`, true)));
        const tbl = h('div', { class: 'medit-grid', style: `grid-template-columns:repeat(${R[0].length},minmax(3.4em,auto))` });
        R.forEach((r, i) => r.forEach((v, j) => { const b = h('button', { class: 'chip', type: 'button', title: `Entrada (${i + 1}, ${j + 1})` }); tex(b, fTex(v)); b.onclick = () => showCell(X, Y, nx, ny, i, j); tbl.append(b); }));
        out.append(h('p', { class: 'muted' }, `Resultado ${R.length}×${R[0].length}. Haz clic en una entrada:`), tbl);
        if (A.length === A[0].length && B.length === B[0].length && A.length === B.length) { const AB = mul(A, B), BA = mul(B, A); out.append(h('p', { class: 'muted' }, eqM(AB, BA) ? 'Estas dos matrices conmutan: AB = BA.' : 'Ojo: AB ≠ BA para estas matrices.')); }
        showCell(X, Y, nx, ny, 0, 0); return;
      }
      const k = Fr.parse($('#p-k').value || '0');
      if (op === 'add') { R = add(A, B); name = 'A+B'; } else if (op === 'sub') { R = add(A, B, -1); name = 'A-B'; }
      else if (op === 'kA') { R = scale(A, k); name = `${k.tex()}A`; } else if (op === 'tA') { R = transpose(A); name = 'A^{T}'; }
      else { if (A.length !== A[0].length) throw new Error('Para calcular potencias, A debe ser cuadrada.'); if (!k.isInt() || k.sign() < 0 || k.n > 30n) throw new Error('Usa un entero k entre 0 y 30.'); R = matPow(A, Number(k.n)); name = `A^{${k.n}}`; }
      out.append(h('div', { class: 'mathbox' }, T(`${name}=${texM(R)}`, true)));
    });
  }
  function showCell(X, Y, nx, ny, i, j) {
    const cell = $('#p-cell'); cell.hidden = false; cell.replaceChildren();
    const n = X[0].length; const terms = []; let s = Fr.ZERO;
    for (let k = 0; k < n; k++) { terms.push(`(${fTex(X[i][k])})(${fTex(Y[k][j])})`); s = s.add(X[i][k].mul(Y[k][j])); }
    cell.append(h('div', { class: 'lbl' }, `Entrada (${i + 1}, ${j + 1}): fila ${i + 1} de ${nx} por columna ${j + 1} de ${ny}`),
      h('div', { class: 'mathbox' }, T(`${texM(X, { hlRows: [i] })}${texM(Y, { hlCols: [j] })}`, true)),
      h('div', { class: 'mathbox' }, T(`(${nx}${ny})_{${i + 1}${j + 1}}=${terms.join('+')}=${fTex(s)}`, true)));
  }
  runP();

  // ======================= Inversa =======================
  const edV = matrixEditor('#v-ed', { label: 'A', rows: 3, cols: 3, value: [[0, 1, 2], [1, 0, 3], [4, -3, 8]], maxR: 6, maxC: 6,
    presets: [{ name: 'Ej. 2.2 (3×3)', value: [[0, 1, 2], [1, 0, 3], [4, -3, 8]] }, { name: 'Ej. 2.2 (2×2)', value: [[3, 4], [5, 6]] }, { name: 'No invertible', value: [[1, 2, 3], [2, 4, 6], [1, 0, 1]] }], onChange: () => runV() });
  function runV() {
    const sum = $('#v-sum'); const A = guard(sum, () => edV.get()); if (!A) return; sum.replaceChildren();
    if (A.length !== A[0].length) { sum.append(h('p', { class: 'err' }, 'La matriz debe ser cuadrada para tener inversa.')); $('#v-steps').replaceChildren(); return; }
    const n = A.length; const r = inverseSteps(A);
    if (r.invertible) {
      sum.append(h('span', { class: 'badge ok' }, 'Invertible'), h('div', { class: 'mathbox' }, T(`A^{-1}=${texM(r.inv)}`, true)));
      if (n === 2) { const d = det(A); sum.append(h('div', { class: 'mathbox' }, T(`\\tfrac{1}{${fTex(d)}}\\begin{bmatrix}${fTex(A[1][1])}&${fTex(A[0][1].neg())}\\\\${fTex(A[1][0].neg())}&${fTex(A[0][0])}\\end{bmatrix}\\ \\text{(fórmula 2×2)}`, true))); }
      sum.append(h('p', { class: 'muted' }, 'Comprobación: ', T('AA^{-1}=I'), eqM(mul(A, r.inv), identity(n)) ? ' ✓' : ' ✗'));
    } else sum.append(h('span', { class: 'badge bad' }, 'No invertible'), h('p', {}, `La parte izquierda solo tiene ${r.res.rank} pivotes de ${n}: A no es equivalente por filas a I.`));
    const steps = [{ title: '[A\\ \\ I]', body: () => T(texM(LA.hcat(A, identity(n)), { aug: n }), true) }];
    r.res.steps.forEach((s) => steps.push({ title: s.tex, tag: s.phase, body: () => T(texM(s.M, { aug: n, pivots: r.res.pivots, hlRows: [s.i] }), true) }));
    stepper('#v-steps', steps, { start: steps.length - 1 });
  }
  runV();

  // ======================= Teorema de la matriz invertible =======================
  const edM = matrixEditor('#m-ed', { label: 'A', rows: 3, cols: 3, value: [[1, 0, -2], [3, 1, -2], [-5, -1, 9]], maxR: 6, maxC: 6, presets: [{ name: 'Ej. 2.3 (invertible)', value: [[1, 0, -2], [3, 1, -2], [-5, -1, 9]] }, { name: 'Singular', value: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] }], onChange: () => runM() });
  function runM() {
    const out = $('#m-out'); const A = guard(out, () => edM.get()); if (!A) return; out.replaceChildren();
    if (A.length !== A[0].length) { out.append(h('p', { class: 'err' }, 'El teorema es para matrices cuadradas.')); return; }
    const n = A.length; const S = subspaces(A); const r = S.rank; const ok = r === n; const d = det(A);
    const items = [
      ['a', 'A es invertible.', ''], ['b', 'A es equivalente por filas a Iₙ.', `forma escalonada reducida ${ok ? '= I' : '≠ I'}`], ['c', `A tiene ${n} posiciones pivote.`, `tiene ${r}`],
      ['d', 'Ax = 0 solo tiene la solución trivial.', `${n - r} variables libres`], ['e', 'Las columnas de A son linealmente independientes.', ''], ['f', 'x ↦ Ax es uno a uno.', ''],
      ['g', 'Ax = b tiene al menos una solución para cada b.', ''], ['h', `Las columnas de A generan ℝ${sup(n)}.`, ''], ['i', `x ↦ Ax es sobre ℝ${sup(n)}.`, ''],
      ['j', 'Existe C con CA = I.', ''], ['k', 'Existe D con AD = I.', ''], ['l', 'Aᵀ es invertible.', ''],
      ['2.9', `rango A = ${n}`, `rango A = ${r}`], ['2.9', 'Nul A = {0}', `dim Nul A = ${n - r}`], ['3.2', 'det A ≠ 0', `det A = ${d.toString()}`], ['5.2', '0 no es valor propio de A.', ''],
    ];
    out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge ' + (ok ? 'ok' : 'bad') }, ok ? 'Todas verdaderas' : 'Todas falsas'), ` rango ${r} de ${n} · det A = `, T(fTex(d))));
    const g = h('div', { class: 'check' }); items.forEach(([k, t, w]) => g.append(h('span', { class: ok ? 'y' : 'n' }, ok ? '✓' : '✗'), h('span', {}, h('b', {}, `(${k}) `), t, w ? h('span', { class: 'muted' }, ` — ${w}`) : '')));
    out.append(g);
  }
  const sup = (n) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
  runM();

  // ======================= LU =======================
  const edL = matrixEditor('#l-ed', { label: 'A', rows: 4, cols: 5, value: [[2, 4, -1, 5, -2], [-4, -5, 3, -8, 1], [2, -5, -4, 1, 8], [-6, 0, 7, -3, 1]], maxR: 6, maxC: 6,
    presets: [{ name: 'Ej. 2.5 (4×5)', value: [[2, 4, -1, 5, -2], [-4, -5, 3, -8, 1], [2, -5, -4, 1, 8], [-6, 0, 7, -3, 1]] }, { name: 'Ej. 2.5 (4×4)', value: [[3, -7, -2, 2], [-3, 5, 1, 0], [6, -4, 0, -5], [-9, 5, -5, 12]] }, { name: 'Necesita intercambio', value: [[0, 1], [1, 1]] }],
    onChange: () => { syncB(); runL(); } });
  let edLb = null;
  function syncB() { const m = edL.rows; const cur = edLb ? edLb.strings() : []; $('#l-b').replaceChildren(); edLb = matrixEditor('#l-b', { label: '\\mathbf{b}', rows: m, cols: 1, resizable: false, value: Array.from({ length: m }, (_, i) => [cur[i] ? cur[i][0] : ['-9', '5', '7', '11'][i] || '0']), onChange: () => runL() }); }
  function runL() {
    const out = $('#l-out'); const A = guard(out, () => edL.get()); if (!A) return; out.replaceChildren();
    const r = luSteps(A);
    if (!r.ok) { out.append(h('p', { class: 'err' }, `En la columna ${r.failCol + 1} hace falta un intercambio de filas: A no tiene factorización LU sin permutaciones (habría que factorizar PA = LU).`)); return; }
    out.append(h('div', { class: 'mathbox' }, T(`A=LU=${texM(r.L)}${texM(r.U)}`, true)));
    const steps = r.steps.map((s) => ({ title: s.tex, note: `El multiplicador ${s.l.toString()} va a la posición (${s.i + 1}, ${s.r + 1}) de L.`, body: () => T(texM(s.M, { hlRows: [s.i] }), true) }));
    const sb = h('div'); out.append(h('div', { class: 'lbl' }, 'Reducción de A a U'), sb); stepper(sb, steps, { start: steps.length - 1 });
    const b = guard(out, () => edLb.get().map((x) => x[0])); if (!b) return;
    const m = A.length; const y = []; for (let i = 0; i < m; i++) { let s = b[i]; for (let k = 0; k < i; k++) s = s.sub(r.L[i][k].mul(y[k])); y.push(s); }
    const sol = solveAug(r.U.map((row, i) => row.concat([y[i]])));
    out.append(h('div', { class: 'lbl' }, 'Resolver Ax = b'), h('div', { class: 'mathbox' }, T(`L\\mathbf{y}=\\mathbf{b}\\Rightarrow\\mathbf{y}=${texV(y)}`, true)),
      h('div', { class: 'mathbox' }, T(sol.consistent ? (sol.unique ? `U\\mathbf{x}=\\mathbf{y}\\Rightarrow\\mathbf{x}=${texV(sol.part)}` : `U\\mathbf{x}=\\mathbf{y}\\Rightarrow ${LA.paramTex(sol)}`) : 'U\\mathbf{x}=\\mathbf{y}\\ \\text{es inconsistente}', true)));
  }
  syncB(); runL();

  // ======================= Leontief =======================
  const edC = matrixEditor('#e-C', { label: 'C', rows: 3, cols: 3, value: [['.5', '.4', '.2'], ['.2', '.3', '.1'], ['.1', '.1', '.3']], resizable: true, maxR: 6, maxC: 6, onChange: () => runE() });
  const edD = matrixEditor('#e-d', { label: '\\mathbf{d}', rows: 3, cols: 1, value: [[50], [30], [20]], resizable: false, onChange: () => runE() });
  function runE() {
    const out = $('#e-out'); guard(out, () => {
      const C = edC.get(); const n = C.length; if (C[0].length !== n) throw new Error('C debe ser cuadrada.');
      if (edD.rows !== n) { edD.set(Array.from({ length: n }, (_, i) => [edD.strings()[i] ? edD.strings()[i][0] : '10'])); return; }
      const d = edD.get().map((x) => x[0]); out.replaceChildren();
      const IC = add(identity(n), C, -1); const s = solveAug(IC.map((r, i) => r.concat([d[i]])));
      const colsums = C[0].map((_, j) => C.reduce((a, r) => a.add(r[j]), Fr.ZERO));
      out.append(h('div', { class: 'mathbox' }, T(`(I-C)\\mathbf{x}=\\mathbf{d}:\\quad ${texM(IC)}\\mathbf{x}=${texV(d)}`, true)));
      if (!s.consistent || !s.unique) { out.append(h('p', { class: 'err' }, 'I − C no es invertible: no hay una producción única.')); return; }
      out.append(h('div', { class: 'mathbox' }, T(`\\mathbf{x}=${texV(s.part)}\\approx${texV(s.part.map((v) => v.toNumber()), { fmt: (v) => fmt(v, 2) })}`, true)));
      out.append(h('p', { class: colsums.every((c) => c.cmp(1) < 0) ? 'muted' : 'err' }, 'Sumas de columnas de C: ', colsums.map((c) => fmt(c.toNumber(), 3)).join(', '), colsums.every((c) => c.cmp(1) < 0) ? ' (todas < 1: la serie converge).' : ' (alguna ≥ 1: la serie puede no converger).'));
      const Cn = toNums(C), dn = d.map((v) => v.toNumber()); let term = dn.slice(), acc = dn.slice(); const rows = [[0, acc.slice()]];
      for (let k = 1; k <= 12; k++) { term = Cn.map((r) => r.reduce((a, v, j) => a + v * term[j], 0)); acc = acc.map((v, i) => v + term[i]); if (k <= 5 || k % 3 === 0) rows.push([k, acc.slice()]); }
      const tb = h('table', { class: 'data' }, h('tr', {}, h('th', {}, 'm'), ...dn.map((_, i) => h('th', {}, `x${i + 1} ≈ (I + C + ⋯ + Cᵐ)d`))));
      rows.forEach(([k, v]) => tb.append(h('tr', {}, h('td', {}, String(k)), ...v.map((x) => h('td', {}, fmt(x, 2))))));
      out.append(h('div', { class: 'tablebox' }, tb));
    });
  }
  runE();

  // ======================= Coordenadas homogéneas =======================
  const shapeN = [[0, 0], [0.5, 0], [0.5, 1.4], [1.5, 0], [2, 0], [2, 2.2], [1.5, 2.2], [1.5, 0.8], [0.5, 2.2], [0, 2.2]];
  let list = [{ type: 'rot', p: [30] }, { type: 'tr', p: [2, 1] }];
  const M3 = (t) => { const [a, b] = t.p; switch (t.type) {
    case 'tr': return [[1, 0, a], [0, 1, b], [0, 0, 1]];
    case 'rot': { const r = (a * Math.PI) / 180; return [[Math.cos(r), -Math.sin(r), 0], [Math.sin(r), Math.cos(r), 0], [0, 0, 1]]; }
    case 'sc': return [[a, 0, 0], [0, b ?? a, 0], [0, 0, 1]];
    case 'sh': return [[1, a, 0], [0, 1, 0], [0, 0, 1]];
    case 'rx': return [[1, 0, 0], [0, -1, 0], [0, 0, 1]];
    case 'ry': return [[-1, 0, 0], [0, 1, 0], [0, 0, 1]]; } };
  const nameT = (t) => ({ tr: `Traslación (${t.p[0]}, ${t.p[1]})`, rot: `Rotación ${t.p[0]}°`, sc: `Escala (${t.p[0]}, ${t.p[1]})`, sh: `Corte horizontal k = ${t.p[0]}`, rx: 'Reflexión sobre el eje x', ry: 'Reflexión sobre el eje y' })[t.type];
  const ph = new Plane('#h-cv', { span: 9 });
  const apply3 = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1] + M[0][2], M[1][0] * p[0] + M[1][1] * p[1] + M[1][2]];
  ph.drawFn = (c, p) => {
    const P = p.P; p.poly(shapeN, alpha(P.muted, 0.15), P.muted, 1.5);
    let M = LA.toNums(identity(3)).map((r) => r.map(Number));
    list.forEach((t, i) => { M = LA.mulN(M3(t), M); const pts = shapeN.map((q) => apply3(M, q)); if (i < list.length - 1) p.poly(pts, null, alpha(P.e, 0.55), 1.2); else p.poly(pts, alpha(P.d, 0.18), P.d, 2.2); });
  };
  function runH() {
    const lb = $('#h-list'); lb.replaceChildren();
    if (!list.length) lb.append(h('p', { class: 'muted' }, 'Sin transformaciones: la figura queda igual.'));
    list.forEach((t, i) => lb.append(h('div', { class: 'row' }, h('span', { class: 'step-num' }, String(i + 1)), h('span', {}, nameT(t)),
      h('button', { class: 'chip', type: 'button', 'aria-label': 'Subir', disabled: i === 0, onclick: () => { [list[i - 1], list[i]] = [list[i], list[i - 1]]; runH(); } }, '↑'),
      h('button', { class: 'chip', type: 'button', 'aria-label': 'Quitar', onclick: () => { list.splice(i, 1); runH(); } }, '✕'))));
    let M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]; list.forEach((t) => { M = LA.mulN(M3(t), M); });
    const tm = (A) => `\\begin{bmatrix}${A.map((r) => r.map((v) => fmt(v, 3)).join('&')).join('\\\\')}\\end{bmatrix}`;
    const prod = list.map((_, i) => `T_{${list.length - i}}`).join('') || 'I';
    $('#h-mat').replaceChildren(h('div', { class: 'lbl' }, 'Matriz compuesta (se aplica primero T₁)'), h('div', { class: 'mathbox' }, T(`${prod}=${tm(M)}`, true)));
    ph.draw();
  }
  $('#h-type').onchange = () => { const t = $('#h-type').value; $('#h-p1').hidden = ['rx', 'ry'].includes(t); $('#h-p2').hidden = !['tr', 'sc'].includes(t); };
  $('#h-add').onclick = () => { try { const t = $('#h-type').value; const p = [Fr.parse($('#h-p1').value || '0').toNumber(), Fr.parse($('#h-p2').value || '0').toNumber()]; list.push({ type: t, p }); runH(); } catch (e) { $('#h-mat').replaceChildren(h('p', { class: 'err' }, 'Parámetro no válido: ' + e.message)); } };
  $('#h-clear').onclick = () => { list = []; runH(); };
  runH();

  // ======================= Subespacios =======================
  const edS = matrixEditor('#s-ed', { label: 'A', rows: 3, cols: 5, value: [[-3, 6, -1, 1, -7], [1, -2, 2, 3, -1], [2, -4, 5, 8, -4]], maxR: 7, maxC: 7,
    presets: [{ name: 'Ej. 2.8 / 4.2', value: [[-3, 6, -1, 1, -7], [1, -2, 2, 3, -1], [2, -4, 5, 8, -4]] }, { name: 'Rango completo', value: [[1, 2], [3, 4], [5, 7]] }], onChange: () => runS() });
  function runS() {
    const out = $('#s-out'); const A = guard(out, () => edS.get()); if (!A) return; out.replaceChildren();
    const S = subspaces(A); const n = A[0].length, m = A.length;
    out.append(h('div', { class: 'mathbox' }, T(`A\\sim${texM(S.res.R, { pivots: S.res.pivots })}`, true)));
    const basisTex = (B) => (B.length ? `\\left\\{${B.map((v) => texV(v)).join(',\\ ')}\\right\\}` : '\\{\\mathbf{0}\\}\\ (\\text{base vacía})');
    out.append(h('div', { class: 'lbl' }, `Base de Col A (columnas pivote ${S.pivotCols.map((j) => j + 1).join(', ') || '—'} de A) — subespacio de ℝ${sup(m)}`), h('div', { class: 'mathbox' }, T(basisTex(S.colBasis), true)),
      h('div', { class: 'lbl' }, `Base de Nul A — subespacio de ℝ${sup(n)}`), h('div', { class: 'mathbox' }, T(basisTex(S.nullBasis), true)),
      h('div', { class: 'lbl' }, 'Base de Fil A (filas no nulas de la forma escalonada, sección 4.6)'), h('div', { class: 'mathbox' }, T(basisTex(S.rowBasis.map((r) => r)), true)),
      h('p', { class: 'verdict' }, T(`\\operatorname{rango}A+\\dim\\operatorname{Nul}A=${S.rank}+${S.nullBasis.length}=${n}`), ' ✓ (teorema del rango)'));
  }
  runS();

  UI.chrome();
});
