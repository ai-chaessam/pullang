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

## 릴스(세로 1080×1920) 앞의 네 편
같은 무대를 세로 카메라(`tall.js`)로 다시 찍는다. 첫 장면의 거대 말랑이 추격(`x1`, `x2`)은 릴스에만 있는 장면이다. 첫 3초에 가장 센 그림과 말을 두고, 가운데에서 한 번 더 붙잡는다.
1. `srv.cjs` 를 켜 두고 `tall.sh` (장면, `out/v`), `x1 8-56`, `x2 6-62` 는 `shoot.cjs` 로 따로 찍는다.
2. `npx wrangler dev --port 8799` 와 `seed.mjs` 뒤에 `tallui.cjs` (사이트 화면, `out/tu`. `qr.png` 는 홈 주소 QR), `ui.cjs` (`out/phone`).
3. 더빙 `fit.py <모델 폴더> <이름,…>` (`say.json` 의 말을 알맞은 빠르기로), 음악 `rmusic.py a|b|c` (`music.py` 의 악기를 쓴다. 말의 시각은 `VO`).
4. 합치기 `rc.cjs a|b|c 1080 fin_a 0-900`, 파일 만들기 `renc.sh a 이름`. 구성은 `reel.html` 의 `REEL`(박 수), `CAP`(자막).
화면 아래 17% 는 인스타 글과 단추가 가리니 중요한 글을 두지 않는다.
네 번째(`d`)는 앞 5박(65장)이 실사 느낌의 교실이다. `live/` 의 사진 세 장은 Canva 로 만든 가상의 교실이고(진짜 학생이 아니다, 얼굴이 안 보인다), 초록 화면에 우리 게임을 끼워 넣는다. 가로 장면(`shoot.cjs k3|x1|x2 1280 720 30 w/…`)과 `fin_c` 를 먼저 만든 뒤 `python live.py live 100 138` 을 돌리면 `out/live` 가 생긴다. 진짜 영상으로 바꾸려면 1080×1920 30fps 로 잘라 `out/live/0000.jpg`~`0064.jpg` 에 둔다. `LIVE=0` 은 실사 대신 거대 말랑이로 시작한다. AI 로 만든 실사 장면이 있으니 인스타에 올릴 때 "AI로 만듦" 표시를 켠다(안 켜면 추천에서 빠진다).

## 다섯째 릴스 (`five/`, 150박자, 93박, 37.2초)
앞의 네 편과 달리 장면마다 새 3D 세트를 만들고 WebGL 합성기로 전환을 건다. 이야기: 학습지를 찢고 나옴 → 카트 → 단원 벽에서 고르기 → 맵 12개 → QR 로 우르르 → 리포트 ✕ 가 솟음 → 모아서 다시 게임으로 → 라이브러리 → 댓글 안내. 마지막 장면이 첫 장면으로 이어져 되풀이된다. 결과는 모두 `out/` 에 생긴다. 아래는 `tools/trailer` 안에서 돌린다.
- 글꼴은 태나다체(산돌구름 무료, https://www.sandollcloud.com/free-font/17912/Tenada). 글꼴 파일을 다시 나눠 주면 안 되니 저장소에 넣지 않는다. 받아서 `five/tenada.woff2` 로 둔다. 작은 글씨는 Pretendard, 학습지 손글씨는 나눔펜(`npm pack @fontsource/nanum-pen-script` 를 `out/np/` 에 푼다).
- 끝 장면 맨 아래의 채쌤 프로필 사진(`five/chae.png`, 네모난 그림이면 동그랗게 잘라 쓴다)도 저장소에 없으니 따로 둔다.
1. `srv.cjs` 를 켠다. 게임 장면(`out/v`)은 세 편을 만들 때 찍은 것을 쓴다(`tall.sh`, `shoot.cjs`). 맵마다 0.8초라 `c1` 과 `d3` 은 42장, `r1` 은 40장, `t2` 는 12~51장이 있어야 한다.
2. 첫 장면과 끝 장면(블렌더 Cycles, 한 장에 20~40초): `node five/sheet.cjs` → `python five/hook.py out/hook/f 100 16 0-73` → `MODE=end python five/hook.py out/hook/end 92 16 0-24`. 교실 배경(`room.jpg`)과 책상 결(`desk.jpg`)은 Codex 로 그린 그림이다.
3. 화면 그림: `npx wrangler dev --port 8799` 와 `seed.mjs` 뒤에 `node five/cap.cjs`(`out/five/ui`), `node five/atlas.cjs`(진짜 단원 이름 320개 카드). 세트는 `out/five/` 의 `k1.png`, `r0.png`, `qr.png`, 라이브러리 카드 `lib0~8.png`, 만든 문제 카드 `make_card.png` 를 읽는다(`ui/` 의 그림에서 `pos.json` 자리대로 잘라 낸 것).
4. 세트: `five/look.sh rep:20,60 lib:40` 으로 작게 보고 `five/all.sh` 로 모두 찍는다(`set.js`). 다시 찍은 뒤에는 `node five/max.mjs`.
5. 합치기: `five/peek.sh 100,200,300 360 8` 로 몇 장만 보고, `node five/mix.cjs 1080 fin_five 0-1116` (`mix.js` 의 `CUT` 이 박 수, `cap` 이 자막. 맵 소개 뒤로는 박 번호에 `D` 를, 말랑이 스무 마리 장면 뒤로는 `E` 를 더해 쓴다. `song.py` 의 `Z` 도 같다). 끝 장면의 로고를 바꿔 보려면 `LOGO=/t/out/…png` 를 준다. 서버 자리가 8797 이 아니면 `PORT` 를 준다. 말랑이 스무 마리와 이름 풀이(`gang`, `pun`)는 74~82박이고, 자막은 테두리를 먼저 다 깔고 글자를 얹어야 "랑"이 "링"으로 읽히지 않는다.
6. 소리: `SID=5 python fit.py <모델 폴더> f1,…,f18` → `python five/song.py s5`(`VO` 가 말의 시각) → `v_five.mp4` 를 `v_fives5.mp4` 로 이어 두고 `renc.sh fives5 이름`. 목소리는 0~4 가 여자, 5~9 가 남자다(5 가 가장 밝고 6 이 가장 낮다). 사용자가 5번(밝은 남자 목소리)을 골랐다.
첫 장면은 실사처럼 보이는 3D 이고 배경에 AI 그림이 있으니, 올릴 때 "AI로 만듦" 표시를 켠다.

## 일곱째 릴스 (`seven/`, 150박자, 51박, 20.4초)
학습지로 시작한 다섯째 릴스(37초)가 넘겨져서 새로 짰다. 앞 2.8초는 교실 실사(종이 쳤는데 아무도 안 나간다), 패드 속으로 빨려 들어가면 진짜 플레이가 이어지고, 끝에 다시 교실로 와서 첫 장면으로 되풀이된다. 말은 짧게, 화면은 모두 진짜 앱이다.
- 교실 사진(`seven/ph/`)은 Codex 로 그린 가상의 교실이다(진짜 학생이 아니다). 화면에 "AI로 만든 연출 장면"이라고 적고, 인스타에 올릴 때도 AI 표시를 켠다. `b`, `c`(패드를 핸들처럼 꺾기), `b1`, `b2`, `c1`, `c2`(꺾는 중간), `m`, `u`(손 들기)는 같은 교실의 그림이고, `seams.py`(첫 교실은 `seams1.py`)로 배경을 맞춰 두었다(다시 그리면 맞춘다). 중간 그림이 없으면 패드가 고무처럼 휜다. 책상은 둘씩 짝지어 가운데 통로를 두고, 아이들은 얼굴을 패드에 파묻지 않고 조금만 숙인다(사용자가 정함). 첫 교실은 창문이 뒤에서 찍은 컷과 같은 쪽에 오게 `mix.py` 의 `turn` 이 뒤집는다.
- 진짜 교실 영상이 생기면 `mix.py` 의 `L1`, `L2` 를 그 장으로 바꾼다.
1. 사진 사이 채우기(RIFE v4.18 onnx 를 받아 `RIFE=파일`): `seven/` 에서 첫 교실은 `bash turn.sh`, 나머지는 `python fill.py ph/l2.webp ph/l2b.webp mv/l2 14`, `l3→l3b mv/l3 14`, `l5→l5b mv/l5 12`. 초록 화면의 네 귀는 `scr.py` 가 찾아 `scr.json` 에 적는다.
2. 플레이 찍기: `PORT=8811 node srv.cjs` 를 켜고 `bash seven/rec.sh ask|yes|race71|hide|octo|snow|gulp|moon|pad|tv`. `seven/play.cjs` 가 진짜 혼자 하기를 가상 시계로 한 장씩 찍고, 울린 소리의 시각을 `snd.json` 에 남긴다. 고르기 화면은 `node seven/flow.cjs`, QR 대기실은 `npx wrangler dev --port 8787` 뒤에 `node seven/wall.cjs`(QR 은 처음 화면 주소로 바꿔 넣고, 말랑이가 한 마리씩 들어오는 48장을 `out/fl/w/` 에 찍는다). 앞에서 카트를 많이 보여 주니 맵 고르기부터 끝까지는 유령 저택 숨바꼭질로 간다(사용자가 정함). `hide` 는 `play.cjs` 의 `hs` 로 자리만 정해 준다: 꽃병으로 변신하면 술래 유령이 곧장 와서 덮친다. 덮치고 들키는 것은 게임이 하는 그대로다.
3. 자막 `node seven/caps.cjs`(`five/chae.png` 가 있어야 한다), 소리 `python seven/song.py`, 합치기 `PY=python bash seven/fin.sh "0 60" "60 130" "130 270" "270 384" "384 450" "450 520" "520 612"`. 몇 장만 고쳤으면 그 구간만 적는다. 시간표는 `mix.py` 의 `T`(장)와 `song.py` 의 박이 짝이다(12장이 한 박).
4. 커버는 `python seven/cover.py`.
5. 더빙 판(22.8초, 끝 안내 말이 길어 끝 장면만 늘린다): `python seven/voice.py <Supertonic 폴더> <SenseVoice 폴더> . h1,h2,…,h17` 이 한 줄을 여러 번 읽혀 받아쓰기가 가장 정확한 것을 고른다(밝은 남자 목소리 sid 5, 아이 대사 h4 와 h16 은 sid 2 를 높인 것). `DUB=1 python seven/song.py` 뒤에 `out/f` 의 0~515장을 `out/fd` 에 이어 두고 `OUT=out/fd FIN=684 WAV=m_seven_d_vo.wav MP4=out/seven-dub.mp4 bash seven/fin.sh "516 600" "600 684"`.
