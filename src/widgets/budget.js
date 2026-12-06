import { $, clamp, segVal, initSeg, verdict } from '../lib/dom.js';

export function initBudget() {
  const TYPES = {
    ws2812: { v: 5, mA: 60, typ: 0.35, name: 'WS2812B' },
    sk6812: { v: 5, mA: 80, typ: 0.35, name: 'SK6812 RGBW' },
    ws2815: { v: 12, mA: 15, typ: 0.85, name: 'WS2815' },
  };
  const PSU = { 5: [2, 3, 4, 6, 8, 10, 12, 20, 30, 40, 60, 70], 12: [1, 2, 3, 5, 8, 10, 12.5, 16.5, 20, 29, 33] };
  const WIRE = [[3, '20 AWG · 0.5 mm²'], [5, '18 AWG · 0.75 mm²'], [8, '16 AWG · 1.5 mm²'], [13, '14 AWG · 2.5 mm²'], [20, '12 AWG · 4 mm²'], [Infinity, 'split into several feeds']];
  const typeSeg = $('#bd-type'), nIn = $('#bd-n'), bIn = $('#bd-b'), modeSeg = $('#bd-mode'), singleIn = $('#bd-single');
  function pixelColour(vLocal, vNom) {
    // Blue drops out first (~3.1 V), then green (~3.0 V), leaving warm yellow -> orange-red on 5 V strips.
    const frac = clamp(vLocal / vNom, 0, 1);
    if (vNom >= 12) {
      const s = clamp((frac - 0.72) / 0.28, 0, 1);
      const r = 255, g = Math.round(235 + 20 * s), bl = Math.round(180 + 75 * s);
      return `rgb(${r},${g},${bl})`;
    }
    const drop = Math.max(0, 5 - vLocal);
    const r = Math.round(clamp(255 - Math.max(0, drop - 1.5) * 45, 175, 255));
    const g = Math.round(clamp(255 - Math.max(0, drop - 0.35) * 95, 75, 255));
    const bl = Math.round(clamp(255 - drop * 195, 20, 255));
    return `rgb(${r},${g},${bl})`;
  }
  function update() {
    const typeKey = segVal(typeSeg), T = TYPES[typeKey], n = +nIn.value, b = +bIn.value / 100, isTypical = segVal(modeSeg) !== '1';
    const modeFactor = isTypical ? T.typ : 1, single = singleIn.checked;
    $('#bd-n-o').textContent = n; $('#bd-b-o').textContent = (b * 100).toFixed(0) + ' %';
    const Iled = n * T.mA / 1000 * b * modeFactor, Iesp = 1 / T.v, I = Iled + Iesp, P = I * T.v;
    const need = I * 1.2, psu = PSU[T.v].find(a => a >= need);
    const wire = WIRE.find(w => I <= w[0])[1];
    const FEED_A = 4.5; // QuinLED-style limit per direction (~4.5 A end feed, ~9 A middle feed splitting both ways)
    const recPoints = Iled <= FEED_A ? 1 : Math.ceil(Iled / (2 * FEED_A)) + 1;
    const points = single ? 1 : recPoints;
    const halfSegs = points === 1 ? 1 : 2 * (points - 1);
    const perEnd = Iled / halfSegs, every = points === 1 ? n : Math.ceil(n / (points - 1));
    $('#bd-i').textContent = I.toFixed(1) + ' A'; $('#bd-p').textContent = P.toFixed(0) + ' W';
    $('#bd-psu').textContent = psu ? `${T.v} V ${psu} A` : `${T.v} V, ${Math.ceil(need)} A+ (split)`;
    $('#bd-wire').textContent = wire;
    // strip drawing: approximate distributed copper resistance (~0.0022 Ω per LED round-trip on 60/m strip)
    const rPerLed = 0.0022, segLeds = n / halfSegs;
    const maxDrop = 0.5 * perEnd * (segLeds * rPerLed);
    const vMin = Math.max(T.v * 0.45, T.v - maxDrop);
    const feedPos = points === 1 ? [0] : Array.from({ length: points }, (_, f) => f / (points - 1));
    const g = $('#bd-g'), x0 = 20, x1 = 340, y = 94; let s = '';
    s += `<rect x="${x0}" y="${y - 9}" width="${x1 - x0}" height="18" rx="4" fill="#2a363b" stroke="#1d2a2f"/>`;
    const shown = Math.min(n, 48);
    for (let k = 0; k < shown; k++) {
      const u = (k + 0.5) / shown;
      const nearest = Math.min(...feedPos.map(fp => Math.abs(u - fp)));
      const maxDist = points === 1 ? 1 : 0.5 / (points - 1);
      const dNorm = clamp(nearest / maxDist, 0, 1);
      // Parabolic voltage drop along a uniformly loaded strip: dV(x) = maxDrop * (2x - x^2)
      const vLocal = T.v - maxDrop * (2 * dNorm - dNorm * dNorm);
      const x = x0 + 4 + k * (x1 - x0 - 8) / shown;
      s += `<rect x="${x}" y="${y - 5}" width="${Math.max(2, (x1 - x0 - 8) / shown - 1.5)}" height="10" rx="1.5" fill="${pixelColour(vLocal, T.v)}" opacity="${(0.45 + 0.55 * b).toFixed(2)}"/>`;
    }
    feedPos.forEach(fp => {
      const x = x0 + fp * (x1 - x0);
      s += `<path d="M${x},${y - 40} V${y - 12}" stroke="#c42b2b" stroke-width="2"/><path d="M${x - 5},${y - 18} L${x},${y - 11} L${x + 5},${y - 18}" fill="none" stroke="#c42b2b" stroke-width="2"/>`;
    });
    s += `<text x="${x0}" y="22" class="lbl" font-weight="700">${n} × ${T.name} (set to white)</text>`;
    s += `<text x="${x0}" y="40" class="lbl-s">${points === 1 ? '1 feed at the start (red arrow = + and GND)' : `${points} feed points (~every ${every} LEDs)`}</text>`;
    const dropCol = vMin < T.v * 0.86 ? '#8a1c22' : vMin < T.v * 0.92 ? '#6e4d00' : '#145b38';
    s += `<text x="${x0}" y="128" class="lbl-s" fill="${dropCol}">Lowest strip voltage: ≈ ${vMin.toFixed(1)} V (${(T.v - vMin).toFixed(1)} V lost in strip copper)</text>`;
    s += `<text x="${x0}" y="146" class="lbl-s">${points === 1 ? `≈ ${Iled.toFixed(1)} A down one feed` : points === 2 ? `≈ ${perEnd.toFixed(1)} A at each end` : `≈ ${perEnd.toFixed(1)} A at ends · up to ${(perEnd * 2).toFixed(1)} A at middle feeds`}</text>`;
    g.innerHTML = s;
    const abl = Math.round((psu || need) * 1000 * 0.85 / 100) * 100;
    const el = $('#bd-verdict');
    let html = `<b>Supply estimate: ${$('#bd-psu').textContent}</b> (${I.toFixed(1)} A estimated load including the controller, plus 20 % margin). WLED's brightness limiter can help manage normal demand (example setting: ${abl} mA), but it is not a fuse.`;
    if (single && recPoints > 1 && vMin < T.v * 0.88) html = `<b>Severe voltage drop without injection (≈ ${vMin.toFixed(1)} V at the far end).</b> Blue LEDs drop out first, turning white yellow-orange, and the strip's thin copper overheats. Uncheck "feed from start only" to add <b>${recPoints} injection points</b>. ` + html;
    else if (typeKey === 'ws2815' && isTypical) html += ' <b>Note on WS2815:</b> each pixel wires R, G and B in series with internal shunts, so single-colour effects draw almost as much current as full white (~85 % here, not 35 %).';
    html += ' Size each wire for its length and current, and fuse every positive feed right at the supply so the fuse blows before the wire melts.';
    if (!single && recPoints > 1) html += ` Start by planning feeds for + and GND at <b>${recPoints} points</b>${recPoints === 2 ? ' (both ends)' : `, roughly every ${every} LEDs`}. Verify by measuring voltage at the strip under load.`;
    const kind = (single && recPoints > 1 && vMin < T.v * 0.88) ? 'bad' : I > 20 ? 'warn' : 'ok';
    verdict(el, kind, (I > 20 ? '<b>Big install.</b> Split into several supplies or zones, each with its own fuse and a shared ground. ' : '') + html);
  }
  initSeg(typeSeg, update); initSeg(modeSeg, update); nIn.addEventListener('input', update); bIn.addEventListener('input', update); singleIn.addEventListener('change', update); update();
}
