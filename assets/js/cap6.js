/* Capítulo 6: proyección, Gram–Schmidt y QR, mínimos cuadrados, ajuste de curvas, Legendre, Fourier */
window.addEventListener('DOMContentLoaded', () => {
  const { $, $$, h, T, matrixEditor, Plane, slider, alpha, fmt, guard } = UI;
  const { F, texM, texV, dot, gramSchmidt, leastSquares, fTex, transpose, mul, toNums, col, solveAug } = LA;

  // ======================= Proyección en R2 =======================
  const S = { y: [2, 3.5], u: [4, 1] };
  const pp = new Plane('#pj-cv', { span: 10, snap: 0.5 });
  pp.addHandle({ get: () => S.y, set: (x, y) => { S.y = [x, y]; }, color: (P) => P.c });
  pp.addHandle({ get: () => S.u, set: (x, y) => { S.u = [x, y]; }, color: (P) => P.a });
  pp.onDrag = () => runPj();
  pp.drawFn = (c, p) => {
    const P = p.P, { y, u } = S; const uu = u[0] ** 2 + u[1] ** 2; if (uu < 1e-12) return;
    const k = (y[0] * u[0] + y[1] * u[1]) / uu; const yh = [k * u[0], k * u[1]];
    p.line([0, 0], u, alpha(P.a, 0.35), 1.5);
    const n = Math.hypot(...u); const e = [u[0] / n, u[1] / n], f = [-e[1], e[0]]; const s = 0.35 * Math.sign(k || 1); const zz = [y[0] - yh[0], y[1] - yh[1]]; const sz = Math.sign(zz[0] * f[0] + zz[1] * f[1]) || 1;
    p.poly([[yh[0] - e[0] * s, yh[1] - e[1] * s], [yh[0] - e[0] * s + f[0] * 0.35 * sz, yh[1] - e[1] * s + f[1] * 0.35 * sz], [yh[0] + f[0] * 0.35 * sz, yh[1] + f[1] * 0.35 * sz]], null, alpha(P.ink, 0.5), 1.2, false);
    p.arrow([0, 0], u, P.a, 'u'); p.arrow([0, 0], y, P.c, 'y'); p.arrow([0, 0], yh, P.d, 'ŷ', { labelOffset: [8, 14] }); p.arrow(yh, y, P.b, 'z', { dash: [5, 4], width: 2, labelOffset: [8, 0] });
  };
  function runPj() {
    pp.draw(); const out = $('#pj-out'); out.replaceChildren(); const y = S.y.map(F), u = S.u.map(F);
    const uu = dot(u, u); if (uu.isZero()) { out.append(h('p', { class: 'err' }, 'u no puede ser el vector cero.')); return; }
    const yu = dot(y, u); const k = yu.div(uu); const yh = u.map((t) => t.mul(k)); const z = y.map((t, i) => t.sub(yh[i]));
    const ny = Math.hypot(...S.y), nu = Math.hypot(...S.u); const cos = yu.toNumber() / (ny * nu || 1);
    out.append(h('div', { class: 'mathbox' }, T(`\\mathbf{y}\\cdot\\mathbf{u}=${fTex(yu)},\\quad\\mathbf{u}\\cdot\\mathbf{u}=${fTex(uu)}`, true)),
      h('div', { class: 'mathbox' }, T(`\\hat{\\mathbf{y}}=\\frac{${fTex(yu)}}{${fTex(uu)}}\\mathbf{u}=${texV(yh)},\\quad\\mathbf{z}=\\mathbf{y}-\\hat{\\mathbf{y}}=${texV(z)}`, true)),
      h('div', { class: 'mathbox' }, T(`\\mathbf{z}\\cdot\\mathbf{u}=${fTex(dot(z, u))}\\ \\checkmark,\\quad \\operatorname{dist}(\\mathbf{y},L)=\\|\\mathbf{z}\\|\\approx${fmt(Math.hypot(...z.map((t) => t.toNumber())), 4)}`, true)),
      h('p', {}, '‖y‖ ≈ ', fmt(ny, 4), ' · ‖u‖ ≈ ', fmt(nu, 4), ' · ángulo θ ≈ ', fmt(Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI, 2), '°'),
      h('div', { class: 'row' }, h('span', { class: 'badge ' + (yu.isZero() ? 'ok' : '') }, yu.isZero() ? 'y ⊥ u' : 'y no es ortogonal a u')));
  }
  runPj();

  // ======================= Gram–Schmidt =======================
  const edG = matrixEditor('#gs-ed', { label: '[\\mathbf{x}_1\\ \\cdots\\ \\mathbf{x}_p]', rows: 4, cols: 3, value: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 1, 1]], maxR: 7, maxC: 6,
    presets: [{ name: 'Ej. 6.4 (ℝ⁴, tres vectores)', value: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 1, 1]] }, { name: 'Ej. 6.4 (ℝ³, dos vectores)', value: [[3, 1], [6, 2], [0, 2]] }, { name: 'Con un vector dependiente', value: [[1, 2, 1], [0, 0, 1], [1, 2, 0]] }],
    onChange: () => { syncY(); runG(); } });
  let edY = null;
  function syncY() { const m = edG.rows; if (edY && edY.rows === m) return; const cur = edY ? edY.strings() : []; $('#gs-y').replaceChildren(); edY = matrixEditor('#gs-y', { label: '\\mathbf{y}\\ (\\text{opcional})', rows: m, cols: 1, resizable: false, value: Array.from({ length: m }, (_, i) => [cur[i] ? cur[i][0] : String([3, 1, 5, 1, 2, 0, 1][i] ?? 1)]), onChange: () => runG() }); }
  function runG() {
    const out = $('#gs-out'); guard(out, () => {
      const X = edG.get(); out.replaceChildren(); const xs = X[0].map((_, j) => col(X, j));
      const G = gramSchmidt(xs);
      G.steps.forEach((s) => {
        const terms = s.terms.map((t, i) => (t.c.isZero() ? '' : `${t.c.sign() < 0 ? '+' : '-'}${t.c.abs().isOne() ? '' : t.c.abs().tex()}\\mathbf{v}_{${i + 1}}`)).join('');
        out.append(h('div', { class: 'mathbox' }, T(`\\mathbf{v}_{${s.k + 1}}=\\mathbf{x}_{${s.k + 1}}${terms}=${texV(s.v)}${s.zero ? '\\ \\text{(es }\\mathbf{0}\\text{: }\\mathbf{x}_{' + (s.k + 1) + '}\\text{ es combinación de los anteriores; se descarta)}' : ''}`, true)));
      });
      const B = G.basis; if (!B.length) return;
      const norms = B.map((v) => Math.sqrt(dot(v, v).toNumber())); const Q = B.map((v, i) => v.map((t) => t.toNumber() / norms[i]));
      const Qm = X.map((_, i) => Q.map((q) => q[i])); const Xn = toNums(X);
      out.append(h('div', { class: 'lbl' }, 'Base ortonormal (normalizando)'), h('div', { class: 'mathbox' }, T(B.map((v, i) => `\\mathbf{u}_{${i + 1}}=\\frac{1}{\\sqrt{${fTex(dot(v, v))}}}${texV(v)}`).join(',\\quad '), true)));
      if (B.length === xs.length) {
        const R = Q.map((q) => xs.map((x) => q.reduce((s, v, i) => s + v * x[i].toNumber(), 0)));
        const tm = (A) => `\\begin{bmatrix}${A.map((r) => r.map((v) => fmt(v, 4)).join('&')).join('\\\\')}\\end{bmatrix}`;
        out.append(h('div', { class: 'lbl' }, 'Factorización QR (teorema 12)'), h('div', { class: 'mathbox' }, T(`A=QR\\approx${tm(Qm)}${tm(R)}`, true)));
        const QR = LA.mulN(Qm, R); const errQ = Math.max(...QR.flat().map((v, i) => Math.abs(v - Xn.flat()[i]))); out.append(h('p', { class: 'muted' }, `Comprobación numérica: máx |QR − A| ≈ ${errQ.toExponential(1)}`));
      } else out.append(h('p', { class: 'muted' }, 'Las columnas no son linealmente independientes, así que no hay factorización QR con R invertible.'));
      const y = guard(out, () => edY.get().map((r) => r[0])); if (!y) return;
      const yh = y.map(() => Fr.ZERO); B.forEach((v) => { const c = dot(y, v).div(dot(v, v)); v.forEach((t, i) => { yh[i] = yh[i].add(t.mul(c)); }); });
      const z = y.map((t, i) => t.sub(yh[i]));
      out.append(h('div', { class: 'lbl' }, 'Proyección de y sobre W = Gen{x₁, …}'), h('div', { class: 'mathbox' }, T(`\\hat{\\mathbf{y}}=\\operatorname{proy}_W\\mathbf{y}=${texV(yh)},\\quad\\mathbf{z}=\\mathbf{y}-\\hat{\\mathbf{y}}=${texV(z)}\\in W^{\\perp}`, true)),
        h('p', {}, 'Distancia de y a W: ', T(`\\|\\mathbf{z}\\|=\\sqrt{${fTex(dot(z, z))}}\\approx${fmt(Math.sqrt(dot(z, z).toNumber()), 4)}`)));
    });
  }
  syncY(); runG();

  // ======================= Mínimos cuadrados =======================
  const edA = matrixEditor('#ls-A', { label: 'A', rows: 3, cols: 2, value: [[4, 0], [0, 2], [1, 1]], maxR: 8, maxC: 5,
    presets: [{ name: 'Ej. 6.5 (solución única)', value: [[4, 0], [0, 2], [1, 1]] }, { name: 'Ej. 6.5 (infinitas soluciones)', value: [[1, 1, 0, 0], [1, 1, 0, 0], [1, 0, 1, 0], [1, 0, 1, 0], [1, 0, 0, 1], [1, 0, 0, 1]] }],
    onChange: () => { syncLb(); runLs(); } });
  let edLb = null;
  function syncLb() { const m = edA.rows; if (edLb && edLb.rows === m) return; const cur = edLb ? edLb.strings() : []; $('#ls-b').replaceChildren(); edLb = matrixEditor('#ls-b', { label: '\\mathbf{b}', rows: m, cols: 1, resizable: false, value: Array.from({ length: m }, (_, i) => [cur[i] ? cur[i][0] : String([2, 0, 11, 2, 5, 1, 0, 0][i])]), onChange: () => runLs() }); }
  function runLs() {
    const out = $('#ls-out'); guard(out, () => {
      const A = edA.get(), b = edLb.get().map((r) => r[0]); out.replaceChildren();
      const L = leastSquares(A, b); const s = L.sol;
      out.append(h('div', { class: 'mathbox' }, T(`A^{T}A=${texM(L.AtA)},\\quad A^{T}\\mathbf{b}=${texV(L.Atb)}`, true)));
      if (!s.consistent) { out.append(h('p', { class: 'err' }, 'Las ecuaciones normales siempre son consistentes; revisa los datos.')); return; }
      out.append(h('div', { class: 'mathbox' }, T(s.unique ? `\\hat{\\mathbf{x}}=(A^{T}A)^{-1}A^{T}\\mathbf{b}=${texV(s.part)}` : `\\hat{\\mathbf{x}}=${LA.paramTex(s).replace('\\mathbf{x} =', '')}`, true)),
        h('p', { class: 'muted' }, s.unique ? 'Las columnas de A son linealmente independientes: la solución de mínimos cuadrados es única (teorema 14).' : 'Las columnas de A son dependientes: hay infinitas soluciones de mínimos cuadrados.'));
      const Ax = mul(A, s.part.map((v) => [v])).map((r) => r[0]); const r = b.map((v, i) => v.sub(Ax[i])); const e2 = dot(r, r);
      out.append(h('div', { class: 'mathbox' }, T(`A\\hat{\\mathbf{x}}=${texV(Ax)},\\quad\\mathbf{b}-A\\hat{\\mathbf{x}}=${texV(r)},\\quad\\|\\mathbf{b}-A\\hat{\\mathbf{x}}\\|=\\sqrt{${fTex(e2)}}\\approx${fmt(Math.sqrt(e2.toNumber()), 4)}`, true)));
    });
  }
  syncLb(); runLs();

  // ======================= Ajuste de curvas =======================
  const AJ = { pts: [[2, 1], [5, 2], [7, 3], [8, 3]], deg: 1 };
  const pa = new Plane('#aj-cv', { span: 12, cx: 5, cy: 2.5, snap: 0.25 }); pa.panEnabled = false;
  function rebuildHandles() { pa.handles = AJ.pts.map((q, i) => ({ get: () => AJ.pts[i], set: (x, y) => { AJ.pts[i] = [x, y]; }, color: (P) => P.c })); }
  pa.onClick = (pt) => { const s = 0.25; AJ.pts.push([Math.round(pt[0] / s) * s, Math.round(pt[1] / s) * s]); rebuildHandles(); runAj(); };
  pa.onDrag = () => runAj();
  let beta = null;
  const evalB = (x) => (beta ? beta.reduce((s, b, k) => s + b * x ** k, 0) : NaN);
  pa.drawFn = (c, p) => { const P = p.P; if (beta) { p.curve(evalB, P.d, 2.5); AJ.pts.forEach((q) => { c.save(); c.strokeStyle = P.b; c.lineWidth = 1.5; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(p.X(q[0]), p.Y(q[1])); c.lineTo(p.X(q[0]), p.Y(evalB(q[0]))); c.stroke(); c.restore(); }); } };
  $$('#ajuste [data-deg]').forEach((b) => b.onclick = () => { AJ.deg = +b.dataset.deg; $$('#ajuste [data-deg]').forEach((x) => x.setAttribute('aria-pressed', x === b)); runAj(); });
  $('#aj-clear').onclick = () => { AJ.pts = []; rebuildHandles(); runAj(); };
  $('#aj-demo').onclick = () => { AJ.pts = [[1, 1.8], [2, 2.7], [3, 3.4], [4, 3.8], [5, 3.9], [6, 3.6], [7, 3.1], [8, 2.2], [9, 1]]; rebuildHandles(); runAj(); };
  function runAj() {
    const out = $('#aj-out'); out.replaceChildren(); const d = AJ.deg; const n = AJ.pts.length;
    if (n < d + 1) { beta = null; pa.draw(); out.append(h('p', { class: 'muted' }, `Agrega al menos ${d + 1} puntos (haz clic en el plano). Hay ${n}.`)); return; }
    const X = AJ.pts.map(([x]) => Array.from({ length: d + 1 }, (_, k) => F(x).pow(k))); const y = AJ.pts.map(([, v]) => F(v));
    const L = leastSquares(X, y); const s = L.sol;
    if (!s.unique) { beta = null; pa.draw(); out.append(h('p', { class: 'err' }, 'Hay puntos con la misma x en cantidad insuficiente: XᵀX no es invertible. Agrega puntos con abscisas distintas.')); return; }
    beta = s.part.map((v) => v.toNumber()); pa.draw();
    const names = ['\\beta_0', '\\beta_1', '\\beta_2', '\\beta_3'];
    const model = 'y=' + names.slice(0, d + 1).map((b, k) => `${b}${k ? (k === 1 ? 'x' : `x^{${k}}`) : ''}`).join('+');
    const fit = 'y=' + beta.map((b, k) => `${k && b >= 0 ? '+' : ''}${fmt(b, 4)}${k ? (k === 1 ? 'x' : `x^{${k}}`) : ''}`).join('');
    const res = AJ.pts.map(([x, v]) => v - evalB(x)); const sse = res.reduce((a, r) => a + r * r, 0);
    const ym = AJ.pts.reduce((a, q) => a + q[1], 0) / n; const sst = AJ.pts.reduce((a, q) => a + (q[1] - ym) ** 2, 0);
    out.append(h('div', { class: 'mathbox' }, T(model, true)), h('div', { class: 'mathbox' }, T(`X^{T}X=${texM(L.AtA)},\\quad X^{T}\\mathbf{y}=${texV(L.Atb)}`, true)),
      h('div', { class: 'mathbox' }, T(`\\boldsymbol{\\beta}=${texV(s.part)}`, true)), h('div', { class: 'mathbox' }, T(fit, true)),
      h('p', {}, 'Suma de cuadrados de los residuos: ', h('b', {}, fmt(sse, 4)), sst > 1e-12 ? [' · R² = ', h('b', {}, fmt(1 - sse / sst, 4))] : ''));
  }
  rebuildHandles(); runAj();

  // ======================= Legendre / evaluación =======================
  const polyMul = (p, q) => { const r = Array(p.length + q.length - 1).fill(Fr.ZERO); p.forEach((a, i) => q.forEach((b, j) => { r[i + j] = r[i + j].add(a.mul(b)); })); return r; };
  const polyEval = (p, t) => p.reduce((s, a, k) => s.add(a.mul(Fr.of(t).pow(k))), Fr.ZERO);
  const polyEvalN = (p, t) => p.reduce((s, a, k) => s + a.toNumber() * t ** k, 0);
  function parsePoly(s) { const src = s.replace(/\s+/g, '').replace(/−/g, '-').replace(/x/g, 't'); const c = []; src.replace(/-/g, '+-').split('+').filter(Boolean).forEach((tm) => { const m = /^([+-]?[\d./]*)(t(?:\^(\d+))?)?$/.exec(tm); if (!m || (m[1] === '' && !m[2])) throw new Error(`No entiendo «${tm}»`); let k0 = m[1]; if (k0 === '' || k0 === '+') k0 = '1'; if (k0 === '-') k0 = '-1'; const k = m[2] ? (m[3] ? +m[3] : 1) : 0; while (c.length <= k) c.push(Fr.ZERO); c[k] = c[k].add(Fr.parse(k0)); }); return c.length ? c : [Fr.ZERO]; }
  const pTex = (v) => { let s = ''; for (let k = v.length - 1; k >= 0; k--) { const a = v[k]; if (!a || a.isZero()) continue; const sg = a.sign() < 0 ? '-' : s ? '+' : ''; const b = a.abs(); s += sg + (k === 0 ? b.tex() : (b.isOne() ? '' : b.tex()) + (k === 1 ? 't' : `t^{${k}}`)); } return s || '0'; };
  const pl = new Plane('#lg-cv', { span: 3.2 }); pl.panEnabled = false; let lgPolys = [];
  const colors = (P) => [P.a, P.b, P.c, P.d, P.e, P.ink];
  pl.drawFn = (c, p) => { const P = p.P; lgPolys.forEach((q, i) => { const mx = Math.max(...Array.from({ length: 41 }, (_, k) => Math.abs(polyEvalN(q, -1 + k / 20))), 1e-9); p.curve((t) => (t >= -1.0001 && t <= 1.0001 ? polyEvalN(q, t) / mx : NaN), colors(P)[i % 6], 2.2); }); };
  ['#lg-ip', '#lg-pts', '#lg-in'].forEach((s) => $(s).addEventListener('input', () => runLg()));
  function runLg() {
    const out = $('#lg-out'); $('#lg-ptsl').hidden = $('#lg-ip').value !== 'ev'; guard(out, () => {
      out.replaceChildren(); const ps = $('#lg-in').value.split('\n').map((x) => x.trim()).filter(Boolean).map(parsePoly);
      let ip;
      if ($('#lg-ip').value === 'int') ip = (p, q) => polyMul(p, q).reduce((s, a, k) => (k % 2 ? s : s.add(a.mul(new Fr(2n, BigInt(k + 1))))), Fr.ZERO);
      else { const pts = $('#lg-pts').value.split(',').map((x) => x.trim()).filter(Boolean).map((x) => Fr.parse(x)); if (!pts.length) throw new Error('Escribe al menos un punto.'); ip = (p, q) => pts.reduce((s, t) => s.add(polyEval(p, t).mul(polyEval(q, t))), Fr.ZERO); }
      const sub = (p, q, c) => { const r = p.slice(); while (r.length < q.length) r.push(Fr.ZERO); q.forEach((a, k) => { r[k] = r[k].sub(a.mul(c)); }); return r; };
      const basis = [];
      ps.forEach((x, k) => { let v = x; basis.forEach((u) => { v = sub(v, u, ip(x, u).div(ip(u, u))); }); if (ip(v, v).isZero()) { out.append(h('p', { class: 'muted' }, `p${k + 1} depende de los anteriores (o tiene norma 0 con este producto interior): se descarta.`)); return; } basis.push(v); });
      lgPolys = basis;
      basis.forEach((v, i) => out.append(h('div', { class: 'mathbox' }, T(`q_{${i}}(t)=${pTex(v)},\\qquad\\langle q_{${i}},q_{${i}}\\rangle=${fTex(ip(v, v))}`, true))));
      const leg = $('#lg-leg'); leg.replaceChildren(...basis.map((_, i) => h('span', {}, h('i', { style: `background:var(--c${(i % 5) + 1})` }), `q${i} (escalado a [−1, 1])`)));
      if ($('#lg-ip').value === 'int' && basis.length) out.append(h('p', { class: 'muted' }, 'Con 1, t, t², t³ salen múltiplos de los polinomios de Legendre: 1, t, t² − 1/3, t³ − (3/5)t.'));
    });
    pl.draw();
  }
  runLg();

  // ======================= Fourier =======================
  const fns = { saw: (t) => t, sq: (t) => (t < Math.PI ? 1 : -1), tri: (t) => Math.abs(t - Math.PI), par: (t) => (t - Math.PI) ** 2 };
  let N = 3; slider('#fo-sl', { tex: 'n', min: 0, max: 30, step: 1, value: 3, onInput: (v) => { N = v; runFo(); } });
  const pf = new Plane('#fo-cv', { span: 8.5, cx: Math.PI, cy: 3 }); pf.panEnabled = false; let coef = null;
  const integ = (g) => { const M = 2000; let s = 0; for (let i = 0; i < M; i++) { const t = (i + 0.5) * 2 * Math.PI / M; s += g(t); } return s * 2 * Math.PI / M; };
  const approx = (t) => coef.a[0] / 2 + coef.a.slice(1).reduce((s, a, k) => s + a * Math.cos((k + 1) * t) + coef.b[k + 1] * Math.sin((k + 1) * t), 0);
  pf.drawFn = (c, p) => { const P = p.P; const f = fns[$('#fo-f').value]; p.curve((t) => (t >= 0 && t <= 2 * Math.PI ? f(t) : NaN), P.ink, 2); if (coef) p.curve((t) => (t >= 0 && t <= 2 * Math.PI ? approx(t) : NaN), P.d, 2.2); };
  $('#fo-f').onchange = () => runFo();
  function runFo() {
    const f = fns[$('#fo-f').value]; const a = [], b = [0];
    for (let k = 0; k <= N; k++) { a.push(integ((t) => f(t) * Math.cos(k * t)) / Math.PI); if (k) b.push(integ((t) => f(t) * Math.sin(k * t)) / Math.PI); }
    coef = { a, b }; const ys = Array.from({ length: 200 }, (_, i) => f(i * 2 * Math.PI / 199)); const lo = Math.min(...ys), hi = Math.max(...ys); pf.view.cy = (lo + hi) / 2; pf.view.span = Math.max(7, (hi - lo) * 1.6); pf.draw();
    const terms = [`${fmt(a[0] / 2, 4)}`]; for (let k = 1; k <= Math.min(N, 5); k++) { if (Math.abs(a[k]) > 1e-6) terms.push(`${a[k] < 0 ? '-' : '+'}${fmt(Math.abs(a[k]), 4)}\\cos ${k}t`); if (Math.abs(b[k]) > 1e-6) terms.push(`${b[k] < 0 ? '-' : '+'}${fmt(Math.abs(b[k]), 4)}\\operatorname{sen} ${k}t`); }
    const err = Math.sqrt(integ((t) => (f(t) - approx(t)) ** 2));
    $('#fo-out').replaceChildren(h('div', { class: 'mathbox' }, T(`f(t)\\approx ${terms.join('')}${N > 5 ? '+\\cdots' : ''}`, true)), h('p', {}, 'Error ', T('\\|f-\\hat f\\|'), ` ≈ ${fmt(err, 4)} (disminuye al aumentar n).`),
      $('#fo-f').value === 'saw' ? h('p', { class: 'muted' }, 'Como en el ejemplo del libro: para f(t) = t, a₀/2 = π, aₖ = 0 y bₖ = −2/k.') : '');
  }
  runFo();

  UI.chrome();
});
