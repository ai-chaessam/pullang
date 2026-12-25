// 배포할 때 작게 담은 3D 모형(tools/pack.mjs)이 화면 쪽(view/shapes.js)에서 제 모양으로 풀리는지 본다
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { packFile, readGLB } from '../tools/pack.mjs'; import { packed, unpack } from '../public/js/view/shapes.js';
const D = 'public/models/', files = readdirSync(D).filter(f => f.endsWith('.glb')), box = (a, n = a.length) => { const o = [9e9, 9e9, 9e9, -9e9, -9e9, -9e9]; for (let i = 0; i < n; i++) { const k = i % 3; o[k] = Math.min(o[k], a[i]); o[k + 3] = Math.max(o[k + 3], a[i]); } return o; };
// 겉넓이: 구멍이 나거나 뭉개지면 크게 달라진다
const area = (P, ix, n = ix.length) => { let s = 0; for (let i = 0; i < n; i += 3) { const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };
const ab = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), tmp = mkdtempSync(join(tmpdir(), 'plm-')); test.after(() => rmSync(tmp, { recursive: true }));
test('모든 모형이 작아지고, 풀면 이름, 크기, 겉넓이가 원래와 같다', async () => {
  assert.ok(files.length > 12); let big = 0, small = 0;
  for (const f of files) {
    const [x, y] = await packFile(D + f, join(tmp, f)); big += x; small += y; const src = readFileSync(D + f), out = readFileSync(join(tmp, f)); assert.ok(packed(ab(out)) && !packed(ab(src)), f);
    const A = readGLB(src), B = await unpack(ab(out)); assert.deepEqual(B.map(m => m.name), A.map(m => m.name), f);
    A.forEach((a, i) => { const b = B[i], n = b.position.length / 3, w = `${f} ${a.name}`, p = box(a.pos), q = box(b.position), size = Math.hypot(p[3] - p[0], p[4] - p[1], p[5] - p[2]);
      assert.equal(b.index.length, b.main + b.low, w); assert.ok(b.main > 0 && b.main <= a.ix.length && b.main % 3 === 0 && b.low % 3 === 0 && b.low < b.main, w); assert.ok(b.index.every(v => v < n), w); assert.equal(!!b.uv, !!a.uv, w); assert.equal(!!b.color, !!a.col, w);
      p.forEach((v, k) => assert.ok(Math.abs(v - q[k]) < size * .02 + .003, `${w} 크기 ${v} ${q[k]}`)); const s = area(a.pos, a.ix), t = area(b.position, b.index, b.main); assert.ok(Math.abs(t / s - 1) < .05, `${w} 겉넓이 ${s} ${t}`);
      for (let k = 0; k < n * 3; k += 3) assert.ok(Math.abs(Math.hypot(b.normal[k], b.normal[k + 1], b.normal[k + 2]) - 1) < 1e-3, w); if (b.color) assert.ok(b.color.every(v => v >= 0 && v <= 1.61), w); });
  }
  assert.ok(small < big / 3, `${big} ${small}`);
});
test('압축을 스스로 못 푸는 옛 기기에서도 똑같이 풀린다', async () => {
  await packFile(D + 'malang.glb', join(tmp, 'm')); const b = ab(readFileSync(join(tmp, 'm'))), a = await unpack(b), old = globalThis.DecompressionStream; delete globalThis.DecompressionStream; try { assert.deepEqual(await unpack(b), a); } finally { globalThis.DecompressionStream = old; }
});
