import { readFileSync, writeFileSync } from 'node:fs';
import { resolveProduct } from './product.mjs';
import { validateData, validateHTML } from './validate.mjs';
import { page } from '../src/templates/page.mjs';
import { sections } from '../src/templates/sections.mjs';

const read = (name) => JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'));
const data = {
  product: resolveProduct(read('product')),
  examples: read('examples'),
  shots: read('shots'),
  ...read('themes'),
};
validateData(data);
const html = page({ ...data, sections: sections(data) }).replace(/^ +$/gm, "");
validateHTML(html, data.product);
if (process.argv.includes('--check')) {
  if (readFileSync('index.html', 'utf8') !== html)
    throw Error('Обновите index.html командой npm run build');
} else {
  writeFileSync('index.html', html);
}
console.log('index.html · ' + data.product.overview.version + ' · ' + data.product.action.label);
