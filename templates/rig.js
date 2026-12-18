// =====================================================================
//  rig.js — Layered 2D Paper Cut-out Character Rigs (Leo & Toby) + Paper Helpers
//  Every part (legs, torso, upperArm, forearm, hand, head, hair, eyes, brows, mouth)
//  rotates around its own joint pivot. Ages 22, 32, 42, 52 visibly distinct.
// =====================================================================
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, a, b) => clamp((t - a) / Math.max(1e-6, b - a));
const mod = (a, n) => ((a % n) + n) % n;

// Easing functions (never linear)
const EZ = {
  inOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; },
  out: (t) => 1 - (1 - clamp(t)) ** 3,
  in: (t) => clamp(t) ** 3,
  outBack: (t, s = 1.70158) => { t = clamp(t) - 1; return 1 + (s + 1) * t * t * t + s * t * t; },
};

// Seeded deterministic PRNG
function hash(...xs) {
  let h = 2166136261 >>> 0;
  for (const x of xs) {
    const s = String(x);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    h ^= 124; h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function RNG(...xs) {
  let a = hash(...xs);
  const f = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { f, r: (lo, hi) => lo + (hi - lo) * f(), n: (amt) => (f() * 2 - 1) * amt };
}

const PAL = {
  ink: '#241a15',
  paper: '#fbf6ea',
  cream: '#f3ead6',
  navy: '#1e2749',
  night: '#131936',
  teal: '#2f9e95',
  tealD: '#1d716a',
  tealL: '#6ec7be',
  orange: '#ec743b',
  orangeD: '#bd4e1c',
  orangeL: '#f7a579',
  yellow: '#f6cf55',
  mustard: '#d9a441',
  green: '#5aa05a',
  greenD: '#39743f',
  mint: '#b8e0d0',
  sky: '#cfe3ef',
  coral: '#f4b59d',
  wood: '#c4834b',
  woodD: '#8f5528',
  skinL: '#f0c09b',
  skinT: '#d89d76',
  hairLeo: '#2f221c',
  hairToby: '#3c2419',
  grey: '#b8b6bc',
  greyD: '#7a7882',
  charcoal: '#3a3640',
};

function rrectPts(x, y, w, h, r, n = 5) {
  r = Math.min(r, w / 2, h / 2);
  const P = [], cs = [[x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * i / n; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return P;
}
function ellipsePts(cx, cy, rx, ry, rot = 0, n = 28) {
  const P = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; P.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return P;
}
function capsulePts(x1, y1, x2, y2, w, n = 6) {
  const a = Math.atan2(y2 - y1, x2 - x1), r = w / 2, P = [];
  for (let i = 0; i <= n; i++) { const t = a - Math.PI / 2 + Math.PI * i / n; P.push([x2 + Math.cos(t) * r, y2 + Math.sin(t) * r]); }
  for (let i = 0; i <= n; i++) { const t = a + Math.PI / 2 + Math.PI * i / n; P.push([x1 + Math.cos(t) * r, y1 + Math.sin(t) * r]); }
  return P;
}

function trace(ctx, P, closed = true) {
  ctx.beginPath();
  P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (closed) ctx.closePath();
}

function torn(Q, key, amt) {
  if (!amt) return Q;
  const R = RNG('trn', key), n = Q.length;
  return Q.map((p, i) => {
    const a = Q[(i + 1) % n], b = Q[(i - 1 + n) % n];
    const nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny) || 1, j = R.n(amt);
    return [p[0] + nx / l * j, p[1] + ny / l * j];
  });
}

// Paper cut-out primitive with soft drop shadow, grain dots, subtle gradient shade
function cut(ctx, P, fill, o = {}) {
  const key = o.key ?? 'c';
  const Q = torn(P, key, o.tear ?? 1.1);
  ctx.save();
  if (o.shadow !== false) {
    ctx.shadowColor = o.shc ?? 'rgba(24,14,8,0.32)';
    ctx.shadowBlur = o.sb ?? 12;
    ctx.shadowOffsetX = o.sx ?? 3;
    ctx.shadowOffsetY = o.sy ?? 7;
  }
  trace(ctx, Q, true);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();

  ctx.save();
  trace(ctx, Q, true);
  ctx.clip();
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of Q) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  if (o.pat) o.pat(ctx, { x0, y0, x1, y1 });
  if (o.grain !== false) {
    const R = RNG('gr', key), area = Math.max(100, (x1 - x0) * (y1 - y0));
    const n = Math.min(700, Math.floor(area / 450 * (o.grain ?? 1)));
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < n; i++) ctx.fillRect(R.r(x0, x1), R.r(y0, y1), 1.6, 1.6);
    ctx.fillStyle = 'rgba(35,20,10,0.08)';
    for (let i = 0; i < n; i++) ctx.fillRect(R.r(x0, x1), R.r(y0, y1), 1.6, 1.6);
  }
  if (o.shade !== false) {
    const g = ctx.createLinearGradient(x0, y0, x0, y1);
    g.addColorStop(0, 'rgba(255,255,255,0.10)');
    g.addColorStop(1, 'rgba(20,10,5,0.14)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  ctx.restore();
  if (o.line) {
    ctx.save();
    ctx.strokeStyle = o.line;
    ctx.lineWidth = o.lw ?? 3;
    ctx.lineJoin = 'round';
    trace(ctx, Q, true);
    ctx.stroke();
    ctx.restore();
  }
}

const pat = {
  stripes: (c, w, gap, a = 0) => (ctx, bb) => {
    ctx.save();
    const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, R = Math.hypot(bb.x1 - bb.x0, bb.y1 - bb.y0) / 2 + 12;
    ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = c;
    for (let x = -R; x < R; x += gap) ctx.fillRect(x, -R, w, 2 * R);
    ctx.restore();
  },
  dots: (c, r, gap) => (ctx, bb) => {
    ctx.fillStyle = c; ctx.beginPath(); let row = 0;
    for (let y = bb.y0; y < bb.y1 + gap; y += gap, row++) {
      for (let x = bb.x0 + (row % 2) * gap / 2; x < bb.x1 + gap; x += gap) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
    }
    ctx.fill();
  },
  lines: (c, gap, y0 = 0) => (ctx, bb) => {
    ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath();
    for (let y = bb.y0 + y0; y < bb.y1; y += gap) { ctx.moveTo(bb.x0, y); ctx.lineTo(bb.x1, y); }
    ctx.stroke();
  },
};

function drawTapeTag(ctx, str, x, y, size, o = {}) {
  ctx.save();
  ctx.font = `800 ${size}px "MontserratExtraBold", "Segoe UI", Arial, sans-serif`;
  const w = ctx.measureText(str).width + size * 1.1, h = size * 1.48;
  const sc = o.s ?? 1;
  if (sc <= 0.01) { ctx.restore(); return; }
  ctx.translate(x, y); ctx.rotate(o.rot ?? -0.025); ctx.scale(sc, sc);
  cut(ctx, rrectPts(-w / 2, -h / 2, w, h, 4), o.fill ?? PAL.paper, { key: 'tt' + str, tear: 1.5, sb: 10 });
  if (o.tape !== false) {
    cut(ctx, rrectPts(-38, -h / 2 - 15, 76, 28, 2), 'rgba(242,228,180,0.82)', { key: 'tp' + str, shadow: false, grain: 0.3, shade: false });
  }
  ctx.fillStyle = o.color ?? PAL.ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, 0, 2);
  ctx.restore();
}

function drawCoin(ctx, x, y, r, key, o = {}) {
  cut(ctx, ellipsePts(x, y, r, r, 0, 28), o.rim ?? PAL.mustard, { key: key + 'o', sb: 8, sy: 5 });
  cut(ctx, ellipsePts(x, y, r * 0.80, r * 0.80, 0, 24), o.fill ?? PAL.yellow, { key: key + 'i', shadow: false });
  if (o.label) {
    ctx.save();
    ctx.font = `800 ${Math.round(r * 0.95)}px "MontserratExtraBold", Arial, sans-serif`;
    ctx.fillStyle = '#9c6812'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.label, x, y + 2);
    ctx.restore();
  }
}

// Coin stack dropping one coin at a time with small bounce!
function drawCoinStack(ctx, x, yBase, count, w, startT, interval, t, key) {
  const h = 16, gap = 13;
  for (let i = 0; i < count; i++) {
    const dt = t - (startT + i * interval);
    if (dt < 0) continue;
    const p = clamp(dt / 0.22);
    const drop = (1 - EZ.outBack(p, 1.4)) * -85;
    const cy = yBase - i * gap + drop;
    cut(ctx, rrectPts(x - w / 2, cy - h, w, h, 7), i % 2 ? PAL.yellow : PAL.mustard, { key: key + 'c' + i, sb: 4, sy: 3, tear: 0.5, grain: 0.4 });
  }
}

// =====================================================================
//  LAYERED 2D CHARACTER RIG: Leo & Toby
//  Total height at scale=1.0 is ~780px (>40% of 1920px frame height!).
//  Origin (x, y) is the hip/pelvis center!
//  o = { who: 'leo'|'toby', age: 22|32|42|52, expr: 'happy'|'smug'|'shocked'|'sad'|'proud',
//        pose: 'stand'|'walk'|'point'|'facepalm'|'jump'|'hold_phone',
//        mouthAmp: 0..1, t: seconds, flip: false, scale: 1, key: 'r' }
// =====================================================================
function drawCharacter(ctx, x, y, o = {}) {
  const who = o.who || 'leo';
  const isLeo = who === 'leo';
  const age = o.age ?? 22;
  const expr = o.expr || (isLeo ? 'happy' : 'smug');
  const pose = o.pose || 'stand';
  const t = o.t ?? 0;
  const sc = o.scale ?? 1.0;
  const flip = o.flip ? -1 : 1;
  const key = o.key || who;

  // Breathing 1.00 .. 1.02
  const breath = 1.0 + 0.01 * (0.5 + 0.5 * Math.sin(t * 2.6 + (isLeo ? 0 : 1.7)));
  // Deterministic blink every 2.4 - 3.6s
  const blinkPeriod = isLeo ? 3.1 : 2.6;
  const blinkPhase = mod(t + (isLeo ? 0.4 : 1.2), blinkPeriod);
  const blinking = blinkPhase > blinkPeriod - 0.14;

  // Pose joint angles & vertical bob
  let bobY = Math.sin(t * 3.0 + (isLeo ? 0 : 1.4)) * 4;
  let hipRot = 0, legLA = 0.06, legRA = -0.06, kneeLA = 0, kneeRA = 0;
  let torsoRot = 0, headRot = 0;
  let shLA = 0.25, elLA = -0.35, shRA = -0.25, elRA = 0.35;

  if (pose === 'walk') {
    const cyc = Math.sin(t * 9.5);
    bobY = -Math.abs(cyc) * 14;
    legLA = cyc * 0.45; legRA = -cyc * 0.45;
    kneeLA = Math.max(0, -cyc) * 0.35; kneeRA = Math.max(0, cyc) * 0.35;
    shLA = -cyc * 0.45; shRA = cyc * 0.45;
    elLA = -0.45; elRA = -0.45;
    torsoRot = 0.05; headRot = -0.03;
  } else if (pose === 'point') {
    shRA = -1.25 + Math.sin(t * 5) * 0.06; elRA = -0.15;
    shLA = 0.28; elLA = -0.4;
    torsoRot = -0.05; headRot = 0.04;
  } else if (pose === 'facepalm') {
    shRA = -2.35; elRA = -1.35 + Math.sin(t * 6) * 0.05;
    shLA = 0.32; elLA = -0.5;
    headRot = 0.14; torsoRot = 0.06;
  } else if (pose === 'tap_head') {
    const tap = Math.sin(t * 8) * 0.14;
    shRA = -2.15; elRA = -1.55 + tap;
    shLA = 0.38; elLA = -0.55;
    headRot = -0.06; torsoRot = -0.04;
  } else if (pose === 'sip_chai') {
    const sip = Math.sin(t * 2.5) * 0.12;
    shRA = -0.95 - sip * 0.5; elRA = -1.45 - sip;
    shLA = 0.25; elLA = -0.45;
    headRot = 0.04 + sip * 0.25;
  } else if (pose === 'shock_hands') {
    const quiver = Math.sin(t * 18) * 0.05;
    shLA = 2.05 + quiver; elLA = -1.15;
    shRA = -2.05 - quiver; elRA = 1.15;
    headRot = Math.sin(t * 10) * 0.06; torsoRot = -0.04;
    bobY = -Math.abs(Math.sin(t * 6)) * 8;
  } else if (pose === 'think_chin') {
    shRA = -1.35; elRA = -1.75 + Math.sin(t * 2.2) * 0.04;
    shLA = 0.45; elLA = -1.1;
    headRot = 0.08 + Math.sin(t * 1.5) * 0.03; torsoRot = -0.02;
  } else if (pose === 'celebrate_wave') {
    const wv = Math.sin(t * 9) * 0.22;
    shRA = -2.55 + wv; elRA = -0.35 + wv * 0.5;
    shLA = 1.85; elLA = -0.5;
    bobY = -Math.abs(Math.sin(t * 5)) * 18;
    headRot = -0.06 + wv * 0.15;
  } else if (pose === 'jump') {
    // Anticipation crouch before jump or airborne bounce
    const jt = mod(t, 1.4);
    if (jt < 0.22) { // crouch anticipation
      const u = EZ.inOut(jt / 0.22);
      bobY = 38 * u; kneeLA = 0.35 * u; kneeRA = 0.35 * u;
      shLA = 0.55; shRA = -0.55;
    } else if (jt < 0.85) { // airborne!
      const u = (jt - 0.22) / 0.63;
      bobY = -88 * Math.sin(u * Math.PI);
      shLA = -2.4; elLA = -0.3; shRA = -2.4; elRA = 0.3;
      legLA = 0.24; legRA = -0.24;
    } else { // settle overshoot
      const u = (jt - 0.85) / 0.55;
      bobY = 14 * Math.sin(u * Math.PI) * (1 - u);
    }
  } else if (pose === 'hold_phone') {
    shRA = -0.95; elRA = -0.95 + Math.sin(t * 3.5) * 0.04;
    shLA = 0.22; elLA = -0.4;
    headRot = -0.04;
  } else {
    // stand idle life
    shLA = 0.22 + Math.sin(t * 2.2) * 0.04;
    shRA = -0.22 - Math.sin(t * 2.2) * 0.04;
    headRot = Math.sin(t * 1.6 + (isLeo ? 0 : 1)) * 0.035;
  }

  // Age visual differentiation (22, 32, 42, 52) — same teal / orange colors!
  const skin = isLeo ? PAL.skinL : PAL.skinT;
  const jacket = isLeo ? PAL.teal : PAL.orange;
  const jacketD = isLeo ? PAL.tealD : PAL.orangeD;
  const pants = isLeo ? '#2b3654' : '#3a3444';
  const hairCol = age >= 50 ? '#b7b9c2' : (age >= 40 ? '#5c5860' : (isLeo ? PAL.hairLeo : PAL.hairToby));
  const postureSlouch = age >= 50 ? 0.07 : (age >= 40 ? 0.03 : 0);

  // V2 Ground contact shadow right beneath shoes (scales with jump height)
  const shFactor = clamp(1 - Math.max(0, -bobY) / 140, 0.45, 1.0);
  ctx.save();
  ctx.fillStyle = `rgba(18, 12, 8, ${(0.28 * shFactor).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 332 * sc, 96 * sc * shFactor, 18 * sc * shFactor, 0, 0, TAU);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y + bobY * sc);
  ctx.scale(sc * flip, sc);

  // Helper for jointed limb segments (pivots at 0,0)
  const drawLeg = (lx, aHip, aKnee, lKey) => {
    ctx.save();
    ctx.translate(lx, 18);
    ctx.rotate(aHip);
    cut(ctx, capsulePts(0, 0, 0, 145, 58), pants, { key: lKey + 'th', sb: 6 });
    ctx.translate(0, 145);
    ctx.rotate(aKnee);
    cut(ctx, capsulePts(0, 0, 0, 145, 50), pants, { key: lKey + 'cf', sb: 6 });
    // Shoe
    cut(ctx, rrectPts(-26, 130, 74, 42, 16), isLeo ? '#f3ead6' : '#26222a', { key: lKey + 'sh', sb: 6 });
    ctx.restore();
  };

  const drawArm = (ax, ay, aSh, aEl, holdPhone, aKey) => {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(aSh);
    cut(ctx, capsulePts(0, 0, 0, 118, 48), jacket, { key: aKey + 'ua', sb: 6 });
    ctx.translate(0, 118);
    ctx.rotate(aEl);
    cut(ctx, capsulePts(0, 0, 0, 110, 42), jacketD, { key: aKey + 'fa', sb: 5 });
    // Hand
    ctx.translate(0, 112);
    cut(ctx, ellipsePts(0, 14, 24, 22, 0, 18), skin, { key: aKey + 'hd', sb: 4 });
    if (holdPhone) {
      ctx.save();
      ctx.translate(18, -6); ctx.rotate(-0.35);
      cut(ctx, rrectPts(-24, -44, 48, 88, 9), '#252630', { key: aKey + 'phb', sb: 6 });
      cut(ctx, rrectPts(-19, -37, 38, 74, 5), '#dff2ff', { key: aKey + 'phs', shadow: false });
      ctx.restore();
    } else if (pose === 'sip_chai' && aKey.endsWith('RA')) {
      ctx.save();
      ctx.translate(8, -12); ctx.rotate(0.35);
      cut(ctx, [[-18, -24], [18, -24], [14, 18], [-14, 18]], PAL.cream, { key: aKey + 'cup', sb: 5, tear: 0.6 });
      cut(ctx, ellipsePts(0, -24, 18, 6, 0, 14), '#a86734', { key: aKey + 'tea', shadow: false });
      ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      for (let s = -1; s <= 1; s += 2) {
        const sy = ((t * 28 + (s > 0 ? 14 : 0)) % 28);
        ctx.beginPath();
        ctx.moveTo(s * 6, -32 - sy * 0.5);
        ctx.quadraticCurveTo(s * 12, -46 - sy * 0.6, s * 4, -58 - sy * 0.7);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  // Back arm (left)
  drawLeg(-44, legLA, kneeLA, key + 'LL');
  drawLeg(44, legRA, kneeRA, key + 'RL');

  // Torso (pivots at pelvis, breathing scale)
  ctx.save();
  ctx.rotate(hipRot + torsoRot + postureSlouch);
  ctx.scale(breath, 1 + (breath - 1) * 0.6);

  // Back arm behind torso
  drawArm(-78, -210, shLA, elLA, false, key + 'LA');

  // Torso cut-out (hoodie or jacket)
  cut(ctx, rrectPts(-86, -245, 172, 265, 42), jacket, {
    key: key + 'tor',
    pat: isLeo ? pat.dots('rgba(255,255,255,0.10)', 4, 34) : pat.stripes('rgba(255,255,255,0.10)', 8, 36, 0.4),
  });
  // Collar / Hoodie strings / Jacket zip
  if (isLeo) {
    cut(ctx, rrectPts(-54, -252, 108, 38, 16), jacketD, { key: key + 'hood', sb: 4 });
    ctx.strokeStyle = PAL.paper; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -220); ctx.lineTo(-24, -152); ctx.moveTo(22, -220); ctx.lineTo(24, -152); ctx.stroke();
    if (age >= 32) { // age 32+ subtle badge/pocket
      cut(ctx, rrectPts(24, -165, 38, 44, 6), PAL.paper, { key: key + 'pkt', sb: 3 });
    }
  } else {
    cut(ctx, rrectPts(-12, -240, 24, 250, 6), jacketD, { key: key + 'zip', shadow: false });
    cut(ctx, [[-60, -252], [-12, -220], [-42, -200]], jacketD, { key: key + 'cL', sb: 3 });
    cut(ctx, [[60, -252], [12, -220], [42, -200]], jacketD, { key: key + 'cR', sb: 3 });
  }

  // Neck + Head (pivots at neck)
  ctx.save();
  ctx.translate(0, -252);
  ctx.rotate(headRot);
  cut(ctx, rrectPts(-26, -42, 52, 56, 12), skin, { key: key + 'nk', shadow: false });
  // Ears
  cut(ctx, ellipsePts(-82, -112, 15, 22, 0, 14), skin, { key: key + 'eL', sb: 4 });
  cut(ctx, ellipsePts(82, -112, 15, 22, 0, 14), skin, { key: key + 'eR', sb: 4 });
  // Head oval
  cut(ctx, ellipsePts(0, -118, 84, 94, 0, 30), skin, { key: key + 'hd' });

  // Age details on face: age 32 stubble/mustache, age 42/52 laugh lines & beard/brow streaks
  if (age >= 32 && !isLeo) {
    cut(ctx, ellipsePts(0, -68, 44, 22, 0, 18), 'rgba(60,35,20,0.18)', { key: key + 'stb', shadow: false, grain: 0.4, shade: false });
  }
  if (age >= 42) {
    ctx.strokeStyle = 'rgba(60,35,20,0.32)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-42, -96); ctx.quadraticCurveTo(-48, -80, -38, -68);
    ctx.moveTo(42, -96); ctx.quadraticCurveTo(48, -80, 38, -68); ctx.stroke();
  }
  if (age >= 50) {
    // Distinct grey beard / goatee on 52-yr-old versions
    cut(ctx, [[-58, -86], [-48, -36], [0, -20], [48, -36], [58, -86], [36, -64], [-36, -64]], hairCol, { key: key + 'brd', sb: 3 });
  }

  // Hair (distinct at 22, 32, 42, 52!)
  if (isLeo) {
    const topY = age >= 42 ? -206 : -224;
    cut(ctx, [[-86, -124], [-88, -180], [-42, topY], [42, topY], [88, -180], [84, -126], [54, -166], [-44, -172]], hairCol, { key: key + 'hr', sb: 5 });
    if (age === 32) { // neat side part curl at 32
      cut(ctx, [[-50, -220], [10, -234], [55, -208], [0, -196]], hairCol, { key: key + 'hr32', sb: 3 });
    }
    if (age >= 42 && age < 50) { // silver temple streaks at 42
      cut(ctx, [[-84, -160], [-66, -175], [-64, -135], [-84, -130]], '#d6d7de', { key: key + 'slL', shadow: false });
      cut(ctx, [[84, -160], [66, -175], [64, -135], [84, -130]], '#d6d7de', { key: key + 'slR', shadow: false });
    }
  } else {
    // Toby's spiky hair (gets slightly shorter/greyer with age)
    const spk = age >= 50 ? 28 : (age >= 40 ? 38 : 50);
    cut(ctx, [
      [-84, -124], [-96, -178], [-64, -196 - spk * 0.4], [-40, -214 - spk], [-8, -196],
      [18, -218 - spk], [44, -192], [74, -206 - spk * 0.7], [94, -168], [82, -124],
      [54, -166], [-52, -166],
    ], hairCol, { key: key + 'hr', sb: 5 });
  }

  // Cheeks
  ctx.fillStyle = 'rgba(240,108,118,0.34)';
  ctx.beginPath(); ctx.ellipse(-36, -98, 12, 7, 0, 0, TAU); ctx.ellipse(36, -98, 12, 7, 0, 0, TAU); ctx.fill();
  if (o.sweat) {
    const sw = (t * 1.4) % 1;
    const sy = -158 + sw * 34;
    ctx.save();
    ctx.globalAlpha = 1 - Math.pow(sw, 2.5);
    cut(ctx, [[56, sy - 18], [67, sy], [63, sy + 12], [49, sy + 12], [45, sy]], '#78d2ff', { key: key + 'sw', sb: 3, tear: 0.4 });
    ctx.restore();
  }

  // Eyes (with blink + expression + lookX/lookY tracking!)
  const lookX = clamp(o.lookX ?? 0, -1, 1) * 4.5;
  const lookY = clamp(o.lookY ?? 0, -1, 1) * 3.5;
  const drawEye = (ex) => {
    if (blinking) {
      ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ex - 11, -120); ctx.lineTo(ex + 11, -120); ctx.stroke();
      return;
    }
    const r = expr === 'shocked' ? 12.5 : 9.8;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(ex, -120, r + 3, r + 4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = PAL.ink; ctx.beginPath(); ctx.arc(ex + 1 + lookX, -120 + lookY, r * 0.72, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex + 3.5 + lookX * 0.8, -123 + lookY * 0.8, 3.2, 0, TAU); ctx.fill();
  };
  drawEye(-24); drawEye(24);

  // Brows (5 expressions!)
  ctx.strokeStyle = PAL.ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
  const brow = (bx, side) => {
    ctx.beginPath();
    if (expr === 'smug') {
      ctx.moveTo(bx - 13, side < 0 ? -146 : -140); ctx.lineTo(bx + 13, side < 0 ? -140 : -148);
    } else if (expr === 'shocked') {
      ctx.moveTo(bx - 14, -150); ctx.quadraticCurveTo(bx, -162, bx + 14, -150);
    } else if (expr === 'sad') {
      ctx.moveTo(bx - 13, side < 0 ? -138 : -148); ctx.lineTo(bx + 13, side < 0 ? -148 : -138);
    } else { // happy / proud
      ctx.moveTo(bx - 13, -142); ctx.quadraticCurveTo(bx, -149, bx + 13, -142);
    }
    ctx.stroke();
  };
  brow(-24, -1); brow(24, 1);

  // Leo's signature round glasses (thicker gold/dark frame at older ages)
  if (isLeo) {
    ctx.strokeStyle = age >= 50 ? '#3a3028' : PAL.ink;
    ctx.lineWidth = age >= 32 ? 5.5 : 4.5;
    ctx.beginPath();
    ctx.arc(-25, -119, 22, 0, TAU);
    ctx.moveTo(47, -119); ctx.arc(25, -119, 22, 0, TAU);
    ctx.moveTo(-3, -121); ctx.lineTo(3, -121);
    ctx.stroke();
  }

  // Mouth driven smoothly by voice amplitude + expression!
  const amp = o.mouthAmp ?? 0;
  ctx.fillStyle = PAL.ink; ctx.strokeStyle = PAL.ink; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  if (amp > 0.03) {
    const openFrac = clamp((amp - 0.03) / 0.14, 0.25, 1.0);
    const mw = 13 + openFrac * 5;
    const mh = 5.5 + openFrac * 13;
    ctx.beginPath(); ctx.ellipse(0, -78, mw, mh, 0, 0, TAU); ctx.fill();
    if (openFrac > 0.55) {
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, -78 - mh * 0.45, mw * 0.58, 3.2, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e56f7a'; ctx.beginPath(); ctx.ellipse(0, -78 + mh * 0.48, mw * 0.52, 4.2, 0, 0, TAU); ctx.fill();
    }
  } else if (expr === 'shocked') {
    ctx.beginPath(); ctx.ellipse(0, -76, 12, 16, 0, 0, TAU); ctx.fill();
  } else if (expr === 'sad') {
    ctx.beginPath(); ctx.arc(0, -66, 14, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  } else if (expr === 'smug') {
    ctx.beginPath(); ctx.moveTo(-16, -78); ctx.quadraticCurveTo(4, -72, 20, -86); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, -86, 16, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
  }
  ctx.restore(); // end head

  // Front arm (right)
  drawArm(78, -210, shRA, elRA, pose === 'hold_phone', key + 'RA');
  ctx.restore(); // end torso
  ctx.restore(); // end character
}
window.RIG = { TAU, clamp, lerp, seg, mod, EZ, RNG, PAL, rrectPts, ellipsePts, capsulePts, cut, pat, drawTapeTag, drawCoin, drawCoinStack, drawCharacter };
