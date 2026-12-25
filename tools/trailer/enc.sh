# enc.sh 1080|720 : 합친 장면과 음악으로 영상 파일 만들기 (파일 하나는 25MB 를 넘으면 안 된다)
# 두 번 훑어서, 장면이 빨리 바뀌는 곳에 용량을 몰아 준다. 더빙이 있는 것과 없는 것(-n)을 함께 만든다
cd "$(dirname "$0")"
if [ "$1" = 720 ]; then V="scale=1280:720:flags=lanczos,"; Q="-b:v 1200k -maxrate 5000k -bufsize 6000k"; O=trailer-s
else V=""; Q="-b:v 2220k -maxrate 11000k -bufsize 14000k -level 4.1"; O=trailer; fi
C="-vf ${V}scale=out_range=tv:out_color_matrix=bt709 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset slow $Q -profile:v high -g 90 -passlogfile pass$1"
ffmpeg -v error -y -framerate 30 -i out/fin/%05d.jpg $C -pass 1 -an -f null /dev/null
ffmpeg -v error -y -framerate 30 -i out/fin/%05d.jpg $C -pass 2 -an video$1.mp4
A="-c:v copy -af volume=-2.8dB -c:a aac -ar 48000 -b:a 160k -movflags +faststart -shortest"
ffmpeg -v error -y -i video$1.mp4 -i music-vo.wav $A $O.mp4
ffmpeg -v error -y -i video$1.mp4 -i music.wav $A $O-n.mp4
ls -la $O.mp4 $O-n.mp4
