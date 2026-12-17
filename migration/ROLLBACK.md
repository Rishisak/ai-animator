# Rollback Procedure

`AI animator` (V1) and `ai-animator-v2` (V2) are completely separate sibling directories with no symlinks or shared mutable files.

## Immediate Rollback to Production V1
1. Switch working directory back to the untouched V1 folder:
   ```powershell
   cd "c:\Users\rishi\OneDrive\Desktop\AI animator"
   ```
2. Run V1 scripts directly as documented in `c:\Users\rishi\OneDrive\Desktop\AI animator\AGENTS.md`:
   - `python scripts/gen_voice.py --project "created videos/<Title>" --engine auto`
   - `python scripts/build_audio_meta.py --project "created videos/<Title>"`
   - `node scripts/render_video.mjs --project "created videos/<Title>"`
   - `python qa_check.py final.mp4 --voice voice_full.wav --music music_full.wav`

## Removing V2 Experimental Workspace (if ever desired)
Because no V1 files or git commits were modified, deleting `c:\Users\rishi\OneDrive\Desktop\ai-animator-v2` leaves the V1 production system and git history 100% intact.
