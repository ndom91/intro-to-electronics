import { $, clamp, verdict, REDUCED } from '../lib/dom.js';
import { makeMap, drawAxes, pathFrom, gnd } from '../lib/svg.js';

export function initFlyback() {
  const box = { x: 48, y: 10, w: 356, h: 190 };
  const dIn = $('#fly-d');
  const clipRect = $('#fly-cliprect');
  const noteEl = $('#fly-note');
  const Vs = 5;
  const R = 70;
  const L = 0.1;
  const I0 = Vs / R;
  const tau = L / R;
  const Vav = 35;

  const m = drawAxes(
    $('#fly-axes'),
    box,
    [-0.5, 3],
    [0, 45],
    [-0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3],
    [0, 5, 10, 20, 30, 40],
    v => v + ' ms',
    v => v + ' V',
    'time (switch opens at 0)',
    '',
  );
  const mi = makeMap(box, [-0.5, 3], [0, 0.18]);
  const ilbl = $('#fly-ilbl');
  ilbl.textContent = 'coil current: ~71 mA';
  ilbl.setAttribute('x', box.x + 8);
  ilbl.setAttribute('y', mi.y(I0) - 6);
  noteEl.setAttribute('x', m.x(0.22));
  noteEl.setAttribute('y', m.y(Vav) - 5);

  function curves(diode) {
    const V = [];
    const I = [];
    for (let t = -0.5; t <= 3; t += 0.005) {
      const ts = t / 1000;
      if (t < 0) {
        V.push([t, 0.05]);
        I.push([t, I0]);
        continue;
      }
      if (diode) {
        const i = I0 * Math.exp(-ts / tau);
        I.push([t, i]);
        V.push([t, i > 0.002 ? Vs + 0.7 : Vs]);
      } else {
        const tClamp = (L * I0) / (Vav - Vs);
        if (ts < tClamp) {
          I.push([t, I0 * (1 - ts / tClamp)]);
          V.push([t, Vav]);
        } else {
          const d = ts - tClamp;
          I.push([t, 0]);
          V.push([t, Vs + (Vav - Vs) * Math.exp(-d / 0.00008) * Math.cos((d * 2 * Math.PI) / 0.00012)]);
        }
      }
    }
    return { V, I };
  }

  function drawPlot() {
    const c = curves(dIn.checked);
    $('#fly-v').setAttribute('d', pathFrom(m, c.V));
    $('#fly-i').setAttribute('d', pathFrom(mi, c.I));
  }

  function setReveal(reveal) {
    clipRect.setAttribute('width', box.w * reveal);
    noteEl.textContent = !dIn.checked && reveal > 0.2 ? '← breakdown (~35 V; unclamped ~3,000 V)' : '';
  }

  function drawSch(state) {
    const diode = dIn.checked;
    const hot = state === 'spike';
    let s = `<text x="72" y="20" class="lbl-b" fill="#c42b2b">+5 V</text>
      <path class="wire" d="M100,26 V42 M100,106 V136 M100,176 V196"/>
      ${gnd(100, 196)}
      <path class="part" d="M100,42 a8,8 0 0 1 0,16 a8,8 0 0 1 0,16 a8,8 0 0 1 0,16 a8,8 0 0 1 0,16"/>
      <text x="64" y="78" text-anchor="end" class="lbl-s">relay coil</text>`;
    if (diode) {
      const dc = state === 'diode' ? '#cf5a0c' : '#1d2a2f';
      s += `<path class="wire" d="M100,34 H176 V64 M176,84 V114 H100"/>
        <circle cx="100" cy="34" r="3" fill="#1d2a2f"/><circle cx="100" cy="114" r="3" fill="#1d2a2f"/>
        <path d="M166,82 L186,82 L176,66 Z" fill="${dc}"/><path class="part" d="M165,66 H187" stroke="${dc}"/>
        <text x="194" y="72" class="lbl-s">flyback</text><text x="194" y="86" class="lbl-s">diode</text>`;
    } else {
      s += `<text x="180" y="78" text-anchor="middle" class="lbl-s" fill="#8a1c22">(no diode)</text>`;
    }
    const mc = hot ? '#c42b2b' : '#1d2a2f';
    s += `<path stroke="${mc}" stroke-width="2.2" fill="none" d="M100,136 H90 M90,130 V142 M90,149 V161 M90,168 V180 M100,174 H90 M90,155 H100 V176 M82,134 V178 M56,172 H82"/>
      <path d="M90,155 l7,-3.5 v7 z" fill="${mc}"/>
      <text x="48" y="176" text-anchor="end" class="lbl-s">${state === 'on' ? 'ON' : 'OFF'}</text>
      <text x="114" y="158" class="lbl-s" fill="${hot ? '#b3262d' : '#55636a'}">${hot ? '35 V spike!' : 'MOSFET'}</text>`;
    if (state === 'on') {
      s += `<path class="flow-halo" d="M100,26 V196"/><path class="flow" d="M100,26 V196"/>`;
    } else if (state === 'diode') {
      s += `<path class="flow-halo" d="M100,34 V114 H176 V34 Z"/><path class="flow" d="M100,34 V114 H176 V34 Z"/>
        <text x="176" y="132" text-anchor="middle" class="lbl-s" fill="#9c4206" font-weight="700">safe loop</text>`;
    } else if (hot) {
      s += `<circle cx="100" cy="155" r="22" fill="#c42b2b" opacity="0.16"/><text x="176" y="132" text-anchor="middle" class="lbl-s" fill="#8a1c22" font-weight="700">avalanche!</text>`;
    }
    $('#fly-sch').innerHTML = s;
  }

  let anim = null;
  function explain() {
    const el = $('#fly-verdict');
    if (dIn.checked) {
      verdict(
        el,
        'ok',
        '<b>With the diode:</b> the drain only rises to 5 V + 0.7 V. The coil current circulates safely through the diode loop and fades over a few milliseconds. Cost: the relay releases a little slower. For a ~70 mA relay coil, a 1N4148 or 1N4007 works fine.',
      );
    } else {
      verdict(
        el,
        'bad',
        '<b>Without the diode:</b> the coil drives the drain far past the MOSFET\'s 30 V rating. The MOSFET breaks down ("avalanches") and soaks up the coil\'s energy as heat, on every switch-off. It may survive a while. Then it fails, often shorted, leaving the relay stuck on.',
      );
    }
  }

  function resetView() {
    cancelAnimationFrame(anim);
    drawPlot();
    drawSch('on');
    setReveal(0.136);
    verdict($('#fly-verdict'), 'warn', 'Press <b>Switch off</b> to see what happens.');
  }

  function go() {
    drawPlot();
    drawSch(dIn.checked ? 'diode' : 'spike');
    if (REDUCED) {
      setReveal(1);
      explain();
      return;
    }
    const t0 = performance.now();
    cancelAnimationFrame(anim);
    const step = now => {
      const r = clamp((now - t0) / 1200, 0, 1);
      setReveal(0.136 + 0.864 * r);
      if (r < 1) anim = requestAnimationFrame(step);
      else explain();
    };
    anim = requestAnimationFrame(step);
  }

  dIn.addEventListener('change', resetView);
  $('#fly-go').addEventListener('click', go);
  $('[data-reset]', $('#w-fly')).addEventListener('click', resetView);
  resetView();
}
