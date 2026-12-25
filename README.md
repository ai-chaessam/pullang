# 풀랑말랑

말랑이가 되어 여러 맵에서 푸는 3D 퀴즈예요. 선생님이 퀴즈와 맵을 고르고 방을 열면, 학생이 QR이나 코드로 들어와요.

- 확인하기: `npm install`, `npm test`, `npx wrangler dev`
- 올리기: `npx wrangler deploy` (올리기 전에 `tools/build.mjs` 가 `public` 을 `dist` 로 묶고, 3D 모형을 작게 다시 담아요)
- 문제는 `src/quiz`, 화면은 `public`, 서버는 `src` 에 있어요. 문제를 바꾸면 `npm run units` 를 한 번 돌려요.

© 2026 채쌤 스튜디오. 게임, 캐릭터, 문제, 그림을 허락 없이 복제하거나 옮겨 쓸 수 없어요.
