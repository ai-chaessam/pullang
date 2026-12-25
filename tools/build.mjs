// 배포할 파일을 dist 에 만든다. wrangler 가 deploy 와 dev 앞에서 저절로 부른다(wrangler.jsonc 의 build).
// 코드는 묶고 줄여서 알아보기 어렵게 한다. 사람이 고치는 것은 늘 public 과 src 다.
import { build } from 'esbuild';
import { packFile } from './pack.mjs';
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
const t = Date.now(); rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
for (const f of readdirSync('public')) if (f !== 'js' && f !== 'css') cpSync('public/' + f, 'dist/' + f, { recursive: true });
// 3D 모형은 작게 다시 담는다
let big = 0, small = 0; for (const f of readdirSync('public/models')) if (f.endsWith('.glb')) { const [a, b] = await packFile('public/models/' + f, 'dist/models/' + f); big += a; small += b; }
const opt = { minify: true, charset: 'utf8', legalComments: 'none', logLevel: 'warning', metafile: true };
const js = await build({ ...opt, entryPoints: ['public/js/main.js'], bundle: true, splitting: true, format: 'esm', target: 'es2022', outdir: 'dist/js', entryNames: '[name]', chunkNames: 'c/[hash]', banner: { js: '/* © 채쌤 스튜디오. 허락 없이 복제하거나 옮겨 쓸 수 없어요. 열린 자료의 출처는 /credits */' } });
await build({ ...opt, entryPoints: readdirSync('public/css').filter(f => f !== 'fonts.css').map(f => 'public/css/' + f), bundle: true, external: ['../fonts/*', '../img/*'], outdir: 'dist/css' });      // 글꼴 규칙은 style.css 안에 넣는다
// 기기에 미리 받아 둘 목록에서 코드 파일을 묶은 파일로 바꾼다
const files = Object.keys(js.metafile.outputs).map(f => f.replace('dist/', '')), sw = readFileSync('public/sw.js', 'utf8'), m = sw.match(/const FIRST = \[([^\]]+)\]/), l = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]).filter(f => !f.startsWith('js/'));
writeFileSync('dist/sw.js', (await import('esbuild')).transformSync(sw.replace(m[0], `const FIRST = ${JSON.stringify([...l, ...files])}`), { minify: true, charset: 'utf8' }).code);
console.log(`dist 를 만들었어요: 코드 ${files.length}개, ${Math.round(Object.values(js.metafile.outputs).reduce((s, o) => s + o.bytes, 0) / 1024)}KB, 모형 ${big >> 10}KB → ${small >> 10}KB, ${Date.now() - t}ms`);
