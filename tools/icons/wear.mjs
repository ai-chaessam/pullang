// 옷장에 쓰는 아이템 그림(public/img/wear.webp, 한 칸 160)과 젤리 그림(jelly.webp)을 모형에서 찍는다.  node tools/icons/wear.mjs
// 아이템을 더하면 wear.html 의 칸 수(4줄)와 css 의 .wpic, js/closet.js 의 pic 도 함께 늘린다
import http from 'node:http'; import { createRequire } from 'node:module'; import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright'), root = import.meta.dirname + '/../../public', T = { js: 'text/javascript', html: 'text/html' };
const srv = http.createServer(async (q, s) => { const p = new URL(q.url, 'http://x').pathname; try { const d = await readFile(p === '/_' ? import.meta.dirname + '/wear.html' : root + p); s.writeHead(200, { 'content-type': p === '/_' ? 'text/html' : T[p.split('.').pop()] || 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end(); } }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message));
await p.goto(`http://127.0.0.1:${srv.address().port}/_`); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 30000 });
for (const [k, n] of [['a', 'wear'], ['b', 'jelly']]) { const d = Buffer.from((await p.evaluate(k => window[k], k)).split(',')[1], 'base64'); await writeFile(`${root}/img/${n}.webp`, d); console.log(n, d.length); } await b.close(); srv.close();
