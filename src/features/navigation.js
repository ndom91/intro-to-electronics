import { $, $$ } from '../lib/dom.js';

export function initNavigation() {
  const toc = $('#toc');
  const menuBtn = $('#menu-btn');
  const tocLinks = $$('a', toc);
  const targets = tocLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let ticking = false;

  function spy() {
    ticking = false;
    let current = targets[0];
    for (const t of targets) if (t.getBoundingClientRect().top < 140) current = t;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = targets[targets.length - 1];
    const section = current.closest('section');
    tocLinks.forEach(a => {
      const id = a.getAttribute('href').slice(1);
      a.classList.toggle('active', a.classList.contains('sub') ? id === current.id : section && id === section.id);
      if (id === current.id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }

  addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(spy);
      }
    },
    { passive: true },
  );
  spy();

  const POS_KEY = 'elec-from-1-pos';
  const anchors = $$('main section[id], main h3[id]');
  anchors.forEach(anchor => {
    anchor.tabIndex = -1;
  });
  let saveT;
  addEventListener(
    'scroll',
    () => {
      clearTimeout(saveT);
      saveT = setTimeout(() => {
        let cur = null;
        for (const a of anchors) if (a.getBoundingClientRect().top < 160) cur = a;
        try {
          localStorage.setItem(POS_KEY, cur && scrollY > 600 ? cur.id : '');
        } catch {}
      }, 400);
    },
    { passive: true },
  );

  let saved = '';
  try {
    saved = localStorage.getItem(POS_KEY) || '';
  } catch {}
  const savedEl = saved && document.getElementById(saved);
  if (savedEl && scrollY < 200 && !location.hash) {
    const resume = $('#resume');
    const resumeLink = $('#resume-go');
    const title = (savedEl.matches('section') ? $('h2', savedEl) || savedEl : savedEl).textContent.trim();
    $('#resume-text').textContent = `Pick up where you left off: ${title}`;
    resumeLink.href = `#${savedEl.id}`;
    resume.classList.add('show');
    resumeLink.addEventListener('click', () => resume.classList.remove('show'));
    $('#resume-x').addEventListener('click', () => {
      resume.classList.remove('show');
      $('#main').focus();
    });
  }

  function setMenu(open) {
    toc.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) ($('[aria-current="location"]', toc) || tocLinks[0]).focus();
  }

  menuBtn.addEventListener('click', () => setMenu(!toc.classList.contains('open')));
  tocLinks.forEach(link => link.addEventListener('click', () => setMenu(false)));

  function closeMenuOutside(event) {
    if (toc.classList.contains('open') && !toc.contains(event.target) && !menuBtn.contains(event.target)) {
      setMenu(false);
    }
  }

  document.addEventListener('focusin', closeMenuOutside);
  document.addEventListener('click', closeMenuOutside);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toc.classList.contains('open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  matchMedia('(max-width: 960px)').addEventListener('change', () => setMenu(false));

  const openTargetDetails = () => {
    const el = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    if (el?.matches('details')) el.open = true;
  };
  addEventListener('hashchange', openTargetDetails);
  openTargetDetails();
}
