/* Capítulo 8: baricéntricas, envolvente convexa, hiperplanos, Bézier */
window.addEventListener('DOMContentLoaded', () => {
  const { $, $$, h, T, Plane, slider, alpha, fmt } = UI;
  const { F, texV, solveAug, fTex } = LA;

  // ======================= Baricéntricas =======================
  const B = { a: [[-3, -2], [4, -1], [0, 3.5]], p: [0.5, 0.5] };
  const pb = new Plane('#bc-cv', { span: 10, snap: 0.5 }); pb.panEnabled = false;
  B.a.forEach((_, i) => pb.addHandle({ get: () => B.a[i], set: (x, y) => { B.a[i] = [x, y]; }, color: (P) => [P.a, P.b, P.c][i] }));
  pb.addHandle({ get: () => B.p, set: (x, y) => { B.p = [x, y]; }, color: (P) => P.d });
  pb.onDrag = () => runB();
  let bary = null;
  pb.drawFn = (c, p) => {
    const P = p.P; const [a1, a2, a3] = B.a;
    // líneas de los lados extendidas: separan las regiones de signos
    [[a1, a2], [a2, a3], [a3, a1]].forEach(([u, v]) => p.line(u, [v[0] - u[0], v[1] - u[1]], alpha(P.muted, 0.35), 1, [4, 4]));
    const inside = bary && bary.every((x) => x.sign() >= 0);
    p.poly(B.a, alpha(inside ? P.c : P.a, 0.12), P.ink, 1.8);
    B.a.forEach((v, i) => p.label(`a${'₁₂₃'[i]}`, v, [P.a, P.b, P.c][i], [10, -12]));
    p.label('p', B.p, P.d, [10, -12]);
  };
  function runB() {
    const out = $('#bc-out'); out.replaceChildren(); const fa = B.a.map((v) => v.map((x) => F(x))); const fp = B.p.map((x) => F(x));
    const M = [[fa[0][0], fa[1][0], fa[2][0], fp[0]], [fa[0][1], fa[1][1], fa[2][1], fp[1]], [Fr.ONE, Fr.ONE, Fr.ONE, Fr.ONE]];
    const s = solveAug(M);
    if (!s.consistent || !s.unique) { bary = null; pb.draw(); out.append(h('p', { class: 'err' }, 'Los tres vértices están alineados: el conjunto es afínmente dependiente y no hay coordenadas baricéntricas únicas.')); return; }
    bary = s.part; pb.draw();
    const [r, t1, t2] = bary; const inside = bary.every((x) => x.sign() >= 0); const onEdge = inside && bary.some((x) => x.isZero());
    out.append(h('div', { class: 'mathbox' }, T(`${LA.texM(M, { aug: 3 })}`, true)),
      h('div', { class: 'mathbox' }, T(`(r,s,t)=(${fTex(r)},\\ ${fTex(t1)},\\ ${fTex(t2)}),\\quad r+s+t=${fTex(r.add(t1).add(t2))}`, true)),
      h('div', { class: 'mathbox' }, T(`\\mathbf{p}=${fTex(r)}\\,\\mathbf{a}_1${t1.sign() < 0 ? '' : '+'}${fTex(t1)}\\,\\mathbf{a}_2${t2.sign() < 0 ? '' : '+'}${fTex(t2)}\\,\\mathbf{a}_3`, true)),
      h('p', { class: 'verdict' }, h('span', { class: 'badge ' + (inside ? 'ok' : 'bad') }, onEdge ? 'Sobre el borde' : inside ? 'Dentro del triángulo' : 'Fuera del triángulo'), ' ', inside ? 'Todas las coordenadas son ≥ 0: p es combinación convexa de los vértices.' : `La coordenada negativa indica de qué lado está p: ${['r', 's', 't'].filter((_, i) => bary[i].sign() < 0).join(', ')} < 0 corresponde al lado opuesto al vértice ${bary.map((x, i) => (x.sign() < 0 ? 'a' + (i + 1) : null)).filter(Boolean).join(', ')}.`));
  }
  runB();

  // ======================= Envolvente convexa =======================
  const C = { S: [[-3, -1], [-1, 2.5], [2, 3], [3.5, 0], [1, -2.5], [0, 0.5], [1.5, 1]], p: [0.5, -0.5] };
  const pc = new Plane('#cv-cv', { span: 10, snap: 0.5 }); pc.panEnabled = false;
  pc.addHandle({ get: () => C.p, set: (x, y) => { C.p = [x, y]; }, color: (P) => P.d });
  pc.onClick = (pt) => { C.S.push([Math.round(pt[0] * 2) / 2, Math.round(pt[1] * 2) / 2]); runC(); };
  pc.onDrag = () => runC();
  function hull(pts) {
    const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((q, i, arr) => !i || q[0] !== arr[i - 1][0] || q[1] !== arr[i - 1][1]);
    if (P.length < 3) return P; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = []; P.forEach((q) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
    for (let i = P.length - 1; i >= 0; i--) { const q = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
    return lo.slice(0, -1).concat(up.slice(0, -1));
  }
  function triangleFor(H, p) { // triangulación en abanico desde H[0]
    for (let i = 1; i + 1 < H.length; i++) { const tri = [H[0], H[i], H[i + 1]]; const s = baryN(tri, p); if (s && s.every((x) => x >= -1e-12)) return { tri, s }; } return null; }
  function baryN([a, b, c], p) { const d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-12) return null; const s = ((p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1])) / d; const t = ((b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1])) / d; return [1 - s - t, s, t]; }
  let cur = null;
  pc.drawFn = (c, p) => { const P = p.P; const H = hull(C.S); if (H.length >= 3) p.poly(H, alpha(P.a, 0.12), P.a, 2); else if (H.length === 2) p.poly(H, null, P.a, 2, false);
    if (cur) p.poly(cur.tri, alpha(P.d, 0.15), alpha(P.d, 0.8), 1.5);
    C.S.forEach((q) => p.point(q, P.c, 4.5)); p.label('p', C.p, P.d, [10, -12]); };
  function runC() {
    const H = hull(C.S); cur = H.length >= 3 ? triangleFor(H, C.p) : null; pc.draw();
    const out = $('#cv-out'); out.replaceChildren(h('p', {}, `${C.S.length} puntos en S · ${H.length} vértices en la envolvente.`));
    if (H.length < 3) { out.append(h('p', { class: 'muted' }, 'Agrega al menos tres puntos no alineados.')); return; }
    if (cur) { const [a, b, cc] = cur.tri; out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge ok' }, 'p ∈ conv S'), ' Basta un triángulo con vértices en S (Carathéodory):'),
      h('div', { class: 'mathbox' }, T(`\\mathbf{p}\\approx${fmt(cur.s[0], 3)}(${fmt(a[0])},${fmt(a[1])})+${fmt(cur.s[1], 3)}(${fmt(b[0])},${fmt(b[1])})+${fmt(cur.s[2], 3)}(${fmt(cc[0])},${fmt(cc[1])})`, true))); }
    else out.append(h('p', { class: 'verdict' }, h('span', { class: 'badge bad' }, 'p ∉ conv S'), ' Ningún triángulo de puntos de S lo contiene.'));
  }
  $('#cv-clear').onclick = () => { C.S = []; runC(); };
  $('#cv-rand').onclick = () => { C.S = Array.from({ length: 9 }, () => [Math.round((Math.random() * 8 - 4) * 2) / 2, Math.round((Math.random() * 7 - 3.5) * 2) / 2]); runC(); };
  runC();

  // ======================= Hiperplanos =======================
  const Hp = { n: [1, -1], d: 0, A: [[-3, 2], [-2, 3.5], [-3.5, 0.5], [-1.5, 1.5]], B: [[2, -1], [3, 1], [3.5, -2.5], [1.5, -3]] };
  slider('#hp-sl', { tex: 'd', min: -6, max: 6, step: 0.25, value: 0, onInput: (v) => { Hp.d = v; runH(); } });
  const ph = new Plane('#hp-cv', { span: 10, snap: 0.25 }); ph.panEnabled = false;
  ph.addHandle({ get: () => Hp.n, set: (x, y) => { Hp.n = [x, y]; }, color: (P) => P.d });
  Hp.A.forEach((_, i) => ph.addHandle({ get: () => Hp.A[i], set: (x, y) => { Hp.A[i] = [x, y]; }, color: (P) => P.a, r: 5 }));
  Hp.B.forEach((_, i) => ph.addHandle({ get: () => Hp.B[i], set: (x, y) => { Hp.B[i] = [x, y]; }, color: (P) => P.b, r: 5 }));
  ph.onDrag = () => runH();
  ph.drawFn = (c, p) => {
    const P = p.P, n = Hp.n; const nn = n[0] ** 2 + n[1] ** 2; if (nn < 1e-12) return; const x0 = [n[0] * Hp.d / nn, n[1] * Hp.d / nn];
    const { x0: X0, x1, y0, y1 } = p.bounds; const big = 100; const dir = [-n[1], n[0]];
    const side = [[x0[0] - dir[0] * big, x0[1] - dir[1] * big], [x0[0] + dir[0] * big, x0[1] + dir[1] * big], [x0[0] + dir[0] * big + n[0] * big, x0[1] + dir[1] * big + n[1] * big], [x0[0] - dir[0] * big + n[0] * big, x0[1] - dir[1] * big + n[1] * big]];
    p.poly(side, alpha(P.d, 0.07), null); void X0; void x1; void y0; void y1;
    p.line(x0, dir, P.d, 2.5); p.arrow([0, 0], n, P.d, 'n');
    p.label('f ≥ d', [x0[0] + n[0] / Math.sqrt(nn) * 1.2, x0[1] + n[1] / Math.sqrt(nn) * 1.2], P.d);
  };
  function runH() {
    ph.draw(); const f = (q) => Hp.n[0] * q[0] + Hp.n[1] * q[1]; const fa = Hp.A.map(f), fb = Hp.B.map(f); const d = Hp.d;
    const aHi = fa.every((v) => v >= d), aLo = fa.every((v) => v <= d), bHi = fb.every((v) => v >= d), bLo = fb.every((v) => v <= d);
    const sep = (aHi && bLo) || (aLo && bHi); const strict = (fa.every((v) => v > d) && fb.every((v) => v < d)) || (fa.every((v) => v < d) && fb.every((v) => v > d));
    $('#hp-out').replaceChildren(h('div', { class: 'mathbox' }, T(`H=[f:d],\\quad f(\\mathbf{x})=${fmt(Hp.n[0])}x_1${Hp.n[1] < 0 ? '-' : '+'}${fmt(Math.abs(Hp.n[1]))}x_2,\\quad d=${fmt(d)}`, true)),
      h('p', {}, 'Valores de f en A: ', fa.map((v) => fmt(v, 2)).join(', ')), h('p', {}, 'Valores de f en B: ', fb.map((v) => fmt(v, 2)).join(', ')),
      h('p', { class: 'verdict' }, h('span', { class: 'badge ' + (sep ? 'ok' : 'bad') }, strict ? 'H separa A y B estrictamente' : sep ? 'H separa A y B' : 'H no separa A y B'), ' ', sep ? '' : 'Mueve la normal o d. Arrastra también los puntos.'));
  }
  runH();

  // ======================= Bézier =======================
  const Z = { deg: 3, P: [[-4, -2], [-2, 3], [2, 3.5], [4, -1.5]], t: 0.4 };
  slider('#bz-sl', { tex: 't', min: 0, max: 1, step: 0.01, value: 0.4, onInput: (v) => { Z.t = v; runZ(); } });
  const pz = new Plane('#bz-cv', { span: 10, snap: 0.25 }); pz.panEnabled = false;
  function handles() { pz.handles = Z.P.slice(0, Z.deg + 1).map((_, i) => ({ get: () => Z.P[i], set: (x, y) => { Z.P[i] = [x, y]; }, color: (P) => P.ink })); }
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const cast = (pts, t) => { const levels = [pts]; while (levels[levels.length - 1].length > 1) { const L = levels[levels.length - 1]; levels.push(L.slice(1).map((q, i) => lerp(L[i], q, t))); } return levels; };
  pz.onDrag = () => runZ();
  pz.drawFn = (c, p) => {
    const P = p.P; const pts = Z.P.slice(0, Z.deg + 1);
    if ($('#bz-hull').checked) { const sorted = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; sorted.forEach((q) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }); for (let i = sorted.length - 1; i >= 0; i--) { const q = sorted[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } p.poly(lo.slice(0, -1).concat(up.slice(0, -1)), alpha(P.a, 0.08), null); }
    p.poly(pts, null, alpha(P.ink, 0.45), 1.2, false);
    const curve = Array.from({ length: 101 }, (_, k) => cast(pts, k / 100).pop()[0]); p.poly(curve, null, P.d, 3, false);
    const lv = cast(pts, Z.t); lv.slice(1, -1).forEach((L) => { p.poly(L, null, alpha(P.e, 0.8), 1.5, false); L.forEach((q) => p.point(q, P.e, 3.5)); });
    p.point(lv[lv.length - 1][0], P.d, 6);
    pts.forEach((q, i) => p.label(`p${'₀₁₂₃'[i]}`, q, P.ink, [10, -12]));
  };
  $$('#bezier [data-bz]').forEach((b) => b.onclick = () => { Z.deg = +b.dataset.bz; $$('#bezier [data-bz]').forEach((x) => x.setAttribute('aria-pressed', x === b)); handles(); runZ(); });
  $('#bz-hull').onchange = () => pz.draw();
  function runZ() {
    pz.draw(); const pts = Z.P.slice(0, Z.deg + 1); const x = cast(pts, Z.t).pop()[0]; const t = Z.t;
    const w = Z.deg === 3 ? [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3] : [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    const MB = Z.deg === 3 ? '\\begin{bmatrix}1&-3&3&-1\\\\0&3&-6&3\\\\0&0&3&-3\\\\0&0&0&1\\end{bmatrix}' : '\\begin{bmatrix}1&-2&1\\\\0&2&-2\\\\0&0&1\\end{bmatrix}';
    $('#bz-out').replaceChildren(h('div', { class: 'mathbox' }, T(`\\mathbf{x}(${fmt(t, 2)})=${w.map((v, i) => `${fmt(v, 3)}\\,\\mathbf{p}_{${i}}`).join('+')}\\approx(${fmt(x[0], 3)},\\,${fmt(x[1], 3)})`, true)),
      h('div', { class: 'mathbox' }, T(`M_B=${MB}`, true)),
      h('p', { class: 'muted' }, `Los pesos suman ${fmt(w.reduce((a, b) => a + b, 0), 3)} y son ≥ 0 para 0 ≤ t ≤ 1: x(t) es combinación convexa de los puntos de control.`));
  }
  handles(); runZ();

  UI.chrome();
});
