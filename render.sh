#!/bin/bash
# One-shot render script for Cycling Day animation
# Run inside Docker: docker run --rm -v ${PWD}:/workspace cycling-day /workspace/render.sh

set -euo pipefail

cd /workspace/cycling-day/engine

echo "=== Generating voiceover (Kokoro TTS) ==="
../kit/.venv/bin/python ../stick-figure/engine/tools/tts_kokoro.py am_michael 1.12
cp audio/vo_kokoro.wav audio/vo.wav
ffmpeg -y -i audio/vo.wav -c:a aac -b:a 128k audio/vo.m4a

echo "=== Generating word timings + captions ==="
../kit/.venv/bin/python ../kit/words.py audio/vo.wav script.json
../kit/.venv/bin/python captions.py audio/vo.words.json > /tmp/captions_output.txt
cat /tmp/captions_output.txt

echo "=== IMPORTANT: Update src/shots.js with the CAPTIONS and DURATION from above ==="
echo "Press Enter to continue after updating, or Ctrl+C to abort..."
read -r

echo "=== Rendering video frames (this takes 3-10 minutes) ==="
node render.mjs video silent.mp4 30

echo "=== Muxing audio + scaling to 1080x1920 ==="
ffmpeg -y -i silent.mp4 -i audio/vo.wav -map 0:v -map 1:a \
  -vf scale=1080:1920:flags=lanczos \
  -c:v libx264 -crf 17 -pix_fmt yuv420p \
  -af "apad,loudnorm=I=-14:TP=-1.5" -c:a aac -b:a 192k -shortest \
  cycling-day.mp4

echo "=== DONE: cycling-day.mp4 ready ==="
ls -lh cycling-day.mp4