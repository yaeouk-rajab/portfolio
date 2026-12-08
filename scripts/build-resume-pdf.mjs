// Builds dist, serves it with `astro preview`, prints /resume to public/Ahmed-Rajab-CV.pdf.
// Playwright is NOT a site dependency. It is resolved from the global install
// (NODE_PATH) or from node_modules if you add it yourself; no browser download happens here.
import { spawn, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

// Usage: node scripts/build-resume-pdf.mjs [--no-build] [--out <path>]
// CI passes --no-build (dist already exists) and --out dist/Ahmed-Rajab-CV.pdf.
const args = process.argv.slice(2);
const outIdx = args.indexOf('--out');
const out = path.resolve(root, outIdx >= 0 ? args[outIdx + 1] : 'public/Ahmed-Rajab-CV.pdf');

const port = 4399;
if (!args.includes('--no-build')) execSync('npm run build', { cwd: root, stdio: 'inherit' });
const server = spawn('npx', ['astro', 'preview', '--host', 'localhost', '--port', String(port)], {
  cwd: root,
  stdio: 'ignore',
});
try {
  const url = `http://localhost:${port}/resume`;
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: out,
    format: 'A4',
    printBackground: false,
    preferCSSPageSize: true,
  });
  await browser.close();
  console.log(`wrote ${path.relative(root, out)}`);
} finally {
  server.kill();
}
