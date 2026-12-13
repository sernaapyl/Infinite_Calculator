export function init() {
  const header = document.querySelector('.mast');
  const toggle = document.querySelector('#menu-toggle');
  const nav = document.querySelector('#nav');
  const open = () => toggle.getAttribute('aria-expanded') === 'true';
  const close = () => toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    if (open()) close();
    else {
      toggle.setAttribute('aria-expanded', 'true');
      nav.querySelector('a').focus({ preventScroll: true });
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open()) {
      close();
      toggle.focus();
    }
  });
  function outside(event) {
    if (open() && !nav.contains(event.target) && !toggle.contains(event.target)) close();
  }
  document.addEventListener('click', outside);
  document.addEventListener('focusin', outside);
  matchMedia('(max-width: 1023px)').addEventListener('change', close);
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      close();
      // Let the browser handle hash navigation and history before restoring focus.
      const target = document.getElementById(link.hash.slice(1));
      const focusDestination = () => {
        if (target?.id === 'demo' && target.classList.contains('ready')) {
          target.querySelector('select').focus({ preventScroll: true });
        } else if (target) {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
        }
      };
      if (location.hash === link.hash) setTimeout(focusDestination, 0);
      else window.addEventListener('hashchange', focusDestination, { once: true });
    });
  });
  // Firefox can keep the old scroll offset when traversing two same-page hashes.
  const targets = new Map(
    [...document.querySelectorAll('main,main section[id],body')].map((el) => ['#' + el.id, el]),
  );
  window.addEventListener('popstate', () => {
    const hash = location.hash,
      section = targets.get(hash);
    if (!section) return;
    // Wait until session history has restored the saved position.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (location.hash !== hash) return;
        const top = section.getBoundingClientRect().top;
        if (top < header.offsetHeight || top > innerHeight - 60) section.scrollIntoView();
      }),
    );
  });
  header.classList.add('ready');
  if (location.hash === '#nav' && toggle.offsetWidth) toggle.click();
}
