#!/bin/zsh
# Makes the stage work/features from tests/features.html and Chrome's picture of every test in it.
cd ${0:A:h:h}; set -e
n=$(grep -cE '^    "[a-z-]+": \(\)' tests/features.html)
mkdir -p work/features work/key-features
grep -oE '^    "[a-z-]+": \(\)' tests/features.html | awk -F'"' '{ printf "%05d %s\n", NR - 1, $2 }' > tests/names.txt
ffmpeg -v error -y -f lavfi -i color=white:s=480x270:r=10 -frames:v $n -pix_fmt yuv420p work/features.mp4
cp tests/features.html work/features/index.html
cat > work/features/stage.json <<J
{ "source": "$PWD/work/features.mp4", "from": 0.0, "rate": "10/1", "width": 480, "height": 270, "footage": [480, 270], "frames": $n, "words": [] }
J
tools/answer-key/target/release/answer-key work/features work/key-features
