// 말랑이들. 모양은 블렌더에서 만든 models/malang.glb, 찌그러짐과 흔들림은 여기서 계산한다.
import { T, U, inst, mat, merge, paint, Billboards, canvas, clamp, lerp, damp } from './kit.js';
import { F } from '../core/physics.js';
import { SEA_Y } from '../core/layout.js';

export const COLORS = ['#ff6f61', '#ff9f43', '#ffd23f', '#8fd14f', '#23c8a0', '#46b8ff', '#6f86ff', '#ff8fb8', '#c98b5e', '#eef4f7'];
//             [불투명도, 반짝이, 몸속에 든 것]
const LOOK = { star: [.74, 0, 'star'], flower: [.74, 0, 'flower'], fish: [.7, 0, 'fish'], mochi: [1, 0, null], glitter: [.9, 1, null], cheese: [1, 0, null] };
const ITEM = { star: '#ffe14d', flower: '#ffffff', fish: '#ff7a3c' };
const MAX = 60;
export const EMOTE_TEXT = ['하하!', '좋아!', '도와줘~', '메롱~', '미안!', '최고야!'];

// 몸이 출렁이는 재질: aJel = (옆 흔들림, 앞뒤 흔들림, 불투명도, 반짝이)
function jelly(opt, body) {
  const m = new T.MeshStandardMaterial({ roughness: body ? .16 : .45, metalness: 0, envMapIntensity: body ? 1 : .6, transparent: body, ...opt });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aJel; varying vec4 vJ; varying vec3 vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vJ = aJel; float hh = max(0., position.y); transformed.xz += aJel.xy * hh * hh * .62; transformed.y -= dot(aJel.xy, aJel.xy) * hh * .12;');
    if (body) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vJ; varying vec3 vO; uniform float uT; float hs(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.72))) * 43758.5); }')
      .replace('#include <opaque_fragment>', `
        float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.);
        float soft = 1. - vJ.z;                                              // 비치는 만큼 속에서 빛이 난다
        outgoingLight += diffuseColor.rgb * (.16 + .5 * soft) * (.45 + .55 * smoothstep(1.3, 0., vO.y));
        outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.05 + .22, fr * .55);
        if (vJ.w > .5) { vec3 c = floor(vO * 15.); float h = hs(c); vec3 f = fract(vO * 15.) - .5; float tw = step(.86, h) * smoothstep(.42, .1, length(f)) * (.35 + .65 * abs(sin(uT * 2. + h * 90.))); outgoingLight += tw * vec3(1., .96, .8) * 1.1; }
        diffuseColor.a = clamp(vJ.z + fr * .5, 0., 1.);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'jelly' + body; return m;
}

export class Malangs {
  constructor(scene, S) {
    this.map = new Map(); this.jel = new T.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); this.jel.setUsage(T.DynamicDrawUsage);
    const add = (g, m, n = MAX, tint, cast = false) => { const i = inst(g, m, n, { cast }); if (tint) i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); scene.add(i); return i; };
    const body = S.body.clone(); body.setAttribute('aJel', this.jel);
    this.body = add(body, jelly({}, true), MAX, true, true); this.body.renderOrder = 2;
    const face = merge([paint(S.eyes, '#2b2140'), paint(S.glint, '#ffffff'), paint(S.cheek, '#ff8a9a'), paint(S.mouth, '#2b2140')]); face.setAttribute('aJel', this.jel);
    this.face = add(face, jelly({ vertexColors: true }, false)); this.face.renderOrder = 3;
    const limb = new T.MeshStandardMaterial({ roughness: .3, envMapIntensity: .8 }); this.feet = add(S.foot, limb, MAX * 2, true, true); this.arms = add(S.arm, limb, MAX * 2, true);
    this.items = Object.fromEntries(Object.entries(ITEM).map(([k, c]) => [k, add(S[k], new T.MeshStandardMaterial({ color: c, roughness: .35, emissive: c, emissiveIntensity: .25 }))]));
    this.crown = add(S.star.clone().scale(1.5, 1.5, 1.5), new T.MeshStandardMaterial({ color: '#ffd021', roughness: .25, emissive: '#ff9d00', emissiveIntensity: .35 }), 1);
    this.ice = add(new T.IcosahedronGeometry(1, 1), new T.MeshStandardMaterial({ color: '#dff6ff', roughness: .1, transparent: true, opacity: .55 })); this.ice.renderOrder = 4;
    this.shade = add(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#10333a', transparent: true, opacity: .2, depthWrite: false }));
    this.ring = new T.Mesh(new T.RingGeometry(.86, 1.06, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .95, depthWrite: false })); this.ring.visible = false; scene.add(this.ring);
    this.lab = canvas(1024, 1024); this.lg = this.lab.getContext('2d'); this.labels = new Billboards(this.lab, 4, 16, MAX); scene.add(this.labels.mesh); this.cells = Array.from({ length: 64 }, (_, i) => i);
    const ec = canvas(768, 256); this.eg = ec.getContext('2d'); this.bub = new Billboards(ec, 3, 2, 24, 12); scene.add(this.bub.mesh); this.redraw();
    this.M = new T.Matrix4(); this.R = new T.Matrix4(); this.c = new T.Color();
  }
  redraw() {
    const g = this.eg; g.clearRect(0, 0, 768, 256); EMOTE_TEXT.forEach((s, i) => { const x = i % 3 * 256, y = (i / 3 | 0) * 128; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 14, y + 10, 228, 82, 40); g.fill(); g.beginPath(); g.moveTo(x + 108, y + 88); g.lineTo(x + 128, y + 122); g.lineTo(x + 146, y + 88); g.fill(); g.fillStyle = '#17434b'; g.font = "50px Jalnan, Pretendard, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + 128, y + 54); }); this.bub.tex.needsUpdate = true;
    for (const a of this.map.values()) this.label(a);
  }
  label(a) { const g = this.lg, x = a.cell % 4 * 256, y = (a.cell / 4 | 0) * 64; g.clearRect(x, y, 256, 64); g.font = '700 32px Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(12,54,62,.9)'; g.strokeText(a.name, x + 128, y + 33, 236); g.fillStyle = a.me ? '#ffe14d' : '#fff'; g.fillText(a.name, x + 128, y + 33, 236); this.labels.tex.needsUpdate = true; }
  add(p, me) {
    let a = this.map.get(p.id); if (!a) { a = { id: p.id, x: p.x, y: p.y, z: p.z, r: p.r, f: p.f | 0, buf: [], walk: 0, sp: 0, sq: 0, vsq: 0, wx: 0, wz: 0, vwx: 0, vwz: 0, pvx: 0, pvz: 0, lean: 0, big: 1, emoteT: 0, froz: 0, gh: 0, cell: this.cells.pop() ?? 63, seed: Math.random() * 10 }; this.map.set(p.id, a); }
    Object.assign(a, { name: p.name, kind: p.kind, hue: p.hue, bot: p.bot, me: !!me, score: p.score || 0, ghost: !!p.ghost, col: new T.Color(COLORS[p.hue]) }); this.label(a); return a;
  }
  remove(id) { const a = this.map.get(id); if (a) { this.cells.push(a.cell); this.map.delete(id); } }
  clear() { for (const id of [...this.map.keys()]) this.remove(id); }
  // 남의 위치는 조금 늦게, 부드럽게 이어 그린다
  interp(t, dt) {
    for (const a of this.map.values()) { if (a.local) continue; const b = a.buf; if (!b.length) continue;
      while (b.length > 2 && b[1].t <= t) b.shift();
      const p = b[0], q = b[1]; if (!q || t <= p.t) { a.tx = p.x; a.ty = p.y; a.tz = p.z; a.tr = p.r; a.f = p.f; }
      else { const k = clamp((t - p.t) / (q.t - p.t)); if (Math.hypot(q.x - p.x, q.z - p.z) > 5 || q.y - p.y > 4) { a.tx = q.x; a.ty = q.y; a.tz = q.z; if (k > .5) { a.x = q.x; a.y = q.y; a.z = q.z; a.lx = a.x; a.lz = a.z; a.ly = a.y; } } else { a.tx = lerp(p.x, q.x, k); a.ty = lerp(p.y, q.y, k); a.tz = lerp(p.z, q.z, k); } a.tr = q.r; a.f = k > .5 ? q.f : p.f; }
      a.x = damp(a.x, a.tx, 22, dt); a.y = damp(a.y, a.ty, 26, dt); a.z = damp(a.z, a.tz, 22, dt); let d = (a.tr - a.r) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; a.r += d * (1 - Math.exp(-14 * dt)); }
  }
  bump(id, k = 6) { const a = this.map.get(id); if (a) a.vsq -= k; }

  update(dt, now, { leader, party, names = true, near = null }) {
    const t = U.time.value, { M, R, c } = this; dt = Math.max(dt, .001); let i = 0, l = 0, ic = 0, sh = 0, cr = 0; const it = { star: 0, flower: 0, fish: 0 };
    this.labels.begin(); this.bub.begin(); this.ring.visible = false;
    for (const a of this.map.values()) { if (i >= MAX) break;
      let vx = (a.x - (a.lx ?? a.x)) / dt, vz = (a.z - (a.lz ?? a.z)) / dt, vy = (a.y - (a.ly ?? a.y)) / dt; a.lx = a.x; a.ly = a.y; a.lz = a.z; const tele = Math.hypot(vx, vz) > 45 || Math.abs(vy) > 60; if (tele) vx = vz = vy = 0;
      const sp = Math.hypot(vx, vz), swim = a.f & F.SWIM, air = a.f & F.AIR, dash = a.f & F.DASH, froz = a.f & F.FROZEN, away = a.f & F.AWAY, dance = party && !swim;
      a.sp = damp(a.sp, sp, 12, dt);
      // 위아래로 찌그러지기 (용수철)
      if (a.wasAir && !air && !swim) a.vsq = -7.5; if (!a.wasAir && air) a.vsq = 5; a.wasAir = air;
      const soft = a.kind === 'cheese' ? 130 : a.kind === 'mochi' ? 170 : 210, rest = air ? clamp(vy * .022, -.12, .3) : 0;
      for (let k = 0; k < 2; k++) { const h = dt / 2; a.vsq += (-(a.sq - rest) * soft - a.vsq * 9.5) * h; a.sq = clamp(a.sq + a.vsq * h, -.48, .5);
        // 머리가 늦게 따라오는 흔들림
        const ax = clamp((vx - a.pvx) / dt, -90, 90), az = clamp((vz - a.pvz) / dt, -90, 90); a.vwx += (-a.wx * 150 - a.vwx * 8 - ax * 1.15) * h; a.vwz += (-a.wz * 150 - a.vwz * 8 - az * 1.15) * h; a.wx = clamp(a.wx + a.vwx * h, -.85, .85); a.wz = clamp(a.wz + a.vwz * h, -.85, .85); }
      a.pvx = damp(a.pvx, vx, 18, dt); a.pvz = damp(a.pvz, vz, 18, dt);
      a.walk += a.sp * dt * 2.1; a.big = damp(a.big, a.f & F.GIANT ? 1.9 : 1, 7, dt); a.gh = damp(a.gh, a.ghost ? 1 : 0, 4, dt); a.froz = damp(a.froz, froz ? 1 : 0, 14, dt); a.lean = damp(a.lean, dash ? 1.25 : a.sp * .03, 14, dt);
      const w = Math.min(1, a.sp / 4), bob = air || swim ? 0 : Math.abs(Math.sin(a.walk)) * .16 * w, idle = Math.sin(t * 2.4 + a.seed) * .025 * (1 - w), hop = dance ? Math.abs(Math.sin(t * 6 + a.seed)) * .6 : 0;
      const B = a.big, sy = 1 + a.sq + idle + (air || swim ? 0 : Math.sin(a.walk * 2) * .05 * w), sx = 1 / Math.sqrt(Math.max(.4, sy));
      let y = a.y + bob + hop; if (swim) y = SEA_Y - .15 + Math.sin(t * 2.4 + a.seed) * .12;
      const roll = (air || swim ? Math.sin(t * 5 + a.seed) * .16 : Math.sin(a.walk) * .16 * w) + (dance ? Math.sin(t * 6 + a.seed) * .16 : 0);
      M.copy(mat(a.x, y, a.z, 1, 1, 1, 0, a.r)).multiply(mat(0, dash ? .2 : 0, 0, sx * B, sy * B, sx * B, a.lean, 0, roll));
      const cs = Math.cos(a.r), sn = Math.sin(a.r), jx = a.wx * cs - a.wz * sn, jz = a.wx * sn + a.wz * cs, [op, gl, item] = LOOK[a.kind] || LOOK.star;
      this.jel.setXYZW(i, jx, jz, lerp(op, .3, a.gh), gl); c.copy(a.col); if (away) c.lerp(new T.Color('#9fb2b6'), .7); if (a.gh > .01) c.lerp(new T.Color('#eafcff'), a.gh * .6);
      this.body.setMatrixAt(i, M); this.body.setColorAt(i, c); this.face.setMatrixAt(i, M);
      if (item) this.items[item].setMatrixAt(it[item]++, R.multiplyMatrices(M, mat(jx * .22, .62 + Math.sin(t * 1.7 + a.seed) * .06, jz * .22 - .08, 1.15, 1.15, 1.15, 0, Math.sin(t * .9 + a.seed) * .8, Math.sin(t * 1.3 + a.seed) * .3)));
      for (const s of [-1, 1]) { const ph = a.walk + (s > 0 ? Math.PI : 0); this.feet.setMatrixAt(l, R.multiplyMatrices(M, mat(s * .3, .04 + (air ? -.05 : Math.max(0, Math.sin(ph)) * .16 * w), .1 + Math.cos(ph) * .24 * w, 1, 1, 1, air ? .5 : 0)));
        const up = air || dance || swim ? 2.5 + Math.sin(t * 20 + s) * .3 : dash ? 2.9 : .62 + Math.sin(t * 2 + a.seed) * .07; this.arms.setMatrixAt(l, R.multiplyMatrices(M, mat(s * .66 + jx * .2, .64, .1 + jz * .2, 1, 1, 1, Math.sin(ph) * .8 * w * (air ? 0 : 1), 0, s * up))); this.feet.setColorAt(l, c); this.arms.setColorAt(l, c); l++; }
      if (a.froz > .03) this.ice.setMatrixAt(ic++, mat(a.x, y + .62 * B, a.z, 1.02 * B * a.froz, 1.02 * B * a.froz, 1.02 * B * a.froz, a.seed, a.seed));
      if (a.id === leader) this.crown.setMatrixAt(cr++, R.multiplyMatrices(M, mat(jx, 1.62 + Math.sin(t * 3) * .05, jz, 1, 1, 1, 0, t * 2)));
      const over = !swim && y > -.4; if (over) { const k = B * .72 * clamp(1 - y * .09, .3, 1); this.shade.setMatrixAt(sh++, mat(a.x, .035, a.z, k, 1, k)); }
      if (a.me && over && !party) { this.ring.visible = true; this.ring.position.set(a.x, .06, a.z); const s = B * (1 + Math.sin(t * 5) * .05); this.ring.scale.set(s, 1, s); }
      const head = y + 1.5 * B * sy + (a.id === leader ? .45 : 0); const close = !near || a.me ? 1 : clamp((7.5 - Math.hypot(a.x - near.x, a.z - near.z)) / 1.5); if (names && close > .02) this.labels.add(a.x + a.wx * .4, head, a.z, a.me ? 2.6 : 2, a.me ? .65 : .5, a.cell, (a.me ? 1 : .8) * close);
      a.emoteT -= dt; if (a.emoteT > 0) { const q = clamp((1.9 - a.emoteT) * 6); this.bub.add(a.x, head + (names ? .6 : .1), a.z, 2.3, 1.15, a.emote, clamp(a.emoteT * 4), q < 1 ? q * 1.15 : 1); }
      i++;
    }
    this.jel.needsUpdate = true;
    for (const [m, n] of [[this.body, i], [this.face, i], [this.feet, l], [this.arms, l], [this.ice, ic], [this.shade, sh], [this.crown, cr], ...Object.keys(it).map(k => [this.items[k], it[k]])]) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.labels.end(); this.bub.end();
  }
}
