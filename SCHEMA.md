# AI Animator 2.0 — Architecture & Schema Specification (`v2.0.0`)

Isolated upgrade over the read-only V1 pipeline in `../AI animator`. Designed for modular nine-stage short-form production across **Instagram Reels** and **YouTube Shorts**, preserving V1's paper cut-out aesthetic, **Leo** & **Toby** rigs, audio mastering quality, `1080×1920 @ 30fps` CRF 16 rendering, and non-mixed TTS safety while adding schema validation, story evaluation, platform adaptation, modular QA, and analytics feedback.

---

## 1. Repository Layout

```text
ai-animator-v2/
├── AGENTS.md                        # Antigravity V2 workflow & boundaries
├── VIDEO_RULES.md                   # Quality, aesthetic, audio & platform standards
├── SCHEMA.md                        # This V2 specification
├── requirements.txt                 # Isolated Python dependencies (V2 venv)
├── package.json                     # Isolated Node/Playwright dependencies
├── .env.example                     # Optional GEMINI_API_KEY template
├── config/
│   ├── global.json                  # Niche defaults, scoring weights, duration bounds
│   ├── instagram.json               # Instagram Reels export, safe zone & caption profile
│   ├── youtube.json                 # YouTube Shorts export, safe zone & caption profile
│   ├── audio_profiles.json          # Mood chord progressions, ducking & voice EQ settings
│   └── animation_profiles.json      # Camera presets, transitions, rig animation tuning
├── schemas/
│   ├── research.schema.json
│   ├── scenes.schema.json
│   ├── storyboard.schema.json
│   ├── voice_meta.schema.json
│   ├── platform_config.schema.json
│   ├── qa_report.schema.json
│   └── performance.schema.json
├── engine/
│   ├── common/                      # Schema validator, version migrations, cache utils
│   ├── content/                     # Stage 1 (research) + Stage 2 (script & scoring)
│   ├── storyboard/                  # Stage 3 (scene composition, camera, transitions)
│   ├── audio/                       # Stage 4 (TTS cache, whisper PCM sync, mood mix)
│   ├── animation/                   # Stage 5 (character/scene driver & animation bridge)
│   ├── rendering/                   # Stage 6 (Playwright/FFmpeg renderer & cover export)
│   ├── publishing/                  # Stage 8 (IG/YT metadata packs & approval gate)
│   └── analytics/                   # Stage 9 (CSV/JSON importer & retention feedback)
├── qa/
│   ├── technical_qa.py              # Resolution, FPS, duration, codec, silent gaps
│   ├── audio_qa.py                  # LUFS, true peak, SNR, voice-above-music dB
│   ├── visual_qa.py                 # Low-motion check, blank/overlap checks, qa_sheet.jpg
│   ├── content_qa.py                # Weighted story/hook/pacing/originality checks
│   ├── platform_qa.py               # Safe-zone bounds & IG/YT cover/metadata readiness
│   └── qa_check.py                  # Consolidated orchestrator -> qa_report.json
├── templates/
│   ├── index.html                   # Shared Canvas runner loading ../../templates/rig.js
│   ├── rig.js                       # Preserved window.RIG + extended gesture/emotion hooks
│   └── characters/                  # Registry & modular character definitions (Leo, Toby, ...)
├── fonts/
│   └── Montserrat-ExtraBold.ttf
├── scripts/                         # Thin CLI wrappers over engine/* and qa/*
├── migration/
│   ├── ORIGINAL_PROJECT_MAP.md
│   ├── CHANGELOG.md
│   ├── COMPATIBILITY_REPORT.md
│   └── ROLLBACK.md
├── tests/                           # Schema validation, migration & smoke tests
└── created videos/<Video Title>/    # Isolated per-video workspace
    ├── research.json
    ├── script.md                    # Single narrative source of truth
    ├── scenes.json
    ├── storyboard.json
    ├── voice_meta.json
    ├── audio/
    ├── video_build/                 # Minimal scene override + scenes.js (reuses shared rig)
    ├── video_frames/
    ├── exports/
    │   ├── instagram/               # final.mp4, cover.png, metadata.json, checklist.md
    │   └── youtube/                 # final.mp4, cover.png, metadata.json, checklist.md
    ├── analytics/
    │   └── performance.json
    └── qa_report.json
```

---

## 2. Nine-Stage Pipeline & Module Dependencies

```text
[Stage 1: Content Intelligence] engine/content/research.py
   │ outputs: research.json
   ▼
[Stage 2: Script Engineering]   engine/content/script_eng.py + evaluator.py
   │ outputs: script.md (single source of truth), scenes.json + quality score
   ▼
[Stage 3: Storyboard Planning]  engine/storyboard/planner.py
   │ outputs: storyboard.json (layers, safe positions, camera, transitions, motion seed)
   ▼
[Stage 4: Voice & Audio]        engine/audio/tts.py + aligner.py + mixer.py
   │ outputs: audio/voice/NN.wav, voice_meta.json, voice_full.wav, music_full.wav, sfx_full.wav, audio_master.wav
   ▼
[Stage 5: Character Animation]  templates/rig.js + templates/characters/ + video_build/scenes.js
   │ preserves window.RIG API; consumes storyboard.json + voice_meta.json
   ▼
[Stage 6: Render & Adaptation]  engine/rendering/renderer.mjs + platform_adapter.py
   │ outputs: video_frames/, exports/instagram/{final.mp4,cover.png}, exports/youtube/{final.mp4,cover.png}
   ▼
[Stage 7: Automated QA]         qa/qa_check.py (technical, audio, visual, content, platform)
   │ outputs: qa_report.json, qa_sheet.jpg (critical failures block Stage 8)
   ▼
[Stage 8: Publishing Prep]      engine/publishing/packager.py
   │ outputs: metadata.json + checklist.md per platform (human approval required)
   ▼
[Stage 9: Analytics & Learning] engine/analytics/importer.py + analyzer.py
   │ imports manual CSV/JSON -> analytics/performance.json + lessons fed back to Stages 1–2
```

### Dependency Rules
- **Unidirectional flow:** Downstream stages validate upstream JSON contracts via `engine/common/validator.py` before executing expensive steps (TTS, Whisper, Chromium).
- **No redundant engines:** `rig.js` stays shared under `templates/` unless a project explicitly enables `video_build/rig_override.js`.
- **Caching:** Unchanged `research.json` topic hashes, TTS `(line, voice, style)` hashes, WAV digests (for Whisper skip), and scene frame hashes skip redundant recomputation.

---

## 3. Versioned JSON Contracts (`"schema_version": "2.0.0"`)

All V2 artifacts carry `"schema_version": "2.0.0"`. `engine/common/migrations.py` transparently upgrades unversioned V1 `scenes.json` and `voice_meta.json` payloads with safe defaults.

### A. `research.json` (Stage 1)
- `schema_version`: `"2.0.0"`
- `topic`: `string`
- `genre`: `"personal_finance" | "tech_safety" | "smart_habits" | "explainer"`
- `audience`: `string` (default: English-speaking young adults, global + India-relatable)
- `language`: `"en"`
- `content_objective`: `string`
- `emotional_journey`: `string[]` (ordered arc: e.g. `["curiosity", "shock", "clarity", "resolve"]`)
- `originality`: `{ "angle": string, "prior_titles_checked": string[], "overlap_risk": "low"|"medium"|"high" }`
- `trend_dependency`: `"evergreen" | "seasonal" | "timely"`
- `platform_targets`: `["instagram", "youtube"]`

### B. `script.md` (Stage 2 — Single Narrative Source of Truth)
Avoids keeping both `script.json` and `script.md` out of sync. Uses YAML frontmatter (`title`, `target_duration_sec`, `hook`, `twist`, `payoff`, `cta`, `quality_scores`) followed by the scene markdown table (`# | Speaker | Line | Emotion | Visual Beat | Retention Purpose`).

### C. `scenes.json` (Stage 2 Compiled Scene Contract)
Preserves V1 top-level array or `{ "schema_version": "2.0.0", "title": ..., "mood": ..., "scenes": [...] }`.
Each scene includes:
- **Core V1 fields (preserved):** `id`, `speaker`, `voice`, `style`, `line`, `action`, `background`, `sfx`, `pause_before`, `pause_after`
- **V2 fields (defaulted cleanly during V1 migration):**
  - `purpose`: `"hook" | "setup" | "conflict" | "escalation" | "twist" | "resolution" | "cta"`
  - `emotion`: `"neutral" | "happy" | "smug" | "shocked" | "sad" | "proud"`
  - `retention_purpose`: `string` (why the viewer stays through this beat)
  - `camera`: `{ "type": "push_in"|"pull_out"|"pan"|"punch_in", "zoom_from": number, "zoom_to": number }`
  - `animation`: `{ "characters": [{"who": string, "pose": string, "expr": string, "age": number}], "props": string[] }`
  - `caption_config`: `{ "words_per_chunk": number, "highlight_color": string, "offset_y": number|null }`
  - `timing`: `{ "target_wps": number, "min_sec": number, "max_sec": number }`

### D. `storyboard.json` (Stage 3 Spatial & Motion Contract)
- `schema_version`: `"2.0.0"`, `seed`: `integer` (deterministic PRNG across renders)
- `scenes[]`:
  - `scene_id`: matches `scenes[].id`
  - `layers`: `{ "background": object, "characters": object[], "foreground": object }`
  - `camera`: `{ "preset": string, "shake_amp": number, "pan_px": [number, number] }`
  - `visual_focus`: `string` (single focal point per beat)
  - `transition_in`: `{ "type": "paper_swipe"|"paper_tear"|"whip_pan"|"match_cut"|"none", "frames": number }`
  - `motion_events`: `[{ "at_norm": number, "kind": string, "target": string }]`

### E. `voice_meta.json` (Stage 4 Timeline Contract)
Preserves exact V1 structure (`fps: 30`, `width: 1080`, `height: 1920`, `duration`, `total_frames`, `scenes[]` with `t0`, `t1`, `dur`, `pause_before`, `voice_dur`, `pause_after`, `f0`, `f1`, `nframes`, `words[]`, `amp[]`), adding:
- `schema_version`: `"2.0.0"`
- `tts_engine`: `"gemini" | "kokoro"` + `engine_consistency_verified`: `true`
- `audio_hashes`: `{ "<scene_id>": "<sha256>" }` for frame-accurate sync verification & Whisper caching.

### F. Platform Configuration Files (`config/instagram.json`, `config/youtube.json`)
Each platform config defines:
- `schema_version`, `platform` (`"instagram"` | `"youtube"`)
- `resolution`: `[1080, 1920]`, `aspect_ratio`: `"9:16"`, `fps`: `30`
- `video_codec`: `"libx264"`, `crf`: `16`, `audio_codec`: `"aac"`, `audio_bitrate`: `"192k"`, `sample_rate`: `48000`
- `duration_sec`: `{ "min": number, "max": number, "recommended": [25, 55] }`
- `safe_zones`: `{ "x_min": 80, "x_max": 960, "y_min": 220, "y_max": 1460 }` (or platform-tuned margins)
- `caption`: `{ "font": "MontserratExtraBold", "size_px": 84, "outline_px": 8, "y": number }` (IG & YT slightly offset to avoid respective bottom UI overlays)
- `cover`: `{ "width": 1080, "height": 1920, "frame_strategy": "hook_or_peak", "format": "png" }`
- `export`: `{ "subdir": "exports/instagram" | "exports/youtube", "filename": "final.mp4", "requires_human_approval": true }`

### G. `qa_report.json` (Stage 7) & `analytics/performance.json` (Stage 9)
- **`qa_report.json`**: `schema_version`, `project`, `overall_status` (`"PASS" | "FAIL"`), `blocking_failures[]`, `warnings[]`, `modules` (`technical`, `audio`, `visual`, `content`, `platform`), `qa_sheet_path`.
- **`analytics/performance.json`**: `schema_version`, `entries[]` keyed by `platform` + `video_id` + `published_at`, tracking `views`, `reach_or_impressions`, `viewed_vs_swiped_pct`, `avg_view_duration_sec`, `avg_percentage_viewed`, `likes`, `comments`, `shares`, `follows_or_subscribers`, `retention_curve` (`[{"t": number, "pct": number}]`), `drop_off_scenes[]`, and `comparison_vs_history`.

---

## 4. Content Scoring & Migration Strategy

### Content Scoring Weights (`config/global.json`)
Internal pre-render quality heuristics (not platform algorithm claims):
- Hook strength: **20%**
- Story structure (conflict / escalation / twist): **20%**
- Pacing (natural flow, no artificial padding): **20%**
- Visual storytelling relevance: **15%**
- Audio/SFX fit: **10%**
- Ending satisfaction: **10%**
- Originality vs prior project history: **5%**

### Schema Migration Strategy
1. Any V1 JSON without `"schema_version"` is detected as `"1.0.0"`.
2. `engine/common/migrations.py` upgrades `"1.0.0"` -> `"2.0.0"` cleanly in memory (never mutating read-only V1 files in `../AI animator`).
3. Future `2.x.y` additions remain backward-compatible; breaking field changes bump major version (`3.0.0`) with an explicit transform function.
