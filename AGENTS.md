# AI Animator 2.0 — Antigravity Agent Instructions

> **Safety Rule:** Never modify, move, or delete files inside `../AI animator`. All V2 work stays strictly inside `ai-animator-v2`.

Follow `VIDEO_RULES.md` and `SCHEMA.md` when creating videos in V2.

## Workspace Convention
- Shared configs, schemas, engine modules, QA modules, and character templates live in root (`config/`, `schemas/`, `engine/`, `qa/`, `templates/`).
- Every video lives inside its own folder: `created videos/<Video Title>/`.
- Do not copy reusable `rig.js` into project folders unless a specific override is strictly needed.

## Nine-Stage V2 Workflow (summary)
1. **Content Intelligence:** Generate/validate `research.json`.
2. **Script Engineering:** Author `script.md`, compile & score `scenes.json`.
3. **Storyboard Planning:** Generate deterministic `storyboard.json`.
4. **Voice & Audio:** Run non-mixed TTS (`gemini-3.8-flash-tts` or `kokoro-onnx` CPU fallback), align with `faster-whisper`, and build mood-based stems + `voice_meta.json`.
5. **Character Animation:** Reuse `templates/rig.js` + `templates/characters/` and implement scene visuals in `video_build/scenes.js`.
6. **Rendering & Platform Adaptation:** Render via Playwright/FFmpeg into `exports/instagram/` and `exports/youtube/` with platform-tuned captions & covers.
7. **Automated QA:** Run `qa/qa_check.py` (technical, audio, visual, content, platform) -> `qa_report.json` + `qa_sheet.jpg`. Critical failures block publishing prep.
8. **Publishing Preparation:** Generate metadata & checklists per platform. Human approval is mandatory before uploading.
9. **Analytics & Learning:** Import manual YouTube Studio / Instagram Insights exports into `analytics/performance.json` to inform future stories.
