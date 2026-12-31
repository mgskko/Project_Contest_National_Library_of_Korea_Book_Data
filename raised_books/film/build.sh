#!/usr/bin/env bash
# 영상을 다시 만든다: bash raised_books/film/build.sh  (node+playwright, python3+numpy, ffmpeg 필요)
set -euo pipefail
cd "$(dirname "$0")"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
N=2612; W=4; Q=$((N / W)); pids=()
for ((i = 0; i < W; i++)); do node render.js "$T" $((i * Q)) $(((i + 1) * Q)) & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done
python3 music.py "$T/m.wav"
ffmpeg -loglevel error -y -framerate 30 -i "$T/%05d.jpg" -i "$T/m.wav" -c:v libx264 -preset fast -crf 25 -maxrate 3500k -bufsize 9M -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart raised_books.mp4
