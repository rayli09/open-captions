#!/bin/zsh
# quality.sh VIDEO KEYFOLDER FPS: how near a video is to Chrome's lossless frames, in decibels (more is nearer).
ffmpeg -v error -i $1 -framerate $3 -i $2/%05d.png -lavfi "[1:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,settb=1/$3,setpts=N[k];[0:v]format=yuv420p,settb=1/$3,setpts=N[v];[v][k]psnr=stats_file=-" -an -f null - 2>/dev/null |
awk '{for(i=1;i<=NF;i++){split($i,a,":"); m[a[1]]+=a[2]; if(a[1]=="psnr_y"&&a[2]!="inf"&&(!w||a[2]<w)){w=a[2];n=NR-1}}} END {l=log(10); printf "light %.2f  blue %.2f  red %.2f  worst frame %d: %.2f\n", 10*log(65025*NR/m["mse_y"])/l, 10*log(65025*NR/m["mse_u"])/l, 10*log(65025*NR/m["mse_v"])/l, n, w}'
