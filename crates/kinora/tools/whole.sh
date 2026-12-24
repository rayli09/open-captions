#!/bin/zsh
# whole.sh STAGE OUT.mp4: the finished video. kinora draws while Chrome, once, plays the page's sound; then both are joined.
t=$(mktemp -d); trap "rm -rf $t" EXIT
oc render $1 $t/s.wav --on '' > $t/log 2>&1 & 
./target/release/kinora $1 $t/v.mp4 2> $t/kinora.log || { cat $t/kinora.log; exit 1 }
wait $! || rm -f $t/s.wav
if [[ -s $t/s.wav ]]; then ffmpeg -v error -y -i $t/v.mp4 -i $t/s.wav -c:v copy -c:a aac -b:a 192k -movflags +faststart $2; else mv $t/v.mp4 $2; fi
grep -E "script|chip|tail|whole" $t/kinora.log
