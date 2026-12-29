// 말랑이 그림 k-*.webp 와 색을 바꿔 입은 그림 h/*.webp 를 모형에서 찍는다.  node tools/icons/kinds.mjs [담을 곳] [주소 뒤에 붙일 것: 'yaw=2&k=star']  말랑이나 재질을 바꾸면 다시 돌린다
import http from 'node:http'; import { createRequire } from 'node:module'; import { readFile, writeFile, mkdir } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright'), root = import.meta.dirname + '/../../public', to = process.argv[2] || root + '/img', T = { js: 'text/javascript' };
const srv = http.createServer(async (q, s) => { const p = new URL(q.url, 'http://x').pathname; try { const d = await readFile(p === '/_' ? import.meta.dirname + '/kinds.html' : root + p); s.writeHead(200, { 'content-type': p === '/_' ? 'text/html' : T[p.split('.').pop()] || 'application/octet-stream' }); s.end(d); } catch { s.writeHead(404); s.end(); } }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r)); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function shoot(q) {
  const p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 600)));
  await p.goto(`http://127.0.0.1:${srv.address().port}/_?${q}`); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 240000 });
  for (const [k, v] of Object.entries(await p.evaluate(() => window.out))) { const d = Buffer.from(v.split(',')[1], 'base64'); await writeFile(`${to}/${k}.webp`, d); console.log(k, d.length); }
}
await mkdir(to + '/h', { recursive: true }); await Promise.all((process.argv[3] ? [process.argv[3]] : ['0,1,2', '3,4,5', '6,7', '8,9'].map(h => 'hues=' + h)).map(shoot)); await b.close(); srv.close();
