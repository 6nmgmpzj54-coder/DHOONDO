#!/bin/bash
# raw kokoro wav -> cute mp3: lift pitch+formants ~2.7 semitones (1.17x), keep speed natural, trim silence, even loudness
set -e
in=$1; out=$2
ffmpeg -hide_banner -loglevel error -y -i "$in" -af "asetrate=24000*1.17,aresample=24000,atempo=0.88,silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,adelay=40,apad=pad_dur=0.12,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=24000" -ac 1 -c:a libmp3lame -b:a 48k "$out"
