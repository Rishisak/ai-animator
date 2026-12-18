// =====================================================================
//  visual_fx.js — AI Animator 2.0 Layered Stage Environments, Props,
//  Motion Transitions, and Active-Pill Captions
// =====================================================================
(() => {
  const { TAU, clamp, lerp, seg, mod, EZ, RNG, PAL, rrectPts, ellipsePts, cut, drawTapeTag } = window.RIG;

  // 3-Plane Layered Studio/Room Backdrop with radial spotlight, sunbeams, horizon architecture, and counter shelf
  function drawStageBackdrop(ctx, gt, o = {}) {
    const sky = o.sky || '#1a2342';
    const wall = o.wall || 'rgba(255,255,255,0.06)';
    const hill = o.hill || 'rgba(255,255,255,0.09)';
    const floorTop = o.floorTop || '#352924';
    const floorBot = o.floorBot || '#1e1612';
    const seed = o.seed || 1;
    const beam = o.beam !== false;

    // 1. Base sky/wall gradient
    const g = ctx.createLinearGradient(0, 0, 0, 1340);
    g.addColorStop(0, sky);
    g.addColorStop(1, o.skyLow || sky);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1080, 1920);

    // 2. Soft diagonal studio light beams (slow parallax drift)
    if (beam) {
      ctx.save();
      ctx.fillStyle = wall;
      for (let i = 0; i < 3; i++) {
        const bx = mod(120 + i * 380 + gt * (24 + i * 8), 1400) - 200;
        ctx.beginPath();
        ctx.moveTo(bx, 0); ctx.lineTo(bx + 150, 0);
        ctx.lineTo(bx - 190, 1350); ctx.lineTo(bx - 360, 1350);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }

    // 3. Distant cut-paper architectural / hillside silhouettes (parallax!)
    const px = mod(gt * 35, 1080);
    ctx.save();
    for (let rep = -1; rep <= 1; rep++) {
      const ox = rep * 1080 - px * 0.4;
      const pts = [
        [ox - 40, 1320],
        [ox + 90, 1060], [ox + 280, 1130], [ox + 490, 990],
        [ox + 710, 1120], [ox + 910, 1030], [ox + 1120, 1140], [ox + 1120, 1320],
      ];
      cut(ctx, pts, hill, { key: 'v2hl' + seed + rep, shadow: false, tear: 1.8, grain: 0.4, shade: false });
    }
    ctx.restore();

    // 4. Subtle drifting studio shapes
    const R = RNG('v2st', seed);
    ctx.save();
    ctx.fillStyle = o.dots || 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 12; i++) {
      const x = mod(R.r(0, 1080) + gt * R.r(28, 55) * (i % 2 ? 1 : -1), 1160) - 40;
      const y = mod(R.r(140, 1160) + Math.sin(gt * 1.4 + i) * 26, 1200);
      ctx.beginPath(); ctx.arc(x, y, R.r(18, 46), 0, TAU); ctx.fill();
    }
    ctx.restore();

    // 5. Warm center studio radial glow + corner vignette (spotlight depth!)
    const spot = ctx.createRadialGradient(540, 680, 60, 540, 720, 760);
    spot.addColorStop(0, o.glow || 'rgba(255,250,235,0.14)');
    spot.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, 1080, 1340);

    // 6. Layered cut-paper stage counter / floor lip
    cut(ctx, [[-80, 1272], [1160, 1264], [1160, 1335], [-80, 1335]], floorTop, { key: 'v2flT' + seed, tear: 1.8, sb: 14, sy: -5, grain: 0.5 });
    cut(ctx, [[-80, 1322], [1160, 1316], [1160, 1980], [-80, 1980]], floorBot, { key: 'v2flB' + seed, tear: 1.2, shadow: false, grain: 0.5 });
  }

  // Hand-crafted layered paper cut-out product illustrations (sneaker, watch, jacket)
  function drawIllustratedItem(ctx, kind, x, y, sc, keyId) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    if (kind === 'sneaker') {
      cut(ctx, [[-56, 22], [58, 22], [62, 36], [-56, 36]], '#ffffff', { key: keyId + 'sl', sb: 4, tear: 0.5 });
      cut(ctx, [[-52, 22], [-44, -22], [-10, -26], [14, -4], [52, 2], [56, 22]], PAL.orange, { key: keyId + 'bd', sb: 6, tear: 0.7 });
      cut(ctx, [[-36, 4], [10, 4], [24, 16], [-32, 16]], '#ffffff', { key: keyId + 'st', shadow: false, tear: 0.3 });
    } else if (kind === 'watch') {
      cut(ctx, rrectPts(-18, -56, 36, 112, 8), '#3b4259', { key: keyId + 'wb', sb: 4 });
      cut(ctx, ellipsePts(0, 0, 34, 34, 0, 20), PAL.yellow, { key: keyId + 'wc', sb: 6 });
      cut(ctx, ellipsePts(0, 0, 25, 25, 0, 18), '#fffdf8', { key: keyId + 'wd', shadow: false });
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -14); ctx.moveTo(0, 0); ctx.lineTo(12, 6); ctx.stroke();
    } else {
      // jacket
      cut(ctx, [[-44, -36], [-16, -44], [16, -44], [44, -36], [56, 18], [34, 24], [28, -8], [26, 42], [-26, 42], [-28, -8], [-34, 24], [-56, 18]], PAL.teal, { key: keyId + 'jk', sb: 6, tear: 0.7 });
      cut(ctx, rrectPts(-5, -42, 10, 82, 3), PAL.tealD, { key: keyId + 'jz', shadow: false });
    }
    ctx.restore();
  }

  // Cut-paper glass savings jar with rising coin fill and specular shine
  function drawGlassJar(ctx, x, y, w, h, fillFrac, amountLabel, keyId) {
    ctx.save();
    ctx.translate(x, y);
    // Jar body & rim
    cut(ctx, rrectPts(-w / 2, -h / 2 + 24, w, h - 24, 34), 'rgba(218, 242, 246, 0.88)', { key: keyId + 'gl', sb: 14, line: '#92c4cc', lw: 5 });
    cut(ctx, rrectPts(-w * 0.38, -h / 2, w * 0.76, 36, 10), PAL.wood, { key: keyId + 'lid', sb: 6 });
    // Rising gold coins fill inside jar
    const fh = Math.max(0, (h - 56) * clamp(fillFrac));
    if (fh > 6) {
      cut(ctx, rrectPts(-w / 2 + 16, h / 2 - 14 - fh, w - 32, fh, 20), PAL.yellow, { key: keyId + 'gld', sb: 4, tear: 0.8 });
    }
    // Specular paper highlight stripe
    cut(ctx, rrectPts(-w / 2 + 22, -h / 2 + 54, 18, h - 100, 8), 'rgba(255,255,255,0.65)', { key: keyId + 'sh', shadow: false, grain: 0 });
    if (amountLabel) {
      drawTapeTag(ctx, amountLabel, 0, -h / 2 - 42, 36, { fill: PAL.green, color: '#ffffff', rot: -0.02 });
    }
    ctx.restore();
  }

  // Comic callout badge (!, ?, bulb)
  function drawCallout(ctx, str, x, y, fill, s, rot, keyId) {
    if (s <= 0.02) return;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    cut(ctx, ellipsePts(0, 0, 56, 46, 0, 22), fill, { key: keyId + 'bg', sb: 10 });
    cut(ctx, [[-18, 36], [-32, 62], [-2, 42]], fill, { key: keyId + 'tl', shadow: false, tear: 0.4 });
    ctx.font = '800 50px "MontserratExtraBold", Arial, sans-serif';
    ctx.fillStyle = PAL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, 0, 2);
    ctx.restore();
  }

  // V2 Captions: crisp rounded highlight pill behind active word + 1.1x pop scale
  function drawV2Captions(ctx, scene, lt, platformCfg) {
    const words = scene.words || [];
    if (!words.length) return;
    const capCfg = (platformCfg && platformCfg.caption) || {};
    const perChunk = capCfg.words_per_chunk || 3;
    const activeCol = capCfg.active_color || '#f6cf55';
    const cy = capCfg.y || 1340;
    const fsize = Math.max(80, capCfg.size_px || 84);

    const chunks = [];
    for (let i = 0; i < words.length; i += perChunk) chunks.push(words.slice(i, i + perChunk));
    let ch = chunks[chunks.length - 1];
    for (const c of chunks) {
      if (lt <= c[c.length - 1].t1 + 0.14) { ch = c; break; }
    }
    ctx.save();
    ctx.font = `800 ${fsize}px "MontserratExtraBold", "Segoe UI", Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const gap = 26;
    const widths = ch.map((w) => ctx.measureText(w.w).width);
    const totalW = widths.reduce((a, b) => a + b, 0) + gap * (ch.length - 1);
    const sc = totalW > 800 ? 800 / totalW : 1;
    let cx = 520 - (totalW * sc) / 2;

    ctx.translate(520, cy); ctx.scale(sc, sc); ctx.translate(-520, -cy);
    for (let i = 0; i < ch.length; i++) {
      const w = ch[i];
      const active = lt >= w.t0 - 0.04 && lt <= w.t1 + 0.08;
      const wMid = cx + widths[i] / 2;
      ctx.save();
      ctx.translate(wMid, cy);
      if (active) {
        ctx.scale(1.09, 1.09);
        ctx.fillStyle = 'rgba(246, 207, 85, 0.22)';
        ctx.beginPath();
        ctx.roundRect(-widths[i] / 2 - 14, -fsize * 0.56, widths[i] + 28, fsize * 1.12, 18);
        ctx.fill();
      }
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#140e0b';
      ctx.lineWidth = (capCfg.outline_px || 8) * 2;
      ctx.strokeText(w.w, 0, 0);
      ctx.fillStyle = active ? activeCol : (capCfg.inactive_color || '#ffffff');
      ctx.fillText(w.w, 0, 0);
      ctx.restore();
      cx += widths[i] + gap;
    }
    ctx.restore();
  }

  // V2 Multi-Mode Transitions: paper_tear, paper_whip, iris_zoom, paper_swipe
  function renderV2Transition(ctx, drawSceneFn, meta, si, fi, storyboard) {
    if (si <= 0) return;
    const sc = meta.scenes[si];
    const sbScene = storyboard && storyboard.scenes ? storyboard.scenes[si] : null;
    const tr = (sbScene && sbScene.transition_in) ? sbScene.transition_in : { type: 'paper_swipe', frames: 8 };
    const tf = tr.frames || 8;
    const lf = fi - sc.f0;
    if (tf <= 0 || lf >= tf) return;

    const p = EZ.inOut(lf / tf);
    const kind = tr.type || 'paper_swipe';

    if (kind === 'paper_tear') {
      const splitX = p * 1160 - 40;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(splitX, 0);
      for (let y = 0; y <= 1920; y += 80) {
        ctx.lineTo(splitX + Math.sin(y * 0.05 + si) * 22, y);
      }
      ctx.lineTo(1160, 1920); ctx.lineTo(1160, 0); ctx.closePath(); ctx.clip();
      drawSceneFn(ctx, meta, si - 1, fi, storyboard);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = '#fbf6ea'; ctx.lineWidth = 10;
      ctx.beginPath();
      for (let y = 0; y <= 1920; y += 80) {
        const px = splitX + Math.sin(y * 0.05 + si) * 22;
        if (y === 0) ctx.moveTo(px, y); else ctx.lineTo(px, y);
      }
      ctx.stroke();
      ctx.restore();
    } else if (kind === 'match_cut' || kind === 'iris_zoom') {
      // Smooth circular paper reveal opening outward from center
      ctx.save();
      const rad = lerp(1280, 0, p);
      ctx.beginPath(); ctx.rect(0, 0, 1080, 1920);
      ctx.arc(540, 820, rad, 0, TAU, true);
      ctx.clip();
      ctx.restore();
      // Keep simple crisp cross-fade/swipe fallback so outgoing is clipped outside expanding circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(540, 820, lerp(120, 1280, p), 0, TAU);
      // Paint outgoing only outside the growing hole using evenodd clip
      ctx.rect(0, 0, 1080, 1920);
      ctx.clip('evenodd');
      drawSceneFn(ctx, meta, si - 1, fi, storyboard);
      ctx.restore();
    } else {
      const splitX = p * 1080;
      ctx.save(); ctx.beginPath(); ctx.rect(splitX, 0, 1080 - splitX, 1920); ctx.clip();
      drawSceneFn(ctx, meta, si - 1, fi, storyboard);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = 'rgba(20,12,8,0.28)'; ctx.fillRect(splitX - 10, 0, 20, 1920);
      ctx.fillStyle = '#fbf6ea'; ctx.fillRect(splitX - 4, 0, 8, 1920);
      ctx.restore();
    }
  }

  window.VFX = { drawStageBackdrop, drawIllustratedItem, drawGlassJar, drawCallout, drawV2Captions, renderV2Transition };
})();
