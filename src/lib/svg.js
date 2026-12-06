export const SVGNS = 'http://www.w3.org/2000/svg';

export const PALETTE = {
  ink: '#1d2a2f',
  muted: '#55636a',
  signal: '#1f5fae',
  signalDark: '#174a88',
  current: '#cf5a0c',
  rail: '#c42b2b',
  ok: '#1b7a4b',
  okInk: '#145b38',
  warn: '#b98000',
  warnInk: '#6e4d00',
  bad: '#b3262d',
  badInk: '#8a1c22',
};

export function svgEl(tag, attrs = {}, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export function makeMap(box, xr, yr) {
  return {
    x: v => box.x + ((v - xr[0]) / (xr[1] - xr[0])) * box.w,
    y: v => box.y + box.h - ((v - yr[0]) / (yr[1] - yr[0])) * box.h,
  };
}

export function drawAxes(g, box, xr, yr, xt, yt, xf, yf, xlabel, ylabel) {
  g.innerHTML = '';
  const m = makeMap(box, xr, yr);
  xt.forEach(v => {
    svgEl('line', { x1: m.x(v), x2: m.x(v), y1: box.y, y2: box.y + box.h, class: 'grid' }, g);
    svgEl('text', { x: m.x(v), y: box.y + box.h + 14, 'text-anchor': 'middle', class: 'tick' }, g).textContent = xf(v);
  });
  yt.forEach(v => {
    svgEl('line', { x1: box.x, x2: box.x + box.w, y1: m.y(v), y2: m.y(v), class: 'grid' }, g);
    svgEl('text', { x: box.x - 6, y: m.y(v) + 3.5, 'text-anchor': 'end', class: 'tick' }, g).textContent = yf(v);
  });
  svgEl('rect', { x: box.x, y: box.y, width: box.w, height: box.h, class: 'frame' }, g);
  if (xlabel) {
    svgEl('text', { x: box.x + box.w / 2, y: box.y + box.h + 30, 'text-anchor': 'middle', class: 'axis-label' }, g).textContent = xlabel;
  }
  if (ylabel) {
    svgEl('text', { x: 12, y: box.y + box.h / 2, 'text-anchor': 'middle', class: 'axis-label', transform: `rotate(-90 12 ${box.y + box.h / 2})` }, g).textContent = ylabel;
  }
  return m;
}

export const pathFrom = (m, pts) =>
  pts.map((p, i) => (i ? 'L' : 'M') + m.x(p[0]).toFixed(1) + ',' + m.y(p[1]).toFixed(1)).join('');

export const ticks = (a, b, step) => {
  const out = [];
  for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(6));
  return out;
};

// Vertical resistor zigzag from (x,y1) to (x,y2), used in schematics
export function zig(x, y1, y2) {
  const lead = (y2 - y1 - 48) / 2;
  const s = 8;
  return `M${x},${y1} v${lead} l7,${s / 2} l-14,${s} l14,${s} l-14,${s} l14,${s} l-14,${s} l7,${s / 2} v${lead}`;
}

export function zigH(y, x1, x2) {
  const lead = (x2 - x1 - 48) / 2;
  const s = 8;
  return `M${x1},${y} h${lead} l${s / 2},-7 l${s},14 l${s},-14 l${s},14 l${s},-14 l${s},14 l${s / 2},-7 h${lead}`;
}

export const gnd = (x, y) =>
  `<path class="part" d="M${x},${y} v6 M${x - 11},${y + 6} h22 M${x - 7},${y + 11} h14 M${x - 3},${y + 16} h6"/>`;
