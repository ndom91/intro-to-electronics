import { $, $$, segVal, initSeg, setSeg, verdict } from '../lib/dom.js';
import { svgEl, makeMap, drawAxes, pathFrom } from '../lib/svg.js';

export function initBuck() {
  const VIN = 12, F = 150e3, T = 1e6 / F, IOUT = 1, L = 33e-6;
  const phaseSeg = $('#bk-phase'), dIn = $('#bk-duty'), pred = $('#bk-predict');
  let predicted = false;
  const box = { x: 44, y: 12, w: 318, h: 80 };
  function schematic(phase, D) {
    const on = phase === 'on', showOff = !on && predicted;
    let g = `<path class="wire" d="M40,102 V50 H96 M140,50 H196 M268,50 H360 V95 M360,145 V190 H40 V138 M170,50 V112 M170,128 V190 M300,50 V113 M300,121 V190"/>
      <circle cx="40" cy="120" r="18" fill="#fff" stroke="#1d2a2f" stroke-width="2"/>
      <text x="40" y="115" text-anchor="middle" class="lbl-s">+</text><text x="40" y="133" text-anchor="middle" class="lbl-s">−</text>
      <text x="40" y="212" text-anchor="middle" class="lbl-s">12 V in</text>
      <circle cx="96" cy="50" r="3.5" fill="#1d2a2f"/><circle cx="140" cy="50" r="3.5" fill="#1d2a2f"/>
      <path class="part" d="${on ? 'M96,50 L140,50' : 'M96,50 L134,26'}"/>
      <text x="118" y="74" text-anchor="middle" class="lbl-s">switch</text>
      <path class="part" d="M196,50 a9,9 0 0 1 18,0 a9,9 0 0 1 18,0 a9,9 0 0 1 18,0 a9,9 0 0 1 18,0"/>
      <text x="232" y="30" text-anchor="middle" class="lbl-s">inductor</text>
      <path d="M160,128 L180,128 L170,112 Z" fill="#1d2a2f"/><path class="part" d="M159,112 H181"/>
      <text x="186" y="118" class="lbl-s">diode</text><text x="186" y="134" class="lbl-s">SS34</text>
      <path class="part" d="M288,113 H312 M288,121 H312"/>
      <text x="292" y="148" text-anchor="end" class="lbl-s">cap</text>
      <text x="330" y="40" text-anchor="middle" class="lbl-b" fill="#1b7a4b">${(VIN * D).toFixed(1)} V</text>`;
    const loop = d => `<path class="flow-halo" d="${d}"/><path class="flow" d="${d}"/>`;
    if (on) g += loop('M40,102 V50 H360 V190 H40 V138');
    else if (showOff) g += loop('M170,190 V50 H360 V190 H170');
    else g += `<text x="232" y="96" text-anchor="middle" class="lbl-b" fill="#cf5a0c">?</text>`;
    g += `<rect x="340" y="95" width="40" height="50" rx="6" fill="#fffbe6" stroke="#b98000"/><text x="360" y="124" text-anchor="middle" class="lbl-s">load</text>`;
    $('#bk-g').innerHTML = g;
  }
  function wave(phase, D) {
    const m = drawAxes($('#bk-axes'), box, [0, 3 * T], [-1, 13], [0, T, 2 * T, 3 * T], [0, 12], v => v ? +v.toFixed(1) + ' µs' : '0', v => v + ' V', '', '');
    const mi = makeMap(box, [0, 3 * T], [0, 2.2]);
    const ripple = (VIN - VIN * D) * D * (T * 1e-6) / L;
    const V = [], I = [], sh = $('#bk-shade'); sh.innerHTML = '';
    for (let k = 0; k < 3; k++) {
      const t0 = k * T, t1 = t0 + D * T, t2 = t0 + T;
      V.push([t0, 12], [t1, 12], [t1, -0.4], [t2, -0.4]);
      I.push([t0, IOUT - ripple / 2], [t1, IOUT + ripple / 2], [t2, IOUT - ripple / 2]);
      const [a, b] = phase === 'on' ? [t0, t1] : [t1, t2];
      if (phase === 'on' || predicted) svgEl('rect', { x: m.x(a), y: box.y, width: m.x(b) - m.x(a), height: box.h, fill: '#cf5a0c', opacity: 0.1 }, sh);
    }
    $('#bk-v').setAttribute('d', pathFrom(m, V));
    $('#bk-i').setAttribute('d', pathFrom(mi, I));
  }
  function update() {
    const D = +dIn.value / 100, phase = segVal(phaseSeg);
    $('#bk-duty-o').textContent = dIn.value + ' %';
    $('#bk-vout').textContent = (VIN * D).toFixed(2) + ' V';
    $('#bk-ton').textContent = (D * T).toFixed(1) + ' µs';
    $('#bk-toff').textContent = ((1 - D) * T).toFixed(1) + ' µs';
    pred.hidden = phase === 'on';
    schematic(phase, D); wave(phase, D);
    const el = $('#bk-verdict');
    if (phase === 'on') verdict(el, 'ok', `<b>Switch ON for ${(D * T).toFixed(1)} µs:</b> 12 V pushes current through the switch and inductor into the load. The inductor resists the change, so the current ramps up gently while the inductor stores energy. The diode's stripe sits at 12 V, so it blocks.`);
    else if (!predicted) verdict(el, 'warn', 'The switch is open. <b>Answer the question</b> first to see which loop the current takes.');
    else verdict(el, 'ok', `<b>Switch OFF for ${((1 - D) * T).toFixed(1)} µs:</b> the inductor keeps its current flowing, so it pulls current up from ground through the diode and on into the load. It's the relay's flyback loop, except the energy feeds the load instead of turning into heat. The current ramps down until the switch closes again.`);
  }
  $$('.opt', pred).forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.a, el = $('#bk-verdict');
    if (a === 'diode') {
      predicted = true;
      b.classList.add('right'); $$('.opt', pred).forEach(x => x.disabled = true);
      setSeg(phaseSeg, 'off'); update();
    } else {
      b.classList.add('wrong'); b.disabled = true;
      setSeg(phaseSeg, 'off'); update();
      verdict(el, 'bad', a === 'stop'
        ? '<b>Not quite.</b> An inductor\'s current can\'t drop to zero instantly. With no path, its voltage would spike, just like the relay without a diode. Try another answer.'
        : '<b>Not quite.</b> The switch is open, so nothing flows through it. The current needs a different closed loop. Try another answer.');
    }
  }));
  dIn.addEventListener('input', update); initSeg(phaseSeg, update);
  $('[data-reset]', $('#w-buck')).addEventListener('click', () => {
    predicted = false;
    $$('.opt', pred).forEach(x => { x.disabled = false; x.classList.remove('right', 'wrong'); });
    setTimeout(update);
  });
  update();
}
