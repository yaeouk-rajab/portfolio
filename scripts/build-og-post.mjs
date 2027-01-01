// Renders a post's card: public/blog/<slug>-og.png (link preview, 1200x630) and
// docs/social/<slug>-square.png (1080x1080, uploaded by hand; not part of the site).
// Usage: node scripts/build-og-post.mjs <card.html> <slug>
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
const here = path.dirname(fileURLToPath(import.meta.url));
const [card, slug] = process.argv.slice(2);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
for (const [file, width, height] of [
  [`../public/blog/${slug}-og.png`, 1200, 630],
  [`../docs/social/${slug}-square.png`, 1080, 1080],
]) {
  const out = path.join(here, file);
  mkdirSync(path.dirname(out), { recursive: true });
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(pathToFileURL(path.resolve(card)).href);
  await page.screenshot({ path: out });
  await page.close();
}
await browser.close();
