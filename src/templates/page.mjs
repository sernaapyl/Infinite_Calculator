import { icon } from './icons.mjs';
import { graph } from '../../assets/js/graph.js';

export function esc(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
export const json = (data) => JSON.stringify(data).replaceAll('<', '\\u003c');
const join = (items, template) => items.map(template).join('\n');
function demo(examples) {
  const q = examples[0];
  return `<section id="demo" class="display" aria-labelledby="demo-title">
    <div class="display-head">
      <h2 id="demo-title">${icon('calc')}<span>Интерактивный пример <small>· готовые задачи</small></span></h2>
      <label class="picker demo-live" for="task"><span>Задача</span>
        <span class="select-wrap"><select id="task" aria-label="Задача">${join(examples, (e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`)}</select>${icon('chevron')}</span>
      </label>
    </div>
    <div class="workpad">
      <div class="problem">
        <div class="math" id="formula" role="math" aria-label="${esc(q.spoken)}">${esc(q.formula)}</div>
        <div id="modes" class="demo-live" role="group" aria-label="Вид решения">
          <button aria-pressed="true">${icon('steps')}<span>Шаги</span></button>
          <button aria-pressed="false">${icon('graph')}<span>График</span></button>
        </div>
      </div>
      <div id="solution">
        <div id="working">
          <ol id="steps">${join(q.steps, ([label, formula]) => `<li><span>${esc(label)}</span><span class="math">${esc(formula)}</span></li>`)}</ol>
          <div id="mini" class="chart">${graph(q, 292, 194, -1, true)}</div>
        </div>
        <div id="plot" hidden><div class="chart"></div><p class="legend"></p></div>
      </div>
      <div class="result">
        <span class="answer-label">${icon('checked')}Ответ</span>
        <div class="math" id="answer">${join(q.answer, (s) => `<span>${esc(s)}</span>`)}</div>
        <button class="square demo-live" id="copy" aria-label="Копировать ответ" title="Копировать ответ">${icon('copy')}</button>
        <span class="feedback" role="status"></span>
      </div>
    </div>
    <div class="sr" id="announcement" aria-live="polite" aria-atomic="true"></div>
    <script id="examples" type="application/json">${json(examples)}</script>
  </section>`;
}
const navigation = [
  ['demo', 'Примеры'],
  ['features', 'Возможности'],
  ['themes', 'Темы'],
  ['updates', 'Обновления'],
  ['faq', 'Вопросы'],
];
export function page({ product: p, examples, sections = '' }) {
  const name = esc(p.product),
    channel = esc(p.channelUrl),
    base = esc(p.siteUrl);
  const title = name + ' — решение уравнений по шагам и графики';
  const description =
    'Разбери уравнение по шагам, найди корни на графике и посмотри живые темы ' +
    name +
    ' для ' +
    esc(p.platform);
  const { action, overview } = p;
  const review = `Обзор ${esc(overview.version)} · ${esc(overview.statusLabel)}`;
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#0B0F1E">
  <meta name="application-name" content="${name}">
  <meta name="application-version" content="${review}">
  <link rel="canonical" href="${base}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="ru_RU">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${base}">
  <meta property="og:image" content="${base}og.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${name}. Парабола пересекает ось x в точках 2 и 3.">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="assets/icons/favicon.png" type="image/png">
  <link rel="stylesheet" href="assets/css/main.css">
  <script type="module" src="assets/js/main.js"></script>
</head>
<body id="top">
<a class="skip" href="#main">К содержанию</a>
<header class="mast">
  <div class="wrap topbar">
    <a href="#top" class="brand"><img alt="" width="40" height="40" src="assets/icons/brand.webp">${name}</a>
    <nav aria-label="Разделы" id="nav">${join(navigation, ([id, title]) => `<a href="#${id}">${title}</a>`)}</nav>
    <a href="${channel}" class="tg">${icon('plane')}<span>Telegram</span></a>
    <a class="fallback-menu" href="#nav">${icon('menu')}Меню</a>
    <button id="menu-toggle" aria-controls="nav" aria-expanded="false">${icon('menu')}${icon('close')}Меню</button>
  </div>
</header>
<main id="main">
  <div class="hero">
    <div class="wrap layout">
      <div class="intro">
        <p class="version">${review}</p>
        <h1>От уравнения<br> до <span>графика</span></h1>
        <p class="lead">${name} показывает, откуда взялись корни и где они находятся на графике</p>
        <div class="actions">
          <a href="${esc(action.url)}" class="btn primary">${icon(action.kind === 'file' ? 'download' : 'plane')}${esc(action.label)}</a>
          <a href="#demo" class="btn secondary">Посмотреть пример ${icon('down')}</a>
          ${p.publicRelease ? `<a href="${channel}">Telegram-канал проекта</a>` : ''}
        </div>
        <p class="platform">${icon('windows')}<span>Для ${esc(p.platform)} · Интерфейс на русском, английском и французском</span></p>
      </div>
      ${demo(examples)}
    </div>
  </div>
  ${sections}
</main>
<footer class="wrap"><a class="brand" href="#top"><img src="assets/icons/brand.webp" width="32" height="32" loading="lazy" alt="">${name}</a><a href="${channel}">Telegram</a><a href="#top">Наверх ${icon('down')}</a></footer>
</body>
</html>
`;
}
