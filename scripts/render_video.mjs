import { createRequire } from 'node:module';
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = (() => {
  try { return require('playwright'); }
  catch { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
})();

const args = process.argv.slice(2);
let projArg = '';
let workers = 4;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--project' && args[i + 1]) { projArg = args[++i]; }
  else if (args[i] === '--workers' && args[i + 1]) { workers = Math.max(1, Number(args[++i])); }
  else if (!args[i].startsWith('-') && !projArg) { projArg = args[i]; }
}
if (!projArg) {
  console.error('Usage: node scripts/render_video.mjs --project "created videos/<Title>" [--workers 4]');
  process.exit(1);
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(SCRIPT_DIR, '..');
const PROJ = path.isAbsolute(projArg) ? path.resolve(projArg) : path.resolve(WORKSPACE, projArg);
const FRAMES_DIR = path.join(PROJ, 'video_frames');
fs.mkdirSync(FRAMES_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
};
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
  const full = path.join(WORKSPACE, rel);
  if (!full.startsWith(WORKSPACE) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404); res.end('not found'); return;
  }
  const ext = path.extname(full).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(full).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const relIndex = path.relative(WORKSPACE, path.join(PROJ, 'video_build', 'index.html')).split(path.sep).map(encodeURIComponent).join('/');
const url = `http://127.0.0.1:${port}/${relIndex}`;

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });

async function openWorker() {
  const page = await context.newPage();
  page.on('pageerror', (e) => { console.error('PAGE ERROR:', e.message); process.exitCode = 1; });
  await page.goto(url);
  await page.waitForFunction(() => typeof window.renderFrameIndex === 'function');
  return page;
}

const first = await openWorker();
const meta = await first.evaluate(() => window.VIDEO_META);
const totalFrames = meta.total_frames || meta.frames;
console.log(`Rendering ${totalFrames} frames @ ${meta.fps}fps (${meta.duration}s)...`);

for (const n of fs.readdirSync(FRAMES_DIR)) {
  const m = /^f(\d+)\.png$/.exec(n);
  if (m && Number(m[1]) >= totalFrames) fs.unlinkSync(path.join(FRAMES_DIR, n));
}

const pages = [first];
for (let i = 1; i < workers; i++) pages.push(await openWorker());

const queue = Array.from({ length: totalFrames }, (_, i) => i);
const t0 = Date.now();
let done = 0;

await Promise.all(pages.map(async (page) => {
  while (queue.length) {
    const fi = queue.shift();
    const b64 = await page.evaluate((f) => {
      window.renderFrameIndex(f);
      return document.getElementById('c').toDataURL('image/png').split(',')[1];
    }, fi);
    fs.writeFileSync(path.join(FRAMES_DIR, `f${String(fi).padStart(4, '0')}.png`), Buffer.from(b64, 'base64'));
    done++;
    if (done % 120 === 0 || done === totalFrames) {
      console.log(`  ${done}/${totalFrames} frames (${((Date.now() - t0) / done).toFixed(0)}ms/frame)`);
    }
  }
}));

await browser.close();
server.close();

const outMp4 = path.join(PROJ, 'final.mp4');
const r = spawnSync('ffmpeg', [
  '-y', '-hide_banner', '-loglevel', 'error',
  '-framerate', '30',
  '-i', path.join(FRAMES_DIR, 'f%04d.png'),
  '-i', path.join(PROJ, 'audio_master.wav'),
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', '30',
  '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
  '-frames:v', String(totalFrames), '-shortest', '-movflags', '+faststart',
  outMp4,
], { stdio: 'inherit' });

if (r.status !== 0) {
  console.error('ffmpeg mux failed');
  process.exit(1);
}
console.log(`Wrote ${outMp4}`);
