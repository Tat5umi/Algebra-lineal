/* Álgebra lineal: algoritmos exactos (fracciones) con registro de pasos, y numéricos donde hace falta.
   Notación de filas como en la edición en español de Lay: F_i. */
(function (global) {
  'use strict';
  const Fr = global.Fr;
  const F = (v) => Fr.of(v);

  // ---------------- utilidades de matrices exactas ----------------
  const zeros = (m, n) => Array.from({ length: m }, () => Array.from({ length: n }, () => Fr.ZERO));
  const identity = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? Fr.ONE : Fr.ZERO)));
  const clone = (A) => A.map((r) => r.slice());
  const shape = (A) => [A.length, A[0] ? A[0].length : 0];
  const fromNums = (A) => A.map((r) => r.map((v) => F(v)));
  const toNums = (A) => A.map((r) => r.map((v) => (v instanceof Fr ? v.toNumber() : v)));
  const transpose = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  const col = (A, j) => A.map((r) => r[j]);
  const hcat = (A, B) => A.map((r, i) => r.concat(B[i]));
  function mul(A, B) {
    const [m, n] = shape(A), [n2, p] = shape(B);
    if (n !== n2) throw new Error(`No se pueden multiplicar: A es ${m}×${n} y B es ${n2}×${p}`);
    const C = zeros(m, p);
    for (let i = 0; i < m; i++) for (let j = 0; j < p; j++) { let s = Fr.ZERO; for (let k = 0; k < n; k++) s = s.add(A[i][k].mul(B[k][j])); C[i][j] = s; }
    return C;
  }
  function add(A, B, sgn = 1) {
    const [m, n] = shape(A), [m2, n2] = shape(B);
    if (m !== m2 || n !== n2) throw new Error(`Tamaños distintos: ${m}×${n} y ${m2}×${n2}`);
    return A.map((r, i) => r.map((v, j) => (sgn > 0 ? v.add(B[i][j]) : v.sub(B[i][j]))));
  }
  const scale = (A, k) => A.map((r) => r.map((v) => v.mul(k)));
  const eqM = (A, B) => A.length === B.length && A.every((r, i) => r.length === B[i].length && r.every((v, j) => v.eq(B[i][j])));
  const isZeroRow = (r) => r.every((v) => v.isZero());
  function matPow(A, k) { let R = identity(A.length); for (let i = 0; i < k; i++) R = mul(R, A); return R; }
  const dot = (u, v) => u.reduce((s, x, i) => s.add(x.mul(v[i])), Fr.ZERO);

  // ---------------- LaTeX ----------------
  const fTex = (v) => (v instanceof Fr ? v.tex() : numTex(v));
  function numTex(x, digits = 4) {
    if (typeof x !== 'number') return String(x);
    if (!isFinite(x)) return '\\text{—}';
    if (Math.abs(x) < 1e-12) return '0';
    const a = Math.abs(x);
    if (a >= 1e5 || a < 1e-4) { const e = Math.floor(Math.log10(a)); const m = x / 10 ** e; return `${parseFloat(m.toFixed(3))}\\cdot 10^{${e}}`; }
    return String(parseFloat(x.toFixed(digits)));
  }
  /* opts: aug (nº de columnas antes de la barra), pivots [[i,j]], hlRows, hlCols, hlCells [[i,j]] */
  function texM(A, opts = {}) {
    const [m, n] = shape(A);
    if (!m) return '\\left[\\;\\right]';
    const aug = opts.aug;
    const spec = aug ? 'r'.repeat(aug) + '|' + 'r'.repeat(n - aug) : 'r'.repeat(n);
    const piv = new Set((opts.pivots || []).map(([i, j]) => i + ',' + j));
    const hlr = new Set(opts.hlRows || []), hlc = new Set(opts.hlCols || []), hlx = new Set((opts.hlCells || []).map(([i, j]) => i + ',' + j));
    const rows = A.map((r, i) => r.map((v, j) => {
      const t = opts.fmt ? opts.fmt(v) : fTex(v);
      if (piv.has(i + ',' + j)) return `\\htmlClass{pv}{${t}}`;
      if (hlx.has(i + ',' + j)) return `\\htmlClass{hx}{${t}}`;
      if (hlr.has(i) || hlc.has(j)) return `\\htmlClass{hl}{${t}}`;
      return t;
    }).join(' & ')).join(' \\\\ ');
    const frac = /\\frac/.test(rows);
    return `${frac ? '{\\def\\arraystretch{1.65}' : ''}\\left[\\begin{array}{${spec}}${rows}\\end{array}\\right]${frac ? '}' : ''}`;
  }
  const texV = (v, opts) => texM(v.map((x) => [x]), opts);
  const texVrow = (v) => `(${v.map(fTex).join(',\\,')})`;

  // ---------------- reducción por filas con pasos ----------------
  const opTex = {
    swap: (s) => `F_{${s.i + 1}} \\leftrightarrow F_{${s.j + 1}}`,
    scale: (s) => `F_{${s.i + 1}} \\to ${s.k.coefTex()}F_{${s.i + 1}}`.replace('\\to -F', '\\to -F'),
    repl: (s) => { const k = s.k; const sg = k.sign() < 0 ? '-' : '+'; const a = k.abs(); return `F_{${s.i + 1}} \\to F_{${s.i + 1}} ${sg} ${a.isOne() ? '' : a.tex()}F_{${s.j + 1}}`; },
  };
  function applyOp(A, s) {
    const B = clone(A);
    if (s.type === 'swap') { [B[s.i], B[s.j]] = [B[s.j], B[s.i]]; }
    else if (s.type === 'scale') { B[s.i] = B[s.i].map((v) => v.mul(s.k)); }
    else if (s.type === 'repl') { B[s.i] = B[s.i].map((v, c) => v.add(B[s.j][c].mul(s.k))); }
    return B;
  }
  /* Algoritmo de reducción por filas (sección 1.2): fase progresiva y regresiva.
     limitCols: solo busca pivotes en las primeras limitCols columnas (por defecto todas). */
  function rrefSteps(A0, opts = {}) {
    let A = clone(A0); const [m, n] = shape(A); const steps = []; const pivots = [];
    const limit = opts.limitCols ?? n;
    const push = (s, phase, note) => { A = applyOp(A, s); steps.push(Object.assign({}, s, { tex: opTex[s.type](s), M: clone(A), phase, note })); };
    let r = 0;
    for (let c = 0; c < limit && r < m; c++) {
      // elegir fila pivote: preferir entrada ±1, si no la primera no nula
      let p = -1;
      for (let i = r; i < m; i++) if (!A[i][c].isZero()) { if (p < 0) p = i; if (A[i][c].abs().isOne()) { p = i; break; } }
      if (p < 0) continue;
      if (p !== r) push({ type: 'swap', i: r, j: p }, 'progresiva', `Se lleva una entrada no nula a la posición pivote (${r + 1}, ${c + 1}).`);
      for (let i = r + 1; i < m; i++) if (!A[i][c].isZero()) {
        const k = A[i][c].div(A[r][c]).neg();
        push({ type: 'repl', i, j: r, k }, 'progresiva', `Se anula la entrada debajo del pivote en la columna ${c + 1}.`);
      }
      pivots.push([r, c]); r++;
    }
    const echelonAt = steps.length; const E = clone(A);
    for (let t = pivots.length - 1; t >= 0; t--) {
      const [pr, pc] = pivots[t];
      if (!A[pr][pc].isOne()) push({ type: 'scale', i: pr, k: A[pr][pc].inv() }, 'regresiva', `Se escala la fila ${pr + 1} para que el pivote sea 1.`);
      for (let i = pr - 1; i >= 0; i--) if (!A[i][pc].isZero()) push({ type: 'repl', i, j: pr, k: A[i][pc].neg() }, 'regresiva', `Se anula la entrada encima del pivote en la columna ${pc + 1}.`);
    }
    return { steps, R: A, E, echelonAt, pivots, rank: pivots.length };
  }
  const rref = (A, o) => rrefSteps(A, o).R;
  const pivotCols = (A) => rrefSteps(A).pivots.map((p) => p[1]);

  /* Conjunto solución de [A | b] (secciones 1.2 y 1.5) */
  function solveAug(Aug) {
    const [m, n1] = shape(Aug); const n = n1 - 1;
    const res = rrefSteps(Aug); const R = res.R;
    const pc = res.pivots.map((p) => p[1]);
    if (pc.includes(n)) return { consistent: false, res };
    const free = []; for (let j = 0; j < n; j++) if (!pc.includes(j)) free.push(j);
    const part = Array(n).fill(Fr.ZERO);
    res.pivots.forEach(([i, j]) => { part[j] = R[i][n]; });
    const basis = free.map((f) => { const v = Array(n).fill(Fr.ZERO); v[f] = Fr.ONE; res.pivots.forEach(([i, j]) => { v[j] = R[i][f].neg(); }); return v; });
    return { consistent: true, unique: free.length === 0, part, free, basis, res, n };
  }
  function nullBasis(A) {
    const [m, n] = shape(A); const Z = A.map((r) => r.concat([Fr.ZERO]));
    const s = solveAug(Z); return s.basis;
  }
  /* x = p + t1 v1 + ... en forma vectorial paramétrica */
  function paramTex(sol, varName = 'x') {
    const n = sol.n; const parts = [];
    const pz = sol.part.every((v) => v.isZero());
    if (!pz || sol.free.length === 0) parts.push(texV(sol.part));
    sol.basis.forEach((v, t) => parts.push(`${varName}_{${sol.free[t] + 1}}${texV(v)}`));
    return `\\mathbf{${varName}} = ` + parts.join(' + ');
  }
  /* Ecuaciones x_j = ... a partir de la forma escalonada reducida */
  function generalTex(sol) {
    const R = sol.res.R, n = sol.n; const lines = [];
    sol.res.pivots.forEach(([i, j]) => {
      let s = fTex(R[i][n]) === '0' ? '' : fTex(R[i][n]);
      sol.free.forEach((f) => { const c = R[i][f].neg(); if (c.isZero()) return; const sg = c.sign() < 0 ? '-' : (s ? '+' : ''); const a = c.abs(); s += `${sg}${a.isOne() ? '' : a.tex()}x_{${f + 1}}`; });
      lines.push(`x_{${j + 1}} = ${s || '0'}`);
    });
    sol.free.forEach((f) => lines.push(`x_{${f + 1}} \\text{ es libre}`));
    return lines;
  }

  // ---------------- inversa ----------------
  function inverseSteps(A) {
    const n = A.length; if (A[0].length !== n) throw new Error('La matriz debe ser cuadrada');
    const res = rrefSteps(hcat(A, identity(n)), { limitCols: n });
    const left = res.R.map((r) => r.slice(0, n));
    const invertible = eqM(left, identity(n));
    return { res, invertible, inv: invertible ? res.R.map((r) => r.slice(n)) : null };
  }

  // ---------------- determinantes ----------------
  function minor(A, i, j) { return A.filter((_, r) => r !== i).map((r) => r.filter((_, c) => c !== j)); }
  function det(A) {
    const n = A.length; if (n === 1) return A[0][0]; if (n === 2) return A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0]));
    const E = detByRows(A); return E.det;
  }
  /* Expansión por cofactores a lo largo de la fila i (o columna, si byCol) */
  function cofactorExpansion(A, idx, byCol) {
    const n = A.length; const terms = [];
    for (let t = 0; t < n; t++) {
      const i = byCol ? t : idx, j = byCol ? idx : t;
      const a = A[i][j]; const Mi = minor(A, i, j); const sgn = (i + j) % 2 === 0 ? 1 : -1;
      const dm = n > 1 ? det(Mi) : Fr.ONE;
      terms.push({ i, j, a, sgn, M: Mi, detM: dm, C: dm.mul(sgn) });
    }
    const value = terms.reduce((s, t) => s.add(t.a.mul(t.C)), Fr.ZERO);
    return { terms, value };
  }
  /* Determinante por reducción a forma escalonada: solo intercambios y reemplazos (sección 3.2) */
  function detByRows(A0) {
    let A = clone(A0); const n = A.length; const steps = []; let swaps = 0;
    for (let c = 0; c < n; c++) {
      let p = -1; for (let i = c; i < n; i++) if (!A[i][c].isZero()) { p = i; break; }
      if (p < 0) { return { det: Fr.ZERO, steps, E: A, swaps, zeroCol: c }; }
      if (p !== c) { A = applyOp(A, { type: 'swap', i: c, j: p }); swaps++; steps.push({ tex: opTex.swap({ i: c, j: p }), M: clone(A), note: 'Intercambio: el determinante cambia de signo.' }); }
      for (let i = c + 1; i < n; i++) if (!A[i][c].isZero()) { const k = A[i][c].div(A[c][c]).neg(); const s = { type: 'repl', i, j: c, k }; A = applyOp(A, s); steps.push({ tex: opTex.repl(s), M: clone(A), note: 'Reemplazo: el determinante no cambia.' }); }
    }
    let d = Fr.ONE; for (let i = 0; i < n; i++) d = d.mul(A[i][i]);
    if (swaps % 2) d = d.neg();
    return { det: d, steps, E: A, swaps };
  }
  function cramer(A, b) {
    const d = det(A); if (d.isZero()) return { det: d, ok: false };
    const parts = A[0].map((_, j) => { const Ai = A.map((r, i) => r.map((v, c) => (c === j ? b[i] : v))); const di = det(Ai); return { Ai, di, x: di.div(d) }; });
    return { det: d, ok: true, parts };
  }

  // ---------------- factorización LU (sección 2.5) ----------------
  function luSteps(A0) {
    let U = clone(A0); const [m, n] = shape(U); const L = identity(m); const steps = [];
    let r = 0;
    for (let c = 0; c < n && r < m; c++) {
      if (U[r][c].isZero()) {
        let below = false; for (let i = r + 1; i < m; i++) if (!U[i][c].isZero()) below = true;
        if (below) return { ok: false, failRow: r, failCol: c, steps, U, L };
        continue;
      }
      for (let i = r + 1; i < m; i++) {
        const l = U[i][c].div(U[r][c]); L[i][r] = l;
        if (!l.isZero()) { const s = { type: 'repl', i, j: r, k: l.neg() }; U = applyOp(U, s); steps.push({ tex: opTex.repl(s), M: clone(U), l, i, r }); }
      }
      r++;
    }
    return { ok: true, L, U, steps };
  }

  // ---------------- subespacios (2.8, 2.9, 4.2–4.6) ----------------
  function subspaces(A) {
    const res = rrefSteps(A); const pc = res.pivots.map((p) => p[1]);
    return {
      res, rank: pc.length, pivotCols: pc,
      colBasis: pc.map((j) => col(A, j)),
      rowBasis: res.R.filter((r) => !isZeroRow(r)),
      nullBasis: nullBasis(A),
      leftNullBasis: nullBasis(transpose(A)),
    };
  }

  // ---------------- polinomio característico y valores propios ----------------
  /* Coeficientes de det(A − λI), del grado mayor al menor (Faddeev–LeVerrier, exacto) */
  function charPoly(A) {
    const n = A.length; let M = zeros(n, n); const c = [Fr.ONE]; // c para det(λI − A)
    for (let k = 1; k <= n; k++) {
      M = add(mul(A, M), scale(identity(n), c[k - 1]));
      const AM = mul(A, M); let tr = Fr.ZERO; for (let i = 0; i < n; i++) tr = tr.add(AM[i][i]);
      c.push(tr.div(k).neg());
    }
    const s = n % 2 ? -1 : 1; return c.map((v) => v.mul(s));
  }
  function polyTex(c, v = '\\lambda') {
    const deg = c.length - 1; let s = '';
    c.forEach((a, i) => {
      const p = deg - i; if (a.isZero()) return;
      const sg = a.sign() < 0 ? '-' : (s ? '+' : ''); const b = a.abs();
      const coef = p === 0 ? b.tex() : (b.isOne() ? '' : b.tex());
      const pw = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
      s += `${sg}${coef}${pw}`;
    });
    return s || '0';
  }
  const polyEvalFr = (c, x) => c.reduce((s, a) => s.mul(x).add(a), Fr.ZERO);
  function polyDivRoot(c, r) { const q = []; let acc = Fr.ZERO; for (let i = 0; i < c.length - 1; i++) { acc = acc.mul(r).add(c[i]); q.push(acc); } return q; }
  function divisors(n) { n = n < 0n ? -n : n; const out = []; for (let d = 1n; d * d <= n; d++) if (n % d === 0n) { out.push(d); if (d * d !== n) out.push(n / d); } return out; }
  /* Raíces racionales exactas (con multiplicidad) y el polinomio que queda */
  function rationalRoots(c0) {
    let c = c0.slice(); const roots = [];
    while (c.length > 1 && c[c.length - 1].isZero()) { roots.push(Fr.ZERO); c = c.slice(0, -1); }
    let guard = 0;
    while (c.length > 1 && guard++ < 50) {
      let L = 1n; c.forEach((a) => { const g = (x, y) => (y ? g(y, x % y) : x); L = (L * a.d) / g(L, a.d); });
      const ints = c.map((a) => (a.n * L) / a.d);
      const lead = ints[0], cst = ints[ints.length - 1];
      if (cst === 0n) { roots.push(Fr.ZERO); c = c.slice(0, -1); continue; }
      if (divisors(cst).length > 400 || divisors(lead).length > 400) break;
      let found = null;
      outer: for (const p of divisors(cst)) for (const q of divisors(lead)) for (const s of [1n, -1n]) { const r = new Fr(s * p, q); if (polyEvalFr(c, r).isZero()) { found = r; break outer; } }
      if (!found) break; roots.push(found); c = polyDivRoot(c, found);
    }
    return { roots, rest: c };
  }
  /* Raíces numéricas complejas (Durand–Kerner) */
  function polyRootsNum(cn) {
    const a = cn.map((x) => x / cn[0]); const n = a.length - 1; if (n < 1) return [];
    let z = Array.from({ length: n }, (_, k) => ({ re: Math.cos(2 * Math.PI * k / n + 0.4) * 1.3, im: Math.sin(2 * Math.PI * k / n + 0.4) * 1.3 }));
    const cm = (p, q) => ({ re: p.re * q.re - p.im * q.im, im: p.re * q.im + p.im * q.re });
    const cs = (p, q) => ({ re: p.re - q.re, im: p.im - q.im });
    const cd = (p, q) => { const d = q.re * q.re + q.im * q.im; return { re: (p.re * q.re + p.im * q.im) / d, im: (p.im * q.re - p.re * q.im) / d }; };
    const ev = (x) => a.reduce((s, c) => ({ re: s.re * x.re - s.im * x.im + c, im: s.re * x.im + s.im * x.re }), { re: 0, im: 0 });
    for (let it = 0; it < 500; it++) {
      let delta = 0;
      z = z.map((zi, i) => { let den = { re: 1, im: 0 }; z.forEach((zj, j) => { if (j !== i) den = cm(den, cs(zi, zj)); }); const nz = cs(zi, cd(ev(zi), den)); delta = Math.max(delta, Math.hypot(nz.re - zi.re, nz.im - zi.im)); return nz; });
      if (delta < 1e-14) break;
    }
    return z.map((r) => ({ re: Math.abs(r.re) < 1e-10 ? 0 : r.re, im: Math.abs(r.im) < 1e-9 ? 0 : r.im }));
  }
  /* Valores propios: exactos si son racionales; los demás numéricos */
  function eigen(A) {
    const n = A.length; const cp = charPoly(A); const { roots, rest } = rationalRoots(cp);
    const groups = [];
    roots.forEach((r) => { const g = groups.find((x) => x.exact && x.value.eq(r)); if (g) g.alg++; else groups.push({ exact: true, value: r, alg: 1 }); });
    const num = rest.length > 1 ? polyRootsNum(rest.map((x) => x.toNumber())) : [];
    num.forEach((r) => { const g = groups.find((x) => !x.exact && Math.hypot(x.re - r.re, x.im - r.im) < 1e-6); if (g) g.alg++; else groups.push({ exact: false, re: r.re, im: r.im, alg: 1 }); });
    groups.forEach((g) => {
      if (g.exact) { g.vectors = nullBasis(add(A, scale(identity(n), g.value), -1)); g.geo = g.vectors.length; }
      else if (g.im === 0) { g.vectorsNum = nullNum(toNums(A).map((r, i) => r.map((v, j) => v - (i === j ? g.re : 0)))); g.geo = g.vectorsNum.length; }
      else { g.vectorC = n === 2 ? eig2Complex(toNums(A), g) : null; g.geo = 1; }
    });
    groups.sort((x, y) => (x.exact ? x.value.toNumber() : x.re) - (y.exact ? y.value.toNumber() : y.re) || (x.im || 0) - (y.im || 0));
    return { cp, groups };
  }
  function eig2Complex(A, g) { // (A − λI)v = 0 con v = (b, λ − a) o (λ − d, c)
    const [a, b] = A[0], [c, d] = A[1];
    if (Math.abs(b) > 1e-12) return [{ re: b, im: 0 }, { re: g.re - a, im: g.im }];
    return [{ re: g.re - d, im: g.im }, { re: c, im: 0 }];
  }
  /* Espacio nulo numérico con tolerancia */
  function nullNum(A, tol = 1e-8) {
    const m = A.length, n = A[0].length; const R = A.map((r) => r.slice()); const piv = [];
    let r = 0; const sc = Math.max(1, ...R.flat().map(Math.abs));
    for (let c = 0; c < n && r < m; c++) {
      let p = r; for (let i = r + 1; i < m; i++) if (Math.abs(R[i][c]) > Math.abs(R[p][c])) p = i;
      if (Math.abs(R[p][c]) < tol * sc) continue;
      [R[r], R[p]] = [R[p], R[r]]; const pv = R[r][c]; R[r] = R[r].map((v) => v / pv);
      for (let i = 0; i < m; i++) if (i !== r) { const f = R[i][c]; R[i] = R[i].map((v, k) => v - f * R[r][k]); }
      piv.push(c); r++;
    }
    const free = []; for (let j = 0; j < n; j++) if (!piv.includes(j)) free.push(j);
    return free.map((f) => { const v = Array(n).fill(0); v[f] = 1; piv.forEach((pc, i) => { v[pc] = -R[i][f]; }); return v; });
  }

  // ---------------- ortogonalidad (cap. 6) ----------------
  function gramSchmidt(vs) {
    const out = []; const steps = [];
    vs.forEach((x, k) => {
      let v = x.slice(); const terms = [];
      out.forEach((u) => { const uu = dot(u, u); if (uu.isZero()) return; const c = dot(x, u).div(uu); terms.push({ c, u }); v = v.map((vi, i) => vi.sub(c.mul(u[i]))); });
      const zero = v.every((t) => t.isZero());
      steps.push({ k, x, terms, v, zero });
      if (!zero) out.push(v);
    });
    return { basis: out, steps };
  }
  const normNum = (v) => Math.sqrt(v.reduce((s, x) => s + (x instanceof Fr ? x.toNumber() : x) ** 2, 0));
  function leastSquares(A, b) {
    const At = transpose(A); const AtA = mul(At, A); const Atb = mul(At, b.map((x) => [x])).map((r) => r[0]);
    const sol = solveAug(AtA.map((r, i) => r.concat([Atb[i]])));
    return { AtA, Atb, sol };
  }

  // ---------------- numéricos: Jacobi simétrico y SVD ----------------
  function jacobiEig(S0) {
    const n = S0.length; const S = S0.map((r) => r.slice()); const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += S[i][j] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(S[p][q]) < 1e-300) continue;
        const th = (S[q][q] - S[p][p]) / (2 * S[p][q]); const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const a = S[k][p], b = S[k][q]; S[k][p] = c * a - s * b; S[k][q] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = S[p][k], b = S[q][k]; S[p][k] = c * a - s * b; S[q][k] = s * a + c * b; }
        for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
      }
    }
    const idx = [...Array(n).keys()].sort((a, b) => S[b][b] - S[a][a]);
    return { values: idx.map((i) => S[i][i]), vectors: idx.map((i) => V.map((r) => r[i])) };
  }
  function svd(A) {
    const m = A.length, n = A[0].length; const At = A[0].map((_, j) => A.map((r) => r[j]));
    const AtA = At.map((r) => A[0].map((_, j) => r.reduce((s, v, k) => s + v * A[k][j], 0)));
    const { values, vectors } = jacobiEig(AtA);
    const vmax = Math.max(...values, 0); const sig = values.map((v) => (v < 1e-12 * vmax ? 0 : Math.sqrt(Math.max(0, v))));
    const us = [];
    sig.forEach((s, i) => { if (s > 1e-10 && us.length < m) { const v = vectors[i]; us.push(A.map((r) => r.reduce((t, a, k) => t + a * v[k], 0) / s)); } });
    // completar U con Gram–Schmidt sobre la base canónica
    for (let e = 0; e < m && us.length < m; e++) {
      let w = Array.from({ length: m }, (_, i) => (i === e ? 1 : 0));
      us.forEach((u) => { const d = u.reduce((s, x, i) => s + x * w[i], 0); w = w.map((x, i) => x - d * u[i]); });
      const nw = Math.hypot(...w); if (nw > 1e-8) us.push(w.map((x) => x / nw));
    }
    return { sigma: sig, V: vectors, U: us };
  }
  const mulN = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));

  global.LA = { F, zeros, identity, clone, shape, fromNums, toNums, transpose, col, hcat, mul, add, scale, eqM, matPow, dot, isZeroRow,
    fTex, numTex, texM, texV, texVrow, opTex, applyOp, rrefSteps, rref, pivotCols, solveAug, nullBasis, paramTex, generalTex,
    inverseSteps, minor, det, cofactorExpansion, detByRows, cramer, luSteps, subspaces, charPoly, polyTex, rationalRoots, polyRootsNum,
    eigen, nullNum, gramSchmidt, normNum, leastSquares, jacobiEig, svd, mulN };
})(typeof window !== 'undefined' ? window : globalThis);
