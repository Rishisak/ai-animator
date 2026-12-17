# Project Agent Instructions (Antigravity)

Follow `VIDEO_RULES.md` whenever generating a vertical 9:16 animated story video from a script.

## Workspace Organization Rule
- Store **every video's related files** inside its own titled folder: `created videos/<Video Title>/` (replace Windows-disallowed characters like `:` with `-`).
- Never leave generated `final.mp4`, `scenes.json`, `voice_meta.json`, `audio/`, `video_build/`, `video_frames/`, or `qa_sheet.jpg` in the repository root.

## Standard Generation Pipeline
1. Parse the user's `SCRIPT*.md` into `created videos/<Video Title>/scenes.json` (and store a copy of the script inside that folder).
2. Ensure local TTS models exist if using Kokoro (`python scripts/setup_models.py`).
3. Generate all voice lines into `created videos/<Video Title>/audio/voice/NN.wav`:
   ```bash
   python scripts/gen_voice.py --project "created videos/<Video Title>" --engine auto
   ```
   Never mix Gemini and Kokoro lines in one video (`--engine kokoro` regenerates all lines consistently on CPU).
4. Extract word timestamps (`faster-whisper`), 30fps lip-sync amplitudes, and build `voice_full.wav`, sidechain-ducked `music_full.wav`, `audio/sfx_full.wav`, and `audio_master.wav`:
   ```bash
   python scripts/build_audio_meta.py --project "created videos/<Video Title>"
   ```
5. Reuse the layered paper cut-out rigs from `templates/rig.js` and `templates/index.html` inside `created videos/<Video Title>/video_build/`, and write custom scene logic in `created videos/<Video Title>/video_build/scenes.js`.
6. Render frames & mux `final.mp4`:
   ```bash
   node scripts/render_video.mjs --project "created videos/<Video Title>"
   ```
7. Run `qa_check.py` inside the titled folder and visually inspect `qa_sheet.jpg` against `VIDEO_RULES.md` Section 8 before delivering:
   ```bash
   cd "created videos/<Video Title>"
   python ../../qa_check.py final.mp4 --voice voice_full.wav --music music_full.wav
   ```
