import { buttonGroup } from './shared.js';

export function init() {
  const root = document.querySelector('#themes');
  const themes = JSON.parse(root.querySelector('script').textContent);
  const buttons = [...root.querySelectorAll('[data-theme]')];
  const screen = root.querySelector('#screen'),
    message = screen.querySelector('p');
  const equal = root.querySelector('#equal'),
    hint = root.querySelector('#hint');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = themes[0],
    timer,
    revision = 0;
  const cache = new Map([[current.src, screen.querySelector('img')]]);
  function load(src) {
    if (cache.has(src)) return cache.get(src);
    const image = new Image(1440, 450);
    image.src = src;
    cache.set(src, image);
    return image;
  }
  function failed(alt) {
    screen.querySelector('img').hidden = true;
    message.textContent = current.name + '. ' + alt;
  }
  const original = cache.get(current.src);
  original.addEventListener('error', () => {
    if (revision === 0) failed(current.alt);
  });
  if (original.complete && !original.naturalWidth) failed(current.alt);
  async function show(reaction) {
    clearTimeout(timer);
    const token = ++revision;
    const src = reaction ? current.reaction : current.src;
    const alt = reaction ? current.reactionAlt : current.alt;
    const img = load(src);
    const previous = screen.querySelector('img');
    const manual = reduced.matches && reaction;
    hint.textContent = manual ? 'Нажми =, чтобы вернуть исходный кадр' : 'Нажми =, чтобы увидеть реакцию';
    equal.setAttribute(
      'aria-label',
      manual ? 'Вернуть исходный кадр' : 'Показать реакцию на знак равенства',
    );
    if (!reaction && previous !== img) previous.hidden = true;
    message.textContent = '';
    try {
      if (!img.complete || !img.naturalWidth) await img.decode();
      if (revision !== token) return;
      img.alt = current.name + '. ' + alt;
      img.hidden = false;
      if (img !== previous) previous.replaceWith(img);
      screen.dataset.state = reaction ? 'reaction' : 'idle';
      if (reaction && !manual) timer = setTimeout(() => show(false), 1050);
    } catch {
      if (revision !== token) return;
      cache.delete(src);
      screen.dataset.state = 'error';
      failed(alt);
    }
  }
  buttons.forEach((button, i) =>
    button.addEventListener('click', () => {
      buttonGroup(buttons, button);
      current = themes[i];
      show(false);
      load(current.reaction);
    }),
  );
  equal.addEventListener('click', () => show(!reduced.matches || screen.dataset.state !== 'reaction'));
  reduced.addEventListener('change', () => show(false));
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries[0].isIntersecting) return;
      for (const scene of themes) {
        load(scene.src);
        load(scene.reaction);
      }
      observer.disconnect();
    },
    { rootMargin: '300px' },
  );
  observer.observe(root);
  root.querySelector('.theme-list').hidden = false;
  root.querySelector('.keypad').hidden = false;
}
