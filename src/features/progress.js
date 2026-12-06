import { $, $$, REDUCED, visibleLoop } from '../lib/dom.js';
import { svgEl } from '../lib/svg.js';
import { QUIZZES } from '../data/quizzes.js';

const CHAPTERS = ['basics', 'resistors', 'power', 'transistors', 'perfboard'];
const NEXT = {
  basics: ['#resistors', 'Next chapter'],
  resistors: ['#power', 'Next chapter'],
  power: ['#transistors', 'Next chapter'],
  transistors: ['#perfboard', 'Next chapter'],
  perfboard: ['#cheatsheet', 'Open the cheat sheet'],
};

const store = {
  get() {
    try {
      return JSON.parse(localStorage.getItem('elec-from-1') || '{}');
    } catch {
      return {};
    }
  },
  set(v) {
    try {
      localStorage.setItem('elec-from-1', JSON.stringify(v));
    } catch {}
  },
};

export function initProgress() {
  const done = store.get();

  // Hero circuit: lights up as chapters are passed
  const setHeroComplete = (() => {
    const svg = $('.hero-map svg');
    const path = svgEl('path', { d: 'M90,112 V42 H170 V68 H600 V200 H90 V128', fill: 'none' }, svg);
    const L = path.getTotalLength();
    const N = 24;
    const g = $('#hero-dots');
    const dots = Array.from({ length: N }, () => svgEl('circle', { r: 3.5, fill: '#cf5a0c' }, g));
    let on = false;
    let off = 0;
    let last = performance.now();
    const place = () =>
      dots.forEach((d, i) => {
        const p = path.getPointAtLength((off + (i * L) / N) % L);
        d.setAttribute('cx', p.x);
        d.setAttribute('cy', p.y);
        d.style.display = on ? '' : 'none';
      });
    if (!REDUCED) {
      visibleLoop(svg, t => {
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        if (on) {
          off = (off + 70 * dt) % L;
          place();
        }
      });
    }
    return complete => {
      on = complete;
      place();
      $('#hero-glow').setAttribute('opacity', complete ? 0.9 : 0);
      $('#hero-gate').style.stroke = complete ? '#1f5fae' : '';
      $('#hero-status').innerHTML = complete
        ? '<b>Circuit complete.</b> All five self-checks passed: the MCU switches the MOSFET on and the LED lights. Keep the <a href="#cheatsheet">cheat sheet</a> handy.'
        : "Each part is a chapter. Pass a chapter's self-check and its part turns green. Pass all five and the LED switches on.";
    };
  })();

  function refreshProgress() {
    const n = CHAPTERS.filter(c => done[c]).length;
    $('#progress-n').textContent = n;
    $$('#progress .cells i').forEach((c, i) => c.classList.toggle('on', i < n));
    $('#progress').setAttribute('aria-label', `${n} of 5 self-checks passed`);
    $$('a[data-quiz]').forEach(a => a.classList.toggle('done', !!done[a.dataset.quiz]));
    setHeroComplete(n === CHAPTERS.length);
  }

  // Self-checks: one question at a time, first try counts
  $$('.quiz[data-quiz]').forEach(el => {
    const id = el.dataset.quiz;
    const qs = QUIZZES[id];
    if (!qs) return;
    let i = 0;
    let results = [];
    el.innerHTML = `<div class="quiz-head"><h4>Self-check</h4><span class="quiz-status"></span><span class="quiz-dots" aria-hidden="true">${qs.map(() => '<i></i>').join('')}</span></div><div class="quiz-body"></div>`;
    const body = $('.quiz-body', el);
    const status = $('.quiz-status', el);
    const dots = $$('.quiz-dots i', el);
    const firstTry = () => results.filter(r => r === 'right').length;

    function paint() {
      dots.forEach((d, k) => {
        d.className = results[k] || (k === i && results.length < qs.length ? 'cur' : '');
      });
      status.textContent = done[id] ? 'Passed ✓' : `${qs.length - 1} of ${qs.length} right first try passes`;
      status.classList.toggle('all', !!done[id]);
    }

    function show() {
      const q = qs[i];
      body.innerHTML = `<div class="q"><div class="q-count">Question ${i + 1} of ${qs.length}</div><p class="q-text" tabindex="-1">${q.q}</p><div class="opts"></div><p class="explain" tabindex="-1" aria-live="polite"></p><div class="q-nav" hidden><button class="btn suggested" type="button">${i < qs.length - 1 ? 'Next question' : 'See my result'}</button></div></div>`;
      const opts = $('.opts', body);
      const ex = $('.explain', body);
      const nav = $('.q-nav', body);
      const next = $('button', nav);
      const order = q.o.map((_, idx) => idx);
      for (let k = order.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [order[k], order[j]] = [order[j], order[k]];
      }
      order.forEach(oi => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'opt';
        b.innerHTML = q.o[oi];
        b.addEventListener('click', () => {
          if (b.getAttribute('aria-disabled') === 'true') return;
          if (oi === q.a) {
            const first = results[i] === undefined;
            if (first) results[i] = 'right';
            b.classList.add('right');
            $$('.opt', opts).forEach(x => {
              x.disabled = true;
            });
            ex.innerHTML = (first ? '<b>Yes, first try.</b> ' : '<b>Yes.</b> ') + q.e;
            nav.hidden = false;
            ex.focus();
          } else {
            if (results[i] === undefined) results[i] = 'miss';
            b.classList.add('wrong');
            b.setAttribute('aria-disabled', 'true');
            ex.innerHTML = '<b>Not quite.</b> ' + (q.h || 'Try another option.');
          }
          paint();
        });
        opts.appendChild(b);
      });
      next.addEventListener('click', () => {
        i++;
        i < qs.length ? show() : summary();
        $('.q-text, .quiz-summary', body).focus();
      });
      paint();
    }

    function summary() {
      const right = firstTry();
      const passed = right >= qs.length - 1;
      if (passed && !done[id]) {
        done[id] = true;
        store.set(done);
        refreshProgress();
      }
      const all = CHAPTERS.every(c => done[c]);
      const msg = passed
        ? all
          ? 'Chapter passed, and that was the last one. Scroll to the top: the circuit is complete.'
          : 'Chapter passed. Its part of the circuit at the top is now green.'
        : `You need ${qs.length - 1} to pass. The hints from your misses point at what to reread.`;
      const [href, label] = NEXT[id];
      body.innerHTML = `<div class="quiz-summary" tabindex="-1"><div class="big">${right} of ${qs.length} right first try</div><p>${msg}</p><div class="q-nav"><button class="btn" type="button" data-retry>Retry chapter</button>${passed ? `<a class="btn suggested" href="${href}">${label}</a>` : ''}</div></div>`;
      $('[data-retry]', body).addEventListener('click', () => {
        i = 0;
        results = [];
        show();
        $('.q-text', body).focus();
      });
      paint();
    }

    show();
  });

  refreshProgress();
}
