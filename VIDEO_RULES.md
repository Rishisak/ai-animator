# VIDEO_RULES: vertical story video generator

You are the director, animator and editor. Take `SCRIPT.md` and produce `final.mp4`.
Every rule is mandatory. If a rule can't be met, stop and report it. Never skip silently.

## 1. Output
- 1080x1920, **30 fps**, H.264 + AAC 48 kHz, 35-45 s.
- Keep faces and text inside x 80-960, y 220-1500 (app UI covers the rest).
- Keep the current paper cut-out style: textures, soft drop shadows, tape labels.

## 2. Pipeline (in this order)
1. Parse SCRIPT.md into `scenes.json` (id, line, speaker, action, background, sfx).
2. Generate one voice file per line: `audio/voice/NN.wav`.
3. Measure each file. **Scene length = voice length + 0.15 s** (more only for a written pause).
4. Get word timestamps (faster-whisper, `word_timestamps=True`) for captions.
5. Build character rigs once, reuse in every scene.
6. Animate, then mix audio, then render.
7. Run `python qa_check.py final.mp4 --voice voice_full.wav --music music_full.wav`.
   `voice_full.wav` and `music_full.wav` are the stems exactly as mixed (same gain and ducking).
8. Open `qa_sheet.jpg`, check section 8, fix, re-render. Deliver only after a pass.

## 3. Characters
- **Leo** (hero): teal hoodie, round glasses, calm, small confident smile.
- **Toby** (rival): orange jacket, spiky hair, phone in hand, loud.
- 2D paper cut-outs as layered parts: head, hair, eyes, brows, mouth, torso, upper arms,
  forearms, hands, legs. Each part rotates around its own joint.
- Required states: blink every 2-4 s; mouth closed/half/open driven by voice amplitude;
  breathing (scale 1.00-1.02); 5 expressions (happy, smug, shocked, sad, proud);
  poses (stand, walk, point, facepalm, jump, hold phone).
- A character is on screen in every scene, at least 35% of frame height.
- Ages 22, 32, 42, 52 must look different (hair, glasses, posture), same colours.
- The star mascot may react. It is never the main character.

## 4. Animation
- Nothing is fully still for more than 0.5 s.
- A new visual event (action, cut, prop, number) every 1.5 s or less.
- 3 layers in every scene: background (slow parallax), characters (acting), foreground (particles/props).
- Camera always moves: push-in, pan, or punch-in (1.00 to 1.15) on key numbers.
- Use easing everywhere (`easeOutBack` entrances, `easeInOut` moves). No linear motion.
- Actions have anticipation (crouch before jump) and overshoot, then settle.
- Numbers count up; coin stacks drop one coin at a time with a small bounce.
- Transitions: 6-10 frames (paper swipe, tear, whip pan, match cut). **No blank frames.**
- One composition per idea. Do not hold one layout while the narrator keeps talking.

## 5. Voice
Primary: `gemini-3.8-flash-tts` (Gemini API free tier, `google-genai>=2.25.0`).
Do NOT use the older `*-preview-tts` models; they are being retired.

```python
import base64
from google import genai
client = genai.Client()  # reads GEMINI_API_KEY

def tts(text, voice, style, path):
    r = client.interactions.create(
        model="gemini-3.8-flash-tts",
        input=[{"type": "user_input", "content": [{
            "type": "text", "text": text,
            "annotations": [{"type": "speech_metadata", "style": style}]}]}],
        response_format={"type": "audio"},
        generation_config={"speech_config": [{"voice": voice}]},
    )
    with open(path, "wb") as f:
        f.write(base64.b64decode(r.output_audio.data))
```
| Speaker | Voice | Style |
|---|---|---|
| Narrator | Puck | energetic Indian English storyteller, crisp diction, punchy, slightly fast |
| Leo | Achird | calm, friendly, confident |
| Toby | Fenrir | cocky, excited, teasing |

- Style text goes only in `speech_metadata`, never in the spoken line.
- 2.5-3 words per second. Stress the numbers. 0.3 s pause before each reveal.
- On a rate limit, wait and retry. Cache files; regenerate only changed lines.
- Fallback if the quota is gone: Kokoro (`kokoro-onnx`, runs on CPU) for ALL lines, never mixed.

## 6. Mix
- Voice chain: `highpass=f=90, acompressor=ratio=3, equalizer=f=3000:t=q:w=1:g=3`.
- No notch or band-reject filter on the voice or the master.
- Music: instrumental, no lead melody, at least **18 dB below the voice** while anyone speaks.
  Duck with `sidechaincompress`.
- SFX on every major action (coin, whoosh, pop, record scratch), 6 dB below voice.
- Master: `loudnorm=I=-14:TP=-1.5:LRA=7`.
- No silence over 0.5 s.

## 7. Captions
- Word-synced from timestamps, 1-4 words at a time, active word highlighted yellow.
- Heavy sans font (Montserrat ExtraBold or Poppins Bold), 80 px or larger, 8 px dark outline.
- Position y 1250-1400. No thin handwriting font for captions.
- Captions are the spoken words, not a summary.

## 8. Visual check (look at qa_sheet.jpg)
- [ ] Frame 0 already shows both characters and the hook text (no empty intro)
- [ ] A character is visible in every frame
- [ ] No two neighbouring frames look the same
- [ ] No blank or half-built frames
- [ ] All text readable at thumbnail size
- [ ] Numbers on screen match SCRIPT.md exactly
- [ ] Disclaimer readable on the result scene
