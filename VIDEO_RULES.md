# VIDEO_RULES (AI Animator 2.0)

Mandatory quality and aesthetic standards preserved from V1, extended for multi-platform Reels/Shorts and story-driven pacing.

## 1. Output & Quality Preservation
- `1080×1920`, **30 fps**, H.264 (`-crf 16 -pix_fmt yuv420p`), AAC `192k` @ **48 kHz**.
- Story-driven duration (**25–55 s** target; platform limits defined in `config/instagram.json` and `config/youtube.json`). Never stretch or cram a script solely to force 35–45 s.
- Preserve paper cut-out aesthetic: torn edges, grain dots, soft drop shadows, taped badges.
- Safe area defaults: keep faces and key visual labels inside `x 80–960, y 220–1460` (per-platform safe zones override caption Y in `config/*.json`).

## 2. Characters (`templates/rig.js` + `templates/characters/`)
- Preserve **Leo** (teal hoodie, round glasses, calm) and **Toby** (orange jacket, spiky hair, loud).
- Jointed 2D paper cut-outs (`head`, `hair`, `eyes`, `brows`, `mouth`, `torso`, `upperArm`, `forearm`, `hand`, `legs`).
- Blink every `2–4 s`, breathing (`1.00–1.02`), voice-driven `mouthAmp` (closed/half/open), expressions (`happy`, `smug`, `shocked`, `sad`, `proud`), poses (`stand`, `walk`, `point`, `facepalm`, `jump`, `hold_phone`, `tap_head`, `sip_chai`), age differentiation (`22/32/42/52`).
- Visible character (`>= 35%` frame height) in every scene.

## 3. Animation & Transitions
- Nothing completely static for more than `0.5 s` (continuous subtle camera motion + 3-layer parallax + foreground particles).
- Natural story-appropriate visual beats — avoid jarring artificial cuts just to inflate motion.
- Easing everywhere (`outBack`, `inOut`), anticipation + overshoot on major actions.
- `6–10` frame transitions (`paper_swipe`, `paper_tear`, `whip_pan`, `match_cut`). **Zero blank frames.**

## 4. Voice & Mix
- Primary: `gemini-3.8-flash-tts` (`Narrator: Puck`, `Leo: Achird`, `Toby: Fenrir`); Fallback: CPU `kokoro-onnx` (`Narrator: af_bella`, `Leo: bm_daniel`, `Toby: am_puck`). **Never mix engines in one video.**
- Voice chain: `highpass=f=90, acompressor=ratio=3, equalizer=f=3000:t=q:w=1:g=3`, loudnorm `-15 LUFS`. No notch/band-reject filters.
- Instrumental music bed (no lead melody), sidechain-ducked (`>= 18 dB` below voice).
- Action SFX mixed `-6 dB` below voice; master `-14 LUFS`, `<= -1.5 dBFS` true peak target (`<= -1.0 dBFS` hard QA limit); no silence `>= 0.5 s`.

## 5. Captions & Covers
- Word-synced from `voice_meta.json`, `1–4` words, active word yellow (`#f6cf55`), `MontserratExtraBold >= 80 px`, `8 px` dark outline.
- Platform-specific caption `y` offsets configured in `config/instagram.json` and `config/youtube.json`.
- Generate `cover.png` + `metadata.json` + `checklist.md` per platform. Publishing always requires explicit human approval.
