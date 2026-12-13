import { buttonGroup, clipboard } from './shared.js';
import { graph } from './graph.js';

export function init() {
  const root = document.querySelector('#demo');
  const find = (selector) => root.querySelector(selector);
  const examples = JSON.parse(find('#examples').textContent);
  const task = find('#task'),
    formula = find('#formula'),
    working = find('#working');
  const modes = [...root.querySelectorAll('#modes button')];
  const plot = find('#plot'),
    canvas = find('#plot .chart'),
    mini = find('#mini');
  const answer = find('#answer'),
    live = find('#announcement');
  let current, variant, selected, values;
  const plain = () => values.join(current.id === 'trig' ? '\n' : ', ');
  const copyText = () => (current.id === 'trig' ? current.modes[variant] + '\n' + plain() : plain());
  const reset = clipboard(
    find('#copy'),
    answer,
    find('.feedback'),
    copyText,
    'Скопируйте выделенный ответ',
  );
  function draw() {
    if (plot.hidden) return;
    const width = canvas.clientWidth;
    canvas.innerHTML = graph(current, width, current.id === 'inequality' ? 146 : 232, selected);
  }
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);
  function highlight(index) {
    selected = index;
    const buttons = [...answer.querySelectorAll('button')];
    buttonGroup(buttons, buttons[index]);
    draw();
    live.textContent = 'Выбрано ' + values[index];
  }
  canvas.addEventListener('click', (event) => {
    const target = event.target.closest('[data-point]');
    if (target) highlight(Number(target.dataset.point));
  });
  function item(tag, text, cls) {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function render(notify = true) {
    reset();
    const { id, plot: chart } = current;
    const view = (variant && current.alternative) || current;
    const expanded = Boolean(variant && chart);
    const canSelect = expanded && id !== 'inequality';
    const labels = current.modes || ['Шаги', 'График'];
    selected = -1;
    values = view.answer;
    root.dataset.example = id;
    formula.textContent = current.formula;
    formula.setAttribute('aria-label', current.spoken);
    buttonGroup(modes, modes[variant]);
    modes.forEach((button, i) => {
      button.querySelector('span').textContent = labels[i];
      button.querySelector('svg').style.display = chart ? '' : 'none';
    });
    working.hidden = expanded;
    plot.hidden = !expanded;
    if (expanded) {
      const legend = chart.legend.map((eq) => item('span', eq, 'math'));
      if (chart.vertex) {
        const numbers = chart.vertex.map((n) => String(n).replace('.', ',').replace('-', '−'));
        legend.push(item('span', 'Вершина (' + numbers.join('; ') + ')'));
      }
      if (id === 'system') legend.push(item('span', 'Пересечение (3; 2)'));
      if (id === 'inequality') legend.push(item('span', chart.description));
      find('.legend').replaceChildren(...legend);
      draw();
    } else {
      canvas.replaceChildren();
      find('.legend').replaceChildren();
      find('#steps').replaceChildren(
        ...(view.steps || current.steps).map(([label, value]) => {
          const li = document.createElement('li');
          li.append(item('span', label), item('span', value, 'math'));
          return li;
        }),
      );
      mini.hidden = !chart || id === 'inequality';
      mini.innerHTML = mini.hidden ? '' : graph(current, 292, 194, -1, true);
    }
    answer.replaceChildren(
      ...values.map((value, i) => {
        const element = item(canSelect ? 'button' : 'span', value);
        if (canSelect) {
          element.dataset.point = i;
          element.setAttribute('aria-pressed', 'false');
          element.addEventListener('click', () => highlight(i));
        }
        return element;
      }),
    );
    if (notify) {
      live.textContent = 'Ответ. ' + plain();
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        find('#solution').animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 200 });
      }
    }
  }
  function choose(notify) {
    current = examples.find((e) => e.id === task.value) || examples[0];
    variant = 0;
    render(notify);
  }
  task.addEventListener('change', () => choose(true));
  modes.forEach((button, i) =>
    button.addEventListener('click', () => {
      if (variant === i) return;
      variant = i;
      render();
    }),
  );
  document.querySelectorAll('[data-example-link]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      task.value = link.dataset.exampleLink;
      choose(true);
    });
  });
  choose(false);
  document.querySelector('.trig-link').hidden = false;
  root.classList.add('ready');
}
