// =====================================================================
//  scenes.js — 11 Scenes for "Leo vs Toby: 10 years beats 20" (30fps, 1080x1920)
//  3 layers per scene (parallax bg, acting rigs + props, fg leaves/coins/confetti)
//  Continuous camera motion, punch-ins 1.00->1.15, 7-frame transitions,
//  Montserrat ExtraBold 84px captions (y=1315), Disclaimer on scenes 8-11.
// =====================================================================
(function () {
const { TAU, clamp, lerp, seg, mod, EZ, RNG, PAL, rrectPts, ellipsePts, capsulePts, cut, pat, drawTapeTag, drawCoin, drawCoinStack, drawCharacter } = window.RIG;
const W = 1080, H = 1920;

// ---- Layer 1: Background parallax with slow continuous drift so no second is ever static
function bgWall(ctx, c, p, px = 0, py = 0, gt = 0, key = 'bw') {
  ctx.save();
  ctx.translate(px * 0.35 + Math.sin(gt * 0.7) * 14, py * 0.35 + Math.cos(gt * 0.5) * 10);
  cut(ctx, rrectPts(-100, -100, W + 200, H + 200, 0), c, { key, shadow: false, tear: 0, pat: p, grain: 0.7, shade: false });
  ctx.restore();
}

// ---- Layer 3: Foreground drifting leaves / sparkles / confetti (visibly alive every frame)
function fgParticles(ctx, gt, seed, cols, px = 0, py = 0) {
  const R = RNG('fgp', seed);
  ctx.save();
  ctx.translate(px * 1.35, py * 1.35);
  for (let i = 0; i < 24; i++) {
    const baseX = R.r(40, W - 40);
    const x = mod(baseX + gt * R.r(-35, 35) + Math.sin(gt * 2.2 + i) * 36, W - 40) + 20;
    const y = 160 + mod(R.r(0, 1560) - gt * R.r(70, 145), 1560);
    const sz = R.r(12, 24);
    ctx.save(); ctx.translate(x, y); ctx.rotate(gt * 2.1 + i);
    ctx.fillStyle = cols[i % cols.length];
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.roundRect(-sz / 2, -sz * 0.35, sz, sz * 0.7, 4);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ---- Potted tree / sapling helper
function drawTree(ctx, x, yBase, growth, potCol, key, t) {
  const g = clamp(growth, 0.05, 1.55);
  const trunkH = 95 + 280 * g;
  const sway = Math.sin(t * 2.6 + x * 0.01) * 11 * g;
  cut(ctx, capsulePts(x, yBase - 85, x + sway, yBase - 85 - trunkH, 24 + 18 * g), PAL.woodD, { key: key + 'tr', sb: 6 });
  const r = 48 + 115 * g;
  const cy = yBase - 85 - trunkH;
  cut(ctx, ellipsePts(x + sway - r * 0.55, cy + r * 0.25, r * 0.72, r * 0.62, -0.2, 20), PAL.greenD, { key: key + 'c1', sb: 8 });
  cut(ctx, ellipsePts(x + sway + r * 0.55, cy + r * 0.25, r * 0.72, r * 0.62, 0.2, 20), PAL.green, { key: key + 'c2', sb: 8 });
  cut(ctx, ellipsePts(x + sway, cy - r * 0.15, r * 0.85, r * 0.76, 0, 22), PAL.green, { key: key + 'c3', sb: 8, pat: pat.dots('rgba(255,255,255,0.14)', 5, 28) });
  if (g > 0.55) {
    const nCoins = Math.min(7, Math.floor((g - 0.5) * 8));
    for (let i = 0; i < nCoins; i++) {
      const a = (i / Math.max(1, nCoins)) * TAU + t * 0.35;
      drawCoin(ctx, x + sway + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.5, 19, key + 'cn' + i);
    }
  }
  cut(ctx, [[x - 74, yBase - 110], [x + 74, yBase - 110], [x + 56, yBase], [x - 56, yBase]], potCol, { key: key + 'pt', pat: pat.stripes('rgba(255,255,255,0.18)', 8, 24) });
}

function drawClock(ctx, x, y, r, minAngle, key) {
  cut(ctx, ellipsePts(x, y, r, r, 0, 28), PAL.woodD, { key: key + 'o', sb: 8 });
  cut(ctx, ellipsePts(x, y, r * 0.82, r * 0.82, 0, 26), PAL.paper, { key: key + 'i', shadow: false });
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(minAngle * 0.08 - 1.57) * r * 0.44, y + Math.sin(minAngle * 0.08 - 1.57) * r * 0.44); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(minAngle - 1.57) * r * 0.68, y + Math.sin(minAngle - 1.57) * r * 0.68); ctx.stroke();
}

// ---- Continuous camera motion per scene (punch-ins 1.00->1.15 on key numbers)
function sceneCamera(sid, lt, dur) {
  const u = EZ.inOut(seg(lt, 0, dur));
  if (sid === 1) {
    const p = EZ.outBack(seg(lt, 1.4, 2.0));
    return { z: lerp(1.00, 1.11, u) + 0.03 * Math.sin(p * Math.PI), px: lerp(-24, 24, u), py: lerp(10, -14, u) };
  }
  if (sid === 2) return { z: lerp(1.02, 1.14, EZ.out(seg(lt, 0.15, dur))), px: lerp(18, -22, u), py: lerp(6, -24, u) };
  if (sid === 3) return { z: lerp(1.00, 1.12, u), px: lerp(-24, 24, u), py: lerp(12, -16, u) };
  if (sid === 4) return { z: lerp(1.03, 1.15, EZ.out(u)), px: lerp(20, -18, u), py: lerp(-10, 16, u) };
  if (sid === 5) return { z: lerp(1.00, 1.13, u), px: lerp(-22, 22, u), py: lerp(8, -18, u) };
  if (sid === 6) return { z: lerp(1.02, 1.10, u), px: lerp(24, -24, u), py: Math.sin(lt * 8) * 7 };
  if (sid === 7) return { z: lerp(1.00, 1.14, u), px: lerp(-10, 10, u), py: lerp(14, -18, u) };
  if (sid === 8) return { z: lerp(1.00, 1.14, EZ.out(seg(lt, 0.8, dur))), px: lerp(-20, 18, u), py: lerp(14, -20, u) };
  if (sid === 9) {
    const tilt = EZ.inOut(seg(lt, 0.35, dur - 0.15));
    return { z: lerp(1.02, 1.15, tilt), px: lerp(14, -14, tilt), py: lerp(28, -95, tilt) };
  }
  if (sid === 10) return { z: lerp(1.00, 1.13, EZ.out(seg(lt, 0.8, dur))), px: lerp(-20, 20, u), py: lerp(10, -16, u) };
  return { z: lerp(1.00, 1.14, u), px: lerp(-16, 16, u), py: lerp(8, -22, u) };
}

function drawSceneBody(ctx, sc, lt, gt, amp) {
  const sid = sc.id, dur = sc.dur;
  const cam = sceneCamera(sid, lt, dur);

  ctx.save();
  ctx.translate(520 + cam.px, 860 + cam.py);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-520, -860);

  if (sid === 1) {
    // Scene 1: Split screen "10 YEARS" vs "20 YEARS"; Frame 0 already shows both characters & hook!
    bgWall(ctx, PAL.sky, pat.dots('rgba(255,255,255,0.24)', 6, 56), cam.px, cam.py, gt, 's1w');
    ctx.save();
    ctx.translate(cam.px * 0.35 + Math.sin(gt * 0.7) * 14, cam.py * 0.35);
    cut(ctx, rrectPts(540, -100, 640, H + 200, 0), '#fbe3cf', { key: 's1r', shadow: false, tear: 0, pat: pat.stripes('rgba(236,116,59,0.10)', 22, 64, 0.3) });
    cut(ctx, rrectPts(533, -100, 14, H + 200, 0), PAL.ink, { key: 's1div', shadow: false, tear: 0 });
    ctx.restore();

    const sL = 0.94 + 0.14 * EZ.outBack(seg(lt, 0.0, 0.45));
    const sR = 0.94 + 0.14 * EZ.outBack(seg(lt, 1.7, 2.15));
    drawTapeTag(ctx, '10 YEARS', 300, 330, 56, { s: sL, fill: PAL.teal, color: '#ffffff', rot: -0.03 });
    drawTapeTag(ctx, '20 YEARS', 775, 330, 56, { s: sR, fill: PAL.orange, color: '#ffffff', rot: 0.03 });

    // Coin stack on Leo's side + phone wave on Toby's side for ongoing motion in 2-3.5s
    drawCoinStack(ctx, 130, 1190, 5, 68, 0.6, 0.45, lt, 's1cs');
    drawCharacter(ctx, 300, 930, { who: 'leo', age: 22, expr: 'proud', pose: lt > 2.2 ? 'point' : 'stand', t: gt, scale: 1.0, key: 's1l' });
    drawCharacter(ctx, 760, 930, { who: 'toby', age: 22, expr: 'smug', pose: 'hold_phone', t: gt, scale: 1.0, flip: true, key: 's1t' });

    cut(ctx, rrectPts(-100, 1210, W + 200, 820, 0), PAL.wood, { key: 's1fl', tear: 0, sy: -5 });
    fgParticles(ctx, gt, 1, [PAL.tealL, PAL.yellow, PAL.orangeL], cam.px, cam.py);

  } else if (sid === 2) {
    bgWall(ctx, PAL.navy, pat.dots('rgba(255,255,255,0.09)', 5, 50), cam.px, cam.py, gt, 's2w');
    const recRot = lt < 0.4 ? -lt * 14 : lt * 3.8;
    ctx.save(); ctx.translate(210, 415); ctx.rotate(recRot);
    cut(ctx, ellipsePts(0, 0, 110, 110, 0, 28), '#232028', { key: 's2rec', sb: 8 });
    cut(ctx, ellipsePts(0, 0, 40, 40, 0, 20), PAL.orange, { key: 's2recl', shadow: false });
    ctx.restore();

    const qScale = EZ.outBack(seg(lt, 0.2, 0.7));
    ctx.save();
    ctx.translate(520, 415 + Math.sin(gt * 5) * 14);
    ctx.scale(qScale, qScale);
    ctx.font = '800 260px "MontserratExtraBold", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 18; ctx.strokeStyle = PAL.ink; ctx.strokeText('?', 0, 0);
    ctx.fillStyle = PAL.yellow; ctx.fillText('?', 0, 0);
    ctx.restore();

    drawCharacter(ctx, 290, 930, { who: 'leo', age: 22, expr: 'happy', pose: 'stand', t: gt, scale: 0.98, key: 's2l' });
    drawCharacter(ctx, 745, 930, { who: 'toby', age: 22, expr: 'shocked', pose: lt > 0.65 ? 'facepalm' : 'stand', t: gt, scale: 1.0, flip: true, key: 's2t' });
    cut(ctx, rrectPts(-100, 1210, W + 200, 820, 0), '#5e4636', { key: 's2fl', tear: 0, sy: -5 });
    fgParticles(ctx, gt, 2, [PAL.yellow, PAL.tealL, '#ffffff'], cam.px, cam.py);

  } else if (sid === 3) {
    bgWall(ctx, PAL.mint, pat.stripes('rgba(255,255,255,0.20)', 34, 80), cam.px, cam.py, gt, 's3w');
    drawClock(ctx, 210, 390, 74, gt * 2.2, 's3ck');

    const buzzX = lt < 1.2 ? Math.sin(lt * 45) * 9 : 0;
    const phPop = EZ.outBack(seg(lt, 0.2, 0.65));
    ctx.save(); ctx.translate(640 + buzzX, 400); ctx.scale(phPop, phPop);
    cut(ctx, rrectPts(-190, -82, 380, 164, 16), '#252630', { key: 's3ph', sb: 10 });
    cut(ctx, rrectPts(-174, -66, 348, 132, 10), PAL.paper, { key: 's3phs', shadow: false });
    ctx.fillStyle = PAL.greenD; ctx.font = '800 34px "MontserratExtraBold", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.fillText('Salary credited!', 0, -10);
    ctx.fillStyle = PAL.ink; ctx.font = '800 36px "MontserratExtraBold", Arial, sans-serif';
    ctx.fillText('₹5,000 / mo', 0, 38);
    ctx.restore();

    cut(ctx, rrectPts(-100, 1080, W + 200, 920, 0), PAL.wood, { key: 's3dk', tear: 0, sy: -6 });
    drawCharacter(ctx, 285, 910, { who: 'leo', age: 22, expr: 'happy', pose: 'point', t: gt, scale: 1.0, key: 's3l' });

    cut(ctx, rrectPts(555, 860, 200, 220, 26), 'rgba(207,232,245,0.65)', { key: 's3jar', line: '#7aa9c4', lw: 5 });
    drawCoinStack(ctx, 655, 1068, 9, 92, 0.9, 0.38, lt, 's3cs');
    const sprout = EZ.outBack(seg(lt, 1.8, 4.4));
    drawTree(ctx, 845, 1080, 0.08 + 0.32 * sprout, PAL.teal, 's3tr', gt);
    fgParticles(ctx, gt, 3, [PAL.yellow, PAL.green, '#ffffff'], cam.px, cam.py);

  } else if (sid === 4) {
    bgWall(ctx, '#f6dfb9', pat.dots('rgba(236,116,59,0.14)', 6, 52), cam.px, cam.py, gt, 's4w');
    drawTapeTag(ctx, 'NEW PHONE!', 520, 325, 52, { s: EZ.outBack(seg(lt, 0.1, 0.5)), fill: PAL.orange, color: '#ffffff', rot: 0.03 });

    cut(ctx, rrectPts(-100, 1100, W + 200, 920, 0), PAL.woodD, { key: 's4dk', tear: 0, sy: -6 });
    cut(ctx, rrectPts(170, 940, 210, 160, 10), PAL.paper, { key: 's4bx', pat: pat.stripes('rgba(236,116,59,0.2)', 12, 30) });
    drawCharacter(ctx, 575, 920, { who: 'toby', age: 22, expr: 'smug', pose: 'hold_phone', mouthAmp: amp, t: gt, scale: 1.04, key: 's4t' });

    const flash = Math.max(0, 1 - Math.abs(lt - 1.05) / 0.25);
    if (flash > 0.02) {
      ctx.save(); ctx.globalAlpha = 0.48 * flash;
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath(); ctx.arc(645, 720, 340 * flash, 0, TAU); ctx.fill();
      ctx.restore();
    }
    fgParticles(ctx, gt, 4, [PAL.yellow, PAL.orange, '#ffffff'], cam.px, cam.py);

  } else if (sid === 5) {
    bgWall(ctx, PAL.sky, pat.stripes('rgba(255,255,255,0.22)', 36, 86), cam.px, cam.py, gt, 's5w');
    drawTapeTag(ctx, 'AGE 32 · LEO STOPS', 480, 315, 44, { s: EZ.outBack(seg(lt, 0.1, 0.5)), fill: PAL.teal, color: '#ffffff' });

    const countP = EZ.out(seg(lt, 0.5, 3.3));
    const amt = Math.round(lerp(0, 6, countP) * 10) / 10;
    drawTapeTag(ctx, `Invested: ₹${amt.toFixed(1).replace('.0', '')} lakh`, 630, 445, 46, { s: 1, fill: PAL.paper, color: PAL.tealD, rot: 0.02 });

    cut(ctx, rrectPts(-100, 1080, W + 200, 920, 0), PAL.wood, { key: 's5dk', tear: 0, sy: -6 });
    drawCharacter(ctx, 285, 910, { who: 'leo', age: 32, expr: 'proud', pose: lt > 3.0 ? 'point' : 'stand', t: gt, scale: 1.0, key: 's5l' });

    cut(ctx, rrectPts(555, 810, 220, 270, 26), 'rgba(207,232,245,0.68)', { key: 's5jar', line: '#7aa9c4', lw: 5 });
    drawCoinStack(ctx, 630, 1068, 12, 74, 0.2, 0.25, lt, 's5c1');
    drawCoinStack(ctx, 705, 1068, 12, 74, 0.3, 0.28, lt, 's5c2');
    const lidY = lerp(700, 795, EZ.outBack(seg(lt, 1.8, 2.5)));
    cut(ctx, rrectPts(545, lidY, 240, 34, 8), PAL.mustard, { key: 's5lid', sb: 6 });
    drawTree(ctx, 860, 1080, 0.48 + 0.14 * EZ.out(seg(lt, 0.5, dur)), PAL.teal, 's5tr', gt);
    fgParticles(ctx, gt, 5, [PAL.tealL, PAL.yellow, '#ffffff'], cam.px, cam.py);

  } else if (sid === 6) {
    // Scene 6: Clean non-overlapping tags above Toby's head!
    bgWall(ctx, PAL.cream, pat.lines('rgba(160,120,70,0.18)', 48, 20), cam.px, cam.py, gt, 's6w');
    const yr = 1 + Math.min(19, Math.floor(EZ.inOut(seg(lt, 0.2, dur - 0.3)) * 20));
    drawTapeTag(ctx, `TOBY · YEAR ${yr}/20`, 335, 315, 42, { s: 1, fill: PAL.orange, color: '#ffffff', rot: -0.02 });
    drawTapeTag(ctx, '₹5,000 / mo', 755, 345, 42, { s: 1, fill: PAL.paper, color: PAL.orangeD, rot: 0.02 });

    for (let i = 0; i < 6; i++) {
      const px = 900 - mod(lt * 380 + i * 165, 960);
      const py = 540 + (i % 3) * 145 + Math.sin(gt * 4.5 + i) * 20;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-0.2 + Math.sin(gt * 3.5 + i) * 0.18);
      cut(ctx, rrectPts(-52, -62, 104, 124, 6), PAL.paper, { key: 'cal' + i, sb: 6 });
      cut(ctx, rrectPts(-52, -62, 104, 28, 3), PAL.orange, { key: 'calh' + i, shadow: false });
      ctx.restore();
    }

    cut(ctx, rrectPts(120, 1140, 820, 76, 36), PAL.charcoal, { key: 's6tm', sb: 10 });
    for (let i = 0; i < 8; i++) {
      const bx = 170 + mod(i * 105 - lt * 320, 760);
      cut(ctx, rrectPts(bx, 1152, 46, 12, 4), PAL.grey, { key: 'tmb' + i, shadow: false });
    }
    const tobyAge = lt > dur * 0.5 ? 42 : 32;
    drawCharacter(ctx, 425, 895, { who: 'toby', age: tobyAge, expr: 'focus', pose: 'walk', t: gt * 1.15, scale: 0.98, key: 's6t' });
    cut(ctx, rrectPts(720, 870, 175, 270, 22), 'rgba(207,232,245,0.65)', { key: 's6jar', line: '#7aa9c4', lw: 5 });
    drawCoinStack(ctx, 808, 1126, 17, 86, 0.25, 0.32, lt, 's6cs');
    fgParticles(ctx, gt, 6, [PAL.yellow, PAL.orangeL, '#ffffff'], cam.px, cam.py);

  } else if (sid === 7) {
    bgWall(ctx, PAL.night, pat.stripes('rgba(255,255,255,0.06)', 28, 70), cam.px, cam.py, gt, 's7w');
    ctx.save();
    const g = ctx.createRadialGradient(520, 780, 40, 520, 780, 620);
    g.addColorStop(0, 'rgba(255,232,165,0.36)'); g.addColorStop(1, 'rgba(255,232,165,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 200, W, 1100); ctx.restore();

    drawTapeTag(ctx, 'AGE 52', 520, 330, 58, { s: EZ.outBack(seg(lt, 0.1, 0.55)), fill: PAL.yellow, color: PAL.ink });

    const walkP = EZ.out(seg(lt, 0.0, 1.45));
    const lx = lerp(120, 310, walkP);
    const tx = lerp(920, 740, walkP);
    const pPose = lt < 1.45 ? 'walk' : 'stand';
    drawCharacter(ctx, lx, 920, { who: 'leo', age: 52, expr: 'happy', pose: pPose, t: gt, scale: 0.98, key: 's7l' });
    drawCharacter(ctx, tx, 920, { who: 'toby', age: 52, expr: 'smug', pose: pPose, t: gt, scale: 0.98, flip: true, key: 's7t' });
    cut(ctx, rrectPts(-100, 1200, W + 200, 820, 0), '#4e3528', { key: 's7fl', tear: 0, sy: -5 });
    fgParticles(ctx, gt, 7, [PAL.yellow, '#ffffff', PAL.tealL], cam.px, cam.py);

  } else if (sid === 8) {
    // Scene 8: Age 52 Toby's tree grows; counter ₹12L -> ₹50L; Toby jumps without hitting tag!
    bgWall(ctx, '#fce5d4', pat.dots('rgba(236,116,59,0.14)', 5, 50), cam.px, cam.py, gt, 's8w');
    const cP = EZ.out(seg(lt, 0.25, 2.5));
    const val = Math.round(lerp(12, 50, cP));
    drawTapeTag(ctx, `IN: ₹12L → OUT: ₹${val}L`, 510, 295, 46, { s: 1, fill: PAL.orange, color: '#ffffff', rot: -0.02 });

    cut(ctx, rrectPts(-100, 1140, W + 200, 860, 0), PAL.green, { key: 's8fl', tear: 0, sy: -5 });
    drawTree(ctx, 735, 1140, 0.45 + 0.48 * cP, PAL.orange, 's8tr', gt);
    drawCharacter(ctx, 315, 920, { who: 'toby', age: 52, expr: 'smug', pose: lt > 1.85 ? 'jump' : 'point', mouthAmp: amp, t: lt > 1.85 ? lt - 1.85 : gt, scale: 0.94, key: 's8t' });
    fgParticles(ctx, gt, 8, [PAL.orange, PAL.yellow, '#ffffff'], cam.px, cam.py);

  } else if (sid === 9) {
    // Scene 9: 0.3s beat, then Leo's giant tree bursts past frame top; counter ₹6L -> ₹1.27 Cr; Toby jaw drops!
    bgWall(ctx, '#e2f4ea', pat.stripes('rgba(255,255,255,0.24)', 40, 92), cam.px, cam.py, gt, 's9w');
    ctx.save();
    ctx.fillStyle = 'rgba(246,207,85,0.28)';
    for (let i = 0; i < 16; i += 2) {
      const a0 = (i / 16) * TAU + gt * 0.14, a1 = ((i + 1) / 16) * TAU + gt * 0.14;
      ctx.beginPath(); ctx.moveTo(520, 740);
      ctx.lineTo(520 + Math.cos(a0) * 1800, 740 + Math.sin(a0) * 1800);
      ctx.lineTo(520 + Math.cos(a1) * 1800, 740 + Math.sin(a1) * 1800);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    const cP = EZ.out(seg(lt, 0.30, 3.2));
    const cr = (0.06 + 1.21 * cP).toFixed(2);
    drawTapeTag(ctx, `IN: ₹6L → ₹${cr} Cr`, 505, 305, 50, { s: 0.95 + 0.12 * EZ.outBack(seg(lt, 2.2, 2.65)), fill: PAL.teal, color: '#ffffff', rot: -0.02 });

    cut(ctx, rrectPts(-100, 1150, W + 200, 860, 0), PAL.green, { key: 's9fl', tear: 0, sy: -5 });
    drawTree(ctx, 525, 1150, 0.65 + 0.90 * cP, PAL.teal, 's9tr', gt);
    drawCharacter(ctx, 270, 905, { who: 'leo', age: 52, expr: 'proud', pose: 'point', mouthAmp: amp, t: gt, scale: 0.95, key: 's9l' });
    drawCharacter(ctx, 795, 905, { who: 'toby', age: 52, expr: 'shocked', pose: 'facepalm', t: gt, scale: 0.95, flip: true, key: 's9t' });
    fgParticles(ctx, gt, 9, [PAL.yellow, PAL.tealL, PAL.green, '#ffffff'], cam.px, cam.py);

  } else if (sid === 10) {
    // Scene 10: Compact timeline board cleanly ABOVE characters so zero overlap!
    bgWall(ctx, PAL.paper, pat.lines('rgba(90,130,190,0.18)', 44, 24), cam.px, cam.py, gt, 's10w');
    drawTapeTag(ctx, 'EARLIER > MORE', 520, 285, 52, { s: EZ.outBack(seg(lt, 0.8, 1.35)), fill: PAL.yellow, color: PAL.ink, rot: -0.02 });

    cut(ctx, rrectPts(105, 355, 830, 235, 14), PAL.cream, { key: 's10bd', sb: 10, line: PAL.woodD, lw: 4 });
    const glow = 0.5 + 0.5 * Math.sin(gt * 7);
    cut(ctx, rrectPts(140, 392, 255, 58, 10), PAL.yellow, { key: 's10lg', sb: 16, shc: `rgba(246,207,85,${0.45 + 0.5 * glow})` });
    cut(ctx, rrectPts(395, 392, 505, 58, 10), PAL.tealL, { key: 's10l2', sb: 4 });
    cut(ctx, rrectPts(395, 488, 505, 58, 10), PAL.orange, { key: 's10tb', sb: 6 });

    ctx.save(); ctx.font = '800 28px "MontserratExtraBold", Arial, sans-serif'; ctx.fillStyle = PAL.ink;
    ctx.fillText('LEO: 22–32 (₹1.27 Cr)', 155, 431);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('TOBY: 32–52 (₹50 L)', 415, 527);
    ctx.restore();

    // Characters at y=975, scale=0.88 (~690px tall > 35% of 1920px, heads stay below y=580!)
    drawCharacter(ctx, 295, 975, { who: 'leo', age: 52, expr: 'proud', pose: 'stand', t: gt, scale: 0.88, key: 's10l' });
    drawCharacter(ctx, 760, 975, { who: 'toby', age: 52, expr: 'sad', pose: 'stand', t: gt, scale: 0.88, flip: true, key: 's10t' });
    cut(ctx, rrectPts(-100, 1230, W + 200, 780, 0), PAL.wood, { key: 's10fl', tear: 0, sy: -5 });
    fgParticles(ctx, gt, 10, [PAL.yellow, PAL.teal, '#ffffff'], cam.px, cam.py);

  } else {
    // Scene 11: Leo points at camera; clock ticking actively; match cut back to Scene 1!
    bgWall(ctx, PAL.sky, pat.dots('rgba(255,255,255,0.24)', 6, 56), cam.px, cam.py, gt, 's11w');
    ctx.save(); ctx.translate(cam.px * 0.35 + Math.sin(gt * 0.7) * 14, cam.py * 0.35);
    cut(ctx, rrectPts(540, -100, 640, H + 200, 0), '#fbe3cf', { key: 's11r', shadow: false, tear: 0, pat: pat.stripes('rgba(236,116,59,0.10)', 22, 64, 0.3) });
    ctx.restore();

    drawTapeTag(ctx, 'START TODAY', 520, 290, 44, { s: EZ.outBack(seg(lt, 0.3, 0.8)), fill: PAL.yellow, color: PAL.ink, rot: -0.02 });
    drawClock(ctx, 520, 445, 90, gt * 4.5, 's11ck');
    drawCharacter(ctx, 300, 930, { who: 'leo', age: 22, expr: 'proud', pose: 'point', t: gt, scale: 1.0, key: 's11l' });
    drawCharacter(ctx, 760, 930, { who: 'toby', age: 22, expr: 'happy', pose: 'stand', t: gt, scale: 1.0, flip: true, key: 's11t' });
    cut(ctx, rrectPts(-100, 1210, W + 200, 820, 0), PAL.wood, { key: 's11fl', tear: 0, sy: -5 });
    fgParticles(ctx, gt, 11, [PAL.tealL, PAL.yellow, PAL.orangeL], cam.px, cam.py);
  }
  ctx.restore();
}

function drawCaptions(ctx, sc, gt) {
  const words = sc.words || [];
  if (!words.length) return;
  const chunks = [];
  for (let i = 0; i < words.length; i += 3) chunks.push(words.slice(i, i + 3));
  if (chunks.length > 1 && chunks[chunks.length - 1].length === 1) {
    chunks[chunks.length - 2].push(chunks.pop()[0]);
  }
  let activeChunk = null;
  for (let c = 0; c < chunks.length; c++) {
    const cStart = c === 0 ? sc.t0 : chunks[c][0].t0 - 0.04;
    const cEnd = c === chunks.length - 1 ? sc.t1 : chunks[c + 1][0].t0 - 0.04;
    if (gt >= cStart && gt <= cEnd) { activeChunk = chunks[c]; break; }
  }
  if (!activeChunk) return;

  ctx.save();
  ctx.font = '800 84px "MontserratExtraBold", "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const spaceW = ctx.measureText(' ').width;
  const widths = activeChunk.map((w) => ctx.measureText(w.w).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (activeChunk.length - 1);
  const maxAllowed = 860;
  const scaleX = totalW > maxAllowed ? maxAllowed / totalW : 1.0;
  const cx = 520, cy = 1315;

  ctx.translate(cx, cy);
  ctx.scale(scaleX, scaleX);
  let x = -totalW / 2;
  for (let i = 0; i < activeChunk.length; i++) {
    const w = activeChunk[i];
    const active = gt >= w.t0 - 0.03 && gt <= w.t1 + 0.06;
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#14100d';
    ctx.strokeText(w.w, x, 0);
    ctx.fillStyle = active ? '#FFE135' : '#FFFFFF';
    ctx.fillText(w.w, x, 0);
    x += widths[i] + spaceW;
  }
  ctx.restore();
}

function drawDisclaimer(ctx, sc) {
  if (!sc.disclaimer) return;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 16, 13, 0.84)';
  ctx.beginPath(); ctx.roundRect(88, 1412, 864, 74, 12); ctx.fill();
  ctx.font = '800 22px "MontserratExtraBold", Arial, sans-serif';
  ctx.fillStyle = '#f3ead6';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Assumes 12% a year, compounded monthly. Returns are not guaranteed.', 520, 1436);
  ctx.fillText('Ignores tax and inflation. Not financial advice.', 520, 1466);
  ctx.restore();
}

let transCanvas = null;
function getTransCanvas() {
  if (!transCanvas) { transCanvas = document.createElement('canvas'); transCanvas.width = W; transCanvas.height = H; }
  return transCanvas;
}

window.renderVideoFrame = function (frameIdx, meta) {
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d');
  const fps = meta.fps || 30;
  const gt = frameIdx / fps;
  const scenes = meta.scenes;
  let idx = scenes.findIndex((s) => gt >= s.t0 - 1e-6 && gt < s.t1 - 1e-6);
  if (idx < 0) idx = scenes.length - 1;
  const sc = scenes[idx];
  const lt = Math.max(0, gt - sc.t0);
  const localF = Math.min(sc.amp.length - 1, Math.max(0, Math.floor(lt * fps)));
  const amp = sc.amp[localF] || 0;

  ctx.clearRect(0, 0, W, H);
  drawSceneBody(ctx, sc, lt, gt, amp);

  const transDur = 7 / fps;
  if (idx > 0 && lt < transDur) {
    const prev = scenes[idx - 1];
    const tc = getTransCanvas(), tctx = tc.getContext('2d');
    tctx.clearRect(0, 0, W, H);
    drawSceneBody(tctx, prev, prev.dur, gt, 0);
    const u = EZ.inOut(lt / transDur);
    const dir = idx % 2 ? -1 : 1;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 24;
    ctx.drawImage(tc, dir * u * (W + 40), 0);
    ctx.restore();
  }

  drawCaptions(ctx, sc, gt);
  drawDisclaimer(ctx, sc);
};
})();
