import { buttonGroup } from './shared.js';

export function init() {
  const root = document.querySelector('#studio');
  const scenes = JSON.parse(root.querySelector('script').textContent);
  const images = [root.querySelector('img')];
  function image(i) {
    if (!images[i]) {
      const img = new Image(576, 324);
      img.alt = scenes[i].alt;
      img.src = scenes[i].src;
      images[i] = img;
    }
    return images[i];
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        scenes.forEach((_, i) => image(i));
        observer.disconnect();
      }
    },
    { rootMargin: '300px' },
  );
  observer.observe(root);
  const buttons = root.querySelectorAll('[data-scene]');
  buttons.forEach((button, i) =>
    button.addEventListener('click', () => {
      buttonGroup(buttons, button);
      root.querySelector('.art').replaceChildren(image(i));
      root.querySelector('figcaption span').textContent = scenes[i].alt;
    }),
  );
  root.querySelector('.prompts').hidden = false;
}
