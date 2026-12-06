import { $, clamp, segVal, initSeg, verdict, visibleLoop } from '../lib/dom.js';
import { zig, gnd } from '../lib/svg.js';

export function initPullup() {
  const modeSeg = $('#pu-mode'), btn = $('#pu-btn'), g = $('#pu-g'), cv = $('#pu-scope'), ctx = cv.getContext('2d');
  let pressed = false, fl = 0, t = 0, lastT = performance.now(), acc = 0, prevD = 1;
  const N = 320, buf = new Array(N).fill(3.3), dig = new Array(N).fill(1), edges = [];
  const VIH = 2.475, VIL = 0.825;
  function setPressed(v) { pressed = v; btn.setAttribute('aria-pressed', v ? 'true' : 'false'); btn.textContent = v ? 'Pressed: release to let go' : 'Hold to press button'; draw(); }
  btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); setPressed(true); });
  ['pointerup', 'pointercancel', 'blur'].forEach(ev => btn.addEventListener(ev, () => setPressed(false)));
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setPressed(true); } });
  btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') setPressed(false); });
  btn.addEventListener('click', e => e.preventDefault());

  function sw(x, y1, y2, closed, hot) {
    const a = y1 + 14, b = y2 - 14, col = hot ? '#c42b2b' : '#1d2a2f';
    return `<path class="part" d="M${x},${y1} V${a} M${x},${b} V${y2}" stroke="${col}"/>
      <circle cx="${x}" cy="${a}" r="3" fill="#fff" stroke="${col}" stroke-width="2"/><circle cx="${x}" cy="${b}" r="3" fill="#fff" stroke="${col}" stroke-width="2"/>
      <path class="part" stroke="${col}" d="${closed ? `M${x},${b} L${x},${a}` : `M${x},${b} L${x + 16},${a + 2}`}"/>
      <text x="${x - 12}" y="${(a + b) / 2 + 4}" text-anchor="end" class="lbl-s">button</text>`;
  }
  function draw() {
    const mode = segVal(modeSeg), x = 150, ny = 115, hot = mode === 'wire' && pressed;
    const cur = '#cf5a0c';
    let s = `<text x="60" y="24" class="lbl">3.3 V</text><path class="wire" d="M60,30 H${x}"/>`;
    s += `<path class="wire" d="M${x},${ny} H215"/><circle cx="${x}" cy="${ny}" r="3.5" fill="#1d2a2f"/>`;
    s += `<rect x="215" y="${ny - 16}" width="70" height="32" rx="6" fill="#e8f0f9" stroke="#1f5fae"/><text x="250" y="${ny + 5}" text-anchor="middle" class="lbl">GPIO</text>`;
    if (mode === 'pullup') {
      s += `<path class="part" d="${zig(x, 30, ny)}" stroke="${pressed ? cur : '#1d2a2f'}"/><text x="${x + 14}" y="76" class="lbl-s">10 kΩ</text>`;
      s += sw(x, ny, 195, pressed, false) + gnd(x, 195);
    } else if (mode === 'pulldown') {
      s += sw(x, 30, ny, pressed, false);
      s += `<path class="part" d="${zig(x, ny, 195)}" stroke="${pressed ? cur : '#1d2a2f'}"/><text x="${x + 14}" y="160" class="lbl-s">10 kΩ</text>` + gnd(x, 195);
    } else if (mode === 'wire') {
      s += `<path class="part" d="M${x},30 V${ny}" stroke="${hot ? '#c42b2b' : '#1d2a2f'}" stroke-width="${hot ? 3 : 2}"/><text x="${x + 10}" y="76" class="lbl-s">plain wire</text>`;
      s += sw(x, ny, 195, pressed, hot) + gnd(x, 195);
      if (hot) s += `<text x="20" y="215" class="lbl-b" fill="#c42b2b">SHORT CIRCUIT</text>`;
    } else {
      s += `<text x="${x + 10}" y="76" class="lbl-s">(nothing here)</text>`;
      s += sw(x, ny, 195, pressed, false) + gnd(x, 195);
    }
    g.innerHTML = s;
  }
  function sample(mode, dt) {
    t += dt;
    const n = () => (Math.random() - 0.5);
    if (mode === 'none') {
      if (pressed) return Math.abs(n() * 0.03);
      fl = fl * 0.9 + n() * 0.5;
      return clamp(1.65 + 1.3 * Math.sin(t * 2 * Math.PI * 0.8) + fl * 1.6 + n() * 0.2, 0, 3.3);
    }
    if (mode === 'pullup') return pressed ? Math.abs(n() * 0.03) : 3.3 - Math.abs(n() * 0.03);
    if (mode === 'pulldown') return pressed ? 3.3 - Math.abs(n() * 0.03) : Math.abs(n() * 0.03);
    return pressed ? clamp(0.9 + n() * 0.7, 0, 3.3) : 3.3 - Math.abs(n() * 0.03);
  }
  function render() {
    const W = cv.width, H = cv.height, top = 20, bot = H - 60, mode = segVal(modeSeg);
    const y = v => bot - (v / 3.6) * (bot - top);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#efefef'; ctx.lineWidth = 1;
    [0, 1, 2, 3].forEach(v => { ctx.beginPath(); ctx.moveTo(40, y(v)); ctx.lineTo(W, y(v)); ctx.stroke(); });
    ctx.fillStyle = '#66737a'; ctx.font = '20px system-ui'; ctx.textAlign = 'right';
    [0, 1, 2, 3].forEach(v => ctx.fillText(v + 'V', 36, y(v) + 6));
    ctx.setLineDash([8, 6]); ctx.strokeStyle = '#8b979c';
    [VIH, VIL].forEach(v => { ctx.beginPath(); ctx.moveTo(40, y(v)); ctx.lineTo(W, y(v)); ctx.stroke(); });
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(229,165,10,.08)'; ctx.fillRect(40, y(VIH), W - 40, y(VIL) - y(VIH));
    ctx.strokeStyle = mode === 'wire' && pressed ? '#b3262d' : '#1f5fae';
    ctx.lineWidth = 3; ctx.beginPath();
    const dx = (W - 40) / (N - 1);
    buf.forEach((v, i) => { const X = 40 + i * dx; i ? ctx.lineTo(X, y(v)) : ctx.moveTo(X, y(v)); });
    ctx.stroke();
    // digital strip
    const sy = H - 38, sh = 24;
    dig.forEach((d, i) => { ctx.fillStyle = d ? '#1f5fae' : '#e3eae7'; ctx.fillRect(40 + i * dx, sy, dx + 0.6, sh); });
    ctx.fillStyle = '#55636a'; ctx.font = '18px system-ui'; ctx.textAlign = 'right'; ctx.fillText('read', 36, sy + 18);
    // threshold labels last, on a white tab, so the trace never hides them
    ctx.font = '600 18px system-ui'; ctx.textAlign = 'right';
    [[VIH, 'HIGH above'], [VIL, 'LOW below']].forEach(([v, l]) => { const w = ctx.measureText(l).width + 12; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(W - w - 6, y(v) - 22, w, 22); ctx.fillStyle = '#55636a'; ctx.fillText(l, W - 12, y(v) - 6); });
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; acc += dt;
    const mode = segVal(modeSeg);
    while (acc > 1 / 60) {
      acc -= 1 / 60;
      const v = sample(mode, 1 / 60);
      const d = v >= VIH ? 1 : v <= VIL ? 0 : (v > 1.65 ? 1 : 0);
      if (d !== prevD && !pressed && mode === 'none') edges.push(t);
      prevD = d; buf.push(v); buf.shift(); dig.push(d); dig.shift();
    }
    while (edges.length && t - edges[0] > 5) edges.shift();
    const v = buf[N - 1], d = dig[N - 1], undef = v > VIL && v < VIH;
    $('#pu-v').textContent = v.toFixed(2) + ' V';
    $('#pu-d').textContent = (d ? 'HIGH' : 'LOW') + (undef ? ' ?' : '');
    const ri = mode === 'wire' ? (pressed ? 'SHORT' : '0 A') : (mode === 'pullup' || mode === 'pulldown') && pressed ? '330 µA' : mode === 'none' ? 'no resistor' : '0 A';
    $('#pu-i').textContent = ri;
    $('#pu-ph').textContent = mode === 'none' ? Math.floor(edges.length / 2) : '0';
    render();
  }
  function explain() {
    const mode = segVal(modeSeg), el = $('#pu-verdict');
    if (mode === 'none') verdict(el, 'bad', '<b>Floating.</b> Released, the pin is connected to nothing and wanders through the "undefined" band. Your code sees phantom presses. Pressing works only because the button connects it to GND.');
    else if (mode === 'pullup') verdict(el, 'ok', '<b>Pull-up: idle HIGH, pressed LOW</b> ("active low"). The most common setup, and what <code>INPUT_PULLUP</code> does internally. Only 0.33 mA flows while pressed.');
    else if (mode === 'pulldown') verdict(el, 'ok', '<b>Pull-down: idle LOW, pressed HIGH.</b> Same idea, flipped. You\'ll see pull-downs on MOSFET gates so they stay off by default.');
    else verdict(el, 'bad', '<b>Released it\'s fine, but pressing shorts 3.3 V straight to GND.</b> The regulator current-limits, or the board browns out (its voltage sags until the chip resets). That\'s why it\'s a resistor and not a wire.');
  }
  initSeg(modeSeg, () => { draw(); explain(); edges.length = 0; });
  draw(); explain(); frame(performance.now()); visibleLoop($('#w-pull'), frame);
}
