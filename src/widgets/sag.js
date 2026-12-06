import { $, segVal, initSeg, verdict } from '../lib/dom.js';
import { si } from '../lib/electronics.js';

export function initSag() {
  const RS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.3, 0.5, 0.8, 1, 1.5, 2];
  const LOADS = { '0': 'the meter', '0.08': 'an idle ESP32', '0.45': 'an ESP32 WiFi burst', '1.8': '30 LEDs at full white' };
  const rIn = $('#sag-r'), loadSeg = $('#sag-load'), V = 5;
  function update() {
    const R = RS[+rIn.value], I = +segVal(loadSeg), drop = I * R, VL = V - drop, heat = I * I * R;
    $('#sag-r-o').textContent = si(R, 'Ω');
    $('#sag-vl').textContent = VL.toFixed(2) + ' V';
    $('#sag-drop').textContent = I === 0 ? '0 V' : si(drop, 'V');
    $('#sag-heat').textContent = I === 0 ? '0 W' : si(heat, 'W');
    const col = VL < 4.5 ? '#b3262d' : VL < 4.75 ? '#8a5d00' : '#1b7a4b';
    const flowing = I > 0;
    let g = `<rect x="14" y="22" width="172" height="168" rx="12" fill="none" stroke="#8b979c" stroke-dasharray="6 5"/>
      <text x="24" y="40" class="lbl-s">inside your supply + wires</text>
      <circle cx="62" cy="118" r="22" fill="#fff" stroke="#1d2a2f" stroke-width="2"/>
      <text x="62" y="112" text-anchor="middle" class="lbl-s">+</text><text x="62" y="132" text-anchor="middle" class="lbl-s">−</text>
      <text x="92" y="122" class="lbl-b">5 V</text><text x="92" y="138" class="lbl-s">ideal</text>
      <path class="wire" d="M62,96 V64 H106 M154,64 H304 V96 M304,150 V184 H62 V140"/>
      <path class="part" d="M106,64 h6 l4,-7 l8,14 l8,-14 l8,14 l8,-14 l4,7 h0" stroke="#1d2a2f"/>
      <text x="130" y="88" text-anchor="middle" class="lbl-b" fill="#1f5fae">${si(R, 'Ω')}</text>
      <text x="130" y="104" text-anchor="middle" class="lbl-s">hidden</text>
      <rect x="276" y="96" width="56" height="54" rx="6" fill="${flowing ? '#fffbe6' : '#fff'}" stroke="${flowing ? '#b98000' : '#8b979c'}"/>
      <text x="304" y="120" text-anchor="middle" class="lbl-s">load</text>
      <text x="304" y="136" text-anchor="middle" class="lbl-s">${I === 0 ? '≈ 0 A' : si(I, 'A')}</text>
      <text x="230" y="122" text-anchor="middle" class="lbl-b" fill="${col}">${VL.toFixed(2)} V</text>
      <text x="230" y="138" text-anchor="middle" class="lbl-s">at the load</text>`;
    if (flowing) g += `<path d="M200,64 H240" stroke="#cf5a0c" stroke-width="2.5"/><path d="M233,59 L240,64 L233,69" fill="none" stroke="#cf5a0c" stroke-width="2.5" stroke-linejoin="round"/><text x="220" y="54" text-anchor="middle" class="lbl-s" fill="#9c4206">${si(I, 'A')}</text>`;
    $('#sag-g').innerHTML = g;
    const el = $('#sag-verdict');
    const who = LOADS[segVal(loadSeg)];
    if (!flowing) verdict(el, 'ok', `<b>The meter reads a perfect 5.00 V.</b> It draws almost no current, so the ${si(R, 'Ω')} hidden resistor drops nothing. This is the trap: the supply "measures fine" no matter how much resistance is hiding in it.`);
    else if (VL < 4.5) verdict(el, 'bad', `<b>Only ${VL.toFixed(2)} V reaches ${who}.</b> ${si(I, 'A')} × ${si(R, 'Ω')} = ${si(drop, 'V')} lost on the way. An ESP32 dev board's regulator needs roughly 4.5 V or more on its 5 V pin, and LED whites start turning yellow. Shorter, thicker wires or an extra feed fix it.${VL < 3.0 ? ' (This simple model holds current constant; a real load would already have browned out before voltage fell this far.)' : ''}`);
    else if (VL < 4.75) verdict(el, 'warn', `<b>${VL.toFixed(2)} V at ${who}: marginal.</b> It probably works on the desk, but a slightly worse cable or connector pushes it over the edge.`);
    else verdict(el, 'ok', `<b>${VL.toFixed(2)} V at ${who}.</b> Only ${si(drop, 'V')} lost. Low hidden resistance means the voltage holds up under load.`);
    if (flowing && heat > 1) el.innerHTML += ` <br><b>${si(heat, 'W')} of heat</b> is going into the wires and contacts. Warm connectors are a sign of hidden resistance.`;
  }
  rIn.addEventListener('input', update); initSeg(loadSeg, update); update();
}
