import { $, segVal, initSeg, setSeg, verdict } from '../lib/dom.js';
import { zig, zigH } from '../lib/svg.js';

export function initProbe() {
  const redSeg = $('#pr-red'), blkSeg = $('#pr-blk'), swSeg = $('#pr-sw');
  const NODES = { A: [110, 38], B: [250, 38], C: [250, 182], D: [110, 182] };
  function update() {
    const r = segVal(redSeg), b = segVal(blkSeg), closed = segVal(swSeg) === 'closed';
    const V = closed ? { A: 5, B: 4, C: 0, D: 0 } : { A: 5, B: 5, C: 5, D: 0 };
    const diff = V[r] - V[b];
    $('#pr-i').textContent = closed ? '1.0 mA' : '0.0 mA';
    $('#pr-vr').textContent = V[r].toFixed(2) + ' V';
    $('#pr-vb').textContent = V[b].toFixed(2) + ' V';
    $('#pr-lcd').textContent = (diff > 0.005 ? '+' : diff < -0.005 ? '−' : '') + Math.abs(diff).toFixed(2) + ' V';

    let s = `<path class="wire" d="M58,96 V38 H144 M216,38 H282 V76 M282,144 V182 H214 M154,182 H58 V124"/>
      <path d="M40,96 H76" stroke="#1d2a2f" stroke-width="3"/><path d="M48,124 H68" stroke="#1d2a2f" stroke-width="6"/>
      <text x="32" y="114" text-anchor="end" class="lbl-b">5 V</text>
      <path class="part" d="${zigH(38, 144, 216)}"/><text x="180" y="22" text-anchor="middle" class="lbl-b">R1 · 1 kΩ</text>
      <path class="part" d="${zig(282, 76, 144)}"/><text x="298" y="114" class="lbl-b">R2</text><text x="298" y="130" class="lbl-s">4 kΩ</text>
      <circle cx="154" cy="182" r="3" fill="#fff" stroke="#1d2a2f" stroke-width="2"/><circle cx="214" cy="182" r="3" fill="#fff" stroke="#1d2a2f" stroke-width="2"/>
      <path class="part" d="${closed ? 'M154,182 H214' : 'M154,182 L208,162'}"/>
      <text x="184" y="204" text-anchor="middle" class="lbl-s">switch (${closed ? 'closed' : 'open'})</text>`;
    if (closed) s += `<path class="flow-halo" d="M58,96 V38 H282 V182 H58 V124"/><path class="flow" d="M58,96 V38 H282 V182 H58 V124"/>`;

    // nodes + probes
    Object.entries(NODES).forEach(([k, [x, y]]) => {
      const isR = k === r, isB = k === b;
      s += `<g class="sp-item" data-node="${k}" tabindex="0" role="button" aria-label="Move red probe to node ${k} (${V[k].toFixed(1)} V)">
        <circle cx="${x}" cy="${y}" r="12" fill="${isR && isB ? '#e8f0f9' : isR ? '#fbe8e9' : isB ? '#e3eae7' : '#fff'}" stroke="${isR ? '#c42b2b' : isB ? '#1d2a2f' : '#8b979c'}" stroke-width="${isR || isB ? 2.5 : 1.5}"/>
        <text x="${x}" y="${y + 4.5}" text-anchor="middle" class="lbl-b" fill="${isR ? '#c42b2b' : '#1d2a2f'}">${k}</text>
      </g>`;
      if (isR) s += `<text x="${x}" y="${y < 100 ? y - 16 : y + 26}" text-anchor="middle" font-size="11" font-weight="700" fill="#c42b2b">+ RED</text>`;
      if (isB) s += `<text x="${x}" y="${y < 100 ? y + 26 : y - 16}" text-anchor="middle" font-size="11" font-weight="700" fill="#1d2a2f">− BLK</text>`;
    });
    $('#pr-g').innerHTML = s;

    const el = $('#pr-verdict');
    if (r === b) verdict(el, 'warn', `<b>Both probes are on node ${r}, so the difference is 0.00 V.</b> Voltage is always between two points.`);
    else if (!closed && ((r === 'C' && b === 'D') || (r === 'D' && b === 'C'))) verdict(el, 'ok', `<b>Full ${Math.abs(diff).toFixed(2)} V across the open switch!</b> With the loop broken, 0 mA flows, so R1 and R2 drop 0 V each (I × R = 0). That puts the whole supply voltage across the break, a classic debugging clue.`);
    else if (!closed && Math.abs(diff) < 0.01) verdict(el, 'ok', `<b>0.00 V across the resistor while the switch is open.</b> No current flows, so V = 0 mA × R = 0 V. Both ends of the resistor sit at 5 V.`);
    else if (diff < 0) verdict(el, 'ok', `<b>Negative reading (${diff.toFixed(2)} V): probes are swapped.</b> The minus sign simply means the red probe is at a lower voltage than the black probe. Nothing is wrong with the circuit.`);
    else if (closed && r === 'A' && b === 'B') verdict(el, 'ok', `<b>+1.00 V across R1 (1 kΩ).</b> At 1 mA, V = 0.001 A × 1,000 Ω = 1 V. Notice neither probe needed to touch GND.`);
    else if (closed && r === 'B' && (b === 'C' || b === 'D')) verdict(el, 'ok', `<b>+4.00 V across R2 (4 kΩ).</b> Together with R1's 1 V drop, 1 V + 4 V = 5 V around the whole loop.`);
    else verdict(el, 'ok', `<b>Node ${r} (${V[r].toFixed(1)} V) minus node ${b} (${V[b].toFixed(1)} V) = +${diff.toFixed(2)} V.</b>`);
  }
  $('#pr-svg').addEventListener('click', e => { const n = e.target.closest('[data-node]'); if (n) { setSeg(redSeg, n.dataset.node); update(); } });
  $('#pr-svg').addEventListener('keydown', e => { const n = e.target.closest('[data-node]'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSeg(redSeg, n.dataset.node); update(); } });
  initSeg(redSeg, update); initSeg(blkSeg, update); initSeg(swSeg, update); update();
}
