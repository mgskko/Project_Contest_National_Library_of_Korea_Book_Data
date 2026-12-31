#!/usr/bin/env bash
# 영상을 다시 만든다: bash raised_books/film/build.sh  (node+playwright, python3+numpy, ffmpeg 필요)
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm ci
npm run -s bundle
T=${FRAMES:-$(mktemp -d)}; mkdir -p "$T"  # FRAMES를 주면 끊긴 곳부터 이어서 그린다
N=2700; W=4; pids=()
for ((i = 0; i < W; i++)); do  # 무거운 장면이 한쪽에 몰리지 않게 75프레임씩 나눠 맡는다
  jobs=(); for ((a = i * 75; a < N; a += W * 75)); do jobs+=("$a-$((a + 75))"); done
  node render.js "$T" "${jobs[@]}" & pids+=($!)
done
for p in "${pids[@]}"; do wait "$p"; done
python3 music.py "$T/m.wav"
ffmpeg -loglevel error -y -framerate 30 -i "$T/%05d.jpg" -i "$T/m.wav" -c:v libx264 -preset medium -crf 23 -maxrate 5M -bufsize 12M -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart raised_books.mp4
