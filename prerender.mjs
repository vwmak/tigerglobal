/**
 * Bake the dashboard's JavaScript-generated content into static markup.
 *
 * Every competitor datum on this page — the matrix marks, the overlap bars,
 * the table rows, the dossier — is built at load time by the script. Anywhere
 * that script does not run (a preview pane, a locked-down browser, a file
 * opened off a network drive under a restrictive policy) the reader gets
 * headings over empty panels. This step loads the page once in a real
 * browser, lets the script do its work, then saves the resulting DOM.
 *
 * It is safe to run repeatedly: every render function assigns to
 * `innerHTML` on a fixed container id, so when the script runs again in the
 * reader's browser it overwrites the baked markup with identical content
 * rather than appending to it. Interactivity is unaffected.
 *
 * Usage: node prerender.mjs <standalone.html>   (rewritten in place)
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = process.argv[2];
if (!target) {
  console.error('Usage: node prerender.mjs <standalone.html>');
  process.exit(1);
}
const path = resolve(target);
const before = readFileSync(path, 'utf8').length;

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
// 1340px matches the widest layout breakpoint the page is verified at, so the
// baked matrix is laid out for the desktop case. The SVG carries a viewBox,
// so it still scales to any width without the script.
const ctx = await browser.newContext({ viewport: { width: 1340, height: 1000 } });
const page = await ctx.newPage();

const errors = [];
page.on('pageerror', e => errors.push(e.message));

await page.goto('file://' + path, { waitUntil: 'load' });
await page.waitForFunction(
  () => document.querySelectorAll('#tbody tr').length > 0,
  { timeout: 15000 },
);

const counts = await page.evaluate(() => ({
  rows: document.querySelectorAll('#tbody tr').length,
  marks: document.querySelectorAll('#matrix .mark').length,
  bars: document.querySelectorAll('.bar-row').length,
  dossier: document.getElementById('dossier').innerHTML.length,
}));

if (errors.length) {
  console.error('Page errors during prerender:\n  ' + errors.join('\n  '));
  await browser.close();
  process.exit(1);
}

// Hide the tooltip before serialising: it is positioned from the pointer and
// would otherwise be baked in at wherever it last sat.
await page.evaluate(() => {
  const t = document.getElementById('tip');
  if (t) { t.hidden = true; t.removeAttribute('style'); t.innerHTML = ''; }
});

const html = await page.evaluate(() => '<!doctype html>\n' + document.documentElement.outerHTML);
await browser.close();

writeFileSync(path, html, 'utf8');
console.log(
  `prerendered  rows=${counts.rows} marks=${counts.marks} bars=${counts.bars} ` +
  `dossier=${counts.dossier}b   ${before.toLocaleString()} -> ${html.length.toLocaleString()} bytes`,
);
