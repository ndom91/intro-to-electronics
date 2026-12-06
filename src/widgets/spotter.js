import { $, verdict } from '../lib/dom.js';
import { zig, zigH, gnd } from '../lib/svg.js';

export function initSpotter() {
  const JOBS = [['current', 'Limit current'], ['default', 'Set a default (pull-up/down)'], ['divide', 'Divide a voltage'], ['edge', 'Tame a signal edge'], ['drive', 'Drive a transistor'], ['usbc', 'Talk to a USB-C charger']];
  const ITEMS = {
    r1: { d: [zig(230, 50, 130)], lbl: [[242, 94, 'R1 10k']], hit: [212, 54, 64, 74], job: 'default',
      desc: 'R1 · 10 kΩ from the EN pin to 3.3 V',
      e: 'EN is the ESP32\'s enable input. R1 holds it HIGH by default; RESET pulls it LOW. A 1 µF capacitor to ground would give a 10 ms time constant. EN turns on when the voltage crosses its threshold (see RC timing in Chapter 2).',
      h: 'Follow the other end: it goes to 3.3 V. What does that do to EN when nothing else is driving it?' },
    r2: { d: [zig(150, 50, 190)], lbl: [[162, 124, 'R2 10k']], hit: [132, 58, 64, 126], job: 'default',
      desc: 'R2 · 10 kΩ from GPIO0 to 3.3 V (the BOOT button goes from GPIO0 to GND)',
      e: 'GPIO0 is a strapping pin. R2 makes it HIGH at boot, which means "run my program". Hold BOOT (pulls it LOW) during reset and you get flashing mode instead.',
      h: 'A resistor to 3.3 V, and a button to GND, on the same pin. Seen that pattern before?' },
    r3: { d: [zigH(300, 220, 280)], lbl: [[230, 286, 'R3 1k']], hit: [216, 282, 68, 32], job: 'current',
      desc: 'R3 · 1 kΩ between GPIO2 and the status LED',
      e: 'It sets the status LED\'s current: (3.3 − 2.0) ÷ 1 kΩ ≈ 1.3 mA. Plenty for an indicator.',
      h: 'It\'s in series with an LED.' },
    r4: { d: [zigH(150, 575, 635)], lbl: [[578, 134, 'R4 330 Ω']], hit: [571, 118, 72, 46], job: 'edge',
      desc: 'R4 · 330 Ω between the 74AHCT125 output and the strip\'s DIN',
      e: 'It damps ringing on the long data wire. It also limits current into the level shifter\'s output if the line gets shorted, or if it ends up driving an unpowered strip.',
      h: 'It sits in series on a fast data line, right after the chip that drives it.' },
    r5: { d: [zigH(240, 490, 550)], lbl: [[492, 224, 'R5 100 Ω']], hit: [486, 208, 72, 46], job: 'drive',
      desc: 'R5 · 100 Ω between GPIO17 and the MOSFET gate',
      e: 'Gate resistor: it softens the edge on the MOSFET gate and stops the gate wire from ringing. It can be small because a gate draws no steady current.',
      h: 'It\'s in series between a GPIO and a transistor\'s control pin.' },
    r6: { d: [zig(600, 248, 300)], lbl: [[612, 278, 'R6 10k']], hit: [584, 246, 74, 56], job: 'default',
      desc: 'R6 · 10 kΩ from the MOSFET gate to GND',
      e: 'Gate pull-down: it keeps the MOSFET (and the fan) off while GPIO17 floats during boot and flashing.',
      h: 'One end on the gate, the other on GND. What does the gate do when the GPIO isn\'t driving it yet?' },
    r78: { d: [zigH(365, 135, 195), zigH(395, 135, 195)], lbl: [[140, 352, 'R7 5.1k'], [140, 418, 'R8 5.1k']], hit: [130, 340, 72, 84], job: 'usbc',
      desc: 'R7 + R8 · 5.1 kΩ from each USB-C CC pin to GND',
      e: 'Two separate 5.1 kΩ resistors, one per CC pin, tell a USB-C charger "I\'m a device: send 5 V". Without them, a C-to-C charger sends nothing.',
      h: 'They hang off the USB-C connector\'s CC pins. What does a charger need to know before it turns on 5 V?' },
    r910: { d: [zigH(370, 420, 490), zig(410, 370, 425)], lbl: [[438, 358, 'R9 100k'], [422, 404, 'R10 18k']], hit: [396, 346, 100, 84], job: 'divide',
      desc: 'R9 + R10 · 100 kΩ from 12 V, 18 kΩ to GND, the middle goes to GPIO34',
      e: '100 kΩ over 18 kΩ turns 12 V into ≈ 1.8 V (2.2 V at 14.4 V) for the ADC on GPIO34. High values mean it wastes only ~0.1 mA.',
      h: 'Two resistors in series from 12 V to GND, and the point between them goes to an analog input.' },
  };
  const svg = $('#sp-svg'), qEl = $('#sp-q'), jobsEl = $('#sp-jobs'), fb = $('#sp-fb'), chipsEl = $('#sp-chips');
  const CHIP_NAMES = { r1: 'R1', r2: 'R2', r3: 'R3', r4: 'R4', r5: 'R5', r6: 'R6', r78: 'R7+8', r910: 'R9+10' };
  const solved = new Set(); let sel = null;
  const chipBtns = {};
  if (chipsEl) {
    for (const id of Object.keys(ITEMS)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = CHIP_NAMES[id];
      b.addEventListener('click', () => select(id, true));
      chipsEl.appendChild(b);
      chipBtns[id] = b;
    }
  }
  const STATIC = `
    <text x="130" y="40" class="lbl">3.3 V</text><path class="wire" d="M130,50 H245"/>
    <rect x="300" y="100" width="160" height="230" rx="10" fill="#e8f0f9" stroke="#1f5fae"/>
    <text x="380" y="220" text-anchor="middle" class="lbl-b">ESP32</text>
    <text x="308" y="134" class="lbl-s">EN</text><text x="308" y="194" class="lbl-s">GPIO0</text><text x="308" y="304" class="lbl-s">GPIO2</text>
    <text x="452" y="154" text-anchor="end" class="lbl-s">GPIO16</text><text x="452" y="244" text-anchor="end" class="lbl-s">GPIO17</text>
    <text x="410" y="322" text-anchor="middle" class="lbl-s">GPIO34 (ADC)</text>
    <path class="wire" d="M300,130 H230 M300,190 H150 M300,300 H280"/>
    <text x="236" y="147" class="lbl-s">+1 µF cap</text>
    <path class="part" d="M150,190 V204 M150,236 V250"/><circle cx="150" cy="208" r="3" fill="#fff" stroke="#1d2a2f" stroke-width="2"/><circle cx="150" cy="232" r="3" fill="#fff" stroke="#1d2a2f" stroke-width="2"/>
    <path class="part" d="M150,232 L164,210"/><text x="170" y="226" class="lbl-s">BOOT</text>${gnd(150, 250)}
    <path class="part" d="M220,290 L220,310 L198,300 Z M196,290 V310"/><path class="wire" d="M196,300 H170 V312"/>${gnd(170, 312)}
    <text x="146" y="284" class="lbl-s">status LED</text>
    <path class="wire" d="M460,150 H480"/><rect x="480" y="132" width="80" height="36" rx="6" fill="#fff" stroke="#1d2a2f"/><text x="520" y="154" text-anchor="middle" class="lbl-s" style="font-size:11.5px">74AHCT125</text>
    <path class="wire" d="M560,150 H575 M635,150 H650"/><rect x="650" y="130" width="95" height="40" rx="6" fill="#fffbe6" stroke="#b98000"/><text x="697" y="148" text-anchor="middle" class="lbl-s" style="font-size:11.5px">LED strip</text><text x="697" y="162" text-anchor="middle" class="lbl-s" style="font-size:11.5px">DIN</text>
    <path class="wire" d="M460,240 H490 M550,240 H650 M600,240 V248"/><circle cx="600" cy="240" r="3.5" fill="#1d2a2f"/>${gnd(600, 300)}
    <rect x="650" y="220" width="95" height="40" rx="6" fill="#fff" stroke="#1d2a2f"/><text x="697" y="238" text-anchor="middle" class="lbl-s" style="font-size:11.5px">MOSFET gate</text><text x="697" y="252" text-anchor="middle" class="lbl-s" style="font-size:11.5px">(12 V fan)</text>
    <path class="wire" d="M410,330 V370 M410,370 H420 M490,370 H540"/><circle cx="410" cy="370" r="3.5" fill="#1d2a2f"/><text x="546" y="374" class="lbl-s">12 V in</text>${gnd(410, 425)}
    <rect x="40" y="345" width="80" height="66" rx="8" fill="#f6f8f7" stroke="#8b979c"/><text x="48" y="382" class="lbl" font-weight="700" style="font-size:12px">USB-C</text>
    <text x="114" y="369" text-anchor="end" class="lbl-s" style="font-size:11px">CC1</text><text x="114" y="399" text-anchor="end" class="lbl-s" style="font-size:11px">CC2</text>
    <path class="wire" d="M120,365 H135 M120,395 H135 M195,365 H215 M195,395 H215 M215,365 V410"/>${gnd(215, 410)}`;
  function render() {
    let s = STATIC;
    for (const [id, it] of Object.entries(ITEMS)) {
      const done = solved.has(id), on = sel === id, col = done ? '#1b7a4b' : on ? '#174a88' : '#1d2a2f';
      const [hx, hy, hw, hh] = it.hit;
      s += `<g class="sp-item" data-id="${id}" tabindex="0" role="button" aria-pressed="${on}" aria-label="${it.desc}${done ? ', identified' : ''}">`;
      s += `<rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" rx="6" fill="${on ? '#e8f0f9' : done ? '#e7f7ef' : 'transparent'}" stroke="${on ? '#1f5fae' : 'none'}"/>`;
      it.d.forEach(d => { s += `<path class="part" d="${d}" stroke="${col}" stroke-width="${on ? 2.6 : 2}"/>`; });
      it.lbl.forEach(([x, y, t]) => { s += `<text x="${x}" y="${y}" class="lbl-s" font-size="14" fill="${col}" font-weight="${on || done ? 700 : 400}">${t}${done ? ' ✓' : ''}</text>`; });
      s += `</g>`;
    }
    const f = document.activeElement?.closest?.('.sp-item')?.dataset.id;
    svg.innerHTML = s;
    if (f) svg.querySelector(`.sp-item[data-id="${f}"]`)?.focus();
    $('#sp-score').textContent = `${solved.size} / ${Object.keys(ITEMS).length} done`;
    $('#sp-score').classList.toggle('all', solved.size === Object.keys(ITEMS).length);
    for (const [id, b] of Object.entries(chipBtns)) {
      b.setAttribute('aria-pressed', sel === id ? 'true' : 'false');
      b.classList.toggle('done', solved.has(id));
      b.textContent = CHIP_NAMES[id] + (solved.has(id) ? ' ✓' : '');
    }
  }
  function select(id, scrollIntoView = false) {
    sel = id; const it = ITEMS[id]; fb.hidden = true;
    qEl.innerHTML = `<b>${it.desc}.</b> ${solved.has(id) ? 'Already identified.' : 'What\'s its job?'}`;
    if (scrollIntoView) {
      const wrap = svg.parentElement;
      if (wrap && wrap.scrollWidth > wrap.clientWidth) {
        const [hx, , hw] = it.hit;
        const frac = ((hx + hw / 2) - 28) / 732;
        wrap.scrollTo({ left: Math.max(0, frac * wrap.scrollWidth - wrap.clientWidth / 2), behavior: 'smooth' });
      }
    }
    jobsEl.innerHTML = '';
    JOBS.forEach(([k, label]) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = label; if (solved.has(id)) b.disabled = k !== it.job;
      b.addEventListener('click', () => {
        fb.hidden = false;
        if (k === it.job) {
          solved.add(id); verdict(fb, 'ok', `<b>Yes: ${label.toLowerCase()}.</b> ${it.e}`);
          if (solved.size === Object.keys(ITEMS).length) fb.innerHTML += '<br><b>All ten identified.</b> That\'s every resistor job on a typical ESP32 board.';
        } else verdict(fb, 'warn', `<b>Not that one.</b> ${it.h}`);
        render();
      });
      jobsEl.appendChild(b);
    });
    render();
  }
  svg.addEventListener('click', e => { const g = e.target.closest('.sp-item'); if (g) select(g.dataset.id); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('.sp-item'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(g.dataset.id); jobsEl.querySelector('button')?.focus(); } });
  select('r1');
}
