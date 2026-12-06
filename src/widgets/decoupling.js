import { $, clamp, segVal, initSeg, verdict } from '../lib/dom.js';
import { si } from '../lib/electronics.js';
import { drawAxes, pathFrom } from '../lib/svg.js';

export function initDecoupling() {
  const capSeg = $('#dc-cap');
  const lenIn = $('#dc-len');
  const iIn = $('#dc-i');
  const box = { x: 50, y: 12, w: 484, h: 186 };
  const ESR = { 0: 0, 0.1: 0.01, 10: 0.005, 100: 0.15, 1000: 0.05 };

  // Draw static axes and reference zones once.
  const m = drawAxes(
    $('#dc-axes'),
    box,
    [0, 200],
    [0, 4.2],
    [0, 25, 50, 75, 100, 125, 150, 175, 200],
    [0, 1, 2, 2.5, 3, 3.3, 4],
    v => v + ' µs',
    v => v + ' V',
    'time',
    '',
  );
  $('#dc-band').setAttribute('x', m.x(20));
  $('#dc-band').setAttribute('width', m.x(120) - m.x(20));
  $('#dc-band-t').setAttribute('x', m.x(70));
  $('#dc-band-t').setAttribute('text-anchor', 'middle');
  $('#dc-bo').setAttribute('y', m.y(2.5));
  $('#dc-bo').setAttribute('height', m.y(0) - m.y(2.5));
  $('#dc-bo').setAttribute('width', box.w);
  $('#dc-bo-t').setAttribute('x', box.x + box.w - 6);
  $('#dc-bo-t').setAttribute('y', m.y(2.5) + 14);
  $('#dc-lowrect').setAttribute('y', m.y(2.5));
  $('#dc-lowrect').setAttribute('height', m.y(0) - m.y(2.5) + 4);

  function simulate(Cuf, len, Iload) {
    // Supply + wire as series L/R (L includes the dev-board regulator's slow response).
    // Load = current step plus a 50 Ω resistive part, which gives realistic damping.
    const Vs = 3.3;
    const L = 0.5e-6 + 0.7e-6 * len;
    const R = 0.1 * len + 0.01;
    const C = Cuf * 1e-6 + 10e-9;
    const esr = ESR[Cuf];
    const Rp = 50;
    const T = 200e-6;
    const period = 2 * Math.PI * Math.sqrt(L * C);
    let dt = Math.min(period / 80, 0.02e-6);
    if (T / dt > 400000) dt = T / 400000;
    const edge = 0.05e-6;
    const load = t =>
      t < 20e-6
        ? 0
        : t < 20e-6 + edge
          ? (Iload * (t - 20e-6)) / edge
          : t < 120e-6
            ? Iload
            : t < 120e-6 + edge
              ? (Iload * (120e-6 + edge - t)) / edge
              : 0;
    let iL = Vs / (Rp + R);
    let vC = Vs - R * iL;
    const B = 600;
    const lo = new Array(B).fill(Infinity);
    const hi = new Array(B).fill(-Infinity);
    let vmin = Infinity;
    let vmax = -Infinity;
    for (let t = 0; t <= T; t += dt) {
      const il = load(t);
      const v = (vC + esr * (iL - il)) / (1 + esr / Rp);
      iL += (dt * (Vs - R * iL - v)) / L;
      vC += (dt * (iL - il - v / Rp)) / C;
      const k = Math.min(B - 1, Math.floor((t / T) * B));
      if (v < lo[k]) lo[k] = v;
      if (v > hi[k]) hi[k] = v;
      if (t > 19e-6) {
        vmin = Math.min(vmin, v);
        vmax = Math.max(vmax, v);
      }
    }
    const pts = [];
    for (let k = 0; k < B; k++) {
      const tt = ((k + 0.5) / B) * 200;
      pts.push([tt, lo[k]], [tt, hi[k]]);
    }
    return { pts, vmin, vmax, ir: R * Iload };
  }

  let raf = 0;
  function update() {
    raf = 0;
    const Cuf = +segVal(capSeg);
    const len = +lenIn.value;
    const I = +iIn.value / 1000;
    $('#dc-len-o').textContent = len < 1 ? (len * 100).toFixed(0) + ' cm' : len.toFixed(2) + ' m';
    $('#dc-i-o').textContent = (I * 1000).toFixed(0) + ' mA';
    const r = simulate(Cuf, len, I);
    const d = pathFrom(
      m,
      r.pts.map(([t, v]) => [t, clamp(v, 0, 4.2)]),
    );
    $('#dc-trace').setAttribute('d', d);
    $('#dc-trace-low').setAttribute('d', d);
    $('#dc-min').textContent = Math.max(0, r.vmin).toFixed(2) + ' V';
    $('#dc-max').textContent = r.vmax.toFixed(2) + ' V';
    $('#dc-ir').textContent = si(r.ir, 'V');
    const bad = r.vmin < 2.5;
    const warn = r.vmin < 3.0;
    const el = $('#dc-verdict');
    if (bad) {
      verdict(
        el,
        'bad',
        `<b>Brown-out: the chip resets.</b> This is the classic "ESP32 reboots when WiFi connects" bug. ${Cuf === 0 ? 'Add a 10 µF+ cap right at the chip.' : 'More capacitance or a shorter, thicker supply wire.'}`,
      );
    } else if (warn) {
      verdict(
        el,
        'warn',
        `<b>Dips to ${r.vmin.toFixed(2)} V and survives, barely.</b> Other chips on the rail may glitch. ${Cuf === 0 ? 'With no capacitor at the chip, nothing covers the burst. Add 100 nF plus some bulk capacitance.' : Cuf <= 0.1 ? '100 nF alone is too small for a burst this long. Add bulk capacitance.' : 'Shorten the wire or add more capacitance.'}`,
      );
    } else {
      verdict(
        el,
        'ok',
        `<b>Rail holds above ${r.vmin.toFixed(2)} V.</b> The cap supplies the burst while the wire catches up. What's left is the steady I × R drop of the wire.`,
      );
    }
    if (!bad && r.vmax > 3.6) {
      el.innerHTML += ` <br><b>The spike on release also passes 3.6 V</b>, the ESP32's maximum supply rating. More capacitance at the chip tames it.`;
    }
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(update);
  }

  initSeg(capSeg, update);
  lenIn.addEventListener('input', schedule);
  iIn.addEventListener('input', schedule);
  update();
}
