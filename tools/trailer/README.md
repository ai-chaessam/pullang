# 소개 영상 만들기

진짜 게임(규칙, 3D 화면)을 가상 시계로 돌리고 영화 카메라로 찍는다. 음악과 효과음도 `music.py` 가 직접 만든다. 120박자, 49초, 1초에 30장.

1. `node tools/trailer/vend.mjs` (촬영용 three.js)
2. `node tools/trailer/srv.cjs` (촬영장, 8797 번. 켜 둔 채로 다음을 한다)
3. `tools/trailer/batch.sh 1920 1080 hd` (장면을 모두 찍는다. 10분쯤. 장면 이름을 뒤에 적으면 그것만 찍는다)
4. `node tools/trailer/ui.cjs` (문제 푸는 휴대폰 화면. 먼저 `out/phone` 폴더를 만든다)
5. `node tools/trailer/comp.cjs hd 1920 1080 fin 0-1470` (자막, 로고, 전환을 얹는다. 구간을 나눠 함께 돌리면 빠르다)
6. `python3 tools/trailer/music.py` (numpy, scipy 가 있어야 한다. `music.wav` 가 나온다)
7. `tools/trailer/enc.sh 1080` 과 `enc.sh 720` (영상 파일을 만들어 `public/video/` 로 옮긴다)

- 장면과 카메라: `shots.js`, 초점과 빛 번짐: `post.js`, 순서와 자막: `comp.html` 의 `CUT`, `MAP`
- 사이트에는 `public/video/trailer.mp4`(1080)와 `trailer-s.mp4`(휴대폰)를 둔다. 파일 하나는 25MB 를 넘으면 안 된다.
