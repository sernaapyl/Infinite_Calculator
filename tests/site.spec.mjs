import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { themes, studio } = JSON.parse(
  readFileSync(new URL('../src/data/themes.json', import.meta.url), 'utf8'),
);
const mode = (page, name) => page.locator('#modes button').filter({ hasText: name });
const answer = (page) => page.locator('#answer');
const plot = (page) => page.locator('#plot');
const task = (page) => page.locator('#task');
const copy = (page) => page.getByRole('button', { name: 'Копировать ответ', exact: true });
const theme = (page, id) => page.locator('#themes button[data-theme="' + id + '"]');

async function imageReady(container, src) {
  const img = container.locator('img[src$="' + src + '"]').first();
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
  return img;
}

async function noOverflow(page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const el = document.documentElement;
        return el.scrollWidth - el.clientWidth;
      }),
    )
    .toBeLessThanOrEqual(1);
}

async function visibleSection(page, id) {
  await expect(page).toHaveURL(new RegExp('/Infinite_Calculator/#' + id + '$'));
  const section = page.locator('#' + id);
  await expect(section).toBeInViewport();
  await expect
    .poll(() =>
      section.evaluate((el) => {
        const header = document.querySelector('header');
        return el.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
      }),
    )
    .toBeGreaterThanOrEqual(-1);
}

test('A01 · Прямой вход и перезагрузка на #themes в подкаталоге Pages', async ({ page }) => {
  await page.goto('./#themes');
  await page.reload();
  await visibleSection(page, 'themes');
  await expect(page.locator('#themes h2')).toBeInViewport();
  await expect(await imageReady(page.locator('#screen'), themes[0].src)).toBeInViewport();
});

test('A02 · Старые якоря, переход назад, сохранение выбранной задачи', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await task(page).selectOption('fractions');
  await page.locator('a[href="#demo"]').filter({ hasText: 'Посмотреть пример' }).click();
  await expect(task(page)).toBeFocused();
  await expect(task(page)).toHaveValue('fractions');
  const sections = ['demo', 'features', 'themes', 'faq', 'telegram'];
  await visibleSection(page, sections[0]);
  for (const id of sections.slice(1)) {
    if (id === 'telegram')
      await page.evaluate(() => {
        location.hash = 'telegram';
      });
    else await page.locator('#nav a[href="#' + id + '"]').click();
    await visibleSection(page, id);
  }
  for (const id of sections.slice(0, -1).reverse()) {
    await page.goBack();
    await visibleSection(page, id);
  }
  await expect(task(page)).toHaveValue('fractions');
});

// Сравниваем координаты нарисованных точек с самой кривой в системе координат SVG.
// Только по подписи к графику нельзя обнаружить смещение маркера после изменения окна.
async function checkParabola(page) {
  const markers = plot(page).locator('g[data-point] circle.marker');
  await expect(markers).toHaveCount(2);
  await expect
    .poll(() =>
      markers.evaluateAll((nodes) => {
        const svg = nodes[0].ownerSVGElement;
        const [a, b] = nodes.map((n) => ({ x: n.cx.baseVal.value, y: n.cy.baseVal.value }));
        if (a.x >= b.x || Math.abs(a.y - b.y) > 0.5) return false;
        if (Math.abs(svg.viewBox.baseVal.width - svg.getBoundingClientRect().width) > 2) return false;
        return [...svg.querySelectorAll('path.curve')].some((line) => {
          const box = line.getBBox();
          if (box.height < 10 || box.width < b.x - a.x) return false;
          let nearA = false,
            nearB = false,
            belowAxis = false;
          const length = line.getTotalLength();
          for (let d = 0; d <= length; d += 1) {
            const p = line.getPointAtLength(d);
            nearA ||= Math.hypot(p.x - a.x, p.y - a.y) < 1.5;
            nearB ||= Math.hypot(p.x - b.x, p.y - b.y) < 1.5;
            belowAxis ||= p.x > a.x && p.x < b.x && p.y > a.y + 1;
            if (nearA && nearB && belowAxis) return true;
          }
          return false;
        });
      }),
    )
    .toBe(true);
}

test('A04 · Число выделяет точку, точка выделяет число, ширина меняется', async ({ page }) => {
  await page.goto('./');
  await expect(task(page)).toHaveValue('quadratic');
  await mode(page, 'График').click();
  await checkParabola(page);
  const buttons = answer(page).locator('button[data-point]');
  await buttons.nth(0).click();
  await expect(buttons.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'false');
  await expect(plot(page)).toContainText(/x\s*=\s*2/);
  await expect(plot(page).locator('.guide')).toHaveCount(1);
  const second = plot(page).locator('g[data-point="1"] circle.marker');
  await second.scrollIntoViewIfNeeded();
  const box = await second.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(buttons.nth(0)).toHaveAttribute('aria-pressed', 'false');
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(plot(page)).toContainText(/x\s*=\s*3/);
  await page.setViewportSize({ width: 360, height: 800 });
  await checkParabola(page);
  await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(plot(page)).toContainText(/x\s*=\s*3/);
  await noOverflow(page);
});

test('A05 · Система и неравенство сбрасывают график и старые подписи', async ({ page }) => {
  await page.goto('./');
  await mode(page, 'График').click();
  await answer(page).locator('button[data-point]').first().click();
  await task(page).focus();
  await task(page).selectOption('system');
  await expect(task(page)).toBeFocused();
  await expect(mode(page, 'Шаги')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#steps')).toContainText(/2x\s*=\s*6/);
  await expect(answer(page)).toContainText(/3.*2/s);
  await mode(page, 'График').click();
  await expect(plot(page).locator('g[data-point] circle.marker')).toHaveCount(1);
  await expect(plot(page).locator('text.point-label')).toHaveText(/\(3;\s*2\)/);
  await answer(page).locator('button[data-point]').click();
  await expect(plot(page)).toContainText(/x\s*=\s*3,?\s*y\s*=\s*2/);
  await task(page).selectOption('inequality');
  await expect(mode(page, 'Шаги')).toHaveAttribute('aria-pressed', 'true');
  await expect(mode(page, 'График')).not.toBeVisible();
  await expect(answer(page)).toContainText(/\[2;\s*3\]/);
  await mode(page, 'Числовая прямая').click();
  await expect(plot(page)).not.toContainText(/y\s*=\s*2/);
  await expect(plot(page).locator('svg').first()).toBeVisible();
  const ends = plot(page).locator('svg circle.marker');
  await expect
    .poll(() =>
      ends.evaluateAll(
        (cs) =>
          cs.filter((c) => !['none', 'transparent', 'rgba(0, 0, 0, 0)'].includes(getComputedStyle(c).fill))
            .length,
      ),
    )
    .toBeGreaterThanOrEqual(2);
});

test('A06 · Из FAQ к sin(x), обе серии, период и единицы меняются вместе', async ({ page }) => {
  await page.goto('./#faq');
  const link = page.locator('#faq a[href="#demo"]');
  await page.locator('#faq details:has(a[href="#demo"]) summary').click();
  await link.click();
  await expect(task(page)).toHaveValue('trig');
  await expect(mode(page, 'RAD')).toHaveAttribute('aria-pressed', 'true');
  for (const [name, first, second, period] of [
    ['RAD', 'π/6', '5π/6', '2πn'],
    ['DEG', '30°', '150°', '360°n'],
    ['RAD', 'π/6', '5π/6', '2πn'],
  ]) {
    const unit = mode(page, name);
    if ((await unit.getAttribute('aria-pressed')) !== 'true') await unit.click();
    await expect(unit).toHaveAttribute('aria-pressed', 'true');
    const steps = (await page.locator('#steps').innerText()).replace(/\s/g, '');
    expect(steps).toContain(first);
    expect(steps).toContain(second);
    const value = (await answer(page).innerText()).replace(/\s/g, '');
    expect(value).toContain(first + '+' + period);
    expect(value).toContain(second + '+' + period);
    expect(value).toContain('n∈ℤ');
    expect(value).not.toContain(name === 'RAD' ? '°' : 'π');
  }
  await mode(page, 'DEG').click();
  await task(page).selectOption('system');
  await task(page).selectOption('trig');
  await expect(mode(page, 'RAD')).toHaveAttribute('aria-pressed', 'true');
});

test('A07 · Десятичный ответ, успешная запись и отказ буфера обмена', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        async writeText(text) {
          if (window.denyCopy) throw new DOMException('Denied', 'NotAllowedError');
          window.copiedText = text;
        },
      },
    });
  });
  await page.goto('./');
  await task(page).selectOption('fractions');
  await expect(mode(page, 'Дробь')).toHaveAttribute('aria-pressed', 'true');
  await mode(page, 'Десятичная').click();
  await expect(answer(page)).toContainText('0,5');
  await copy(page).click();
  await expect.poll(() => page.evaluate(() => window.copiedText)).toBe('0,5');
  const success = page.locator('#demo').getByText('Скопировано', { exact: true });
  await expect(success).toBeVisible();
  await expect(success).not.toBeVisible();
  await page.evaluate(() => {
    window.denyCopy = true;
  });
  await copy(page).click();
  await expect(page.getByText('Скопируйте выделенный ответ')).toBeVisible();
  await expect(answer(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => getSelection().toString().trim())).toContain('0,5');
});

test('A08 · Пять сцен, Enter и пробел, перезапуск и смена во время реакции', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./#themes');
  const screen = page.locator('#screen');
  const equal = page.locator('#equal');
  const history = await page.evaluate(() => window.history.length);
  for (const scene of themes) {
    await theme(page, scene.id).click();
    await expect(theme(page, scene.id)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#themes [data-theme][aria-pressed="true"]')).toHaveCount(1);
    await expect(screen).toHaveAttribute('data-state', 'idle');
    await imageReady(screen, scene.src);
    await equal.focus();
    for (const key of ['Enter', 'Space', 'Enter']) await page.keyboard.press(key);
    await expect(screen).toHaveAttribute('data-state', 'reaction');
    await imageReady(screen, scene.reaction);
    await expect(equal).toBeFocused();
  }
  await theme(page, 'midnight').click();
  await expect(screen).toHaveAttribute('data-state', 'idle');
  await imageReady(screen, themes[0].src);
  await equal.click();
  await expect(screen).toHaveAttribute('data-state', 'reaction');
  await expect(screen).toHaveAttribute('data-state', 'idle');
  await imageReady(screen, themes[0].src);
  expect(await page.evaluate(() => window.history.length)).toBe(history);
});

test('A09 · Три сцены конструктора работают и после отключения сети', async ({
  page,
  context,
  baseURL,
}) => {
  const external = [];
  page.on('request', (req) => {
    if (new URL(req.url()).origin !== new URL(baseURL).origin) external.push(req.url());
  });
  await page.goto('./#studio');
  const panel = page.locator('#studio');
  for (const offline of [false, true]) {
    await context.setOffline(offline);
    for (const scene of studio) {
      const button = panel.locator('button[data-scene="' + scene.id + '"]');
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(panel.locator('button[data-scene][aria-pressed="true"]')).toHaveCount(1);
      const image = await imageReady(panel, scene.src);
      await expect(image).toHaveAttribute('alt', scene.alt);
    }
  }
  expect(external).toEqual([]);
});

async function keyActivate(summary) {
  await summary.focus();
  await summary.press('Enter');
}

test('A10 · Клавиатура, все изменения, несколько ответов, Esc и возврат фокуса', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const menu = page.locator('#menu-toggle');
  await keyActivate(menu);
  const item = page.locator('#nav a[href="#features"]');
  await expect(item).toBeVisible();
  await item.focus();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(item).not.toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => Boolean(document.activeElement.closest('#nav')))).toBe(false);
  await keyActivate(menu);
  await keyActivate(item);
  await expect(item).not.toBeVisible();
  await expect
    .poll(() => page.evaluate(() => Boolean(document.activeElement.closest('#features'))))
    .toBe(true);
  await keyActivate(page.locator('#features details > summary').first());
  const shot = page.locator('#features details button').first();
  await keyActivate(shot);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading').first()).toBeVisible();
  await expect(dialog.locator('img').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(shot).toBeFocused();
  const current = page.locator('#updates details').first();
  await expect(current).toHaveJSProperty('open', true);
  const release = page.locator('#updates details').filter({ hasText: '0.5.9' }).first();
  if (!(await release.evaluate((node) => node.open))) await keyActivate(release.locator('summary').first());
  const changes = release.locator('details').filter({ hasText: 'Все 10 изменений' });
  await keyActivate(changes.locator('summary'));
  await expect(changes.locator('li')).toHaveCount(10);
  await expect(changes.locator('li').last()).toBeVisible();
  const faq = page.locator('#faq details');
  await keyActivate(faq.nth(0).locator('summary'));
  await keyActivate(faq.nth(1).locator('summary'));
  await expect(faq.nth(0)).toHaveJSProperty('open', true);
  await expect(faq.nth(1)).toHaveJSProperty('open', true);
});

async function basicContent(page) {
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('#steps')).toContainText(/25\s*[−-]\s*24\s*=\s*1/);
  await expect(answer(page)).toContainText(/2.*3/s);
  await expect(page.locator('#telegram a[href="https://t.me/InfiniteCalc"]').first()).toBeVisible();
  await expect(page.locator('#updates details').first()).toBeVisible();
  await page.locator('#faq summary').first().click();
  await expect(page.locator('#faq details').first().locator('p')).toBeVisible();
}

test.describe('Без JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('A11 · Разбор, меню, дисплей, журнал и FAQ остаются доступны', async ({ page }) => {
    await page.goto('./');
    await basicContent(page);
    await expect(page.locator('#nav a[href="#themes"]')).toBeVisible();
    await expect(page.locator('#demo button:visible, #demo select:visible, #equal:visible')).toHaveCount(0);
    await page.locator('#screen').scrollIntoViewIfNeeded();
    await expect(page.locator('#screen img')).toHaveAttribute('src', themes[0].src);
    await expect(page.locator('#screen img')).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator(".fallback-menu").click();
    await page.locator("#nav a[href=\"#themes\"]").click();
    await expect(page.locator("#themes h2")).toBeInViewport();
  });
});

test('A11 · Ошибка загрузки модуля галереи не мешает остальным разделам', async ({ page }) => {
  let blocked = false;
  await page.route('**/assets/js/gallery.js*', (route) => {
    blocked = true;
    return route.abort();
  });
  await page.goto('./#themes');
  await basicContent(page);
  await expect.poll(() => blocked).toBe(true);
  await task(page).selectOption('system');
  await mode(page, 'График').click();
  await expect(plot(page)).toBeVisible();
});

test('A11 · При потере изображения можно выбрать другую тему', async ({ page }) => {
  let blocked = false;
  await page.route('**/assets/media/sakura.webp', (route) => {
    blocked = true;
    return route.abort();
  });
  await page.goto('./#themes');
  await theme(page, 'sakura').click();
  await expect.poll(() => blocked).toBe(true);
  await expect(page.locator('#themes')).toContainText(/ветк|лепестк/i);
  await theme(page, 'paris').click();
  await imageReady(page.locator('#screen'), 'assets/media/paris.webp');
  await expect(theme(page, 'paris')).toHaveAttribute('aria-pressed', 'true');
});

test.describe('Сенсорный ввод и уменьшенное движение', () => {
  // При масштабе 200% у окна 780 физических пикселей остаётся 390 CSS px.
  // Проверяем такие размеры области раскладки с удвоенной плотностью.
  test.use({ hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' });

  test('A12 · Ширины 320–1440, длинный ответ, меню, касания, ручной возврат кадра', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('./');
    await expect(task(page)).toBeInViewport();
    await mode(page, 'График').tap();
    await answer(page).locator('button[data-point]').first().tap();
    await expect(plot(page)).toContainText(/x\s*=\s*2/);
    await task(page).selectOption('trig');
    await mode(page, 'DEG').tap();
    await expect(answer(page)).toContainText('150°');
    await page.locator('#faq summary').first().tap();
    const release = page.locator('#updates details').filter({ hasText: '0.5.9' }).first();
    if (!(await release.evaluate((node) => node.open))) await release.locator('summary').first().tap();
    await release.locator('summary').filter({ hasText: 'Все 10 изменений' }).tap();
    for (const width of [320, 360, 390, 768, 1024, 1366, 1440]) {
      await test.step(width + ' CSS px', async () => {
        await page.setViewportSize({ width, height: 844 });
        await noOverflow(page);
        const menu = page.locator('#menu-toggle');
        if (await menu.isVisible()) {
          await menu.tap();
          await expect(page.locator('#nav a[href="#faq"]')).toBeInViewport();
          await noOverflow(page);
          await menu.tap();
        }
        const clipped = await page.locator('a, button, select, summary').evaluateAll((list) =>
          list
            .filter((el) => el.getClientRects().length && el.clientWidth > 0)
            .filter((el) => el.scrollWidth > el.clientWidth + 2)
            .map((el) => el.textContent.trim().slice(0, 50)),
        );
        expect(clipped).toEqual([]);
      });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await theme(page, 'sakura').tap();
    await page.locator('#equal').tap();
    await expect(page.locator('#screen')).toHaveAttribute('data-state', 'reaction');
    await imageReady(page.locator('#screen'), 'assets/media/sakura-reaction.webp');
    await page.locator('#equal').tap();
    await expect(page.locator('#screen')).toHaveAttribute('data-state', 'idle');
    await imageReady(page.locator('#screen'), 'assets/media/sakura.webp');
  });
});

test('A13 · Метаданные, локальные ресурсы, консоль и ссылки', async ({ page, baseURL, request }) => {
  const issues = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(message.text());
  });
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push(response.url());
  });
  page.on('request', (req) => {
    if (!req.url().startsWith(baseURL)) issues.push(req.url());
  });
  await page.goto('./');
  await expect(page).toHaveTitle('Infinite Calculator — решение уравнений по шагам и графики');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('h1')).toHaveCount(1);
  const url = 'https://sernaapyl.github.io/Infinite_Calculator/';
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', url + 'og.png');
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /\S+/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  const preview = await request.get('./og.png');
  expect(preview.ok()).toBe(true);
  const png = await preview.body();
  expect(png.toString('ascii', 1, 4)).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  await expect(page.locator('body')).not.toContainText(
    /Выполнить в любом случае|Пока нет решения тригонометрических/i,
  );
  await expect(
    page.locator('header, .hero, #updates, #faq, #telegram, footer').filter({ hasText: '0.5.4' }),
  ).toHaveCount(0);
  for (const id of ['demo', 'features', 'themes', 'studio', 'updates', 'faq', 'telegram']) {
    await page.locator('#' + id).scrollIntoViewIfNeeded();
  }
  await page.evaluate(async () => {
    const images = [...document.images].filter((img) => img.hasAttribute('src'));
    await Promise.all(
      images.map((img) => {
        img.loading = 'eager';
        return img.decode();
      }),
    );
  });
  expect(issues).toEqual([]);
});

test('Первый экран и область нажатия, выбор темы и примера не перекрыты', async ({ page }) => {
  await page.goto('./');
  await page.locator('#task').waitFor();
  await page.evaluate(() => document.fonts.ready);
  for (const w of [320, 360, 390, 600, 768, 1024, 1231, 1366, 1440]) {
    await page.setViewportSize({ width: w, height: w === 1366 ? 768 : 844 });
    if (w === 1366 || w === 390) await expect(task(page)).toBeInViewport();
    if (w === 1366) await expect(answer(page)).toBeInViewport({ ratio: 1 });
    const clipped = await page.locator('a:not(.skip),button,select,summary').evaluateAll((list) =>
      list.flatMap((el) => {
        const rect = el.getBoundingClientRect();
        if (!rect.width) return [];
        if (rect.width < 43.9 || rect.height < 43.9 || rect.left < 0 || rect.right > innerWidth + 0.5)
          return [el.outerHTML.slice(0, 60)];
        const box = el.closest('#telegram')?.getBoundingClientRect();
        return box && rect.right > box.right ? ['Telegram'] : [];
      }),
    );
    expect(clipped, w + ' px').toEqual([]);
  }
});

test('Копирование обеих серий с единицами и адреса Telegram', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (t) => {
          window.copiedText = t;
        },
      },
    });
  });
  await page.goto('./');
  await task(page).selectOption('trig');
  for (const [unit, term] of [
    ['RAD', 'π/6 + 2πn'],
    ['DEG', '30° + 360°n'],
  ]) {
    await mode(page, unit).click();
    await copy(page).click();
    const text = await page.evaluate(() => window.copiedText);
    expect(text.startsWith(unit)).toBe(true);
    expect(text).toContain(term);
    expect(text).toContain('n ∈ ℤ');
    expect(text.match(/x = /g)).toHaveLength(2);
  }
  await page.locator('#telegram button').click();
  expect(await page.evaluate(() => window.copiedText)).toBe('@InfiniteCalc');
});
