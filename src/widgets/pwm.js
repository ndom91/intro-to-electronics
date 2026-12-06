import { $, segVal, initSeg, setSeg, verdict } from '../lib/dom.js';
import { si } from '../lib/electronics.js';
import { drawAxes, pathFrom } from '../lib/svg.js';

export function initPwm() {
  const ampSeg = $('#pwm-amp'), fSeg = $('#pwm-f'), dIn = $('#pwm-duty'), guess = $('#pwm-guess'), btn = $('#pwm-measure');
  const box = { x: 44, y: 14, w: 342, h: 160 };
  let revealed = false;
  function update() {
    const A = +segVal(ampSeg), f = +segVal(fSeg), D = +dIn.value / 100, T = 1 / f, avg = A * D;
    $('#pwm-duty-o').textContent = Math.round(D * 100) + ' %';
    $('#pwm-period').textContent = si(T, 's', 2);
    $('#pwm-high').textContent = D === 0 ? '0 s' : si(D * T, 's', 2);
    $('#pwm-peak').textContent = (D === 0 ? 0 : A) + ' V';
    // scope: four cycles
    const m = drawAxes($('#pwm-axes'), box, [0, 4 * T], [0, A * 1.25], [0, T, 2 * T, 3 * T, 4 * T], [0, A], v => v === 0 ? '0' : si(v, 's', 2), v => v + ' V', 'time', '');
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const t0 = k * T, t1 = t0 + D * T;
      if (D === 0) { pts.push([t0, 0], [t0 + T, 0]); continue; }
      if (D === 1) { pts.push([t0, A], [t0 + T, A]); continue; }
      pts.push([t0, 0], [t0, A], [t1, A], [t1, 0], [t0 + T, 0]);
    }
    $('#pwm-wave').setAttribute('d', pathFrom(m, pts));
    $('#pwm-avg').setAttribute('d', pathFrom(m, [[0, avg], [4 * T, avg]]));
    $('#pwm-avg-t').textContent = `average, which is what the meter shows: ${avg.toFixed(2)} V`;
    $('#pwm-cover-t1').textContent = `The pin switches between 0 V and ${A} V,`;
    $('#pwm-cover-t2').textContent = `high ${Math.round(D * 100)} % of the time.`;
    $('#pwm-cover').style.display = revealed ? 'none' : '';
    $('#pwm-meter').textContent = revealed ? avg.toFixed(2) + ' V' : '– – –';
    // the LED: brightness follows duty; visible flicker at 50 Hz
    $('#pwm-halo').setAttribute('opacity', (0.85 * D).toFixed(2));
    $('#pwm-dome').setAttribute('fill-opacity', (0.2 + 0.8 * D).toFixed(2));
    $('#pwm-led').classList.toggle('flicker', f === 50 && D > 0 && D < 1);
    btn.textContent = revealed ? 'Hide and guess again' : 'Measure';
    explain(A, f, D, avg);
  }
  function explain(A, f, D, avg) {
    const el = $('#pwm-verdict');
    if (!revealed) { el.hidden = true; return; }
    el.hidden = false;
    const g = parseFloat(guess.value);
    let head, kind = 'ok';
    if (isNaN(g)) head = `<b>The meter reads ${avg.toFixed(2)} V.</b>`;
    else if (Math.abs(g - avg) <= Math.max(0.1, A * 0.04)) head = `<b>Spot on: ${avg.toFixed(2)} V.</b>`;
    else if (Math.abs(g - A) < 0.05 && D < 1) { kind = 'warn'; head = `<b>Not ${A} V: the meter reads ${avg.toFixed(2)} V.</b> The pin does reach ${A} V, but a DC meter averages over many cycles, so it never shows the peaks.`; }
    else { kind = 'warn'; head = `<b>The meter reads ${avg.toFixed(2)} V, not ${g} V.</b>`; }
    let body = D === 0 || D === 1
      ? ` At ${D === 0 ? '0' : '100'} % the pin isn't switching at all: it's plain DC, so the meter and the scope agree.`
      : ` That's ${A} V × ${Math.round(D * 100)} % = ${avg.toFixed(2)} V. Yet the scope shows the pin is never at ${avg.toFixed(2)} V. It's always at 0 V or ${A} V.`;
    if (f === 50 && D > 0 && D < 1) { kind = 'warn'; body += ' <b>At 50 Hz the LED visibly flickers</b>, phone cameras show stripes, and cheap meters can give a jumpy reading. Use 1 kHz or more for lighting.'; }
    if (f === 20000 && D > 0 && D < 1) body += ' 20 kHz is above human hearing, which matters for motors and coils that would otherwise whine.';
    verdict(el, kind, head + body);
  }
  btn.addEventListener('click', () => {
    if (revealed) { revealed = false; guess.value = ''; update(); guess.focus(); return; }
    revealed = true; update();
  });
  guess.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); revealed = true; update(); } });
  guess.addEventListener('input', () => { if (revealed) update(); });
  $('[data-reset]', $('#w-pwm')).addEventListener('click', () => { revealed = false; guess.value = ''; });
  const onParam = () => { if (revealed) guess.value = ''; update(); };
  initSeg(ampSeg, onParam); initSeg(fSeg, onParam); dIn.addEventListener('input', onParam);
  const preset = (amp, duty, f, show) => { setSeg(ampSeg, amp); dIn.value = duty; setSeg(fSeg, f); revealed = show; guess.value = ''; update(); if (!show) guess.focus(); };
  $('#pwm-try1').addEventListener('click', () => preset('3.3', 25, '1000', false));
  $('#pwm-try2').addEventListener('click', () => preset('12', 50, '1000', false));
  $('#pwm-try3').addEventListener('click', () => preset('3.3', 50, '50', true));
  update();
}
