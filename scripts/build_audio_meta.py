#!/usr/bin/env python3
"""Extract Whisper word timestamps, build lip-sync envelopes, and mix voice + ducked music + SFX."""
import argparse
import json
import math
import subprocess as sp
import wave
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
SR_MIX = 48000


def ff_decode(wav_path: Path, sr: int) -> np.ndarray:
    p = sp.run(
        ["ffmpeg", "-v", "error", "-i", str(wav_path), "-ar", str(sr), "-ac", "1", "-f", "f32le", "-"],
        capture_output=True, check=True,
    )
    return np.frombuffer(p.stdout, dtype=np.float32).copy()


def write_wav_48k(path: Path, samples: np.ndarray) -> None:
    s = np.clip(samples, -1.0, 1.0)
    pcm = (s * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR_MIX)
        wf.writeframes(pcm.tobytes())


def pop_sfx(f0=620, f1=980, dur=0.09):
    tt = np.arange(int(dur * SR_MIX)) / SR_MIX
    freq = f0 + (f1 - f0) * (tt / dur)
    return np.sin(2 * np.pi * np.cumsum(freq) / SR_MIX) * np.exp(-tt * 28)


def slam_sfx(rng):
    tt = np.arange(int(0.26 * SR_MIX)) / SR_MIX
    thud = np.sin(2 * np.pi * (140 * np.exp(-tt * 10) + 45) * tt) * np.exp(-tt * 14)
    noise = rng.normal(0, 0.35, len(tt)) * np.exp(-tt * 28)
    return thud + noise


def whoosh_sfx(rng, dur=0.22):
    tt = np.arange(int(dur * SR_MIX)) / SR_MIX
    env = np.sin(np.pi * tt / dur) ** 1.5
    k = np.ones(16) / 16.0
    return np.convolve(rng.normal(0, 1, len(tt)), k, mode="same") * env * 0.6


def chime_sfx(freqs=(587.33, 880.0, 1174.66), dur=0.42):
    tt = np.arange(int(dur * SR_MIX)) / SR_MIX
    out = np.zeros_like(tt)
    for idx, f0 in enumerate(freqs):
        out += np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * (7 + idx * 2))
    return out / len(freqs)


def tick_sfx():
    tt = np.arange(int(0.045 * SR_MIX)) / SR_MIX
    return np.sin(2 * np.pi * 1500 * tt) * np.exp(-tt * 85) * 0.5


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--project", required=True, help="Project dir e.g. created videos/<Title>")
    ap.add_argument("--whisper-model", default="small.en")
    args = ap.parse_args()

    proj = Path(args.project)
    if not proj.is_absolute():
        proj = ROOT / proj

    scenes = json.loads((proj / "scenes.json").read_text(encoding="utf-8"))
    voice_dir = proj / "audio" / "voice"
    whisper = WhisperModel(args.whisper_model, device="cpu", compute_type="int8")

    timeline = []
    cur_t = 0.0
    for sc in scenes:
        sid = sc["id"]
        audio16 = ff_decode(voice_dir / f"{sid}.wav", 16000)
        vdur = len(audio16) / 16000.0
        segs, _ = whisper.transcribe(audio16, language="en", word_timestamps=True, beam_size=5)
        raw_words = [
            {"w": w.word.strip(), "t0": float(w.start), "t1": float(w.end)}
            for s in segs for w in (s.words or []) if w.word.strip()
        ]
        tokens = sc["line"].split()
        words = []
        if len(raw_words) == len(tokens):
            for st, rw in zip(tokens, raw_words):
                words.append({"w": st, "t0": round(rw["t0"], 3), "t1": round(max(rw["t0"] + 0.08, rw["t1"]), 3)})
        elif raw_words:
            t0_span, t1_span = raw_words[0]["t0"], raw_words[-1]["t1"]
            n = len(tokens)
            for i, st in enumerate(tokens):
                ia = min(int(round(i * len(raw_words) / n)), len(raw_words) - 1)
                ib = min(max(ia, int(round((i + 1) * len(raw_words) / n)) - 1), len(raw_words) - 1)
                t0 = raw_words[ia]["t0"] if n <= len(raw_words) else t0_span + (t1_span - t0_span) * (i / n)
                t1 = raw_words[ib]["t1"] if n <= len(raw_words) else t0_span + (t1_span - t0_span) * ((i + 1) / n)
                words.append({"w": st, "t0": round(t0, 3), "t1": round(max(t0 + 0.08, t1), 3)})
        else:
            n = len(tokens)
            for i, st in enumerate(tokens):
                words.append({"w": st, "t0": round(vdur * i / n, 3), "t1": round(vdur * (i + 1) / n, 3)})

        pb = float(sc.get("pause_before", 0.0))
        pa = float(sc.get("pause_after", 0.0))
        nframes = max(1, int(round((pb + vdur + 0.15 + pa) * FPS)))
        sc_dur = nframes / FPS

        win = int(16000 / FPS)
        amp = []
        for fi in range(nframes):
            lt = fi / FPS - pb
            if lt < 0 or lt >= vdur:
                amp.append(0.0)
            else:
                s0 = int(lt * 16000)
                chunk = audio16[s0:min(len(audio16), s0 + win)]
                rms = float(np.sqrt(np.mean(chunk * chunk))) if len(chunk) else 0.0
                amp.append(round(min(1.0, rms * 1.3), 4))

        local_words = [
            {"w": w["w"], "t0": round(w["t0"] + pb, 3), "t1": round(w["t1"] + pb, 3),
             "gt0": round(cur_t + w["t0"] + pb, 3), "gt1": round(cur_t + w["t1"] + pb, 3)}
            for w in words
        ]
        timeline.append({
            "id": sid, "speaker": sc["speaker"], "line": sc["line"],
            "t0": round(cur_t, 4), "t1": round(cur_t + sc_dur, 4), "dur": round(sc_dur, 4),
            "pause_before": pb, "voice_dur": round(vdur, 4), "pause_after": pa,
            "f0": int(round(cur_t * FPS)), "f1": int(round((cur_t + sc_dur) * FPS)),
            "nframes": nframes, "words": local_words, "amp": amp, "sfx": sc.get("sfx", ""),
        })
        cur_t += sc_dur

    total_frames = sum(s["nframes"] for s in timeline)
    total_dur = total_frames / FPS
    meta = {"fps": FPS, "width": 1080, "height": 1920, "duration": round(total_dur, 4), "total_frames": total_frames, "scenes": timeline}
    (proj / "voice_meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")

    total_samples = int(round(total_dur * SR_MIX))
    voice_raw = np.zeros(total_samples, dtype=np.float32)
    for s in timeline:
        a48 = ff_decode(voice_dir / f"{s['id']}.wav", SR_MIX)
        i0 = int(round((s["t0"] + s["pause_before"]) * SR_MIX))
        end = min(total_samples, i0 + len(a48))
        if end > i0:
            voice_raw[i0:end] += a48[:end - i0]

    voice_raw_path = proj / "audio" / "voice_raw.wav"
    write_wav_48k(voice_raw_path, voice_raw)

    voice_full_path = proj / "voice_full.wav"
    sp.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(voice_raw_path),
        "-af", "highpass=f=90,acompressor=ratio=3:threshold=-18dB:attack=5:release=60,equalizer=f=3000:t=q:w=1:g=3,loudnorm=I=-15:TP=-2.0:LRA=7",
        "-ar", str(SR_MIX), "-ac", "1", str(voice_full_path),
    ], check=True)

    # Instrumental chord bed + subtle pulse (no lead melody)
    t = np.arange(total_samples, dtype=np.float64) / SR_MIX
    music = np.zeros(total_samples, dtype=np.float64)
    chords = [(174.61, 220.00, 261.63), (130.81, 196.00, 261.63), (146.83, 174.61, 220.00), (196.00, 246.94, 293.66)]
    for idx in range(int(math.ceil(total_dur / 2.0))):
        t0, t1 = idx * 2.0, min(total_dur, (idx + 1) * 2.0)
        i0, i1 = int(t0 * SR_MIX), int(t1 * SR_MIX)
        if i1 <= i0:
            continue
        seg_t = t[i0:i1] - t0
        chord = chords[idx % 4]
        env = np.minimum(1.0, seg_t / 0.08) * np.minimum(1.0, (t1 - t0 - seg_t) / 0.10 + 0.25)
        pad = sum(0.22 * np.sin(2 * np.pi * f * seg_t) + 0.07 * np.sin(4 * np.pi * f * seg_t) for f in chord)
        pad += 0.25 * np.sin(np.pi * chord[0] * seg_t) * np.exp(-seg_t * 0.8)
        for b in range(4):
            m = seg_t >= b * 0.5
            dt = seg_t[m] - b * 0.5
            pad[m] += 0.10 * np.sin(2 * np.pi * chord[0] * dt) * np.exp(-dt * 10.0)
        music[i0:i1] += pad * env

    music *= np.minimum(1.0, t / 0.25) * np.minimum(1.0, (total_dur - t) / 0.35 + 0.15)
    music = 0.075 * music / max(1e-6, np.max(np.abs(music)))
    music_raw_path = proj / "audio" / "music_raw.wav"
    write_wav_48k(music_raw_path, music.astype(np.float32))

    music_full_path = proj / "music_full.wav"
    sp.run([
        "ffmpeg", "-v", "error", "-y", "-i", str(music_raw_path), "-i", str(voice_full_path),
        "-filter_complex", "[0:a]volume=0.55[m];[m][1:a]sidechaincompress=threshold=0.015:ratio=6:attack=25:release=250:makeup=1[out]",
        "-map", "[out]", "-ar", str(SR_MIX), "-ac", "1", str(music_full_path),
    ], check=True)

    # Procedural SFX per scene from sfx keywords
    sfx = np.zeros(total_samples, dtype=np.float64)
    rng = np.random.default_rng(42)
    def add_sfx(at_t, arr, g=0.35):
        i0 = int(round(at_t * SR_MIX))
        if 0 <= i0 < total_samples:
            n = min(len(arr), total_samples - i0)
            sfx[i0:i0 + n] += arr[:n] * g

    for i, s in enumerate(timeline):
        desc = s.get("sfx", "").lower()
        t0 = s["t0"]
        if i > 0:
            add_sfx(t0 + 0.04, whoosh_sfx(rng), 0.26)
        if any(k in desc for k in ("slam", "shatter", "crack", "thud", "alarm")):
            add_sfx(t0 + 0.25, slam_sfx(rng), 0.34)
        if any(k in desc for k in ("tick", "click", "bot", "spin")):
            for k in range(4):
                add_sfx(t0 + 0.2 + k * 0.22, tick_sfx(), 0.30)
        if any(k in desc for k in ("chime", "chord", "ding")):
            add_sfx(t0 + 0.35, chime_sfx(), 0.30)
        add_sfx(t0 + min(0.6, s["dur"] * 0.4), pop_sfx(), 0.28)

    sfx_full_path = proj / "audio" / "sfx_full.wav"
    write_wav_48k(sfx_full_path, np.clip(sfx, -0.95, 0.95).astype(np.float32))

    master_path = proj / "audio_master.wav"
    sp.run([
        "ffmpeg", "-v", "error", "-y",
        "-i", str(voice_full_path), "-i", str(music_full_path), "-i", str(sfx_full_path),
        "-filter_complex", "[0:a][1:a][2:a]amix=inputs=3:weights=1 1 0.5:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=7[out]",
        "-map", "[out]", "-ar", str(SR_MIX), "-ac", "1", str(master_path),
    ], check=True)
    print(f"Built voice_meta.json ({total_dur:.3f}s, {total_frames} frames) and audio_master.wav in {proj}")


if __name__ == "__main__":
    main()
