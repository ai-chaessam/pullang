// 영화 느낌: 초점 흐림, 빛 번짐, 빠를 때 흐려짐, 색 다듬기
import { T } from '/js/view/kit.js';
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Post {
  constructor(r, w, h, ms = 4) {
    this.r = r; const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.a = new T.WebGLRenderTarget(w, h, { ...o, samples: ms, depthBuffer: true }); this.a.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    this.d = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); const q = (k) => new T.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), { ...o, depthBuffer: false });
    this.b = [[q(4), q(4)], [q(10), q(10)], [q(24), q(24)]]; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const M = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v?.isVector2 ? v.clone() : v }])), vertexShader: VS, fragmentShader: f });
    const px = new T.Vector2(1 / w, 1 / h);
    this.dof = M({ t: this.a.texture, z: this.a.depthTexture, px, asp: w / h, near: .3, far: 300, F: 10, R: 6, sharp: .1, inv: new T.Matrix4(), pvp: new T.Matrix4(), mb: 0, one: h / 1080 }, `
      varying vec2 v; uniform sampler2D t, z; uniform vec2 px; uniform float near, far, F, R, sharp, mb, one, asp; uniform mat4 inv, pvp;
      float dep(vec2 p){ float d = texture2D(z, p).x * 2. - 1.; return 2. * near * far / (far + near - d * (far - near)); }
      float coc(float d){ float c = (d - F) / d; return clamp((abs(c) - sharp) / (1. - sharp), 0., 1.) * R * one * (c < 0. ? 1.6 : 1.); }
      vec3 S(vec2 p){ return min(texture2D(t, p).rgb, vec3(14.)); }
      void main(){
        float d0 = dep(v), c0 = coc(d0); vec3 col = S(v); float w = 1.;
        if (R > .2) for (int i = 1; i < 44; i++) { float f = float(i), r = sqrt(f / 44.), a = f * 2.39996; vec2 o = vec2(cos(a), sin(a)) * r * R * one * 1.5; vec2 p = v + o * px; float d = dep(p), c = coc(d); if (d > d0) c = min(c, c0 * 2.); float k = smoothstep(length(o) - 1., length(o) + 1., c) ; col += S(p) * k; w += k; }
        col /= w;
        if (mb > 0.) { float dz = texture2D(z, v).x; vec4 q = inv * vec4(vec3(v, dz) * 2. - 1., 1.); q /= q.w; vec4 p = pvp * q; vec2 vel = (v - (p.xy / p.w * .5 + .5)) * mb; float keep = smoothstep(.10, .45, abs(d0 - F) / F); vel *= keep; float l = length(vel); if (l > .06) vel *= .06 / l; vec3 s = col; float n = 1.; for (int i = 1; i < 12; i++) { float f = float(i) / 11. - .5; vec2 u = clamp(v + vel * f, 0.001, .999); s += S(u); n += 1.; } if (l > .0008) col = s / n; }
        gl_FragColor = vec4(col, 1.); }`);
    this.dn = M({ t: null, px, th: 0, lo: 1 }, 'varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float th, lo; void main(){ vec3 c = vec3(0.); for (int x = -1; x < 3; x++) for (int y = -1; y < 3; y++) c += min(texture2D(t, v + (vec2(float(x), float(y)) - .5) * px * 1.4).rgb, vec3(9.)); c /= 16.; float l = max(c.r, max(c.g, c.b)); c *= mix(1., smoothstep(.0, 1., (l - lo) / .8), th); gl_FragColor = vec4(c, 1.); }');
    this.bl = M({ t: null, d: new T.Vector2() }, 'varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = -6; i <= 6; i++) { float f = float(i), k = exp(-f * f / 14.); c += texture2D(t, v + d * f).rgb * k; w += k; } gl_FragColor = vec4(c / w, 1.); }');
    this.fin = M({ t: this.d.texture, b0: this.b[0][0].texture, b1: this.b[1][0].texture, b2: this.b[2][0].texture, bloom: .3, asp: w / h, vig: .24, fade: 0, white: 0, warm: 0, sat: 1.1, gr: 0, seed: 0, ex: 1.1 }, `
      varying vec2 v; uniform sampler2D t, b0, b1, b2; uniform float bloom, asp, vig, fade, white, warm, sat, gr, seed, ex;
      vec3 neu(vec3 c){ float s = .8 - .04, x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float d = 1. - s, n = 1. - d * d / (p + d - s); c *= n / p; float g = 1. - 1. / (.15 * (p - n) + 1.); return mix(c, vec3(n), g); }
      vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      void main(){ vec2 q = v - .5; vec3 c = vec3(texture2D(t, v + q * .0016).r, texture2D(t, v).g, texture2D(t, v - q * .0016).b);
        c += (texture2D(b0, v).rgb * .5 + texture2D(b1, v).rgb * .35 + texture2D(b2, v).rgb * .3) * bloom; c *= ex; c *= mix(vec3(1.), vec3(1.05, 1., .92), warm);
        c = neu(c); float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, sat); c = mix(c, c * c * (3. - 2. * c), .08);
        float r = length(q * vec2(min(asp, 1.8) / 1.35, 1.)); c *= 1. - vig * smoothstep(.34, .95, r); c = enc(c);
        c += (fract(sin(dot(v * 917. + seed, vec2(12.9898, 78.233))) * 43758.5453) - .5) * gr; c = mix(c, vec3(0.), fade); c = mix(c, vec3(1.), white); gl_FragColor = vec4(c, 1.); }`);
    this.pvp = new T.Matrix4(); this.vp = new T.Matrix4(); this.first = true;
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.raw(this.sc, this.cam); }
  render(raw, scene, cam, o) {
    this.raw = raw; const r = this.r; cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.first || o.cut) { this.pvp.copy(this.vp); this.first = false; }
    r.setRenderTarget(this.a); raw(scene, cam);
    const u = this.dof.uniforms; u.near.value = cam.near; u.far.value = cam.far; u.F.value = o.focus; u.R.value = o.dof; u.sharp.value = o.sharp ?? .1; u.mb.value = o.mb ?? .5; u.inv.value.copy(this.vp).invert(); u.pvp.value.copy(this.pvp); this.pvp.copy(this.vp); this.pass(this.dof, this.d);
    let src = this.d.texture; this.b.forEach(([a, b], i) => { this.dn.uniforms.t.value = src; this.dn.uniforms.th.value = i ? 0 : 1; this.dn.uniforms.lo.value = o.lo ?? 1; const im = src.image; this.dn.uniforms.px.value.set(1 / im.width, 1 / im.height); this.pass(this.dn, a); this.bl.uniforms.t.value = a.texture; this.bl.uniforms.d.value.set(1 / a.width, 0); this.pass(this.bl, b); this.bl.uniforms.t.value = b.texture; this.bl.uniforms.d.value.set(0, 1 / a.height); this.pass(this.bl, a); src = a.texture; });
    const f = this.fin.uniforms; for (const k of ['bloom', 'vig', 'fade', 'white', 'warm', 'sat', 'gr', 'ex']) if (o[k] !== undefined) f[k].value = o[k]; f.seed.value = (this.n = (this.n || 0) + 1) * 1.37 % 10; this.pass(this.fin, null);
  }
}
