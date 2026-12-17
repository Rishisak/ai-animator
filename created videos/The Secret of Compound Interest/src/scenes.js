// =====================================================================
//  SCENES — The Secret of Compound Interest (cut-paper)
//  Each scene: full-bleed world, Spark hero (orange #ec7a4f ONLY for Spark,
//  5 -> 10 rays), 3+ details of background life, yearTag + capStrip.
//  Phone-safe: x 60..940, y 250..1500. Bridge shapes match src/bridges.js.
// =====================================================================
function wall(c, p) {
  cut(rect(-30, -30, W + 60, H + 60, 0), c, { key: 'w' + c, shadow: false, tear: 0, pat: p, grain: 0.8, shade: false });
}

function coinDisc(x, y, r, key, o = {}) {
  const c = o.fill ?? PAL.yellow, rim = o.rim ?? PAL.mustard;
  cut(ellipsePts(x, y, r, r, 0, 32), rim, { key: key + 'o', sb: 10, sy: 6, crayon: '#b88224', crAl: 0.28 });
  cut(ellipsePts(x, y, r * 0.82, r * 0.82, 0, 28), c, { key: key + 'i', shadow: false, grain: 0.7 });
  ink(ellipsePts(x, y, r * 0.68, r * 0.68, 0, 24), { closed: true, w: 3, color: 'rgba(130,85,15,0.45)', amt: 0.3, key: key + 'r' });
  if (o.mark) {
    // embossed vertical coin emblem (keeps textcheck free of overlapping '$' glyphs)
    ink([[x, y - r * 0.36], [x, y + r * 0.36]], { w: Math.max(4, r * 0.09), color: '#a87218', amt: 0.2, key: key + 'm1' });
    ink(arcPts(x, y - r * 0.14, r * 0.16, Math.PI * 0.5, Math.PI * 1.9, 10), { w: Math.max(3, r * 0.07), color: '#a87218', amt: 0.2, key: key + 'm2' });
    ink(arcPts(x, y + r * 0.14, r * 0.16, -Math.PI * 0.5, Math.PI * 0.9, 10), { w: Math.max(3, r * 0.07), color: '#a87218', amt: 0.2, key: key + 'm3' });
  }
}

function coinStack(x, yBase, count, w, key, o = {}) {
  const h = o.coinH ?? 16, gap = o.gap ?? 13;
  const show = Math.max(0, Math.round(count));
  for (let i = 0; i < show; i++) {
    const cy = yBase - i * gap;
    const c = i % 2 ? PAL.yellow : PAL.mustard;
    cut(rect(x - w / 2, cy - h, w, h, 7), c, { key: key + 'c' + i, sb: 4, sy: 3, grain: 0.4, tear: 0.5 });
    ink([[x - w * 0.35, cy - h * 0.5], [x + w * 0.35, cy - h * 0.5]], { w: 2, color: 'rgba(130,85,15,0.35)', amt: 0.2, key: key + 'l' + i });
  }
}

function paperGear(x, y, r, teeth, ang, fill, key) {
  const P = [], m = teeth * 4;
  for (let i = 0; i < m; i++) {
    const a = ang + (i / m) * TAU;
    const out = (i % 4 === 1 || i % 4 === 2);
    const rr = out ? r : r * 0.78;
    P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  cut(P, fill, { key, sb: 8, tear: 0.6, pat: pat.dots('rgba(255,255,255,0.16)', 4, 24) });
  cut(ellipsePts(x, y, r * 0.32, r * 0.32, 0, 20), PAL.paper, { key: key + 'h', sb: 3 });
}

function ledgerCard(str, x, y, size, key, o = {}) {
  const w = Math.max(o.minW ?? 0, handW(str, size, 700) + size * 1.1), h = size * 1.48;
  const sc = o.s ?? 1; if (sc <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot ?? -0.02); ctx.scale(sc, sc);
  cut(rect(-w / 2, -h / 2, w, h, 6), o.fill ?? PAL.paper, { key: key + 'bg', tear: 1.4, pat: pat.lines('rgba(90,130,190,0.22)', 26, 12) });
  cut(rect(-w / 2, -h / 2, w, 14, 3), o.bar ?? PAL.teal, { key: key + 'bar', shadow: false, grain: 0.3 });
  handText(str, -handW(str, size, 700) / 2, size * 0.4, size, o.color ?? PAL.ink, { key: key + 't', weight: 700, frac: o.frac ?? 1 });
  ctx.restore();
}

// ---- ERA 0 (and ERA 6 end): 1494 Venice study & today's desk ----
function sceneStudy(isEnd) {
  const wallCol = isEnd ? '#4a6891' : PAL.navy;
  wall(wallCol, (bb) => {
    pat.stripes('rgba(255,255,255,0.045)', 30, 76)(bb);
    pat.dots('rgba(255,225,170,0.10)', 4, 76)(bb);
  });
  // Window: night stars vs warm morning sky
  cut(rect(560, 270, 340, 380, 6), PAL.woodD, { key: 'swin' });
  cut(rect(584, 294, 292, 332, 2), isEnd ? '#bfe3f4' : PAL.night, {
    key: 'sglass', shadow: false,
    pat: (bb) => {
      if (isEnd) return;
      const R = RNG('st0');
      for (let i = 0; i < 28; i++) sparkle(R.r(bb.x0, bb.x1), R.r(bb.y0, bb.y0 + 220), R.r(3, 7) * (0.6 + 0.4 * ((B + i) % 2)));
    }
  });
  ctx.save(); ctx.beginPath(); ctx.rect(584, 294, 292, 332); ctx.clip();
  if (isEnd) {
    cut(ellipsePts(790, 380, 50, 50, 0, 26), PAL.yellow, { key: 'ssun', crayon: '#e6b23a' });
    cut(ellipsePts(670, 440, 60, 24, 0, 18), '#ffffff', { key: 'scld', sb: 4 });
  } else {
    cut(ellipsePts(790, 370, 40, 40, 0, 26), '#f6ecc8', { key: 'smoon' });
    cut(ellipsePts(810, 356, 36, 36, 0, 26), PAL.night, { key: 'smoonc', shadow: false, grain: false, shade: false });
  }
  ctx.restore();
  ink([[730, 294], [730, 626]], { w: 9, color: PAL.woodD, key: 'swb1' });
  ink([[584, 460], [876, 460]], { w: 9, color: PAL.woodD, key: 'swb2' });
  cut(rect(542, 646, 376, 30, 4), PAL.wood, { key: 'ssill' });
  cat(720, 616, 0.78, PAL.charcoal, 'scat');
  clock(230, 520, 82, isEnd ? 9 : 11, isEnd ? 0 : 52, 'sck');

  // Desk
  cut(rect(-30, 1080, W + 60, 900, 0), PAL.wood, { key: 'sdesk', tear: 0, pat: pat.grainWood('rgba(120,60,20,0.18)'), sy: -6 });
  // Lamp + warm cone
  cut(ellipsePts(165, 1110, 80, 22, 0, 22), PAL.lamp, { key: 'slb' });
  cut(capsulePts(165, 1100, 235, 860, 20), '#c9a24a', { key: 'sla' });
  ctx.save();
  const g = ctx.createRadialGradient(300, 880, 20, 420, 1180, 480);
  g.addColorStop(0, isEnd ? 'rgba(255,234,160,0.62)' : 'rgba(255,224,140,0.48)');
  g.addColorStop(1, 'rgba(255,224,140,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(230, 885); ctx.lineTo(395, 885); ctx.lineTo(880, 1380); ctx.lineTo(60, 1380); ctx.closePath(); ctx.fill();
  ctx.restore();
  cut([[190, 885], [225, 805], [405, 805], [440, 885]], PAL.lamp, { key: 'slsh', pat: pat.stripes('rgba(255,255,255,0.12)', 10, 30) });
  // Moth / floating light
  ctx.save(); ctx.translate(Math.sin(TT * 4.8) * 18, Math.cos(TT * 3.9) * 12);
  cut(ellipsePts(460, 770, 18, 10, 0.5, 12), '#d8d0c4', { key: 'sm1', sb: 3 });
  cut(ellipsePts(478, 778, 18, 10, -0.4, 12), '#cfc6b8', { key: 'sm2', sb: 3 });
  dot(470, 776, 4); ctx.restore();

  // Pacioli's 1494 notebook page at (470, 1160) — matches BRIDGES[4].B
  ctx.save(); ctx.translate(470, 1160); ctx.rotate(-0.04);
  cut(rect(-300, -180, 600, 360, 8), PAL.paper, { key: 'spage', pat: pat.lines('rgba(90,130,190,0.28)', 48, 30) });
  if (!isEnd) {
    handText('72 / rate = years', -255, -20, 56, PAL.ink, { key: 'p72', frac: ev(1.2, 1.4) });
    handText('Summa, 1494', 10, 135, 36, 'rgba(42,29,24,0.65)', { key: 'p1494' });
  } else {
    handText('72 / 8% = 9 yrs', -255, -45, 50, PAL.ink, { key: 'p72e' });
    handText('Start early.', -220, 68, 72, PAL.greenD, { key: 'pse', weight: 700, frac: ev(M6 + 0.5, 1.4) });
  }
  ctx.restore();

  if (!isEnd) {
    // The $1,000 coin at (470, 900) — matches BRIDGES[0].A!
    const cp = popS(0.6);
    if (cp > 0.01) {
      ctx.save(); ctx.translate(470, 900); ctx.scale(cp, cp); ctx.translate(-470, -900);
      coinDisc(470, 900, 105, 'c0', { mark: true });
      ctx.restore();
    }
    ledgerCard('$1,000', 220, 870, 48, 'lc0', { s: popS(1.4), bar: PAL.yellow });
    // Spark wakes out of the coin!
    spark(680, 920, 82, { rays: 5, mood: TT < TIMELINE.cues.wake ? 'focus' : 'wow', key: 'spk0', s: popS(TIMELINE.cues.wake) });
    mug(830, 1210, 0.82, PAL.teal, 'smug');
    yearTag('1494 · Year 0');
    capStrip('Rule of 72: how fast money doubles');
  } else {
    // Opening image returned, changed: a towering golden jar beside the $1,000 coin!
    cut(rect(635, 835, 180, 220, 22), 'rgba(207,226,238,0.55)', { key: 'jare', line: '#90b4cc', lw: 4 });
    coinStack(690, 1043, 12, 64, 'jes1');
    coinStack(760, 1043, 12, 64, 'jes2');
    coinDisc(255, 905, 64, 'ce0', { mark: true });
    spark(470, 855, 96, { rays: 10, mood: 'happy', key: 'spk6' });
    [[340, 790], [600, 770], [720, 810]].forEach(([x, y], i) => sparkle(x, y, 14 + (i % 2) * 6, '#fff3c4'));
    mug(125, 1220, 0.8, PAL.yellow, 'smuge');
    yearTag('Start Early');
    capStrip('Time does the heavy lifting');
  }
}

// ---- ERA 1: Year 9 — $1,999 (2x) ----
function sceneGarden() {
  wall(PAL.mint, pat.stripes('rgba(255,255,255,0.18)', 34, 84));
  // Golden sun/coin disc at (470, 660) — matches BRIDGES[1].A
  const rotA = Math.sin(TT * 1.5) * 0.04;
  ctx.save(); ctx.translate(470, 660); ctx.rotate(rotA); ctx.translate(-470, -660);
  coinDisc(470, 660, 110, 'gcoin', { mark: true });
  ctx.restore();
  [[190, 520], [750, 535]].forEach(([x, y], i) => cut(ellipsePts(x + Math.sin(TT + i) * 12, y, 66, 26, 0, 18), '#ffffff', { key: 'gcld' + i, sb: 6 }));
  ledgerCard('$1,999  (2x)', 660, 445, 48, 'lc1', { s: popS(M1 + 0.6), bar: PAL.green });

  // Rolling green garden hill
  cut([[-40, 1110], [260, 1070], [680, 1120], [1120, 1080], [1120, 2000], [-40, 2000]], PAL.green, { key: 'ggrass', sy: -4, pat: pat.stripes('rgba(255,255,255,0.12)', 4, 22, 0.3) });
  // Sprouting leaf from pot (470, 960..1150) — matches BRIDGES[0].B
  const gr = EZ.o3(ev(M1 + 0.5, 1.2));
  ink([[470, 970], [470, 970 - 150 * gr]], { w: 10, color: PAL.greenD, key: 'gstem' });
  if (gr > 0.3) {
    const ls = clamp((gr - 0.3) / 0.7);
    cut(rot(ellipsePts(420, 880, 56 * ls, 24 * ls, 0, 16), 470, 895, -0.4), PAL.greenD, { key: 'gl1', sb: 5 });
    cut(rot(ellipsePts(520, 860, 56 * ls, 24 * ls, 0, 16), 470, 875, 0.4), PAL.green, { key: 'gl2', sb: 5 });
  }
  cut(rect(360, 960, 220, 190, 22), PAL.teal, { key: 'gpot', pat: pat.stripes('rgba(255,255,255,0.18)', 10, 32) });

  // Two coin stacks growing beside the pot!
  const grow = ev(TIMELINE.cues.sprout, 0.9);
  coinStack(215, 1180, 4 + Math.round(6 * grow), 86, 'gs1');
  coinStack(725, 1180, 4 + Math.round(6 * grow), 86, 'gs2');

  // Watering spark (6 rays)
  spark(215, 860, 86, { rays: 6, mood: grow > 0.5 ? 'happy' : 'smile', key: 'spk1' });
  // Water droplets
  for (let i = 0; i < 4; i++) {
    const dy = mod(TT * 120 + i * 35, 120);
    cut(ellipsePts(330 + i * 18, 860 + dy, 7, 11, 0, 10), PAL.sky, { key: 'drop' + i, shadow: false, grain: 0.2 });
  }
  // Small background flower
  plant(845, 1120, 0.75, PAL.blue, 'gpl');
  yearTag('Year 9 · 8%');
  capStrip('Doubles every 9 years: $1,999');
}

// ---- ERA 2: Year 18 — $3,996 (4x), interest earns interest ----
function sceneWorkshop() {
  wall('#e9dfc7', pat.stripes('rgba(160,120,70,0.10)', 4, 44));
  // Rotating brass gear at (470, 690) — matches BRIDGES[1].B
  paperGear(470, 690, 140, 10, TT * 0.8, PAL.mustard, 'wg1');
  paperGear(660, 570, 84, 8, -TT * 1.25, PAL.teal, 'wg2');
  paperGear(280, 585, 76, 8, -TT * 1.35, PAL.blue, 'wg3');
  ledgerCard('$3,996  (4x)', 660, 445, 48, 'lc2', { s: popS(M2 + 0.5), bar: PAL.blue });

  // Workshop bench + coin chutes
  cut(rect(-30, 1160, W + 60, 800, 0), PAL.wood, { key: 'wbench', tear: 0, pat: pat.grainWood('rgba(120,60,20,0.18)'), sy: -6 });
  // 4 coin stacks representing 4x growth
  const g2 = ev(TIMELINE.cues.mint, 1.0);
  [175, 345, 600, 770].forEach((x, i) => {
    const h = 6 + Math.round(7 * clamp(g2 * 1.2 - i * 0.1));
    coinStack(x, 1160, h, 78, 'ws' + i);
  });
  // Mini-coins popping out of the gear!
  for (let i = 0; i < 4; i++) {
    const p = mod(TT * 0.9 + i * 0.25, 1);
    const cx = lerp(470, i < 2 ? 260 : 680, p);
    const cy = 690 + p * p * 340 - Math.sin(p * Math.PI) * 90;
    coinDisc(cx, cy, 24, 'flyc' + i);
  }
  // Steam from workshop mug & ticking clock (below yearTag!)
  mug(835, 1210, 0.8, PAL.pink, 'wmug');
  clock(165, 515, 68, 3, 20, 'wck');

  // Spark at (470, 860) — matches BRIDGES[2].A
  spark(470, 860, 96, { rays: 7, mood: g2 > 0.4 ? 'happy' : 'focus', key: 'spk2' });
  yearTag('Year 18 · 4x');
  capStrip('Interest starts earning interest');
}

// ---- ERA 3: Year 27 — $7,988 (8x), Peak acceleration, Spark anchored at (470, 840) ----
function sceneHill() {
  wall(PAL.sky, pat.dots('rgba(255,255,255,0.35)', 5, 56));
  // Background sweeping curve line rising up-right
  const curve = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    curve.push([80 + u * 820, 1240 - (u ** 2.4) * 760]);
  }
  ink(curve, { w: 10, color: PAL.greenD, amt: 0.7, key: 'hcurve' });
  ledgerCard('$7,988  (8x)', 660, 465, 48, 'lc3', { s: popS(M3 + 0.4), bar: PAL.purple });

  // 8 coin stacks rising like a staircase!
  for (let i = 0; i < 8; i++) {
    const x = 110 + i * 108;
    const target = 2 + Math.round((i + 1) * 1.9);
    const cur = Math.max(1, Math.round(target * (0.45 + 0.55 * ev(M3 + i * 0.15, 0.7))));
    coinStack(x, 1280, cur, 66, 'hs' + i);
  }
  // Rolling coins & ledger confetti
  const R = RNG('hc');
  for (let i = 0; i < 16; i++) {
    const x = R.r(80, 900);
    const y = 300 + mod(R.r(0, 900) + TT * 210, 950);
    ctx.save(); ctx.translate(x, y); ctx.rotate(TT * 3 + i);
    cut(rect(-14, -9, 28, 18, 3), i % 2 ? PAL.yellow : PAL.mint, { key: 'hcf' + i, sb: 3, grain: 0.2 });
    ctx.restore();
  }
  // Ground strip
  cut([[-40, 1280], [1120, 1280], [1120, 2000], [-40, 2000]], PAL.green, { key: 'hgr', tear: 0, sy: -4 });
  // Anchored Spark at (470, 840) — matches BRIDGES[2].B, BRIDGES[3].A, TIMELINE.anchor
  spark(470, 840, 104, { rays: 8, mood: 'wow', key: 'spk3' });
  yearTag('Year 27 · 8x');
  capStrip('The compounding curve bends upward');
}

// ---- ERA 4: Silence / The Trap — quiet held clock & flat early line ----
function sceneTrap() {
  wall(PAL.night, pat.dots('rgba(255,255,255,0.05)', 3, 44));
  // Soft spotlight behind clock at (470, 640) — matches BRIDGES[3].B
  ctx.save();
  const g = ctx.createRadialGradient(470, 640, 30, 470, 640, 420);
  g.addColorStop(0, 'rgba(180,200,240,0.22)');
  g.addColorStop(1, 'rgba(180,200,240,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 200, W, 900); ctx.restore();

  // Giant quiet clock ticking slowly before the silence hold
  const tickSec = Math.min(TT, TIMELINE.cues.quiet);
  clock(470, 640, 130, 11, Math.floor(55 + (tickSec - M4) * 2), 'tck');

  // Small flat-looking early graph card
  ctx.save(); ctx.translate(540, 1040); ctx.rotate(-0.02);
  cut(rect(-270, -135, 540, 270, 8), PAL.paper, { key: 'tcard', pat: pat.lines('rgba(90,130,190,0.22)', 34, 20) });
  ink([[-210, 65], [200, 32]], { w: 7, color: PAL.charcoal, amt: 0.4, key: 'tflat' });
  handText('looks slow early on...', -205, -55, 40, PAL.charcoal, { key: 'tflatt' });
  ctx.restore();

  // Spark (9 rays) waiting quietly beside a sleepy mug
  spark(210, 1120, 84, { rays: 9, mood: 'sad', key: 'spk4' });
  mug(830, 1210, 0.8, PAL.grey, 'tmug', true);
  yearTag('Year 1 – 9');
  capStrip('Why most people quit too soon');
}

// ---- ERA 5: Year 36 — $15,968 (16x) PAYOFF! (Hard cut at C5) ----
function sceneVault() {
  // Bright sunburst gold/pink-cream rays
  wall('#f6cf55', () => {
    ctx.fillStyle = '#fae187';
    for (let i = 0; i < 24; i += 2) {
      const a0 = (i / 24) * TAU, a1 = ((i + 1) / 24) * TAU;
      ctx.beginPath(); ctx.moveTo(470, 860);
      ctx.lineTo(470 + Math.cos(a0) * 2400, 860 + Math.sin(a0) * 2400);
      ctx.lineTo(470 + Math.cos(a1) * 2400, 860 + Math.sin(a1) * 2400);
      ctx.closePath(); ctx.fill();
    }
  });

  // Confetti burst
  const R = RNG('vconf'), cc = [PAL.teal, PAL.pink, PAL.purple, PAL.mint, '#ffffff', PAL.blue];
  for (let i = 0; i < 70; i++) {
    const x = R.r(40, W - 40);
    const y = 220 + mod(R.r(0, 1300) + Math.max(0, TT - C5) * 180, 1300);
    ctx.save(); ctx.translate(x, y); ctx.rotate(R.r(0, 3) + TT * 2.5);
    ctx.fillStyle = cc[i % cc.length]; ctx.fillRect(-10, -5, 20, 10); ctx.restore();
  }

  // Vault floor
  cut([[-40, 1280], [1120, 1280], [1120, 2000], [-40, 2000]], PAL.woodD, { key: 'vfl', tear: 0, sy: -6 });
  // Towering coin stacks (8 foreground towers representing 16x!)
  for (let i = 0; i < 8; i++) {
    const x = 105 + i * 110;
    const n = 6 + Math.round(i * 2.8);
    coinStack(x, 1280, n, 70, 'vs' + i);
  }
  // Golden prize jar in center (350..590, 900..1180) — matches BRIDGES[4].A
  cut(rect(350, 900, 240, 280, 28), PAL.yellow, { key: 'vjar', pat: pat.stripes('rgba(255,255,255,0.22)', 12, 36), crayon: '#d49a24' });
  coinStack(430, 1150, 12, 62, 'vj1');
  coinStack(510, 1150, 14, 62, 'vj2');

  // Big exact payoff card + callout badge (generous gap below yearTag)
  ledgerCard('$15,968  (16x)', 470, 470, 50, 'lc5', { s: 0.8 + 0.2 * EZ.back(ev(C5, 0.28)), bar: PAL.greenD });
  tag('+$7,980 in last 9 yrs', 470, 585, 40, { rot: 0.02, color: PAL.greenD, s: popS(C5 + 0.45) });

  // Delighted Spark (10 rays!)
  spark(470, 770, 126, { rays: 10, mood: 'happy', key: 'spk5', s: 0.82 + 0.18 * EZ.back(ev(C5, 0.3)) });
  [[260, 680], [690, 690], [290, 900], [660, 880]].forEach(([x, y], i) => sparkle(x, y, 18 + (i % 2) * 8, '#ffffff'));
  yearTag('Year 36 · 16x');
  capStrip('Half the pile arrives at the end');
}
