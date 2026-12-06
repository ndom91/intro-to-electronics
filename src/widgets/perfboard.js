import { $, clamp, segVal, initSeg, setSeg } from '../lib/dom.js';

export function initPerfboard() {
  const W = 16, H = 9, P = 22, M = 26, X = c => M + c * P, Y = r => M + r * P;
  const COLS = 'ABCDEFGHIJKLMNOP';
  const U1 = { 1: '1OE (enable, tie to GND)', 2: '1A (data in from ESP32)', 3: '1Y (5 V data out)', 4: '2OE', 5: '2A', 6: '2Y', 7: 'GND', 8: '3Y', 9: '3A', 10: '3OE', 11: '4Y', 12: '4A', 13: '4OE', 14: 'VCC (5 V)' };
  const pins = [];
  const add = (c, r, id, label) => pins.push({ c, r, id, label });
  for (let p = 1; p <= 7; p++) add(2 + p, 6, 'u1-' + p, `U1 pin ${p} · ${U1[p]}`);
  for (let p = 8; p <= 14; p++) add(9 - (p - 8), 3, 'u1-' + p, `U1 pin ${p} · ${U1[p]}`);
  add(1, 3, 'c1-a', 'C1 100 nF · VCC side'); add(1, 6, 'c1-b', 'C1 100 nF · GND side');
  add(5, 8, 'r1-a', 'R1 330 Ω · leg from U1 pin 3'); add(10, 8, 'r1-b', 'R1 330 Ω · leg to J1 DATA');
  add(14, 3, 'j1-1', 'J1 pin 1 · 5 V'); add(14, 4, 'j1-2', 'J1 pin 2 · DATA'); add(14, 5, 'j1-3', 'J1 pin 3 · GND');
  const pinAt = (c, r) => pins.find(p => p.c === c && p.r === r);
  const flipSeg = $('#pb-flip'), viewSeg = $('#pb-view'), wrap = $('#pb-wrap'), ghost = $('#pb-ghost'), status = $('#pb-status');
  function applyView() {
    if (!viewSeg || !wrap) return;
    wrap.dataset.view = segVal(viewSeg);
  }
  const mir = (c, r) => segVal(flipSeg) === 'lr' ? [W - 1 - c, r] : [c, H - 1 - r];
  let hover = null, challenge = null;

  // Component outlines in logical (component-side) coordinates
  function parts(mirror, ghostMode) {
    const T = mirror ? (c, r) => { const [a, b] = mir(c, r); return [X(a), Y(b)]; } : (c, r) => [X(c), Y(r)];
    const box = (c1, r1, c2, r2, pad) => { const [ax, ay] = T(c1, r1), [bx, by] = T(c2, r2); return { x: Math.min(ax, bx) - pad, y: Math.min(ay, by) - pad, w: Math.abs(bx - ax) + 2 * pad, h: Math.abs(by - ay) + 2 * pad }; };
    const st = ghostMode ? 'fill="none" stroke="#1f5fae" stroke-dasharray="4 3" stroke-width="1.5"' : '';
    let s = '';
    const ub = box(3, 3, 9, 6, 6); const ui = { x: ub.x, y: ub.y + 10, w: ub.w, h: ub.h - 20 };
    s += `<rect x="${ui.x}" y="${ui.y}" width="${ui.w}" height="${ui.h}" rx="3" ${ghostMode ? st : 'fill="#3d3846"'}/>`;
    const [nx, ny] = T(2.75, 4.5);
    s += `<circle cx="${nx}" cy="${ny}" r="5" ${ghostMode ? st : 'fill="#e8d6a8"'}/>`;
    const [p1x, p1y] = T(3, 5.5);
    s += `<circle cx="${p1x}" cy="${p1y}" r="2.5" fill="${ghostMode ? '#1f5fae' : '#8b979c'}"/>`;
    const [cx, cy] = T(6, 4.5);
    s += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="11" fill="${ghostMode ? '#174a88' : '#fff'}">U1 74AHCT125</text>`;
    const cb = box(1, 4, 1, 5, 6);
    s += `<rect x="${cb.x}" y="${cb.y}" width="${cb.w}" height="${cb.h}" rx="4" ${ghostMode ? st : 'fill="#c8a24a" stroke="#8a6d2a"'}/>`;
    const [clx, cly] = T(1, 4.5); s += `<text x="${clx + (mirror && segVal(flipSeg) === 'lr' ? -12 : 12)}" y="${cly + 4}" text-anchor="middle" font-size="10" fill="${ghostMode ? '#174a88' : '#55636a'}">C1</text>`;
    const rb = box(6, 8, 9, 8, 6);
    s += `<rect x="${rb.x}" y="${rb.y}" width="${rb.w}" height="${rb.h}" rx="5" ${ghostMode ? st : 'fill="#e9d3a6" stroke="#9c7b45"'}/>`;
    const [rlx, rly] = T(7.5, 8); s += `<text x="${rlx}" y="${rly + 4}" text-anchor="middle" font-size="10" fill="${ghostMode ? '#174a88' : '#55636a'}">R1 330 Ω</text>`;
    const jb = box(14, 3, 14, 5, 9);
    s += `<rect x="${jb.x}" y="${jb.y}" width="${jb.w}" height="${jb.h}" rx="2" ${ghostMode ? st : 'fill="#241f31"'}/>`;
    const [jx, jy] = T(14, 2.2); s += `<text x="${jx}" y="${jy}" text-anchor="middle" font-size="10" fill="${ghostMode ? '#174a88' : '#55636a'}">J1</text>`;
    if (!ghostMode) {
      // leads from body to holes
      [[1, 3, 1, 4], [1, 6, 1, 5], [5, 8, 6, 8], [10, 8, 9, 8]].forEach(([a, b, c, d]) => { const [x1, y1] = T(a, b), [x2, y2] = T(c, d); s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8b979c" stroke-width="2"/>`; });
    }
    return s;
  }
  function render() {
    const flip = segVal(flipSeg);
    [['top', false], ['bot', true]].forEach(([which, mirror]) => {
      const svg = $('#pb-' + which);
      let s = `<rect x="6" y="6" width="370" height="224" rx="8" fill="${mirror ? '#d9c08a' : '#e8d6a8'}" stroke="#c0a466"/>`;
      // edge labels: printed coordinates, mirrored on the solder side
      for (let c = 0; c < W; c++) { const dc = mirror && flip === 'lr' ? W - 1 - c : c; s += `<text x="${X(dc)}" y="17" text-anchor="middle" font-size="10" fill="#5e4716">${COLS[c]}</text>`; }
      for (let r = 0; r < H; r++) { const dr = mirror && flip === 'tb' ? H - 1 - r : r; s += `<text x="13" y="${Y(dr) + 3}" text-anchor="middle" font-size="10" fill="#5e4716">${r + 1}</text>`; }
      for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) {
        const [dc, dr] = mirror ? mir(c, r) : [c, r], pin = pinAt(c, r);
        if (mirror) s += `<circle cx="${X(dc)}" cy="${Y(dr)}" r="7.5" fill="${pin ? '#c7c7c7' : '#d08a3a'}" stroke="${pin ? '#8e8e8e' : 'none'}"/>`;
        s += `<circle cx="${X(dc)}" cy="${Y(dr)}" r="2.6" fill="#3d3846"/>`;
      }
      if (!mirror) s += `<g pointer-events="none">${parts(false, false)}${pins.map(p => `<circle cx="${X(p.c)}" cy="${Y(p.r)}" r="4" fill="#c0bfbc" stroke="#66737a"/>`).join('')}</g>`;
      for (let c = 0; c < W; c++) for (let r = 0; r < H; r++) {
        const [dc, dr] = mirror ? mir(c, r) : [c, r];
        s += `<rect class="pb-hole" data-c="${c}" data-r="${r}" x="${X(dc) - P / 2}" y="${Y(dr) - P / 2}" width="${P}" height="${P}" fill="transparent"/>`;
      }
      if (mirror && ghost.checked) s += `<g pointer-events="none">${parts(true, true)}</g>`;
      if (mirror) s += `<text x="370" y="226" text-anchor="end" font-size="10" fill="#5e4716">grey = soldered lead</text>`;
      s += '<circle class="pb-ring" r="10" fill="none" stroke="var(--signal)" stroke-width="3" visibility="hidden" pointer-events="none"/>';
      svg.innerHTML = s;
    });
    if (hover) drawHighlight(...hover);
  }
  function describe(c, r) {
    const [dc, dr] = mir(c, r), pin = pinAt(c, r);
    const name = COLS[c] + (r + 1);
    return `<b>${pin ? pin.label : 'Empty hole'}</b> · hole ${name}. Component side: column ${c + 1} from the left, row ${r + 1} from the top. Solder side: column <b>${dc + 1}</b> from the left, row <b>${dr + 1}</b> from the top.`;
  }
  function drawHighlight(c, r) {
    const [dc, dr] = mir(c, r);
    const topRing = $('#pb-top .pb-ring'), botRing = $('#pb-bot .pb-ring');
    if (challenge) {
      topRing.setAttribute('visibility', 'hidden');
    } else {
      topRing.setAttribute('cx', X(c));
      topRing.setAttribute('cy', Y(r));
      topRing.setAttribute('visibility', 'visible');
    }
    botRing.setAttribute('cx', X(dc));
    botRing.setAttribute('cy', Y(dr));
    botRing.setAttribute('visibility', 'visible');
  }
  function selectHole(c, r) {
    if (hover?.[0] === c && hover[1] === r) return;
    hover = [c, r];
    drawHighlight(c, r);
    if (!challenge) status.innerHTML = describe(c, r);
  }
  const TARGETS = ['u1-1', 'u1-7', 'u1-14', 'j1-2', 'r1-a', 'c1-b', 'u1-3', 'j1-3'];
  function nextPrompt() {
    if (challenge.i >= challenge.list.length) {
      status.innerHTML = `<b>Done: ${challenge.score} / ${challenge.list.length}.</b> ${challenge.score === challenge.list.length ? 'Perfect. Your brain can mirror now.' : 'Try again, or switch X-ray on to check your mistakes.'}`;
      challenge = null; $('#pb-start').textContent = 'Start challenge';
      if (hover) drawHighlight(...hover);
      return;
    }
    const target = pins.find(p => p.id === challenge.list[challenge.i]);
    status.innerHTML = `<b>Question ${challenge.i + 1} / ${challenge.list.length}:</b> on the <b>solder side</b>, pick <b>${target.label}</b>.`;
  }
  function answer(c, r) {
    if (!challenge) return;
    const pin = pinAt(c, r), want = challenge.list[challenge.i];
    if (pin && pin.id === want) { challenge.score++; challenge.i++; nextPrompt(); status.innerHTML = '<span style="color:#1b7a4b">✓ Correct.</span> ' + status.innerHTML; }
    else { challenge.i++; const prev = pins.find(p => p.id === want); nextPrompt(); status.innerHTML = `<span style="color:#8a1c22">✕ That was ${pin ? pin.label : 'an empty hole'}, not ${prev.label}.</span> ` + status.innerHTML; }
  }
  // Keyboard: arrows move in the direction you see on that board, Enter answers on the solder side
  [['top', false], ['bot', true]].forEach(([which, mirror]) => {
    const board = $('#pb-' + which);
    board.addEventListener('click', e => {
      if (challenge && !mirror) return;
      const hole = e.target.closest('.pb-hole'); if (!hole) return;
      selectHole(+hole.dataset.c, +hole.dataset.r);
      if (mirror) answer(...hover);
    });
    board.addEventListener('pointermove', e => {
      if (challenge && !mirror) return;
      const hole = e.target.closest('.pb-hole');
      if (hole && e.pointerType !== 'touch') selectHole(+hole.dataset.c, +hole.dataset.r);
    });
    board.addEventListener('keydown', e => {
      if (challenge && !mirror) return;
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (d) {
        e.preventDefault();
        const cur = hover || [0, 0];
        let [dc, dr] = mirror ? mir(...cur) : cur;
        dc = clamp(dc + d[0], 0, W - 1); dr = clamp(dr + d[1], 0, H - 1);
        selectHole(...(mirror ? mir(dc, dr) : [dc, dr]));
      } else if ((e.key === 'Enter' || e.key === ' ') && mirror && hover) { e.preventDefault(); answer(...hover); }
    });
  });
  $('#pb-start').addEventListener('click', () => {
    const list = [...TARGETS].sort(() => Math.random() - 0.5).slice(0, 5);
    challenge = { list, i: 0, score: 0 }; ghost.checked = false; $('#pb-start').textContent = 'Restart challenge';
    if (viewSeg && matchMedia('(max-width: 960px)').matches) { setSeg(viewSeg, 'bot'); applyView(); }
    render(); nextPrompt();
  });
  initSeg(flipSeg, () => { render(); if (hover && !challenge) status.innerHTML = describe(...hover); });
  if (viewSeg) initSeg(viewSeg, applyView);
  ghost.addEventListener('change', render);
  applyView();
  render();
}
