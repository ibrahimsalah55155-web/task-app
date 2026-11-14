// Render frames of reel.html in headless Chromium.
//   node render.mjs stills out/ 1.5 9 20.2 ...   -> PNG stills at those times
//   node render.mjs frames <from> <to> [dir]      -> JPEG frames [from, to) at 30 fps
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('PAGE ERROR', e); process.exit(1); });
page.on('console', m => m.type() === 'error' && console.error('console:', m.text()));
await page.goto(`http://127.0.0.1:${port}/reel.html`);
await page.waitForFunction('window.ready === true', null, { timeout: 120000 });

const [mode, ...rest] = process.argv.slice(2);
if (mode === 'stills') {
  const [dir, ...times] = rest; fs.mkdirSync(dir, { recursive: true });
  for (const t of times.map(Number)) {
    await page.evaluate(t => window.renderAt(t), t);
    await page.screenshot({ path: path.join(dir, `t${t.toFixed(2).padStart(5, '0')}.png`) });
  }
} else {
  const from = +rest[0], to = +rest[1], dir = rest[2] || path.join(ROOT, 'build', 'frames'); fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now();
  for (let f = from; f < to; f++) {
    await page.evaluate(t => window.renderAt(t), f / 30);
    await page.screenshot({ path: path.join(dir, `f${String(f).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 95 });
    if (f % 60 === 0) console.log(`frame ${f} (${((Date.now() - t0) / (f - from + 1)).toFixed(0)} ms/frame)`);
  }
}
await browser.close(); server.close();
