export function buttonGroup(buttons, current) {
  buttons.forEach((button) => button.setAttribute('aria-pressed', String(button === current)));
}

// Also works on plain HTTP and in browsers that block clipboard access.
export function clipboard(button, node, message, read, fallback) {
  let timer,
    ticket = 0;
  const reset = () => {
    ticket++;
    clearTimeout(timer);
    message.textContent = '';
  };
  button.addEventListener('click', async () => {
    reset();
    const token = ticket;
    try {
      await navigator.clipboard.writeText(read());
      if (ticket !== token) return;
      message.textContent = 'Скопировано';
      timer = setTimeout(reset, 2000);
    } catch {
      if (ticket !== token) return;
      const selection = getSelection();
      const range = document.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
      message.textContent = fallback;
      document.addEventListener('selectionchange', function check() {
        if (ticket !== token || selection.isCollapsed) {
          document.removeEventListener('selectionchange', check);
          if (ticket === token) reset();
        }
      });
    }
  });
  return reset;
}
