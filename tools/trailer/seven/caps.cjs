// 자막을 투명 그림으로 뽑는다. 실사 부분은 인스타 자막처럼 담백하게, 게임 부분은 게임답게.
const { chromium } = require('playwright'), fs = require('fs'), F = __dirname + '/../../../public/', O = __dirname + '/cap/'; fs.mkdirSync(O, { recursive: true });
const b64 = (p, m) => `data:${m};base64,` + fs.readFileSync(p).toString('base64');
const L = {
  a1: `<div class="n">쉬는 시간 종 쳤는데</div>`, a2: `<div class="n">아무도 안 나가요…</div>`, a3: `<div class="n">얘들아, 뭐 해?</div>`,
  d1: `<div class="g"><b>수학</b> 푸는 중이었어요</div>`, e1: `<div class="g">맞히면 <b>부스터!</b></div>`, e2: `<div class="g">꼴찌도 <b>역전!</b></div>`,
  f1: `<div class="s">국어</div><div class="g big">대왕 문어 잡기</div>`, f2: `<div class="s">과학</div><div class="g big">눈싸움</div>`, f3: `<div class="s">영어</div><div class="g big">친구 꿀꺽하기</div>`, f4: `<div class="s">안전교육</div><div class="g big">달나라 땅따먹기</div>`,
  g1: `<div class="g">쌤은 <b>퀴즈</b> 고르고</div>`, g2: `<div class="g"><b>맵</b> 고르고</div>`, g3: `<div class="g big"><b>QR</b> 띄우면 끝!</div>`, g4: `<div class="p">앱 설치도, 학생 가입도 없어요</div>`,
  h1: `<div class="g">1~6학년 <b>전 과목</b></div>`, h2: `<div class="g big">5만 문제, <b>전부 무료</b></div>`,
  i1: `<div class="bub">쌤, 한 판만 더요!<i></i></div>`, i2: `<img class="logo" src="${b64(F + 'img/logo3d.webp', 'image/webp')}">`, i3: `<div class="cta"><p><img src="${b64(__dirname + '/../five/chae.png', 'image/png')}"><b>채쌤</b> @chaessam_b</p><span>팔로우하고 댓글에</span><strong>“풀랑말랑”</strong><span>남기시면 링크 보내 드려요</span></div>`,
  c1: `<div class="g" style="font-size:104px">쉬는 시간인데</div>`, c2: `<div class="g" style="font-size:150px"><b>안 나가요</b></div>`,
  ai: `<div class="ai">AI로 만든 연출 장면</div>`, dot: `<div class="dot"></div>`
};
(async () => { const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const ff = (n, w, k) => ['a', 'b'].map(x => `@font-face{font-family:${n};font-weight:${w};src:url(${b64(F + `fonts/${k}-${x}.woff2`, 'font/woff2')});${x === 'a' ? '' : ''}}`).join('');
  const css = fs.readFileSync(F + 'css/fonts.css', 'utf8').match(/@font-face\{[^}]*\}/g).map(s => s.replace(/url\(([^)]*)\)/g, (_, u) => `url(${b64(F + 'fonts/' + u.replace(/["']/g, '').split('/').pop().split('?')[0], 'font/woff2')})`)).join('');
  await p.setContent(`<style>${css}
  body{margin:0;background:transparent}#x{display:inline-block;padding:40px;text-align:center;white-space:nowrap}
  .n{font:800 70px/1.2 Pretendard,sans-serif;font-weight:700;letter-spacing:-.03em;color:#111;background:#fff;border-radius:22px;padding:16px 34px 18px;box-shadow:0 6px 24px rgba(0,0,0,.18)}
  .g{font:400 98px/1.12 var(--f);color:#fff;-webkit-text-stroke:24px #14222b;paint-order:stroke fill;letter-spacing:-.01em;filter:drop-shadow(0 9px 0 #14222b) drop-shadow(0 14px 16px rgba(0,0,0,.35))}.g b{font-weight:400;color:#ffd52e}.g.big{font-size:118px}
  .s{display:inline-block;font:400 60px/1 var(--f);background:#ffd52e;color:#2b1a00;border-radius:99px;padding:15px 38px 17px;margin-bottom:8px;border:8px solid #14222b;box-shadow:0 8px 0 #14222b}
  .p{font:700 54px/1.2 Pretendard;letter-spacing:-.02em;color:#14222b;background:#fff;border-radius:99px;padding:16px 40px 18px;box-shadow:0 8px 24px rgba(0,0,0,.28)}
  .bub{position:relative;font:400 76px/1.1 var(--f);color:#14222b;background:#fff;border-radius:44px;padding:30px 46px 34px;box-shadow:0 12px 34px rgba(0,0,0,.28)}.bub i{position:absolute;right:calc(50% - 30px);bottom:-34px;width:64px;height:52px;background:#fff;clip-path:polygon(0 0,82% 0,100% 100%)}
  .logo{width:560px;display:block}.cta{font:700 52px/1.25 Pretendard;letter-spacing:-.02em;color:#14222b;background:#fff;border-radius:40px;padding:26px 54px 30px;box-shadow:0 12px 34px rgba(0,0,0,.28)}.cta span{display:block}.cta strong{display:block;font:400 104px/1.18 var(--f);color:#ef3f36}
  .cta p{margin:-6px 0 14px;font-size:36px;color:#51646e;display:flex;align-items:center;justify-content:center;gap:12px}.cta p b{color:#14222b}.cta p img{width:84px;height:84px;border-radius:50%;object-fit:cover}.ai{font:500 27px/1 Pretendard;color:rgba(255,255,255,.92);text-shadow:0 1px 5px rgba(0,0,0,.75),0 0 2px rgba(0,0,0,.6)}
  .dot{width:120px;height:120px;border-radius:50%;background:rgba(20,34,43,.34);box-shadow:0 0 0 7px rgba(255,255,255,.95),0 8px 26px rgba(0,0,0,.4)}</style><div id="x"></div>`);
  await p.evaluate(() => { const f = [...document.fonts].map(f => f.family.replace(/["']/g, '')); document.body.style.setProperty('--f', `"${f.find(n => !/pretendard/i.test(n))}"`); return Promise.all([...document.fonts].map(f => f.load())); });
  for (const [k, h] of Object.entries(L)) { await p.evaluate(h => { document.querySelector('#x').innerHTML = h; }, h); await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())])); await p.locator('#x').screenshot({ path: O + k + '.png', omitBackground: true }); }
  await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 500)); process.exit(1); });
