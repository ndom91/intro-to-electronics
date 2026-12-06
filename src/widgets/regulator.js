import { $, segVal, initSeg, verdict } from '../lib/dom.js';
import { si } from '../lib/electronics.js';
import { calcRegulators } from '../lib/models.js';
import { PALETTE } from '../lib/svg.js';

export function initRegulator() {
  const vin = $('#rg2-vin');
  const voutSeg = $('#rg2-vout');
  const iIn = $('#rg2-i');
  const typeSeg = $('#rg2-type');

  function bar(y, label, useful, heat, max, note) {
    const x0 = 12;
    const W = 316;
    const k = W / max;
    return `<text x="${x0}" y="${y - 6}" class="lbl" font-weight="700">${label}</text>
      <rect x="${x0}" y="${y}" width="${Math.max(0, useful * k)}" height="26" fill="${PALETTE.signal}" rx="3"/>
      <rect x="${x0 + useful * k}" y="${y}" width="${Math.max(0, heat * k)}" height="26" fill="${PALETTE.current}" rx="3"/>
      <text x="${x0}" y="${y + 42}" class="lbl-s">${note}</text>`;
  }

  function update() {
    const Vin = +vin.value;
    const Vout = +segVal(voutSeg);
    const I = +iIn.value / 1000;
    const drop = +segVal(typeSeg);
    $('#rg2-vin-o').textContent = Vin.toFixed(1) + ' V';
    $('#rg2-i-o').textContent = si(I, 'A');

    const r = calcRegulators(Vin, Vout, I, drop);
    $('#rg2-lh').textContent = si(r.ldoHeat, 'W');
    $('#rg2-lt').textContent = r.ldoTj > 250 ? '> 250 °C' : r.ldoTj.toFixed(0) + ' °C';
    $('#rg2-bh').textContent = r.buckOk ? si(r.buckHeat, 'W') : '—';
    $('#rg2-bi').textContent = r.buckOk ? si(r.buckCurrent, 'A') : '—';

    const max = Math.max(r.ldoUseful + r.ldoHeat, r.buckIn, 0.001) * 1.05;
    const ldoNote = r.ldoOk
      ? `${((r.pout / (Vin * I)) * 100).toFixed(0)} % efficient · draws ${si(I, 'A')} from the input`
      : `out of regulation · only ${r.ldoVout.toFixed(2)} V out`;
    const buckNote = !r.buckOk
      ? "needs ~1 V+ headroom: cheap modules won't regulate here"
      : I < 0.05
        ? `draws ~${si(r.buckCurrent, 'A')} here, though cheap bucks lose efficiency at tiny loads`
        : `≈ 88 % efficient · draws only ${si(r.buckCurrent, 'A')} from the input`;
    $('#rg2-g').innerHTML =
      bar(30, 'LDO', r.ldoUseful, r.ldoHeat, max, ldoNote) +
      bar(110, 'Buck', r.buckOk ? r.pout : 0, r.buckOk ? r.buckHeat : 0, max, buckNote);

    const el = $('#rg2-verdict');
    if (!r.ldoOk) {
      verdict(
        el,
        'bad',
        `<b>LDO drops out:</b> it needs ${drop} V of headroom, so it can only give ≈ ${r.ldoVout.toFixed(2)} V. ${drop > 1 ? 'This is why an AMS1117 makes a poor 3.3 V regulator from a Li-ion cell (4.2 → 3.0 V). Use a modern LDO.' : ''}`,
      );
    } else if (r.ldoTj > 150) {
      verdict(
        el,
        'bad',
        `<b>The LDO would hit ~${r.ldoTj > 250 ? '250+' : r.ldoTj.toFixed(0)} °C.</b> In practice it hits thermal shutdown and cycles on and off. ${si(r.ldoHeat, 'W')} is far too much for a SOT-223. Use a buck.`,
      );
    } else if (r.ldoTj > 100) {
      verdict(el, 'warn', `<b>LDO runs at ~${r.ldoTj.toFixed(0)} °C.</b> Too hot to touch, close to its limit. A big copper area helps, but a buck is the real fix.`);
    } else if (r.ldoTj > 70) {
      verdict(el, 'warn', `<b>LDO runs hot (~${r.ldoTj.toFixed(0)} °C).</b> It works, but ${si(r.ldoHeat, 'W')} is past the ~0.5 W rule of thumb below. A buck would run cool.`);
    } else if (r.ldoTj > 60) {
      verdict(el, 'ok', `<b>LDO is warm (~${r.ldoTj.toFixed(0)} °C), which is fine.</b> Heat = (${Vin.toFixed(1)} − ${Vout}) × ${si(I, 'A')} = ${si(r.ldoHeat, 'W')}.`);
    } else {
      verdict(el, 'ok', `<b>Either works.</b> The LDO only burns ${si(r.ldoHeat, 'W')}. Pick it for simplicity and low noise.`);
    }
  }

  vin.addEventListener('input', update);
  iIn.addEventListener('input', update);
  initSeg(voutSeg, update);
  initSeg(typeSeg, update);
  update();
}
