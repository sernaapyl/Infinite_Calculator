import { parse } from 'parse5';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { posix } from 'node:path';

function file(path, source) {
  if (!/^assets\/[\w/-]+\.[\w]+$/.test(path) || !existsSync(path) || !statSync(path).isFile()) {
    throw Error(source + ' — отсутствует или недопустим ресурс ' + path);
  }
}
export function validateData({ examples, themes, studio, shots }) {
  for (const [name, entries] of Object.entries({ themes, studio, examples })) {
    const ids = new Set();
    for (const item of entries) {
      if (!/^[a-z]+$/.test(item.id) || !item.name || ids.has(item.id))
        throw Error(name + ' — имя или дубликат ' + item.id);
      ids.add(item.id);
      if (name === 'examples') {
        if (!item.answer?.length || !item.steps?.length || !item.formula || !item.spoken) {
          throw Error(name + ' — неполная задача ' + item.id);
        }
      } else {
        if (!item.alt || (name === 'themes' && !item.reactionAlt))
          throw Error(name + ' — нет описания ' + item.id);
        for (const key of name === 'themes' ? ['src', 'thumb', 'reaction'] : ['src']) {
          file(item[key], name + ' ' + item.id + ' ' + key);
        }
      }
    }
  }
  if (examples[0]?.id !== 'quadratic' || !examples.some((q) => q.id === 'trig'))
    throw Error('examples — нужны quadratic и trig');
  for (const [id] of shots.items) file('assets/media/' + id + '.webp', 'shots ' + id);
  file('assets/icons/icon.png', 'Знак проекта');
  const og = readFileSync('og.png');
  if (og.readUInt32BE(16) !== 1200 || og.readUInt32BE(20) !== 630)
    throw Error('og.png — ожидается 1200×630');
}
export function validateHTML(html, product) {
  const document = parse(html, {
    onParseError: (error) => {
      throw Error('index.html, строка ' + error.startLine + ' — ' + error.code);
    },
  });
  const links = [],
    ids = new Set();
  let h1 = 0;
  function walk(node) {
    if (node.tagName === 'h1') h1++;
    const attrs = Object.fromEntries((node.attrs || []).map(({ name, value }) => [name, value]));
    if (attrs.id) {
      if (ids.has(attrs.id)) throw Error('index.html — повторный id ' + attrs.id);
      ids.add(attrs.id);
    }
    if ('src' in attrs) file(attrs.src, node.tagName);
    if ('href' in attrs) {
      if (attrs.href.startsWith('#')) links.push(attrs.href);
      else if (node.tagName === 'a') {
        if (![product.channelUrl, product.action.url].includes(attrs.href))
          throw Error('Чужой адрес ' + attrs.href);
      } else if (attrs.rel !== 'canonical') file(attrs.href, node.tagName);
    }
    for (const field of ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for']) {
      if (attrs[field]) links.push(...attrs[field].split(' ').map((s) => '#' + s));
    }
    node.childNodes?.forEach(walk);
  }
  walk(document);
  if (h1 !== 1) throw Error('Нужен один H1');
  for (const link of [
    ...links,
    '#top',
    '#demo',
    '#features',
    '#themes',
    '#studio',
    '#updates',
    '#faq',
    '#telegram',
  ]) {
    if (!ids.has(link.slice(1))) throw Error('index.html — отсутствует цель ' + link);
  }
  const css = 'assets/css/main.css';
  for (const [, url] of readFileSync(css, 'utf8').matchAll(/url\(([^)]+)\)/g)) {
    file(posix.join(posix.dirname(css), url.replace(/['"]/g, '')), css);
  }
}
