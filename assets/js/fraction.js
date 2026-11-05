/* Fracciones exactas con BigInt. Script clásico (sin módulos) para que funcione abriendo el archivo directamente. */
(function (global) {
  'use strict';
  const babs = (a) => (a < 0n ? -a : a);
  function bgcd(a, b) { a = babs(a); b = babs(b); while (b) { [a, b] = [b, a % b]; } return a; }

  class Fr {
    constructor(n, d = 1n) {
      n = BigInt(n); d = BigInt(d);
      if (d === 0n) throw new Error('División por cero');
      if (d < 0n) { n = -n; d = -d; }
      const g = bgcd(n, d) || 1n;
      this.n = n / g; this.d = d / g;
    }
    static of(v) {
      if (v instanceof Fr) return v;
      if (typeof v === 'bigint') return new Fr(v, 1n);
      if (typeof v === 'number') {
        if (!isFinite(v)) throw new Error('Número no finito');
        if (Number.isInteger(v)) return new Fr(BigInt(v), 1n);
        return Fr.parse(String(v));
      }
      return Fr.parse(String(v));
    }
    /* Acepta: 3, -2, 3/4, -1.25, 1e-3, (2/3) */
    static parse(s) {
      s = String(s).trim().replace(/^\((.*)\)$/, '$1').replace(/\s+/g, '').replace(',', '.').replace('−', '-');
      if (s === '' || s === '-' || s === '+') throw new Error('Celda vacía');
      if (s.includes('/')) {
        const parts = s.split('/');
        if (parts.length !== 2) throw new Error('Fracción no válida: ' + s);
        return Fr.parse(parts[0]).div(Fr.parse(parts[1]));
      }
      const m = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(s);
      if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) throw new Error('No es un número: ' + s);
      const sign = m[1] === '-' ? -1n : 1n;
      const ip = m[2] || '0', fp = m[3] || '';
      let n = BigInt(ip + fp) * sign, d = 10n ** BigInt(fp.length);
      const e = m[4] ? parseInt(m[4], 10) : 0;
      if (e > 0) n *= 10n ** BigInt(e); else if (e < 0) d *= 10n ** BigInt(-e);
      return new Fr(n, d);
    }
    add(b) { b = Fr.of(b); return new Fr(this.n * b.d + b.n * this.d, this.d * b.d); }
    sub(b) { b = Fr.of(b); return new Fr(this.n * b.d - b.n * this.d, this.d * b.d); }
    mul(b) { b = Fr.of(b); return new Fr(this.n * b.n, this.d * b.d); }
    div(b) { b = Fr.of(b); if (b.n === 0n) throw new Error('División por cero'); return new Fr(this.n * b.d, this.d * b.n); }
    neg() { return new Fr(-this.n, this.d); }
    inv() { return new Fr(this.d, this.n); }
    abs() { return new Fr(babs(this.n), this.d); }
    pow(k) { let r = Fr.ONE, b = this; if (k < 0) { b = b.inv(); k = -k; } for (let i = 0; i < k; i++) r = r.mul(b); return r; }
    isZero() { return this.n === 0n; }
    isOne() { return this.n === 1n && this.d === 1n; }
    isInt() { return this.d === 1n; }
    sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
    eq(b) { b = Fr.of(b); return this.n === b.n && this.d === b.d; }
    cmp(b) { b = Fr.of(b); const x = this.n * b.d - b.n * this.d; return x > 0n ? 1 : x < 0n ? -1 : 0; }
    toNumber() { return Number(this.n) / Number(this.d); }
    toString() { return this.d === 1n ? this.n.toString() : `${this.n}/${this.d}`; }
    /* LaTeX: \frac{a}{b} o -\frac{a}{b} */
    tex() {
      if (this.d === 1n) return this.n.toString();
      const s = this.n < 0n ? '-' : '';
      return `${s}\\frac{${babs(this.n)}}{${this.d}}`;
    }
    /* Coeficiente delante de algo: "" para 1, "-" para -1 */
    coefTex() { if (this.isOne()) return ''; if (this.eq(-1)) return '-'; return this.tex(); }
  }
  Fr.ZERO = new Fr(0n); Fr.ONE = new Fr(1n);
  global.Fr = Fr;
})(typeof window !== 'undefined' ? window : globalThis);
