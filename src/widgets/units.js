import { $, segVal, initSeg } from '../lib/dom.js';

export function initUnits() {
  const ITEMS = {
    cap: { unit: 'F', base: 1e-7, steps: [[1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']], def: 3 },
    res: { unit: 'Ω', base: 4700, steps: [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm']], def: 1 },
    cur: { unit: 'A', base: 0.005, steps: [[1, ''], [1e-3, 'm'], [1e-6, 'µ']], def: 1 },
    rds: { unit: 'Ω', base: 0.04, steps: [[1e3, 'k'], [1, ''], [1e-3, 'm']], def: 2 },
  };
  const seg = $('#un-item'), rng = $('#un-step');
  const fmt = n => {
    if (n >= 1000) return Math.round(n).toLocaleString('en-US');
    if (n >= 1) return Number(n.toPrecision(4)).toString();
    return n.toFixed(Math.min(9, Math.max(1, Math.ceil(-Math.log10(n)) + 1))).replace(/0+$/, '').replace(/\.$/, '');
  };
  function sync(resetIdx) {
    const it = ITEMS[segVal(seg)];
    rng.max = it.steps.length - 1;
    if (resetIdx) rng.value = it.def;
    const [f, p] = it.steps[+rng.value];
    const v = it.base / f;
    $('#un-p-o').textContent = (p || 'base ') + it.unit;
    $('#un-val').textContent = fmt(v) + ' ' + p + it.unit;
    $('#un-note').textContent = 'Also equals: ' + it.steps.map(([ff, pp]) => fmt(it.base / ff) + ' ' + pp + it.unit).join(' = ');
  }
  initSeg(seg, () => sync(true)); rng.addEventListener('input', () => sync(false)); sync(true);
}
