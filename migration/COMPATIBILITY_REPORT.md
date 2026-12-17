# Compatibility Report (V1 ↔ V2)

## Preserved Contracts
- **`window.RIG` (`templates/rig.js`)**: All V1 exports (`TAU`, `clamp`, `lerp`, `seg`, `mod`, `EZ`, `RNG`, `PAL`, `rrectPts`, `ellipsePts`, `capsulePts`, `cut`, `pat`, `drawTapeTag`, `drawCoin`, `drawCoinStack`, `drawCharacter`) remain intact and backward-compatible.
- **`voice_meta.json`**: Preserves root keys (`fps: 30`, `width: 1080`, `height: 1920`, `duration`, `total_frames`, `scenes[]`) and per-scene keys (`t0`, `t1`, `dur`, `f0`, `f1`, `nframes`, `words[]`, `amp[]`). V2 adds optional `schema_version`, `tts_engine`, `audio_hashes`.
- **Audio Chain**: Voice EQ/comp (`highpass=f=90`, `acompressor=ratio=3`, `equalizer=f=3000:g=3`, `-15 LUFS`), sidechain-ducked music, `-6 dB` SFX, and `-14 LUFS` master loudnorm are preserved.

## Intentional Changes & Breaking Differences (Isolated in V2)
1. **Flexible Duration Bounds:** V1 `qa_check.py` failed outside `35–45s`. V2 uses `config/{instagram,youtube}.json` (recommended `25–55s`).
2. **Dual Platform Exports:** V1 wrote a single `final.mp4` in the video root. V2 exports `exports/instagram/final.mp4` and `exports/youtube/final.mp4` with platform-tuned caption Y positions and `cover.png`.
3. **Shared `rig.js` Referencing:** V1 copied `rig.js` per video. V2 references `templates/rig.js` cleanly by default unless overridden per video.
4. **Schema Validation & Versioning:** V2 enforces `"schema_version": "2.0.0"`; V1 unversioned payloads are upgraded automatically via `engine/common/migrations.py`.
5. **Known Dependency Workaround Preserved:** `faster-whisper 1.2.1` + `av 19.0.2` fails on direct file paths (`metadata_errors`); V2 preserves the FFmpeg 16 kHz PCM pipe workaround.
