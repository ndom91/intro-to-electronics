import { $, segVal, initSeg, verdict } from '../lib/dom.js';
import { si, e12Range } from '../lib/electronics.js';
import { calcDivider } from '../lib/models.js';
import { zig, gnd, PALETTE } from '../lib/svg.js';

export function initDivider() {
  const RV = e12Range(1000, 1e6);
  const vin = $('#dv-vin');
  const r1 = $('#dv-r1');
  const r2 = $('#dv-r2');
  const loadSeg = $('#dv-load');
  r1.max = r2.max = RV.length - 1;
  r1.value = RV.indexOf(47000);
  r2.value = RV.indexOf(10000);

  function update() {
    const Vin = +vin.value;
    const R1 = RV[+r1.value];
    const R2 = RV[+r2.value];
    const RL = +segVal(loadSeg);
    const { vu, vl, current, drop } = calcDivider(Vin, R1, R2, RL);

    $('#dv-vin-o').textContent = Vin.toFixed(1) + ' V';
    $('#dv-r1-o').textContent = si(R1, 'Ω');
    $('#dv-r2-o').textContent = si(R2, 'Ω');
    $('#dv-vu').textContent = vu.toFixed(2) + ' V';
    $('#dv-vl').textContent = vl.toFixed(2) + ' V';
    $('#dv-i').textContent = si(current, 'A');
    $('#dv-ratio').textContent = '÷ ' + ((R1 + R2) / R2).toFixed(2) + ' (' + ((R2 / (R1 + R2)) * 100).toFixed(0) + '%)';

    const danger = vl > 3.3;
    const sat = vl > 2.45;
    const outCol = danger ? PALETTE.bad : sat ? PALETTE.warn : PALETTE.ok;
    let s = `<text x="20" y="22" class="lbl">V<tspan baseline-shift="sub" font-size="9">in</tspan> = ${Vin.toFixed(1)} V</text><path class="wire" d="M100,28 V30"/><circle cx="100" cy="28" r="3.5" fill="${PALETTE.ink}"/>`;
    s += `<path class="part" d="${zig(100, 30, 115)}"/><text x="114" y="76" class="lbl-s">R1 ${si(R1, 'Ω')}</text>`;
    s += `<path class="part" d="${zig(100, 125, 210)}"/><text x="114" y="172" class="lbl-s">R2 ${si(R2, 'Ω')}</text>`;
    s += `<path class="wire" d="M100,115 V125 M100,120 H200"/><circle cx="100" cy="120" r="3.5" fill="${PALETTE.ink}"/>` + gnd(100, 210);
    s += `<rect x="168" y="96" width="120" height="48" rx="8" fill="#fff" stroke="${outCol}" stroke-width="2"/><text x="228" y="115" text-anchor="middle" class="lbl-s">V<tspan baseline-shift="sub" font-size="8">out</tspan></text><text x="228" y="135" text-anchor="middle" class="lbl-b" fill="${outCol}">${vl.toFixed(2)} V</text>`;
    if (RL) {
      s += `<path class="wire" d="M200,144 V150"/><path class="part" d="${zig(200, 150, 215)}" stroke="${PALETTE.current}"/><text x="214" y="186" class="lbl-s" fill="${PALETTE.current}">load ${si(RL, 'Ω')}</text>` + gnd(200, 215);
    } else {
      s += `<text x="228" y="165" text-anchor="middle" class="lbl-s">→ ESP32 ADC pin</text><text x="228" y="180" text-anchor="middle" class="lbl-s">(draws ≈ nothing)</text>`;
    }
    $('#dv-g').innerHTML = s;

    const el = $('#dv-verdict');
    if (danger) {
      verdict(el, 'bad', `<b>Above 3.3 V: unsafe for an ESP32 pin.</b> Raise R1 or lower R2 to bring the output safely below the rail.`);
    } else if (drop > 0.1) {
      verdict(
        el,
        'warn',
        `<b>The load drags the output down ${(drop * 100).toFixed(0)}%.</b> Smaller load resistance means a heavier load: it sits in parallel with R2 and pulls the midpoint down. Dividers only stay accurate when the load draws much less current than the divider itself.`,
      );
    } else if (sat) {
      verdict(el, 'warn', `<b>Above 2.45 V: an ESP32 ADC clips here.</b> The pin survives up to 3.3 V, but readings top out above its usable measurement range.`);
    } else if (current > 0.001) {
      verdict(el, 'warn', `<b>In range, but wasting ${si(current, 'A')} all the time.</b> Bigger resistors in the same ratio cut battery drain, though loading matters more.`);
    } else {
      verdict(el, 'ok', `<b>Safely in range.</b> Good ratio with low idle drain. Just check it still stays under the limit at the highest input voltage (like while charging).`);
    }
  }

  [vin, r1, r2].forEach(e => e.addEventListener('input', update));
  initSeg(loadSeg, update);
  update();
}
