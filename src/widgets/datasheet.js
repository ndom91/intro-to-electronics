import { $, $$ } from '../lib/dom.js';

export function initDatasheet() {
  const X = {
    vds: ['V<sub>DS</sub> 30 V: the voltage limit across the switch', 'The highest voltage the switched side can ever see, <em>including spikes</em>. Remember the flyback chapter: a coil without a diode blows straight past this.', 'Use it: pick ≥ 1.5–2× your supply. For a 12 V load, 30 V is fine. For 24 V, choose a 40–60 V part.'],
    vgs: ['V<sub>GS</sub> ±12 V: the gate limit', 'The gate oxide is microscopically thin. Exceed this and it punctures, permanently.', 'Use it: 3.3 V or 5 V from a GPIO is fine. A 12 V rail sits right at the limit with zero margin, and any spike above it can destroy the gate. Don\'t drive this part from 12 V. Many TO-220 parts allow ±20 V.'],
    id: ['I<sub>D</sub> 5.7 A: a rating under specific conditions', 'The current rating assumes the datasheet\'s mounting and ambient conditions. A small perfboard pad may cool the part much less effectively.', 'Use it as a limit, then estimate junction temperature: ambient + I² × R<sub>DS(on)</sub> × R<sub>θJA</sub>. Check the thermal resistance against your mounting.'],
    pd: ['P<sub>D</sub> 1.0 W: how much heat it can shed', 'Also measured with good copper area around it. With minimal copper, real-world is lower.', 'Use it: stay under about half. If I² × R gives more than ~0.5 W, step up to a bigger package.'],
    rth: ['R<sub>θJA</sub> 125 °C/W: degrees per watt', 'Steady-state temperature rise per watt on the datasheet\'s test board. With minimal copper on perfboard, expect it to run hotter.', 'Example: 0.5 W × 125 °C/W ≈ 63 °C rise. At 25 °C room temperature, that puts the silicon around 88 °C. Leave generous margin below the 150 °C limit.'],
    vth: ['V<sub>GS(th)</sub> 0.65–1.45 V: where it <em>starts</em> to conduct', 'Look at the condition: I<sub>D</sub> = 250 µA. That\'s a quarter of a milliamp. At threshold the part is barely awake, not on.', 'Use it: only as a sanity check. It tells you a floating gate near 1 V could partly turn it on, which is why you add the pull-down.'],
    rds: ['R<sub>DS(on)</sub>: on-resistance at a stated gate voltage', 'If your driver guarantees at least 2.5 V at the gate relative to the source, design around the 2.5 V row (40 mΩ), not the 4.5 V one.', 'At 3 A and 40 mΩ, conduction heat is 9 × 0.04 = 0.36 W at room temperature. Remember R<sub>DS(on)</sub> creeps up as the chip gets warm, so leave margin.'],
    ciss: ['C<sub>iss</sub> 630 pF: the gate is a capacitor', 'To switch, the GPIO has to charge and discharge this. Fine at on/off speeds. It matters at PWM speeds in the tens of kHz and up.', 'Use it: it\'s why a gate resistor slows the edge (RC again), and why fast PWM uses dedicated gate driver chips.'],
    idss: ['I<sub>DSS</sub> 1 µA: leakage when off', 'Even "off", a tiny current flows. Usually irrelevant for LEDs. A very efficient LED can glow faintly at µA levels, but check for a floating gate first.', 'Use it: matters only for battery projects that switch loads off for months.'],
  };
  $$('#ds-table tr.click').forEach(tr => {
    const [symbol, parameter] = tr.cells;
    const header = document.createElement('th'); header.scope = 'row';
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'ds-toggle';
    toggle.setAttribute('aria-label', `${symbol.textContent}: ${parameter.textContent}`);
    toggle.innerHTML = `<span aria-hidden="true">+</span>${symbol.innerHTML}`;
    header.append(toggle); symbol.replaceWith(header);

    const [heading, explanation, example] = X[tr.dataset.k];
    const details = document.createElement('tr'); details.className = 'ds-exp'; details.id = `ds-${tr.dataset.k}`;
    details.hidden = true;
    details.innerHTML = `<td colspan="4"><p><b>${heading}</b></p><p>${explanation}</p><p>${example}</p></td>`;
    tr.after(details);
    toggle.setAttribute('aria-controls', details.id);
    toggle.setAttribute('aria-expanded', 'false');
    tr.addEventListener('click', () => {
      const expanded = details.hidden;
      details.hidden = !expanded;
      tr.classList.toggle('expanded', expanded);
      toggle.setAttribute('aria-expanded', String(expanded));
      toggle.firstElementChild.textContent = expanded ? '−' : '+';
    });
  });
  $('#ds-table tr[data-k="rds"] button').click();
}
