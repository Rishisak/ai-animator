# Original Project Map (`../AI animator`)

Reference inventory of the untouched production V1 repository at `c:\Users\rishi\OneDrive\Desktop\AI animator`.

| Path in V1 | Role | Handling in V2 |
|---|---|---|
| `VIDEO_RULES.md` | Original 99-line V1 production rules | Read-only reference; V2 version adapted in `ai-animator-v2/VIDEO_RULES.md` |
| `AGENTS.md` | V1 Antigravity workflow | Read-only reference; V2 version updated for 9-stage pipeline |
| `SCHEMA.md` | V1 7-stage contract & directory docs | Read-only reference; upgraded in `ai-animator-v2/SCHEMA.md` |
| `qa_check.py` | Monolithic FFmpeg/FFprobe QA + contact sheet | Copied & split into `qa/{technical,audio,visual,content,platform}_qa.py` + `qa/qa_check.py` |
| `scripts/setup_models.py` | Downloads Kokoro ONNX + Montserrat font | Copied & reused with V2 path checks |
| `scripts/gen_voice.py` | Gemini TTS (`gemini-3.8-flash-tts`) + Kokoro fallback | Adapted into `engine/audio/tts.py` with TTS cache & non-mixed lock |
| `scripts/build_audio_meta.py` | Whisper word sync, 30fps `amp`, stems & master mix | Adapted into `engine/audio/{aligner.py,mixer.py}` + mood profiles |
| `scripts/render_video.mjs` | Playwright Chromium + FFmpeg muxer | Adapted into `engine/rendering/renderer.mjs` + platform exports/covers |
| `scripts/gen_voice_auditions.py` | Generates 28 Kokoro voice sample previews | Copied as helper CLI under `scripts/` |
| `templates/rig.js` | `Leo` & `Toby` layered paper cut-outs + `window.RIG` | Copied & preserved in `ai-animator-v2/templates/rig.js` |
| `templates/index.html` | Canvas runner reading `../voice_meta.json` | Updated in V2 to load shared `rig.js` + `storyboard.json` + platform config |
| `fonts/Montserrat-ExtraBold.ttf` | Caption & badge font | Copied into `ai-animator-v2/fonts/` |
| `requirements.txt` / `package.json` / `.env.example` | Dependency & key templates | Copied & isolated into V2 venv / `node_modules` |
| `created videos/*` | Production V1 outputs & projects | Untouched; V2 creates its own test videos inside `ai-animator-v2/created videos/` |
