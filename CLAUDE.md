# 말랑이 퀴즈 (이름 정하는 중)

- 대화와 화면 문구는 한국어 쉬운 존댓말, 버튼은 동사로 끝낸다.
- 홈페이지가 본체다. 선생님이 퀴즈 고르기 → 맵 고르기 → 방 열기(QR)를 하고, 학생은 QR이나 코드로 들어온다. 맵은 여러 개 가운데 하나를 고른다.
- 게임 규칙, 이름, 콘셉트는 사용자와 검토하며 정한다.
- 캐릭터는 우리만의 "말랑이"다. 기본 몸 틀은 모두 같고 귀, 표정, 색, 재질이 다르다. 학용품, 네모 블록, 분홍 화면은 쓰지 않는다.
- 그림은 Codex로 그리고, 3D는 블렌더(bpy)로 직접 만든다. 말랑이 8마리는 `tools/blender/malang.py` 가 만들고(`public/models/malang.glb`), 젤리 재질과 움직임은 `public/js/view/malang.js` 에 있다. 원화는 `docs/art/`.
- 글꼴: 제목과 버튼은 여기어때 잘난체, 본문은 Pretendard. 색은 `public/css/style.css` 맨 위에 있다.

## 코드
- `public/js/main.js` 홈페이지, `public/js/room.js` 3D 방(필요할 때만 불러온다)
- `public/js/core/` 게임 규칙과 문제. 서버(`src/worker.js`)와 브라우저가 함께 쓴다.
- `public/js/view/` 3D 화면
- 새로고침식 폴링은 쓰지 않는다. 방은 웹소켓 하나로 움직인다.
- 확인: `npm test`, `npx wrangler dev`
