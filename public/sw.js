// 한 번 받은 파일을 기기에 두어, 인터넷이 느려도 빨리 연다.
// 파일을 바꾸면 아래 숫자를 올린다. 코드(js) 목록은 배포할 때 tools/build.mjs 가 채운다.
const CACHE = 'pullang-28';
const FIRST = ['./', 'css/style.css', 'css/game.css', 'css/home.css', 'img/wear.webp', 'img/jelly.webp', 'fonts/jalnan-a.woff2', 'fonts/pretendard-medium-a.woff2', 'fonts/pretendard-bold-a.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FIRST.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('pullang-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (req, r) => { if (r.ok && r.type === 'basic' && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/cdn-cgi/') || u.pathname.startsWith('/video/')) return;
  // 그림, 글꼴, 3D 모델, 이름에 지문이 붙은 코드 조각(js/c)은 둔 것을 먼저 쓰고, 화면과 코드는 새것을 먼저 받는다 (서로 다른 판이 섞이지 않게)
  const still = /\.(webp|png|woff2|glb)$|^\/(audio|js\/c)\//.test(u.pathname), old = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(still ? old().then(r => r || fetch(e.request).then(r => keep(e.request, r))) : fetch(e.request).then(r => keep(e.request, r)).catch(async err => await old() || (e.request.mode === 'navigate' && await caches.match('./')) || Promise.reject(err)));
});
