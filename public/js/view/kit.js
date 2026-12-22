import * as T from '../vendor/three.min.js';
export { T };
export const U = { time: { value: 0 }, night: { value: 0 }, ice: { value: 0 } };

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
