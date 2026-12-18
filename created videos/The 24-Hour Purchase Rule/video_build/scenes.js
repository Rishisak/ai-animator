// =====================================================================
//  scenes.js — "The 24-Hour Purchase Rule" (V2 Visual Showcase)
//  Uses shared templates/rig.js + templates/visual_fx.js + registry.js
//  Features: 3-plane stage depth, cast shoe shadows, eye tracking, close-up framing,
//  hand-crafted sneaker/watch/jacket cut-out props, glass coin jar, active-pill captions.
// =====================================================================
(() => {
  const { TAU, clamp, lerp, seg, mod, EZ, RNG, PAL, rrectPts, ellipsePts, cut, drawTapeTag, drawCoinStack } = window.RIG;
  const { drawStageBackdrop, drawIllustratedItem, drawGlassJar, drawCallout, drawV2Captions, renderV2Transition } = window.VFX;
  const drawChar = (ctx, who, x, y, opts) => window.CHAR_REGISTRY.draw(ctx, who, x, y, opts);

  function drawParticles(ctx, gt, count, col, seed) {
    const R = RNG('v2prt', seed);
    ctx.save();
    ctx.fillStyle = col;
    for (let i = 0; i < count; i++) {
      const x = mod(R.r(70, 990) + Math.sin(gt * 1.5 + i * 1.7) * 26, 1080);
      const y = mod(R.r(180, 1230) - gt * R.r(24, 54), 1260);
      ctx.globalAlpha = 0.30 + 0.35 * Math.abs(Math.sin(gt * 2.2 + i));
      ctx.beginPath(); ctx.arc(x, y, R.r(4, 10), 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawProductCard(ctx, kind, x, y, title, price, col, stamp, keyId) {
    ctx.save();
    ctx.translate(x, y);
    cut(ctx, rrectPts(-195, -78, 390, 156, 20), '#ffffff', { key: keyId + 'bg', sb: 12 });
    cut(ctx, rrectPts(-178, -62, 128, 124, 14), '#f4f0e6', { key: keyId + 'ibx', shadow: false });
    drawIllustratedItem(ctx, kind, -114, 0, 0.95, keyId + 'it');
    cut(ctx, rrectPts(-34, -58, 212, 42, 8), col, { key: keyId + 'hd', shadow: false });
    ctx.font = '800 22px "MontserratExtraBold", Arial, sans-serif';
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(title, 72, -37);
    ctx.font = '800 34px "MontserratExtraBold", Arial, sans-serif';
    ctx.fillStyle = PAL.ink; ctx.fillText(price, 72, 24);
    if (stamp) {
      drawTapeTag(ctx, stamp, 40, 2, 28, { fill: '#e84a43', color: '#ffffff', rot: -0.07 });
    }
    ctx.restore();
  }

  function drawClockDial(ctx, x, y, r, angle, keyId) {
    ctx.save();
    ctx.translate(x, y);
    cut(ctx, ellipsePts(0, 0, r, r, 0, 24), PAL.navy, { key: keyId + 'o', sb: 12 });
    cut(ctx, ellipsePts(0, 0, r * 0.84, r * 0.84, 0, 22), '#fffdf6', { key: keyId + 'i', shadow: false });
    ctx.strokeStyle = PAL.ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(angle) * r * 0.56, Math.sin(angle) * r * 0.56); ctx.stroke();
    ctx.strokeStyle = PAL.orange; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(angle * 0.25) * r * 0.36, Math.sin(angle * 0.25) * r * 0.36); ctx.stroke();
    ctx.restore();
  }

  const STAGES = {
    '01': { sky: '#182140', skyLow: '#253159', hill: 'rgba(110,199,190,0.12)', floorTop: '#3a2c26', floorBot: '#1d1512' },
    '02': { sky: '#fbf0dc', skyLow: '#f3dfc0', hill: 'rgba(236,116,59,0.13)', floorTop: '#c4834b', floorBot: '#291f1a' },
    '03': { sky: '#dcf1ea', skyLow: '#c5e6dc', hill: 'rgba(47,158,149,0.15)', floorTop: '#6b4d38', floorBot: '#1d1714' },
    '04': { sky: '#f8e6cb', skyLow: '#f1cda4', hill: 'rgba(232,74,67,0.14)', floorTop: '#8f5528', floorBot: '#241a15' },
    '05': { sky: '#2a2233', skyLow: '#3c2b3d', hill: 'rgba(246,207,85,0.10)', floorTop: '#47362e', floorBot: '#1c1512' },
    '06': { sky: '#ece8f6', skyLow: '#dcd6ee', hill: 'rgba(82,98,142,0.13)', floorTop: '#635247', floorBot: '#1f1815' },
    '07': { sky: '#dff2e5', skyLow: '#c6e6cf', hill: 'rgba(57,116,63,0.14)', floorTop: '#78543a', floorBot: '#1b1613' },
    '08': { sky: '#fbf3de', skyLow: '#f4e6c2', hill: 'rgba(90,160,90,0.14)', floorTop: '#5e4636', floorBot: '#1b1512' },
  };

  function renderSingleScene(ctx, meta, si, fi) {
    const sc = meta.scenes[si];
    const gt = fi / meta.fps;
    const lf = Math.max(0, fi - sc.f0);
    const lt = lf / meta.fps;
    const amp = sc.amp[Math.min(lf, sc.amp.length - 1)] || 0;
    const id = sc.id;
    const prog = clamp(lt / Math.max(0.2, sc.dur));

    // Shot framing variety: wide/medium shots vs tight emotional close-ups!
    let camScale = 1.01 + 0.08 * EZ.inOut(prog);
    let focusX = 540, focusY = 960;
    let camX = Math.sin(gt * 2.0 + si) * 14;
    let camY = Math.cos(gt * 1.5 + si) * 10;

    if (id === '04') {
      // Dramatic FOMO reaction close-up on upper torso & face!
      camScale = 1.24 + 0.14 * EZ.out(prog);
      focusX = 480; focusY = 740;
    } else if (id === '06') {
      // Tight mid-close realization shot
      camScale = 1.12 + 0.10 * EZ.inOut(prog);
      focusX = 490; focusY = 760;
    }

    ctx.save();
    ctx.translate(focusX + camX, focusY + camY);
    ctx.scale(camScale, camScale);
    ctx.translate(-focusX, -focusY);

    const st = STAGES[id] || STAGES['01'];
    drawStageBackdrop(ctx, gt, { ...st, seed: si + 1 });

    if (id === '01') {
      drawTapeTag(ctx, 'THE 24-HOUR RULE', 325, 270, 36, { fill: PAL.yellow, color: PAL.ink, rot: -0.02 });
      drawTapeTag(ctx, 'SAVE ₹50,000', 760, 275, 34, { fill: PAL.green, color: '#ffffff', rot: 0.025 });
      drawClockDial(ctx, 535, 445, 86, gt * 3.8, 's1ck');
      drawChar(ctx, 'toby', 330, 965, { age: 22, expr: 'shocked', pose: 'hold_phone', lookX: 0.85, lookY: -0.3, t: gt, scale: 0.89, key: 's1t' });
      drawChar(ctx, 'leo', 750, 965, { age: 22, expr: 'happy', pose: 'think_chin', lookX: -0.7, t: gt, scale: 0.88, key: 's1l' });
      drawParticles(ctx, gt, 18, 'rgba(246,207,85,0.55)', 1);

    } else if (id === '02') {
      drawTapeTag(ctx, '50% OFF FLASH SALE!', 540, 270, 38, { fill: '#e84a43', color: '#ffffff', rot: -0.02 });
      drawProductCard(ctx, 'sneaker', 675, 515, 'PRO SNEAKERS', '₹4,999 TODAY', PAL.orange, null, 's2ct');
      const secLeft = Math.max(120, Math.floor(lerp(599, 120, prog)));
      drawTapeTag(ctx, `ENDS IN ${String(Math.floor(secLeft / 60)).padStart(2, '0')}:${String(secLeft % 60).padStart(2, '0')}`, 675, 675, 32, { fill: PAL.yellow, color: PAL.ink, rot: 0.02 });
      drawChar(ctx, 'toby', 255, 965, { age: 22, expr: 'smug', pose: 'hold_phone', lookX: 0.9, lookY: -0.3, mouthAmp: amp, t: gt, scale: 0.90, key: 's2t' });
      drawParticles(ctx, gt, 14, 'rgba(236,116,59,0.34)', 2);

    } else if (id === '03') {
      drawTapeTag(ctx, 'SLEEP ON IT FIRST', 540, 270, 38, { fill: PAL.teal, color: '#ffffff', rot: 0.015 });
      drawClockDial(ctx, 700, 505, 106, gt * 2.5, 's3ck');
      drawTapeTag(ctx, 'WAIT 24H', 700, 680, 36, { fill: PAL.yellow, color: PAL.ink, rot: -0.02 });
      const pose3 = lt < 1.2 ? 'think_chin' : 'point';
      drawChar(ctx, 'leo', 265, 965, { age: 22, expr: 'happy', pose: pose3, lookX: 0.85, lookY: -0.2, mouthAmp: amp, t: gt, scale: 0.90, key: 's3l' });
      drawParticles(ctx, gt, 14, 'rgba(47,158,149,0.36)', 3);

    } else if (id === '04') {
      drawTapeTag(ctx, 'FOMO PANIC!', 535, 325, 38, { fill: '#e84a43', color: '#ffffff', rot: -0.025 });
      const qsc = EZ.outBack(seg(lt, 0.08, 0.45));
      drawCallout(ctx, '?!', 705, 495 + Math.sin(gt * 5) * 10, PAL.yellow, qsc * 1.15, 0.08, 's4cl');
      drawChar(ctx, 'toby', 385, 995, { age: 22, expr: 'shocked', pose: 'shock_hands', lookX: 0.8, lookY: -0.35, mouthAmp: amp, t: gt, scale: 0.93, sweat: true, key: 's4t' });
      drawParticles(ctx, gt, 16, 'rgba(236,116,59,0.38)', 4);

    } else if (id === '05') {
      const day = Math.min(7, 1 + Math.floor(seg(lt, 0.15, 1.55) * 7));
      drawTapeTag(ctx, `DAY ${day} LATER...`, 665, 265, 38, { fill: PAL.yellow, color: PAL.ink, rot: 0.02 });
      const items = [
        ['sneaker', 'CART #1: SNEAKERS', '₹4,999'],
        ['watch', 'CART #2: WATCH', '₹18,500'],
        ['jacket', 'CART #3: JACKET', '₹9,200'],
      ];
      items.forEach(([knd, ttl, pr], idx) => {
        const pop = EZ.outBack(seg(lt, 0.35 + idx * 0.35, 0.8 + idx * 0.35));
        ctx.save(); ctx.translate(675, 425 + idx * 175); ctx.scale(pop, pop);
        drawProductCard(ctx, knd, 0, 0, ttl, pr, '#52628e', null, 's5c' + idx);
        ctx.restore();
      });
      drawChar(ctx, 'toby', 240, 975, { age: 22, expr: 'shocked', pose: 'hold_phone', lookX: 0.9, lookY: -0.2, t: gt, scale: 0.88, key: 's5t' });
      drawParticles(ctx, gt, 18, 'rgba(255,140,110,0.45)', 5);

    } else if (id === '06') {
      drawTapeTag(ctx, 'ZERO NEEDED!', 660, 290, 38, { fill: '#e84a43', color: '#ffffff', rot: -0.02 });
      const items = [
        ['sneaker', 'CART #1', '₹4,999'],
        ['watch', 'CART #2', '₹18,500'],
        ['jacket', 'CART #3', '₹9,200'],
      ];
      items.forEach(([knd, ttl, pr], idx) => {
        const stp = seg(lt, 0.15 + idx * 0.32, 0.45 + idx * 0.32) > 0.3 ? 'SKIPPED' : null;
        drawProductCard(ctx, knd, 675, 440 + idx * 175, ttl, pr, '#52628e', stp, 's6c' + idx);
      });
      drawChar(ctx, 'toby', 255, 985, { age: 22, expr: 'shocked', pose: 'facepalm', lookX: 0.8, t: gt, scale: 0.89, key: 's6t' });
      drawParticles(ctx, gt, 16, 'rgba(47,158,149,0.36)', 6);

    } else if (id === '07') {
      const fillFrac = EZ.out(seg(lt, 0.1, 1.85));
      const saved = Math.round(lerp(0, 50000, fillFrac));
      drawGlassJar(ctx, 700, 620, 260, 340, 0.18 + fillFrac * 0.72, `SAVED: ₹${saved.toLocaleString('en-IN')}`, 's7jar');
      drawCoinStack(ctx, 515, 790, 10, 74, 0.15, 0.13, lt, 's7cs1');
      drawChar(ctx, 'leo', 255, 975, { age: 22, expr: 'proud', pose: 'sip_chai', lookX: 0.8, t: gt, scale: 0.89, key: 's7l' });
      drawParticles(ctx, gt, 20, 'rgba(246,207,85,0.6)', 7);

    } else if (id === '08') {
      const chk = seg(lt, 0.15, 0.85);
      ctx.save(); ctx.translate(540, 415);
      cut(ctx, rrectPts(-290, -98, 580, 192, 22), '#ffffff', { key: 's8bd', sb: 14 });
      cut(ctx, rrectPts(-250, -42, 76, 76, 14), chk > 0.35 ? PAL.green : '#ebe4d3', { key: 's8bx', sb: 4 });
      if (chk > 0.25) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-232, -4); ctx.lineTo(-212, 16); ctx.lineTo(-188, -20); ctx.stroke();
      }
      ctx.font = '800 32px "MontserratExtraBold", Arial, sans-serif';
      ctx.fillStyle = PAL.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('WAIT 24H BEFORE BUYING', -150, -4);
      ctx.restore();
      drawTapeTag(ctx, 'FUTURE YOU WINS!', 540, 265, 38, { fill: PAL.yellow, color: PAL.ink, rot: -0.02 });
      drawChar(ctx, 'leo', 275, 975, { age: 22, expr: 'proud', pose: 'point', lookX: 0.3, mouthAmp: amp, t: gt, scale: 0.87, key: 's8l' });
      drawChar(ctx, 'toby', 780, 975, { age: 22, expr: 'happy', pose: lt < 1.2 ? 'celebrate_wave' : 'jump', lookX: -0.2, t: gt, scale: 0.87, key: 's8t' });
      drawParticles(ctx, gt, 22, 'rgba(90,160,90,0.45)', 8);
    }

    ctx.restore();
    drawV2Captions(ctx, sc, lt, window.PLATFORM_CONFIG);
  }

  window.renderVideoFrame = function (fi, meta, platformCfg, storyboard) {
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    let si = meta.scenes.findIndex((s) => fi >= s.f0 && fi < s.f1);
    if (si < 0) si = meta.scenes.length - 1;

    renderSingleScene(ctx, meta, si, fi);
    renderV2Transition(ctx, (c, m, idx, f) => renderSingleScene(c, m, idx, f), meta, si, fi, storyboard);
  };
})();
