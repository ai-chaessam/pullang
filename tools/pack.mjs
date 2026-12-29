// 배포할 때 3D 모형(glb)을 작게 다시 담는다. 읽는 쪽은 public/js/view/kit.js 의 loadShapes.
//  1. 눈에 안 띄는 만큼만 삼각형을 줄이고, 그래픽 칩이 좋아하는 차례로 늘어놓는다
//  2. 그림자와 멀리 있는 것을 그릴 간단한 모양(low)을 같은 점으로 하나 더 만든다
//  3. 자리는 16비트, 방향은 12비트 두 개, 색은 10비트로 줄이고, 앞 점과의 차이만 적어 압축한다
// 파일 이름은 그대로 .glb 지만 속은 우리만 읽는 모양이라, 모형만 떼어 가기도 어렵다.
import { MeshoptSimplifier as Sm, MeshoptEncoder as En } from 'meshoptimizer';
import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
// 화면에서 구부리는 모형. 삼각형이 줄면 각이 지니 그대로 둔다
const KEEP = ['arm', 'whale', 'kelp', 'flag', 'ghost'];
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
export function readGLB(b) {
  const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), get = i => { const a = j.accessors[i], w = j.bufferViews[a.bufferView], C = TYPE[a.componentType], k = SIZE[a.type], s = b.byteOffset + 28 + n + (w.byteOffset || 0) + (a.byteOffset || 0); return { d: new C(b.buffer.slice(s, s + a.count * k * C.BYTES_PER_ELEMENT)), k }; };
  return j.nodes.filter(o => o.mesh !== undefined).map(o => { const p = j.meshes[o.mesh].primitives[0], q = p.attributes, P = get(q.POSITION), N = get(q.NORMAL), nv = P.d.length / 3, U = q.TEXCOORD_0 !== undefined && get(q.TEXCOORD_0), C = q.COLOR_0 !== undefined && get(q.COLOR_0);
    const nor = new Float32Array(nv * 3), uv = U && new Float32Array(nv * 2), col = C && new Float32Array(nv * 3), small = C && C.d instanceof Uint8Array, kn = N.d instanceof Int8Array ? 1 / 127 : 1;
    for (let v = 0; v < nv; v++) { for (let k = 0; k < 3; k++) { nor[v * 3 + k] = N.d[v * N.k + k] * kn; if (C) col[v * 3 + k] = small ? C.d[v * C.k + k] / 255 : Math.sqrt(C.d[v * C.k + k] / 65535); } if (U) for (let k = 0; k < 2; k++) uv[v * 2 + k] = U.d[v * U.k + k]; }      // 색은 제곱근으로 담는다(small 은 1.6배까지 밝은 색)
    return { name: o.name, ix: Uint32Array.from(get(p.indices).d), pos: P.d, nor, uv, col, small }; });
}
// 앞 값과의 차이를 0 1 -1 2 -2 … 차례의 번호로 바꾸고, 아래 바이트와 위 바이트를 따로 모은다 (비슷한 값끼리 모여야 잘 줄어든다)
function lane(a, step) { const n = a.length, lo = new Uint8Array(n), hi = new Uint8Array(n); for (let i = 0; i < n; i++) { const d = (a[i] - (i < step ? 0 : a[i - step])) << 16 >> 16, z = (d << 1 ^ d >> 31) & 65535; lo[i] = z; hi[i] = z >> 8; } return [lo, hi]; }
const flat = (a, k) => { const n = a.length / k, o = new Uint16Array(a.length); for (let c = 0; c < k; c++) for (let i = 0; i < n; i++) o[c * n + i] = a[i * k + c]; return o; };      // xyzxyz → xxyyzz
const lanes = (a, k) => { const n = a.length / k, f = flat(a, k), o = []; for (let c = 0; c < k; c++) o.push(...lane(f.subarray(c * n, c * n + n), 1)); return o; };
const oct = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / s, b = y / s; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]; return [Math.round((a * .5 + .5) * 4094), Math.round((b * .5 + .5) * 4094)]; };
export function packMesh(m) {
  const nv = m.pos.length / 3, at = new Float32Array(nv * 8), S = Sm.getScale(m.pos, 3); for (let v = 0; v < nv; v++) { for (let k = 0; k < 3; k++) { at[v * 8 + k] = m.nor[v * 3 + k]; if (m.col) at[v * 8 + 3 + k] = m.col[v * 3 + k]; } if (m.uv) for (let k = 0; k < 2; k++) at[v * 8 + 6 + k] = m.uv[v * 2 + k]; }
  const w = m.uv ? [.5, .5, .5, 1, 1, 1, 1, 1] : [.5, .5, .5, 1, 1, 1, 0, 0]; const keep = KEEP.includes(m.name); let [ix] = keep ? [m.ix] : Sm.simplifyWithAttributes(m.ix, m.pos, 3, at, 8, w, null, 0, Math.min(.0025, .02 / S), []);
  let [low] = keep ? [m.ix] : Sm.simplify(ix, m.pos, 3, Math.floor(ix.length * .2 / 3) * 3, Math.min(.03, .12 / S), []); if (low.length > ix.length * .7) low = new Uint32Array(0);      // 별로 안 줄면 그대로 쓴다
  // 점은 처음 쓰이는 차례로 다시 매긴다
  const all = new Uint32Array(ix.length + low.length), [re, n] = (all.set(ix), En.reorderMesh(all.subarray(0, ix.length), true, false)); if (low.length) { all.set(order(low.map(i => re[i])), ix.length); }
  const P = new Float32Array(n * 3), N = new Uint16Array(n * 2), U = m.uv && new Float32Array(n * 2), C = m.col && new Uint16Array(n * 3); for (let v = 0; v < nv; v++) { const t = re[v]; if (t === 0xffffffff) continue; for (let k = 0; k < 3; k++) { P[t * 3 + k] = m.pos[v * 3 + k]; if (C) C[t * 3 + k] = Math.round(m.col[v * 3 + k] * (m.small ? 255 : 1023)); } N.set(oct(m.nor[v * 3], m.nor[v * 3 + 1], m.nor[v * 3 + 2]), t * 2); if (U) for (let k = 0; k < 2; k++) U[t * 2 + k] = m.uv[v * 2 + k]; }
  const quant = (a, k, fine = 0) => {      // fine: 이보다 잘게 나누지 않는다(작은 모형은 16비트가 다 필요 없다. 말랑이 몸 너비가 1.6)
    const lo = Array(k).fill(1e9), up = Array(k).fill(-1e9); a.forEach((v, i) => { lo[i % k] = Math.min(lo[i % k], v); up[i % k] = Math.max(up[i % k], v); }); const s = lo.map((l, i) => { const r = up[i] - l; return !r ? 0 : a.every((v, j) => j % k !== i || Math.abs((v - l) * 256 % 1) < 1e-6) && r < 255 ? 1 / 256 : r / (fine ? Math.min(65535, Math.ceil(r / fine)) : 65535); }); return { lo, s, q: Uint16Array.from(a, (v, i) => s[i % k] ? Math.round((v - lo[i % k]) / s[i % k]) : 0) }; };
  const p = quant(P, 3, .0004), u = U && quant(U, 2), idx = new Uint32Array(all.length); let top = 0; for (let i = 0; i < all.length; i++) { idx[i] = top - all[i]; if (all[i] === top) top++; }      // 새로 나오는 점은 0, 아까 쓴 점은 얼마나 앞인지
  const head = { n: m.name, v: n, i: ix.length, l: low.length, p: [p.lo, p.s], ...(u && { u: [u.lo, u.s] }), ...(C && { c: m.small ? 1 : 2 }) }, wide = n > 65535; if (wide) throw new Error(m.name + ': 점이 너무 많다');
  return { head, data: [Uint8Array.from(idx, v => v), Uint8Array.from(idx, v => v >> 8), ...lanes(p.q, 3), ...lanes(N, 2), ...(u ? lanes(u.q, 2) : []), ...(C ? lanes(C, 3) : [])], tri: [m.ix.length / 3, ix.length / 3, low.length / 3] };
}
// 그림자용 삼각형도 점을 다시 쓰기 좋은 차례로 늘어놓는다 (점 번호는 바꾸지 않는다)
function order(ix) { const ids = [...new Set(ix)], to = new Map(ids.map((v, i) => [v, i])), l = ix.map(v => to.get(v)), [re] = En.reorderMesh(l, true, false), from = new Uint32Array(ids.length); ids.forEach((v, i) => { from[re[i]] = v; }); return l.map(i => from[i]); }
export async function pack(b) {
  await Sm.ready; await En.ready; const l = readGLB(b).map(packMesh), head = Buffer.from(JSON.stringify(l.map(m => m.head))), n = Buffer.alloc(4); n.writeUInt32LE(head.length);
  return { out: Buffer.concat([Buffer.from('PLM1'), deflateSync(Buffer.concat([n, head, ...l.flatMap(m => m.data)]), { level: 9, memLevel: 9 })]), tri: l.map(m => [m.head.n, ...m.tri]) };
}
// 한 번 만든 것은 node_modules/.cache 에 두고 다시 쓴다
export async function packFile(from, to) {
  const b = readFileSync(from), d = 'node_modules/.cache/pullang', k = `${d}/${createHash('sha1').update(b).update(readFileSync(new URL(import.meta.url))).digest('hex')}.bin`; if (!existsSync(k)) { mkdirSync(d, { recursive: true }); writeFileSync(k, (await pack(b)).out); } const o = readFileSync(k); writeFileSync(to, o); return [b.length, o.length];
}
