// Regenerate og.png with the same graph geometry and local assets as the page.
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { graph } from '../assets/js/graph.js';
import { esc } from '../src/templates/page.mjs';

const fromDisk = (file, type) => 'data:' + type + ';base64,' + readFileSync(file).toString('base64');
const { product } = JSON.parse(readFileSync('src/data/product.json'));
const [task] = JSON.parse(readFileSync('src/data/examples.json'));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(`<!doctype html><html lang="ru"><meta charset="utf-8"><style>
    @font-face{font-family:M;src:url(${fromDisk('assets/fonts/manrope-latin-wght-normal.woff2', 'font/woff2')})}
    @font-face{font-family:M;src:url(${fromDisk('assets/fonts/manrope-cyrillic-wght-normal.woff2', 'font/woff2')});unicode-range:U+0400-045F}
    body{display:flow-root;height:630px;margin:0;background:#0b0f1e url(${fromDisk('assets/media/wave.webp', 'image/webp')}) center bottom -55px/100% auto no-repeat;color:#e6e8ff;font:800 82px/1.04 M;letter-spacing:-3px}
    main{margin:78px 74px}
    img{display:block;margin-bottom:28px}
    div{margin-top:24px;color:#80e3ff;font-size:31px;letter-spacing:-1px}
    section{position:absolute;top:78px;right:68px;background:#11162b;border:2px solid #455684;border-radius:26px;padding:26px 30px 24px;font:36px/1.5 "DejaVu Sans";letter-spacing:-.6px}
    svg{display:block;overflow:hidden;letter-spacing:0;font:600 20px M;margin-top:20px}
    .axis{stroke:#98a3ce;stroke-width:2;fill:none}
    .gridline{stroke:#303a5f}
    text{fill:#b3c0df}
    .curve{stroke:#74dfff;stroke-width:5;fill:none;filter:drop-shadow(0 0 6px #74dfff99)}
    .halo{fill:#74dfff44}.marker{fill:#11162b;stroke:#74dfff;stroke-width:5}
    .tick:nth-last-of-type(3),.tick:nth-last-of-type(2){fill:#80e3ff;font-weight:800}
  </style><main><img src="${fromDisk('assets/icons/icon.png', 'image/png')}" width="112" height="112" alt="">${esc(product).replace(' ', '<br>')}<div>От уравнения до графика</div></main>
  <section>${esc(task.formula)}${graph(task, 450, 295, -1, true)}</section></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'og.png' });
} finally {
  await browser.close();
}
