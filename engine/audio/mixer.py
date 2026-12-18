"""Stage 4c: Mood-based instrumental music bed, sidechain ducking, SFX, and -14 LUFS mastering."""
import math
import subprocess as sp
import wave
from pathlib import Path
from typing import Any
import numpy as np
from engine.common.config_loader import load_config
from .aligner import ff_decode

SR_MIX = 48000


def _write_wav_48k(path: Path, samples: np.ndarray) -> None:
    s = np.clip(samples, -1.0, 1.0)
    pcm = (s * 32767.0).astype(np.int16)
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR_MIX)
        wf.writeframes(pcm.tobytes())


def _pop_sfx(f0=620, f1=980, dur=0.09) -> np.ndarray:
    tt = np.arange(int(dur * SR_MIX)) / SR_MIX
    freq = f0 + (f1 - f0) * (tt / dur)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR_MIX) * np.exp(-tt * 28)


def _slam_sfx(rng: np.random.Generator) -> np.ndarray:
    tt = np.arange(int(0.26 * SR_MIX)) / SR_MIX
    thud = np.sin(2 * np.pi * (140 * np.exp(-tt * 10) + 45) * tt) * np.exp(-tt * 14)
    return thud + rng.normal(0, 0.35, len(tt)) * np.exp(-tt * 28)


def _whoosh_sfx(rng: np.random.Generator, dur=0.22) -> np.ndarray:
    tt = np.arange(int(dur * SR_MIX)) / SR_MIX
    env = np.sin(np.pi * tt / dur) ** 1.5
    k = np.ones(16) / 16.0
    return np.convolve(rng.normal(0, 1, len(tt)), k, mode="same") * env * 0.6


def _chime_sfx(freqs=(587.33, 880.0, 1174.66), dur=0.42) -> np.ndarray:
    tt = np.arange(int(dur * SR_MIX)) / SR_MIX
    return sum(np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * (7 + i * 2)) for i, f0 in enumerate(freqs)) / len(freqs)


def _tick_sfx() -> np.ndarray:
    tt = np.arange(int(0.045 * SR_MIX)) / SR_MIX
    return np.sin(2 * np.pi * 1500 * tt) * np.exp(-tt * 85) * 0.5


def build_audio_mix(
    project_dir: Path,
    voice_meta: dict[str, Any],
    *,
    mood: str = "upbeat_warm",
    seed: int = 42,
) -> dict[str, Path]:
    """Build voice_full.wav, sidechain-ducked music_full.wav, sfx_full.wav, and audio_master.wav."""
    acfg = load_config("audio_profiles")
    total_dur = float(voice_meta["duration"])
    total_samples = int(round(total_dur * SR_MIX))
    voice_dir = project_dir / "audio" / "voice"

    # 1. Concatenate voice WAVs at exact scene frame offsets
    voice_raw = np.zeros(total_samples, dtype=np.float32)
    for sc in voice_meta["scenes"]:
        a48 = ff_decode(voice_dir / f"{sc['id']}.wav", SR_MIX)
        i0 = int(round((float(sc["t0"]) + float(sc["pause_before"])) * SR_MIX))
        end = min(total_samples, i0 + len(a48))
        if end > i0:
            voice_raw[i0:end] += a48[:end - i0]

    voice_raw_path = project_dir / "audio" / "voice_raw.wav"
    _write_wav_48k(voice_raw_path, voice_raw)

    voice_full_path = project_dir / "voice_full.wav"
    sp.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(voice_raw_path),
        "-af", acfg["voice_chain"],
        "-ar", str(SR_MIX), "-ac", "1", str(voice_full_path),
    ], check=True)

    # 2. Mood-driven instrumental bed (no lead melody)
    profile = acfg["mood_profiles"].get(mood, acfg["mood_profiles"]["upbeat_warm"])
    chords = profile["chords_hz"]
    bar_sec = float(profile["bar_sec"])
    pulse_step = 1.0 / float(profile["pulse_hz"])

    t = np.arange(total_samples, dtype=np.float64) / SR_MIX
    music = np.zeros(total_samples, dtype=np.float64)
    for idx in range(int(math.ceil(total_dur / bar_sec))):
        t0, t1 = idx * bar_sec, min(total_dur, (idx + 1) * bar_sec)
        i0, i1 = int(t0 * SR_MIX), int(t1 * SR_MIX)
        if i1 <= i0:
            continue
        seg_t = t[i0:i1] - t0
        chord = chords[idx % len(chords)]
        env = np.minimum(1.0, seg_t / 0.08) * np.minimum(1.0, (t1 - t0 - seg_t) / 0.10 + 0.25)
        pad = sum(0.22 * np.sin(2 * np.pi * f * seg_t) + 0.07 * np.sin(4 * np.pi * f * seg_t) for f in chord)
        pad += 0.25 * np.sin(np.pi * chord[0] * seg_t) * np.exp(-seg_t * 0.8)
        beat_t = 0.0
        while beat_t < (t1 - t0):
            m = seg_t >= beat_t
            dt = seg_t[m] - beat_t
            pad[m] += 0.09 * np.sin(2 * np.pi * chord[0] * dt) * np.exp(-dt * 10.0)
            beat_t += pulse_step
        music[i0:i1] += pad * env

    music *= np.minimum(1.0, t / 0.25) * np.minimum(1.0, (total_dur - t) / 0.35 + 0.15)
    music = 0.075 * music / max(1e-6, np.max(np.abs(music)))
    music_raw_path = project_dir / "audio" / "music_raw.wav"
    _write_wav_48k(music_raw_path, music.astype(np.float32))

    music_full_path = project_dir / "music_full.wav"
    sp.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(music_raw_path), "-i", str(voice_full_path),
        "-filter_complex", acfg["sidechain_ducking"],
        "-map", "[out]", "-ar", str(SR_MIX), "-ac", "1", str(music_full_path),
    ], check=True)

    # 3. Deterministic action SFX layer
    sfx = np.zeros(total_samples, dtype=np.float64)
    rng = np.random.default_rng(seed)

    def add_sfx(at_t: float, arr: np.ndarray, g: float) -> None:
        i0 = int(round(at_t * SR_MIX))
        if 0 <= i0 < total_samples:
            n = min(len(arr), total_samples - i0)
            sfx[i0:i0 + n] += arr[:n] * g

    for idx, sc in enumerate(voice_meta["scenes"]):
        desc = str(sc.get("sfx", "")).lower()
        t0 = float(sc["t0"])
        if idx > 0:
            add_sfx(t0 + 0.04, _whoosh_sfx(rng), 0.26)
        if any(k in desc for k in ("slam", "shatter", "crack", "thud", "alarm")):
            add_sfx(t0 + 0.25, _slam_sfx(rng), 0.34)
        if any(k in desc for k in ("tick", "click", "coin", "bot")):
            for k in range(4):
                add_sfx(t0 + 0.20 + k * 0.22, _tick_sfx(), 0.28)
        if any(k in desc for k in ("chime", "chord", "ding", "bell")):
            add_sfx(t0 + 0.35, _chime_sfx(), 0.30)
        add_sfx(t0 + min(0.6, float(sc["dur"]) * 0.4), _pop_sfx(), 0.26)

    sfx_full_path = project_dir / "audio" / "sfx_full.wav"
    _write_wav_48k(sfx_full_path, np.clip(sfx, -0.95, 0.95).astype(np.float32))

    # 4. Master mix (-14 LUFS)
    master_path = project_dir / "audio_master.wav"
    w = float(acfg["sfx_relative_weight"])
    sp.run([
        "ffmpeg", "-v", "error", "-y",
        "-i", str(voice_full_path), "-i", str(music_full_path), "-i", str(sfx_full_path),
        "-filter_complex", f"[0:a][1:a][2:a]amix=inputs=3:weights=1 1 {w}:normalize=0,{acfg['master_chain']}[out]",
        "-map", "[out]", "-ar", str(SR_MIX), "-ac", "1", str(master_path),
    ], check=True)

    return {
        "voice_full": voice_full_path,
        "music_full": music_full_path,
        "sfx_full": sfx_full_path,
        "audio_master": master_path,
    }
