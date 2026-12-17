# Cycling Day Animation - Docker Render Environment
# Build: docker build -t cycling-day .
# Run:   docker run --rm -v ${PWD}:/workspace cycling-day

FROM node:22-slim

# Install system dependencies for Playwright/Chromium + ffmpeg + Python
RUN apt-get update && apt-get install -y --no-install-recommends \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libatspi2.0-0 \
    libxdamage1 \
    libxrandr2 \
    libxss1 \
    libxcomposite1 \
    libxcursor1 \
    libxfixes3 \
    libxi6 \
    libxtst6 \
    libnss3 \
    libcups2 \
    libdrm2 \
    libxkbcommon0 \
    libgbm1 \
    libasound2 \
    libpango-1.0-0 \
    libcairo2 \
    libgdk-pixbuf-2.0-0 \
    ffmpeg \
    python3 \
    python3-pip \
    python3-venv \
    git \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

# Copy project files
COPY cycling-day/ ./cycling-day/

# Install Node dependencies
WORKDIR /workspace/cycling-day/engine
RUN npm ci

# Install Playwright Chromium (with system deps already satisfied)
RUN npx playwright install chromium

# Set up Python voice environment
WORKDIR /workspace/cycling-day/kit
RUN python3 -m venv .venv && \
    .venv/bin/pip install --no-cache-dir kokoro-onnx espeakng-loader sherpa-onnx numpy soundfile

# Download voice models (~1GB) - this layer caches
RUN .venv/bin/python -c "
import os, glob, shutil, tempfile
from kokoro_onnx import Kokoro
import espeakng_loader
data = espeakng_loader.get_data_path()
if len(data) > 100:
    short = os.path.join(tempfile.gettempdir(), 'kokoro-espeak-ng-data')
    if not os.path.exists(os.path.join(short, 'phontab')):
        shutil.rmtree(short, ignore_errors=True)
        shutil.copytree(data, short)
    data = short
k = Kokoro('models/kokoro-v1.0.onnx', 'models/voices-v1.0.bin')
" 2>/dev/null || true

# Pre-download models (will fail gracefully if not present, setup.sh handles it)
RUN bash setup.sh --voice 2>&1 | tail -20 || true

WORKDIR /workspace/cycling-day/engine

# Default command: show help
CMD ["echo", "Usage: docker run --rm -v \${PWD}:/workspace cycling-day /bin/bash -c 'cd /workspace/cycling-day/engine && ./render.sh'"]