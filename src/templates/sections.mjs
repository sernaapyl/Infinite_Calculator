import { esc, json } from './page.mjs';
import { icon } from './icons.mjs';

const list = (items, render) => items.map(render).join('\n');
function features({ product, shots }) {
  const examples = [
    ['percent', '200 + 10%', '220', 'К 200 прибавляем 10% от исходного числа, то есть 20.'],
    [
      'graph',
      'cos(x) = x',
      'x ≈ 0,739085',
      'В радианах найдём приближённый корень. График можно сохранить в PNG.',
    ],
    [
      'cap',
      'Тренажёр',
      'три уровня сложности',
      'Программа выдаёт уравнение, проверяет корни и показывает разбор при ошибке.',
    ],
  ];
  return `<section class="wrap block layout" id="features">
    <div class="side"><h2>Возможности</h2><p>По сборке ${esc(product.overview.version)} для ${esc(product.platform)}</p></div>
    <div class="body">
      ${list(
        examples,
        ([mark, a, b, caption]) => `<div class="feature">
        <span class="feature-icon">${icon(mark)}</span>
        <div><h3><span>${a}</span> ${icon('arrow')} <span>${b}</span></h3><p>${caption}</p></div>
      </div>`,
      )}
      <details class="more">
        <summary>${icon('gallery')}Ещё примеры из приложения ${icon('chevron')}</summary>
        <p>Архивные снимки из обзора ${esc(shots.review)}. Оформление в новой сборке может отличаться.</p>
        <div class="snapshots">${list(
          shots.items,
          ([id, w, h, title, description]) => `<article>
          <button class="shot" hidden aria-haspopup="dialog"><span>${esc(title)}</span>${icon('expand')}</button>
          <h3>${esc(title)}</h3>
          <img loading="lazy" width="${w}" height="${h}" src="assets/media/${esc(id)}.webp" alt="${esc(title)}. ${esc(description)}">
          <p>${esc(description)}</p></article>`,
        )}</div>
      </details>
      <dialog aria-labelledby="shot-title" aria-describedby="shot-description">
        <div><h3 id="shot-title"></h3><button class="square" aria-label="Закрыть снимок" autofocus>${icon('close')}</button></div>
        <p id="shot-description"></p>
        <div class="photo"></div>
      </dialog>
    </div>
  </section>`;
}
function gallery({ themes }) {
  const first = themes[0];
  return `<section class="wrap block" id="themes">
    <div class="section-header">
      <h2>Посмотри, как темы реагируют на клавиши</h2>
      <a class="text-link" href="#studio">${icon('pencil')}Конструктор тем ${icon('down')}</a>
    </div>
    <div class="theme-list" role="group" aria-label="Тема дисплея" hidden>
      ${list(
        themes,
        (t, i) => `<button data-theme="${esc(t.id)}" aria-pressed="${i === 0}">
        <img loading="lazy" width="256" height="80" src="${esc(t.thumb)}" alt="">${esc(t.name)}${icon('check')}</button>`,
      )}
    </div>
    <div class="showcase">
      <div id="screen" data-state="idle">
        <img loading="lazy" width="1440" height="450" src="${esc(first.src)}" alt="${esc(first.name)}. ${esc(first.alt)}">
        <p role="status"></p>
      </div>
      <div class="keypad" hidden><span id="hint">Нажми =, чтобы увидеть реакцию</span>
        <button id="equal" aria-describedby="hint" aria-label="Показать реакцию на знак равенства">=</button>
      </div>
    </div>
    <div class="rewards">${icon('trophy')}<div><h3>Темы за достижения в приложении</h3>
      <p>Янтарный терминал — 20 достижений · Арктика — 33 · Ночной город — 50</p>
    </div></div>
    <script type="application/json">${json(themes)}</script>
  </section>`;
}
function editor({ studio }) {
  const first = studio[0];
  return `<section class="wrap block layout" id="studio">
    <div class="studio-copy">
      <h2>Нарисуй свой фон</h2>
      <p>Опиши сцену парой слов. Программа соберёт её из знакомых объектов, а ты сможешь поправить рисунок кистью и добавить движение. Генератор работает без интернета.</p>
      <div class="prompts" role="group" aria-label="Готовые запросы" hidden>
        ${list(studio, (s, i) => `<button data-scene="${esc(s.id)}" aria-pressed="${i === 0}">${icon('check')}${esc(s.name)} ${icon('arrow')}</button>`)}
      </div>
      <p class="specs">До 8 кадров · 1–12 кадров в секунду · До 32 цветов<br>Обмен рисунками по коду <strong>ICART1</strong></p>
    </div>
    <figure>
      <div class="art"><img loading="lazy" width="576" height="324" src="${esc(first.src)}" alt="${esc(first.alt)}"></div>
      <figcaption>Примеры генератора из приложения<span role="status">${esc(first.alt)}</span></figcaption>
    </figure>
    <script type="application/json">${json(studio)}</script>
  </section>`;
}
function changes({ product }) {
  const plural = (n) =>
    n % 100 >= 11 && n % 100 <= 14
      ? 'изменений'
      : n % 10 === 1
        ? 'изменение'
        : [2, 3, 4].includes(n % 10)
          ? 'изменения'
          : 'изменений';
  return `<section class="wrap block layout" id="updates">
    <div class="side"><h2>Обновления</h2><p>История версий приложения</p></div>
    <div class="body timeline">
      ${list(
        product.releases,
        (r, i) => `<details${i === 0 ? ' open' : ''}>
        <summary>
          <span class="v-number">${esc(r.version)} <span class="state ${esc(r.status)}">${esc(r.statusLabel)}</span></span>
          <span class="release-title">${esc(r.title)}</span>${icon('chevron')}
        </summary>
        <p>${esc(r.summary)}</p>
        ${
          r.changes.length
            ? `<details class="changelog">
          <summary>${r.changes.length === 1 ? '' : 'Все '}${r.changes.length} ${plural(r.changes.length)} ${icon('chevron')}</summary>
          <ol>${list(r.changes, (c) => `<li>${esc(c)}</li>`)}</ol>
        </details>`
            : ''
        }
      </details>`,
      )}
    </div>
  </section>`;
}
function questions({ product: p }) {
  const channel = `<a href="${esc(p.channelUrl)}">Telegram-канале проекта</a>`;
  const direct = p.publicRelease ? ` <a href="${esc(p.action.url)}">${esc(p.action.label)}</a>` : '';
  const qa = [
    [
      'Можно решить свой пример на сайте?',
      `Здесь можно изучить готовые примеры. Свои уравнения вводят в приложении для ${esc(p.platform)}.`,
    ],
    [
      'Где взять программу?',
      `Новости о доступных сборках выходят в ${channel}. ${p.publicRelease ? direct : `Обзор ${esc(p.overview.version)} · ${esc(p.overview.statusLabel)}.`}`,
    ],
    [
      'Что делать, если Windows показывает предупреждение?',
      'Проверь источник файла и сведения о выпуске. Если автор опубликовал контрольную сумму, сравни её с суммой загруженного файла. Если остаются сомнения, отложи запуск и свяжись с автором через канал.',
    ],
    [
      'Есть ли тригонометрические уравнения?',
      `В сборке ${esc(p.overview.version)} есть решения для ряда уравнений с sin, cos и tan. <span class="trig-link" hidden>На примере <a href="#demo" data-example-link="trig">sin(x) = 1/2</a> можно переключить радианы и градусы.</span>`,
    ],
    [
      'Что умеет генератор без интернета?',
      'Он распознаёт знакомые слова на русском и английском и собирает из них сцену. Рисунок можно доработать вручную.',
    ],
    [
      'Какие есть языки и платформы?',
      `Здесь представлена сборка для ${esc(p.platform)}. В приложении доступны русский, английский и французский.`,
    ],
    [
      'Куда отправить замечание?',
      `Открой <a href="${esc(p.channelUrl)}">канал проекта</a> и найди актуальные контакты автора. Для сообщения об ошибке пригодятся версия, пример и ожидаемый результат.`,
    ],
  ];
  return `<section id="faq" class="wrap block layout">
    <h2 class="side">Вопросы</h2>
    <div class="body">${list(qa, ([q, a]) => `<details><summary>${q}<span aria-hidden="true"></span></summary><p>${a}</p></details>`)}</div>
  </section>`;
}
function telegram({ product: p }) {
  return `<section class="wrap" id="telegram">
    <div><h2>Следи за выпусками ${esc(p.product)}</h2>
      <p>В канале выходят новости проекта и объявления о доступных сборках.</p>
      <div class="actions"><a class="btn primary" href="${esc(p.channelUrl)}">${icon('plane')}Открыть Telegram-канал</a>
        <div class="handle"><span>${esc(p.handle)}</span>
        <button class="square" hidden aria-label="Копировать имя канала" title="Копировать имя канала">${icon('copy')}</button>
        <span class="feedback" role="status"></span></div>
      </div>
    </div>
    <svg viewBox="0 0 350 200" fill="none" aria-hidden="true" class="infinity">
      <defs><linearGradient id="loop"><stop stop-color="#54dfff"/><stop offset=".45" stop-color="#5985ff"/><stop offset="1" stop-color="#bc60ff"/></linearGradient>
      <path id="infinity-path" d="M175 100C130 43 103 35 81 35a65 65 0 0 0 0 130C151 165 199 35 269 35a65 65 0 1 1 0 130c-22 0-49-8-94-65Z"/></defs>
      <use href="#infinity-path" stroke="url(#loop)" stroke-width="14"/><use href="#infinity-path" stroke="url(#loop)" stroke-width="22" style="filter:blur(16px);opacity:.6"/>
    </svg>
  </section>`;
}
export function sections(data) {
  return [features, gallery, editor, changes, questions, telegram].map((render) => render(data)).join('\n');
}
