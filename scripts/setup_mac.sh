#!/usr/bin/env bash
# Zero-prerequisite macOS setup for AI Animator (Apple Silicon & Intel).
# Downloads Miniforge (Python 3.12, Node.js 20, FFmpeg, Git) without Homebrew or sudo,
# then installs Python/Node dependencies, Playwright Chromium, and Kokoro TTS models.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ARCH="$(uname -m)"
case "$ARCH" in
  arm64|x86_64) ;;
  *)
    echo "Unsupported macOS architecture: $ARCH"
    exit 1
    ;;
esac

MINIFORGE_DIR="$HOME/miniforge3"
CONDA_BIN=""

if command -v conda >/dev/null 2>&1; then
  CONDA_BIN="$(command -v conda)"
elif [ -x "$MINIFORGE_DIR/bin/conda" ]; then
  CONDA_BIN="$MINIFORGE_DIR/bin/conda"
else
  echo "==> Downloading Miniforge3 for macOS ($ARCH)..."
  TMP_SH="/tmp/Miniforge3-MacOSX-${ARCH}.sh"
  curl -fL "https://github.com/conda-forge/miniforge/releases/latest/download/Miniforge3-MacOSX-${ARCH}.sh" -o "$TMP_SH"
  echo "==> Installing Miniforge3 into $MINIFORGE_DIR (no sudo needed)..."
  bash "$TMP_SH" -b -p "$MINIFORGE_DIR"
  rm -f "$TMP_SH"
  CONDA_BIN="$MINIFORGE_DIR/bin/conda"
fi

# Initialize conda for this shell
eval "$("$CONDA_BIN" shell.bash hook)"
conda config --set always_yes yes --set changeps1 no >/dev/null 2>&1 || true

ENV_NAME="ai-animator"
if conda env list | awk '{print $1}' | grep -qx "$ENV_NAME"; then
  echo "==> Updating existing conda environment '$ENV_NAME'..."
  conda install -n "$ENV_NAME" -c conda-forge python=3.12 nodejs=20 ffmpeg git
else
  echo "==> Creating conda environment '$ENV_NAME' (Python 3.12, Node 20, FFmpeg, Git)..."
  conda create -n "$ENV_NAME" -c conda-forge python=3.12 nodejs=20 ffmpeg git
fi

conda activate "$ENV_NAME"

echo "==> Installing Python packages..."
python -m pip install --upgrade pip
pip install -r requirements.txt

echo "==> Installing Node packages & Playwright Chromium..."
npm install
npx playwright install chromium

echo "==> Downloading Kokoro TTS models & checking fonts..."
python scripts/setup_models.py

echo "==> Verifying installation..."
python --version
node -v
npm -v
ffmpeg -version | head -n 1
ffprobe -version | head -n 1
python -c "import kokoro_onnx, faster_whisper, google.genai; print('Python AI/TTS imports OK')"

echo ""
echo "=========================================================="
echo "Setup complete! Whenever opening a new Terminal, run:"
echo "  source \"$MINIFORGE_DIR/etc/profile.d/conda.sh\" && conda activate $ENV_NAME"
echo "Or run once so Terminal always recognizes conda:"
echo "  \"$CONDA_BIN\" init zsh"
echo "=========================================================="
