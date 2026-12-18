# Zero-prerequisite Windows setup for AI Animator (PowerShell).
# Installs missing prerequisites via winget if absent, creates .venv-tts,
# installs Python/Node dependencies, Playwright Chromium, and Kokoro TTS models.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

function Ensure-Cmd($cmd, $wingetId, $label) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "==> Installing $label via winget..."
    winget install --id $wingetId --exact --accept-source-agreements --accept-package-agreements
  }
}

Ensure-Cmd "git" "Git.Git" "Git"
Ensure-Cmd "node" "OpenJS.NodeJS.LTS" "Node.js LTS"
Ensure-Cmd "ffmpeg" "Gyan.FFmpeg" "FFmpeg"

$hasPy312 = $false
try { & py -3.12 --version *> $null; if ($LASTEXITCODE -eq 0) { $hasPy312 = $true } } catch {}
if (-not $hasPy312) {
  Write-Host "==> Installing Python 3.12 via winget..."
  winget install --id Python.Python.3.12 --exact --accept-source-agreements --accept-package-agreements
}

if (-not (Test-Path ".venv-tts\Scripts\python.exe")) {
  Write-Host "==> Creating .venv-tts with Python 3.12..."
  & py -3.12 -m venv .venv-tts
}

$Py = Join-Path $Root ".venv-tts\Scripts\python.exe"
Write-Host "==> Installing Python packages..."
& $Py -m pip install --upgrade pip
& $Py -m pip install -r requirements.txt

Write-Host "==> Installing Node packages & Playwright Chromium..."
npm install
npx playwright install chromium

Write-Host "==> Downloading Kokoro TTS models & checking fonts..."
& $Py scripts/setup_models.py

Write-Host "==> Verifying installation..."
& $Py --version
node -v
ffmpeg -version | Select-Object -First 1
& $Py -c "import kokoro_onnx, faster_whisper, google.genai; print('Python AI/TTS imports OK')"

Write-Host ""
Write-Host "Setup complete! Activate anytime with: .\.venv-tts\Scripts\Activate.ps1"
