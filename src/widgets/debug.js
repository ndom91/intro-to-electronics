import { $, $$, initSeg, verdict } from '../lib/dom.js';

export function initDebug() {
  const CASES = [
    {
      sym: '<b>Symptom:</b> You just finished soldering your perfboard (ESP32 is still unplugged). You\'re about to power it up for the first time.',
      tests: [
        { label: 'Continuity check: 5 V rail ↔ GND (power off)', mode: 'CONTINUITY · POWER OFF', lcd: 'BEEP · 0.4 Ω', note: 'Continuous beep (0.4 Ω) between 5 V and GND! That\'s a dead short, not a charging capacitor.' },
        { label: 'Plug in ESP32 and connect 5 V 10 A PSU', mode: 'BENCH ALERT', lcd: 'SMOKE!', note: 'Never power up an untested board from a high-current supply: a short cooks traces before you can unplug it.' },
        { label: 'Measure resistance across the 330 Ω data resistor', mode: 'RESISTANCE · Ω', lcd: '329 Ω', note: 'Reads 329 Ω, right on spec. The data resistor isn\'t the issue.' },
      ],
      fixes: [
        { label: 'Inspect under a light & clear the 5 V–GND solder bridge', ok: true, e: 'Checking continuity unpowered caught a tiny solder bridge between neighbouring 5 V and GND pads before it ever touched power or your ESP32.' },
        { label: 'Swap the 100 nF decoupling cap', ok: false, h: 'A brief beep can be a cap charging, but a steady 0.4 Ω beep means metal is bridging the rails.' },
        { label: 'Reflash WLED onto the ESP32', ok: false, h: 'The ESP32 isn\'t even plugged in yet. Check the board hardware first.' },
      ],
    },
    {
      sym: '<b>Symptom:</b> ESP32 boots, connects to Wi-Fi, and WLED is on solid white. The 5 V LED strip stays completely dark.',
      tests: [
        { label: 'Measure 5 V at 74AHCT125 pin 14 (VCC) to pin 7 (GND)', mode: 'DC VOLTS', lcd: '5.01 V', note: 'Solid 5.01 V right at the shifter\'s own power pins.' },
        { label: 'Measure 74AHCT125 pin 1 (1/OE) to GND', mode: 'DC VOLTS', lcd: '2.14 V ?', note: 'Floating in the undefined band! 1/OE is active-low: if it isn\'t tied to GND, the output stays disabled (high-impedance).' },
        { label: 'Measure ESP32 GPIO16 (data into 1A) on DC volts', mode: 'DC VOLTS', lcd: '1.38 V', note: 'Averaged busy data signal (~1–2 V on a DC meter). The ESP32 is transmitting normally.' },
      ],
      fixes: [
        { label: 'Tie 74AHCT125 pin 1 (1/OE) to GND', ok: true, e: 'Active-low /OE must sit at GND to enable the channel. Floating around 2.1 V kept the 74AHCT125 output turned off even though the ESP32 was sending data.' },
        { label: 'Raise the PSU from 5 V to 5.5 V', ok: false, h: 'The power pins already read a solid 5.01 V. Look at the shifter\'s control pin instead.' },
        { label: 'Remove the 330 Ω data resistor', ok: false, h: 'A 330 Ω series resistor won\'t blank the entire strip. Check why the shifter\'s output isn\'t enabled.' },
      ],
    },
    {
      sym: '<b>Symptom:</b> ESP32 is powered via USB; the LED strip runs from a separate 5 V bench supply. The data wire is connected, but the strip flickers random rainbow colours.',
      tests: [
        { label: 'Measure 5 V across the strip\'s own +5 V and GND pads', mode: 'DC VOLTS', lcd: '4.94 V', note: 'Strip power looks clean at 4.94 V.' },
        { label: 'Power off: continuity between ESP32 GND and Strip GND', mode: 'CONTINUITY · POWER OFF', lcd: 'OL (open)', note: 'Open circuit! There is no ground wire connecting the ESP32\'s USB ground to the strip\'s 5 V PSU ground.' },
        { label: 'Measure voltage on DIN relative to Strip GND', mode: 'DC VOLTS', lcd: '3.90 V ?', note: 'Unusually high and drifting: without a shared ground reference, the strip sees a shifted, garbled signal.' },
      ],
      fixes: [
        { label: 'Connect ESP32 GND directly to the strip PSU GND', ok: true, e: 'Voltage is always between two points (Rule 1). Without a shared ground wire, the strip has no reference for the ESP32\'s data pulses and misreads bits as wild colours.' },
        { label: 'Enable WLED\'s brightness limiter', ok: false, h: 'The strip voltage is already 4.94 V, so it\'s not a power sag. Check the ground reference between the two boards.' },
        { label: 'Replace the LED strip', ok: false, h: 'The strip is healthy; look at the continuity check between the two grounds.' },
      ],
    },
  ];
  const caseSeg = $('#dbg-case'), testsEl = $('#dbg-tests'), fixesEl = $('#dbg-fixes'), logEl = $('#dbg-log'), fb = $('#dbg-verdict');
  const solved = new Set(); let cur = 0, logs = [[], [], []];
  function renderLog() {
    const entries = logs[cur];
    logEl.innerHTML = entries.length
      ? entries.map(e => `<div class="dbg-entry"><b>${e.lcd}</b> · ${e.note}</div>`).join('')
      : '<div class="small muted">Run a check on the left to record a reading.</div>';
  }
  function load(idx) {
    cur = idx; const C = CASES[cur];
    $('#dbg-sym').innerHTML = C.sym;
    $('#dbg-mode').textContent = 'MULTIMETER · READY'; $('#dbg-lcd').textContent = '– – –';
    fb.hidden = !solved.has(cur);
    if (solved.has(cur)) verdict(fb, 'ok', `<b>Board ${cur + 1} fixed.</b> ${C.fixes.find(f => f.ok).e}`);
    testsEl.innerHTML = '';
    C.tests.forEach(t => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t.label;
      b.addEventListener('click', () => {
        $('#dbg-mode').textContent = t.mode; $('#dbg-lcd').textContent = t.lcd;
        if (!logs[cur].some(x => x.label === t.label)) logs[cur].push(t);
        renderLog();
      });
      testsEl.appendChild(b);
    });
    fixesEl.innerHTML = '';
    C.fixes.forEach(f => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = f.label;
      if (solved.has(cur)) b.disabled = !f.ok;
      b.addEventListener('click', () => {
        fb.hidden = false;
        if (f.ok) {
          solved.add(cur);
          $$('button', caseSeg)[cur].textContent = `Board ${cur + 1} ✓`;
          $('#dbg-score').textContent = `${solved.size} / ${CASES.length} fixed`;
          $('#dbg-score').classList.toggle('all', solved.size === CASES.length);
          verdict(fb, 'ok', `<b>Fixed!</b> ${f.e}${solved.size === CASES.length ? '<br><b>All three boards diagnosed.</b> You\'re ready for the bench.' : ''}`);
          $$('button', fixesEl).forEach(x => { if (x !== b) x.disabled = true; });
        } else {
          verdict(fb, 'warn', `<b>Not that one.</b> ${f.h}`);
        }
      });
      fixesEl.appendChild(b);
    });
    renderLog();
  }
  initSeg(caseSeg, v => load(+v));
  load(0);
}
