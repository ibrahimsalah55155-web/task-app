#!/usr/bin/env bash
# Mix the audio and encode the final reel. Needs: build/frames/*.jpg, audio/*.wav
set -euo pipefail
cd "$(dirname "$0")"
ffmpeg -hide_banner -loglevel error -y \
  -i audio/narration.wav -i audio/music.wav -i audio/sfx.wav -filter_complex "
  [0:a]aresample=48000,highpass=f=70,bass=g=2.5:f=130,equalizer=f=3200:t=q:w=1.2:g=2,
       acompressor=threshold=-22dB:ratio=3:attack=5:release=120:makeup=3,
       aecho=0.85:0.6:28|47:0.10|0.06,pan=stereo|c0=c0|c1=c0,asplit=2[vo][key];
  [1:a]volume=0.42[mus];
  [mus][key]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=450:makeup=1[duck];
  [2:a]volume=0.55[fx];
  [vo][duck][fx]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,
       atrim=0:60,apad=whole_dur=60[out]" -map "[out]" -c:a pcm_s16le build/mix.wav
[ "${1:-}" = audio ] && exit 0
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i build/frames/f%05d.jpg -i build/mix.wav \
  -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p -profile:v high -r 30 -vf "scale=1080:1920,setsar=1" \
  -c:a aac -b:a 256k -ar 48000 -t 60 -movflags +faststart build/osint-reel-en.mp4
echo done
