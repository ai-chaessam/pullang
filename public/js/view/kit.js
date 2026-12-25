import * as T from '../vendor/three.min.js';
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
export const merge = l => T.mergeGeometries(l, false);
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
  const m = new T.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = receive; m.count = 0; return m;
}

// 제 색과 입힌 색이 섞인 재질 (uv.x = 1 이면 제 색)
export function toy(o) { const m = vinyl(o, .45), f = m.onBeforeCompile; m.onBeforeCompile = s => { f(s); s.vertexShader = 'attribute vec2 uv1x;\n' + s.vertexShader.replace('#include <color_vertex>', 'vColor = vec4(mix(color.rgb * instanceColor.rgb, color.rgb, uv1x.x), 1.);'); }; m.customProgramCacheKey = () => 'toy'; return m; }
export const colored = (g, m, n, o) => { if (g.attributes.uv) { g.setAttribute('uv1x', g.attributes.uv); g.deleteAttribute('uv'); } const i = inst(g, m, n, o); i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); return i; };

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
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.max = max; this.n = 0;
  }
  begin() { this.n = 0; }
  add(x, y, z, w, h, cell, alpha = 1, pop = 1) { if (this.n >= this.max) return; this.a.setXYZW(this.n, x, y, z, pop); this.b.setXYZW(this.n, w, h, cell, alpha); this.n++; }
  end() { this.mesh.count = this.n; this.a.needsUpdate = this.b.needsUpdate = true; }
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const backOut = t => { t = clamp(t) - 1; return t * t * (2.9 * t + 1.9) + 1; };

// GLB에서 모양만 꺼낸다 (이름 → 도형). 재질은 화면 쪽에서 입힌다.
export async function loadShapes(url) {
  const b = url instanceof ArrayBuffer ? url : await (await fetch(url)).arrayBuffer(), v = new DataView(b), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))), bin = 28 + n, out = {};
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
