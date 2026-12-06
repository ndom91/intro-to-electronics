import { $, verdict } from '../lib/dom.js';
import { si, eDown } from '../lib/electronics.js';

export function initBjt() {
  const ic = $('#bj-ic'), b = $('#bj-b'), k = $('#bj-k');
  function update() {
    const Ic = +ic.value / 1000, B = +b.value, K = +k.value, Ib = Ic / B * K, R = (3.3 - 0.7) / Ib, Rs = eDown(R);
    $('#bj-ic-o').textContent = si(Ic, 'A'); $('#bj-b-o').textContent = B; $('#bj-k-o').textContent = '× ' + K;
    $('#bj-ib').textContent = si(Ib, 'A'); $('#bj-r').textContent = si(R, 'Ω'); $('#bj-rs').textContent = si(Rs, 'Ω');
    const el = $('#bj-verdict');
    if (Ib > 0.012) verdict(el, 'bad', `<b>${si(Ib, 'A')} is a lot to ask of a single GPIO pin.</b> Check the pin's drive limit or switch to a logic-level MOSFET.`);
    else if (Ic > 0.3) verdict(el, 'warn', `<b>Check the transistor's current and heat limits.</b> On-state heat is roughly load current × V<sub>CE(sat)</sub>.`);
    else if (K < 2) verdict(el, 'warn', `<b>Right on the edge of the datasheet's minimum gain.</b> Use more overdrive (or follow the datasheet's saturation spec) so the BJT turns fully on.`);
    else verdict(el, 'ok', `<b>Use ${si(Rs, 'Ω')}.</b> Rounding down pushes a little extra base current to make sure it saturates cleanly.`);
  }
  [ic, b, k].forEach(e => e.addEventListener('input', update)); update();
}
