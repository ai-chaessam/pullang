# 바뀐 장만 다시 그리고 합친다: bash fin.sh "0 60" "60 130" …
cd "$(dirname "$0")"; PY=${PY:-python3}
for r in "$@"; do timeout 110 $PY mix.py $r & while [ $(jobs -r | wc -l) -ge 4 ]; do sleep .2; done; done; wait
W=../m_seven.wav; I=$(ffmpeg -i $W -af ebur128 -f null - 2>&1 | grep "I:" | tail -1 | awk '{print $2}'); G=$(python3 -c "print(round(-13.5-($I),2))"); echo "소리 $I → 더하기 $G dB"
ffmpeg -v error -y -framerate 30 -i out/f/%05d.jpg -i $W -af "volume=${G}dB,alimiter=limit=0.72:attack=2:release=60:level=0" -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -ar 48000 -movflags +faststart -shortest out/seven.mp4; ls -la out/seven.mp4 | awk '{print $5}'; ffmpeg -i out/seven.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E "I:|LRA:|Peak"
