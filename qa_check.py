#!/usr/bin/env python3
"""Fails a render that breaks VIDEO_RULES.md. Needs ffmpeg/ffprobe on PATH."""
import argparse, json, math, re, subprocess as sp, sys

def run(*a):
    return sp.run(a, capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)

def ff(path, *a):
    return run("ffmpeg", "-hide_banner", "-nostats", "-i", path, *a, "-f", "null", "-").stderr

def windows_db(path, step=0.5):
    out = run("ffmpeg", "-v", "error", "-i", path, "-af",
              f"aresample=16000,asetnsamples={int(16000*step)},astats=metadata=1:reset=1,"
              "ametadata=print:key=lavfi.astats.Overall.RMS_level:file=-",
              "-f", "null", "-").stdout
    return [float(x) for x in re.findall(r"RMS_level=(\S+)", out)]

ap = argparse.ArgumentParser()
ap.add_argument("video"); ap.add_argument("--voice"); ap.add_argument("--music")
args = ap.parse_args()
fails = []
def check(ok, msg):
    print(("PASS " if ok else "FAIL ") + msg)
    if not ok: fails.append(msg)

info = json.loads(run("ffprobe", "-v", "error", "-print_format", "json",
                      "-show_streams", "-show_format", args.video).stdout)
v = next(s for s in info["streams"] if s["codec_type"] == "video")
num, den = map(int, v["r_frame_rate"].split("/"))
dur = float(info["format"]["duration"])
check((v["width"], v["height"]) == (1080, 1920), f"size {v['width']}x{v['height']}")
check(num / den >= 30, f"fps {num/den:.0f}")
check(35 <= dur <= 45, f"duration {dur:.1f}s")

log = ff(args.video, "-vn", "-af", "ebur128=peak=true").split("Summary:")[1]
lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", log)[1])
peak = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", log)[1])
check(-15 <= lufs <= -13, f"loudness {lufs} LUFS")
check(peak <= -1.0, f"true peak {peak} dBFS")

log = ff(args.video, "-vn", "-af", "silencedetect=n=-40dB:d=0.5")
gaps = [float(x) for x in re.findall(r"silence_duration: ([\d.]+)", log)]
check(not gaps, f"silent gaps over 0.5s: {gaps}")

# motion: mean frame-to-frame difference per second (threshold is a heuristic)
out = run("ffmpeg", "-v", "error", "-i", args.video, "-an", "-vf",
          "fps=12,scale=270:480,tblend=all_mode=difference,signalstats,"
          "metadata=print:key=lavfi.signalstats.YAVG:file=-", "-f", "null", "-").stdout
per, t = {}, 0.0
for line in out.splitlines():
    if "pts_time" in line: t = float(line.split("pts_time:")[1])
    elif "YAVG=" in line: per.setdefault(int(t), []).append(float(line.split("=")[1]))
still = [s for s, x in sorted(per.items()) if sum(x) / len(x) < 1.5]
check(len(still) <= 0.1 * dur, f"low-motion seconds: {len(still)} -> {still}")

if args.voice and args.music:
    pairs = [(a, b) for a, b in zip(windows_db(args.voice), windows_db(args.music))
             if a > -30 and math.isfinite(b)]
    if pairs:
        gap = sorted(a - b for a, b in pairs)[len(pairs) // 2]
        check(gap >= 18, f"voice above music by {gap:.1f} dB (median)")

cols = 5
rows = math.ceil(dur / cols)
run("ffmpeg", "-v", "error", "-y", "-i", args.video, "-vf",
    f"fps=1,scale=216:-1,tile={cols}x{rows}", "-frames:v", "1", "qa_sheet.jpg")
print(f"\n{len(fails)} failure(s). Contact sheet: qa_sheet.jpg")
sys.exit(1 if fails else 0)
