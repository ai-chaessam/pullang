// 마지막 한 마리의 화면: 3단 젤리 케이크, 과자 막대, 떨어지는 딸기. 모양은 블렌더에서 만든 models/cake.glb
import { T, inst, mat, toy, colored, loadShapes, clamp, damp, backOut, mtx } from './kit.js';
import { CAKES, cakeOf, Y, goneAt, whole, pieceAt, tierOf, barTurn, barOn, berry, DROPS, BERRY_FALL, BERRY_R, GROW, LAST, FLY, reach } from '../core/cake.js';
import { SEA_Y } from '../core/layout.js';
import { F } from '../core/physics.js';
const TINT = ['#ff4f5e', '#ffb224', '#35a9f2'], BURN = new T.Color('#4a1438'), GOLD = new T.Color('#ffe14a'), MAX = Math.max(...CAKES.map(c => Math.max(...c.tiers.map(t => t.to - t.from))));
// 볼풀에 떠 있는 간식: [모양, x, z, 크기, 기울기]
const SNACK = [['donut', -17, -8, 1.9, .5], ['donut', 15.5, 9.5, 1.7, -.45], ['donut', 7, -15, 1.5, .7], ['cream', 17.5, -7, 2, .16], ['cream', -15.5, 9, 1.9, -.14], ['cream', -7.5, -15.5, 1.6, .12]];

export class Cake {
  constructor(scene) { this.g = new T.Group(); this.g.visible = false; scene.add(this.g); this.t = 0; this.st = Array.from({ length: Math.max(...CAKES.map(c => c.tiles.length)) }, () => ({ y: 0, v: 0, w: 0, up: 0, gone: false })); this.M = new T.Matrix4(); this.c = new T.Color(); this.fade = [1, 1, 1]; this.deep = [0, 0, 0]; this.dim = 0; this.bars = [1, 1, 1]; this.th = 0; }
  // 이 맵을 처음 열 때만 모형을 받아 온다
  load(url = 'models/cake.glb') {
    return this.wait ??= loadShapes(url).then(S => {
      const add = (g, m, n, o) => { const i = colored(g.clone(), m, n, o); this.g.add(i); return i; }, tm = this.tm = toy({ roughness: .3, envMapIntensity: .75 }); this.sm = toy({ roughness: .3, envMapIntensity: .75 });
      this.tier = TINT.map(() => { const m = toy({ roughness: .16, envMapIntensity: .95 }); return { m, tile: add(S.tile, m, MAX, { receive: true }), sprinkle: add(S.sprinkle, m, MAX, { cast: false, receive: true }), star: add(S.star, m, MAX, { cast: false, receive: true }) }; });
      this.pm = toy({ roughness: .22, envMapIntensity: .85 }); this.pole = add(S.pole, this.pm, 1, { receive: true }); this.topper = add(S.topper, this.pm, 1, { receive: true }); this.pole.setMatrixAt(0, mtx());
      this.wafer = add(S.wafer, tm, 3); this.berry = add(S.berry, tm, 70); this.snack = Object.fromEntries(['donut', 'cream'].map(k => [k, add(S[k], this.sm, 3, { cast: false, receive: true })]));
      this.mark = inst(new T.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#5a0f1c', transparent: true, opacity: .42, depthWrite: false }), 90, { cast: false }); this.g.add(this.mark);
      // 딸기가 떨어질 자리의 동그라미, 내가 겨눈 친구의 과녁, 내 딸기가 떠 있는 자리의 빛기둥
      const flat = (g, o) => { const i = inst(g.rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, ...o }), 70, { cast: false }); i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(210).fill(1), 3); i.renderOrder = 4; this.g.add(i); return i; };
      this.hoop = flat(new T.RingGeometry(.86, 1, 40), {}); const tri = (r0, r1, w) => { const l = []; for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2, p = (r, w) => [Math.cos(a + w) * r, Math.sin(a + w) * r, 0]; l.push(...p(r1, -w), ...p(r1, w), ...p(r0, 0)); } return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(l), 3)); }; this.sight = new T.Mesh(tri(.56, 1.08, .2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide })); this.rim = new T.Mesh(tri(.4, 1.16, .27), new T.MeshBasicMaterial({ color: '#12303a', transparent: true, opacity: .75, depthWrite: false, depthTest: false, side: T.DoubleSide })); this.sight.renderOrder = 10; this.rim.renderOrder = 9; this.spin = 0;
      for (const m of [this.sight, this.rim]) { m.frustumCulled = m.visible = false; m.onBeforeRender = (r, s, cam) => { m.quaternion.copy(cam.quaternion); m.rotateZ(this.spin); m.updateMatrixWorld(); }; this.g.add(m); }
      this.beam = new T.Mesh(new T.CylinderGeometry(.62, .8, 4.4, 24, 1, true).translate(0, 2.2, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying float h; void main(){ h = position.y / 4.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float h; void main(){ gl_FragColor = vec4(1., .72, .08, (1. - h) * (1. - h) * .7); }' })); this.beam.visible = false; this.g.add(this.beam); this.ready = true;
    });
  }
  leave(world) { this.dim = 0; world.balls.material.color.setScalar(1); }
  // 말랑이 발밑의 높이 (그림자와 내 동그라미 자리)
  floor(rd, now, x, z, y) { for (let k = 0; k < 3; k++) if (y > Y[k] - .5 && whole(pieceAt(rd, k, x, z), rd, now)) return [Y[k], 0]; return [SEA_Y - 2, 0]; }
  update(dt, now, rd, bodies, fx, cb, me, world, star, lob) {
    this.t += dt; if (!this.ready) { this.load(); return; }
    const C = cakeOf(rd), t = this.t, c = this.c, st = this.st, M = this.M, live = rd.phase === 'run' || rd.phase === 'rest'; if (C !== this.C) { this.C = C; st.forEach(s => { s.gone = true; s.up = 0; s.y = s.v = 0; }); }
    for (const a of bodies) if (!(a.f & (F.SWIM | F.AIR))) { const k = tierOf(a.y); if (k < 3 && Math.abs(a.y - Y[k]) < .3) { const i = pieceAt(rd, k, a.x, a.z); if (i >= 0) st[i].w = 1; } }
    const on = rd.phase === 'run' && me && !me.swim, dim = this.dim = damp(this.dim, on ? 1 : 0, 6, dt); world.balls.material.color.setScalar(1 - dim * .8); this.sm.color.setScalar(1 - dim * .84); this.sm.envMapIntensity = .75 * (1 - dim * .8);      // 내가 놀 때는 알록달록한 볼풀이 어둑해져서 디딜 조각만 눈에 띈다
    const mine = star && !(star.f & F.SWIM) ? tierOf(star.y) : me && !me.swim && live ? tierOf(me.y) : me && rd.phase === 'run' && lob?.aim ? lob.aim.k : 0; let snd = 0;
    this.tier.forEach((L, k) => {
      // 내 머리 위의 단은 비쳐 보이게
      const f = this.fade[k] = damp(this.fade[k], k < mine ? .1 : 1, 9, dt), thin = f < .97; L.m.opacity = f; if (L.m.transparent !== thin) { L.m.transparent = thin; L.m.depthWrite = !thin; L.m.needsUpdate = true; } L.tile.castShadow = !thin;
      // 내가 선 단만 환하고, 아래 단은 어둑하다. 밝은 데는 디딜 곳, 어두운 데는 구멍
      const dk = this.deep[k] = damp(this.deep[k], on && k > mine ? 1 : 0, 10, dt); L.m.color.setScalar(1 - dk * .77); L.m.envMapIntensity = .95 * (1 - dk * .75);
      let n = 0, a = 0, b = 0; const T0 = C.tiers[k];
      for (let i = T0.from; i < T0.to; i++) {
        const q = C.tiles[i], s = st[i], g = goneAt(i, rd, now), e = (now - g) / 1000, fix = live && rd.fix?.[i]; let y = 0, sx = 1, sy = 1, hot = 0, rz = 0;
        if (fix !== s.fix) { s.fix = fix; if (fix) { s.gone = false; s.up = t; } }
        if (e >= 0) {                                   // 녹아 사라지는 중
          if (!s.gone) { s.gone = true; if (e < .3) { snd++; if (thin || q.h > .35) fx.drip(q.x, Y[k] - .3, q.z, TINT[k], 2); } }
          const u = e / .42; if (u >= 1) { s.w = 0; const w = (e * 1000 - GROW + 900) / 900; if (w > 0 && g + GROW <= rd.runAt + LAST && rd.phase === 'run') { const z = .12 + clamp(w) * .3; L.tile.setMatrixAt(n, mtx(q.x, Y[k] - .3 + z * .2, q.z, z, z, z)); L.tile.setColorAt(n++, c.set(TINT[k]).multiplyScalar(1.15)); } continue; }       // 다시 자라날 자리에는 작은 젤리가 먼저 돋는다
          y = -.16 - u * u * 1.9; sy = 1 + u * .9; sx = (1 - u * u) * .9; hot = 1; s.y = s.v = 0;
        } else {
          if (s.gone) { s.gone = false; s.up = rd.phase === 'run' && now > rd.runAt + 1500 ? t - .1 : t + q.d * .035 + (2 - k) * .12 + q.h * .1; s.y = s.v = 0; }
          s.v += (-(s.y + s.w * .15) * 230 - s.v * 11) * Math.min(dt, .03); s.y += s.v * Math.min(dt, .03); y = s.y;
          hot = clamp(1 + e / .95); if (hot > 0) { y -= hot * hot * .15; sx = 1 - hot * .12; rz = Math.sin(now * .04 + i) * .05 * hot; }      // 곧 녹을 조각은 까맣게 타들어 가며 떨린다
          const p = clamp((t - s.up) / .38); if (p < 1) { const o = Math.max(.001, backOut(p)); sx *= o; sy *= o; } sy *= 1 + s.y * .8; sx *= 1 - s.y * .2;
        }
        s.w = 0; const m = mat(q.x, Y[k] + y, q.z, sx, sy, sx, rz, 0, rz); L.tile.setMatrixAt(n, m);
        c.set(TINT[k]).offsetHSL((q.h - .5) * .025, 0, (q.h - .5) * .09); if (rd.gimmick === 'ice' && live) c.lerp(new T.Color('#fff0c9'), .3); if (fix) c.lerp(GOLD, .85); if (hot > 0) c.lerp(BURN, Math.min(1, hot * 1.15) * .9); L.tile.setColorAt(n++, c);
        if (q.h < .42) { M.copy(m).multiply(mtx(0, 0, 0, 1, 1, 1, 0, q.h * 40)); if (q.h < .3) L.sprinkle.setMatrixAt(a++, M); else L.star.setMatrixAt(b++, M); }
      }
      L.tile.count = n; L.sprinkle.count = a; L.star.count = b; for (const o of [L.tile, L.sprinkle, L.star]) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = true; } L.tile.instanceColor.needsUpdate = true;
    });
    if (snd) cb?.('drop');
    // 기둥과 꼭대기의 딸기. 내가 그 뒤에 있으면 비쳐 보인다
    const low = on && me.y < Y[0] - 1.2, hide = me && !me.swim && me.z < 1.2 && Math.abs(me.x) < 3.6, o = this.pf = damp(this.pf ?? 1, low ? .06 : hide ? .2 : 1, 9, dt); this.pm.opacity = o; const thin = o < .97; if (this.pm.transparent !== thin) { this.pm.transparent = thin; this.pm.depthWrite = !thin; this.pm.needsUpdate = true; }
    const sq = Math.sin(t * 2.2) * .025, by = Y[0] + 3.5; this.topper.setMatrixAt(0, mtx(0, by * (1 - 1 - sq), 0, 1 - sq * .5, 1 + sq, 1 - sq * .5, 0, Math.sin(t * .6) * .35)); this.pole.count = this.topper.count = 1; this.topper.instanceMatrix.needsUpdate = true;
    // 과자 막대
    const bar = barOn(rd, now), grow = bar ? clamp((now - rd.runAt - 900) / 400) : 0; for (let k = 0; k < 3; k++) { const w = this.bars[k] = damp(this.bars[k], on && k !== mine ? 0 : 1, 14, dt), h = Math.max(.001, w); this.wafer.setMatrixAt(k, mtx(0, Y[k] + .42, 0, C.tiers[k].R * grow * w || .001, h, h, 0, -barTurn(rd, now, k))); }      // 놀 때는 내가 선 단의 막대만
    this.wafer.count = 3; this.wafer.visible = bar; this.wafer.instanceMatrix.needsUpdate = true;
    // 친구들이 던진 딸기: 볼풀에서 날아올라 떨어질 자리의 동그라미로 들어간다
    let n = 0, m = 0, h = 0; if (rd.phase === 'run') for (const o of rd.toss || []) {
      const u = 1 - (o.at - now) / FLY, y1 = Y[o.k], s = o.big ? 1.02 : .74; if (u < 0) continue; if (u >= 1) { if (!o.fell) { o.fell = true; const l = me ? Math.max(.15, 1 - Math.hypot(me.x - o.x, me.z - o.z) * .07) : .5; fx.drip(o.x, y1 + .2, o.z, '#ff3b46', 9); fx.puff(o.x, y1, o.z, 6, '#ffd0d4', 3.5); fx.ring(o.x, y1 + .1, o.z, reach(o.big) * 1.25, .35, '#ff9aa2'); cb?.('plop', l); } continue; }
      if (n < 62) this.berry.setMatrixAt(n++, mtx(o.fx + (o.x - o.fx) * u, SEA_Y + 1.6 + (y1 + .4 - SEA_Y - 1.6) * u + Math.sin(u * Math.PI) * 5.4, o.fz + (o.z - o.fz) * u, s, s, s, u * 9 + o.i, o.i)); const r = reach(o.big), hot = me && !me.swim && Math.hypot(me.x - o.x, me.z - o.z) < r + .6 && tierOf(me.y) === o.k; if (m < 60) this.mark.setMatrixAt(m++, mtx(o.x, y1 + .05, o.z, r * u, 1, r * u)); if (h < 60) { this.hoop.setMatrixAt(h, mtx(o.x, y1 + .07, o.z, r, 1, r)); this.hoop.setColorAt(h++, c.set(hot && Math.sin(t * 40) > 0 ? '#ffffff' : '#ff2f3e')); }
    }
    // 방금 되살아났거나 맞은 말랑이는 잠깐 황금 동그라미가 지켜 준다
    if (rd.phase === 'run') for (const a of bodies) if (a.safe > now && !(a.f & F.SWIM) && h < 66) { const r = 1.05 + Math.sin(t * 9) * .08; this.hoop.setMatrixAt(h, mtx(a.x, a.y + .08, a.z, r, 1, r)); this.hoop.setColorAt(h++, c.copy(GOLD)); }
    // 볼풀에 있는 나: 떠오른 딸기, 머리 위에 든 딸기, 겨눈 과녁
    const pool = rd.phase === 'run' && me?.swim && lob, gem = pool && lob.gem; this.beam.visible = !!gem; if (gem) { const p = clamp((now - gem.at) / 300), y = SEA_Y + .5 + Math.sin(t * 3) * .14; this.beam.position.set(gem.x, SEA_Y, gem.z); this.berry.setMatrixAt(n++, mtx(gem.x, y, gem.z, 1.05 * p || .001, 1.05 * p || .001, 1.05 * p || .001, .2, t * 1.6)); const r = 1.5 + Math.sin(t * 6) * .12; this.hoop.setMatrixAt(h, mtx(gem.x, SEA_Y + .75, gem.z, r, 1, r)); this.hoop.setColorAt(h++, c.copy(GOLD)); } else if (pool && lob.has) this.berry.setMatrixAt(n++, mtx(me.x, me.y + 2.35 + Math.sin(t * 5) * .06, me.z, .95, .95, .95, 0, t * 2));
    const q = pool && lob.aim, lock = q && lob.has; this.sight.visible = this.rim.visible = !!q; if (q) { const y = q.y + .75, r = lock ? 1.75 + Math.sin(t * 9) * .16 : 1.9, S = this.sight, fast = this.sid === q.id ? 16 : 9; this.sid = q.id; S.position.set(damp(S.position.x, q.x, fast, dt), damp(S.position.y, y, fast, dt), damp(S.position.z, q.z, fast, dt)); S.scale.setScalar(r); this.rim.position.copy(S.position); this.rim.scale.setScalar(r); this.spin = t * (lock ? 1.6 : .5); S.material.color.set(lock ? '#ffe14a' : '#ffffff'); S.material.opacity = lock ? 1 : .8; }
    this.hoop.count = h; this.hoop.visible = h > 0; if (h) this.hoop.instanceMatrix.needsUpdate = this.hoop.instanceColor.needsUpdate = true;
    // 하늘에서 떨어지는 딸기: 세 단을 뚫고 볼풀까지
    const n0 = n; if (rd.gimmick === 'berry' && live) for (let i = 0; i < DROPS && n - n0 < 6; i++) {
      const p = berry(rd, i), at = rd.runAt + p.land, h = (at - now) / BERRY_FALL; if (h > 1 || now > at + 620 || at > rd.runEnd + 300) continue;
      const y = h > 0 ? Y[0] + .9 + h * h * 17 : Y[0] + .9 - (now - at) / 190 * 4; if (h <= 0 && this.hit !== i + rd.runAt) { this.hit = i + rd.runAt; fx.puff(p.x, Y[0], p.z, 12, '#ffffff', 5); fx.drip(p.x, Y[0], p.z, '#ff3b46', 10); fx.ring(p.x, Y[0] + .1, p.z, 3, .5, '#fff'); cb?.('plop'); if (me && Math.hypot(me.x - p.x, me.z - p.z) < 7) cb?.('hit'); } if (h <= 0 && now > at + 560 && this.sunk !== i) { this.sunk = i; fx.splash(p.x, p.z, 1.3); }
      this.berry.setMatrixAt(n++, mtx(p.x, y, p.z, 1.45, h > 0 ? 1.55 : 1.8, 1.45, 0, i * 2 + t)); if (h > 0) for (let k = 0; k < 3; k++) if (this.fade[k] > .6 && m < 88 && whole(pieceAt(rd, k, p.x, p.z), rd, now)) { const r = BERRY_R * (1.05 - h * .55); this.mark.setMatrixAt(m++, mtx(p.x, Y[k] + .05, p.z, r, 1, r)); }
    }
    this.berry.count = n; this.mark.count = m; this.berry.visible = n > 0; this.mark.visible = m > 0; this.berry.instanceMatrix.needsUpdate = this.mark.instanceMatrix.needsUpdate = true;
    const cnt = { donut: 0, cream: 0 }; SNACK.forEach(([k, x, z, s, r], i) => { const b = Math.sin(t * 1.1 + i * 2); this.snack[k].setMatrixAt(cnt[k]++, mtx(x, SEA_Y + (k === 'donut' ? .5 : .1) + b * .16, z, s, s, s, r + b * .05, i * 1.7 + Math.sin(t * .3 + i) * .2, r * .6 - b * .05)); }); for (const k in cnt) { this.snack[k].count = cnt[k]; this.snack[k].instanceMatrix.needsUpdate = true; }
  }
}
