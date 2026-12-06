import { $, $$, segVal } from '../lib/dom.js';
import { e12Range } from '../lib/electronics.js';

function applySetting(sel, v) {
  const el = $(sel);
  if (!el) return;
  if (el.classList.contains('seg')) {
    const b = $$('button', el).find(x => x.dataset.v === String(v));
    if (b) b.click();
  } else if (el.type === 'checkbox') {
    if (el.checked !== v) {
      el.checked = v;
      el.dispatchEvent(new Event('change'));
    }
  } else if (el.type === 'range') {
    let val = v;
    if (typeof v === 'string' && v[0] === 'R') {
      const [lo, hi] = el.dataset.e12.split(',').map(Number);
      val = e12Range(lo, hi).indexOf(+v.slice(1));
    }
    el.value = val;
    el.dispatchEvent(new Event('input'));
  }
}

export function initControls() {
  $$('.try button').forEach(b =>
    b.addEventListener('click', () => {
      if (b.dataset.try) {
        const cfg = JSON.parse(b.dataset.try);
        Object.entries(cfg).forEach(([k, v]) => {
          if (k !== '@click') applySetting(k, v);
        });
        if (cfg['@click']) $(cfg['@click']).click();
      }
      $$('button', b.parentNode).forEach(x => x.removeAttribute('aria-current'));
      b.classList.add('done');
      b.setAttribute('aria-current', 'true');
    }),
  );

  $$('.widget').forEach(w => {
    const reset = $('[data-reset]', w);
    if (!reset) return;
    const snap = [];
    $$('.seg[id]', w).forEach(sg => snap.push(['#' + sg.id, segVal(sg)]));
    $$('input[id]', w).forEach(inp => snap.push(['#' + inp.id, inp.type === 'checkbox' ? inp.checked : inp.value]));
    reset.addEventListener('click', () => {
      snap.forEach(([k, v]) => {
        const el = $(k);
        if (el.type === 'range') {
          el.value = v;
          el.dispatchEvent(new Event('input'));
        } else {
          applySetting(k, v);
        }
      });
      $$('.try button', w).forEach(b => {
        b.classList.remove('done');
        b.removeAttribute('aria-current');
      });
      w.dispatchEvent(new CustomEvent('widget:reset'));
    });
  });

  // Accessibility glue
  $$('input[type=range]').forEach(inp => {
    const ctl = inp.closest('.ctl');
    if (!ctl) return;
    const name = $('.row > span', ctl);
    const out = $('output', ctl);
    if (name) inp.setAttribute('aria-label', name.textContent.trim());
    const sync = () => {
      if (out) inp.setAttribute('aria-valuetext', out.textContent);
    };
    inp.addEventListener('input', sync);
    if (out) new MutationObserver(sync).observe(out, { childList: true, characterData: true, subtree: true });
    sync();
  });

  $$('.verdict').forEach(v => v.setAttribute('aria-live', 'polite'));

  const scrollers = new ResizeObserver(entries => {
    entries.forEach(({ target }) => {
      if (target.scrollWidth > target.clientWidth) {
        target.tabIndex = 0;
        target.setAttribute('role', 'region');
        target.setAttribute('aria-label', target.dataset.scrollLabel || target.firstElementChild.getAttribute('aria-label'));
      } else {
        target.removeAttribute('tabindex');
        target.removeAttribute('role');
        target.removeAttribute('aria-label');
      }
    });
  });
  $$('.scroll-x, .table-wrap').forEach(wrap => scrollers.observe(wrap));
}
