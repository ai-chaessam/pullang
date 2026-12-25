// 카톡 같은 곳에 뜨는 링크 미리보기 그림(public/icons/og.jpg)을 만든다: 처음 화면 그림 + 로고 + 소개 문구
// node tools/icons/og.cjs   그림을 바꾸면 index.html 의 og.jpg?v= 숫자를 올린다. 위아래 15px 은 잘려도 되게 비워 둔다(카톡은 2:1 로 자른다)
const { chromium } = require('playwright'), { readFileSync } = require('fs'), R = __dirname + '/../../', d = (f, t) => `data:${t};base64,` + readFileSync(R + f).toString('base64');
const html = `<style>@font-face{font-family:J;src:url(${d('tools/fonts/jalnan.woff2', 'font/woff2')})}*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:J;color:#103d45;background:#48cbdd}.bg{position:absolute;width:1369px;left:-150px;top:-30px}
.l{position:absolute;left:20px;top:58px;width:500px;text-align:center}.l img{width:500px;display:block;filter:drop-shadow(0 10px 14px rgba(6,44,74,.35))}
h1{font:400 37px/1.26 J;margin-top:20px;white-space:nowrap;-webkit-text-stroke:9px #fff;paint-order:stroke fill;filter:drop-shadow(0 4px 5px rgba(6,44,74,.25))}h1 b{font:400 62px/1.16 J}
p{display:inline-block;margin-top:20px;font-size:27px;line-height:1;padding:17px 27px 23px;border-radius:99px;background:#ffc928;color:#4a2c00;box-shadow:inset 0 -7px 0 #dfa51c,inset 0 3px 0 #ffdf77,0 10px 18px -6px rgba(6,44,74,.5)}</style>
<img class="bg" src="${d('public/img/hero.webp', 'image/webp')}"><div class="l"><img src="${d('public/img/logo3d.webp', 'image/webp')}"><h1>말랑이가 되어 다 같이 푸는<br><b>3D 퀴즈 게임</b></h1><p>전 학년 전 과목 · 무료</p></div>`;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } }); await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.screenshot({ path: R + 'public/icons/og.jpg', type: 'jpeg', quality: 90 }); await b.close(); })();
