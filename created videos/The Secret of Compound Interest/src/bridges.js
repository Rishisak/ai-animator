// =====================================================================
//  ERAS, CAMERAS, BRIDGES — read by kit/morph.js
// =====================================================================
const ERA_BG = ['#26315f', '#a9d9c6', '#e9dfc7', '#cfe2ee', '#141c40', '#f6cf55', '#26315f'];

function pieceCam(era, t) {
  // Subtle beat zoom-bump in Year 27 (peak) centered on the anchored Spark
  if (era === 3) return bump(t, M3 + 0.5, [470, 840], 0.12, 0.5);
  // Subtle push-in during the opening study before morphing
  if (era === 0) return push(t, 4.5, 6.2, { z: 1.25, p: [470, 1080], to: [470, 1020] }, 7.1, 7.55);
  return null;
}

const BRIDGES = [
  // 0 -> 1: the $1,000 coin morphs into the Year 9 coin-pot
  { tc: M1, d: 0.4, A: () => ({ P: ellipsePts(470, 900, 105, 105, 0, 64), c: PAL.yellow }), B: () => ({ P: rect(360, 960, 220, 190, 22), c: PAL.teal }) },
  // 1 -> 2: Year 9's golden sun/coin morphs into Year 18's brass gear
  { tc: M2, d: 0.4, A: () => ({ P: ellipsePts(470, 660, 110, 110, 0, 64), c: PAL.yellow }), B: () => ({ P: starPts(470, 690, 140, 10, 0, 64), c: PAL.mustard }) },
  // 2 -> 3: Spark carries over (7 -> 8 rays)
  { tc: M3, d: 0.4, A: () => SP(470, 860, 96, 7), B: () => SP(470, 840, 104, 8) },
  // 3 -> 4: Spark (8 -> 9 rays) collapses into the quiet dark clock face
  { tc: M4, d: 0.4, A: () => SP(470, 840, 104, 8), B: () => ({ P: ellipsePts(470, 640, 130, 130, 0, 64), c: PAL.paper }) },
  // 4 -> 5 is C5 (HARD CUT on the payoff, no bridge!)
  // 5 -> 6: Year 36's golden coin-jar morphs back into the opening 1494 notebook page
  { tc: M6, d: 0.4, A: () => ({ P: rect(350, 900, 240, 280, 28), c: PAL.yellow }), B: () => ({ P: rot(rect(170, 980, 600, 360, 8), 470, 1160, -0.04), c: PAL.paper }) },
];
