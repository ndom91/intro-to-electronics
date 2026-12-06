import { $, segVal, initSeg, verdict } from '../lib/dom.js';
import { si } from '../lib/electronics.js';

export function initRegulator() {
  const vin = $('#rg2-vin'), voutSeg = $('#rg2-vout'), iIn = $('#rg2-i'), typeSeg = $('#rg2-type');
  function bar(g, y, label, useful, heat, max, note) {
    const x0 = 12, W = 316, k = W / max;
    g.innerHTML += `<text x="${x0}" y="${y - 6}" class="lbl" font-weight="700">${label}</text>
      <rect x="${x0}" y="${y}" width="${Math.max(0, useful * k)}" height="26" fill="#1f5fae" rx="3"/>
      <rect x="${x0 + useful * k}" y="${y}" width="${Math.max(0, heat * k)}" height="26" fill="#cf5a0c" rx="3"/>
      <text x="${x0}" y="${y + 42}" class="lbl-s">${note}</text>`;
  }
  function update() {
    const Vin = +vin.value, Vout = +segVal(voutSeg), I = +iIn.value / 1000, drop = +segVal(typeSeg);
    $('#rg2-vin-o').textContent = Vin.toFixed(1) + ' V'; $('#rg2-i-o').textContent = si(I, 'A');
    const Pout = Vout * I;
    const ldoOk = Vin >= Vout + drop, ldoVout = ldoOk ? Vout : Math.max(0, Vin - drop);
    const ldoHeat = Math.max(0, (Vin - ldoVout) * I), ldoUseful = ldoVout * I, Tj = 25 + ldoHeat * 90;
    const buckOk = Vin >= Vout + 1, eff = 0.88, buckIn = Pout / eff, buckHeat = buckIn - Pout;
    $('#rg2-lh').textContent = si(ldoHeat, 'W'); $('#rg2-lt').textContent = Tj > 250 ? '> 250 °C' : Tj.toFixed(0) + ' °C';
    $('#rg2-bh').textContent = buckOk ? si(buckHeat, 'W') : '—'; $('#rg2-bi').textContent = buckOk ? si(buckIn / Vin, 'A') : '—';
    const g = $('#rg2-g'); g.innerHTML = '';
    const max = Math.max(ldoUseful + ldoHeat, buckIn, 0.001) * 1.05;
    bar(g, 30, 'LDO', ldoUseful, ldoHeat, max, ldoOk ? `${(Pout / (Vin * I) * 100).toFixed(0)} % efficient · draws ${si(I, 'A')} from the input` : `out of regulation · only ${ldoVout.toFixed(2)} V out`);
    bar(g, 110, 'Buck', buckOk ? Pout : 0, buckOk ? buckHeat : 0, max, buckOk ? (I < 0.05 ? `draws ~${si(buckIn / Vin, 'A')} here, though cheap bucks lose efficiency at tiny loads` : `≈ 88 % efficient · draws only ${si(buckIn / Vin, 'A')} from the input`) : 'needs ~1 V+ headroom: cheap modules won\'t regulate here');
    const el = $('#rg2-verdict');
    if (!ldoOk) verdict(el, 'bad', `<b>LDO drops out:</b> it needs ${drop} V of headroom, so it can only give ≈ ${ldoVout.toFixed(2)} V. ${drop > 1 ? 'This is why an AMS1117 makes a poor 3.3 V regulator from a Li-ion cell (4.2 → 3.0 V). Use a modern LDO.' : ''}`);
    else if (Tj > 150) verdict(el, 'bad', `<b>The LDO would hit ~${Tj > 250 ? '250+' : Tj.toFixed(0)} °C.</b> In practice it hits thermal shutdown and cycles on and off. ${si(ldoHeat, 'W')} is far too much for a SOT-223. Use a buck.`);
    else if (Tj > 100) verdict(el, 'warn', `<b>LDO runs at ~${Tj.toFixed(0)} °C.</b> Too hot to touch, close to its limit. A big copper area helps, but a buck is the real fix.`);
    else if (Tj > 70) verdict(el, 'warn', `<b>LDO runs hot (~${Tj.toFixed(0)} °C).</b> It works, but ${si(ldoHeat, 'W')} is past the ~0.5 W rule of thumb below. A buck would run cool.`);
    else if (Tj > 60) verdict(el, 'ok', `<b>LDO is warm (~${Tj.toFixed(0)} °C), which is fine.</b> Heat = (${Vin.toFixed(1)} − ${Vout}) × ${si(I, 'A')} = ${si(ldoHeat, 'W')}.`);
    else verdict(el, 'ok', `<b>Either works.</b> The LDO only burns ${si(ldoHeat, 'W')}. Pick it for simplicity and low noise.`);
  }
  vin.addEventListener('input', update); iIn.addEventListener('input', update); initSeg(voutSeg, update); initSeg(typeSeg, update); update();
}
