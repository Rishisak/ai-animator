# AI Animator — Vertical Story Video Generator

Generate animated 9:16 vertical explainer stories (`1080×1920`, `30 fps`, H.264 + AAC 48 kHz) with layered 2D paper cut-out character rigs (**Leo** & **Toby**), word-synced captions, lip-synced mouths, sidechain-ducked music, SFX, and automated QA checks — built for use with **Antigravity**.

Choose your platform:
- [macOS One-Click Setup (Clean Mac — Nothing Installed)](#macos-one-click-setup-clean-mac--nothing-installed)
- [Windows One-Click Setup (Clean PC)](#windows-one-click-setup-clean-pc)

---

## macOS One-Click Setup (Clean Mac — Nothing Installed)

Even if your Mac has **no Homebrew, no Python, no Node, and no FFmpeg**, run these steps in **Terminal**:

1. **Download the project** (using `git clone` if you have Git, OR download ZIP from GitHub → Code → Download ZIP and unzip into `ai-animator-main`):
   ```bash
   # Option 1 (if Git is installed):
   git clone https://github.com/Rishisak/ai-animator.git
   cd ai-animator

   # Option 2 (no Git installed — downloads ZIP directly):
   curl -L https://github.com/Rishisak/ai-animator/archive/refs/heads/main.zip -o ai-animator.zip
   unzip -q ai-animator.zip && cd ai-animator-main
   ```
2. **Run the automatic macOS installer** (no `brew` and no `sudo` password required):
   ```bash
   bash scripts/setup_mac.sh
   ```
   This downloads **Miniforge** (Python 3.12 + Node.js 20 + FFmpeg + FFprobe + Git), installs all Python & Node dependencies, downloads **Playwright Chromium**, and downloads the **Kokoro TTS** models (~350 MB total).
3. **(Optional) Add Gemini API Key:**
   ```bash
   cp .env.example .env
   # Open .env and set GEMINI_API_KEY=your_key_here
   ```
   > Free-tier Gemini TTS allows 10 requests/day. Without a key (or when quota runs out), `scripts/gen_voice.py --engine auto` uses local CPU **Kokoro** automatically for all lines.

<details>
<summary>Manual macOS Install (Without Running setup_mac.sh)</summary>

1. Download **Miniforge3 macOS `.pkg`** (`arm64` for Apple Silicon or `x86_64` for Intel) from https://github.com/conda-forge/miniforge/releases (or install official Python 3.12 `.pkg` from `python.org` + run `/Applications/Python\ 3.12/Install\ Certificates.command`, Node 20 `.pkg` from `nodejs.org`, and static `ffmpeg`/`ffprobe` from `https://ffmpeg.martin-riedl.de/`).
2. Create an isolated Python 3.12 environment (`conda create -n ai-animator python=3.12 nodejs=20 ffmpeg -y && conda activate ai-animator`, or `python3.12 -m venv .venv-tts && source .venv-tts/bin/activate`).
3. Run:
   ```bash
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   npm install
   npx playwright install chromium
   python scripts/setup_models.py
   ```

</details>

---

## Windows One-Click Setup (Clean PC)

1. Download & open PowerShell in the project folder:
   ```powershell
   git clone https://github.com/Rishisak/ai-animator.git
   cd ai-animator
   ```
   *(No Git? Download ZIP from https://github.com/Rishisak/ai-animator → Code → Download ZIP, extract, and open PowerShell inside the folder.)*
2. Run the automatic Windows installer:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/setup_windows.ps1
   ```
3. *(Optional)* Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`.

<details>
<summary>Manual Windows Install (PowerShell)</summary>

1. Install **Python 3.12** (`python.org`, check "Add to PATH"), **Node.js 20+**, and **FFmpeg** (`winget install Gyan.FFmpeg`).
2. Run:
   ```powershell
   py -3.12 -m venv .venv-tts
   Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   .\.venv-tts\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   npm install
   npx playwright install chromium
   python scripts/setup_models.py
   ```

</details>

---

## Optional: Audition All 28 English Kokoro Voices
With your environment activated (`conda activate ai-animator` on Mac or `.\.venv-tts\Scripts\Activate.ps1` on Windows):
```bash
python scripts/gen_voice_auditions.py
```
Open `voice-samples/kokoro/index.html` in any browser to listen and pick your preferred Narrator / character voices.

## Generating a New Video with Antigravity
1. Drop a script file in the project root (for example `SCRIPT_3.md`, following the table format in `created videos/One password. Everything gone/SCRIPT_2.md`).
2. Open the project folder in **Antigravity** and prompt:
   > *"Read `VIDEO_RULES.md`, `AGENTS.md`, and `SCRIPT_3.md`. Build the video inside `created videos/<Video Title>/` and run `qa_check.py` until it passes."*

## Repository Layout
- `VIDEO_RULES.md` — mandatory production, rig, animation, TTS, mix, caption, and QA rules.
- `AGENTS.md` — Antigravity workspace conventions and script pipeline commands.
- `SCHEMA.md` — pipeline data contracts and folder structure.
- `qa_check.py` — automated `ffprobe`/`ffmpeg` QA verifier (resolution, fps, duration `35–45s`, loudness `-15..-13 LUFS`, true peak `<= -1.0 dBFS`, no silence `> 0.5s`, motion threshold, `>= 18 dB` voice-above-music, generates `qa_sheet.jpg`).
- `scripts/` — CLI pipeline & one-click OS installers (`setup_mac.sh`, `setup_windows.ps1`, `setup_models.py`, `gen_voice.py`, `build_audio_meta.py`, `render_video.mjs`, `gen_voice_auditions.py`).
- `templates/` — reusable layered 2D character rigs (`rig.js`) and Canvas runner (`index.html`).
- `fonts/` — `Montserrat-ExtraBold.ttf` for word-synced captions.
- `created videos/` — each video organized in its own titled folder (reference examples included without large MP4/WAV/PNG renders).
