import { T, U, paint, mat, merge, ballLo, vinyl, inst, clamp, mtx, lean } from './kit.js';
import { SEA_Y } from '../core/layout.js';
import { ballPos } from '../core/game.js';
const N = 700, CON = ['#ff5470', '#ffd23f', '#35b2ff', '#7ccf45', '#a56cf2', '#ffffff'].map(c => new T.Color(c)), rnd = (a, b) => a + Math.random() * (b - a);
export class Fx {
  constructor(scene, pit) {
    this.pit = pit;
    this.p = Array.from({ length: N }, () => ({ life: 0 })); this.i = 0;
    this.mesh = inst(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: .12 }), N, { cast: false }); this.mesh.instanceColor = lean(this.mesh, new T.InstancedBufferAttribute(new Float32Array(N * 3), 3)); scene.add(this.mesh);
    this.rings = Array.from({ length: 14 }, () => { const m = new T.Mesh(new T.RingGeometry(.82, 1, 36).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); m.visible = false; scene.add(m); return { m, t: 9 }; }); this.ri = 0;
    this.balls = inst(paint(ballLo, '#ffffff'), vinyl({ roughness: .8 }, .2), 24); scene.add(this.balls); this.streak = inst(new T.BoxGeometry(1, .035, .035), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .55 }), 40, { cast: false }); scene.add(this.streak); this.st = Array.from({ length: 40 }, () => [rnd(-20, 20), rnd(.4, 6), rnd(-9, 9), rnd(1, 3.5)]);
    this.m = new T.Matrix4();
  }
  one(x, y, z, vx, vy, vz, s, life, col, o = {}) { const p = this.p[this.i = (this.i + 1) % N]; Object.assign(p, { x, y, z, vx, vy, vz, s, life, max: life, col, g: 14, flat: 1, drag: 0, sea: false, rot: Math.random() * 6 }, o); }
  splash(x, z, k = 1) { this.pit?.poke(x, z, k); for (let i = 0; i < 7 * k; i++) { const a = rnd(0, 6.28), v = rnd(1.5, 5); this.one(x, SEA_Y + .4, z, Math.cos(a) * v, rnd(6, 11), Math.sin(a) * v, rnd(.3, .5), rnd(.8, 1.3), CON[Math.random() * 6 | 0], { g: 20 }); } }
  drip(x, y, z, col, n = 3) { const c = new T.Color(col); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.one(x + rnd(-.5, .5), y, z + rnd(-.5, .5), Math.cos(a) * rnd(.4, 2.4), rnd(1, 5), Math.sin(a) * rnd(.4, 2.4), rnd(.1, .24), rnd(.6, 1), c, { g: 17 }); } }
  puff(x, y, z, n = 8, col = '#ffffff', v = 2.6) { const c = new T.Color(col); for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.one(x, y + .1, z, Math.cos(a) * rnd(.5, v), rnd(.6, 2.2), Math.sin(a) * rnd(.5, v), rnd(.1, .24), rnd(.3, .65), c, { g: 2, drag: 3 }); } }
  confetti(x, y, z, n = 60, v = 9) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28); this.one(x, y, z, Math.cos(a) * rnd(1, v * .6), rnd(v * .6, v * 1.35), Math.sin(a) * rnd(1, v * .5), rnd(.09, .17), rnd(1.6, 3), CON[Math.random() * 6 | 0], { g: 7, drag: 1.1, flat: .22 }); } }
  ring(x, y, z, size, life, col = '#ffffff') { const r = this.rings[this.ri = (this.ri + 1) % this.rings.length]; Object.assign(r, { t: 0, life, size }); r.m.position.set(x, y, z); r.m.quaternion.identity(); if (this.bend) { const W = this.bend.bend(x, z); r.m.position.y += .06; r.m.position.applyMatrix4(W); r.m.quaternion.setFromRotationMatrix(W); } r.m.material.color.set(col); r.m.visible = true; }
  update(dt, now, balls, wind, z = 0) {
    this.streak.position.z = z;
    let n = 0; for (const p of this.p) { if (p.life <= 0) continue; p.life -= dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < (this.bend ? -.05 : SEA_Y - .6)) p.life = 0; p.rot += dt * 7; const s = p.s * clamp(p.life / p.max * 2.4); const v = this.bend ? this.bend.on3(p.x, p.y, p.z) : p; this.mesh.setMatrixAt(n, mtx(v.x, v.y, v.z, s, s * p.flat, s, p.rot, p.rot * .7)); this.mesh.setColorAt(n, p.col); n++; }
    this.mesh.count = n; this.mesh.visible = n > 0; if (n) this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
    for (const r of this.rings) if (r.m.visible) { r.t += dt; const k = r.t / r.life; if (k >= 1) { r.m.visible = false; continue; } const s = r.size * (1 - (1 - k) ** 3); r.m.scale.set(s, 1, s); r.m.material.opacity = (1 - k) * .85; }
    let b = 0; for (const q of balls) { const [x, y, z] = ballPos(q, now); if (b < 24) this.balls.setMatrixAt(b++, mtx(x, y, z, .3)); } this.balls.count = b; this.balls.instanceMatrix.needsUpdate = true;
    this.streak.visible = Math.abs(wind) > .12; if (this.streak.visible) { this.streak.material.opacity = Math.min(.6, Math.abs(wind) * .7); this.st.forEach((s, i) => { s[0] += wind * dt * 26; if (s[0] > 22) s[0] = -22; if (s[0] < -22) s[0] = 22; this.streak.setMatrixAt(i, mtx(s[0], s[1], s[2], s[3], 1, 1)); }); this.streak.count = 40; this.streak.instanceMatrix.needsUpdate = true; }
  }
}
