/* Capítulo 7: espectral, formas cuadráticas, optimización restringida, SVD, PCA */
window.addEventListener('DOMContentLoaded', () => {
  const { $, h, T, matrixEditor, Plane, slider, alpha, fmt, guard } = UI;
  const { F, texM, texV, eigen, gramSchmidt, dot, fTex, toNums, jacobiEig, svd, transpose, mul } = LA;
  const tm = (A, d = 4) => `\\begin{bmatrix}${A.map((r) => r.map((v) => fmt(v, d)).join('&')).join('\\\\')}\\end{bmatrix}`;

  // ======================= Espectral =======================
  const edS = matrixEditor('#sp-ed', { label: 'A = A^{T}', rows: 3, cols: 3, value: [[3, -2, 4], [-2, 6, 2], [4, 2, 3]], maxR: 6, maxC: 6,
    presets: [{ name: 'Ej. 7.1 (λ = 7, 7, −2)', value: [[3, -2, 4], [-2, 6, 2], [4, 2, 3]] }, { name: 'Ej. 7.1 (valores distintos)', value: [[6, -2, -1], [-2, 6, -1], [-1, -1, 5]] }, { name: '2×2', value: [[7, 2], [2, 4]] }, { name: 'Valores irracionales', value: [[1, 2], [2, 2]] }], onChange: () => runS() });
  function runS() {
    const out = $('#sp-out'); const A = guard(out, () => edS.get()); if (!A) return; out.replaceChildren(); const n = A.length;
    if (A[0].length !== n || !A.every((r, i) => r.every((v, j) => v.eq(A[j][i])))) { out.append(h('p', { class: 'err' }, 'La matriz debe ser simétrica (a₍ᵢⱼ₎ = a₍ⱼᵢ₎).')); return; }
    const E = eigen(A);
    if (E.groups.every((g) => g.exact)) {
      const us = []; const parts = [];
      const toInt = (v) => { const g = (a, b) => (b ? g(b, a % b) : a); let L = 1n; v.forEach((x) => { L = (L * x.d) / g(L, x.d); }); let w = v.map((x) => x.mul(new Fr(L))); let G = 0n; w.forEach((x) => { G = g(G, x.n < 0n ? -x.n : x.n); }); return G > 1n ? w.map((x) => x.div(new Fr(G))) : w; };
      E.groups.forEach((g) => { const ob = gramSchmidt(g.vectors).basis; ob.forEach((v) => { us.push({ v: toInt(v), l: g.value }); }); });
      out.append(h('div', { class: 'lbl' }, 'Valores propios y vectores propios ortogonales'));
      us.forEach(({ v, l }, i) => out.append(h('div', { class: 'mathbox' }, T(`\\lambda_{${i + 1}}=${fTex(l)}:\\quad\\mathbf{u}_{${i + 1}}=\\frac{1}{\\sqrt{${fTex(dot(v, v))}}}${texV(v)}`, true))));
      out.append(h('p', { class: 'muted' }, 'Dentro de un espacio propio de dimensión mayor que 1 se aplicó Gram–Schmidt para obtener vectores ortogonales.'));
      const P = Array.from({ length: n }, (_, i) => us.map(({ v }) => v[i].toNumber() / Math.sqrt(dot(v, v).toNumber())));
      out.append(h('div', { class: 'mathbox' }, T(`P\\approx${tm(P)},\\quad D=\\operatorname{diag}(${us.map((u) => fTex(u.l)).join(',\\,')}),\\quad P^{T}P=I`, true)));
      us.forEach(({ v, l }, i) => { const vv = dot(v, v); parts.push(`${fTex(l)}${texM(v.map((a) => v.map((b) => a.mul(b).div(vv))))}`); });
      out.append(h('div', { class: 'lbl' }, 'Descomposición espectral (exacta)'), h('div', { class: 'mathbox' }, T(`A=${parts.join('+').replace(/\+-/g, '-')}`, true)));
    } else {
      const R = jacobiEig(toNums(A)); const P = Array.from({ length: n }, (_, i) => R.vectors.map((v) => v[i]));
      out.append(h('p', { class: 'muted' }, 'Los valores propios no son racionales; se muestran aproximaciones (método de Jacobi).'),
        h('div', { class: 'mathbox' }, T(`D\\approx\\operatorname{diag}(${R.values.map((v) => fmt(v, 4)).join(',\\,')}),\\quad P\\approx${tm(P)}`, true)));
    }
  }
  runS();

  // ======================= Formas cuadráticas =======================
  const Q = { a: 5, b: -2, c: 5 };
  const box = $('#fq-sl');
  ['a', 'b', 'c'].forEach((k) => slider(box, { tex: k, min: -6, max: 6, step: 0.5, value: Q[k], onInput: (v) => { Q[k] = v; runQ(); } }));
  const pq = new Plane('#fq-cv', { span: 6 }); pq.panEnabled = false;
  function eigSym(a, b, c) { const R = jacobiEig([[a, b], [b, c]]); return R; }
  function contours(p, f, levels, colorOf) { // marching squares
    const c = p.ctx; const { x0, x1, y0, y1 } = p.bounds; const nx = 140, ny = Math.round(140 * (y1 - y0) / (x1 - x0)); const dx = (x1 - x0) / nx, dy = (y1 - y0) / ny;
    const G = []; for (let j = 0; j <= ny; j++) { const row = []; for (let i = 0; i <= nx; i++) row.push(f(x0 + i * dx, y0 + j * dy)); G.push(row); }
    levels.forEach((L) => { c.save(); c.strokeStyle = colorOf(L); c.lineWidth = L === 0 ? 1.2 : 1.8; c.beginPath();
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const v = [G[j][i] - L, G[j][i + 1] - L, G[j + 1][i + 1] - L, G[j + 1][i] - L]; const P0 = [[x0 + i * dx, y0 + j * dy], [x0 + (i + 1) * dx, y0 + j * dy], [x0 + (i + 1) * dx, y0 + (j + 1) * dy], [x0 + i * dx, y0 + (j + 1) * dy]];
        const pts = []; for (let e = 0; e < 4; e++) { const a = v[e], b = v[(e + 1) % 4]; if ((a < 0) !== (b < 0)) { const t = a / (a - b); const A0 = P0[e], B0 = P0[(e + 1) % 4]; pts.push([A0[0] + t * (B0[0] - A0[0]), A0[1] + t * (B0[1] - A0[1])]); } }
        for (let k = 0; k + 1 < pts.length; k += 2) { c.moveTo(p.X(pts[k][0]), p.Y(pts[k][1])); c.lineTo(p.X(pts[k + 1][0]), p.Y(pts[k + 1][1])); }
      } c.stroke(); c.restore(); });
  }
  pq.drawFn = (c, p) => {
    const P = p.P, { a, b, c: cc } = Q; const f = (x, y) => a * x * x + 2 * b * x * y + cc * y * y;
    const levels = [-16, -8, -4, -2, -1, 1, 2, 4, 8, 16]; contours(p, f, levels, (L) => (L > 0 ? alpha(P.a, 0.85) : alpha(P.b, 0.85)));
    const R = eigSym(a, b, cc); R.vectors.forEach((v, i) => { p.line([0, 0], v, alpha(P.c, 0.7), 2, [6, 4]); p.arrow([0, 0], v, P.c, `u${i + 1}`); });
  };
  function runQ() {
    pq.draw(); const { a, b, c } = Q; const R = eigSym(a, b, c); const [l1, l2] = R.values;
    const tol = 1e-9; const kind = l1 > tol && l2 > tol ? 'Definida positiva' : l1 < -tol && l2 < -tol ? 'Definida negativa' : l1 > tol && l2 < -tol ? 'Indefinida' : (Math.abs(l1) <= tol && Math.abs(l2) <= tol ? 'Nula' : l1 >= -tol && l2 >= -tol ? 'Semidefinida positiva' : 'Semidefinida negativa');
    const shape = kind.startsWith('Definida') ? 'elipses' : kind === 'Indefinida' ? 'hipérbolas' : 'pares de rectas paralelas';
    const qtex = `${fmt(a)}x_1^2${b < 0 ? '-' : '+'}${fmt(Math.abs(2 * b))}x_1x_2${c < 0 ? '-' : '+'}${fmt(Math.abs(c))}x_2^2`;
    $('#fq-out').replaceChildren(h('div', { class: 'mathbox' }, T(`Q(\\mathbf{x})=${qtex},\\quad A=\\begin{bmatrix}${fmt(a)}&${fmt(b)}\\\\${fmt(b)}&${fmt(c)}\\end{bmatrix}`, true)),
      h('div', { class: 'mathbox' }, T(`\\lambda_1\\approx${fmt(l1, 4)},\\ \\lambda_2\\approx${fmt(l2, 4)}\\quad\\Rightarrow\\quad Q=${fmt(l1, 4)}y_1^2${l2 < 0 ? '-' : '+'}${fmt(Math.abs(l2), 4)}y_2^2`, true)),
      h('p', { class: 'verdict' }, h('span', { class: 'badge' }, kind), ` Las curvas de nivel son ${shape}; los ejes principales son las direcciones de los vectores propios.`));
  }
  runQ();

  // ======================= Optimización restringida =======================
  const O = { A: [[3, 2], [2, 0]], th: 0.4 };
  const edO = matrixEditor('#op-ed', { label: 'A = A^{T}', rows: 2, cols: 2, value: O.A, resizable: false, presets: [{ name: 'Diagonal', value: [[9, 0], [0, 4]] }, { name: 'Con término cruzado', value: [[3, 2], [2, 0]] }, { name: 'Indefinida', value: [[1, 3], [3, 1]] }],
    onChange: () => { try { const A = toNums(edO.get()); if (Math.abs(A[0][1] - A[1][0]) > 1e-12) { $('#op-out').replaceChildren(h('p', { class: 'err' }, 'A debe ser simétrica.')); return; } O.A = A; } catch (e) { return; } runO(); } });
  const po = new Plane('#op-cv', { span: 3.2 }); po.panEnabled = false;
  const qv = (x) => { const A = O.A; return A[0][0] * x[0] ** 2 + 2 * A[0][1] * x[0] * x[1] + A[1][1] * x[1] ** 2; };
  po.addHandle({ get: () => [Math.cos(O.th), Math.sin(O.th)], set: (x, y) => { O.th = Math.atan2(y, x); }, color: (P) => P.d });
  po.onDrag = () => runO(false);
  po.drawFn = (c, p) => {
    const P = p.P; const circ = Array.from({ length: 121 }, (_, k) => [Math.cos(k * Math.PI / 60), Math.sin(k * Math.PI / 60)]);
    const vals = circ.map(qv); const lo = Math.min(...vals), hi = Math.max(...vals);
    for (let k = 0; k < 120; k++) { const t = (vals[k] - lo) / (hi - lo || 1); c.strokeStyle = t > 0.5 ? alpha(P.a, 0.25 + 0.75 * (t - 0.5) * 2) : alpha(P.b, 0.25 + 0.75 * (0.5 - t) * 2); c.lineWidth = 6; c.beginPath(); c.moveTo(p.X(circ[k][0]), p.Y(circ[k][1])); c.lineTo(p.X(circ[k + 1][0]), p.Y(circ[k + 1][1])); c.stroke(); }
    const R = jacobiEig(O.A); R.vectors.forEach((v, i) => { p.arrow([0, 0], v, i ? P.b : P.a, i ? 'mín' : 'máx'); p.arrow([0, 0], [-v[0], -v[1]], alpha(i ? P.b : P.a, 0.4)); });
    p.arrow([0, 0], [Math.cos(O.th), Math.sin(O.th)], P.d, 'x');
  };
  const po2 = new Plane('#op-cv2', { span: 8 }); po2.panEnabled = false;
  po2.drawFn = (c, p) => { const P = p.P; p.curve((t) => (t >= 0 && t <= 2 * Math.PI ? qv([Math.cos(t), Math.sin(t)]) : NaN), P.d, 2); const R = jacobiEig(O.A); R.values.forEach((l, i) => p.line([0, l], [1, 0], alpha(i ? P.b : P.a, 0.7), 1.5, [5, 4])); p.point([((O.th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), qv([Math.cos(O.th), Math.sin(O.th)])], P.d, 5); };
  function runO(full = true) {
    po.draw(); const R = jacobiEig(O.A); const vals = R.values; const x = [Math.cos(O.th), Math.sin(O.th)];
    const mx = Math.max(...vals.map(Math.abs), 1); po2.view.cx = Math.PI; po2.view.cy = (vals[0] + vals[1]) / 2; po2.view.span = Math.max(7, (vals[0] - vals[1]) * 2.2 + 1); po2.draw(); void mx;
    $('#op-hud').textContent = `x = (${fmt(x[0], 3)}, ${fmt(x[1], 3)})\nQ(x) = ${fmt(qv(x), 4)}`;
    if (!full) return;
    $('#op-out').replaceChildren(h('div', { class: 'mathbox' }, T(`\\max_{\\|\\mathbf{x}\\|=1}Q=\\lambda_1\\approx${fmt(vals[0], 4)}\\ \\text{en}\\ \\pm(${fmt(R.vectors[0][0], 3)},\\,${fmt(R.vectors[0][1], 3)})`, true)),
      h('div', { class: 'mathbox' }, T(`\\min_{\\|\\mathbf{x}\\|=1}Q=\\lambda_2\\approx${fmt(vals[1], 4)}\\ \\text{en}\\ \\pm(${fmt(R.vectors[1][0], 3)},\\,${fmt(R.vectors[1][1], 3)})`, true)),
      h('p', { class: 'muted' }, 'La gráfica de abajo muestra Q(cos θ, sen θ) para θ entre 0 y 2π; las líneas discontinuas son λ₁ y λ₂.'));
  }
  runO();

  // ======================= SVD 2×2 visual =======================
  const V2 = { A: [[3, 2], [2, 3]], t: 3 };
  const ed2 = matrixEditor('#sv-ed2', { label: 'A\\ (2\\times2)', rows: 2, cols: 2, value: [[2, 3], [0, 2]], resizable: false, presets: [{ name: 'Corte', value: [[2, 3], [0, 2]] }, { name: 'Simétrica', value: [[3, 2], [2, 3]] }, { name: 'Singular (rango 1)', value: [[1, 2], [2, 4]] }, { name: 'Rotación', value: [['0.6', '-0.8'], ['0.8', '0.6']] }],
    onChange: () => { try { V2.A = toNums(ed2.get()); } catch (e) { return; } runV2(); } });
  V2.A = [[2, 3], [0, 2]];
  slider('#sv-sl', { tex: 't\\ (0\\to V^{T}\\to\\Sigma\\to U)', min: 0, max: 3, step: 0.01, value: 3, onInput: (v) => { V2.t = v; pv.draw(); } });
  const pv = new Plane('#sv-cv', { span: 10 }); pv.panEnabled = false;
  function svd2(A) { const S = svd(A); let V = [[S.V[0][0], S.V[1][0]], [S.V[0][1], S.V[1][1]]]; let U = [[S.U[0][0], S.U[1] ? S.U[1][0] : 0], [S.U[0][1], S.U[1] ? S.U[1][1] : 0]];
    // forzar det(U), det(V) = +1 si es posible, para que sean rotaciones
    const dV = V[0][0] * V[1][1] - V[0][1] * V[1][0]; if (dV < 0) { V = V.map((r) => [r[0], -r[1]]); U = U.map((r) => [r[0], -r[1]]); }
    return { s: S.sigma.slice(0, 2), U, V }; }
  const rot = (M, f) => { const a = Math.atan2(M[1][0], M[0][0]) * f; const refl = M[0][0] * M[1][1] - M[0][1] * M[1][0] < 0; return refl && f < 1 ? null : [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]]; };
  const mm = (A, B) => LA.mulN(A, B); const app = (M, v) => [M[0][0] * v[0] + M[0][1] * v[1], M[1][0] * v[0] + M[1][1] * v[1]];
  function stageM(t) { const { s, U, V } = svd2(V2.A); const Vt = [[V[0][0], V[1][0]], [V[0][1], V[1][1]]]; const I = [[1, 0], [0, 1]];
    const lerp = (A, B, f) => A.map((r, i) => r.map((v, j) => v + (B[i][j] - v) * f));
    const Rv = (f) => rot(Vt, f) || lerp(I, Vt, f);
    if (t <= 1) return Rv(t);
    const Sg = (f) => [[1 + (s[0] - 1) * f, 0], [0, 1 + (s[1] - 1) * f]];
    if (t <= 2) return mm(Sg(t - 1), Vt);
    const Ru = rot(U, t - 2) || lerp(I, U, t - 2); return mm(Ru, mm(Sg(1), Vt)); }
  pv.drawFn = (c, p) => {
    const P = p.P; const M = stageM(V2.t); const circ = Array.from({ length: 121 }, (_, k) => [Math.cos(k * Math.PI / 60), Math.sin(k * Math.PI / 60)]);
    p.poly(circ, null, alpha(P.ink, 0.3), 1, false); p.poly(circ.map((v) => app(M, v)), alpha(P.e, 0.1), P.e, 2, false);
    const { s, U, V } = svd2(V2.A); [0, 1].forEach((i) => { const v = [V[0][i], V[1][i]]; p.arrow([0, 0], app(M, v), i ? P.b : P.a, V2.t >= 2.999 ? (i ? 'σ₂u₂' : 'σ₁u₁') : (i ? 'imagen de v₂' : 'imagen de v₁')); });
    void s; void U;
  };
  function runV2() {
    pv.draw(); const { s, U, V } = svd2(V2.A);
    $('#sv-out2').replaceChildren(h('div', { class: 'mathbox' }, T(`U\\approx${tm(U, 3)},\\ \\Sigma\\approx${tm([[s[0], 0], [0, s[1]]], 3)},\\ V^{T}\\approx${tm([[V[0][0], V[1][0]], [V[0][1], V[1][1]]], 3)}`, true)),
      h('p', { class: 'muted' }, 't de 0 a 1: rotación por Vᵀ · de 1 a 2: estiramiento por Σ · de 2 a 3: rotación por U.'));
  }
  runV2();

  // ======================= SVD m×n =======================
  const edV = matrixEditor('#sv-ed', { label: 'A\\ (m\\times n)', rows: 2, cols: 3, value: [[4, 11, 14], [8, 7, -2]], maxR: 6, maxC: 6, presets: [{ name: 'Ej. 7.4 (2×3)', value: [[4, 11, 14], [8, 7, -2]] }, { name: 'Ej. 7.4 (3×2)', value: [[1, -1], [-2, 2], [2, -2]] }, { name: 'Rango completo 3×3', value: [[2, 0, 1], [1, 3, 0], [0, 1, 4]] }], onChange: () => runV() });
  function runV() {
    const out = $('#sv-out'); const A = guard(out, () => toNums(edV.get())); if (!A) return; out.replaceChildren();
    const m = A.length, n = A[0].length; const S = svd(A); const sig = S.sigma.map((x, i) => (i >= Math.min(m, n) || x < 1e-7 * Math.max(...S.sigma, 1e-300) ? 0 : x)); const r = sig.filter((x) => x > 0).length;
    const Sm = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? sig[i] : 0))); const Um = Array.from({ length: m }, (_, i) => S.U.map((u) => u[i])); const Vt = S.V;
    out.append(h('div', { class: 'mathbox' }, T(`\\sigma=${sig.slice(0, Math.min(m, n)).map((x) => fmt(x, 4)).join(',\\ ')}\\quad(\\text{rango }${r})`, true)),
      h('div', { class: 'mathbox' }, T(`A=U\\Sigma V^{T}\\approx${tm(Um, 3)}${tm(Sm, 3)}${tm(Vt, 3)}`, true)));
    if (r) { const Ur = Um.map((row) => row.slice(0, r)); const Vr = Array.from({ length: n }, (_, i) => Vt.slice(0, r).map((v) => v[i])); const Dinv = Array.from({ length: r }, (_, i) => Array.from({ length: r }, (_, j) => (i === j ? 1 / sig[i] : 0)));
      const Ap = LA.mulN(LA.mulN(Vr, Dinv), Ur[0].map((_, j) => Ur.map((row) => row[j])));
      out.append(h('div', { class: 'lbl' }, 'Seudoinversa de Moore–Penrose'), h('div', { class: 'mathbox' }, T(`A^{+}=V_rD^{-1}U_r^{T}\\approx${tm(Ap, 4)}`, true)));
      if (r === Math.min(m, n) && m === n) out.append(h('p', { class: 'muted' }, `Número de condición σ₁/σₙ ≈ ${fmt(sig[0] / sig[n - 1], 4)}.`)); }
    out.append(h('p', { class: 'muted' }, 'Los signos de las columnas de U y V pueden diferir de los del libro: cada par (uᵢ, vᵢ) se puede cambiar de signo a la vez.'));
  }
  runV();

  // ======================= PCA =======================
  const PC = { ang: 30, s1: 2.5, s2: 0.8, pts: [] };
  const sb = $('#pc-sl');
  slider(sb, { label: 'ángulo (°)', min: -90, max: 90, step: 1, value: 30, onInput: (v) => { PC.ang = v; } });
  slider(sb, { label: 'dispersión 1', min: 0.2, max: 4, step: 0.1, value: 2.5, onInput: (v) => { PC.s1 = v; } });
  slider(sb, { label: 'dispersión 2', min: 0.1, max: 4, step: 0.1, value: 0.8, onInput: (v) => { PC.s2 = v; } });
  const pp = new Plane('#pc-cv', { span: 14 }); pp.panEnabled = false;
  pp.onClick = (pt) => { PC.pts.push(pt); runPc(); };
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  function gen() { const a = PC.ang * Math.PI / 180; PC.pts = Array.from({ length: 80 }, () => { const x = gauss() * PC.s1, y = gauss() * PC.s2; return [1 + x * Math.cos(a) - y * Math.sin(a), 0.5 + x * Math.sin(a) + y * Math.cos(a)]; }); runPc(); }
  let st = null;
  pp.drawFn = (c, p) => { const P = p.P; PC.pts.forEach((q) => p.point(q, alpha(P.c, 0.75), 3.5)); if (st) { st.vecs.forEach((v, i) => { const L = 2 * Math.sqrt(Math.max(st.vals[i], 0)); p.arrow(st.mean, [st.mean[0] + v[0] * L, st.mean[1] + v[1] * L], i ? P.b : P.a, i ? 'CP2' : 'CP1'); p.arrow(st.mean, [st.mean[0] - v[0] * L, st.mean[1] - v[1] * L], alpha(i ? P.b : P.a, 0.5)); }); p.point(st.mean, P.ink, 4); } };
  function runPc() {
    const out = $('#pc-out'); out.replaceChildren(); const N = PC.pts.length;
    if (N < 2) { st = null; pp.draw(); out.append(h('p', { class: 'muted' }, 'Hacen falta al menos 2 puntos.')); return; }
    const mean = [PC.pts.reduce((s, q) => s + q[0], 0) / N, PC.pts.reduce((s, q) => s + q[1], 0) / N];
    const B = PC.pts.map((q) => [q[0] - mean[0], q[1] - mean[1]]); const S = [[0, 0], [0, 0]]; B.forEach((b) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) S[i][j] += b[i] * b[j] / (N - 1); });
    const R = jacobiEig(S); st = { mean, vals: R.values, vecs: R.vectors }; pp.draw(); const tot = R.values[0] + R.values[1];
    out.append(h('div', { class: 'mathbox' }, T(`\\bar{\\mathbf{x}}\\approx(${fmt(mean[0], 3)},\\,${fmt(mean[1], 3)}),\\quad S\\approx${tm(S, 3)}`, true)),
      h('div', { class: 'mathbox' }, T(`\\lambda_1\\approx${fmt(R.values[0], 3)},\\ \\lambda_2\\approx${fmt(R.values[1], 3)},\\quad\\mathbf{u}_1\\approx(${fmt(R.vectors[0][0], 3)},\\,${fmt(R.vectors[0][1], 3)})`, true)),
      h('p', {}, 'La 1.ª componente explica el ', h('b', {}, fmt(100 * R.values[0] / (tot || 1), 1) + ' %'), ' de la varianza total (traza de S = ', fmt(tot, 3), '). Las flechas miden 2 desviaciones típicas.'));
  }
  $('#pc-gen').onclick = gen; $('#pc-clear').onclick = () => { PC.pts = []; runPc(); };
  gen();

  UI.chrome();
});
