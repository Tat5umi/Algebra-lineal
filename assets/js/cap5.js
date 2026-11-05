/* Capítulo 5: vectores propios, ecuación característica, diagonalización, complejos, sistemas dinámicos, potencias */
window.addEventListener('DOMContentLoaded', () => {
  const { $, h, T, matrixEditor, Plane, slider, alpha, fmt, guard } = UI;
  const { F, texM, texV, eigen, polyTex, fTex, mul, inverseSteps, matPow, toNums, identity, add, scale } = LA;
  const num2 = (A) => toNums(A);
  function eig2(A) { // numérico 2×2
    const [[a, b], [c, d]] = A; const tr = a + d, dt = a * d - b * c, disc = tr * tr / 4 - dt;
    if (disc >= -1e-14) { const s = Math.sqrt(Math.max(0, disc)); const l = [tr / 2 + s, tr / 2 - s];
      const vec = (L) => { const v = Math.abs(b) > 1e-12 ? [b, L - a] : Math.abs(c) > 1e-12 ? [L - d, c] : (Math.abs(a - L) < 1e-12 ? [1, 0] : [0, 1]); const n = Math.hypot(...v); return [v[0] / n, v[1] / n]; };
      return { real: true, l, v: l.map(vec), repeated: s < 1e-12 }; }
    return { real: false, re: tr / 2, im: Math.sqrt(-disc) };
  }
  const describeEigs = (A) => { const E = eig2(A); return E.real ? `\\lambda_1=${fmt(E.l[0], 4)},\\ \\lambda_2=${fmt(E.l[1], 4)}` : `\\lambda=${fmt(E.re, 4)}\\pm${fmt(E.im, 4)}\\,i`; };

  // ======================= Ax ∥ x =======================
  const S = { A: [[1, 6], [5, 2]], x: [1, 0.4] };
  const edE = matrixEditor('#ep-ed', { label: 'A', rows: 2, cols: 2, value: S.A, resizable: false, onChange: () => { try { S.A = num2(edE.get()); } catch (e) { return; } runEp(); },
    presets: [{ name: 'Ej. 5.1', value: [[1, 6], [5, 2]] }, { name: 'Ej. 5.2', value: [[2, 3], [3, -6]] }, { name: 'Rotación (sin valores propios reales)', value: [[0, -1], [1, 0]] }, { name: 'Corte (un solo espacio propio)', value: [[1, 1], [0, 1]] }, { name: 'Múltiplo de I', value: [[2, 0], [0, 2]] }] });
  const pe = new Plane('#ep-cv', { span: 10 }); pe.panEnabled = false;
  pe.addHandle({ get: () => S.x, set: (x, y) => { S.x = [x, y]; }, color: (P) => P.c });
  pe.onDrag = () => runEp(false);
  const ap = (A, v) => [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
  pe.drawFn = (c, p) => {
    const P = p.P, A = S.A; const E = eig2(A);
    if (E.real) E.v.forEach((v) => p.line([0, 0], v, alpha(P.a, 0.55), 2));
    const circ = Array.from({ length: 121 }, (_, k) => [Math.cos(k * Math.PI / 60), Math.sin(k * Math.PI / 60)]);
    p.poly(circ, null, alpha(P.ink, 0.35), 1, false); p.poly(circ.map((v) => ap(A, v)), alpha(P.e, 0.08), P.e, 1.5, false);
    const Ax = ap(A, S.x); p.arrow([0, 0], S.x, P.c, 'x'); p.arrow([0, 0], Ax, P.d, 'Ax');
  };
  function runEp(full = true) {
    pe.draw(); const Ax = ap(S.A, S.x); const cr = S.x[0] * Ax[1] - S.x[1] * Ax[0]; const nx = Math.hypot(...S.x), na = Math.hypot(...Ax);
    const par = nx > 1e-9 && Math.abs(cr) < 0.03 * Math.max(nx * na, 1e-9);
    const lam = nx > 1e-9 ? (Ax[0] * S.x[0] + Ax[1] * S.x[1]) / (nx * nx) : 0;
    $('#ep-hud').textContent = `x  = (${fmt(S.x[0], 2)}, ${fmt(S.x[1], 2)})\nAx = (${fmt(Ax[0], 2)}, ${fmt(Ax[1], 2)})` + (par ? `\n✓ Ax = ${fmt(lam, 3)}·x` : '');
    if (!full) return;
    const out = $('#ep-out'); out.replaceChildren(); const E = eig2(S.A);
    out.append(h('div', { class: 'mathbox' }, T(describeEigs(S.A), true)));
    if (E.real) out.append(h('p', {}, E.repeated ? 'Valor propio repetido.' : 'Dos rectas propias: arrastra x sobre ellas y verás que Ax queda en la misma recta.'), h('div', { class: 'mathbox' }, T(E.v.map((v, i) => `\\mathbf{v}_{${i + 1}}\\approx(${fmt(v[0], 3)},\\,${fmt(v[1], 3)})`).join(',\\quad '), true)));
    else out.append(h('p', {}, 'No hay valores propios reales: ningún x real cumple Ax = λx (Ax siempre gira respecto a x).'));
  }
  let sweepRaf = null;
  $('#ep-sweep').onclick = () => { cancelAnimationFrame(sweepRaf); const t0 = performance.now(); const r = Math.hypot(...S.x) || 1.5; const run = (now) => { const t = (now - t0) / 6000; if (t > 1) return; const th = 2 * Math.PI * t; S.x = [r * Math.cos(th), r * Math.sin(th)]; runEp(false); sweepRaf = requestAnimationFrame(run); }; sweepRaf = requestAnimationFrame(run); };
  runEp();

  // ======================= Ecuación característica =======================
  const preCP = [{ name: 'Ej. 5.2 (2×2)', value: [[2, 3], [3, -6]] }, { name: 'Ej. 5.2 (triangular 4×4)', value: [[5, -2, 6, -1], [0, 3, -8, 0], [0, 0, 5, 4], [0, 0, 0, 1]] }, { name: 'Ej. 5.3 (diagonalizable)', value: [[1, 3, 3], [-3, -5, -3], [3, 3, 1]] }, { name: 'Ej. 5.3 (no diagonalizable)', value: [[2, 4, 3], [-4, -6, -3], [3, 3, 1]] }, { name: 'Raíces irracionales', value: [[1, 2], [3, 4]] }, { name: 'Valores complejos', value: [['.5', '-.6'], ['.75', '1.1']] }];
  const edCP = matrixEditor('#cp-ed', { label: 'A', rows: 3, cols: 3, value: preCP[2].value, maxR: 6, maxC: 6, presets: preCP, onChange: () => runCP() });
  function eigTex(g) { return g.exact ? fTex(g.value) : g.im === 0 ? `${fmt(g.re, 5)}\\ (\\approx)` : `${fmt(g.re, 4)}${g.im < 0 ? '-' : '+'}${fmt(Math.abs(g.im), 4)}i`; }
  function factorTex(cp) {
    const { roots, rest } = LA.rationalRoots(cp); const n = cp.length - 1; const lead = cp[0];
    const cnt = []; roots.forEach((r) => { const c = cnt.find((x) => x.r.eq(r)); if (c) c.m++; else cnt.push({ r, m: 1 }); });
    const fac = cnt.map(({ r, m }) => `(\\lambda${r.sign() < 0 ? '+' : '-'}${r.abs().tex()})${m > 1 ? `^{${m}}` : ''}`.replace('(\\lambda-0)', '\\lambda'));
    if (rest.length > 1) fac.push(`(${polyTex(rest.map((x) => x.div(rest[0])))})`);
    const restLead = rest.length ? rest[0] : Fr.ONE; const k = lead.isOne() || roots.length === 0 ? restLead : restLead;
    return (k.eq(-1) ? '-' : k.isOne() ? '' : k.tex()) + fac.join('');
  }
  function runCP() {
    const out = $('#cp-out'); const A = guard(out, () => edCP.get()); if (!A) return; out.replaceChildren();
    if (A.length !== A[0].length) { out.append(h('p', { class: 'err' }, 'A debe ser cuadrada.')); return; }
    const E = eigen(A); const n = A.length;
    out.append(h('div', { class: 'mathbox' }, T(`\\det(A-\\lambda I)=${polyTex(E.cp)}`, true)));
    if (E.groups.some((g) => g.exact)) out.append(h('div', { class: 'mathbox' }, T(`=${factorTex(E.cp)}`, true)));
    const tb = h('table', { class: 'data' }, h('tr', {}, h('th', {}, 'λ'), h('th', {}, 'mult. algebraica'), h('th', {}, 'mult. geométrica'), h('th', { style: 'text-align:left' }, 'base del espacio propio')));
    E.groups.forEach((g) => {
      const cell = h('td', { style: 'text-align:left' });
      if (g.exact) UI.tex(cell, g.vectors.map((v) => texV(v)).join(',\\ '));
      else if (g.im === 0) UI.tex(cell, g.vectorsNum.map((v) => texV(v, { fmt: (x) => fmt(x, 4) })).join(',\\ ') + '\\ (\\approx)');
      else if (g.vectorC) UI.tex(cell, texV(g.vectorC.map((z) => z), { fmt: (z) => `${fmt(z.re, 3)}${z.im ? (z.im < 0 ? '-' : '+') + fmt(Math.abs(z.im), 3) + 'i' : ''}` }));
      else cell.textContent = 'complejo';
      const lc = h('td', {}); UI.tex(lc, eigTex(g));
      tb.append(h('tr', {}, lc, h('td', {}, String(g.alg)), h('td', { class: g.geo < g.alg ? 'err' : '' }, String(g.geo)), cell));
    });
    out.append(h('div', { class: 'tablebox' }, tb));
    const tr = A.reduce((s, r, i) => s.add(r[i]), Fr.ZERO);
    out.append(h('p', { class: 'muted' }, 'Comprobación: la suma de los valores propios (con multiplicidad) es la traza, ', T(`\\operatorname{tr}A=${fTex(tr)}`), ', y su producto es ', T(`\\det A=${fTex(LA.det(A))}`), '.'));
  }
  runCP();

  // ======================= Diagonalización =======================
  const edD = matrixEditor('#dg-ed', { label: 'A', rows: 3, cols: 3, value: [[1, 3, 3], [-3, -5, -3], [3, 3, 1]], maxR: 6, maxC: 6, presets: [{ name: 'Ej. 5.3 (diagonalizable)', value: [[1, 3, 3], [-3, -5, -3], [3, 3, 1]] }, { name: 'Ej. 5.3 (no diagonalizable)', value: [[2, 4, 3], [-4, -6, -3], [3, 3, 1]] }, { name: '2×2', value: [[7, 2], [-4, 1]] }, { name: 'Triangular con valores distintos', value: [[5, -8, 1], [0, 0, 7], [0, 0, -2]] }], onChange: () => runD() });
  let kPow = 5; slider('#dg-sl', { tex: 'k', min: 0, max: 20, step: 1, value: 5, onInput: (v) => { kPow = v; runD(); } });
  function runD() {
    const out = $('#dg-out'); const A = guard(out, () => edD.get()); if (!A) return; out.replaceChildren();
    if (A.length !== A[0].length) { out.append(h('p', { class: 'err' }, 'A debe ser cuadrada.')); return; }
    const n = A.length; const E = eigen(A);
    if (E.groups.some((g) => !g.exact)) { out.append(h('p', { class: 'muted' }, 'Hay valores propios irracionales o complejos. A puede ser diagonalizable, pero P y D no tienen entradas racionales; aquí solo se trabaja con valores exactos. Prueba la herramienta de la sección 5.2.')); return; }
    const cols = [], diag = [];
    E.groups.forEach((g) => g.vectors.forEach((v) => { cols.push(v); diag.push(g.value); }));
    const ok = cols.length === n;
    out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge ' + (ok ? 'ok' : 'bad') }, ok ? 'Diagonalizable' : 'No diagonalizable'), ' ', ok ? `Hay ${n} vectores propios linealmente independientes.` : `Solo hay ${cols.length} vectores propios linealmente independientes (se necesitan ${n}).`));
    E.groups.forEach((g) => out.append(h('p', { class: 'muted' }, T(`\\lambda=${fTex(g.value)}`), `: multiplicidad algebraica ${g.alg}, geométrica ${g.geo}`, g.geo < g.alg ? ' — aquí falla.' : '')));
    if (!ok) return;
    const P = Array.from({ length: n }, (_, i) => cols.map((v) => v[i])); const D = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? diag[i] : Fr.ZERO)));
    const Pi = inverseSteps(P).inv;
    out.append(h('div', { class: 'mathbox' }, T(`A=PDP^{-1}:\\quad P=${texM(P)},\\ D=${texM(D)},\\ P^{-1}=${texM(Pi)}`, true)),
      h('p', { class: 'muted' }, 'Comprobación: ', T('AP=PD'), LA.eqM(mul(A, P), mul(P, D)) ? ' ✓' : ' ✗'));
    const Dk = D.map((r, i) => r.map((v, j) => (i === j ? v.pow(kPow) : Fr.ZERO)));
    const Ak = mul(mul(P, Dk), Pi);
    out.append(h('div', { class: 'mathbox' }, T(`A^{${kPow}}=PD^{${kPow}}P^{-1}=P${texM(Dk)}P^{-1}=${texM(Ak)}`, true)), h('p', { class: 'muted' }, 'Comprobación con productos directos: ', LA.eqM(Ak, matPow(A, kPow)) ? '✓' : '✗'));
  }
  runD();

  // ======================= Complejos =======================
  const X = { A: [[0.5, -0.6], [0.75, 1.1]], x0: [2, 0] };
  const edX = matrixEditor('#cx-ed', { label: 'A', rows: 2, cols: 2, value: [['.5', '-.6'], ['.75', '1.1']], resizable: false, onChange: () => { try { X.A = num2(edX.get()); } catch (e) { return; } runCx(); },
    presets: [{ name: 'Ej. 5.5 (|λ| = 1)', value: [['.5', '-.6'], ['.75', '1.1']] }, { name: 'Espiral hacia el origen', value: [['.8', '.5'], ['-.1', '1']] }, { name: 'Espiral hacia afuera', value: [['1.01', '-.3'], ['.3', '1.01']] }, { name: 'Rotación de 30°', value: [['0.8660', '-0.5'], ['0.5', '0.8660']] }] });
  const px = new Plane('#cx-cv', { span: 8 });
  px.addHandle({ get: () => X.x0, set: (x, y) => { X.x0 = [x, y]; }, color: (P) => P.d });
  px.onDrag = () => px.draw();
  px.drawFn = (c, p) => {
    const P = p.P, A = X.A; const E = eig2(A);
    if (!E.real) { const { Pm } = decomp(A); const r0 = Math.hypot(...X.x0);
      // elipse P(círculo): conjunto invariante si |λ| = 1
      for (const s of [0.5, 1, 1.5]) { const pts = Array.from({ length: 121 }, (_, k) => { const t = k * Math.PI / 60; return [Pm[0][0] * Math.cos(t) * s + Pm[0][1] * Math.sin(t) * s, Pm[1][0] * Math.cos(t) * s + Pm[1][1] * Math.sin(t) * s]; }); p.poly(pts, null, alpha(P.e, 0.35), 1, false); } void r0; }
    let x = X.x0.slice(); const pts = [x];
    for (let k = 0; k < 80; k++) { x = ap(A, x); if (Math.hypot(...x) > 1e3) break; pts.push(x); }
    c.save(); c.strokeStyle = alpha(P.d, 0.45); c.lineWidth = 1.2; c.beginPath(); pts.forEach((q, i) => (i ? c.lineTo(p.X(q[0]), p.Y(q[1])) : c.moveTo(p.X(q[0]), p.Y(q[1])))); c.stroke(); c.restore();
    pts.forEach((q, i) => p.point(q, alpha(P.d, Math.max(0.25, 1 - i / 60)), i ? 3 : 5));
  };
  function decomp(A) { const E = eig2(A); const a = E.re, b = E.im; // λ = a − bi, v para λ: v = (b12, λ − a11)
    const [[a11, a12], [a21]] = A; let v = Math.abs(a12) > 1e-12 ? [{ re: a12, im: 0 }, { re: a - a11, im: -b }] : [{ re: a - A[1][1], im: -b }, { re: a21, im: 0 }];
    const Pm = [[v[0].re, v[0].im], [v[1].re, v[1].im]]; return { a, b, v, Pm }; }
  function runCx() {
    px.draw(); const out = $('#cx-out'); out.replaceChildren(); const A = X.A; const E = eig2(A);
    if (E.real) { out.append(h('p', { class: 'err' }, 'Esta matriz tiene valores propios reales: ', T(describeEigs(A)), '. Elige una con valores propios complejos.')); return; }
    const { a, b, v, Pm } = decomp(A); const r = Math.hypot(a, b); const phi = Math.atan2(b, a) * 180 / Math.PI;
    const z = (q) => `${fmt(q.re, 3)}${q.im ? (q.im < 0 ? '-' : '+') + fmt(Math.abs(q.im), 3) + 'i' : ''}`;
    out.append(h('div', { class: 'mathbox' }, T(`\\lambda=${fmt(a, 4)}-${fmt(b, 4)}i,\\quad\\mathbf{v}=\\begin{bmatrix}${z(v[0])}\\\\${z(v[1])}\\end{bmatrix}`, true)),
      h('div', { class: 'mathbox' }, T(`P=[\\operatorname{Re}\\mathbf{v}\\ \\operatorname{Im}\\mathbf{v}]=\\begin{bmatrix}${fmt(Pm[0][0], 3)}&${fmt(Pm[0][1], 3)}\\\\${fmt(Pm[1][0], 3)}&${fmt(Pm[1][1], 3)}\\end{bmatrix},\\quad C=\\begin{bmatrix}${fmt(a, 3)}&${fmt(-b, 3)}\\\\${fmt(b, 3)}&${fmt(a, 3)}\\end{bmatrix}`, true)),
      h('div', { class: 'mathbox' }, T(`C=r\\begin{bmatrix}\\cos\\varphi&-\\operatorname{sen}\\varphi\\\\\\operatorname{sen}\\varphi&\\cos\\varphi\\end{bmatrix},\\quad r=|\\lambda|=${fmt(r, 4)},\\ \\varphi\\approx${fmt(phi, 2)}^{\\circ}`, true)),
      h('p', { class: 'verdict' }, Math.abs(r - 1) < 1e-3 ? 'r = 1: los puntos giran sobre una elipse sin acercarse ni alejarse.' : r < 1 ? 'r < 1: espiral hacia el origen.' : 'r > 1: espiral hacia afuera.'));
  }
  runCx();

  // ======================= Retratos de fase =======================
  const D = { A: [[0.8, 0], [0, 0.64]], mode: 'd', seeds: [[3, 2], [-3, 2.5], [-2, -3], [3, -2], [0.5, 3.5], [-3.5, -0.5]] };
  const presetsD = { d: [['Ej. 5.6: atractor', [['.8', '0'], ['0', '.64']]], ['Ej. 5.6: repulsor', [['1.44', '0'], ['0', '1.2']]], ['Ej. 5.6: punto silla', [['2', '0'], ['0', '.5']]], ['Ej. 5.6: silla girada', [['1.25', '-.75'], ['-.75', '1.25']]], ['Ej. 5.6: espiral', [['.8', '.5'], ['-.1', '1']]]],
    c: [['Ej. 5.7: atractor', [['-1.5', '.5'], ['1', '-1']]], ['Ej. 5.7: punto silla', [['4', '-5'], ['-2', '1']]], ['Repulsor', [['1', '.5'], ['0', '2']]], ['Centro (giros)', [['0', '-1'], ['1', '0']]], ['Espiral atractora', [['-.5', '-2'], ['2', '-.5']]]] };
  let edDs = null;
  function makeEd() { $('#ds-ed').replaceChildren(); edDs = matrixEditor('#ds-ed', { label: 'A', rows: 2, cols: 2, value: presetsD[D.mode][0][1], resizable: false, presets: presetsD[D.mode].map(([name, value]) => ({ name, value })), onChange: () => { try { D.A = num2(edDs.get()); } catch (e) { return; } runDs(); } }); }
  const pd = new Plane('#ds-cv', { span: 9 }); pd.panEnabled = false;
  pd.onClick = (pt) => { D.seeds.push(pt); runDs(false); };
  const sol = (A, x0, T, back) => { const f = (x) => ap(A, x); const pts = [x0]; let x = x0; const dt = 0.02 * (back ? -1 : 1);
    for (let i = 0; i < T / 0.02; i++) { const k1 = f(x), k2 = f([x[0] + dt / 2 * k1[0], x[1] + dt / 2 * k1[1]]), k3 = f([x[0] + dt / 2 * k2[0], x[1] + dt / 2 * k2[1]]), k4 = f([x[0] + dt * k3[0], x[1] + dt * k3[1]]);
      x = [x[0] + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), x[1] + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])]; if (Math.hypot(...x) > 60) break; pts.push(x); } return pts; };
  pd.drawFn = (c, p) => {
    const P = p.P, A = D.A; const E = eig2(A);
    if (E.real) E.v.forEach((v) => p.line([0, 0], v, alpha(P.a, 0.55), 2));
    if (D.mode === 'c') { // campo de direcciones
      const { x0, x1, y0, y1 } = p.bounds; const st = (x1 - x0) / 18; c.save(); c.strokeStyle = alpha(P.muted, 0.45); c.lineWidth = 1;
      for (let x = Math.ceil(x0 / st) * st; x < x1; x += st) for (let y = Math.ceil(y0 / st) * st; y < y1; y += st) { const d = ap(A, [x, y]); const n = Math.hypot(...d) || 1; const L = st * 0.38; c.beginPath(); c.moveTo(p.X(x - d[0] / n * L), p.Y(y - d[1] / n * L)); c.lineTo(p.X(x + d[0] / n * L), p.Y(y + d[1] / n * L)); c.stroke(); }
      c.restore();
      D.seeds.forEach((s) => { [false, true].forEach((back) => { const pts = sol(A, s, 8, back); p.poly(pts, null, P.d, 1.8, false); }); const f = sol(A, s, 0.6, false); if (f.length > 5) p.arrow(f[f.length - 6], f[f.length - 1], P.d, null, { width: 1.8 }); p.point(s, P.d, 4); });
    } else {
      D.seeds.forEach((s) => { let x = s; const pts = [x]; for (let k = 0; k < 60; k++) { x = ap(A, x); if (Math.hypot(...x) > 60 || Math.hypot(...x) < 1e-3) { pts.push(x); break; } pts.push(x); }
        p.poly(pts, null, alpha(P.d, 0.35), 1.2, false); pts.forEach((q, i) => p.point(q, alpha(P.d, Math.max(0.3, 1 - i / 40)), i ? 3 : 5)); });
    }
  };
  function classify() {
    const A = D.A; const E = eig2(A);
    if (D.mode === 'd') {
      if (!E.real) { const r = Math.hypot(E.re, E.im); return r < 1 - 1e-9 ? 'Espiral hacia el origen (|λ| < 1).' : r > 1 + 1e-9 ? 'Espiral hacia afuera (|λ| > 1).' : 'Las órbitas giran sobre elipses (|λ| = 1).'; }
      const m = E.l.map(Math.abs); if (m.every((x) => x < 1)) return 'El origen es un atractor: |λ₁|, |λ₂| < 1.'; if (m.every((x) => x > 1)) return 'El origen es un repulsor: |λ₁|, |λ₂| > 1.';
      if (m.some((x) => x > 1) && m.some((x) => x < 1)) return 'El origen es un punto silla: un |λ| > 1 y el otro < 1.'; return 'Hay un valor propio con |λ| = 1: caso límite.';
    }
    if (!E.real) return E.re < -1e-9 ? 'Espiral atractora: Re λ < 0.' : E.re > 1e-9 ? 'Espiral repulsora: Re λ > 0.' : 'Centro: Re λ = 0, las trayectorias son elipses.';
    if (E.l.every((x) => x < 0)) return 'Atractor (sumidero): λ₁, λ₂ < 0.'; if (E.l.every((x) => x > 0)) return 'Repulsor (fuente): λ₁, λ₂ > 0.'; if (E.l[0] * E.l[1] < 0) return 'Punto silla: valores propios de signos opuestos.'; return 'Un valor propio es 0: hay una recta de puntos de equilibrio.';
  }
  function runDs(full = true) { pd.draw(); if (!full) return; const out = $('#ds-out'); out.replaceChildren(h('div', { class: 'mathbox' }, T(describeEigs(D.A), true)), h('p', { class: 'verdict' }, classify())); }
  const setMode = (m) => { D.mode = m; $('#ds-d').setAttribute('aria-pressed', m === 'd'); $('#ds-c').setAttribute('aria-pressed', m === 'c'); makeEd(); D.A = num2(edDs.get()); runDs(); };
  $('#ds-d').onclick = () => setMode('d'); $('#ds-c').onclick = () => setMode('c'); $('#ds-clear').onclick = () => { D.seeds = []; runDs(false); };
  makeEd(); runDs();

  // ======================= Potencias =======================
  const edP = matrixEditor('#pw-ed', { label: 'A', rows: 2, cols: 2, value: [['1.8', '.8'], ['.2', '1.2']], maxR: 5, maxC: 5, presets: [{ name: 'Ej. 5.8 (λ₁ = 2)', value: [['1.8', '.8'], ['.2', '1.2']] }, { name: '2×2 (λ = 7 y 1)', value: [[6, 5], [1, 2]] }, { name: '3×3', value: [[10, -8, -4], [-8, 13, 4], [-4, 5, 4]] }], onChange: () => { syncPx(); runPw(); } });
  let edPx = null;
  function syncPx() { const n = edP.rows; if (edPx && edPx.rows === n) return; $('#pw-x').replaceChildren(); edPx = matrixEditor('#pw-x', { label: '\\mathbf{x}_0', rows: n, cols: 1, resizable: false, value: Array.from({ length: n }, (_, i) => [i === 0 ? '-.5' : '1']), onChange: () => runPw() }); }
  ['#pw-inv', '#pw-a', '#pw-n'].forEach((s) => $(s).addEventListener('input', () => runPw()));
  function runPw() {
    const out = $('#pw-out'); guard(out, () => {
      const A = edP.get(); const n = A.length; if (A[0].length !== n) throw new Error('A debe ser cuadrada.');
      let x = edPx.get().map((r) => r[0].toNumber()); out.replaceChildren();
      const inv = $('#pw-inv').checked; const alphaV = Fr.parse($('#pw-a').value || '0'); const N = Math.max(1, Math.min(40, +$('#pw-n').value || 8));
      let M = toNums(A);
      if (inv) { const B = add(A, scale(identity(n), alphaV), -1); const iv = inverseSteps(B); if (!iv.invertible) throw new Error('A − αI no es invertible: α ya es un valor propio.'); M = toNums(iv.inv); }
      const rows = [];
      for (let k = 0; k <= N; k++) { const y = M.map((r) => r.reduce((s, v, j) => s + v * x[j], 0)); const mu = y.reduce((a, v) => (Math.abs(v) > Math.abs(a) ? v : a), 0); rows.push({ k, x: x.slice(), mu, est: inv ? alphaV.toNumber() + 1 / mu : mu }); if (Math.abs(mu) < 1e-300) break; x = y.map((v) => v / mu); }
      const tb = h('table', { class: 'data' }, h('tr', {}, h('th', {}, 'k'), h('th', { style: 'text-align:left' }, 'xₖ'), h('th', {}, inv ? 'μₖ' : 'μₖ'), h('th', {}, inv ? 'α + 1/μₖ ≈ λ' : 'μₖ ≈ λ₁')));
      rows.forEach((r) => tb.append(h('tr', {}, h('td', {}, String(r.k)), h('td', { style: 'text-align:left' }, '(' + r.x.map((v) => fmt(v, 4)).join(', ') + ')'), h('td', {}, fmt(r.mu, 6)), h('td', {}, fmt(r.est, 6)))));
      out.append(h('div', { class: 'tablebox' }, tb));
      const E = eigen(A); out.append(h('p', { class: 'muted' }, 'Valores propios exactos o aproximados de A para comparar: ', T(E.groups.map(eigTex).join(',\\ '))));
    });
  }
  syncPx(); runPw();

  UI.chrome();
});
