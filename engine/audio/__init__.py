"""Stage 4: Voice synthesis, Whisper word alignment, lip-sync, and audio mastering."""
from .tts import generate_voice_lines
from .aligner import align_and_build_voice_meta
from .mixer import build_audio_mix

__all__ = ["align_and_build_voice_meta", "build_audio_mix", "generate_voice_lines"]
