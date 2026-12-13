import { clipboard } from './shared.js';

export function init() {
  const handle = document.querySelector('.handle');
  const copy = handle.querySelector('button'),
    text = handle.querySelector('span');
  clipboard(
    copy,
    text,
    handle.querySelector('.feedback'),
    () => text.textContent,
    'Скопируйте выделенное имя',
  );
  copy.hidden = false;
  const dialog = document.querySelector('dialog');
  if (!dialog.showModal) return;
  let previous;
  dialog.addEventListener('close', () => previous?.focus({ preventScroll: true }));
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  document.querySelectorAll('.shot').forEach((button) => {
    const article = button.closest('article');
    button.addEventListener('click', () => {
      previous = button;
      const photo = article.querySelector('img').cloneNode();
      photo.loading = 'eager';
      dialog.querySelector('.photo').replaceChildren(photo);
      dialog.querySelector('h3').textContent = button.textContent;
      dialog.querySelector('p').textContent = article.querySelector('p').textContent;
      dialog.showModal();
      dialog.scrollTop = 0;
    });
    button.hidden = false;
    article.querySelector('h3').hidden = true;
    article.querySelector('img').hidden = false;
    article.classList.add('enhanced');
  });
}
