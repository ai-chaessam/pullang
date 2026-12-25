// 젤리 발판: 밟으면 꿀렁이고, 틀리면 축 늘어졌다가 떨어진다.
import { T, inst, mat, vinyl, paint, merge, Billboards, canvas, clamp, damp, backOut, drawMath, CHOICE, mtx } from './kit.js';
import { layoutOf, fallTime, tileAt, holesOf, HOLE_OPEN, HOLE_WARN, HEX, SEA_Y, barAngle, barOn, rainDrop, RAIN_FALL, RAIN_GAP, RAIN_R } from '../core/layout.js';
import { F } from '../core/physics.js';
const N = 260, HUB = ['#f4fbf6', '#dff3ea'];
const puck = (r, h) => { const p = [[0, 0], [r * .8, 0], [r * .93, -.05], [r, -.17], [r, -h * .62], [r * .9, -h * .9], [r * .6, -h], [0, -h]]; return new T.LatheGeometry(p.reverse().map(([x, y]) => new T.Vector2(x, y)), 22); };

export const puckGeo = () => { const g = puck(HEX * .9, .62); g.computeVertexNormals(); return g; };
// 돌아가는 막대: 줄무늬 젤리 롤
export function rollBar() {
  const o = new T.Group(), b = new T.Mesh(merge(Array.from({ length: 8 }, (_, i) => paint(new T.CylinderGeometry(.3, .3, 1 / 8, 18, 1), i % 2 ? '#ffffff' : '#ff5b4d', mat((i - 3.5) / 8, 0, 0, 1, 1, 1, 0, 0, Math.PI / 2)))), vinyl({}, .5)), p = new T.Mesh(paint(new T.CapsuleGeometry(.6, .8, 6, 16), '#ffbf1f', mat(0, .5, 0)), vinyl({}, .5));
  b.castShadow = p.castShadow = true; o.bar = b; o.add(b, p); return o;
}

export class Pads {
  constructor(scene) {
    const G = this.g = new T.Group(), g = puckGeo(); scene.add(G);
    const m = vinyl({ roughness: .22, envMapIntensity: .65 }, .42); this.mesh = inst(paint(g, '#ffffff'), m, N, { cast: true, receive: true }); this.mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); G.add(this.mesh);
    this.st = Array.from({ length: N }, () => ({ y: 0, v: 0, w: 0 })); this.c = new T.Color(); this.n2 = 0; this.born = -9; this.t = 0;
    this.cv = canvas(1024, 1024); this.signs = new Billboards(this.cv, 2, 4, 4, 9); G.add(this.signs.mesh);
    this.bars = Array.from({ length: 4 }, () => { const o = rollBar(); o.visible = false; G.add(o); return o; });
    this.drops = inst(paint(new T.SphereGeometry(1, 20, 14), '#8fe3ff'), vinyl({ roughness: .1 }, .9), 12); G.add(this.drops);
    this.dsh = inst(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0d3b45', transparent: true, opacity: .32, depthWrite: false }), 12, { cast: false }); G.add(this.dsh);
    this.gift = inst(merge([paint(new T.SphereGeometry(.46, 18, 9, 0, 6.3, 0, 1.57), '#ffffff'), paint(new T.SphereGeometry(.46, 18, 9, 0, 6.3, 1.57, 1.57), '#ff5b4d'), paint(new T.TorusGeometry(.46, .045, 8, 24).rotateX(Math.PI / 2), '#ffbf1f')]), vinyl({ roughness: .2 }, .6), 12); scene.add(this.gift);
  }
  setChoices(c) {
    const g = this.cv.getContext('2d'); g.clearRect(0, 0, 1024, 1024);
    c?.forEach((s, i) => { const x = i % 2 * 512, y = (i >> 1) * 256; g.fillStyle = 'rgba(8,52,60,.28)'; g.beginPath(); g.roundRect(x + 22, y + 34, 468, 190, 95); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x + 22, y + 20, 468, 190, 95); g.fill(); g.fillStyle = CHOICE[i]; g.beginPath(); g.roundRect(x + 36, y + 34, 440, 162, 81); g.fill(); g.fillStyle = i === 1 ? '#4a2c00' : '#fff'; drawMath(g, s, x + 256, y + 117, 104, 380, 'Jalnan, Pretendard, sans-serif'); }); this.signs.tex.needsUpdate = true;
  }
  update(dt, now, rd, bodies, gifts, fx, cb, me) {
    const L = layoutOf(rd), T0 = L.tiles; this.t += dt; if (L.n !== this.n2) { this.n2 = L.n; this.born = this.t; this.st.forEach(s => s.y = s.v = 0); this.fell = null; }
    const age = this.t - this.born, st = this.st;
    for (const a of bodies) if (!(a.f & (F.SWIM | F.AIR)) && a.y > -.3) { const i = tileAt(L, a.x, a.z); if (i >= 0) st[i].w = Math.max(st[i].w, a.big > 1.4 ? 2 : 1); }
    const holes = rd.gimmick === 'holes' && rd.phase === 'decide' ? holesOf(rd) : null, left = rd.lockAt - now, rev = rd.phase === 'reveal' && now > rd.revealAt; let snd = false;
    T0.forEach((q, i) => {
      const s = st[i], ft = fallTime(i, rd), f = (now - ft) / 1000; let y = 0, sx = 1, sy = 1, rz = 0;
      if (f > 0 && f < 9e6) {                                         // 떨어지는 중
        const sag = Math.min(1, f / .22), d = Math.max(0, f - .16); y = -.35 * sag * sag - d * d * 15; sy = 1 + sag * .25 + Math.min(.9, d * 1.6); sx = 1 / Math.sqrt(sy); rz = (q.h - .5) * d * 1.6; s.y = 0; s.down = true; if (f < dt * 1.5) { snd = true; if (q.h > .55) fx.drip(q.x, -.4, q.z, q.zone < 0 ? HUB[0] : CHOICE[q.zone]); }
        if (y < SEA_Y - 1) sx = sy = 0;
      } else {
        if (s.down) { s.down = false; s.up = this.t + q.d * .035 + q.h * .1; }
        s.v += (-(s.y + s.w * .17) * 230 - s.v * 11) * Math.min(dt, .03); s.y += s.v * Math.min(dt, .03); y = s.y;
        const b = Math.min(clamp((age - Math.hypot(q.x, q.z) * .022) / .45), s.up ? clamp((this.t - s.up) / .4) : 1); if (b < 1) sx = sy = Math.max(.001, backOut(b)); sy *= 1 + s.y * .8; sx *= 1 - s.y * .22;
        const shake = holes?.has(i) && now > rd.decideAt + HOLE_WARN || q.zone < 0 && rd.phase === 'decide' && left < 3000; if (shake) { y += Math.sin(now * .045 + i) * .05; rz = Math.sin(now * .05 + i * 2) * .06; }
        if (rev && q.zone === rd.answer) { const e = (now - rd.revealAt) / 1000 - q.d * .07; if (e > 0) y += Math.sin(Math.min(e * 7, Math.PI * 4)) * .3 * Math.exp(-e * .9); }
      }
      s.w = 0; this.mesh.setMatrixAt(i, mtx(q.x, y, q.z, sx, sy, sx, 0, 0, rz));
      const c = this.c.set(q.zone < 0 ? HUB[i % 2] : CHOICE[q.zone]); if (q.zone >= 0) c.offsetHSL(0, 0, (q.h - .5) * .05 - .02);
      if (rd.gimmick === 'ice' && (rd.phase === 'decide' || rd.phase === 'lock')) c.lerp(new T.Color('#e4faff'), .3); this.mesh.setColorAt(i, c);
    });
    if (snd) cb?.('drop'); this.mesh.count = T0.length; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
    // 보기 말풍선
    this.signs.begin(); if (rd.c && ['decide', 'lock', 'reveal'].includes(rd.phase)) rd.c.forEach((_, i) => { const c = L.centers[i], e = (now - rd.decideAt) / 1000 - i * .08, good = rev && i === rd.answer, bad = rev && i !== rd.answer, d = bad ? (now - rd.revealAt) / 1000 : 0; const p = clamp(e / .35), sz = c.z + (c.z > 1 ? .4 : -1.6), hide = me && Math.abs(me.x - c.x) < 3 && me.z < sz + .6 && me.z > sz - 5.5; this.signs.add(c.x, 2.2 + Math.sin(this.t * 2 + i) * .12 + (good ? Math.abs(Math.sin(this.t * 6)) * .6 : 0) - d * d * 14, sz, 4.2, 2.1, i, bad ? clamp(1.2 - d) : hide ? .3 : .97, p < 1 ? backOut(p) : good ? 1.25 : 1); }); this.signs.end();
    this.bars.forEach((o, k) => { const on = barOn(rd, now) && k < L.n; o.visible = on; if (!on) return; const c = L.centers[k], g = Math.min(1, (now - rd.decideAt - 900) / 400); o.position.set(c.x, .42, c.z); o.rotation.y = -barAngle(rd, now, k); o.bar.scale.set(L.bar * 2 * g, 1, 1); });
    let n = 0; if (rd.gimmick === 'rain' && rd.phase === 'decide') { const i0 = Math.floor((now - rd.decideAt - 1500 - RAIN_FALL) / RAIN_GAP); for (let i = Math.max(0, i0); i < i0 + 8 && n < 12; i++) { const p = rainDrop(rd, i), k = (p.land - now) / RAIN_FALL; if (k > 1 || k < -.12) continue; if (k < 0) { if (this.hit !== i) { this.hit = i; fx.drip(p.x, .3, p.z, '#8fe3ff', 12); cb?.('plop'); } } const h = Math.max(0, k), sq = k < 0 ? .45 : 1.15; this.drops.setMatrixAt(n, mtx(p.x, h * 17 + .8 * sq, p.z, .9 / Math.sqrt(sq), .9 * sq, .9 / Math.sqrt(sq))); const r = RAIN_R * (1.15 - h * .7); this.dsh.setMatrixAt(n++, mtx(p.x, .05, p.z, r, 1, r)); } } else this.hit = -1;
    this.drops.count = this.dsh.count = n; this.drops.visible = this.dsh.visible = n > 0; this.drops.instanceMatrix.needsUpdate = this.dsh.instanceMatrix.needsUpdate = true;
    this.extras(0, gifts);
  }
  extras(dt, gifts) {
    this.t += dt; let q = 0; for (const o of gifts) if (q < 12) this.gift.setMatrixAt(q++, mtx(o.x, .75 + Math.sin(this.t * 3 + o.i) * .14, o.z, 1, 1, 1, .3, this.t * 1.6 + o.i, .2)); this.gift.count = q; this.gift.visible = q > 0; this.gift.instanceMatrix.needsUpdate = true;
  }
}
