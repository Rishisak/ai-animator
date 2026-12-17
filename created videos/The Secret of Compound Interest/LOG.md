# Log: compound-interest

- Voice synthesized locally from `TTS/` (`tts_models/en/ljspeech/tacotron2-DDC`, `.venv-tts` Python 3.11) into `voice/*.wav` and assembled via `tools/voice.mjs` (`39.15s`, 7 lines, `2.07–2.69 w/s`).
- Audio iteration 1 (`export.mjs --only-audio`): lowered peak `M3..M4` pad (`0.048 -> 0.030`) and sub (`0.075 -> 0.050`), boosted payoff `C5..M6` pad (`0.045 -> 0.062`) and lowered `goodbye` pad (`0.026 -> 0.016`) so `story arc` moved from `4/6` to `6/6 PASS`.
- **Review numbers** (`tools/review.mjs`):
  - Cuts on grid: `PASS` (`28.000s`, `+0.0f`) · Morphs on grid: `PASS` (`5` bridges)
  - Narration: `PASS` (`70` words, `2.07–2.69 w/s`)
  - Story arc: `PASS` (`6/6 rules`)
  - Anchor (`18.75–22s`): `PASS` (`78/78` frames, max offset `4px`)
  - Text: `PASS` (`0` cut-off/overlap, `0` in safe zone)
  - Sound: loudest `100ms` at `28.0s` (`-9.3 dBFS`, in payoff act), `2.0s` silence `<= -40 dBFS` before hit, `-14.1 LUFS`, true peak `-1.5 dBFS`
  - Dead beats: `PASS` (`0` stretches over `3s`)

## Per-shot PASS table
| Shot | Time | Status | Notes |
|---|---|---|---|
| 1 · Study (`1494 · Year 0`) | `0.0–8.0s` | PASS | Rule of 72 note, `$1,000` coin, Spark wakes (`5` rays), moth & sleeping cat |
| 2 · Garden (`Year 9`) | `8.0–13.5s` | PASS | Sprouting leaf, `$1,999 (2x)` stacks, Spark watering (`6` rays) |
| 3 · Workshop (`Year 18`) | `13.5–18.25s` | PASS | Rotating gears minting coins onto 4 stacks (`$3,996`), Spark (`7` rays) |
| 4 · Hill (`Year 27`) | `18.25–22.5s` | PASS | 8 climbing stacks (`$7,988`), beat zoom-bumps anchored on Spark (`8` rays) |
| 5 · Trap (`Year 1–9`) | `22.5–28.0s` | PASS | Quiet clock & flat line, `2.0s` silence before payoff (`9` rays); weakest visual energy by design |
| 6 · Vault (`Year 36`) | `28.0–33.25s` | PASS | Hard cut on payoff slam, `$15,968 (16x)`, `+$7,980 in last 9 yrs` callout, Spark (`10` rays) |
| 7 · Return (`Start Early`) | `33.25–39.15s` | PASS | Morning study return, golden jar, Spark (`10` rays) writes *"Start early."* |
