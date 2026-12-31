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
# 내레이션이 나오는 동안 음악을 줄이고, 자막은 켜고 끌 수 있게 넣는다
ffmpeg -loglevel error -y -framerate 30 -i "$T/%05d.jpg" -i "$T/m.wav" -i narration.flac -i narration.srt -filter_complex \
  "[2:a]aresample=44100,pan=stereo|c0=c0|c1=c0,asplit[v][k];[1:a]volume=0.75[m];[m][k]sidechaincompress=threshold=0.02:ratio=6:attack=60:release=450:makeup=1[d];[d][v]amix=inputs=2:normalize=0,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=44100[a]" \
  -map 0:v -map "[a]" -map 3:s -c:v libx264 -preset medium -crf 23 -maxrate 5M -bufsize 12M -pix_fmt yuv420p -c:a aac -b:a 192k \
  -c:s mov_text -metadata:s:s:0 language=kor -disposition:s:0 0 -t 90 -movflags +faststart raised_books.mp4
