# 릴스 파일 만들기: 첫 장면(표지)을 가장 또렷하게, 소리는 -13LUFS 쯤
cd "$(dirname "$0")"; r=$1; o=$2; mkdir -p ../../send
[ -f v_$r.mp4 ] || ffmpeg -v error -y -framerate 30 -i out/fin_$r/%05d.jpg -vf scale=out_range=tv:out_color_matrix=bt709 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 20M -profile:v high -level 4.2 -g 60 -threads 4 -x264-params zones=0,0,q=8 v_$r.mp4
for v in "" _vo; do n=더빙없음; [ -n "$v" ] && n=더빙; ffmpeg -v error -y -i v_$r.mp4 -i m_$r$v.wav -c:v copy -af volume=-1.8dB,aresample=192000,alimiter=limit=0.80:attack=2:release=40:level=false,aresample=48000 -c:a aac -b:a 256k -ar 48000 -movflags +faststart ../../send/$o\_$n.mp4; done
