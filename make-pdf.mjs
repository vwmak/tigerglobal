/**
 * Render the dashboard to a PDF that carries every competitor's dossier.
 *
 * This is the fallback for readers whose environment will not render the HTML
 * at all. A naive print would capture only the one dossier that happens to be
 * open, losing twenty-two of them, so this walks the table, opens each
 * competitor in turn, collects its dossier, and stacks all of them into the
 * printed document. The interactive filters are dropped, since they mean
 * nothing on paper.
 *
 * Usage: node make-pdf.mjs <standalone.html> <out.pdf>
 */
import { chromium } from 'playwright';
import { resolve } from 'node:path';
import { statSync } from 'node:fs';

const src = resolve(process.argv[2] ?? 'augustus-competitive-landscape-standalone.html');
const out = resolve(process.argv[3] ?? 'augustus-competitive-landscape.pdf');

const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
// Printing uses the light theme regardless of the reader's OS setting: a dark
// page would print as a wall of ink.
const ctx = await browser.newContext({ colorScheme: 'light', viewport: { width: 1340, height: 1000 } });
const page = await ctx.newPage();
await page.goto('file://' + src, { waitUntil: 'load' });
await page.waitForFunction(() => document.querySelectorAll('#tbody tr').length > 0);

// Walk every row, letting the page's own click handler build each dossier.
const ids = await page.$$eval('#tbody tr', rows => rows.map(r => r.dataset.id));
const dossiers = [];
for (const id of ids) {
  await page.click(`#tbody tr[data-id="${id}"]`);
  await page.waitForTimeout(60);
  dossiers.push(await page.$eval('#dossier', el => el.innerHTML));
}
console.log(`collected ${dossiers.length} dossiers`);

await page.evaluate((list) => {
  // Stack every dossier where the single live one sat.
  const d = document.getElementById('dossier');
  d.innerHTML = list.map(h => `<section class="pdf-dossier">${h}</section>`).join('');

  // The filter chips and the sort affordances are dead weight on paper.
  document.querySelectorAll('.chip').forEach(c => c.closest('.chips, .chip-row')?.remove?.());
  document.querySelectorAll('.chip').forEach(c => c.remove());
  document.getElementById('tip')?.remove();

  const s = document.createElement('style');
  s.textContent = `
    @page { size: 1180px 1620px; margin: 28px; }
    html, body { background: #fff !important; }
    /* On screen the matrix and the open dossier sit side by side. In print
       there are twenty-three dossiers, so that grid would leave one column
       empty for pages on end. Stack everything full width instead. */
    .matrix-wrap { display: block !important; }
    #dossier { margin-top: 30px; break-before: page; }
    .pdf-dossier { break-inside: avoid; page-break-inside: avoid; }
    .pdf-dossier + .pdf-dossier { margin-top: 24px; padding-top: 24px; border-top: 2px solid var(--border, #ddd); }
    *, *::before, *::after { transition: none !important; animation: none !important; }
  `;
  document.head.appendChild(s);
}, dossiers);

await page.emulateMedia({ media: 'print', colorScheme: 'light' });
await page.waitForTimeout(400);
await page.pdf({
  path: out,
  width: '1180px',
  height: '1620px',
  printBackground: true,
  margin: { top: '28px', bottom: '28px', left: '28px', right: '28px' },
});
await browser.close();

console.log(`${out}  (${statSync(out).size.toLocaleString()} bytes, ${dossiers.length} dossiers)`);
