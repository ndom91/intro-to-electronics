// Format a number with an SI prefix: si(0.00033, 'A') -> "330 µA"
export function si(v, unit = '', digits = 3) {
  if (!isFinite(v)) return '∞ ' + unit;
  if (v === 0) return '0 ' + unit;
  const a = Math.abs(v);
  const P = [
    [1e9, 'G'],
    [1e6, 'M'],
    [1e3, 'k'],
    [1, ''],
    [1e-3, 'm'],
    [1e-6, 'µ'],
    [1e-9, 'n'],
    [1e-12, 'p'],
  ];
  for (const [f, p] of P) {
    if (a >= f * 0.9995) return parseFloat((v / f).toPrecision(digits)) + ' ' + p + unit;
  }
  return v.toExponential(2) + ' ' + unit;
}

export const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2];

export function e12Range(lo, hi) {
  const out = [];
  for (let d = 1; d <= hi; d *= 10) {
    for (const e of E12) {
      const v = +(e * d).toPrecision(3);
      if (v >= lo && v <= hi) out.push(v);
    }
  }
  return out;
}

export const E12_ALL = e12Range(1, 1e7);
export const eUp = r => E12_ALL.find(v => v >= r * 0.999) ?? r;
export const eDown = r => [...E12_ALL].reverse().find(v => v <= r * 1.001) ?? r;
