# 소개 영상 만들기

진짜 게임(규칙, 3D 화면)을 가상 시계로 돌리고 영화 카메라로 찍는다. 음악은 `music.py` 가 직접 만들고, 게임 소리는 `public/audio/` 의 효과음을 그대로 쓴다. 138.46박자, 한 박이 13장(1초에 30장), 모두 183박(79.3초). 앞쪽은 게임 장면, 96박부터 152박까지는 플랫폼 소개(마우스가 진짜 사이트 화면을 누르고 더빙이 설명한다), 그 뒤는 빠른 컷과 로고다.

1. `node tools/trailer/vend.mjs` (촬영용 three.js)
2. `node tools/trailer/srv.cjs` (촬영장, 8797 번. 켜 둔 채로 다음을 한다)
3. `tools/trailer/batch.sh 1920 1080 hd` (장면을 모두 찍는다. 아주 오래 걸린다. 장면 이름을 뒤에 적으면 그것만 찍는다. 장면 하나를 먼저 볼 때는 `look.cjs`)
4. `node tools/trailer/ui.cjs` (문제 푸는 휴대폰 화면). 먼저 `out/phone`, `out/ui` 폴더를 만들고 `tools/trailer` 안에서 돌린다. 마우스 장면의 화면은 `npx wrangler dev --port 8799` 를 켜고 `seed.mjs`(지어낸 반과 기록)를 넣은 다음 `node pages.cjs pick`(그리고 `lib`, `map`, `our`, `ban`)과 `node redo.cjs`(틀린 문제 다시 풀기) 로 찍는다
5. 더빙: `python vo.py <Supertonic 3 모델 폴더> 1.15` 를 `tools/trailer` 안에서 돌리면 `vo_*.wav` 가 나온다. 사용자가 고른 목소리는 열 번째로 들려준 sid 6 이다. 말의 길이가 바뀌면 `comp.html` 의 `PG`(누르는 시각, 카메라, 자막)도 맞춘다
6. `tools/trailer/fin.sh` (자막, 로고, 전환을 얹는다. `out/fin`)
7. `python3 tools/trailer/music.py` (numpy, scipy, ffmpeg 가 있어야 한다. `tools/trailer` 안에서 돌리면 `music.wav` 와, 더빙이 얹힌 `music-vo.wav` 가 나온다)
8. `tools/trailer/enc.sh 1080` 과 `enc.sh 720` (더빙이 있는 것과 없는 것 `-n` 을 함께 만든다. 사이트에는 더빙 없는 것을 쓴다. 이름에서 `-n` 을 떼고 `public/video/` 로 옮긴다)

- 장면과 카메라: `shots.js`(처음 여섯 맵), `scenes.js`(눈싸움부터 달나라까지), 초점과 빛 번짐: `post.js`
- 순서와 자막: `comp.html` 의 `CUT`(장면마다 몇 박), `MAP`(맵 이름과 말). 박 수를 바꾸면 `batch.sh` 의 장 수와 `music.py` 의 박 번호도 맞춘다.
- 맵 순서는 말랑 카트가 첫째다(사용자가 정함). 그다음은 문어, 꿀꺽, 저택, 눈싸움, 달나라처럼 눈길을 끄는 차례다.
- 찍는 동안 코드를 고치면 장면마다 달라질 수 있으니 `public` 과 `tools/trailer` 를 다른 곳에 베껴 두고 찍는다.
- 사이트에는 `public/video/trailer.mp4`(1080)와 `trailer-s.mp4`(휴대폰)를 둔다. 파일 하나는 25MB 를 넘으면 안 된다.

## 릴스(세로 1080×1920) 세 편
같은 무대를 세로 카메라(`tall.js`)로 다시 찍는다. 첫 장면의 거대 말랑이 추격(`x1`, `x2`)은 릴스에만 있는 장면이다. 첫 3초에 가장 센 그림과 말을 두고, 가운데에서 한 번 더 붙잡는다.
1. `srv.cjs` 를 켜 두고 `tall.sh` (장면, `out/v`), `x1 8-56`, `x2 6-62` 는 `shoot.cjs` 로 따로 찍는다.
2. `npx wrangler dev --port 8799` 와 `seed.mjs` 뒤에 `tallui.cjs` (사이트 화면, `out/tu`. `qr.png` 는 홈 주소 QR), `ui.cjs` (`out/phone`).
3. 더빙 `fit.py <모델 폴더> <이름,…>` (`say.json` 의 말을 알맞은 빠르기로), 음악 `rmusic.py a|b|c` (`music.py` 의 악기를 쓴다. 말의 시각은 `VO`).
4. 합치기 `rc.cjs a|b|c 1080 fin_a 0-900`, 파일 만들기 `renc.sh a 이름`. 구성은 `reel.html` 의 `REEL`(박 수), `CAP`(자막).
화면 아래 17% 는 인스타 글과 단추가 가리니 중요한 글을 두지 않는다.
네 번째(`d`)는 앞 5박(65장)이 실사 느낌의 교실이다. `live/` 의 사진 세 장은 Canva 로 만든 가상의 교실이고(진짜 학생이 아니다, 얼굴이 안 보인다), 초록 화면에 우리 게임을 끼워 넣는다. 가로 장면(`shoot.cjs k3|x1|x2 1280 720 30 w/…`)과 `fin_c` 를 먼저 만든 뒤 `python live.py live 100 138` 을 돌리면 `out/live` 가 생긴다. 진짜 영상으로 바꾸려면 1080×1920 30fps 로 잘라 `out/live/0000.jpg`~`0064.jpg` 에 둔다. `LIVE=0` 은 실사 대신 거대 말랑이로 시작한다. AI 로 만든 실사 장면이 있으니 인스타에 올릴 때 "AI로 만듦" 표시를 켠다(안 켜면 추천에서 빠진다).
