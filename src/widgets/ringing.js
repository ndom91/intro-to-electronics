import { $, clamp, verdict } from '../lib/dom.js';
import { drawAxes, pathFrom } from '../lib/svg.js';

export function initRinging() {
  const rIn = $('#rg-r');
  const lIn = $('#rg-l');
  const box = { x: 40, y: 12, w: 278, h: 168 };

  // Draw static axes and threshold lines once.
  const m = drawAxes(
    $('#rg-axes'),
    box,
    [0, 300],
    [-2, 10],
    [0, 50, 100, 150, 200, 250, 300],
    [-2, 0, 2, 4, 6, 8, 10],
    v => v + ' ns',
    v => v + ' V',
    'time after the edge',
    '',
  );
  $('#rg-ref').setAttribute('d', pathFrom(m, [[0, 5], [300, 5]]));
  $('#rg-vih').setAttribute('d', pathFrom(m, [[0, 3.5], [300, 3.5]]));
  $('#rg-vih-t').setAttribute('x', m.x(170));
  $('#rg-vih-t').setAttribute('y', m.y(3.5) + 13);

  function sim(Rs, len) {
    const Vs = 5;
    const R = 20 + Rs;
    const L = 0.7e-6 * len + 20e-9;
    const C = 50e-12 * len + 15e-12;
    const dt = 0.02e-9;
    let i = 0;
    let v = 0;
    const pts = [];
    for (let k = 0; k * dt <= 300e-9; k++) {
      i += (dt * (Vs - R * i - v)) / L;
      v += (dt * i) / C;
      if (k % 10 === 0) pts.push([k * dt * 1e9, v]);
    }
    return pts;
  }

  let raf = 0;
  function update() {
    raf = 0;
    const Rs = +rIn.value;
    const len = +lIn.value;
    $('#rg-r-o').textContent = Rs ? Rs + ' Ω' : '0 Ω (none)';
    $('#rg-l-o').textContent = len.toFixed(1) + ' m';
    const pts = sim(Rs, len);
    $('#rg-trace').setAttribute(
      'd',
      pathFrom(
        m,
        pts.map(([t, v]) => [t, clamp(v, -2, 10)]),
      ),
    );
    const peak = Math.max(...pts.map(p => p[1]));
    const os = Math.max(0, (peak - 5) / 5);
    const dip = Math.min(...pts.slice(pts.findIndex(p => p[1] === peak)).map(p => p[1]));
    const t10 = pts.find(p => p[1] >= 0.5);
    const t90 = pts.find(p => p[1] >= 4.5);
    const rise = t10 && t90 ? t90[0] - t10[0] : null;
    $('#rg-peak').textContent = peak.toFixed(2) + ' V';
    $('#rg-os').textContent = (os * 100).toFixed(0) + ' %';
    $('#rg-rise').textContent = rise == null ? '> 300 ns' : rise.toFixed(0) + ' ns';
    const el = $('#rg-verdict');
    if (rise == null || rise > 250) {
      verdict(
        el,
        'bad',
        `<b>Edge too slow.</b> A WS2812 "0" bit is a ~0.4 µs pulse. A rise time this long eats into it and the strip misreads bits. Use less resistance.`,
      );
    } else if (os > 0.25) {
      verdict(
        el,
        'bad',
        `<b>Heavy ringing:</b> the edge overshoots to ${peak.toFixed(1)} V ${dip < 3.5 ? "and bounces back below the 3.5 V threshold. That's false bits: flicker and a glitchy first pixel." : "and rings before it settles. That stresses the pixel's input and can cause glitches on longer or worse wiring."}`,
      );
    } else if (os > 0.1) {
      verdict(el, 'warn', `<b>Some ringing (${(os * 100).toFixed(0)} %).</b> Probably works on a good day. A bit more resistance cleans it up.`);
    } else if (rise > 150) {
      verdict(el, 'warn', `<b>Clean but getting slow (${rise.toFixed(0)} ns).</b> Fine for short runs. Don't go higher.`);
    } else {
      verdict(
        el,
        'ok',
        `<b>Clean edge.</b> Little overshoot, fast enough.${Rs >= 220 && Rs <= 470 ? ' Classic short-run WLED guides use 220–470 Ω (for extra fault-current limiting); on long 3-wire runs, 33–100 Ω matches cable impedance better.' : ''}`,
      );
    }
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(update);
  }

  rIn.addEventListener('input', schedule);
  lIn.addEventListener('input', schedule);
  update();
}
