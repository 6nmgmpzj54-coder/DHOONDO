#!/bin/bash
# "natural" style (sample 8): Kokoro af_heart unchanged in pitch, a touch slower, lightly warmed, soft room
in=$1; out=$2; tempo=${3:-0.93}
ffmpeg -hide_banner -loglevel error -y -i "$in" -af "atempo=$tempo,highshelf=f=7000:g=-2,equalizer=f=200:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=2:attack=10:release=150,aecho=0.9:0.4:30:0.06,silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,adelay=40,apad=pad_dur=0.15,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=24000" -ac 1 -c:a libmp3lame -b:a 48k "$out"
