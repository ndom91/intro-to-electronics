import { $, segVal, initSeg, verdict } from '../lib/dom.js';
import { si, e12Range } from '../lib/electronics.js';
import { zig, gnd } from '../lib/svg.js';

export function initDivider() {
  const RV = e12Range(1000, 1e6), vin = $('#dv-vin'), r1 = $('#dv-r1'), r2 = $('#dv-r2'), loadSeg = $('#dv-load');
  r1.max = r2.max = RV.length - 1; r1.value = RV.indexOf(47000); r2.value = RV.indexOf(10000);
  function update() {
    const Vin = +vin.value, R1 = RV[+r1.value], R2 = RV[+r2.value], RL = +segVal(loadSeg);
    const R2e = RL ? R2 * RL / (R2 + RL) : R2;
    const Vu = Vin * R2 / (R1 + R2), Vl = Vin * R2e / (R1 + R2e), I = Vin / (R1 + R2e);
    $('#dv-vin-o').textContent = Vin.toFixed(1) + ' V'; $('#dv-r1-o').textContent = si(R1, 'Ω'); $('#dv-r2-o').textContent = si(R2, 'Ω');
    $('#dv-vu').textContent = Vu.toFixed(2) + ' V'; $('#dv-vl').textContent = Vl.toFixed(2) + ' V';
    $('#dv-i').textContent = si(I, 'A'); $('#dv-ratio').textContent = '÷ ' + ((R1 + R2) / R2).toFixed(2) + ' (' + (R2 / (R1 + R2) * 100).toFixed(0) + '%)';
    const danger = Vl > 3.3, sat = Vl > 2.45;
    const outCol = danger ? '#b3262d' : sat ? '#b98000' : '#1b7a4b';
    let s = `<text x="20" y="22" class="lbl">V<tspan baseline-shift="sub" font-size="9">in</tspan> = ${Vin.toFixed(1)} V</text><path class="wire" d="M100,28 V30"/><circle cx="100" cy="28" r="3.5" fill="#1d2a2f"/>`;
    s += `<path class="part" d="${zig(100, 30, 115)}"/><text x="114" y="76" class="lbl-s">R1 ${si(R1, 'Ω')}</text>`;
    s += `<path class="part" d="${zig(100, 125, 210)}"/><text x="114" y="172" class="lbl-s">R2 ${si(R2, 'Ω')}</text>`;
    s += `<path class="wire" d="M100,115 V125 M100,120 H200"/><circle cx="100" cy="120" r="3.5" fill="#1d2a2f"/>` + gnd(100, 210);
    s += `<rect x="168" y="96" width="120" height="48" rx="8" fill="#fff" stroke="${outCol}" stroke-width="2"/><text x="228" y="115" text-anchor="middle" class="lbl-s">V<tspan baseline-shift="sub" font-size="8">out</tspan></text><text x="228" y="135" text-anchor="middle" class="lbl-b" fill="${outCol}">${Vl.toFixed(2)} V</text>`;
    if (RL) s += `<path class="wire" d="M200,144 V150"/><path class="part" d="${zig(200, 150, 215)}" stroke="#cf5a0c"/><text x="214" y="186" class="lbl-s" fill="#cf5a0c">load ${si(RL, 'Ω')}</text>` + gnd(200, 215);
    else s += `<text x="228" y="165" text-anchor="middle" class="lbl-s">→ ESP32 ADC pin</text><text x="228" y="180" text-anchor="middle" class="lbl-s">(draws ≈ nothing)</text>`;
    $('#dv-g').innerHTML = s;
    const el = $('#dv-verdict'), drop = Vu > 0 ? (Vu - Vl) / Vu : 0;
    if (danger) verdict(el, 'bad', `<b>Above 3.3 V: unsafe for an ESP32 pin.</b> Raise R1 or lower R2 to bring the output safely below the rail.`);
    else if (drop > 0.1) verdict(el, 'warn', `<b>The load drags the output down ${(drop * 100).toFixed(0)}%.</b> Smaller load resistance means a heavier load: it sits in parallel with R2 and pulls the midpoint down. Dividers only stay accurate when the load draws much less current than the divider itself.`);
    else if (sat) verdict(el, 'warn', `<b>Above 2.45 V: an ESP32 ADC clips here.</b> The pin survives up to 3.3 V, but readings top out above its usable measurement range.`);
    else if (I > 0.001) verdict(el, 'warn', `<b>In range, but wasting ${si(I, 'A')} all the time.</b> Bigger resistors in the same ratio cut battery drain, though loading matters more.`);
    else verdict(el, 'ok', `<b>Safely in range.</b> Good ratio with low idle drain. Just check it still stays under the limit at the highest input voltage (like while charging).`);
  }
  [vin, r1, r2].forEach(e => e.addEventListener('input', update)); initSeg(loadSeg, update); update();
}
