import { $, segVal, initSeg, verdict } from '../lib/dom.js';
import { si } from '../lib/electronics.js';
import { zig, gnd } from '../lib/svg.js';

export function initMosfet() {
  const PARTS = {
    ao3400: { name: 'AO3400-class', pkg: 'SOT-23', theta: 125, tmax: 150,
      rds: { 3.3: 0.035, 5: 0.028, 10: 0.024 },
      st: { 3.3: 'fully on', 5: 'fully on', 10: 'fully on (V<sub>GS</sub> max ±12 V)' },
      note: 'Tiny SMD part, specified down to 2.5 V gate. A great ESP32 partner, but the small package limits heat.' },
    irlz44n: { name: 'IRLZ44N-class', pkg: 'TO-220', theta: 62, tmax: 175,
      rds: { 3.3: 0.08, 5: 0.025, 10: 0.022 },
      st: { 3.3: 'mostly on, not guaranteed', 5: 'fully on', 10: 'fully on' },
      note: '"L" = logic level: specified at 4–5 V gate. At 3.3 V it\'s outside the datasheet.' },
    irf540n: { name: 'IRF540N-class', pkg: 'TO-220', theta: 62, tmax: 175,
      rds: { 3.3: 5, 5: 0.6, 10: 0.044 },
      st: { 3.3: 'barely on, or off', 5: 'half on', 10: 'fully on' },
      note: 'Standard part: R<sub>DS(on)</sub> is only specified at 10 V. Threshold is 2–4 V, so some units won\'t turn on at 3.3 V at all.' },
  };
  const partSeg = $('#fet-part'), vgsSeg = $('#fet-vgs'), iIn = $('#fet-i'), rg = $('#fet-rg'), pd = $('#fet-pd');
  function update() {
    const P = PARTS[segVal(partSeg)], vgs = segVal(vgsSeg), I = +iIn.value;
    $('#fet-i-o').textContent = I.toFixed(1) + ' A';
    // The part's resistance sits in series with the load, so a poorly-on part also cuts the current.
    const R = P.rds[vgs], Ia = 12 / (12 / I + R), heat = Ia * Ia * R, Tj = 25 + heat * P.theta;
    $('#fet-state').innerHTML = P.st[vgs]; $('#fet-r').textContent = si(R, 'Ω');
    $('#fet-p').textContent = si(heat, 'W'); $('#fet-t').textContent = Tj > 300 ? '> 300 °C' : Tj.toFixed(0) + ' °C';
    const col = Tj > P.tmax ? '#c42b2b' : Tj > 100 ? '#cf5a0c' : Tj > 70 ? '#b98000' : '#1d2a2f';
    // schematic
    let s = `<text x="150" y="20" class="lbl">+12 V</text><path class="wire" d="M170,26 V40"/>
      <rect x="140" y="40" width="60" height="40" rx="5" fill="#fffbe6" stroke="#b98000"/><text x="170" y="58" text-anchor="middle" class="lbl-s">load</text><text x="170" y="72" text-anchor="middle" class="lbl-s">${Ia.toFixed(1)} A</text>
      <path class="wire" d="M170,80 V118"/><text x="178" y="104" class="lbl-s">drain</text>
      <path stroke="${col}" stroke-width="2.5" fill="none" d="M170,118 H160 M160,112 V124 M160,132 V144 M160,152 V164 M170,158 H160 M160,138 H170 V200"/>
      <path d="M152,116 V166" stroke="${col}" stroke-width="2.5"/>
      <path d="M160,138 l8,-4 v8 z" fill="${col}"/>
      <path class="wire" d="M170,118 V118"/>
      <text x="178" y="190" class="lbl-s">source</text>
      ${gnd(170, 200)}
      <text x="205" y="145" class="lbl-s">${P.name}</text><text x="205" y="159" class="lbl-s">${P.pkg}</text>`;
    // gate network
    s += `<path class="wire" d="M152,158 H120"/>`;
    if (rg.checked) s += `<path class="part" d="M120,158 h-6 l-4,-7 l-8,14 l-8,-14 l-8,14 l-4,-7 h-6"/><text x="97" y="145" text-anchor="middle" class="lbl-s">100 Ω</text>`;
    else s += `<path class="wire" d="M120,158 H76"/>`;
    s += `<path class="wire" d="M76,158 H58"/><rect x="8" y="144" width="50" height="28" rx="6" fill="#e8f0f9" stroke="#1f5fae"/><text x="33" y="162" text-anchor="middle" class="lbl-s">GPIO</text>`;
    s += `<circle cx="132" cy="158" r="3" fill="#1d2a2f"/>`;
    if (pd.checked) s += `<path class="wire" d="M132,158 V170"/><path class="part" d="${zig(132, 170, 222)}"/><text x="102" y="200" text-anchor="end" class="lbl-s">10 kΩ</text>${gnd(132, 222)}`;
    else s += `<text x="132" y="190" text-anchor="middle" class="lbl-s" fill="#8a1c22">no pull-down</text>`;
    s += `<text x="8" y="132" class="lbl-s">${vgs} V</text>`;
    $('#fet-g').innerHTML = s;
    const el = $('#fet-verdict'); let html, kind;
    if (Tj > P.tmax) { kind = 'bad'; html = `<b>It cooks: ~${Tj > 300 ? '300+' : Tj.toFixed(0)} °C.</b> ${si(heat, 'W')} of heat in a ${P.pkg}. ${R > 0.3 ? 'The gate voltage is too low for this part, so it\'s a resistor, not a switch.' : 'Even fully on, this current is too much for the package. Use a bigger part, a heatsink, or two in parallel.'}`; }
    else if (Tj > 100) { kind = 'warn'; html = `<b>Hot (~${Tj.toFixed(0)} °C).</b> It survives, but it'll burn a finger and age fast. Add copper area or a heatsink, or pick a lower-R<sub>DS(on)</sub> part.`; }
    else if (R > 0.1) { kind = 'warn'; html = `<b>Not fully on at ${vgs} V (~${Tj.toFixed(0)} °C).</b> This part is acting partly like a resistor. Raise the current and it heats fast. ${P.note}`; }
    else if (Tj > 60) { kind = 'ok'; html = `<b>Warm (~${Tj.toFixed(0)} °C), which is fine.</b> ${P.note}`; }
    else { kind = 'ok'; html = `<b>Cool and ${P.st[vgs]}.</b> Only ${si(heat, 'W')} of heat. ${P.note}`; }
    if (Ia < I * 0.9) html += ` <br><b>The load only gets ${Ia.toFixed(1)} A, not ${I.toFixed(1)} A:</b> the MOSFET's resistance is in the way.`;
    if (!pd.checked) html += ` <br><b>No pull-down:</b> while the ESP32 boots or flashes, its pin floats and so does the gate. The load can flicker or switch on at power-up.`;
    if (!rg.checked) html += ` <br><b>No gate resistor:</b> usually works, but long gate wires can ring. 100 Ω costs nothing.`;
    verdict(el, kind, html);
  }
  initSeg(partSeg, update); initSeg(vgsSeg, update); iIn.addEventListener('input', update); rg.addEventListener('change', update); pd.addEventListener('change', update); update();
}
