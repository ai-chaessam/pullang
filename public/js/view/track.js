// 문 뚫고 달리기의 길: 젤리 발판, 장애물, 늘어나는 젤리 문
import { T, inst, mat, vinyl, paint, merge, Billboards, canvas, clamp, damp, lerp, backOut, CHOICE, mtx } from './kit.js';
import { rollBar } from './pads.js';
import { LEN, W, GATE, PLAZA, WALL, BLOCK, TRAMP, z0, laneOf, laneX, courseOf, floorAt, spinners, spinAngle, blocks, tramps, stretch, opened } from '../core/door.js';
import { F } from '../core/physics.js';
import { SEA_Y } from '../core/layout.js';
const N = 420, TOP = 5.4, RED = '#ef4b3f', WHITE = '#fffaf0', YEL = '#ffc52e', TINT = { none: '#ffc21a', spin: '#ff8a4c', gap: '#55c4ff', slide: '#9ade3a', bounce: '#ffc21a', ice: '#c4efff', wind: '#63d9c4' };

// 젤리 문: push 만큼 뒤로 볼록하게 늘어난다
function membrane(color) {
  const u = { push: { value: 0 }, sx: { value: 1 } }, m = new T.MeshStandardMaterial({ color, roughness: .12, metalness: 0, transparent: true, opacity: .84, envMapIntensity: .9 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = 'uniform float push; uniform float sx;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = normal; { float ax = abs(position.x * 2.), y = (position.y - 1.3) / 4.; float bx = 1. - pow(ax, 2.4), by = max(0., 1. - y * y);
        if (abs(normal.z) > .5) objectNormal = normalize(vec3(-push * 2.4 * pow(ax, 1.4) * 2. * sign(position.x) / sx * by, -push * 2. * y / 4. * bx, 1.) * sign(normal.z)); }`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; { float y = (position.y - 1.3) / 4.; transformed.z -= push * (1. - pow(abs(position.x * 2.), 2.4)) * max(0., 1. - y * y); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rf = pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.); outgoingLight += (diffuseColor.rgb * .5 + .4) * rf * .6; diffuseColor.a = min(1., diffuseColor.a + rf * .3);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'door'; m.u = u; return m;
}

export class Track {
  constructor(scene, cv, puck) {
    const G = this.g = new T.Group(); scene.add(G); G.visible = false; this.t = 0; this.n = 0;
    this.tiles = inst(paint(puck, '#ffffff'), vinyl({ roughness: .22, envMapIntensity: .65 }, .42), N, { cast: false, receive: true }); this.tiles.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); G.add(this.tiles); this.st = Array.from({ length: N }, () => ({ y: 0, v: 0, w: 0 })); this.c = new T.Color(); this.c2 = new T.Color();
    this.spin = [0, 1, 2].map(() => { const o = rollBar(); G.add(o); return o; });
    this.block = inst(paint(new T.RoundedBoxGeometry(BLOCK.hx * 2, BLOCK.h, BLOCK.hu * 2, 5, .55), '#7c5cf0', mat(0, BLOCK.h / 2, 0)), vinyl({ roughness: .18, envMapIntensity: .8 }, .7), 8); G.add(this.block);
    this.tramp = inst(merge([paint(new T.TorusGeometry(TRAMP - .15, .24, 12, 32).rotateX(Math.PI / 2), RED, mat(0, .16, 0)), paint(new T.CylinderGeometry(TRAMP - .2, TRAMP - .2, .12, 32), YEL, mat(0, .14, 0)), paint(new T.CylinderGeometry(.6, .6, .04, 28), WHITE, mat(0, .21, 0))]), vinyl({ roughness: .25 }, .5), 4); G.add(this.tramp); this.ts = [0, 0, 0, 0].map(() => ({ y: 0, v: 0 }));
    // 문틀 두 개(지금 문, 지나온 문)와 칸막이, 전구
    const rb = (w, h, d, r) => new T.RoundedBoxGeometry(w, h, d, 4, r);
    this.arch = [0, 1].map(() => { const o = new T.Group(), beam = new T.Mesh(merge([paint(rb(W * 2 + 3.4, 1.7, 1.7, .7), RED, mat(0, TOP + .8, 0)), paint(rb(W * 2 + 1, .7, .4, .18), WHITE, mat(0, TOP + .85, .82)), ...[-1, 1].map(s => paint(rb(1.9, TOP + 8, 1.9, .8), RED, mat(s * (W + .85), TOP / 2 - 3.4, 0)))]), vinyl({ roughness: .28, envMapIntensity: .9 }, .4)); beam.castShadow = true; o.add(beam);
      const bulbs = inst(new T.SphereGeometry(.2, 12, 9), new T.MeshBasicMaterial({ color: '#fff3b8' }), 16, { cast: false }); for (let i = 0; i < 16; i++) bulbs.setMatrixAt(i, mtx(-W + .5 + i * (W * 2 - 1) / 15, TOP + .85, 1.04)); bulbs.count = 16; o.add(bulbs); G.add(o); return o; });
    this.post = inst(merge([paint(rb(.62, TOP, WALL + .5, .28), WHITE, mat(0, TOP / 2, WALL / 2 - .15)), paint(new T.SphereGeometry(.42, 16, 12), YEL, mat(0, 1.1, WALL + .2))]), vinyl({ roughness: .3 }, .4), 6); G.add(this.post);
    const dg = new T.BoxGeometry(1, TOP + .1, .34, 20, 16, 1).translate(0, TOP / 2, 0); this.doors = CHOICE.map(c => { const m = new T.Mesh(dg, membrane(c)); m.receiveShadow = true; m.renderOrder = 1; G.add(m); return Object.assign(m, { p: 0, v: 0 }); });
    this.signs = new Billboards(cv, 2, 4, 4, 9); G.add(this.signs.mesh);
    // 출발 막대: 줄무늬. 열리면 바닥으로 쏙 내려간다
    const stripe = Array.from({ length: 14 }, (_, i) => paint(new T.CylinderGeometry(.26, .26, W * 2 / 14, 16, 1), i % 2 ? WHITE : RED, mat(-W + (i + .5) * W * 2 / 14, 1.05, 0, 1, 1, 1, 0, 0, Math.PI / 2))), gate = merge([...stripe, ...[-1, 1].map(s => paint(new T.CapsuleGeometry(.5, 1.4, 6, 16), YEL, mat(s * W, .7, 0)))]);
    this.gates = [0, 1].map(() => { const m = new T.Mesh(gate, vinyl({ roughness: .25 }, .5)); m.castShadow = true; G.add(m); return Object.assign(m, { k: 0 }); });
    // 길가의 사탕 기둥
    const pole = merge([...Array.from({ length: 9 }, (_, i) => paint(new T.CylinderGeometry(.55, .55, 1.2, 18, 1), i % 2 ? WHITE : RED, mat(0, SEA_Y + i * 1.2, 0))), paint(new T.SphereGeometry(1.25, 22, 16), '#ffffff', mat(0, SEA_Y + 11.2, 0))]); this.poles = inst(pole, vinyl({ roughness: .25, envMapIntensity: .8 }, .5), 16, { cast: false }); G.add(this.poles);
    // 도착 깃발
    const f = canvas(1024, 160), g = f.getContext('2d'); for (let i = 0; i < 32; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i + j) % 2 ? '#103d45' : '#fff'; g.fillRect(i * 32, j * 32, 32, 32); } g.fillStyle = '#ffc927'; g.beginPath(); g.roundRect(352, 8, 320, 144, 72); g.fill(); g.fillStyle = '#43290a'; g.font = '92px Jalnan, Pretendard, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('도착', 512, 86);
    const tx = new T.CanvasTexture(f); tx.colorSpace = T.SRGBColorSpace; this.goal = new T.Group(); const flag = new T.Mesh(new T.PlaneGeometry(W * 2, 2.5), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide })); flag.position.y = 5; this.goal.add(flag, new T.Mesh(merge([-1, 1].map(s => paint(new T.CapsuleGeometry(.4, 6, 6, 16), YEL, mat(s * W, 3, 0)))), vinyl({}, .5))); G.add(this.goal);
  }
  update(dt, now, rd, bodies, fx, cb, focus, me) {
    const O = z0(rd), n = rd.n2 || 4, L = courseOf(rd), st = this.st, ph = rd.phase, k0 = (rd.n || 1) + ':' + (rd.gimmick || 'none'), wait = ph === 'intro' || ph === 'think', open = opened(rd, now); this.t += dt;
    if (k0 !== this.key) { this.old = this.key && this.n2; this.key = k0; this.n2 = n; this.born = this.t; this.pop = 0; st.forEach(s => s.y = s.v = 0); this.gates[0].k = this.gates[1].k = 0; for (const d of this.doors) d.p = d.v = 0; }
    this.n2 = n; const age = this.t - this.born, sd = Math.min(dt, .03), crowd = [0, 0, 0, 0];
    for (const a of bodies) { const u = O - a.z; if (u > LEN - 2 && u < LEN + 2 && a.y > -1) crowd[laneOf(a.x, n)]++; if (!(a.f & (F.SWIM | F.AIR | F.SPLAT)) && a.y > -.3) { const i = floorAt(rd, a.x, u); if (i >= 0) st[i].w = a.big > 1.4 ? 2 : 1; } }
    const mid = this.c2.set(TINT[rd.gimmick] || TINT.none);
    L.tiles.forEach((q, i) => {
      const s = st[i]; s.v += (-(s.y + s.w * .17) * 230 - s.v * 11) * sd; s.y += s.v * sd; s.w = 0; const b = q.k === 1 ? clamp((age - .15 - (q.u - 10) * .035 - q.h * .15) / .45) : 1, k = b < 1 ? Math.max(.001, backOut(b)) : 1; let y = s.y;
      if (open && q.k === 2 && laneOf(q.x, n) === rd.answer) { const e = (now - rd.revealAt) / 1000 - Math.abs(q.u - LEN) * .03; if (e > 0) y += Math.sin(Math.min(e * 8, Math.PI * 4)) * .25 * Math.exp(-e); }
      this.tiles.setMatrixAt(i, mtx(q.x, y, O - q.u, k * (1 - s.y * .22), k * (1 + s.y * .8), k * (1 - s.y * .22)));
      const c = this.c, yard = q.k === 2 && q.u < LEN; if (yard) c.set(CHOICE[laneOf(q.x, n)]).lerp(new T.Color('#ffffff'), .42); else if (q.k === 1) c.copy(mid).lerp(new T.Color('#ffffff'), q.r % 2 ? 0 : .42); else c.set(q.r % 2 ? '#f4fbf6' : '#d3f0e6'); this.tiles.setColorAt(i, c);
    });
    this.tiles.count = L.tiles.length; this.tiles.instanceMatrix.needsUpdate = this.tiles.instanceColor.needsUpdate = true;
    const grow = clamp((age - .7) / .5), gk = grow < 1 ? Math.max(.001, backOut(grow)) : 1, sp = spinners(rd); this.spin.forEach((o, i) => { const q = sp[i]; o.visible = !!q; if (!q) return; o.position.set(q.x, .42, O - q.u); o.rotation.y = -spinAngle(rd, now, i); o.bar.scale.set(q.L * 2 * gk, 1, 1); });
    let m = 0; for (const q of blocks(rd, now)) { const w = Math.sin(this.t * 9 + m) * .04; this.block.setMatrixAt(m++, mtx(q.x, 0, O - q.u, gk * (1 + w), gk * (1 - w), gk * (1 + w))); } this.block.count = m; this.block.visible = m > 0; this.block.instanceMatrix.needsUpdate = true;
    m = 0; for (const q of tramps(rd)) { const s = this.ts[m]; for (const a of bodies) if (a.f & F.AIR && a.y < 1.5 && Math.hypot(a.x - q.x, O - a.z - q.u) < TRAMP + .3) s.v = Math.max(s.v, 5); s.v += (-s.y * 260 - s.v * 9) * sd; s.y += s.v * sd; this.tramp.setMatrixAt(m++, mtx(q.x, .02, O - q.u, gk, gk * (1 + s.y * 2.2), gk)); } this.tramp.count = m; this.tramp.visible = m > 0; this.tramp.instanceMatrix.needsUpdate = true;
    // 문
    if (open && this.pop !== rd.n) { this.pop = rd.n; if (now - rd.revealAt < 1500) { const x = laneX(rd.answer, n), hw = W / n; for (let i = 0; i < 26; i++) fx.drip(x + (Math.random() - .5) * hw * 1.7, .5 + Math.random() * (TOP - 1), O - LEN - 1, CHOICE[rd.answer], 3); fx.confetti(x, 2.5, O - LEN - 1.5, 80, 10); fx.ring(x, .12, O - LEN - 1, hw * 2.2, .7, CHOICE[rd.answer]); } this.doors.forEach((d, i) => { if (i !== rd.answer) d.v = -4; }); }
    this.arch[0].position.z = O - LEN; this.arch[1].position.z = O; const past = me && me.z < O - LEN - .4 && me.splat <= 0; this.arch[0].visible = !past;      // 지나온 문틀은 앞을 가리지 않게 치운다
    this.sink = (rd.n || 1) > 1 && !me ? clamp((age - .2) / .9) : 1; this.arch[1].visible = this.sink < 1; this.arch[1].position.y = -this.sink * this.sink * 17; m = 0; const put = (z, n) => { for (let i = 1; i < n; i++) this.post.setMatrixAt(m++, mtx(-W + i * 2 * W / n, 0, z)); }; if (!past) put(O - LEN, n); this.post.count = m; this.post.instanceMatrix.needsUpdate = true;
    const want = stretch(rd, now); this.doors.forEach((d, i) => {
      d.visible = i < n && !past && !(open && i === rd.answer); if (!d.visible) return; const lock = ph === 'lock', aim = lock ? want + (crowd[i] ? .35 : -.5) + Math.sin(now * .03 + i) * .07 * want : crowd[i] && ph === 'decide' ? .42 : .04; d.v += ((aim - d.p) * 170 - d.v * 8) * sd; d.p += d.v * sd; d.material.u.push.value = d.p;
      const w = 2 * W / n - .55; d.material.u.sx.value = w; d.scale.set(w, 1, 1); d.position.set(laneX(i, n), 0, O - LEN);
    });
    this.signs.begin(); if (rd.c && !past && ['decide', 'lock', 'reveal'].includes(ph)) rd.c.forEach((_, i) => { const e = (now - rd.decideAt) / 1000 - i * .08, p = clamp(e / .35), good = open && i === rd.answer, bad = open && !good, z = O - LEN + 1.2, d = Math.hypot(z - focus.z, focus.y), keep = 1 / (1 + .75 * (clamp(d / 17, .7, 2.6) - 1)), w = Math.min(5.4, 2 * W / n - .15); this.signs.add(laneX(i, n), TOP - .35 + (good ? Math.abs(Math.sin(this.t * 6)) * .5 : 0), z, w, w / 2, i, bad ? .35 : good ? clamp((focus.z - z - 5) / 4) : 1, (p < 1 ? backOut(p) : good ? 1.12 : 1) * keep); }); this.signs.end();
    // 출발 막대
    const last = rd.n && rd.n === rd.total; [[GATE, wait], [LEN + GATE, !last]].forEach(([u, shut], i) => { const g = this.gates[i]; g.k = damp(g.k, shut ? 0 : 1, 7, dt); g.position.set(0, -g.k * 2.6, O - u); g.visible = g.k < .97; });
    this.goal.visible = !!last; this.goal.position.z = O - LEN - 6; m = 0; const p0 = Math.ceil((focus.z + 8) / (LEN / 3)); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) this.poles.setMatrixAt(m++, mtx(s * 13.5, 0, (p0 - i) * LEN / 3)); this.poles.count = m; this.poles.instanceMatrix.needsUpdate = true;
  }
}
