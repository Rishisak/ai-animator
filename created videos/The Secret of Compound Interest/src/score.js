  // =====================================================================
  //  SCORE BODY — voice-led arc:
  //    Build (0-M2) -> Journey (M2-M3) -> Peak (M3-M4, stops hard before M4)
  //    -> Silence (M4..C5: >= 1.4s <= -40 dB before C5!)
  //    -> Gift / Payoff (C5: loudest hit at C5, 0.32s BEFORE yr36 speaks, then flat chord)
  //    -> Goodbye (M6..end: soft decay back to opening motif)
  // =====================================================================
  const T = TIMELINE, cu = T.cues, R = RNG('fscore');
  const FIG = [
    ['D4', 'A4', 'Fs4', 'A4', 'D5', 'A4', 'Fs4', 'A4'],
    ['D4', 'A4', 'B4', 'A4', 'E5', 'A4', 'B4', 'A4'],
    ['Fs4', 'A4', 'Cs5', 'A4', 'E5', 'A4', 'Cs5', 'A4'],
    ['D4', 'Fs4', 'A4', 'D5', 'Fs5', 'D5', 'A4', 'Fs4'],
  ];
  const each = (t0, t1, step, fn) => { for (let k = 0; t0 + k * step < t1 - 1e-6; k++) fn(t0 + k * step, k); };

  // ================= MUSIC =================
  to = 'm';
  // Act 1: Seed (0 .. M2) — soft warm triangle pad, gentle plucks, Spark motif
  pad(0.0, M1 + 0.1, ['D3', 'A3', 'Fs4'], 0.032, { type: 'triangle', cut: 800, att: 0.15, rel: 0.25 });
  [['D4', 0], ['A4', E8]].forEach(([n, dt], i) => pluck(cu.wake + dt, nz(n), 0.16, 0.1 - i * 0.1, 0.5, 2400, 0.3));
  pad(M1, M2 + 0.1, ['D3', 'A3', 'E4'], 0.036, { cut: 950, att: 0.25, rel: 0.2, send: 0.25 });
  each(M1, M2, BEAT, (t, k) => {
    pluck(t, nz(FIG[0][(k * 2) % 8]), 0.065, Math.sin(k) * 0.25, 0.4, 2600, 0.25);
    if (k % 2 === 0) bass(t, nz(Math.floor(k / 2) % 2 ? 'A2' : 'D2'), 0.12);
  });

  // Act 2: Compound (M2 .. M3) — 8th-note plucks + steady bass
  pad(M2, M3 + 0.1, ['D3', 'A3', 'E4'], 0.042, { cut: 1100, att: 0.25, rel: 0.15, send: 0.25 });
  each(M2, M3, E8, (t, k) => {
    pluck(t, nz(FIG[1][k % 8]), 0.068 * (k % 2 ? 0.78 : 1), Math.sin(k * 0.9) * 0.3, 0.32, 3300, 0.2);
    if (k % 2 === 0) bass(t, nz(Math.floor(k / 4) % 2 ? 'A2' : 'D2'), 0.16);
  });

  // Act 3: Bend / Peak (M3 .. M4) — 16th-note pulse, sub, high octave sparkle, hard stop at M4 - 0.15
  const peakEnd = M4 - 0.15;
  pad(M3, peakEnd, ['D3', 'A3', 'E4', 'A4'], 0.030, { cut: 1400, att: 0.1, rel: 0.04, send: 0.12 });
  each(M3, peakEnd - 0.15, E16, (t, k) => {
    const fig = FIG[Math.floor(k / 8) % 4], acc = k % 4 === 0 ? 1.2 : 0.85;
    const dry = t >= M4 - 0.6 ? 0.02 : 0.10;
    pluck(t, nz(fig[k % 8]), 0.048 * acc, Math.sin(k * 0.9) * 0.35, 0.24, 5000, dry);
    if (k % 2 === 0) bass(t, nz(Math.floor(k / 8) % 2 ? 'A2' : 'D2'), 0.12);
    if (k % 4 === 0) sub(t, 0.050);
    noiseHit(t, 0.015, 'highpass', 8500, 0.7, k % 2 ? 0.014 : 0.022, k % 2 ? 0.3 : -0.3);
  });
  riser(M4 - 1.0, peakEnd, 0.014);

  // Act 4: Silence (M4 .. C5) — very light clock ticks early, then >= 1.4s pure silence (<= -40 dB) before C5!
  // Wait: trap narration ends at ~26.46s, C5 is 28.0s, so keep M4..26.5 super thin and 26.5..28.0 dead silent!
  for (let t = M4 + 0.5; t < Math.min(cu.quiet, C5 - 1.55); t += BEAT) {
    noiseHit(t, 0.01, 'bandpass', 3200, 3, 0.015, 0);
  }

  // Act 5: Payoff / Gift (C5 .. M6) — LOUDEST single hit at C5 (0.32s BEFORE yr36 voice starts!), then flat warm chord
  ['D3', 'A3', 'D4', 'Fs4', 'A4', 'D5'].forEach((n, i) => pluck(C5 + i * 0.005, nz(n), 0.42, (i - 2.5) * 0.15, 0.7, 5600, 0.35));
  pad(C5, C5 + 0.38, ['D3', 'A3', 'D4', 'Fs4', 'A4', 'D5'], 0.56, { cut: 3800, att: 0.006, rel: 0.32, send: 0.25 });
  pad(C5 + 0.35, M6 + 0.1, ['D3', 'A3', 'D4', 'Fs4', 'A4'], 0.062, { cut: 1300, att: 0.2, rel: 0.35, send: 0.4 });
  drone(C5 + 0.1, M6, nz('D2'), 0.074, { att: 0.12, rel: 0.35 });
  [[C5 + 1.2, 'A4'], [C5 + 1.7, 'D5'], [C5 + 2.2, 'Fs5'], [C5 + 3.2, 'E5'], [C5 + 3.7, 'D5']].forEach(([t, n], i) => {
    if (t < M6 - 0.3) pluck(t, nz(n), 0.04, (i - 2) * 0.15, 0.5, 3000, 0.35);
  });

  // Act 6: Goodbye / Return (M6 .. LOOP_T) — gentle decay back to opening Spark motif
  pad(M6, LOOP_T - 0.2, ['D3', 'A3', 'Fs4'], 0.016, { type: 'triangle', cut: 700, att: 0.25, rel: 0.6 });
  [['D4', 0], ['A4', E8], ['D5', BEAT]].forEach(([n, dt], i) => pluck(cu.note + dt, nz(n), 0.08, 0.1 - i * 0.1, 0.55, 2200, 0.3));

  // ================= SFX =================
  to = 's';
  // Pen scratch on 1494 page
  for (let t = 1.2; t < 2.6; t += E16) noiseHit(t, 0.08, 'bandpass', 2600 + R.n(400), 1.4, 0.022, 0.15);
  blip(cu.wake, 520, 960, 0.08, 0.1); chime(cu.wake + 0.02, [nz('D6')], 0.05);
  // Year 9 sprout chime
  chime(cu.sprout, [nz('A5'), nz('D6')], 0.06);
  // Year 18 gear clicks
  for (let t = M2 + 0.5; t < M3 - 0.4; t += E8) noiseHit(t, 0.014, 'bandpass', 3800, 2.5, 0.035, 0.25);
  // Year 27 coin rush
  for (let i = 0; i < 8; i++) chime(M3 + 0.5 + i * 0.4, [nz(['D5', 'E5', 'Fs5', 'A5'][i % 4])], 0.035);
  // Payoff slam at C5 (sub + crisp transient + sparkle chimes)
  sub(C5, 0.78); sub(C5 + 0.004, 0.36);
  noiseHit(C5, 0.014, 'highpass', 5800, 0.8, 0.26);
  noiseHit(C5, 0.28, 'lowpass', 900, 0.7, 0.32, 0, 0.35);
  chime(C5 + 0.02, [nz('D5'), nz('Fs5'), nz('A5'), nz('D6')], 0.09);
  for (let i = 0; i < 12; i++) blip(C5 + 0.12 + i * 0.06, 800 + (i % 4) * 140, 1200 + (i % 4) * 160, 0.04, 0.025, R.n(0.5));
  // Morph paper swishes (never crossing into the silence hold!)
  T.morphs.forEach((tc, i) => {
    if (tc === M4) { sweep(tc - 0.35, tc - 0.05, 0.009, 2400, 500, 0); return; }
    sweep(tc - 0.3, tc + 0.05, 0.01, 500, 2400, i % 2 ? 0.25 : -0.25);
  });
