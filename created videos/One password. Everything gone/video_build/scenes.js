// =====================================================================
//  scenes.js — "One password. Everything gone." (12 scenes, 30fps, 1080x1920)
//  Uses layered rigs from rig.js, word timestamps + lip-sync from voice_meta.json
//  Fictional apps only: MailBox, PhotoApp (generic camera), MintVault, CrustBox, ShopZip
//  No money disclaimer (per SCRIPT_2.md)
// =====================================================================
(() => {
  const { TAU, clamp, lerp, seg, mod, EZ, RNG, PAL, rrectPts, ellipsePts, capsulePts, cut, pat, drawTapeTag, drawCharacter } = window.RIG;

  // Fictional app icon drawer (never real brands)
  function drawAppIcon(ctx, kind, x, y, size, o = {}) {
    const r = size / 2;
    const sc = o.scale ?? 1;
    const rot = o.rot ?? 0;
    const crack = o.crack ?? 0; // 0..1 shatter progress
    if (sc <= 0.01) return;

    const palette = {
      mail: ['#3c82e6', '#eef6ff', 'MAILBOX'],
      photo: ['#c85598', '#fff2f8', 'PHOTOAPP'],
      bank: ['#349a68', '#edfbf2', 'MINTVAULT'],
      pizza: ['#d95238', '#fff5ea', 'CRUSTBOX'],
      shop: ['#e09432', '#fff8eb', 'SHOPZIP'],
    }[kind] || ['#5865a8', '#ffffff', 'APP'];

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);

    if (crack < 0.55) {
      cut(ctx, rrectPts(-r, -r, size, size, size * 0.24), palette[0], { key: 'ico' + kind + (o.id || ''), sb: 10 });
      ctx.save();
      if (kind === 'mail') {
        cut(ctx, rrectPts(-r * 0.62, -r * 0.42, size * 0.62, size * 0.42, 6), palette[1], { key: 'ml' + (o.id || ''), shadow: false, tear: 0.4 });
        ctx.strokeStyle = palette[0]; ctx.lineWidth = Math.max(3, size * 0.055); ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-r * 0.56, -r * 0.34); ctx.lineTo(0, r * 0.08); ctx.lineTo(r * 0.56, -r * 0.34); ctx.stroke();
      } else if (kind === 'photo') {
        // Generic photo camera app icon (no Instagram branding)
        cut(ctx, rrectPts(-r * 0.58, -r * 0.44, size * 0.58, size * 0.44, 10), palette[1], { key: 'ph' + (o.id || ''), shadow: false, tear: 0.4 });
        cut(ctx, ellipsePts(0, 2, r * 0.28, r * 0.28, 0, 18), palette[0], { key: 'phl' + (o.id || ''), shadow: false, tear: 0.3 });
        cut(ctx, ellipsePts(0, 2, r * 0.13, r * 0.13, 0, 14), PAL.yellow, { key: 'phc' + (o.id || ''), shadow: false, tear: 0.2 });
        cut(ctx, ellipsePts(r * 0.34, -r * 0.24, r * 0.08, r * 0.08, 0, 10), '#ff6b6b', { key: 'phf' + (o.id || ''), shadow: false, tear: 0.2 });
      } else if (kind === 'bank') {
        cut(ctx, [[-r * 0.58, -r * 0.14], [0, -r * 0.56], [r * 0.58, -r * 0.14]], palette[1], { key: 'bkr' + (o.id || ''), shadow: false, tear: 0.4 });
        for (const cx of [-r * 0.34, 0, r * 0.34]) {
          cut(ctx, rrectPts(cx - r * 0.09, -r * 0.10, r * 0.18, r * 0.46, 3), palette[1], { key: 'bkc' + cx + (o.id || ''), shadow: false, tear: 0.2 });
        }
        cut(ctx, rrectPts(-r * 0.62, r * 0.34, size * 0.62, r * 0.16, 4), palette[1], { key: 'bkb' + (o.id || ''), shadow: false, tear: 0.3 });
      } else if (kind === 'pizza') {
        cut(ctx, [[0, -r * 0.56], [r * 0.50, r * 0.44], [-r * 0.50, r * 0.44]], PAL.yellow, { key: 'pz' + (o.id || ''), shadow: false, tear: 0.5 });
        cut(ctx, rrectPts(-r * 0.52, r * 0.32, size * 0.52, r * 0.18, 6), PAL.wood, { key: 'pzc' + (o.id || ''), shadow: false, tear: 0.3 });
        cut(ctx, ellipsePts(-r * 0.08, r * 0.02, r * 0.10, r * 0.10, 0, 10), '#c83428', { key: 'pzp1', shadow: false });
        cut(ctx, ellipsePts(r * 0.14, r * 0.16, r * 0.09, r * 0.09, 0, 10), '#c83428', { key: 'pzp2', shadow: false });
      } else {
        cut(ctx, rrectPts(-r * 0.52, -r * 0.22, size * 0.52, r * 0.68, 8), palette[1], { key: 'sh' + (o.id || ''), shadow: false, tear: 0.4 });
        ctx.strokeStyle = palette[1]; ctx.lineWidth = Math.max(4, size * 0.06);
        ctx.beginPath(); ctx.arc(0, -r * 0.22, r * 0.26, Math.PI, 0); ctx.stroke();
      }
      ctx.restore();
      if (crack > 0.02) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-r * 0.4, -r * 0.6); ctx.lineTo(-4, -8); ctx.lineTo(r * 0.5, r * 0.4);
        ctx.moveTo(r * 0.4, -r * 0.5); ctx.lineTo(8, 6); ctx.lineTo(-r * 0.45, r * 0.55);
        ctx.stroke();
      }
    } else {
      // Flying shattered paper shards
      const p = seg(crack, 0.55, 1.0);
      const R = RNG('shrd', kind);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * TAU + R.n(0.35);
        const dist = p * (110 + R.r(0, 70));
        const sx = Math.cos(ang) * dist;
        const sy = Math.sin(ang) * dist + p * p * 95;
        ctx.save();
        ctx.translate(sx, sy); ctx.rotate(ang + p * R.r(-3, 3));
        ctx.globalAlpha = 1 - p * 0.7;
        cut(ctx, [[-18, -12], [18, -16], [12, 16], [-14, 10]], i % 2 ? palette[0] : palette[1], { key: 's' + kind + i, sb: 4, tear: 1.4 });
        ctx.restore();
      }
    }

    if (o.label && crack < 0.75) {
      ctx.save();
      ctx.globalAlpha = crack > 0.5 ? (1 - seg(crack, 0.5, 0.75)) : 1;
      ctx.font = '800 22px "MontserratExtraBold", Arial, sans-serif';
      ctx.fillStyle = o.labelColor || '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(o.label === true ? palette[2] : o.label, 0, r + 10);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawKey(ctx, x, y, len, fill, keyId, o = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.rot ?? 0);
    const sc = o.scale ?? 1;
    ctx.scale(sc, sc);
    // Bow (circle) + shaft + teeth
    cut(ctx, ellipsePts(-len * 0.42, 0, len * 0.24, len * 0.24, 0, 20), fill, { key: keyId + 'b', sb: 6, tear: 0.6 });
    cut(ctx, ellipsePts(-len * 0.42, 0, len * 0.09, len * 0.09, 0, 14), o.hole ?? PAL.navy, { key: keyId + 'h', shadow: false, grain: 0.2, tear: 0.2 });
    cut(ctx, rrectPts(-len * 0.22, -len * 0.08, len * 0.68, len * 0.16, 4), fill, { key: keyId + 's', sb: 5, tear: 0.5 });
    const teeth = o.teeth ?? [0.18, 0.34];
    teeth.forEach((tx, ti) => {
      cut(ctx, rrectPts(len * tx, len * 0.06, len * 0.09, len * (ti % 2 ? 0.18 : 0.13), 2), fill, { key: keyId + 't' + ti, sb: 3, tear: 0.3 });
    });
    ctx.restore();
  }

  function drawDoor(ctx, x, y, w, h, fill, label, keyId, o = {}) {
    const open = clamp(o.open ?? 0);
    const locked = o.locked ?? false;
    ctx.save();
    ctx.translate(x, y);
    // Dark interior when open
    cut(ctx, rrectPts(-w / 2, -h / 2, w, h, 14), o.alert ? '#7a1919' : '#181c2e', { key: keyId + 'bg', sb: 8, tear: 0.9 });
    if (open > 0.15) {
      ctx.save();
      ctx.font = `800 ${Math.round(w * 0.22)}px "MontserratExtraBold", Arial, sans-serif`;
      ctx.fillStyle = '#ffdf6b'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('OPEN!', 0, 0);
      ctx.restore();
    }
    // Swinging door leaf (perspective foreshorten)
    const leafW = Math.max(10, w * (1 - open * 0.84));
    ctx.save();
    ctx.translate(-w / 2, 0);
    cut(ctx, rrectPts(0, -h / 2, leafW, h, 12), fill, { key: keyId + 'lf', sb: 7, tear: 0.8 });
    if (leafW > w * 0.45) {
      cut(ctx, ellipsePts(leafW * 0.80, 6, 8, 8, 0, 12), PAL.yellow, { key: keyId + 'kb', sb: 2, tear: 0.2 });
      if (label) {
        ctx.font = `800 ${Math.round(w * 0.17)}px "MontserratExtraBold", Arial, sans-serif`;
        ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, leafW / 2, -h * 0.22);
      }
      if (locked) {
        cut(ctx, rrectPts(leafW / 2 - 14, h * 0.08, 28, 24, 5), PAL.yellow, { key: keyId + 'lk', sb: 3, tear: 0.3 });
      }
    }
    ctx.restore();
    ctx.restore();
  }

  function drawBot(ctx, x, y, sc, t, keyId, o = {}) {
    const leg = Math.sin(t * 22) * 14;
    ctx.save();
    ctx.translate(x, y + Math.abs(Math.sin(t * 22)) * -8);
    ctx.scale(sc * (o.flip ? -1 : 1), sc);
    // Legs
    cut(ctx, capsulePts(-18, 26, -24 + leg, 62, 12), '#525870', { key: keyId + 'l1', sb: 4, tear: 0.3 });
    cut(ctx, capsulePts(18, 26, 24 - leg, 62, 12), '#525870', { key: keyId + 'l2', sb: 4, tear: 0.3 });
    // Antenna
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -48); ctx.lineTo(0, -72); ctx.stroke();
    cut(ctx, ellipsePts(0, -76, 9, 9, 0, 12), '#ff5050', { key: keyId + 'ant', sb: 3 });
    // Head / Body cube
    cut(ctx, rrectPts(-44, -48, 88, 76, 14), '#7c85a6', { key: keyId + 'bd', sb: 8 });
    cut(ctx, rrectPts(-32, -34, 64, 28, 8), '#1d2236', { key: keyId + 'vs', shadow: false });
    // Glowing red scanner eyes
    const scan = Math.sin(t * 10) * 14;
    cut(ctx, ellipsePts(scan, -20, 8, 8, 0, 12), '#ff5959', { key: keyId + 'ey', shadow: false });
    // Key held in arm
    if (o.withKey) {
      drawKey(ctx, 56, 6, 62, PAL.yellow, keyId + 'ky', { rot: -0.2 + Math.sin(t * 14) * 0.15 });
    }
    ctx.restore();
  }

  function drawPhone(ctx, x, y, w, h, keyId, bodyFn) {
    ctx.save();
    ctx.translate(x, y);
    cut(ctx, rrectPts(-w / 2, -h / 2, w, h, 34), '#232635', { key: keyId + 'fr', sb: 14 });
    cut(ctx, rrectPts(-w / 2 + 16, -h / 2 + 24, w - 32, h - 48, 22), '#f7f9fc', { key: keyId + 'sc', shadow: false, grain: 0.3 });
    cut(ctx, rrectPts(-42, -h / 2 + 10, 84, 9, 4), '#3d4157', { key: keyId + 'nt', shadow: false, grain: 0 });
    if (bodyFn) bodyFn(ctx, w - 32, h - 48);
    ctx.restore();
  }

  function drawShield(ctx, x, y, r, fill, keyId, o = {}) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(o.scale ?? 1, o.scale ?? 1);
    cut(ctx, [[0, -r], [r * 0.86, -r * 0.62], [r * 0.72, r * 0.32], [0, r], [-r * 0.72, r * 0.32], [-r * 0.86, -r * 0.62]], fill, { key: keyId + 'o', sb: 10 });
    cut(ctx, [[0, -r * 0.74], [r * 0.64, -r * 0.46], [r * 0.52, r * 0.22], [0, r * 0.74], [-r * 0.52, r * 0.22], [-r * 0.64, -r * 0.46]], o.inner ?? '#fff6d1', { key: keyId + 'i', shadow: false });
    if (o.check) {
      ctx.strokeStyle = PAL.greenD; ctx.lineWidth = Math.max(8, r * 0.16); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(-r * 0.28, 0); ctx.lineTo(-r * 0.05, r * 0.24); ctx.lineTo(r * 0.32, -r * 0.22); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPadlock(ctx, x, y, sz, shut, fill, keyId) {
    ctx.save();
    ctx.translate(x, y);
    const shLift = lerp(-sz * 0.34, 0, shut);
    ctx.strokeStyle = '#d4d8e2'; ctx.lineWidth = Math.max(10, sz * 0.18); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -sz * 0.24 + shLift, sz * 0.32, Math.PI, 0);
    ctx.lineTo(sz * 0.32, 0 + shLift * 0.4);
    ctx.stroke();
    cut(ctx, rrectPts(-sz * 0.5, -sz * 0.12, sz, sz * 0.76, 16), fill, { key: keyId + 'b', sb: 10 });
    cut(ctx, ellipsePts(0, sz * 0.22, sz * 0.12, sz * 0.12, 0, 14), PAL.ink, { key: keyId + 'kh', shadow: false });
    ctx.restore();
  }

  function drawBackdrop(ctx, gt, bgColor, accent, seed) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 1080, 1920);
    // Moving diagonal cut-paper parallax bands (keeps motion rich & continuous)
    ctx.save();
    ctx.fillStyle = accent;
    ctx.translate(540, 720);
    ctx.rotate(-0.32);
    const step = 190;
    const shift = mod(gt * 95, step);
    for (let x = -1300 + shift; x < 1300; x += step) {
      ctx.fillRect(x, -1200, 64, 2400);
    }
    ctx.restore();
    // Drifting paper dot / shape parallax
    const R = RNG('bg', seed);
    ctx.save();
    ctx.fillStyle = accent;
    for (let i = 0; i < 16; i++) {
      const bx = mod(R.r(0, 1080) + gt * R.r(38, 72) * (i % 2 ? 1 : -1), 1180) - 50;
      const by = mod(R.r(0, 1400) + Math.sin(gt * 1.8 + i) * 32, 1440) - 20;
      const rad = R.r(24, 64);
      ctx.beginPath(); ctx.arc(bx, by, rad, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // Soft floor paper strip
    cut(ctx, [[-60, 1345], [1140, 1335], [1140, 1960], [-60, 1960]], '#231b17', { key: 'fl' + seed, tear: 2.2, sb: 16, sy: -6, grain: 0.5 });
  }

  function drawParticles(ctx, gt, count, col, seed) {
    const R = RNG('prt', seed);
    ctx.save();
    ctx.fillStyle = col;
    for (let i = 0; i < count; i++) {
      const x = mod(R.r(60, 1020) + Math.sin(gt * 1.5 + i * 1.7) * 28, 1080);
      const y = mod(R.r(120, 1520) - gt * R.r(24, 58), 1560);
      const sz = R.r(4, 10);
      ctx.globalAlpha = 0.25 + 0.3 * Math.abs(Math.sin(gt * 2 + i));
      ctx.beginPath(); ctx.arc(x, y, sz, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // Captions: 1-4 words, active word yellow (#f6cf55), MontserratExtraBold 86px, 8px dark outline, y=1320
  function drawCaptions(ctx, scene, lt) {
    const words = scene.words || [];
    if (!words.length) return;
    const chunks = [];
    for (let i = 0; i < words.length; i += 3) chunks.push(words.slice(i, i + 3));
    let ch = chunks[chunks.length - 1];
    for (const c of chunks) {
      if (lt <= c[c.length - 1].t1 + 0.14) { ch = c; break; }
    }
    ctx.save();
    ctx.font = '800 84px "MontserratExtraBold", "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const gap = 22;
    const widths = ch.map((w) => ctx.measureText(w.w).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (ch.length - 1);
    const sc = totalW > 860 ? 860 / totalW : 1;
    let cx = 520 - (totalW * sc) / 2;
    const cy = 1368;

    ctx.translate(520, cy); ctx.scale(sc, sc); ctx.translate(-520, -cy);
    for (let i = 0; i < ch.length; i++) {
      const w = ch[i];
      const active = lt >= w.t0 - 0.04 && lt <= w.t1 + 0.08;
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#140e0b';
      ctx.lineWidth = 16; // 8px outline on both sides
      ctx.strokeText(w.w, cx, cy);
      ctx.fillStyle = active ? '#f6cf55' : '#ffffff';
      ctx.fillText(w.w, cx, cy);
      cx += widths[i] + gap;
    }
    ctx.restore();
  }

  function renderSingleScene(ctx, meta, si, fi) {
    const sc = meta.scenes[si];
    const gt = fi / meta.fps;
    const lf = Math.max(0, fi - sc.f0);
    const lt = lf / meta.fps;
    const amp = sc.amp[Math.min(lf, sc.amp.length - 1)] || 0;
    const id = sc.id;

    // Continuous smooth camera motion (never still!)
    const prog = clamp(lt / Math.max(0.2, sc.dur));
    let camScale = 1.01 + 0.08 * EZ.inOut(prog);
    let camX = Math.sin(gt * 2.2 + si) * 18;
    let camY = Math.cos(gt * 1.7 + si) * 13;

    if (id === '07') {
      const pulse = Math.max(0, 1 - mod(lt, 0.95) * 2.5);
      camScale = 1.02 + 0.09 * prog + pulse * 0.035;
    } else if (id === '08' || id === '12') {
      camScale = 1.03 + 0.11 * EZ.out(prog);
    }

    ctx.save();
    ctx.translate(540 + camX, 960 + camY);
    ctx.scale(camScale, camScale);
    ctx.translate(-540, -960);

    if (id === '01') {
      drawBackdrop(ctx, gt, '#171f3b', 'rgba(255,255,255,0.065)', 1);
      // Frame 0 already shows both characters + hook text + all 3 icons above heads!
      drawTapeTag(ctx, '1 PASSWORD', 340, 265, 42, { fill: PAL.yellow, color: PAL.ink, rot: -0.025 });
      drawTapeTag(ctx, '3 ACCOUNTS GONE', 715, 270, 35, { fill: '#e84a43', color: '#ffffff', rot: 0.025 });
      // Three fictional app icons shatter one by one completely clear of heads
      const sh1 = seg(lt, 0.25, 1.45);
      const sh2 = seg(lt, 1.10, 2.30);
      const sh3 = seg(lt, 2.00, 3.20);
      drawAppIcon(ctx, 'mail', 250, 430, 145, { label: true, crack: sh1, rot: -0.04 + Math.sin(gt * 3.8) * 0.05, id: '1m' });
      drawAppIcon(ctx, 'photo', 535, 405, 148, { label: true, crack: sh2, rot: 0.03 + Math.cos(gt * 4.0) * 0.05, id: '1p' });
      drawAppIcon(ctx, 'bank', 820, 430, 145, { label: true, crack: sh3, rot: -0.03 + Math.sin(gt * 3.5) * 0.05, id: '1b' });
      // Both characters clearly visible right from Frame 0 (>35% height)!
      drawCharacter(ctx, 350, 1045, { who: 'toby', age: 22, expr: 'shocked', pose: 'stand', t: gt, scale: 0.88, sweat: true, key: 's1t' });
      drawCharacter(ctx, 750, 1045, { who: 'leo', age: 22, expr: 'sad', pose: 'stand', t: gt, scale: 0.86, key: 's1l' });
      drawParticles(ctx, gt, 20, 'rgba(255,120,100,0.7)', 1);

    } else if (id === '02') {
      drawBackdrop(ctx, gt, '#f4ebd7', 'rgba(224,180,95,0.16)', 2);
      // Giant phone untouched + golden shield + giant "?"
      drawPhone(ctx, 330, 660, 310, 520, 's2ph', (c) => {
        drawAppIcon(c, 'bank', -55, -90, 78, { id: '2b' });
        drawAppIcon(c, 'mail', 55, -90, 78, { id: '2m' });
        drawAppIcon(c, 'photo', 0, 25, 78, { id: '2p' });
      });
      drawShield(ctx, 430, 560, 125, PAL.yellow, 's2sh', { check: true, scale: 0.96 + 0.05 * Math.sin(gt * 4) });
      drawTapeTag(ctx, 'PHONE UNHACKED', 345, 295, 38, { fill: PAL.mint, color: PAL.ink, rot: -0.02 });
      // Giant bouncy "?"
      const qsc = EZ.outBack(seg(lt, 0.15, 0.65));
      ctx.save();
      ctx.translate(760, 460 + Math.sin(gt * 4) * 14); ctx.scale(qsc, qsc);
      ctx.font = '800 220px "MontserratExtraBold", Arial, sans-serif';
      ctx.lineWidth = 18; ctx.strokeStyle = PAL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeText('?', 0, 0); ctx.fillStyle = PAL.orange; ctx.fillText('?', 0, 0);
      ctx.restore();
      drawCharacter(ctx, 740, 1030, { who: 'toby', age: 22, expr: 'shocked', pose: 'stand', t: gt, scale: 0.92, key: 's2t' });
      drawParticles(ctx, gt, 12, 'rgba(236,116,59,0.28)', 2);

    } else if (id === '03') {
      drawBackdrop(ctx, gt, '#fbefcf', 'rgba(236,146,59,0.14)', 3);
      drawTapeTag(ctx, 'SAME KEY x5', 520, 275, 42, { fill: PAL.yellow, color: PAL.ink, rot: 0.015 });
      const apps = [['mail', 'MAIL'], ['photo', 'PHOTO'], ['bank', 'BANK'], ['pizza', 'PIZZA'], ['shop', 'SHOP']];
      apps.forEach(([k, lbl], i) => {
        const pop = EZ.outBack(seg(lt, 0.25 + i * 0.22, 0.60 + i * 0.22));
        const dx = 460 + (i % 3) * 195 + (i >= 3 ? 95 : 0);
        const dy = i < 3 ? 470 : 720;
        ctx.save(); ctx.translate(dx, dy); ctx.scale(pop, pop);
        drawDoor(ctx, 0, 0, 140, 190, i % 2 ? PAL.orange : '#4e67b8', lbl, 's3d' + i);
        drawKey(ctx, 0, 35, 86, PAL.yellow, 's3k' + i, { rot: -0.2 });
        ctx.restore();
      });
      drawCharacter(ctx, 250, 1030, { who: 'toby', age: 22, expr: 'smug', pose: 'tap_head', mouthAmp: amp, t: gt, scale: 0.92, key: 's3t' });
      drawParticles(ctx, gt, 14, 'rgba(246,207,85,0.45)', 3);

    } else if (id === '04') {
      drawBackdrop(ctx, gt, '#fff3e2', 'rgba(217,82,56,0.12)', 4);
      // Red/cream pizzeria awning strip
      for (let i = 0; i < 9; i++) {
        cut(ctx, rrectPts(i * 124 - 10, 200, 120, 74, 16), i % 2 ? '#d95238' : '#fff8ee', { key: 'aw' + i, sb: 6, tear: 0.5 });
      }
      // CrustBox signup form card positioned cleanly right of Toby
      const pop = EZ.outBack(seg(lt, 0.05, 0.5));
      ctx.save(); ctx.translate(675, 625); ctx.scale(pop, pop);
      cut(ctx, rrectPts(-225, -235, 450, 470, 24), '#ffffff', { key: 's4crd', sb: 14 });
      drawAppIcon(ctx, 'pizza', -125, -145, 98, { id: '4pz' });
      ctx.font = '800 34px "MontserratExtraBold", Arial, sans-serif';
      ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.fillText('CrustBox', -58, -155);
      ctx.font = '800 26px "MontserratExtraBold", Arial, sans-serif';
      ctx.fillStyle = '#d95238'; ctx.fillText('50% OFF PIZZA!', -58, -115);
      // Email & password form dots typing in
      cut(ctx, rrectPts(-195, -45, 390, 64, 12), '#f2ece1', { key: 's4em', shadow: false });
      ctx.font = '800 26px "MontserratExtraBold", Arial, sans-serif'; ctx.fillStyle = PAL.ink;
      ctx.fillText('toby@mailbox.app', -172, -11);
      cut(ctx, rrectPts(-195, 40, 390, 70, 12), '#f2ece1', { key: 's4pw', shadow: false });
      const ndots = Math.min(8, Math.floor(seg(lt, 0.9, 2.35) * 9));
      for (let d = 0; d < ndots; d++) {
        cut(ctx, ellipsePts(-162 + d * 40, 75, 11, 11, 0, 12), PAL.ink, { key: 's4d' + d, shadow: false, grain: 0 });
      }
      cut(ctx, rrectPts(-145, 138, 290, 62, 16), PAL.orange, { key: 's4btn', sb: 5 });
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.font = '800 28px "MontserratExtraBold", Arial, sans-serif';
      ctx.fillText('SIGN UP FREE', 0, 170);
      ctx.restore();
      drawTapeTag(ctx, '50% OFF COUPON!', 675, 330, 32, { fill: PAL.yellow, color: PAL.ink, rot: 0.03 });
      drawCharacter(ctx, 225, 1035, { who: 'toby', age: 22, expr: 'happy', pose: 'hold_phone', t: gt, scale: 0.89, key: 's4t' });
      drawParticles(ctx, gt, 10, 'rgba(217,82,56,0.22)', 4);

    } else if (id === '05') {
      drawBackdrop(ctx, gt, '#2b2029', 'rgba(232,74,67,0.16)', 5);
      // Vault cracks & spills cards cleanly right of Toby
      const crackP = seg(lt, 0.15, 0.9);
      ctx.save(); ctx.translate(675, 460);
      cut(ctx, rrectPts(-205, -160, 410, 300, 24), '#575e78', { key: 's5vt', sb: 14 });
      drawAppIcon(ctx, 'pizza', 0, -55, 114, { label: 'CRUSTBOX', id: '5pz', crack: crackP * 0.45 });
      if (crackP > 0.1) {
        ctx.strokeStyle = '#ffdf6b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-20, -155); ctx.lineTo(18, -40); ctx.lineTo(-24, 30); ctx.lineTo(30, 135); ctx.stroke();
      }
      ctx.restore();
      drawTapeTag(ctx, 'DATA BREACH!', 675, 275, 40, { fill: '#e84a43', color: '#ffffff', rot: -0.025, s: EZ.outBack(seg(lt, 0.3, 0.7)) });
      // Spilling leak cards downward
      for (let i = 0; i < 4; i++) {
        const dp = seg(lt, 0.9 + i * 0.32, 2.2 + i * 0.32);
        if (dp <= 0) continue;
        const cx = 565 + (i % 2) * 210 + Math.sin(gt * 3 + i) * 16;
        const cy = lerp(575, 920, EZ.out(dp)) - (3 - i) * 22;
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i % 2 ? 0.08 : -0.08));
        cut(ctx, rrectPts(-130, -45, 260, 90, 12), '#fff8ed', { key: 's5lc' + i, sb: 8 });
        ctx.font = '800 21px "MontserratExtraBold", Arial, sans-serif'; ctx.fillStyle = PAL.ink; ctx.textAlign = 'center';
        ctx.fillText('toby@mailbox.app', 0, -12);
        ctx.fillStyle = '#d95238'; ctx.fillText('•••••••• LEAKED', 0, 20);
        ctx.restore();
      }
      drawCharacter(ctx, 225, 1035, { who: 'toby', age: 22, expr: 'shocked', pose: 'stand', t: gt, scale: 0.89, key: 's5t' });
      drawParticles(ctx, gt, 16, 'rgba(255,100,90,0.45)', 5);

    } else if (id === '06') {
      drawBackdrop(ctx, gt, '#182144', 'rgba(110,199,190,0.10)', 6);
      // Spinning attempt counter at top
      const tries = Math.floor(lerp(12, 14820, EZ.out(seg(lt, 0.2, 2.6))));
      drawTapeTag(ctx, `BOT TRIES: ${tries.toLocaleString()}`, 540, 280, 40, { fill: '#ffdf6b', color: PAL.ink, rot: -0.015 });
      // Row of 4 doors + bot sprinting door to door
      const dLabels = ['MAIL', 'PHOTO', 'BANK', 'SHOP'];
      const dCols = ['#3c82e6', '#c85598', '#349a68', '#e09432'];
      for (let i = 0; i < 4; i++) {
        drawDoor(ctx, 220 + i * 210, 560, 155, 220, dCols[i], dLabels[i], 's6d' + i);
      }
      const bx = lerp(190, 880, EZ.inOut(seg(lt, 0.1, 2.75)));
      drawBot(ctx, bx, 640, 1.15, gt, 's6bot', { withKey: true });
      // Oblivious Toby walking below checking phone
      drawCharacter(ctx, 280 + Math.sin(gt * 1.8) * 35, 1040, { who: 'toby', age: 22, expr: 'happy', pose: 'walk', t: gt, scale: 0.90, key: 's6t' });
      drawParticles(ctx, gt, 16, 'rgba(255,215,90,0.40)', 6);

    } else if (id === '07') {
      const flash = Math.max(0, Math.sin(gt * 18)) * 0.16;
      drawBackdrop(ctx, gt, '#4a171c', `rgba(255,80,70,${0.18 + flash})`, 7);
      const o1 = EZ.outBack(seg(lt, 0.15, 0.55));
      const o2 = EZ.outBack(seg(lt, 1.15, 1.55));
      const o3 = EZ.outBack(seg(lt, 2.15, 2.55));
      drawDoor(ctx, 230, 455, 200, 240, '#3c82e6', 'MAILBOX', 's7d1', { open: o1, alert: true });
      drawDoor(ctx, 530, 435, 200, 240, '#c85598', 'PHOTOAPP', 's7d2', { open: o2, alert: true });
      drawDoor(ctx, 830, 455, 200, 240, '#349a68', 'MINTVAULT', 's7d3', { open: o3, alert: true });
      if (o1 > 0.2) drawTapeTag(ctx, 'BREACHED', 230, 280, 30, { fill: '#ff4f49', color: '#fff', rot: -0.05 });
      if (o2 > 0.2) drawTapeTag(ctx, 'BREACHED', 530, 260, 30, { fill: '#ff4f49', color: '#fff', rot: 0.03 });
      if (o3 > 0.2) drawTapeTag(ctx, 'DRAINED!', 830, 280, 30, { fill: '#ffdf6b', color: PAL.ink, rot: 0.04 });
      drawCharacter(ctx, 530, 1045, { who: 'toby', age: 22, expr: 'shocked', pose: 'stand', t: gt, scale: 0.90, sweat: true, key: 's7t' });
      drawParticles(ctx, gt, 18, 'rgba(255,95,85,0.55)', 7);

    } else if (id === '08') {
      drawBackdrop(ctx, gt, '#e35c4b', 'rgba(255,255,255,0.12)', 8);
      drawPhone(ctx, 715, 620, 360, 580, 's8ph', (c) => {
        const alerts = [
          ['NEW LOGIN', '#ff4f49'],
          ['PASS CHANGED', '#ff7a33'],
          ['TRANSFER SENT', '#d9342b'],
          ['LOCKED OUT!', '#232635'],
        ];
        alerts.forEach(([txt, col], idx) => {
          const ap = EZ.outBack(seg(lt, idx * 0.22, idx * 0.22 + 0.35));
          c.save(); c.translate(0, -165 + idx * 108); c.scale(ap, ap);
          cut(c, rrectPts(-145, -38, 290, 76, 12), col, { key: 's8al' + idx, sb: 6 });
          c.font = '800 26px "MontserratExtraBold", Arial, sans-serif';
          c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(txt, 0, 2);
          c.restore();
        });
      });
      drawTapeTag(ctx, '4 ALERTS!', 715, 275, 40, { fill: PAL.yellow, color: PAL.ink, rot: 0.03 });
      drawCharacter(ctx, 305, 1035, { who: 'toby', age: 22, expr: 'shocked', pose: 'facepalm', mouthAmp: amp, t: gt, scale: 0.94, sweat: true, key: 's8t' });
      drawParticles(ctx, gt, 16, 'rgba(255,240,180,0.45)', 8);

    } else if (id === '09') {
      drawBackdrop(ctx, gt, '#e2f2e8', 'rgba(57,116,63,0.12)', 9);
      drawTapeTag(ctx, 'SAME LEAK • LOST: 0', 540, 275, 38, { fill: PAL.teal, color: '#ffffff', rot: -0.02 });
      // Locked green doors deflecting bot!
      drawDoor(ctx, 640, 560, 170, 250, PAL.green, 'MAIL', 's9d1', { locked: true });
      drawDoor(ctx, 845, 560, 170, 250, PAL.teal, 'BANK', 's9d2', { locked: true });
      // Bot flies in rapidly, bounces backward with comic starburst!
      const hitT = mod(lt, 1.0);
      const bx = hitT < 0.42 ? lerp(410, 620, EZ.out(hitT / 0.42)) : lerp(620, 405, EZ.out((hitT - 0.42) / 0.58));
      drawBot(ctx, bx, 695 - Math.sin(clamp(hitT) * Math.PI) * 75, 0.98, gt, 's9bot', { withKey: true });
      if (hitT > 0.35 && hitT < 0.72) {
        drawTapeTag(ctx, 'BLOCKED!', 540, 395, 34, { fill: PAL.yellow, color: PAL.ink, rot: 0.06 });
      }
      drawCharacter(ctx, 255, 1035, { who: 'leo', age: 22, expr: 'happy', pose: 'sip_chai', t: gt, scale: 0.91, key: 's9l' });
      drawParticles(ctx, gt, 18, 'rgba(47,158,149,0.38)', 9);

    } else if (id === '10') {
      drawBackdrop(ctx, gt, '#d7f0eb', 'rgba(29,113,106,0.12)', 10);
      drawTapeTag(ctx, '5 UNIQUE PASSWORDS', 560, 265, 36, { fill: PAL.navy, color: '#ffffff', rot: -0.02 });
      const keyCols = ['#3c82e6', '#c85598', '#349a68', '#d95238', '#e09432'];
      for (let i = 0; i < 5; i++) {
        const kp = EZ.outBack(seg(lt, 0.12 + i * 0.18, 0.45 + i * 0.18));
        const kx = 480 + (i % 3) * 195 + (i >= 3 ? 95 : 0);
        const ky = (i < 3 ? 415 : 550) + Math.sin(gt * 4.5 + i) * 8;
        drawKey(ctx, kx, ky, 128, keyCols[i], 's10k' + i, { scale: kp, rot: -0.18 + Math.sin(gt * 3.8 + i) * 0.12, teeth: [0.14 + i * 0.03, 0.30 + (i % 2) * 0.06] });
      }
      // Pulsing protection halo behind 2FA padlock
      const lockShut = EZ.out(seg(lt, 1.35, 1.9));
      const ringR = 115 + Math.sin(gt * 6) * 14;
      ctx.save(); ctx.strokeStyle = 'rgba(57,116,63,0.28)'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(730, 790, ringR, 0, TAU); ctx.stroke(); ctx.restore();
      drawPadlock(ctx, 730, 790, 145, lockShut, PAL.yellow, 's10lk');
      drawTapeTag(ctx, '2-STEP LOCKED', 730, 940, 34, { fill: PAL.green, color: '#ffffff', rot: 0.025, s: EZ.outBack(seg(lt, 1.65, 2.15)) });
      drawCharacter(ctx, 255, 1035, { who: 'leo', age: 22, expr: 'proud', pose: 'point', mouthAmp: amp, t: gt, scale: 0.90, key: 's10l' });
      drawParticles(ctx, gt, 18, 'rgba(47,158,149,0.40)', 10);

    } else if (id === '11') {
      drawBackdrop(ctx, gt, '#faf2df', 'rgba(47,158,149,0.12)', 11);
      // Two-item taped checklist board cleanly right of Leo
      ctx.save(); ctx.translate(675, 560);
      cut(ctx, rrectPts(-235, -220, 470, 430, 20), '#ffffff', { key: 's11bd', sb: 14 });
      const items = [
        ['1. PASSWORD MANAGER', seg(lt, 0.35, 0.8), lt < 1.75],
        ['2. TWO-STEP LOGIN', seg(lt, 1.75, 2.2), lt >= 1.75],
      ];
      items.forEach(([txt, ck, activeRow], idx) => {
        const y = -70 + idx * 145;
        if (activeRow) {
          const pulse = 0.14 + 0.08 * Math.sin(gt * 9);
          cut(ctx, rrectPts(-210, y - 56, 420, 96, 14), `rgba(90,160,90,${pulse})`, { key: 's11hl' + idx, shadow: false, grain: 0, tear: 0.4 });
        }
        cut(ctx, rrectPts(-195, y - 40, 64, 64, 12), ck > 0.4 ? PAL.green : '#ece4d4', { key: 's11bx' + idx, sb: 4 });
        if (ck > 0.2) {
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          ctx.beginPath(); ctx.moveTo(-178, y - 6); ctx.lineTo(-163, y + 10); ctx.lineTo(-144, y - 20); ctx.stroke();
        }
        ctx.font = '800 26px "MontserratExtraBold", Arial, sans-serif';
        ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, -116, y - 8);
      });
      ctx.restore();
      drawTapeTag(ctx, 'TONIGHT!', 675, 285, 44, { fill: PAL.yellow, color: PAL.ink, rot: -0.025 + Math.sin(gt * 5) * 0.02, s: EZ.outBack(seg(lt, 2.65, 3.15)) });
      drawCharacter(ctx, 225, 1035, { who: 'leo', age: 22, expr: 'proud', pose: 'point', t: gt, scale: 0.89, key: 's11l' });
      drawParticles(ctx, gt, 20, 'rgba(90,160,90,0.42)', 11);

    } else if (id === '12') {
      drawBackdrop(ctx, gt, '#171f3b', 'rgba(255,255,255,0.08)', 12);
      drawTapeTag(ctx, 'STILL USING 1 PASSWORD?', 540, 265, 38, { fill: '#e84a43', color: '#ffffff', rot: -0.02 });
      drawKey(ctx, 540, 380 + Math.sin(gt * 6) * 14, 210, PAL.yellow, 's12k', { rot: Math.sin(gt * 4) * 0.14 });
      const sw = seg(lt, Math.max(0.2, sc.dur - 0.5), sc.dur);
      drawAppIcon(ctx, 'mail', 240, 505 + Math.sin(gt * 4) * 10, 130, { rot: -0.06 + sw * 0.18, id: '12m' });
      drawAppIcon(ctx, 'photo', 535, 500 + Math.cos(gt * 4.5) * 10, 125, { rot: 0.04 - sw * 0.16, id: '12p' });
      drawAppIcon(ctx, 'bank', 830, 505 + Math.sin(gt * 4.2) * 10, 130, { rot: 0.06 - sw * 0.18, id: '12b' });
      drawCharacter(ctx, 520 + Math.sin(gt * 28) * 3, 1045, { who: 'toby', age: 22, expr: 'shocked', pose: 'hold_phone', t: gt, scale: 0.91, sweat: true, key: 's12t' });
      drawParticles(ctx, gt, 22, 'rgba(255,140,110,0.6)', 12);
    }

    ctx.restore(); // end camera transform

    // Crisp word-synced captions above UI bottom margin (NO money disclaimer)
    drawCaptions(ctx, sc, lt);
  }

  // Smooth 8-frame paper swipe transition between scenes (no blank frames!)
  const TRANS_FRAMES = 8;
  window.renderVideoFrame = function (fi, meta) {
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    let si = meta.scenes.findIndex((s) => fi >= s.f0 && fi < s.f1);
    if (si < 0) si = meta.scenes.length - 1;
    const sc = meta.scenes[si];

    renderSingleScene(ctx, meta, si, fi);

    // 8-frame incoming paper swipe from previous scene (skip Scene 0 so Frame 0 is clean!)
    if (si > 0 && fi - sc.f0 < TRANS_FRAMES) {
      const p = EZ.inOut((fi - sc.f0) / TRANS_FRAMES);
      const splitX = p * 1080;
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, 1080 - splitX, 1920);
      ctx.clip();
      renderSingleScene(ctx, meta, si - 1, fi);
      ctx.restore();
      // Crisp paper tear edge shadow during swipe
      ctx.save();
      ctx.fillStyle = 'rgba(20,12,8,0.28)';
      ctx.fillRect(splitX - 10, 0, 20, 1920);
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(splitX - 4, 0, 8, 1920);
      ctx.restore();
    }
  };
})();
