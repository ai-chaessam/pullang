# enc.sh 1080|720 : 합친 장면과 음악으로 영상 파일 만들기
cd "$(dirname "$0")"; if [ "$1" = 720 ]; then V="scale=1280:720:flags=lanczos,"; Q="-crf 25 -maxrate 1700k -bufsize 3400k"; O=trailer-s.mp4; else V=""; Q="-crf 24 -maxrate 3500k -bufsize 7000k -level 4.1"; O=trailer.mp4; fi
W=music.wav; [ -f "$W" ] || W=aud/music.wav
ffmpeg -v error -y -framerate 30 -i out/fin/%05d.jpg -i $W -vf "${V}scale=out_range=tv:out_color_matrix=bt709" -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium $Q -profile:v high -g 60 -af volume=-2.8dB -c:a aac -ar 48000 -b:a 160k -movflags +faststart -shortest $O; ls -la $O
