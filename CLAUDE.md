# 풀랑말랑

- 대화와 화면 문구는 한국어 쉬운 존댓말, 버튼은 동사로 끝낸다.
- 홈페이지가 본체다. 선생님이 퀴즈 고르기 → 맵 고르기 → 방 열기(QR)를 하고, 학생은 QR이나 코드로 들어온다. 맵은 여러 개 가운데 하나를 고른다.
- 이름은 "문제를 풀랑 말랑"과 말랑이를 합친 말이다. 맵마다 "떨어질랑 말랑" 같은 문구를 붙인다. 첫 화면 문구는 달리기 하나가 아니라 모든 맵에 통하게 쓴다.
- 게임 규칙, 콘셉트는 사용자와 검토하며 정한다.
- 캐릭터는 우리만의 "말랑이"다. 기본 몸 틀은 모두 같고 귀, 표정, 색, 재질이 다르다. 학용품, 네모 블록, 분홍 화면은 쓰지 않는다.
- 그림은 Codex로 그리고, 3D는 블렌더(bpy)로 직접 만든다. 말랑이 8마리는 `tools/blender/malang.py` 가 만들고(`public/models/malang.glb`), 젤리 재질과 움직임은 `public/js/view/malang.js` 에 있다. 원화는 `docs/art/`.
- 글꼴: 제목과 버튼은 여기어때 잘난체, 본문은 Pretendard. 색은 `public/css/style.css` 맨 위에 있다.

## 코드
- `public/js/main.js` 홈페이지, `public/js/home.js`·`css/home.css` 처음 화면(소개 영상, 맵 포스터, 혼자 해 보기 창), `public/js/room.js` 3D 방(필요할 때만 불러온다)
- `public/js/core/` 게임 규칙과 문제. 서버(`src/worker.js`)와 브라우저가 함께 쓴다.
- `public/js/view/` 3D 화면
- 문제: `core/bank.js`(5~6학년과 뽑기), `core/low.js`(1~2학년), `core/mid.js`(3~4학년), 도구는 `core/kit.js`. 국어는 단원이 아니라 주제로 나누고 번호는 `6-k-1` 처럼 쓴다. `core/kor-low.js`(1~2학년), `core/kor-mid.js`(3~4학년), `core/kor-high.js`(5~6학년)에 한 줄에 한 문제씩 직접 쓴다(적는 방법은 `kit.js` 의 `rows`). 교과서와 다른 사이트의 지문이나 문제는 옮기지 않는다. 사회와 과학은 3학년부터 학기와 단원으로 나누고 번호는 `5-s2-3`(5학년 사회 2학기 3단원), `5-c2-3`(과학)처럼 쓴다. `core/soc-mid.js`·`soc-high.js`, `core/sci-mid.js`·`sci-high.js`(3~4, 5~6학년)에 국어처럼 쓴다. 영어는 3학년부터 학기 없이 주제로 나누고 번호는 `5-e-3` 처럼 쓴다. `core/eng-mid.js`(3~4학년), `core/eng-high.js`(5~6학년)에 국어처럼 쓰고, 낱말 표와 듣기 문제는 `core/eng-kit.js` 의 도구로 만든다. 듣기 문제는 읽어 줄 말을 `say` 에 담고 `audio.js` 의 `english` 가 기기 목소리로 읽는다. 누가 읽을지는 `settings.listen`(`tv` 큰 화면, `me` 각자 기기, `off` 빼기)이 정하고, 목소리가 없는 기기에는 글로 보여 준다. 창체는 두 학년씩 묶고 번호는 `3-a1-5`(3~4학년 안전교육 5번 주제), `3-a2-3`(계기교육)처럼 쓴다. `core/safe-low.js`·`safe-mid.js`·`safe-high.js`(안전교육), `core/day-low.js`·`day-mid.js`·`day-high.js`(계기교육)에 국어처럼 쓴다. 성취기준이 없어서 `안전-재난` 같은 주제 이름을 쓴다. 안전 문제는 공공기관 행동요령과 맞춰 보고, 기관마다 다른 숫자는 묻지 않는다. 과목은 `bank.js` 의 `SUBS`, `partOf` 가 가른다. 성취기준 이름은 `core/standards.js`. 단원을 더하면 `npm test` 가 유형마다 200번씩 검사한다.
- 맵: `settings.map` 이 `floor`(바닥 무너지기, `core/layout.js`, `view/pads.js`), `door`(문 뚫고 달리기, `core/door.js`, `view/track.js`), `roll`(구르는 통 건너기, `core/roll.js`, `view/drum.js`), `last`(마지막 한 마리, `core/cake.js`, `view/cake.js`), `tail`(꼬리 뺏기, 밤의 젤리 놀이터, `core/yard.js`, `view/yard.js`), `kart`(말랑 카트, 노을 화산섬 경주, 규칙 `core/kart.js`, 서버 진행 `core/race.js`, 화면 `view/kart.js`, 내 카트 몰기 `drive.js`, 순위와 지도 `hud.js`), `snow`(눈싸움 대작전, 겨울 눈 마을의 두 편 쏘기, 규칙 `core/snow.js`, 서버 진행 `core/battle.js`, 화면 `view/snow.js`, 내 기기가 던지고 맞는 일 `fight.js`)을 가른다. `last`, `tail`, `kart`, `snow`(`isArena`)는 흐름이 다르다: 답 고르기(`think`) → 정답(`reveal`) → 놀기(`run`) → 결과(`rest`). `last` 에서 녹은 조각은 학생 기기가 알리고(`m.s`) 서버가 모아 돌린다(`melt`). `tail` 에서 꼬리는 주인의 색 번호 목록(`p.tails`)이고, 기기가 `pull`(뽑기)·`fly`(반딧불이)를 청하면 서버가 정한다. `kart` 의 자리는 길을 따라 달린 거리 s 와 옆으로 벗어난 거리 u 로 나타내고(`p.x`, `p.z` 칸에 담는다), 화면에 그릴 때만 `place(s, u)` 로 바꾼다. 길 모양은 `tools/blender/kart-path.mjs` 가 `core/kart.js` 에서 뽑아 섬 모형에 넘긴다. 물풍선은 맞는 사람 기기가 정해진 시각에 스스로 처리한다. `snow` 의 편은 `rd.team`(0 빨강, 1 파랑), 눈사람이 풀리는 시각은 `rd.out` 이다. 파랑 편은 화면을 돌려 보니 조작의 앞뒤, 좌우도 뒤집는다. 눈덩이도 맞는 사람 기기가 `ouch` 로 알리고 서버가 맞는 말인지 본다. 멀리 있는 집과 나무는 카메라 앞에 있는 것만 그린다(`cull`). 새 맵은 앞의 맵과 무대, 하는 일이 겹치지 않게 만들고, 맵은 앞으로도 계속 늘린다. 통, 케이크, 놀이터, 화산섬, 눈 마을 모형은 `tools/blender/roll.py`, `cake.py`, `yard.py`, `island.py`, `kart.py`, `snow.py` 가 만들고(`public/models/roll.glb`, `cake.glb`, `yard.glb`, `island.glb`, `kart.glb`, `snow.glb`), 그 맵을 열 때만 받아 온다. 맵 목록과 소개 글은 `main.js` 의 `MAPS`, 게임 중 문구는 `room.js` 의 `SAY`.
- 문제 고르는 창: 위 줄은 학년(청록), 아래 줄은 과목(노랑, 말랑이 그림)이다. 과목은 국어, 수학, 사회, 과학, 영어, 창체 순서고, 앞으로 음악, 미술, 체육, 실과가 영어 뒤에 온다(`main.js` 의 `TABS`). 고른 학년은 `st.grade` 에 둔다.
- 소리: `public/js/audio.js` 가 `public/audio/` 의 효과음 묶음과 맵마다 한 곡씩인 배경음악을 튼다. 만드는 법과 출처는 `tools/sound/README.md`. 음악은 큰 화면과 혼자 하기에서만 나오고, 학생 기기는 효과음만 나온다(소리 단추로 바꾼다). 새 맵을 더하면 곡(`m-맵.mp3`)과 `TUNES` 도 더한다. CC0 소리만 쓴다.
- 우리 반: 선생님 화면 `public/js/our.js`, 학생 화면 `public/js/ban.js`, 예시 반 `public/js/demo.js`, 서버 `src/ban.js`(반), `src/auth.js`(구글 로그인), `src/db.js`(D1 표). 리포트 계산은 `public/js/core/report.js`.
- 우리 반 들어가기: 학생은 반 코드(또는 반 QR)로 와서 번호만 누른다(`GET/POST /api/class/<코드>`, 이미 쓰는 번호는 `{no, back:true}`). 별명은 비워 두면 지어 준다. 비밀번호는 없다(사용자가 정함).
- 우리 반 숲속 마을: 선생님이 부르기 전까지 같은 반끼리 노는 곳이다. 퀴즈 맵이 아니라서 `MAPS` 에는 없고, 방 규칙(`core/game.js`)도 쓰지 않는다. 자리와 움직임은 `core/woods.js`, 사람과 공은 `core/village.js`, 서버는 `src/woods.js`(반마다 하나), 화면은 `view/woods.js`, 모형은 `tools/blender/woods-path.mjs`, `woods.py`(`public/models/woods.glb`). 선생님이 20분, 1시간, 3시간 가운데 골라 열고 때가 되면 저절로 닫힌다(서버비를 아끼려고). 4분 동안 가만히 있으면 내보낸다. 대기실의 "우리 반 부르기"(`POST /api/classes/<번호>/call`)를 누르면 숲에 있던 학생이 모두 그 방으로 온다. 글 채팅은 넣지 않고 정해진 말(`EMOTE_TEXT`)만 쓴다. `room.js` 의 역할은 `woods`(학생), `woodtv`(구경하는 선생님)다.
- 학생의 진짜 이름은 그대로 서버로 보내지 않는다. 선생님이 이름 비밀번호(숫자 네 자리)를 정하면 기기에서 잠근 글자만 서버에 둔다(사용자가 정함). 잠그고 여는 것은 `core/vault.js`, 서버는 `vaults`(잠긴 열쇠, 다섯 번 틀리면 막음)와 `rolls`(반마다 잠긴 명렬표), 맞추는 일은 `our.js` 의 `sync`. 비밀번호와 열쇠는 어떤 길로도 서버에 보내거나 기록에 남기지 않는다. 네 자리라 서버 자료를 가진 사람은 풀 수 있으니 "우리도 볼 수 없다"고 쓰지 않는다. 로그아웃하면 이 기기의 이름과 열쇠를 지운다. 저장하는 정보를 바꾸면 `public/privacy.html` 도 고친다.
- 문제마다 먼저 혼자 답을 고르고(`think`) 섬으로 뛴다(`decide`). 리포트에는 먼저 고른 답만 남긴다. 한 학생의 한 수업은 D1 한 줄이다.
- 구글 로그인 번호는 `wrangler.jsonc` 의 `GOOGLE_CLIENT_ID` 에 적는다(비밀이 아님). 비어 있으면 예시 반만 보인다.
- 새로고침식 폴링은 쓰지 않는다. 방은 웹소켓 하나로 움직인다.
- 주소는 pullang.chaessam.com, 저장소와 워커 이름은 `pullang`. main 에 올리면 Workers Builds 가 저절로 배포한다.
- 처음 화면 기본 기능은 `public/js/first.js`. 파일을 바꿔 올릴 때는 `public/sw.js` 의 `CACHE` 숫자를 올린다.
- 소개 영상: `public/video/`. 만드는 법은 `tools/trailer/README.md`. 아이폰이 재생할 수 있게 `src/video.js` 가 조각으로 잘라 준다. 새 맵을 더하면 처음 화면 포스터(`img/p-맵.webp`)도 더한다.
- 처음 화면에는 학년별, 과목별 개수를 늘어놓지 않고 "4만 문제 넘게"처럼 크게 보여 준다. 숫자가 사실인지 `test/home.test.mjs` 가 확인한다.
- 확인: `npm test`, `npx wrangler dev`
