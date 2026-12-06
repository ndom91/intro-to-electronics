import { $, segVal, initSeg, verdict } from '../lib/dom.js';

export function initLevels() {
  const modeSeg = $('#lv-mode'), vdd = $('#lv-vdd'), voh = $('#lv-voh');
  function row(y, title, vil, vih, top, sig, sigLabel) {
    const x0 = 14, W = 312, k = W / 5.6, X = v => x0 + v * k;
    const ok = sig >= vih, margin = sig - vih;
    const c = ok ? (margin > 0.4 ? '#1b7a4b' : '#8a5d00') : '#b3262d';
    let s = `<text x="${x0}" y="${y - 22}" class="lbl" font-weight="700">${title}</text>`;
    s += `<rect x="${X(0)}" y="${y}" width="${X(vil) - X(0)}" height="26" fill="#e3eae7"/>`;
    s += `<rect x="${X(vil)}" y="${y}" width="${X(vih) - X(vil)}" height="26" fill="#fcf2d6"/>`;
    s += `<rect x="${X(vih)}" y="${y}" width="${X(top) - X(vih)}" height="26" fill="#e8f0f9"/>`;
    s += `<text x="${(X(0) + X(vil)) / 2}" y="${y + 17}" text-anchor="middle" class="lbl-s">LOW</text>`;
    s += `<text x="${(X(vil) + X(vih)) / 2}" y="${y + 17}" text-anchor="middle" class="lbl-s" fill="#6e4d00">${X(vih) - X(vil) > 60 ? 'undefined' : '?'}</text>`;
    s += `<text x="${(X(vih) + X(top)) / 2}" y="${y + 17}" text-anchor="middle" class="lbl-s" fill="#174a88">HIGH</text>`;
    s += `<path d="M${X(sig)},${y - 2} V${y + 30}" stroke="${c}" stroke-width="3"/><path d="M${X(sig) - 6},${y - 12} L${X(sig) + 6},${y - 12} L${X(sig)},${y - 3} z" fill="${c}"/>`;
    const diff = Math.abs(margin).toFixed(2);
    s += `<text x="${x0}" y="${y + 46}" class="lbl-s" fill="${c}">HIGH needs ≥ ${vih.toFixed(2)} V.</text>`;
    s += `<text x="${x0}" y="${y + 62}" class="lbl-s" fill="${c}" font-weight="700">${sigLabel} gives ${sig.toFixed(2)} V: ${ok ? diff + ' V to spare' : diff + ' V short'}.</text>`;
    return { s, ok, margin };
  }
  function update() {
    const mode = segVal(modeSeg), VDD = +vdd.value, VOH = +voh.value;
    $('#lv-vdd-o').textContent = VDD.toFixed(2) + ' V'; $('#lv-voh-o').textContent = VOH.toFixed(2) + ' V';
    let s = '', res, kind, html;
    if (mode === 'direct') {
      const r = row(50, 'WS2812B input (HIGH ≥ 0.7 × supply)', 0.3 * VDD, 0.7 * VDD, VDD, VOH, 'The ESP32');
      s = r.s; res = r;
      s += `<text x="14" y="150" class="lbl-s">Short of the line = relying on luck, not the datasheet.</text>`;
    } else if (mode === 'ahct') {
      const a = row(50, '74AHCT125 input (HIGH ≥ 2.0 V)', 0.8, 2.0, VDD, VOH, 'The ESP32');
      const b = row(165, 'WS2812B input, fed by the shifter', 0.3 * VDD, 0.7 * VDD, VDD, VDD, 'The shifter');
      s = a.s + b.s; res = { ok: a.ok && b.ok, margin: Math.min(a.margin, b.margin) };
    } else {
      const vdd1 = VDD - 0.7;
      const r = row(50, 'First pixel on supply − 0.7 V (diode)', 0.3 * vdd1, 0.7 * vdd1, vdd1, VOH, 'The ESP32');
      s = r.s; res = r;
      s += `<text x="14" y="150" class="lbl-s">The first pixel runs at ${vdd1.toFixed(2)} V, so its threshold drops.</text>`;
      s += `<text x="14" y="166" class="lbl-s">Check its output HIGH against the next pixel's input.</text>`;
    }
    $('#lv-g').innerHTML = s;
    const el = $('#lv-verdict');
    if (!res.ok) verdict(el, 'bad', `<b>Short by ${(-res.margin).toFixed(2)} V.</b> The strip might still happen to work on your desk, but you're below its guaranteed HIGH threshold.`);
    else if (mode === 'diode') verdict(el, 'warn', `<b>First-pixel margin: ${res.margin.toFixed(2)} V.</b> A diode's drop shifts with temperature and current, and lowering the first pixel's supply also lowers its output to the second pixel. Prefer a level shifter.`);
    else if (res.margin < 0.4) verdict(el, 'warn', `<b>Thin margin (${res.margin.toFixed(2)} V).</b> Noise or a slight ground voltage drop can wipe that out.`);
    else if (mode === 'ahct') verdict(el, 'ok', `<b>${res.margin.toFixed(2)} V of margin at the weaker link.</b> The shifter comfortably reads 3.3 V and drives a crisp 5 V signal into the strip.`);
    else verdict(el, 'ok', `<b>${res.margin.toFixed(2)} V of margin.</b> Raise the strip's supply and watch its required HIGH threshold climb too.`);
  }
  initSeg(modeSeg, update); vdd.addEventListener('input', update); voh.addEventListener('input', update); update();
}
