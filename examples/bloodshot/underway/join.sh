#!/bin/bash
# join.sh FILM_WITHOUT_WORDS WORDS_DIR SOUND_FROM OUT.mp4 [FPS]
# Lays the words over the film and takes the sound from another film or a WAV. Every picture keeps its place.
set -euo pipefail
FPS=${5:-30}
ffmpeg -v error -y -i "$1" -framerate "$FPS" -i "$2/%04d.png" -i "$3" -filter_complex \
  "[0:v]setpts=N/$FPS/TB,scale=1920:1080[a];[a][1:v]overlay=format=auto:shortest=1,format=yuv420p[v]" \
  -map "[v]" -map 2:a -r "$FPS" -c:v libx264 -crf 16 -preset medium -c:a aac -b:a 192k -movflags +faststart "$4"
