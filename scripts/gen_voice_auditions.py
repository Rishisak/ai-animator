#!/usr/bin/env python3
"""Generate audition WAV clips and an HTML player for all 28 English Kokoro voices."""
import html
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
MOD = ROOT / "kokoro_models"
OUT = ROOT / "voice-samples" / "kokoro"
OUT.mkdir(parents=True, exist_ok=True)

kokoro = Kokoro(str(MOD / "kokoro-v1.0.onnx"), str(MOD / "voices-v1.0.bin"))
LINE = "One password for everything? Leo used different passwords and lost nothing."

GROUPS = [
    ("American Male (am_)", "en-us", ["am_adam", "am_echo", "am_eric", "am_fenrir", "am_liam", "am_michael", "am_onyx", "am_puck", "am_santa"]),
    ("British Male (bm_)", "en-gb", ["bm_daniel", "bm_fable", "bm_george", "bm_lewis"]),
    ("American Female (af_)", "en-us", ["af_alloy", "af_aoede", "af_bella", "af_heart", "af_jessica", "af_kore", "af_nicole", "af_nova", "af_river", "af_sarah", "af_sky"]),
    ("British Female (bf_)", "en-gb", ["bf_alice", "bf_emma", "bf_isabella", "bf_lily"]),
]

sections = []
for title, lang, voices in GROUPS:
    cards = []
    for v in voices:
        audio, sr = kokoro.create(LINE, voice=v, speed=0.98, lang=lang, trim=True)
        sf.write(str(OUT / f"{v}.wav"), audio, sr, subtype="PCM_16")
        cards.append(
            f'<div class="card"><div class="title">{html.escape(v)}</div>'
            f'<div class="meta">lang: {lang} &bull; {len(audio)/sr:.2f}s</div>'
            f'<audio controls preload="metadata" src="{v}.wav"></audio></div>'
        )
    sections.append(f"<h2>{html.escape(title)}</h2>\n" + "\n".join(cards))

page = f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kokoro Voice Audition (28 English Voices)</title>
<style>
  body {{ font-family: "Segoe UI", system-ui, sans-serif; background: #181614; color: #f3ead6; max-width: 860px; margin: 36px auto; padding: 0 20px; }}
  h1 {{ color: #f6cf55; }} h2 {{ color: #6ec7be; border-bottom: 1px solid #3a332c; padding-bottom: 6px; }}
  .card {{ background: #24201c; border: 1px solid #3a332c; border-radius: 12px; padding: 14px 18px; margin-bottom: 12px; display: flex; flex-direction: column; gap: 6px; }}
  .title {{ font-weight: 700; color: #fbf6ea; }} .meta {{ font-family: Consolas, monospace; font-size: 0.84rem; color: #b9ae9a; }}
  audio {{ width: 100%; }}
</style></head><body><h1>Kokoro-ONNX Voice Audition</h1><p><em>"{html.escape(LINE)}"</em></p>{"".join(sections)}</body></html>"""
(OUT / "index.html").write_text(page, encoding="utf-8")
print(f"Wrote {OUT / 'index.html'}")
