import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { resolveProduct } from '../scripts/product.mjs';

const product = JSON.parse(readFileSync(new URL('../src/data/product.json', import.meta.url), 'utf8'));
const sample = {
  ...product,
  publicRelease: null,
  verifiedPackages: [],
  releases: [
    { version: '1.0.9', status: 'preview', title: 'Обзор' },
    { version: '1.0.8', status: 'history', title: 'Прошлая версия' },
  ],
};

function publication(kind) {
  const data = structuredClone(sample);
  const version = data.releases[0].version;
  data.releases[0].status = 'published';
  const url = kind === 'post' ? data.channelUrl + '/123' : 'https://builds.example.invalid/app.zip';
  data.publicRelease = { version, kind, url };
  if (kind === 'file') data.verifiedPackages.push({ version, url });
  return data;
}

function expectFallback(data) {
  const messages = [];
  const before = structuredClone(data);
  const result = resolveProduct(data, (text) => messages.push(text));
  assert.deepEqual(data, before);
  assert.equal(result.publicRelease, null);
  assert.deepEqual(result.action, {
    kind: 'channel',
    url: sample.channelUrl,
    label: 'Открыть Telegram-канал',
  });
  assert.ok(result.releases.every((item) => item.status !== 'published'));
  assert.equal(messages.length, 1);
  assert.match(messages[0], /product\.json publicRelease/);
}

test('Журнал приложения сохраняет полный список изменений 0.5.9', () => {
  const result = resolveProduct(product, assert.fail);
  const changes = result.releases.find((item) => item.version === '0.5.9').changes;
  assert.equal(changes.length, 10);
  assert.match(changes[0], /фон/);
  assert.match(changes[9], /Фантазёр/);
});

test('A03 — без публикации открывается канал, обзор остаётся в разработке', () => {
  const result = resolveProduct(sample, assert.fail);
  assert.equal(result.overview.statusLabel, 'В разработке');
  assert.equal(result.handle, '@InfiniteCalc');
  assert.deepEqual(result.action, {
    kind: 'channel',
    url: 'https://t.me/InfiniteCalc',
    label: 'Открыть Telegram-канал',
  });
});

test('A03 — канал, пост и комплект для Windows имеют разные действия', () => {
  for (const [kind, label] of [
    ['post', 'Открыть выпуск 1.0.9 в Telegram'],
    ['file', 'Скачать для Windows · 1.0.9'],
  ]) {
    const data = publication(kind);
    const result = resolveProduct(data, assert.fail);
    assert.equal(result.overview.statusLabel, 'Опубликовано');
    assert.deepEqual(result.action, { kind, label, url: data.publicRelease.url });
  }
});

test('A03 — пропущенные, небезопасные и чужие адреса не попадают в действие', () => {
  for (const url of [
    undefined,
    '',
    null,
    'http://t.me/InfiniteCalc/123',
    'javascript:alert(1)',
    'https://t.me/InfiniteCalc',
    'https://t.me/InfiniteCalcFake/123',
    'https://t.me.evil.invalid/InfiniteCalc/123',
    'https://t.me/InfiniteCalc/123?redirect=1',
    'https://user@t.me/InfiniteCalc/123',
    'https://t.me/InfiniteCalc/../Other/123',
  ]) {
    const data = publication('post');
    data.publicRelease.url = url;
    expectFallback(data);
  }
});

test('A03 — принимается только проверенная пара версии и адреса полного пакета', () => {
  for (const edit of [
    (data) => {
      data.verifiedPackages = [];
    },
    (data) => {
      data.verifiedPackages[0].version = '1.0.8';
    },
    (data) => {
      data.publicRelease.url += '?new';
    },
    (data) => {
      data.verifiedPackages[0].url = data.publicRelease.url = 'https://example.invalid/app.exe';
    },
    (data) => {
      data.verifiedPackages[0].url = data.publicRelease.url = 'http://example.invalid/app.zip';
    },
  ]) {
    const data = publication('file');
    edit(data);
    expectFallback(data);
  }
});

test('A03 — противоречивые данные отключают прямую ссылку с диагностикой', () => {
  for (const edit of [
    (data) => {
      data.publicRelease = null;
    },
    (data) => {
      data.publicRelease.kind = 'unknown';
    },
    (data) => {
      data.publicRelease.version = '9.9.9';
    },
    (data) => {
      data.publicRelease.version = '1.0.8';
    },
    (data) => {
      data.releases[0].status = 'preview';
    },
    (data) => {
      data.releases[0].status = 'unknown';
    },
    (data) => {
      data.releases[1].status = 'published';
    },
  ]) {
    const data = publication('post');
    edit(data);
    expectFallback(data);
  }
});

test('A14 — новый обзор не подменяет адрес и версию подтверждённой сборки', () => {
  const data = publication('file');
  const action = resolveProduct(data, assert.fail).action;
  data.releases.push({ version: '1.0.10', title: 'Следующая версия', status: 'preview' });
  const updated = resolveProduct(data, assert.fail);
  assert.equal(updated.overview.version, '1.0.10');
  assert.equal(updated.overview.statusLabel, 'В разработке');
  assert.deepEqual(updated.action, action);
  assert.equal(updated.releases[1].statusLabel, 'Опубликовано');
});

test('Некорректная запись блокирует сборку с указанием имени поля и версии', () => {
  const data = structuredClone(sample);
  data.releases.push(data.releases[0]);
  assert.throws(() => resolveProduct(data), /releases\[2\].*1\.0\.9.*дубликат/);
  data.releases[2] = { version: '1.x', title: 'Тест' };
  assert.throws(() => resolveProduct(data), /releases\[2\].*1\.x/);
  data.releases[2].version = '1.0.10';
  data.releases[2].changes = [''];
  assert.throws(() => resolveProduct(data), /releases\[2\].*1\.0\.10.*changes/);
  assert.throws(() => resolveProduct({ ...sample, channelUrl: 'http://t.me/InfiniteCalc' }), /channelUrl/);
  assert.throws(() => resolveProduct({ ...sample, siteUrl: 'javascript:alert(1)' }), /siteUrl/);
});
