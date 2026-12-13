import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, cpSync, rmSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { resolveProduct } from '../scripts/product.mjs';
import { validateData, validateHTML } from '../scripts/validate.mjs';
import { coordinates } from '../assets/js/graph.js';

const read = (name) => JSON.parse(readFileSync('src/data/' + name + '.json'));
const data = { examples: read('examples'), shots: read('shots'), ...read('themes') };
const product = resolveProduct(read('product'));

test('A04–05 — независимая подстановка, вершина, прямые и границы интервала', () => {
  const [q, s, i] = data.examples;
  const f = (x) => x * x - 5 * x + 6;
  assert.deepEqual(q.plot.points, [
    [2, 0],
    [3, 0],
  ]);
  const [vx, vy] = q.plot.vertex;
  assert.equal(2 * vx - 5, 0);
  assert.equal(vy, f(vx));
  assert.deepEqual(q.answer, ['x₁ = 2', 'x₂ = 3']);
  for (const [x, y] of q.plot.points) {
    assert.equal(f(x), y);
    for (const width of [258, 320, 632]) {
      const transform = coordinates(q.plot.range, width, 232);
      assert.equal(transform.y(f(x)), transform.y(0));
      assert.equal(transform.x(x), (width * (x - 0.5)) / 4);
    }
  }
  const [[x, y]] = s.plot.points;
  assert.equal(x + y, 5);
  assert.equal(x - y, 1);
  assert.equal(s.answer[0], 'x = ' + x + ', y = ' + y);
  assert.deepEqual(i.plot.points, q.plot.points);
  assert.equal(i.answer[0], 'x ∈ [2; 3]');
  for (const a of [1, 2, 2.5, 3, 4]) assert.equal((a - 2) * (a - 3) <= 0, a >= 2 && a <= 3);
});
test('A06–07 — синус, период и дробь', () => {
  for (const n of [-2, 0, 1])
    for (const angle of [30, 150]) {
      assert.ok(Math.abs(Math.sin(((angle + 360 * n) * Math.PI) / 180) - 0.5) < 1e-12);
    }
  assert.equal(1 / 3 + 1 / 6, Number(data.examples[4].alternative.answer[0].replace(',', '.')));
});
test('Отсутствующий кадр и битая ссылка указываются в ошибке', () => {
  const invalid = structuredClone(data);
  invalid.themes[2].reaction = 'assets/media/missing.webp';
  assert.throws(() => validateData(invalid), /sakura reaction.*missing.webp/);
  const invalidHTML = readFileSync('index.html', 'utf8').replace('href="#demo"', 'href="#nowhere"');
  assert.throws(() => validateHTML(invalidHTML, product), /#nowhere/);
});
test('A03 и A14 — пересборка в копии, выпуск и независимый новый обзор', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ic-build-'));
  try {
    for (const folder of ['src/data', 'assets', 'og.png'])
      cpSync(folder, join(dir, folder), { recursive: true });
    const input = read('product');
    const v = '8.3.0';
    const url = input.channelUrl + '/123';
    const build = () => {
      writeFileSync(join(dir, 'src/data/product.json'), JSON.stringify(input));
      execFileSync(process.execPath, [join(process.cwd(), 'scripts/build.mjs')], {
        cwd: dir,
        stdio: 'pipe',
      });
      return readFileSync(join(dir, 'index.html'), 'utf8');
    };
    input.releases = [{ version: v, status: 'published', title: 'Тест' }];
    input.publicRelease = { kind: 'post', version: v, url };
    const first = build();
    assert.match(first, /Открыть выпуск 8\.3\.0 в Telegram/);
    input.releases.unshift({ version: '8.3.1', status: 'preview', title: '<заголовок>' });
    const next = build();
    assert.ok(next.includes('Обзор 8.3.1 · В разработке'));
    assert.ok(next.includes('&lt;заголовок&gt;'));
    assert.ok(next.includes('href="' + url + '" class="btn primary"'));
    assert.ok(next.includes('Открыть выпуск 8.3.0 в Telegram'));
    assert.ok(
      next.indexOf('8.3.1', next.indexOf('id="updates"')) < next.indexOf(v, next.indexOf('id="updates"')),
    );
    input.publicRelease.url = 'http://example.invalid/file.zip';
    const fallback = build();
    assert.ok(!fallback.includes('example.invalid'));
    assert.ok(fallback.includes('href="' + input.channelUrl + '" class="btn primary"'));
    input.publicRelease = { kind: 'file', version: v, url: 'https://example.invalid/full.zip' };
    input.verifiedPackages = [input.publicRelease];
    assert.ok(build().includes('Скачать для Windows · 8.3.0'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
test('Все клиентские модули укладываются в 80 КБ gzip', () => {
  const size = readdirSync('assets/js').reduce(
    (bytes, name) => bytes + gzipSync(readFileSync('assets/js/' + name)).length,
    0,
  );
  assert.ok(size < 80000, 'gzip JS = ' + size);
});
