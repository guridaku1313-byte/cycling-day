# Cycling Day - Zack D Films Style Animation

"What if a human cycles for a whole day?" - A 3D cartoon explainer short (9:16, ~32.5s)

## Project Structure
```
cycling-day/
├── engine/                 # Three.js animation engine
│   ├── src/
│   │   ├── shots.js        # Main edit - shots, captions, timing
│   │   ├── human.js        # Cyclist character with helmet/jersey
│   │   ├── props.js        # Bike, glycogen, muscle fibers, heart, kidney, thermometer, hospital bed
│   │   ├── anim.js         # Animation helpers (easing, IK, camera)
│   │   ├── textures.js     # Procedural textures
│   │   ├── materials.js    # Three.js materials
│   │   └── main.js         # Renderer + post-processing
│   ├── index.html          # Preview page (open with ?t=TIME for stills)
│   ├── render.mjs          # Playwright/ffmpeg renderer
│   ├── captions.py         # Generate CAPTIONS from word timings
│   └── package.json
├── audio/                  # Voiceover files (vo.wav, vo.m4a)
├── script.json             # Voiceover script (13 lines)
├── kit/                    # Shared fonts, setup scripts (copy from skill)
└── node_modules/           # Three.js, Playwright (npm install)
```

## Quick Start (when virtualization is enabled)

### 1. Install Dependencies
```bash
cd cycling-day/engine
npm install
# Link shared playwright from kit if available:
# ln -s ../../kit/node_modules node_modules  # Mac/Linux
# Or on Windows PowerShell:
# New-Item -ItemType Junction -Path node_modules -Target ../../kit/node_modules
```

### 2. Set Up Voice Models (for TTS + word timings)
```bash
cd ../kit
bash setup.sh --voice    # Downloads ~1GB models (Kokoro TTS + Parakeet ASR)
```

### 3. Generate Voiceover (free Kokoro TTS)
```bash
cd ../engine
python ../kit/.venv/bin/python ../stick-figure/engine/tools/tts_kokoro.py am_michael 1.12
# Creates audio/vo_kokoro.wav
cp audio/vo_kokoro.wav audio/vo.wav
# Also make m4a for browser preview:
ffmpeg -i audio/vo.wav -c:a aac -b:a 128k audio/vo.m4a
```

### 4. Generate Word Timings + Captions
```bash
python ../kit/.venv/bin/python ../kit/words.py audio/vo.wav script.json
# Creates audio/vo.words.json
python captions.py audio/vo.words.json
# Copy output over CAPTIONS + DURATION in src/shots.js
```

### 5. Preview in Browser
```bash
python -m http.server 8000
# Open http://localhost:8000/index.html  (click to play with audio)
# Or http://localhost:8000/index.html?t=14.5  (still frame at 14.5s)
```

### 6. Render Video
```bash
# Render frames to MP4 (no audio)
node render.mjs video silent.mp4 30

# Add voiceover, normalize loudness, scale to 1080x1920
ffmpeg -i silent.mp4 -i audio/vo.wav -map 0:v -map 1:a \
  -vf scale=1080:1920:flags=lanczos \
  -c:v libx264 -crf 17 -pix_fmt yuv420p \
  -af "apad,loudnorm=I=-14:TP=-1.5" -c:a aac -b:a 192k -shortest \
  cycling-day.mp4
```

## Shot Breakdown (32.5s total)

| Shot | Time | Content |
|------|------|---------|
| 1 | 0.0 - 4.2 | Cyclist riding strong at dawn (hook) |
| 2 | 4.2 - 5.6 | Glycogen molecules depleting (molecular view) |
| 3 | 5.6 - 9.0 | Muscle fibers tearing, inflammation |
| 4 | 9.0 - 12.5 | Heart strain, thickened blood pumping |
| 5 | 12.5 - 16.0 | Kidneys filtering broken proteins |
| 6 | 16.0 - 20.5 | Core temperature rising (thermometer) |
| 7 | 20.5 - 32.5 | Hospital payoff - cyclist in bed, IV, monitor |

## Customization

- **Edit script**: Modify `script.json` (list of sentences)
- **Adjust timing**: Change `CAPTIONS` and `DURATION` in `src/shots.js`
- **Modify shots**: Edit shot functions in `src/shots.js`
- **Swap props**: Add new props in `src/props.js`
- **Change character**: Modify `makeHuman()` in `src/human.js`

## Notes

- Rendering: ~0.2-0.5s/frame on GPU, ~3-5 min for full render
- Use `GL=swiftshader` env var for software rendering (no GPU)
- 9:16 aspect (720x1280) for Reels/Shorts/TikTok
- Zack D Films style: blue studio sky, slow-mo impacts, red force ripple, 1-3 word captions

## Files Already Created

All source files are in place. You just need to:
1. Enable virtualization (BIOS → Windows Features)
2. Run the setup commands above
3. Render!

---

## Option A: Docker (reproducible, no local setup)

**Requirements:** Docker Desktop (Windows/Mac/Linux)

```bash
cd cycling-day

# Build image (first time: ~5-10 min, downloads models)
docker build -t cycling-day .

# Run interactive shell inside container
docker run --rm -it -v ${PWD}:/workspace cycling-day bash

# Inside container, run the one-shot render script:
./render.sh
```

The `render.sh` script does everything: TTS → captions → render → final MP4.

**Or use docker-compose:**
```bash
docker compose run --rm cycling-day ./render.sh
```

---

## Option B: GitHub Actions (free cloud render)

1. Push this folder to a GitHub repo
2. Enable Actions in the repo settings
3. Run the **"Render Cycling Day Animation"** workflow manually or on push
4. Download `cycling-day.mp4` from the workflow run artifacts (30-day retention)

The workflow (`.github/workflows/render.yml`) installs everything on `ubuntu-latest`, renders, and uploads the MP4.

---

## Option C: WSL2 (Windows native Linux)

If you have WSL2 with Ubuntu installed:

```bash
# In WSL terminal
cd /mnt/c/.../cycling-day/engine
sudo apt-get update && sudo apt-get install -y libatk1.0-0 libatk-bridge2.0-0 libatspi2.0-0 libxdamage1 ffmpeg python3 python3-pip python3-venv nodejs npm
npm ci
npx playwright install chromium
cd ../kit
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx espeakng-loader sherpa-onnx numpy soundfile
bash setup.sh --voice
cd ../engine
../kit/.venv/bin/python ../stick-figure/engine/tools/tts_kokoro.py am_michael 1.12
cp audio/vo_kokoro.wav audio/vo.wav
ffmpeg -i audio/vo.wav -c:a aac -b:a 128k audio/vo.m4a
../kit/.venv/bin/python ../kit/words.py audio/vo.wav script.json
../kit/.venv/bin/python captions.py audio/vo.words.json
# ^ paste output over CAPTIONS/DURATION in src/shots.js
node render.mjs video silent.mp4 30
ffmpeg -i silent.mp4 -i audio/vo.wav -map 0:v -map 1:a -vf scale=1080:1920:flags=lanczos -c:v libx264 -crf 17 -pix_fmt yuv420p -af "apad,loudnorm=I=-14:TP=-1.5" -c:a aac -b:a 192k -shortest cycling-day.mp4
```