export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Segmented controls: <div class="seg"><button data-v="..." aria-pressed="true">
export const segVal = el => ($('button[aria-pressed=true]', el) || $('button', el)).dataset.v;

export function initSeg(el, cb) {
  $$('button', el).forEach(b => {
    if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false');
    b.type = 'button';
    b.addEventListener('click', () => {
      $$('button', el).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      cb && cb(b.dataset.v);
    });
  });
}

export function setSeg(el, v) {
  $$('button', el).forEach(x => x.setAttribute('aria-pressed', x.dataset.v === String(v) ? 'true' : 'false'));
}

export function verdict(el, kind, html) {
  el.className = 'verdict ' + kind;
  el.innerHTML = html;
}

export const REDUCED =
  typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false;

// Run an animation loop only while `el` is visible.
export function visibleLoop(el, frame) {
  let on = false;
  let id = 0;
  const tick = t => {
    frame(t);
    if (on) id = requestAnimationFrame(tick);
  };
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) {
      on = true;
      id = requestAnimationFrame(tick);
    } else if (!e.isIntersecting) {
      on = false;
      cancelAnimationFrame(id);
    }
  }).observe(el);
}
