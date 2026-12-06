import { $, segVal, initSeg, setSeg } from '../lib/dom.js';
import { si, e12Range } from '../lib/electronics.js';
import { svgEl, drawAxes, pathFrom } from '../lib/svg.js';

export function initRc() {
  const RV = e12Range(100, 1e6), rIn = $('#rc-r'), cSeg = $('#rc-c'), scaleSeg = $('#rc-scale');
  rIn.max = RV.length - 1; rIn.value = RV.indexOf(10000);
  const box = { x: 44, y: 12, w: 274, h: 150 }, VIH = 2.475, LN4 = Math.log(4);
  const fmtT = s => si(s, 's', 2);
  function update(note) {
    const R = RV[+rIn.value], C = +segVal(cSeg), tau = R * C, tHigh = tau * LN4;
    const fixed = segVal(scaleSeg) === 'fixed';
    $('#rc-r-o').textContent = si(R, 'Ω');
    $('#rc-tau').textContent = fmtT(tau); $('#rc-high').textContent = fmtT(tHigh); $('#rc-5tau').textContent = fmtT(5 * tau);
    const tmax = fixed ? 0.05 : 6 * tau;
    const m = fixed
      ? drawAxes($('#rc-axes'), box, [0, 50], [0, 3.3], [0, 10, 20, 30, 40, 50], [0, 1, 2, 3, 3.3], v => v + ' ms', v => v + ' V', 'time (fixed 50 ms window)', '')
      : drawAxes($('#rc-axes'), box, [0, 6], [0, 3.3], [0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3, 3.3], v => v === 0 ? '0' : v + 'τ', v => v + ' V', 'time (τ = ' + fmtT(tau) + ')', '');
    const xMax = fixed ? 50 : 6;
    const pts = [];
    for (let k = 0; k <= 140; k++) {
      const u = k / 140 * xMax;
      const t = fixed ? u / 1000 : u * tau;
      pts.push([u, 3.3 * (1 - Math.exp(-t / tau))]);
    }
    $('#rc-curve').setAttribute('d', pathFrom(m, pts));
    $('#rc-vih').setAttribute('d', pathFrom(m, [[0, VIH], [xMax, VIH]]));
    const g = $('#rc-marks'); g.innerHTML = '';
    svgEl('text', { x: box.x + box.w - 4, y: m.y(VIH) - 4, 'text-anchor': 'end', class: 'lbl-s', fill: '#145b38' }, g).textContent = 'HIGH (2.48 V)';
    const marks = [[tau, 3.3 * (1 - Math.exp(-1)), '1τ (63 %)'], [tHigh, VIH, 'HIGH']];
    if (!fixed || 5 * tau <= 0.05) marks.push([5 * tau, 3.3 * (1 - Math.exp(-5)), '5τ']);
    marks.forEach(([t, y, l]) => {
      const u = fixed ? t * 1000 : t / tau;
      if (u > xMax) return;
      const isHi = l === 'HIGH';
      svgEl('circle', { cx: m.x(u), cy: m.y(y), r: 4, fill: '#fff', stroke: isHi ? '#1b7a4b' : '#174a88', 'stroke-width': 2 }, g);
      if (isHi) {
        const left = m.x(u) > box.x + 56;
        svgEl('text', { x: m.x(u) + (left ? -7 : 7), y: m.y(y) - 7, 'text-anchor': left ? 'end' : 'start', class: 'lbl-s', fill: '#145b38', 'font-weight': '600' }, g).textContent = fmtT(tHigh);
      } else {
        const nearRight = m.x(u) > box.x + box.w - 30;
        svgEl('text', { x: nearRight ? m.x(u) - 8 : m.x(u) + 6, y: m.y(y) + 15, 'text-anchor': nearRight ? 'end' : 'start', class: 'lbl-s', fill: '#55636a' }, g).textContent = l;
      }
    });
    if (note) $('#rc-note').innerHTML = note;
    else if (fixed && tau > 0.06) $('#rc-note').innerHTML = `<b>Slow ramp (τ = ${fmtT(tau)}):</b> barely rises within 50 ms. Switch to <b>Auto-fit (6 τ)</b> to see the whole curve.`;
    else if (fixed && tau < 0.0005) $('#rc-note').innerHTML = `<b>Very fast ramp (τ = ${fmtT(tau)}):</b> finishes almost instantly on a 50 ms scale. Switch to <b>Auto-fit (6 τ)</b> to zoom in.`;
    else $('#rc-note').innerHTML = `Raise R or C and the ramp flattens. It hits 63 % at <b>${fmtT(tau)}</b> and crosses ESP32 HIGH at <b>${fmtT(tHigh)}</b> (≈ 1.39 τ).`;
  }
  rIn.addEventListener('input', () => update()); initSeg(cSeg, () => update()); initSeg(scaleSeg, () => update());
  $('#rc-en').addEventListener('click', () => { rIn.value = RV.indexOf(10000); setSeg(cSeg, '1e-6'); setSeg(scaleSeg, 'fixed'); update('<b>ESP32 EN pin: 10 kΩ × 1 µF = 10 ms.</b> The ramp crosses 2.48 V at ~14 ms, holding reset briefly while the 3.3 V rail settles.'); });
  $('#rc-db').addEventListener('click', () => { rIn.value = RV.indexOf(100000); setSeg(cSeg, '1e-7'); setSeg(scaleSeg, 'fixed'); update('<b>Button debounce: 100 kΩ × 100 nF = 10 ms.</b> Same 10 ms time constant as 10 kΩ × 1 µF, using a smaller cap and bigger resistor. Use an input that tolerates a slow edge, or debounce in software.'); });
  $('#rc-100').addEventListener('click', () => { rIn.value = RV.indexOf(100000); setSeg(cSeg, '1e-6'); setSeg(scaleSeg, 'fixed'); update('<b>Answer: 100 kΩ × 1 µF = 100 ms.</b> On the 50 ms scale it only reaches ~1.3 V; switch to Auto-fit (6 τ) to watch it climb to 63 % at 100 ms.'); });
  update();
}
