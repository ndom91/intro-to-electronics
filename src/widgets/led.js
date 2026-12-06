import { $, clamp, segVal, initSeg, verdict } from '../lib/dom.js';
import { si, eUp } from '../lib/electronics.js';
import { drawAxes, pathFrom, ticks } from '../lib/svg.js';

export function initLed() {
  const VF = { red: 2.0, yellow: 2.1, green: 3.0, blue: 3.1, white: 3.1 };
  const COL = { red: '#c42b2b', yellow: '#f5c211', green: '#2ec27e', blue: '#1f5fae', white: '#a8c8ff' };
  const vsSeg = $('#led-vs'), colSeg = $('#led-col'), iIn = $('#led-i'), dvfIn = $('#led-dvf'), noRes = $('#led-nores');
  // Toy LED model: 20 mA at Vf, ×e every 80 mV. Steep enough to show the point.
  const slope = 0.08, referenceCurrent = 0.02;
  const ledI = (v, vf) => referenceCurrent * Math.exp((v - vf) / slope);
  function solve(vs, vf, R) {
    let lo = 0, hi = vs;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (ledI(m, vf) > (vs - m) / R) hi = m; else lo = m; }
    const v = (lo + hi) / 2; return { v, i: (vs - v) / R };
  }
  const box = { x: 46, y: 10, w: 258, h: 150 };
  function update() {
    const vs = +segVal(vsSeg), col = segVal(colSeg), vfNom = VF[col], dvf = +dvfIn.value, vf = vfNom + dvf, target = +iIn.value / 1000;
    $('#led-i-o').textContent = iIn.value + ' mA';
    $('#led-dvf-o').textContent = dvf === 0 ? '0.00 V (nominal)' : (dvf > 0 ? '+' : '−') + Math.abs(dvf).toFixed(2) + ' V';
    const targetVf = vfNom + slope * Math.log(target / referenceCurrent);
    const headroom = vs - targetVf, dead = noRes.checked;
    const R = dead ? 0.5 : headroom / target, Rstd = dead ? 0.5 : eUp(R);
    const opNom = solve(vs, vfNom, Rstd);
    const op = solve(vs, vf, Rstd), Pr = op.i * op.i * Rstd;
    $('#led-r').textContent = dead ? '—' : si(R, 'Ω');
    $('#led-rstd').textContent = dead ? 'none' : si(Rstd, 'Ω');
    $('#led-ia').textContent = dead ? 'uncontrolled' : si(op.i, 'A');
    $('#led-pr').textContent = dead ? '—' : si(Pr, 'W');

    // plot
    const xmax = Math.max(vs, vfNom + 0.6), xr = [0, xmax], yr = [0, 40];
    const m = drawAxes($('#led-axes'), box, xr, yr, ticks(0, xmax, xmax > 6 ? 2 : 1), [0, 10, 20, 30, 40], v => v + ' V', v => v + ' mA', 'voltage across the LED (shaded = ±0.2 V spread)', '');
    const curvePts = vfVal => {
      const out = [];
      for (let v = 0; v <= xmax; v += xmax / 300) { const i = ledI(v, vfVal) * 1000; out.push([v, Math.min(i, 60)]); if (i > 60) break; }
      return out;
    };
    const strokeCol = COL[col] === '#a8c8ff' ? '#6a8fd0' : COL[col];
    const loPts = curvePts(vfNom - 0.2), hiPts = curvePts(vfNom + 0.2);
    $('#led-band').setAttribute('d', pathFrom(m, loPts.concat([...hiPts].reverse())) + 'Z');
    $('#led-band').setAttribute('fill', strokeCol);
    $('#led-curve').setAttribute('d', pathFrom(m, curvePts(vf)));
    $('#led-curve').setAttribute('stroke', strokeCol);
    $('#led-load').setAttribute('d', pathFrom(m, [[0, vs / Rstd * 1000], [vs, 0]]));
    const opEl = $('#led-op');
    if (op.i * 1000 <= 40) { opEl.style.display = ''; opEl.setAttribute('cx', m.x(op.v)); opEl.setAttribute('cy', m.y(op.i * 1000)); $('#led-optext').textContent = 'operating point: ' + si(op.i, 'A'); }
    else { opEl.style.display = 'none'; $('#led-optext').textContent = 'current is off the chart'; }

    // the LED itself
    const b = clamp(op.i / 0.02, 0, 1.6);
    $('#led-dome').setAttribute('fill', dead ? '#55636a' : COL[col]);
    $('#led-dome').setAttribute('fill-opacity', dead ? 1 : (0.35 + 0.65 * Math.min(b, 1)).toFixed(2));
    $('#led-halo').setAttribute('fill', COL[col]);
    $('#led-halo').setAttribute('opacity', dead ? 0 : (0.75 * Math.min(b, 1.2)).toFixed(2));
    $('#led-halo').setAttribute('r', 16 + 14 * Math.min(b, 1.3));
    $('#led-dead').style.display = dead ? '' : 'none';
    $('#led-blbl').textContent = dead ? 'no current control' : b < 0.15 ? 'dim' : b < 0.6 ? 'clearly lit' : 'bright';
    $('#led-blbl2').textContent = dead ? 'risk of LED damage' : 'at ' + si(op.i, 'A');

    const pct = Math.abs((op.i - opNom.i) / Math.max(opNom.i, 1e-6) * 100);
    const shiftNote = dvf !== 0 ? ` Shifting V<sub>f</sub> by ${(dvf > 0 ? '+' : '−') + Math.abs(dvf).toFixed(2)} V moved current from ${si(opNom.i, 'A')} to <b>${si(op.i, 'A')}</b> (${pct.toFixed(0)} % change).` : '';
    const el = $('#led-verdict');
    if (dead) verdict(el, 'bad', `<b>No series resistor or current limit.</b> Small changes in supply voltage or temperature can send current sky-high and burn out the LED. Don't try this on a fixed-voltage supply.`);
    else if (headroom < 0.6) verdict(el, 'warn', `<b>Only ${headroom.toFixed(1)} V of headroom.</b> A small shift in forward voltage eats up a big chunk of the resistor's drop, so brightness varies wildly from LED to LED.${shiftNote} Use a lower-V<sub>f</sub> LED or a higher supply.`);
    else if (Pr > 0.25) verdict(el, 'bad', `<b>${si(Pr, 'W')} into the resistor.</b> That's over a standard ¼ W rating, so it will overheat. Use a ½ W+ resistor or lower the current.${shiftNote}`);
    else if (Pr > 0.125) verdict(el, 'warn', `<b>${si(Pr, 'W')} into the resistor.</b> Over half a ¼ W rating, so it will run warm. Leave headroom if it's in an enclosure.${shiftNote}`);
    else verdict(el, 'ok', `<b>One loop, two voltage drops:</b> about ${op.v.toFixed(2)} V across the LED and ${(vs - op.v).toFixed(2)} V across the ${si(Rstd, 'Ω')} resistor, carrying about ${si(op.i, 'A')}.${shiftNote}`);
  }
  initSeg(vsSeg, update); initSeg(colSeg, update);
  iIn.addEventListener('input', update); dvfIn.addEventListener('input', update); noRes.addEventListener('change', update);
  update();
}
