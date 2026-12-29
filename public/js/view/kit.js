import * as T from '../vendor/three.min.js'; import { packed, unpack } from './shapes.js';
export { T };
export const U = { time: { value: 0 }, night: { value: 0 }, ice: { value: 0 }, yard: { value: 0 } };

// 색을 입힌 도형들을 하나로 합쳐 그리는 횟수를 줄인다
export function paint(geo, color, m) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (m) g.applyMatrix4(m);
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const c = new T.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
const _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
export function mat(px = 0, py = 0, pz = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  return new T.Matrix4().compose(_p.set(px, py, pz), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
}
// 바로 쓰고 버리는 자리표: 장면마다 새로 만들지 않고 64개를 돌려 쓴다. 어디에 담아 두는 것은 mat 으로 만든다
const RING = Array.from({ length: 64 }, () => new T.Matrix4()); let ringAt = 0;
export function mtx(px = 0, py = 0, pz = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) { return RING[ringAt = ringAt + 1 & 63].compose(_p.set(px, py, pz), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); }
export const merge = l => weld(T.mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g), false));
// 자리와 색이 똑같은 점을 하나로 합친다. 보이는 모습은 그대로고, 그래픽 칩이 셈할 점이 서너 배 줄어든다
export function weld(g) {
  const A = Object.entries(g.attributes).filter(([, a]) => !a.isInstancedBufferAttribute), n = g.attributes.position?.count || 0; if (g.index || n < 60 || n > 65535 || A.some(([, a]) => a.count !== n || !(a.array instanceof Float32Array))) return g;
  const size = 1 << Math.ceil(Math.log2(n)) + 1, slot = new Int32Array(size).fill(-1), from = new Uint32Array(n), index = new Uint16Array(n), w = A.reduce((s, [, a]) => s + a.itemSize, 0), key = new Int32Array(n * w); let at = 0, m = 0;
  for (const [, a] of A) { const k = a.itemSize; for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) key[i * w + at + c] = Math.round(a.array[i * k + c] * 8192); at += k; }
  for (let i = 0; i < n; i++) { let h = 7; for (let c = 0; c < w; c++) h = Math.imul(h ^ key[i * w + c], 16777619) ^ h >>> 15; for (h &= size - 1; ; h = h + 1 & size - 1) { const v = slot[h]; if (v < 0) { slot[h] = m; from[m] = i; index[i] = m++; break; } let c = 0; const j = from[v]; while (c < w && key[i * w + c] === key[j * w + c]) c++; if (c === w) { index[i] = v; break; } } }
  if (m > n * .8) return g; for (const [k, a] of A) { const s = a.itemSize, b = new Float32Array(m * s); for (let i = 0; i < m; i++) for (let c = 0; c < s; c++) b[i * s + c] = a.array[from[i] * s + c]; g.setAttribute(k, new T.BufferAttribute(b, s, a.normalized)); }
  g.setIndex(new T.BufferAttribute(index, 1)); return g;
}
// 가려서 안 보일 곳까지 색칠하지 않게, 앞의 것부터 그린다: 물건(0) → 볼풀(4) → 땅(5) → 하늘(9). 하늘은 가장 먼 곳에 붙여 빈 곳만 칠한다
export const LATE = { pit: 4, land: 5, sky: 9 };
export function sky(m) { m.renderOrder = LATE.sky; m.material.vertexShader = m.material.vertexShader.replace(/gl_Position = [^;]+;/, '$& gl_Position.z = gl_Position.w * .999999;'); return m; }
// 잡음: 칸마다 정해진 값을 그림 한 장(256칸)에 적어 두고 읽는다. 점마다 네 번 셈하던 것이 한 번 읽기가 된다. 쓰는 재질에는 uNz: U.nz 를 넣는다
const h2 = (x, y) => { const f = v => v - Math.floor(v); let a = f(x * .1031), b = f(y * .1031), c = a; const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return f((a + b) * c); };
{ const n = 256, a = new Uint16Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) a[y * n + x] = T.DataUtils.toHalfFloat(h2(x - 128, y - 128)); const t = new T.DataTexture(a, n, n, 1028, 1016); t.wrapS = t.wrapT = 1000; t.magFilter = t.minFilter = 1006; t.needsUpdate = true; U.nz = { value: t }; }
export const NOISE = `uniform sampler2D uNz; float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); return textureLod(uNz, (i + f * f * (3. - 2. * f) + 128.5) / 256., 0.).r; } float fb(vec2 p){ return vn(p) * .55 + vn(p * 2.1 + 7.) * .28 + vn(p * 4.3 + 3.) * .17; }`;
// 바뀌지 않는 무늬를 그림 한 장에 한 번만 그려 두고 읽는다(굽기)
let flat; export function print(r, w, h, frag, to, wrap, type) {
  const mip = type === 1009, rt = new T.WebGLRenderTarget(w, h, { type, depthBuffer: false, generateMipmaps: mip, minFilter: mip ? T.LinearMipmapLinearFilter : 1006 }), s = new T.Scene(), m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: frag })); m.frustumCulled = false; s.add(m); rt.texture.wrapS = wrap; rt.texture.wrapT = mip ? wrap : 1001; to.value = rt.texture;
  const old = r.getRenderTarget(), tm = r.toneMapping; r.toneMapping = T.NoToneMapping ?? 0; r.setRenderTarget(rt); r.render(s, flat ??= new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); r.setRenderTarget(old); r.toneMapping = tm; m.geometry.dispose(); m.material.dispose();
}
// 이어 붙는 잡음 한 장: r 은 구름 무늬(32 칸마다 되풀이), g 는 흙먼지(64 칸마다), b 와 a 는 구름 무늬의 기울기(반 칸의 반만큼 옆과의 차이). 넓은 바닥이 점마다 셈하지 않고 읽어 쓴다
const TILE = `varying vec2 q; float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float vt(vec2 p, float n){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = mod(i, n), b = mod(i + 1., n); return mix(mix(h2(a), h2(vec2(b.x, a.y)), f.x), mix(h2(vec2(a.x, b.y)), h2(b), f.x), f.y); }
  float ft(vec2 p){ return vt(p, 32.) * .55 + vt(p * 2. + 7., 64.) * .28 + vt(p * 4. + 3., 128.) * .17; } void main(){ vec2 p = q * .5 + .5; float n = ft(p * 32.); gl_FragColor = vec4(n, vt(p * 64. + 11., 64.), ft(p * 32. + vec2(.25, 0.)) - n + .5, ft(p * 32. + vec2(0., .25)) - n + .5); }`;
U.tile = { value: null }; export function tile(r) { if (!U.tile.value) print(r, 512, 512, TILE, U.tile, 1000, 1009); }
export const ball = new T.SphereGeometry(1, 18, 13);
export const ballLo = new T.IcosahedronGeometry(1, 2);

// 말랑한 비닐 장난감 같은 재질: 가장자리가 살짝 밝다
export function vinyl(opt = {}, rim = .35) {
  const m = new T.MeshStandardMaterial({ roughness: .5, metalness: 0, vertexColors: true, envMapIntensity: .55, ...opt });
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      float rimF = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
      outgoingLight += (diffuseColor.rgb * .6 + vec3(.35)) * rimF * ${rim.toFixed(2)};
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'vinyl' + rim; return m;
}

export function inst(geo, mat, n, { cast = true, receive = false } = {}) {
  const m = new T.InstancedMesh(weld(geo), mat, n);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive; m.count = 0; lean(m, m.instanceMatrix); return m;
}
// 그래픽 칩에 새로 보낼 때 지금 그리는 개수만큼만 보낸다
export function lean(m, ...l) { for (const a of l) Object.defineProperty(a, 'updateRanges', { get: () => m.count < a.count ? [{ start: 0, count: Math.max(1, m.count) * a.itemSize }] : [], set() {} }); return l[0]; }

// 제 색과 입힌 색이 섞인 재질 (uv.x = 1 이면 제 색)
export function toy(o) { const m = vinyl(o, .45), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = 'attribute vec2 uv1x;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(mix(color.rgb * instanceColor.rgb, color.rgb, uv1x.x), 1.);'); }; m.customProgramCacheKey = () => 'toy'; return m; }
export const colored = (g, m, n, o) => { if (g.attributes.uv) { g.setAttribute('uv1x', g.attributes.uv); g.deleteAttribute('uv'); } const i = inst(g, m, n, o); i.instanceColor = lean(i, new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3)); return i; };

// 언제나 카메라를 보는 글자판 묶음 (이름표, 말풍선)
export class Billboards {
  constructor(canvas, cols, rows, max, order = 10) {
    this.tex = new T.CanvasTexture(canvas); this.tex.colorSpace = T.SRGBColorSpace; this.tex.generateMipmaps = true; this.tex.minFilter = T.LinearMipmapLinearFilter; this.tex.anisotropy = 4;
    const g = new T.PlaneGeometry(1, 1); this.a = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.a.setUsage(T.DynamicDrawUsage); this.b.setUsage(T.DynamicDrawUsage); g.setAttribute('aPos', this.a); g.setAttribute('aInf', this.b);
    this.mesh = new T.InstancedMesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: this.tex }, grid: { value: new T.Vector2(cols, rows) } },
      vertexShader: `attribute vec4 aPos; attribute vec4 aInf; varying vec2 vUv; varying float vA; uniform vec2 grid;
        void main(){ float c = aInf.z; vec2 cell = vec2(mod(c, grid.x), floor(c / grid.x)); vUv = vec2((cell.x + uv.x) / grid.x, 1.0 - (cell.y + 1.0 - uv.y) / grid.y); vA = aInf.w;
          vec4 p = viewMatrix * vec4(aPos.xyz, 1.0); float k = mix(1.0, clamp(-p.z / 17.0, .7, 2.6), .75); p.xy += (position.xy * aInf.xy + vec2(0.0, aInf.y * .5)) * aPos.w * k; gl_Position = projectionMatrix * p; }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying float vA; void main(){ vec4 t = texture2D(map, vUv); if (t.a < .02) discard; gl_FragColor = vec4(t.rgb, t.a * vA);
        #include <colorspace_fragment>
      }` }), max);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.max = max; this.n = 0; lean(this.mesh, this.a, this.b);
  }
  begin() { this.n = 0; }
  add(x, y, z, w, h, cell, alpha = 1, pop = 1) { if (this.n >= this.max) return; this.a.setXYZW(this.n, x, y, z, pop); this.b.setXYZW(this.n, w, h, cell, alpha); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (this.n) this.a.needsUpdate = this.b.needsUpdate = true; }
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const backOut = t => { t = clamp(t) - 1; return t * t * (2.9 * t + 1.9) + 1; };

// 모형 파일을 받는다. 미리 받아 두라고(warm) 하면 화면을 여는 동안 기다리지 않는다
const got = {}, grab = url => { const p = got[url] ?? fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(url))); delete got[url]; return p; };
export const warm = (...l) => { for (const u of l) (got[u] = grab(u)).catch(() => { delete got[u]; }); };
// 작게 담은 모형 하나를 도형으로. 그림자를 그릴 때는 뒤에 붙은 간단한 모양(low)만 그린다
function shape(m) { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) if (m[k]) g.setAttribute(k, new T.BufferAttribute(m[k], n)); g.setIndex(new T.BufferAttribute(m.index, 1)); return m.low ? split(g, m.main) : g; }
// 도형의 삼각형 목록 앞 main 개는 진짜 모양, 그 뒤는 간단한 모양이라고 적어 둔다
export function split(g, main) { g.setDrawRange(0, main); g.userData = { ...g.userData, low: [main, g.index.count - main] }; return g; }
// 간단한 모양을 떼고 진짜 모양만 남긴다 (모양을 고쳐 쓸 때)
export function whole(g) { const l = g.userData.low; if (l) { g.setIndex(new T.BufferAttribute(g.index.array.slice(0, l[0]), 1)); g.setDrawRange(0, Infinity); g.userData = {}; } return g; }
T.Mesh.prototype.onBeforeShadow = function (r, o, c, s, g) { const l = g.userData.low; if (l) g.setDrawRange(l[0], l[1]); };
T.Mesh.prototype.onAfterShadow = function (r, o, c, s, g) { const l = g.userData.low; if (l) g.setDrawRange(0, l[0]); };
// GLB에서 모양만 꺼낸다 (이름 → 도형). 재질은 화면 쪽에서 입힌다.
export async function loadShapes(url) {
  const b = url instanceof ArrayBuffer ? url : await grab(url); if (packed(b)) return Object.fromEntries((await unpack(b)).map(m => [m.name, shape(m)]));
  const v = new DataView(b), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), bin = 28 + n, out = {};
  const get = i => { const a = j.accessors[i], w = j.bufferViews[a.bufferView], C = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[a.componentType], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type]; return [new C(b.slice(bin + (w.byteOffset || 0) + (a.byteOffset || 0)).slice(0, a.count * k * C.BYTES_PER_ELEMENT)), k]; };
  const three = (d, s, m = 3) => { const r = new Float32Array(d.length / 4 * m); for (let i = 0; i < r.length; i++) r[i] = d[(i / m | 0) * 4 + i % m] * s; return r; };       // 한 바이트씩 담은 모형(tools/blender/shapes.py 의 pack)
  for (const o of j.nodes) if (o.mesh !== undefined) { const p = j.meshes[o.mesh].primitives[0], g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(...get(p.attributes.POSITION))); { const [d, k] = get(p.attributes.NORMAL); g.setAttribute('normal', k === 4 ? new T.BufferAttribute(three(d, 1 / 127), 3) : new T.BufferAttribute(d, k)); } g.setIndex(new T.BufferAttribute(...get(p.indices)));
    const q = p.attributes; if (q.TEXCOORD_0 !== undefined) { const [d, k] = get(q.TEXCOORD_0); g.setAttribute('uv', k === 4 ? new T.BufferAttribute(three(d, 1, 2), 2) : new T.BufferAttribute(d, k)); } if (q.COLOR_0 !== undefined) { const [c, k] = get(q.COLOR_0), d = c instanceof Uint16Array ? 65535 : 1, r = new Float32Array(c.length / k * 3); for (let i = 0; i < r.length; i++) { const v = c[(i / 3 | 0) * k + i % 3] / d; r[i] = c instanceof Uint8Array ? (v / 255) ** 2 * 1.6 : v; } g.setAttribute('color', new T.BufferAttribute(r, 3)); } out[o.name] = g; }
  return out;
}
export const CHOICE = ['#ff5b4d', '#ffbf1f', '#12b58c', '#2f86ff'];     // 보기 색 (왼쪽 위부터)
// 분수가 섞인 글을 캔버스에 그린다. {3/4}, {1 3/4}
export function drawMath(g, text, cx, cy, size, maxW, font) {
  const parts = String(text).split(/(\{[^}]+\})/).filter(Boolean).map(s => { const m = s.match(/^\{(?:(.+) )?(.+)\/(.+)\}$/); return m ? { w: m[1] || '', n: m[2], d: m[3] } : { s }; });
  let z = size, W; const F = k => g.font = `${k}px ${font}`;
  const measure = () => parts.reduce((a, p) => { if (p.s) { F(z); return a + (p.width = g.measureText(p.s).width); } F(z); p.ww = p.w ? g.measureText(p.w).width + z * .12 : 0; F(z * .68); p.fw = Math.max(g.measureText(p.n).width, g.measureText(p.d).width) + z * .16; return a + (p.width = p.ww + p.fw); }, 0);
  while ((W = measure()) > maxW && z > 14) z *= .92;
  const w = String(text).split(' ');       // 한 줄로는 너무 작아지는 긴 글은 두 줄로
  if (z < size * .55 && w.length > 1 && parts.every(p => p.s)) {
    F(size); const two = w.slice(1).map((_, i) => [w.slice(0, i + 1).join(' '), w.slice(i + 1).join(' ')]).map(l => [Math.max(...l.map(s => g.measureText(s).width)), l]).sort((a, b) => a[0] - b[0])[0], y = Math.min(size * .6, size * maxW * .99 / two[0]);
    if (y > z) return two[1].forEach((s, i) => drawMath(g, s, cx, cy + (i - .5) * y * 1.18, y, maxW, font));
  }
  let x = cx - W / 2; g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const p of parts) { if (p.s) { F(z); g.fillText(p.s, x, cy); } else { if (p.w) { F(z); g.fillText(p.w, x, cy); } const fx = x + p.ww + p.fw / 2; g.textAlign = 'center'; F(z * .68); g.fillText(p.n, fx, cy - z * .4); g.fillText(p.d, fx, cy + z * .44); g.fillRect(fx - p.fw / 2 + z * .04, cy - z * .035, p.fw - z * .08, z * .075); g.textAlign = 'left'; } x += p.width; }
}
// 분수는 세로로, 맨 앞에 늘어놓은 세기 그림은 크게
export const mathHTML = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]).replace(/^(?:[\p{Extended_Pictographic}■□▲△▼▽◆◇●○]{3,}|[\p{Extended_Pictographic}\uFE0F\u200D]+(?=\n))/u, x => `<span class="pic">${x}</span>`).replace(/\{(?:([^{} ]+) )?([^{}/]+)\/([^{}]+)\}/g, (_, w, n, d) => `${w || ''}<span class="fr"><i>${n}</i><i>${d}</i></span>`);
