import { $, clamp, segVal, initSeg, verdict } from '../lib/dom.js';
import { calcBudget } from '../lib/models.js';
import { PALETTE } from '../lib/svg.js';

export function initBudget() {
  const typeSeg = $('#bd-type');
  const nIn = $('#bd-n');
  const bIn = $('#bd-b');
  const modeSeg = $('#bd-mode');
  const singleIn = $('#bd-single');

  function pixelColour(vLocal, vNom) {
    // Blue drops out first (~3.1 V), then green (~3.0 V), leaving warm yellow -> orange-red on 5 V strips.
    const frac = clamp(vLocal / vNom, 0, 1);
    if (vNom >= 12) {
      const s = clamp((frac - 0.72) / 0.28, 0, 1);
      return `rgb(255,${Math.round(235 + 20 * s)},${Math.round(180 + 75 * s)})`;
    }
    const drop = Math.max(0, 5 - vLocal);
    const r = Math.round(clamp(255 - Math.max(0, drop - 1.5) * 45, 175, 255));
    const g = Math.round(clamp(255 - Math.max(0, drop - 0.35) * 95, 75, 255));
    const bl = Math.round(clamp(255 - drop * 195, 20, 255));
    return `rgb(${r},${g},${bl})`;
  }

  function update() {
    const typeKey = segVal(typeSeg);
    const n = +nIn.value;
    const b = +bIn.value / 100;
    const isTypical = segVal(modeSeg) !== '1';
    const single = singleIn.checked;
    $('#bd-n-o').textContent = n;
    $('#bd-b-o').textContent = (b * 100).toFixed(0) + ' %';

    const r = calcBudget(typeKey, n, b, isTypical, single);
    const { T, Iled, I, P, need, psu, wire, recPoints, points, perEnd, every, maxDrop, vMin } = r;
    const psuLabel = psu ? `${T.v} V ${psu} A` : `${T.v} V, ${Math.ceil(need)} A+ (split)`;
    $('#bd-i').textContent = I.toFixed(1) + ' A';
    $('#bd-p').textContent = P.toFixed(0) + ' W';
    $('#bd-psu').textContent = psuLabel;
    $('#bd-wire').textContent = wire;

    const feedPos = points === 1 ? [0] : Array.from({ length: points }, (_, f) => f / (points - 1));
    const x0 = 20;
    const x1 = 340;
    const y = 94;
    let s = `<rect x="${x0}" y="${y - 9}" width="${x1 - x0}" height="18" rx="4" fill="#2a363b" stroke="${PALETTE.ink}"/>`;
    const shown = Math.min(n, 48);
    for (let k = 0; k < shown; k++) {
      const u = (k + 0.5) / shown;
      const nearest = Math.min(...feedPos.map(fp => Math.abs(u - fp)));
      const maxDist = points === 1 ? 1 : 0.5 / (points - 1);
      const dNorm = clamp(nearest / maxDist, 0, 1);
      const vLocal = T.v - maxDrop * (2 * dNorm - dNorm * dNorm);
      const x = x0 + 4 + (k * (x1 - x0 - 8)) / shown;
      s += `<rect x="${x}" y="${y - 5}" width="${Math.max(2, (x1 - x0 - 8) / shown - 1.5)}" height="10" rx="1.5" fill="${pixelColour(vLocal, T.v)}" opacity="${(0.45 + 0.55 * b).toFixed(2)}"/>`;
    }
    feedPos.forEach(fp => {
      const x = x0 + fp * (x1 - x0);
      s += `<path d="M${x},${y - 40} V${y - 12}" stroke="${PALETTE.rail}" stroke-width="2"/><path d="M${x - 5},${y - 18} L${x},${y - 11} L${x + 5},${y - 18}" fill="none" stroke="${PALETTE.rail}" stroke-width="2"/>`;
    });
    s += `<text x="${x0}" y="22" class="lbl" font-weight="700">${n} × ${T.name} (set to white)</text>`;
    s += `<text x="${x0}" y="40" class="lbl-s">${points === 1 ? '1 feed at the start (red arrow = + and GND)' : `${points} feed points (~every ${every} LEDs)`}</text>`;
    const dropCol = vMin < T.v * 0.86 ? PALETTE.badInk : vMin < T.v * 0.92 ? PALETTE.warnInk : PALETTE.okInk;
    s += `<text x="${x0}" y="128" class="lbl-s" fill="${dropCol}">Lowest strip voltage: ≈ ${vMin.toFixed(1)} V (${(T.v - vMin).toFixed(1)} V lost in strip copper)</text>`;
    s += `<text x="${x0}" y="146" class="lbl-s">${points === 1 ? `≈ ${Iled.toFixed(1)} A down one feed` : points === 2 ? `≈ ${perEnd.toFixed(1)} A at each end` : `≈ ${perEnd.toFixed(1)} A at ends · up to ${(perEnd * 2).toFixed(1)} A at middle feeds`}</text>`;
    $('#bd-g').innerHTML = s;

    const abl = Math.round(((psu || need) * 1000 * 0.85) / 100) * 100;
    const el = $('#bd-verdict');
    let html = `<b>Supply estimate: ${psuLabel}</b> (${I.toFixed(1)} A estimated load including the controller, plus 20 % margin). WLED's brightness limiter can help manage normal demand (example setting: ${abl} mA), but it is not a fuse.`;
    if (single && recPoints > 1 && vMin < T.v * 0.88) {
      html =
        `<b>Severe voltage drop without injection (≈ ${vMin.toFixed(1)} V at the far end).</b> Blue LEDs drop out first, turning white yellow-orange, and the strip's thin copper overheats. Uncheck "feed from start only" to add <b>${recPoints} injection points</b>. ` +
        html;
    } else if (typeKey === 'ws2815' && isTypical) {
      html +=
        ' <b>Note on WS2815:</b> each pixel wires R, G and B in series with internal shunts, so single-colour effects draw almost as much current as full white (~85 % here, not 35 %).';
    }
    html += ' Size each wire for its length and current, and fuse every positive feed right at the supply so the fuse blows before the wire melts.';
    if (!single && recPoints > 1) {
      html += ` Start by planning feeds for + and GND at <b>${recPoints} points</b>${recPoints === 2 ? ' (both ends)' : `, roughly every ${every} LEDs`}. Verify by measuring voltage at the strip under load.`;
    }
    const kind = single && recPoints > 1 && vMin < T.v * 0.88 ? 'bad' : I > 20 ? 'warn' : 'ok';
    verdict(el, kind, (I > 20 ? '<b>Big install.</b> Split into several supplies or zones, each with its own fuse and a shared ground. ' : '') + html);
  }

  initSeg(typeSeg, update);
  initSeg(modeSeg, update);
  nIn.addEventListener('input', update);
  bIn.addEventListener('input', update);
  singleIn.addEventListener('change', update);
  update();
}
