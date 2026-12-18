# AI Animator 2.0 — Setup Guide

Isolated 9-stage vertical story production system (`version-2` branch) for **Instagram Reels** and **YouTube Shorts**.

- [Windows Setup (PowerShell)](#windows-setup-powershell)
- [macOS Setup (No Homebrew Required)](#macos-setup-no-homebrew-required)

---

## Windows Setup (PowerShell)

1. Install **Python 3.11 or 3.12**, **Node.js 20+**, and **FFmpeg & FFprobe** (`winget install Gyan.FFmpeg`).
2. Clone the `version-2` branch and set up an isolated environment:
   ```powershell
   git clone -b version-2 https://github.com/Rishisak/ai-animator.git ai-animator-v2
   cd ai-animator-v2
   py -3.12 -m venv .venv-v2
   .\.venv-v2\Scripts\Activate.ps1
   # If blocked: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   npm install
   npx playwright install chromium
   Copy-Item .env.example .env
   ```
3. Run Phase 3 schema & migration checks:
   ```powershell
   python -m pytest -v
   ```

---

## macOS Setup (No Homebrew Required)

### Method A: Miniforge (Single Installer — No Homebrew, No `sudo`)
1. Download the **Miniforge3 macOS `.pkg`** (`arm64` for Apple Silicon or `x86_64` for Intel) from https://github.com/conda-forge/miniforge/releases.
2. Open Terminal and run:
   ```bash
   git clone -b version-2 https://github.com/Rishisak/ai-animator.git ai-animator-v2
   cd ai-animator-v2
   conda create -n ai-animator-v2 python=3.12 nodejs=20 ffmpeg -y
   conda activate ai-animator-v2
   pip install -r requirements.txt
   npm install
   npx playwright install chromium
   cp .env.example .env
   python -m pytest -v
   ```

### Method B: Official `.pkg` Installers + Static FFmpeg
1. **Python 3.12:** Install from https://www.python.org/downloads/macos/ and run `/Applications/Python\ 3.12/Install\ Certificates.command`.
2. **Node.js 20+:** Install LTS `.pkg` from https://nodejs.org/.
3. **FFmpeg & FFprobe:** Download static macOS builds from https://ffmpeg.martin-riedl.de/ (or https://evermeet.cx/ffmpeg/), move to `~/.local/bin`, `chmod +x`, and clear quarantine (`xattr -dr com.apple.quarantine ~/.local/bin/ffmpeg ~/.local/bin/ffprobe`).
4. Clone & install:
   ```bash
   git clone -b version-2 https://github.com/Rishisak/ai-animator.git ai-animator-v2
   cd ai-animator-v2
   python3.12 -m venv .venv-v2
   source .venv-v2/bin/activate
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   npm install
   npx playwright install chromium
   cp .env.example .env
   python -m pytest -v
   ```

### Method C: Homebrew (Optional)
```bash
brew install python@3.12 node ffmpeg
git clone -b version-2 https://github.com/Rishisak/ai-animator.git ai-animator-v2
cd ai-animator-v2
python3.12 -m venv .venv-v2
source .venv-v2/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
npm install
npx playwright install chromium
python -m pytest -v
```
