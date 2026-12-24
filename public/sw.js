// 한 번 받은 파일을 기기에 두어, 인터넷이 느려도 빨리 연다.
// 파일을 바꾸면 아래 숫자를 올린다.
const CACHE = 'pullang-18';
const FIRST = ['./', 'css/style.css', 'css/game.css', 'css/home.css', 'js/main.js', 'js/home.js', 'js/first.js', 'js/util.js', 'js/core/bank.js', 'js/core/door.js', 'js/core/game.js', 'js/core/kit.js', 'js/core/low.js', 'js/core/mid.js', 'js/core/kor-low.js', 'js/core/kor-mid.js', 'js/core/kor-high.js', 'js/core/soc-mid.js', 'js/core/soc-high.js', 'js/core/sci-mid.js', 'js/core/sci-high.js', 'js/core/eng-kit.js', 'js/core/eng-mid.js', 'js/core/eng-high.js', 'js/audio.js', 'js/core/safe-low.js', 'js/core/safe-mid.js', 'js/core/safe-high.js', 'js/core/day-low.js', 'js/core/day-mid.js', 'js/core/day-high.js', 'js/core/roll.js', 'js/core/cake.js', 'js/view/cake.js', 'js/core/yard.js', 'js/view/yard.js', 'js/core/woods.js', 'js/view/woods.js', 'js/core/kart.js', 'js/core/race.js', 'js/view/kart.js', 'js/core/hide.js', 'js/core/spook.js', 'js/view/hide.js', 'js/prowl.js', 'js/core/octo.js', 'js/core/raid.js', 'js/view/octo.js', 'js/dive.js', 'js/core/snow.js', 'js/core/battle.js', 'js/view/snow.js', 'js/fight.js', 'js/drive.js', 'js/hud.js', 'js/view/drum.js', 'js/core/layout.js', 'js/core/physics.js', 'js/core/report.js', 'js/core/solo.js', 'js/vendor/qr.min.js', 'fonts/jalnan.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FIRST.map(u => new Request(u, { cache: 'reload' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('pullang-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const keep = (req, r) => { if (r.ok && r.type === 'basic' && !r.redirected) { const c = r.clone(); caches.open(CACHE).then(x => x.put(req, c)); } return r; };
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/cdn-cgi/') || u.pathname.startsWith('/video/')) return;
  // 그림, 글꼴, 3D 모델은 둔 것을 먼저 쓰고, 화면과 코드는 새것을 먼저 받는다 (서로 다른 판이 섞이지 않게)
  const still = /\.(webp|png|woff2|glb)$|^\/audio\//.test(u.pathname), old = () => caches.match(e.request, { ignoreSearch: true });
  e.respondWith(still ? old().then(r => r || fetch(e.request).then(r => keep(e.request, r))) : fetch(e.request).then(r => keep(e.request, r)).catch(async err => await old() || (e.request.mode === 'navigate' && await caches.match('./')) || Promise.reject(err)));
});
