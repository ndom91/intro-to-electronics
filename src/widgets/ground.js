import { $, $$, clamp, segVal, initSeg, verdict } from '../lib/dom.js';
import { drawAxes, pathFrom } from '../lib/svg.js';

export function initGround() {
  const linkSeg = $('#gnd-link');
  const offIn = $('#gnd-off');
  const box = { x: 44, y: 12, w: 282, h: 120 };
  const pxs = $$('#gnd-px i');
  const glitchColors = ['#ff3b30', '#34c759', '#007aff', '#ffcc00', '#af52de', '#ff9500', '#222', '#fff'];
  const bits = [0, 1, 0, 1, 1, 0, 1, 0];

  const wave = shift => {
    const pts = [];
    bits.forEach((b, k) => {
      const x0 = k * 0.5;
      const x1 = x0 + 0.5;
      const y = (b ? 3.3 : 0) - shift;
      pts.push([x0, clamp(y, -3, 6)], [x1, clamp(y, -3, 6)]);
    });
    return pts;
  };

  // Draw static axes and reference ESP32 waveform once.
  const m = drawAxes(
    $('#gnd-axes'),
    box,
    [0, 4],
    [-3, 6],
    [0, 1, 2, 3, 4],
    [-2, 0, 2, 3.3, 5],
    () => '',
    v => v + ' V',
    'bits over time (dashed = sent, solid = strip sees)',
    '',
  );
  $('#gnd-sent').setAttribute('d', pathFrom(m, wave(0)));

  let lastLinked = null;
  function drawSchematic(linked) {
    if (linked === lastLinked) return;
    lastLinked = linked;
    let s = `<rect x="12" y="18" width="96" height="62" rx="8" fill="#e8f0f9" stroke="#1f5fae"/>
      <text x="60" y="44" text-anchor="middle" class="lbl-b">ESP32</text><text x="60" y="61" text-anchor="middle" class="lbl-s">USB power</text>
      <rect x="192" y="18" width="96" height="62" rx="8" fill="#fffbe6" stroke="#b98000"/>
      <text x="240" y="44" text-anchor="middle" class="lbl-b">LED strip</text><text x="240" y="61" text-anchor="middle" class="lbl-s">5 V PSU</text>
      <path d="M108,38 H192" stroke="#1f5fae" stroke-width="2.5"/><text x="150" y="31" text-anchor="middle" class="lbl-s" fill="#174a88">DIN</text>
      <path class="wire" d="M60,80 V106 M240,80 V106"/>`;
    if (linked) {
      s += `<path d="M60,106 H240" stroke="#1d2a2f" stroke-width="3.5"/><circle cx="60" cy="106" r="3.5" fill="#1d2a2f"/><circle cx="240" cy="106" r="3.5" fill="#1d2a2f"/>
        <text x="150" y="122" text-anchor="middle" class="lbl-s" fill="#145b38" font-weight="700">shared GND (0 V difference)</text>`;
    } else {
      s += `<path d="M60,106 H125 M175,106 H240" stroke="#8b979c" stroke-width="2" stroke-dasharray="4 4"/>
        <text x="150" y="110" text-anchor="middle" class="lbl-b" fill="#b3262d">✕</text>
        <text x="150" y="125" text-anchor="middle" class="lbl-s" fill="#8a1c22">no ground wire</text>`;
    }
    $('#gnd-sch').innerHTML = s;
  }

  function update() {
    const linked = segVal(linkSeg) === 'on';
    offIn.disabled = linked;
    const off = linked ? 0 : +offIn.value;
    $('#gnd-off-o').textContent = linked ? '0.0 V (locked)' : (off >= 0 ? '+' : '−') + Math.abs(off).toFixed(1) + ' V';
    const lo = -off;
    const hi = 3.3 - off;
    $('#gnd-r-off').textContent = (off >= 0 ? '+' : '−') + Math.abs(off).toFixed(1) + ' V';
    $('#gnd-r-seen').textContent = `${lo.toFixed(1)} ↔ ${hi.toFixed(1)} V`;

    drawSchematic(linked);

    const seenOk = linked || (lo <= 0.8 && hi >= 2.6);
    $('#gnd-seen').setAttribute('d', pathFrom(m, wave(off)));
    $('#gnd-seen').setAttribute('stroke', seenOk ? '#1f5fae' : '#b3262d');

    pxs.forEach((px, k) => {
      if (linked) {
        px.style.background = '#e8f4ff';
        px.style.boxShadow = '0 0 8px rgba(180,220,255,.85)';
      } else if (seenOk) {
        px.style.background = k % 3 === 0 ? '#ffe8a3' : '#e8f4ff';
        px.style.boxShadow = '0 0 5px rgba(255,232,163,.6)';
      } else {
        const c = glitchColors[(k + Math.abs(Math.round(off * 10))) % glitchColors.length];
        px.style.background = c;
        px.style.boxShadow = c === '#222' ? 'none' : `0 0 7px ${c}`;
      }
    });

    const el = $('#gnd-verdict');
    if (linked) {
      verdict(el, 'ok', '<b>Grounds connected:</b> both boards agree on what 0 V means. The strip sees the exact 0 ↔ 3.3 V pulses the ESP32 sent.');
    } else if (seenOk) {
      verdict(
        el,
        'warn',
        `<b>No ground wire, only working by luck.</b> Right now the grounds happen to sit within ${Math.abs(off).toFixed(1)} V of each other. Touch a cable or plug in a charger and it can drift into garbage.`,
      );
    } else {
      verdict(
        el,
        'bad',
        `<b>Garbled data.</b> The ESP32 still outputs a clean 0 ↔ 3.3 V, but relative to the strip's own ground the signal sits at ${lo.toFixed(1)} ↔ ${hi.toFixed(1)} V. The strip misreads bits and flickers random colours (or stays dark).`,
      );
    }
  }

  initSeg(linkSeg, update);
  offIn.addEventListener('input', update);
  update();
}
