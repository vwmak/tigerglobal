/**
 * Verify the standalone dashboard renders with nothing available to it.
 *
 * The file is read off a mapped drive inside the firm, where the network may
 * be unreachable and scripts may not run. This asserts the page is fully
 * legible under the worst combination of both, and still interactive under
 * the best — so a hardening change cannot silently regress either one.
 *
 * Usage: node verify-standalone.mjs <standalone.html>
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const path = resolve(process.argv[2] ?? 'augustus-competitive-landscape-standalone.html');
const src = readFileSync(path, 'utf8');
const fails = [];

// -- static checks: the file must reference nothing outside itself ----------
const refs = [...src.matchAll(/(?:src|href)\s*=\s*"(https?:\/\/[^"]+)"/gi)]
  .map(m => m[1])
  // Links inside the page's own prose are citations the reader clicks, not
  // resources the browser must fetch to render. Only <link>/<script>/<img> matter.
  .filter(u => {
    const i = src.indexOf(u);
    const tag = src.lastIndexOf('<', i);
    return /^<(link|script|img|iframe)\b/i.test(src.slice(tag, i));
  });
if (refs.length) fails.push(`render-blocking external refs: ${refs.join(', ')}`);
if (!/^<!doctype html>/i.test(src)) fails.push('missing doctype');
if (!/<meta charset/i.test(src)) fails.push('missing charset');

const counts = [];
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

async function check(label, { js, offline, scheme }) {
  const ctx = await browser.newContext({
    javaScriptEnabled: js, colorScheme: scheme, viewport: { width: 1340, height: 1000 },
  });
  if (offline) await ctx.setOffline(true);
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  // Nothing outside the file may be fetched, even if something slipped through.
  await page.route('**://**', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));

  await page.goto('file://' + path, { waitUntil: 'load' });
  await page.waitForTimeout(800);

  const m = await page.evaluate(() => {
    const vis = el => el && el.getBoundingClientRect().height > 0;
    return {
      text: (document.body.innerText || '').trim().length,
      rows: document.querySelectorAll('#tbody tr').length,
      marks: document.querySelectorAll('#matrix .mark').length,
      bars: document.querySelectorAll('.bar-row').length,
      dossier: (document.getElementById('dossier')?.innerText || '').trim().length,
      fit: document.querySelectorAll('#fit-body tr').length,
      h1: document.querySelector('h1')?.textContent.trim() || '',
      matrixVisible: vis(document.getElementById('matrix')),
      font: getComputedStyle(document.body).fontFamily,
      overflow: document.documentElement.scrollWidth > 1340,
    };
  });

  const bad = [];
  // Counts are derived, not hardcoded: a hardcoded 23 silently goes stale the
  // first time a competitor is added, which is exactly the kind of drift this
  // file exists to catch. What must hold is the relationship between them.
  if (m.rows < 20) bad.push(`rows=${m.rows} (want >=20)`);
  if (m.marks !== m.rows + 1) bad.push(`marks=${m.marks}, rows=${m.rows} (want marks = rows + 1 for Augustus)`);
  if (m.bars !== m.rows) bad.push(`bars=${m.bars}, rows=${m.rows} (want equal)`);
  if (m.fit !== m.rows + 1) bad.push(`fit rows=${m.fit}, rows=${m.rows} (want fit = rows + 1 for Augustus)`);
  if (m.dossier < 300) bad.push(`dossier text=${m.dossier} (want >300)`);
  if (m.text < 15000) bad.push(`visible text=${m.text} (want >15000)`);
  counts.push({ label, rows: m.rows, marks: m.marks, bars: m.bars, fit: m.fit });
  if (!m.matrixVisible) bad.push('matrix has no height');
  if (m.overflow) bad.push('horizontal overflow at 1340px');
  if (errs.length) bad.push(`page errors: ${errs.join('; ')}`);
  if (bad.length) fails.push(`[${label}] ${bad.join(', ')}`);

  console.log(
    `${bad.length ? 'FAIL' : 'ok  '} ${label.padEnd(26)} ` +
    `text=${String(m.text).padStart(6)} rows=${String(m.rows).padStart(2)} ` +
    `marks=${String(m.marks).padStart(2)} bars=${String(m.bars).padStart(2)} ` +
    `fit=${String(m.fit).padStart(2)} dossier=${String(m.dossier).padStart(5)}`,
  );
  await ctx.close();
}

// The case the reader actually hits on the mapped drive.
await check('no JS + offline (light)', { js: false, offline: true, scheme: 'light' });
await check('no JS + offline (dark)', { js: false, offline: true, scheme: 'dark' });
// And the case where everything works, which must not have regressed.
await check('JS + offline (light)', { js: true, offline: true, scheme: 'light' });
await check('JS + offline (dark)', { js: true, offline: true, scheme: 'dark' });

await browser.close();

// The no-JS render must be identical to the interactive one, not merely present.
const first = counts[0];
for (const c of counts.slice(1)) {
  for (const k of ['rows', 'marks', 'bars', 'fit']) {
    if (c[k] !== first[k]) {
      fails.push(`[${c.label}] ${k}=${c[k]} but [${first.label}] ${k}=${first[k]} — renders disagree`);
    }
  }
}

if (fails.length) {
  console.error('\n' + fails.length + ' failure(s):\n  ' + fails.join('\n  '));
  process.exit(1);
}
console.log('\nAll checks passed — the file renders with no network and no scripts.');
