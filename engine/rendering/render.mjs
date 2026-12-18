import { createRequire } from 'node:module';
import { execSync, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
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
let platformsArg = 'instagram,youtube';
let workers = 4;
let force = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--project' && args[i + 1]) projArg = args[++i];
  else if (args[i] === '--platforms' && args[i + 1]) platformsArg = args[++i];
  else if (args[i] === '--workers' && args[i + 1]) workers = Math.max(1, Number(args[++i]));
  else if (args[i] === '--force') force = true;
}
if (!projArg) {
  console.error('Usage: node engine/rendering/render.mjs --project "created videos/<Title>" [--platforms instagram,youtube] [--workers 4] [--force]');
  process.exit(1);
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const WORKSPACE = path.resolve(SCRIPT_DIR, '..', '..');
const PROJ = path.isAbsolute(projArg) ? path.resolve(projArg) : path.resolve(WORKSPACE, projArg);
const platforms = platformsArg.split(',').map((s) => s.trim()).filter(Boolean);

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

function hashInputs(files) {
  const h = crypto.createHash('sha256');
  for (const f of files) {
    if (fs.existsSync(f)) h.update(fs.readFileSync(f));
  }
  return h.digest('hex');
}

const browser = await chromium.launch();

for (const plat of platforms) {
  const cfgPath = path.join(WORKSPACE, 'config', `${plat}.json`);
  if (!fs.existsSync(cfgPath)) throw new Error(`Missing platform config: ${cfgPath}`);
  const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));

  const framesDir = path.join(PROJ, 'video_frames', plat);
  const exportDir = path.join(PROJ, cfg.export.subdir);
  fs.mkdirSync(framesDir, { recursive: true });
  fs.mkdirSync(exportDir, { recursive: true });

  const outMp4 = path.join(exportDir, cfg.export.filename);
  const coverPng = path.join(exportDir, cfg.export.cover_filename || 'cover.png');
  const sigFile = path.join(framesDir, '.render_sig');
  const curSig = hashInputs([
    path.join(PROJ, 'video_build', 'index.html'),
    path.join(PROJ, 'video_build', 'scenes.js'),
    path.join(PROJ, 'voice_meta.json'),
    path.join(PROJ, 'storyboard.json'),
    path.join(PROJ, 'audio_master.wav'),
    path.join(WORKSPACE, 'templates', 'rig.js'),
    path.join(WORKSPACE, 'templates', 'visual_fx.js'),
    path.join(WORKSPACE, 'templates', 'characters', 'registry.js'),
    cfgPath,
  ]);

  if (!force && fs.existsSync(outMp4) && fs.existsSync(coverPng) && fs.existsSync(sigFile) && fs.readFileSync(sigFile, 'utf-8').trim() === curSig) {
    console.log(`[${plat}] Cache hit (inputs unchanged): ${outMp4}`);
    continue;
  }

  const context = await browser.newContext({ viewport: { width: cfg.resolution[0], height: cfg.resolution[1] }, deviceScaleFactor: 1 });
  const url = `http://127.0.0.1:${port}/${relIndex}?platform=${encodeURIComponent(plat)}`;

  async function openWorker() {
    const page = await context.newPage();
    page.on('pageerror', (e) => { console.error(`[${plat}] PAGE ERROR:`, e.message); process.exitCode = 1; });
    await page.goto(url);
    await page.waitForFunction(() => typeof window.renderFrameIndex === 'function');
    return page;
  }

  const first = await openWorker();
  const meta = await first.evaluate(() => window.VIDEO_META);
  const totalFrames = meta.total_frames || meta.frames;
  console.log(`[${plat}] Rendering ${totalFrames} frames @ ${meta.fps}fps (${meta.duration}s)...`);

  for (const n of fs.readdirSync(framesDir)) {
    const m = /^f(\d+)\.png$/.exec(n);
    if (m && Number(m[1]) >= totalFrames) fs.unlinkSync(path.join(framesDir, n));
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
      fs.writeFileSync(path.join(framesDir, `f${String(fi).padStart(4, '0')}.png`), Buffer.from(b64, 'base64'));
      done++;
      if (done % 180 === 0 || done === totalFrames) {
        console.log(`  [${plat}] ${done}/${totalFrames} (${((Date.now() - t0) / done).toFixed(0)}ms/frame)`);
      }
    }
  }));
  await context.close();

  const r = spawnSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-framerate', String(cfg.fps),
    '-i', path.join(framesDir, 'f%04d.png'),
    '-i', path.join(PROJ, 'audio_master.wav'),
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', cfg.video_codec, '-preset', cfg.preset || 'medium', '-crf', String(cfg.crf),
    '-pix_fmt', cfg.pix_fmt || 'yuv420p', '-r', String(cfg.fps),
    '-c:a', cfg.audio_codec, '-b:a', cfg.audio_bitrate || '192k', '-ar', String(cfg.sample_rate),
    '-frames:v', String(totalFrames), '-shortest', '-movflags', '+faststart',
    outMp4,
  ], { stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`[${plat}] ffmpeg mux failed`);
    process.exit(1);
  }

  // Export clean platform cover PNG from frame 0 (hook) or peak frame
  const coverFrameIdx = cfg.cover.frame_strategy === 'hook_or_peak' ? Math.min(15, totalFrames - 1) : 0;
  fs.copyFileSync(path.join(framesDir, `f${String(coverFrameIdx).padStart(4, '0')}.png`), coverPng);
  fs.writeFileSync(sigFile, curSig, 'utf-8');
  console.log(`[${plat}] Exported ${outMp4} & ${coverPng}`);
}

await browser.close();
server.close();
