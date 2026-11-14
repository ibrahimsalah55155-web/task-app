# OSINT 3D Reel (English)

60-second vertical reel (1080x1920, 30 fps): seven Three.js scenes, an American English
narration, English captions/SRT, a synthesized cinematic score and mechanical SFX.

| Step | Command |
|---|---|
| Narration (Kokoro TTS, `am_onyx`+`am_michael` blend) | `python3 audio/narrate.py <dir with kokoro-v1.0.onnx + voices-v1.0.bin>` |
| Captions + SRT from the real narration timing | `python3 audio/captions.py` |
| Music + SFX | `python3 audio/score.py` |
| Frames (headless Chromium) | `npm install && node render.mjs frames 0 1800` |
| Mix + encode | `./build.sh` |

Outputs: `build/osint-reel-en.mp4`, `build/osint-reel-en.srt`. Timeline lives in `script.json`.
