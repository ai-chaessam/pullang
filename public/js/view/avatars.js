import { T, U, paint, mat, merge, ball, ballLo, vinyl, inst, Billboards, canvas, clamp, lerp, damp } from './kit.js';
import { F } from '../core/physics.js';
import { KINDS } from '../core/game.js';
import { SEA_Y } from '../core/layout.js';

export const COLORS = ['#ff6257', '#ff9a3d', '#ffcf33', '#7ccf45', '#1fbf9c', '#35b2ff', '#5a78f5', '#a56cf2', '#ff74b8', '#c08a5a'];
const W = '#ffffff', K = '#1d1b2c', PK = '#ff9fae', OR = '#ff9a2e', CR = '#fff6e6';
const prof = [[0, 0], [.33, .015], [.52, .13], [.61, .38], [.6, .66], [.52, .95], [.4, 1.18], [.23, 1.36], [0, 1.43]].map(p => new T.Vector3(p[0], p[1], 0));
const curve = new T.CatmullRomCurve3(prof).getPoints(20).map(p => new T.Vector2(Math.max(0, p.x), p.y));
const cone = new T.ConeGeometry(1, 1, 14), cap = new T.CapsuleGeometry(1, 2, 5, 12);
const pair = f => [-1, 1].flatMap(f);

// 동물마다 [몸 색으로 칠할 부분, 제 색을 지키는 부분]
function parts(kind) {
  const A = [paint(new T.LatheGeometry(curve, 24), W)], B = [paint(ball, CR, mat(0, .47, .165, .43, .4, .47)), ...pair(s => [paint(ball, PK, mat(s * .31, .87, .4, .085, .055, .06, 0, s * .6))])];
  const muzzle = (y = .85, r = .17) => B.push(paint(ball, CR, mat(0, y, .47, r, r * .74, .13)), paint(ball, K, mat(0, y + .065, .59, .05, .036, .032)));
  if (kind === 'penguin') { B.push(paint(cone, OR, mat(0, .87, .62, .12, .24, .08, Math.PI / 2)), paint(ball, CR, mat(-.16, 1.0, .3, .2, .2, .2)), paint(ball, CR, mat(.16, 1.0, .3, .2, .2, .2))); A.push(paint(cone, W, mat(0, 1.5, -.02, .07, .25, .07, -.4))); }
  if (kind === 'bear') { A.push(...pair(s => [paint(ball, W, mat(s * .33, 1.29, 0, .17, .17, .11))])); B.push(...pair(s => [paint(ball, CR, mat(s * .33, 1.29, .07, .1, .1, .06))])); muzzle(); }
  if (kind === 'rabbit') { A.push(...pair(s => [paint(cap, W, mat(s * .2, 1.68, -.03, .115, .17, .08, -.12, 0, -s * .16))]), paint(ball, W, mat(0, .3, -.62, .17))); B.push(...pair(s => [paint(cap, PK, mat(s * .2, 1.68, .035, .06, .13, .04, -.12, 0, -s * .16))]), paint(ball, PK, mat(0, .92, .56, .05, .036, .03)), paint(new T.BoxGeometry(.1, .09, .03), W, mat(0, .8, .565))); }
  if (kind === 'cat') { A.push(...pair(s => [paint(cone, W, mat(s * .3, 1.34, 0, .17, .34, .1, 0, 0, -s * .3))]), paint(new T.TorusGeometry(.3, .065, 8, 14, 3.6), W, mat(.1, .42, -.72, 1, 1, 1, 0, 1.5))); B.push(...pair(s => [paint(cone, PK, mat(s * .295, 1.33, .055, .095, .21, .06, 0, 0, -s * .3)), ...[-.06, .04].map(d => paint(new T.BoxGeometry(.26, .014, .014), K, mat(s * .42, .84 + d, .46, 1, 1, 1, 0, s * .7, s * d * 3)))]), paint(ball, PK, mat(0, .91, .555, .045, .034, .03))); }
  if (kind === 'chick') { A.push(...[-1, 0, 1].map(s => paint(cap, W, mat(s * .07, 1.5, 0, .045, .07, .045, 0, 0, -s * .6)))); B.push(paint(cone, OR, mat(0, .89, .6, .1, .2, .085, Math.PI / 2 + .12)), paint(cone, '#f07f1c', mat(0, .83, .57, .075, .14, .05, Math.PI / 2 + .3))); }
  if (kind === 'frog') { A.push(...pair(s => [paint(ball, W, mat(s * .26, 1.33, .1, .2))])); B.push(...pair(s => [paint(ball, W, mat(s * .265, 1.35, .19, .145)), paint(ball, K, mat(s * .26, 1.36, .285, .075, .09, .05)), paint(ball, W, mat(s * .26 + .03, 1.4, .325, .024))]), paint(new T.TorusGeometry(.2, .02, 6, 18, Math.PI), K, mat(0, .98, .5, 1, .55, 1, .25, 0, Math.PI))); }
  if (kind === 'puppy') { B.push(...pair(s => [paint(ball, '#7a4a30', mat(s * .47, 1.05, .02, .11, .3, .17, 0, 0, s * .28))]), paint(ball, '#ff6b7d', mat(0, .74, .56, .055, .075, .03))); muzzle(.86, .19); A.push(paint(cap, W, mat(0, .42, -.7, .06, .12, .06, -.8))); }
  if (kind === 'dino') { B.push(...[0, 1, 2, 3].map(i => paint(cone, '#ffd23f', mat(0, 1.44 - i * .3, -.12 - [0, .27, .42, .47][i], .07, .27, .15, -.3 - i * .38))), ...pair(s => [paint(ball, K, mat(s * .055, .9, .565, .018))])); A.push(paint(cone, W, mat(0, .22, -.8, .22, .75, .2, -1.85)), paint(ball, W, mat(0, .86, .43, .24, .15, .17))); }
  return [merge(A), merge(B)];
}

const MAX = 80;
export const EMOTE_TEXT = ['하하!', '좋아!', '도와줘~', '메롱~', '미안!', '최고야!'];
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export class Avatars {
  constructor(scene) {
    this.map = new Map(); this.scene = scene;
    const tint = vinyl({}, .42), plain = vinyl({}, .25); const add = (g, m, n = MAX, o) => { const i = inst(g, m, n, o); if (m === tint) i.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); scene.add(i); return i; };
    this.kinds = Object.fromEntries(KINDS.map(k => { const [a, b] = parts(k); return [k, { a: add(a, tint), b: add(b, plain, MAX, { cast: k === 'puppy' || k === 'dino' }) }]; }));
    this.eyes = add(merge(pair(s => [paint(ball, K, mat(s * .165, 0, 0, .068, .092, .045)), paint(ball, W, mat(s * .165 + .022, .036, .036, .024, .028, .016))])), plain, MAX, { cast: false });
    this.feet = add(merge([paint(ball, W, mat(0, 0, .06, .16, .1, .23))]), tint, MAX * 2); this.arms = add(merge([paint(cap, W, mat(0, -.15, 0, .095, .11, .095))]), tint, MAX * 2);
    this.scarf = add(merge([paint(new T.TorusGeometry(.545, .1, 10, 26).rotateX(Math.PI / 2), W, mat(0, .74, 0)), paint(new T.RoundedBoxGeometry(.2, .42, .09, 2, .04), W, mat(.3, .53, .52, 1, 1, 1, -.12, .45, .12)), paint(new T.RoundedBoxGeometry(.18, .3, .09, 2, .04), W, mat(.44, .57, .42, 1, 1, 1, -.1, .8, .3))]), tint);
    this.snow = add(merge([paint(ballLo, W, mat(0, .55, 0, .82)), paint(ballLo, W, mat(0, 1.4, 0, .56)), paint(cone, OR, mat(0, 1.42, .66, .08, .36, .08, Math.PI / 2)), ...pair(s => [paint(ball, K, mat(s * .18, 1.55, .5, .06))])]), plain);
    const cr = [paint(new T.CylinderGeometry(.27, .24, .16, 16, 1, false), '#ffc81f', mat(0, 0, 0))]; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; cr.push(paint(cone, '#ffc81f', mat(Math.cos(a) * .215, .17, Math.sin(a) * .215, .08, .24, .08)), paint(ball, ['#ff5470', '#35b2ff'][i % 2], mat(Math.cos(a) * .22, .31, Math.sin(a) * .22, .045))); }
    this.crown = add(merge(cr), vinyl({ metalness: .35, roughness: .3 }, .4), 1);
    this.ring = new T.Mesh(new T.RingGeometry(.78, 1, 40).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#ffe03a', transparent: true, opacity: .95, depthWrite: false })); this.ring.visible = false; scene.add(this.ring);

    this.lab = canvas(1024, 1280); this.lg = this.lab.getContext('2d'); this.labels = new Billboards(this.lab, 4, 20, MAX); scene.add(this.labels.mesh); this.cells = Array.from({ length: 80 }, (_, i) => i);
    const ec = canvas(768, 256); this.eg = ec.getContext('2d'); this.bub = new Billboards(ec, 3, 2, 24, 12); scene.add(this.bub.mesh); this.drawBubbles();
    this.M = new T.Matrix4(); this.L = new T.Matrix4(); this.R = new T.Matrix4(); this.c = new T.Color();
  }
  drawBubbles() { const g = this.eg; g.clearRect(0, 0, 768, 256); EMOTE_TEXT.forEach((s, i) => { const x = i % 3 * 256, y = (i / 3 | 0) * 128; g.fillStyle = '#fff'; roundRect(g, x + 14, y + 10, 228, 82, 40); g.fill(); g.beginPath(); g.moveTo(x + 108, y + 88); g.lineTo(x + 128, y + 122); g.lineTo(x + 146, y + 88); g.fill(); g.fillStyle = '#27305c'; g.font = "52px 'Bagel Fat One', 'Pretendard', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x + 128, y + 54); }); this.bub.tex.needsUpdate = true; }
  drawLabel(a) { const g = this.lg, x = a.cell % 4 * 256, y = (a.cell / 4 | 0) * 64; g.clearRect(x, y, 256, 64); g.font = "700 34px 'Pretendard', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = a.me ? '#7a3b00' : 'rgba(24,36,84,.88)'; g.strokeText(a.name, x + 128, y + 33, 236); g.fillStyle = a.me ? '#ffe03a' : '#fff'; g.fillText(a.name, x + 128, y + 33, 236); this.labels.tex.needsUpdate = true; }
  redraw() { for (const a of this.map.values()) this.drawLabel(a); this.drawBubbles(); }

  add(p, me) {
    let a = this.map.get(p.id); if (!a) { a = { id: p.id, x: p.x, y: p.y, z: p.z, r: p.r, f: p.f | 0, buf: [], walk: 0, sp: 0, sq: 0, vsq: 0, lean: 0, big: 1, py: p.y, emote: -1, emoteT: 0, froz: 0, cell: this.cells.pop() ?? 79, seed: Math.random() * 10, gh: 0 }; this.map.set(p.id, a); }
    Object.assign(a, { name: p.name, kind: p.kind, hue: p.hue, bot: p.bot, me: !!me, score: p.score || 0, ghost: !!p.ghost }); a.col = new T.Color(COLORS[p.hue]); a.sc = new T.Color(COLORS[(p.hue + 5) % 10]); this.drawLabel(a); return a;
  }
  remove(id) { const a = this.map.get(id); if (a) { this.cells.push(a.cell); this.map.delete(id); } }
  clear() { for (const id of [...this.map.keys()]) this.remove(id); }

  // 남의 위치는 조금 늦게, 부드럽게 이어 그린다
  interp(t, dt) {
    for (const a of this.map.values()) { if (a.local) continue; const b = a.buf; if (!b.length) continue;
      while (b.length > 2 && b[1].t <= t) b.shift();
      const p = b[0], q = b[1]; if (!q || t <= p.t) { a.tx = p.x; a.ty = p.y; a.tz = p.z; a.tr = p.r; a.f = p.f; }
      else { const k = clamp((t - p.t) / (q.t - p.t)); const far = Math.hypot(q.x - p.x, q.z - p.z) > 5 || q.y - p.y > 4; if (far) { a.tx = q.x; a.ty = q.y; a.tz = q.z; if (k > .5) { a.x = q.x; a.y = q.y; a.z = q.z; } } else { a.tx = lerp(p.x, q.x, k); a.ty = lerp(p.y, q.y, k); a.tz = lerp(p.z, q.z, k); } a.tr = q.r; a.f = k > .5 ? q.f : p.f; }
      a.x = damp(a.x, a.tx, 22, dt); a.y = damp(a.y, a.ty, 26, dt); a.z = damp(a.z, a.tz, 22, dt); let d = (a.tr - a.r) % 6.2832; if (d > 3.1416) d -= 6.2832; if (d < -3.1416) d += 6.2832; a.r += d * (1 - Math.exp(-14 * dt)); }
  }

  update(dt, now, { leader, party, showNames = true, camPos } = {}) {
    const t = U.time.value, { M, L, R, c } = this, n = Object.fromEntries(KINDS.map(k => [k, 0])); let i = 0, fi = 0, ei = 0, si = 0, cr = 0;
    this.labels.begin(); this.bub.begin(); this.ring.visible = false;
    for (const a of this.map.values()) {
      const dx = a.x - (a.lx ?? a.x), dz = a.z - (a.lz ?? a.z), dy = a.y - a.py, sp = Math.min(12, Math.hypot(dx, dz) / Math.max(dt, .001)); a.lx = a.x; a.lz = a.z; a.py = a.y;
      a.sp = damp(a.sp, sp > 40 ? 0 : sp, 12, dt); const swim = a.f & F.SWIM, air = a.f & F.AIR, dash = a.f & F.DASH, froz = a.f & F.FROZEN, away = a.f & F.AWAY, dance = party && !swim;
      if (a.wasAir && !air && !swim) a.vsq = -5.5; if (!a.wasAir && air) a.vsq = 4; a.wasAir = air; a.vsq += (-a.sq * 190 - a.vsq * 13) * dt; a.sq = clamp(a.sq + a.vsq * dt, -.35, .35);
      a.walk += a.sp * dt * 2.3; a.big = damp(a.big, a.f & F.GIANT ? 1.95 : 1, 7, dt); a.gh = damp(a.gh, a.ghost ? 1 : 0, 4, dt); a.froz = damp(a.froz, froz ? 1 : 0, 14, dt); a.lean = damp(a.lean, dash ? 1.15 : swim ? -.2 : a.sp * .035, 14, dt);
      const w = Math.min(1, a.sp / 4), bob = air || swim ? 0 : Math.abs(Math.sin(a.walk)) * .13 * w, idle = Math.sin(t * 2.6 + a.seed) * .018 * (1 - w), hop = dance ? Math.abs(Math.sin(t * 6 + a.seed)) * (a.hop ?? .5) : 0, B = a.big, sy = 1 + a.sq + idle, sx = 1 - a.sq * .55 - idle * .6;
      let y = a.y + bob + hop + a.gh * (.28 + Math.sin(t * 2.2 + a.seed) * .1); if (swim) y = SEA_Y - .5 + Math.sin(t * 2.4 + a.seed) * .1;
      const roll = (air || swim ? Math.sin(t * 5 + a.seed) * .1 : Math.sin(a.walk) * .1 * w) + (dance ? Math.sin(t * 6 + a.seed) * .14 : 0);
      M.copy(mat(a.x, y, a.z, 1, 1, 1, 0, a.r)).multiply(mat(0, dash ? .25 : 0, 0, sx * B, sy * B, sx * B, a.lean, 0, roll));
      const K0 = this.kinds[a.kind] || this.kinds.penguin, k = n[a.kind]++; const hide = a.froz > .5;
      const put = (mesh, idx, l, col) => { if (hide) R.makeScale(0, 0, 0); else if (l) R.multiplyMatrices(M, l); else R.copy(M); mesh.setMatrixAt(idx, R); if (col) mesh.setColorAt(idx, col); };
      c.copy(a.col).lerp(new T.Color('#dcecff'), a.gh * .78); if (away) c.lerp(new T.Color('#8a93a8'), .6); const body = c.clone();
      put(K0.a, k, null, body); put(K0.b, k); const bl = (t + a.seed) % 3.4 < .12 ? .12 : 1; put(this.eyes, i, mat(0, 1.02, .472, a.kind === 'frog' ? 0 : 1, a.kind === 'frog' ? 0 : bl, 1, -.12)); put(this.scarf, i, null, a.sc);
      const foot = body.clone().multiplyScalar(.72); for (const s of [-1, 1]) { const ph = a.walk + (s > 0 ? Math.PI : 0), g = 1 - a.gh; put(this.feet, fi, mat(s * .26, .05 + (air ? -.06 : Math.max(0, Math.sin(ph)) * .16 * w), .08 + Math.cos(ph) * .24 * w, g, g, g, air ? .5 : 0), foot);
        const up = air || dance || swim ? 2.5 + Math.sin(t * 18 + s) * .25 : dash ? 3 : .5 + Math.sin(t * 2 + a.seed) * .06; put(this.arms, fi, mat(s * .53, .72, .05, 1, 1, 1, Math.sin(ph) * .8 * w * (air ? 0 : 1), 0, s * up), body); fi++; }
      if (a.froz > .03) { this.snow.setMatrixAt(si++, mat(a.x, y, a.z, B * a.froz, B * a.froz * (1 + Math.sin(t * 30) * .02), B * a.froz, 0, a.r, Math.sin(t * 34) * .05)); }
      if (a.id === leader && !hide) { this.crown.setMatrixAt(cr++, R.multiplyMatrices(M, mat(0, a.kind === 'rabbit' ? 1.5 : 1.5, .02, 1))); }
      if (a.me && !swim) { this.ring.visible = true; this.ring.position.set(a.x, .05, a.z); const s = B * (1 + Math.sin(t * 4) * .05); this.ring.scale.set(s, 1, s); this.ring.visible = a.y > -.3 && !party; }
      const head = y + 1.62 * B + (a.kind === 'rabbit' ? .38 : 0) + (a.id === leader ? .35 : 0) + (froz ? .4 : 0); if (showNames) this.labels.add(a.x, head, a.z, 2.5, .625, a.cell, a.me ? 1 : .92);
      a.emoteT -= dt; if (a.emoteT > 0) { const q = clamp((1.9 - a.emoteT) * 6); this.bub.add(a.x, head + (showNames ? .62 : .1), a.z, 2.3, 1.15, a.emote, clamp(a.emoteT * 4), q < 1 ? q * 1.15 : 1); }
      i++;
    }
    for (const k of KINDS) for (const m of [this.kinds[k].a, this.kinds[k].b]) { m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    for (const [m, q] of [[this.eyes, i], [this.scarf, i], [this.feet, fi], [this.arms, fi], [this.snow, si], [this.crown, cr]]) { m.count = q; m.visible = q > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.labels.end(); this.bub.end();
  }
}
