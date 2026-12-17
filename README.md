# AI Animator — Vertical Story Video Generator

Generate animated 9:16 vertical explainer stories (`1080×1920`, `30 fps`, H.264 + AAC 48 kHz) with layered 2D paper cut-out character rigs (**Leo** & **Toby**), word-synced captions, lip-synced mouths, sidechain-ducked music, SFX, and automated QA checks — built for use with **Antigravity**.

## Prerequisites
- **Python 3.11+**
- **Node.js 20+**
- **FFmpeg & FFprobe** on `PATH`

## One-Time Setup
1. **Clone & install dependencies:**
   ```bash
   git clone https://github.com/Rishisak/ai-animator.git
   cd ai-animator
   python -m venv .venv-tts
   # Windows PowerShell: .\.venv-tts\Scripts\Activate.ps1
   # macOS/Linux:        source .venv-tts/bin/activate
   pip install -r requirements.txt
   npm install
   npx playwright install chromium
   ```
2. **Download local CPU TTS models (`kokoro-onnx` + Montserrat font check):**
   ```bash
   python scripts/setup_models.py
   ```
3. **(Optional) Configure Gemini TTS API key:**
   ```bash
   cp .env.example .env
   # Edit .env and set GEMINI_API_KEY=...
   ```
   > Gemini `gemini-3.8-flash-tts` Free Tier allows 10 requests/day. When unset or quota-limited, `scripts/gen_voice.py --engine auto` falls back cleanly to local CPU `kokoro-onnx` (`af_bella` / `bm_daniel` / `am_puck`) for all lines.

4. **(Optional) Audition all 28 English Kokoro voices:**
   ```bash
   python scripts/gen_voice_auditions.py
   # Open voice-samples/kokoro/index.html in a browser to listen and pick voices
   ```

## Generating a New Video with Antigravity
1. Drop a script file (for example `SCRIPT_3.md`, following the format in `created videos/One password. Everything gone/SCRIPT_2.md`).
2. Prompt Antigravity:
   > *"Read `VIDEO_RULES.md`, `AGENTS.md`, and `SCRIPT_3.md`. Build the video inside `created videos/<Video Title>/` and run `qa_check.py` until it passes."*

## Repository Layout
- `VIDEO_RULES.md` — mandatory production, rig, animation, TTS, mix, caption, and QA rules.
- `AGENTS.md` — Antigravity workspace conventions and script pipeline commands.
- `qa_check.py` — automated `ffprobe`/`ffmpeg` QA verifier (resolution, fps, duration `35–45s`, loudness `-15..-13 LUFS`, true peak `<= -1.0 dBFS`, no silence `> 0.5s`, motion threshold, `>= 18 dB` voice-above-music, generates `qa_sheet.jpg`).
- `scripts/` — reusable CLI pipeline (`setup_models.py`, `gen_voice.py`, `build_audio_meta.py`, `render_video.mjs`, `gen_voice_auditions.py`).
- `templates/` — reusable layered 2D character rigs (`rig.js`) and Canvas runner (`index.html`).
- `fonts/` — `Montserrat-ExtraBold.ttf` for word-synced captions.
- `created videos/` — each video organized in its own titled folder (reference examples included without large MP4/WAV/PNG renders).
