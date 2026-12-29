import { T, U, damp, lerp, clamp, loadShapes } from './kit.js';
import { Machine } from './machine.js';
import { Pads, puckGeo } from './pads.js';
import { Track } from './track.js';
import { Drum } from './drum.js';
import { Cake } from './cake.js';
import { Yard } from './yard.js';
import { Kart } from './kart.js';
import { Woods } from './woods.js';
import { Snow } from './snow.js';
import { Octo } from './octo.js';
import { Hide } from './hide.js';
import { Gulp } from './gulp.js';
import { Cook } from './cook.js';
import { Moon } from './moon.js';
import { KOF } from '../core/cook.js';
import { floorAt as snowAt } from '../core/snow.js';
import { floorAt } from '../core/woods.js';
import { Y as TIER } from '../core/cake.js';
import { inTunnel } from '../core/yard.js';
import { segX } from '../core/roll.js';
import { LEN, W, z0, laneX, opened } from '../core/door.js';
import { Malangs } from './malang.js';
import { Fx } from './fx.js';
import { layoutOf, windAt } from '../core/layout.js';

const SLOW = 'malang.slow', slow = () => { try { const o = JSON.parse(localStorage.getItem(SLOW)); return Date.now() - o.at < 7 * 864e5 ? Math.min(9, o.lv | 0) : 0; } catch { return 0; } }, PART = { floor: 'pads', door: 'track', roll: 'drum', last: 'cake', tail: 'yard' };
const TOUCH = globalThis.matchMedia?.('(pointer: coarse)').matches, PEACE = { shots: [], kings: [], aim: null };
export class Stage {
  // light: 앞서 화면이 멎었던 기기. 처음부터 가볍게 그린다
  static async create(canvas, url = 'models/malang.glb', light = false) { return new Stage(canvas, await loadShapes(url), light); }
  constructor(canvas, shapes, light) {
    this.shapes = shapes;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: !light, powerPreference: 'high-performance' });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(46, 1, .3, 300); this.world = new Machine(this.scene);
    const pm = new T.PMREMGenerator(r), es = new T.Scene(); es.add(this.world.sky.clone()); const lamp = new T.Mesh(new T.SphereGeometry(16, 16, 12), new T.MeshBasicMaterial({ color: new T.Color(7, 6.8, 6.2) })); lamp.position.set(-40, 70, 40); es.add(lamp); this.scene.environment = pm.fromScene(es, 0, .1, 300).texture; pm.dispose();
    this.pads = new Pads(this.scene); this.track = new Track(this.scene, this.pads.cv, puckGeo()); this.drum = new Drum(this.scene, this.pads.cv); this.cake = new Cake(this.scene); this.yard = new Yard(this.scene); this.kart = new Kart(this.scene); this.woods = new Woods(this.scene); this.snow = new Snow(this.scene); this.octo = new Octo(this.scene); this.hide = new Hide(this.scene); this.gulp = new Gulp(this.scene); this.cook = new Cook(this.scene); this.moon = new Moon(this.scene); this.av = new Malangs(this.scene, shapes); this.fx = new Fx(this.scene, this.world);
    this.pos = new T.Vector3(0, 16, 30); this.look = new T.Vector3(); this.shake = 0; this.t = 0; this.max = Math.min(devicePixelRatio || 1, light ? 1 : 2); if (light) { this.lite = true; r.shadowMap.enabled = false; this.world.sun.castShadow = false; } this.q = this.max; this.lv = 0; this.ft = 16; this.qt = 0; this.cut = true; r.debug.checkShaderErrors = location.hostname === 'localhost';      // 셰이더가 맞는지 묻고 기다리는 일은 시험할 때만 한다
    if (!light) this.ease(Math.max(0, slow() - 1));      // 지난번에 힘들어한 기기는 그때보다 한 칸 좋은 화질부터 시작한다
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.map === 'moon' && TOUCH ? Math.min(this.q, Math.max(1, Math.sqrt(24e5 / (w * h)))) : this.q);      // 달은 화면 가득 바닥이라, 점이 아주 많은 패드에서는 240만 점까지만 그린다
    this.r.setSize(w, h, false); this.cam.aspect = w / h; this.narrow = w / h < 1; this.cam.fov = this.narrow ? 64 : 46; const [ox, oy] = { me: [0, this.narrow ? .06 : .1], tv: [0, .16], lobby: [this.narrow ? 0 : .16, this.narrow ? -.2 : 0] }[this.play] || [0, 0]; this.cam.setViewOffset(w, h, -ox * w, -oy * h, w, h); }
  setChoices(c) { this.pads.setChoices(c); this.track.signs.tex.needsUpdate = this.drum.signs.tex.needsUpdate = true; }
  // 느린 기기에서는 화질을 스스로 낮춘다
  tune(dt) {
    if (document.hidden || dt > .3) return; this.ft = lerp(this.ft, dt * 1000, Math.min(.2, dt * 2.4)); this.qt += dt; const bad = this.ft > 45; if (this.qt < (bad ? 1.5 : 2.5) || this.ft < 27) return; this.qt = 0;      // 많이 끊기는 기기는 기다리게 하지 않고 두 칸씩 낮춘다
    if (!this.lite) this.ease(bad ? 2 : 1);
  }
  // 화질을 n 칸 낮춘다: 점 개수를 줄이다가, 그림자를 끄고, 마지막에는 꾸밈을 줄인다
  ease(n) {
    if (!n) return; this.lv += n; for (; n > 0; n--) if (this.q > .8) this.q = Math.max(.75, this.q * .8); else if (this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.world.sun.castShadow = false; } else this.lite = true;
    this.resize(); try { localStorage.setItem(SLOW, JSON.stringify({ lv: this.lv, at: Date.now() })); } catch {}
  }
  // 그린다. 맵 모형이 다 지어지면 아직 안 나온 것까지 그리는 법(셰이더)을 미리 준비해서, 노는 도중에 걸리지 않게 한다
  draw(dt, tune) {
    const k = this.map, O = this[PART[k] || k]; if (O?.g && this.primed !== k && (!O.load || O.ready)) { this.primed = k; this.r.compile(O.g, this.cam, this.scene); this.rest = 1; }
    this.r.render(this.scene, this.cam); if (this.rest) { this.rest = 0; const G = Object.values(this).map(o => o?.g); for (const c of [...this.scene.children]) if (!G.includes(c)) this.r.compile(c, this.cam, this.scene); } const w = this.av.wear; if (w.fresh) { for (const m of w.fresh) this.r.compile(m, this.cam, this.scene); w.fresh = null; } if (tune) this.tune(dt);
  }
  // view: 'me' 따라가기, 'tv' 전체, 'home' 처음 화면, 'party' 결과
  frame(dt, now, { rd, gifts = [], balls = [], view, me, leader, cb, tails, race = {}, war = PEACE, tune = true, tips, lob, land }) {
    if (this.play !== view) { this.play = view; this.resize(); } this.t += dt; U.time.value = this.t; const t = this.t, P = this.pos, K = this.look, nr = this.narrow; let px, py, pz, lx, ly, lz, k = 4, hero = null; const map = view === 'party' || view === 'home' ? 'floor' : rd.map || 'floor', door = map === 'door', roll = map === 'roll', cake = map === 'last', yard = map === 'tail', kart = map === 'kart', woods = map === 'woods', snow = map === 'snow', octo = map === 'octo', hide = map === 'hide', gulp = map === 'gulp', cook = map === 'cook', moon = map === 'moon'; if (map !== this.map) { this.moon.g.visible = moon; if (!moon) this.moon.leave(this); this.kart.g.visible = kart; this.woods.g.visible = woods; this.snow.g.visible = snow; this.octo.g.visible = octo; this.hide.g.visible = hide; this.gulp.g.visible = gulp; this.cook.g.visible = cook; if (!woods) this.woods.leave(this); if (!snow) this.snow.leave(this); if (!octo) this.octo.leave(this); if (!hide) this.hide.leave(this); if (!gulp) this.gulp.leave(this); if (!cook) this.cook.leave(this); if (kart) { this.kart.load(this); this.kart.enter(this); } else this.kart.leave(this); if (woods) { this.woods.load(this); this.woods.enter(this); } if (snow) { this.snow.load(this); this.snow.enter(this); } if (octo) { this.octo.load(this); this.octo.enter(this); } if (hide) { this.hide.load(this); this.hide.enter(this); } if (gulp) { this.gulp.load(this); this.gulp.enter(this); } if (cook) { this.cook.load(this); this.cook.enter(this); } if (moon) { this.moon.load(this); this.moon.enter(this); } { const was = this.map; this.map = map; if (moon || was === 'moon') this.resize(); } this.cut = true; this.track.g.visible = door; this.drum.g.visible = roll; this.cake.g.visible = cake; if (!cake) this.cake.leave(this.world); this.yard.g.visible = yard; if (this.yard.moon) this.yard.moon.visible = yard; this.pads.g.visible = map === 'floor'; } const ans = rd.phase === 'reveal' && map === 'floor' ? layoutOf(rd).centers[rd.answer] : null, won = ans && now > rd.revealAt + 1500;
    if (woods) return this.grove(dt, now, { rd, view, me, cb, tune });
    if (snow) return this.duel(dt, now, { rd, view, me, leader, cb, war, tune });
    if (octo) return this.raid(dt, now, { rd, view, me, leader, cb, tune });
    if (hide) return this.manor(dt, now, { rd, view, me, leader, cb, tune });
    if (cook) return this.diner(dt, now, { rd, view, me, leader, cb, tune, tips });
    if (moon) return this.lunar(dt, now, { rd, view, me, leader, cb, tune, land });
    if (gulp) return this.town(dt, now, { rd, view, me, leader, cb, tune });
    if (kart) ;      // 섬의 카메라는 따로 움직인다 (view/kart.js)
    else if (view === 'home') { px = Math.sin(t * .13) * 5; py = 4.6; pz = 17 + (nr ? 6 : 0); lx = nr ? 0 : -4.2; ly = nr ? -7 : 1.6; lz = 0; k = 1.6; }
    else if (view === 'party') { px = Math.sin(t * .25) * 4; py = 5; pz = nr ? 21 : 15; lx = nr ? 0 : 3.4; ly = nr ? 4 : 2; lz = 0; k = 1.8; }
    else if (door) {
      const O = z0(rd), D = O - LEN, shut = rd.phase === 'lock' || rd.phase === 'reveal';
      if (view === 'me' && me) {
        const y = Math.max(-4, me.y); px = me.x * .72; py = 7.6 + y * .45; pz = me.z + 10.4; lx = me.x * .8; ly = 1.2 + y * .5; lz = me.z - 7; k = 6;
        if (shut && me.z > D - 1.5) { px = me.x * .3; py = 8.2; pz = D + 15.5; lx = me.x * .3; ly = 3.1; lz = D; k = 3.4; } if (nr) { py += 3.4; pz += 4.4; }
      } else {                                         // 큰 화면: 무리의 앞쪽을 따라간다
        const l = [...this.av.map.values()].filter(a => a.y > -2).map(a => a.z).sort((a, b) => a - b), z = view === 'lobby' || !l.length ? O - 12 : clamp(l[l.length * .35 | 0], D, O - 3); px = Math.sin(t * .2) * 3; py = 12.5; pz = z + 17; lx = 0; ly = 0; lz = z - 7; k = 2;
        if (shut) { py = 7.4; pz = D + 15.5; ly = 2.4; lz = D - 3; } if (nr) { py += 7; pz += 11; }
      }
    }
    else if (roll) {
      const shut = rd.phase === 'lock' || rd.phase === 'reveal';
      if (view === 'me' && me) { const y = Math.max(-3, me.y); px = me.x * .8; py = 10.2 + y * .35; pz = Math.max(-2, me.z) * .45 + 11.4; lx = me.x * .88; ly = .5 + y * .3; lz = me.z * .4 - 1.9; k = 5; if (shut) { px = me.x * .6; py = 8.6; pz = 15.5; lx = me.x * .66; ly = -.3; lz = 0; k = 3; } if (nr) { py += 3; pz += 4.5; } }
      else { const a = rd.phase === 'reveal' && now > rd.revealAt + 3200 ? segX(rd.answer, rd.n2 || 4) : null; px = Math.sin(t * .2) * 4; py = 11.5; pz = 23; lx = 0; ly = -1.8; lz = 0; k = 1.8; if (a !== null) { px = a * .6; py = 7; pz = 15; lx = a; ly = .4; k = 2.4; } if (nr) { py += 7; pz += 19; } }
    }
    else if (cake) {
      const pool = view === 'me' && me?.swim && rd.phase === 'run'; if (pool) { const d = Math.hypot(me.x, me.z), a = Math.atan2(me.x, me.z); let e = a - this.cake.th; e = Math.atan2(Math.sin(e), Math.cos(e)); if (d > 4) this.cake.th += e * Math.min(1, dt * 7); }      // 볼풀에서는 내 등 뒤에서 케이크를 바라본다
      const l = rd.phase === 'rest' && (view !== 'me' || me?.swim) ? (rd.win || []).map(id => this.av.map.get(id)).filter(a => a && !(a.f & 32)).sort((a, b) => b.y - a.y) : []; hero = l[0];      // 끝까지 버틴 말랑이 가운데 가장 높은 데 있는 말랑이를 비춘다
      if (pool) { const a = this.cake.th, y = this.dive = lob?.aim?.k ?? this.dive ?? 2, [D, h] = (nr ? [[13, 7], [10.5, 6.6], [9, 6.4]] : [[19, 6], [14.5, 5.5], [11.5, 5]])[y], r = Math.max(9, Math.hypot(me.x, me.z)) + D, tilt = Math.atan((h + 6.2) / D) - (nr ? .29 : .22); px = Math.sin(a) * r; pz = Math.cos(a) * r; py = h; lx = Math.sin(a) * (r - 10); lz = Math.cos(a) * (r - 10); ly = h - Math.tan(tilt) * 10; k = 4; }      // 나는 화면 아래쪽, 겨눈 단은 위쪽에 오게 한다
      else if (view === 'me' && me && !me.swim) { const y = Math.max(TIER[2] - 1, me.y); px = me.x * .8; py = y + 16.4; pz = me.z * .8 + 8.8; lx = me.x * .84; ly = y - .2; lz = me.z * .8 - 1.5; k = 6; if (nr) { py += .5; pz += 2; } }      // 위에서 내려다봐야 앞의 빈 곳이 보인다
      else { px = Math.sin(t * .2) * 6; py = 17; pz = 27; lx = 0; ly = 2.4; lz = -.5; k = 1.8; if (rd.phase === 'run') { const u = Math.min(1, (now - rd.runAt) / 11000); py = 19 - u * 5; pz = 26 - u * 2; ly = 1.8 - u * 2; } if (l.length) { const a = l[0], d = Math.hypot(a.x, a.z) || 1, w = a.z > 1.5 ? .4 : 1; const ux = a.x / d * w, uz = w < 1 ? 1 : a.z / d; px = a.x + ux * 9; py = a.y + 5.6; pz = a.z + uz * 9; lx = a.x; ly = a.y + .9; lz = a.z; k = 2.4; } if (nr) { py += l.length ? 3 : 6; pz += l.length ? 5 : 15; } }
    }
    else if (yard) {
      const a = rd.phase === 'rest' && this.av.map.get(rd.win?.[0]);
      if (a) { px = a.x * .8 + Math.sin(t * .5) * 2; py = a.y + 6.2; pz = a.z + 10.5; lx = a.x; ly = a.y + .7; lz = a.z - .6; k = 2.6; if (nr) { py += 3; pz += 5; } }
      else if (view === 'me' && me) { px = me.x * .88; py = 9.4 + me.y * .7; pz = me.z * .98 + 12; lx = me.x * .94; ly = .6 + me.y * .75; lz = me.z * .98 - 2; k = 6; if (nr) { py += 3.4; pz += 4; } }
      else { const R = 1 + ((rd.size ?? 2) - 2) * .15; px = Math.sin(t * .16) * 6; py = 16.5 * R; pz = 25.5 * R; lx = 0; ly = .4; lz = -.5; k = 1.8; if (nr) { py += 9; pz += 15; } }
    }
    else if (view === 'tv' || view === 'lobby' || !me) { px = Math.sin(t * .2) * 5; py = 19; pz = 25; lx = 0; ly = -1; lz = -.5; k = 1.6; if (won) { px = ans.x * .6; py = 11; pz = ans.z + 17; lx = ans.x; lz = ans.z; k = 2.2; } if (nr) { py += 9; pz += 14; } }
    else {
      const y = Math.max(-4, me.y); px = me.x * .82; py = 11.4 + y * .5; pz = me.z * .97 + 13; lx = me.x * .9; ly = .4 + y * .55; lz = me.z * .97 - 1.6; k = 6;
      if (rd.phase === 'lock') { px *= .8; py += 2; pz += 3.5; lx *= .75; k = 3; } if (rd.phase === 'reveal') { py -= 1.5; pz -= .5; k = 3; }
      if (nr) { py += 4; pz += 5; }
    }
    if (kart) return this.race(dt, now, { rd, view, me, leader, cb, race, tune });
    if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; }
    for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .3; this.cam.position.set(P.x + Math.sin(t * 53) * s, P.y + Math.sin(t * 61) * s, P.z); this.cam.lookAt(K);
    this.world.follow(door, K.z + (door ? 9 : 0)); this.world.update(dt, t, now, { ...rd, map }); this.av.interp(now - 190, dt);
    if (door) { this.track.update(dt, now, rd, [...this.av.map.values()], this.fx, cb, P, view === 'me' ? me : null); this.pads.extras(dt, gifts); } else if (roll) { this.drum.update(dt, now, rd, [...this.av.map.values()], this.fx, cb, P, view === 'me' ? me : null, this.world); this.pads.extras(dt, gifts); } else if (cake) { this.cake.update(dt, now, rd, [...this.av.map.values()], this.fx, cb, view === 'me' ? me : null, this.world, hero, lob); this.pads.extras(dt, gifts); } else if (yard) { this.yard.update(dt, now, rd, [...this.av.map.values()], this.fx, cb, view === 'me' ? me : null, this.world, tails); this.pads.extras(dt, gifts); } else this.pads.update(dt, now, rd, this.av.map.values(), gifts, this.fx, cb, view === 'me' ? me : null); this.av.update(dt, now, { leader, party: view === 'party', names: view !== 'home', near: view === 'me' ? me : null, ...(cake && rd.phase === 'run' && { far: 3.4 }), floor: roll ? (x, z) => this.drum.floor(x, z) : cake ? (x, z, y) => this.cake.floor(rd, now, x, z, y) : yard ? (x, z, y) => this.yard.floor(rd, x, z, y) : null, hide: yard ? a => inTunnel(rd, a.x, a.z, a.y) >= 0 : null, bare: cake && view === 'me' && me && !me.swim && rd.phase === 'run' ? a => a.y > me.y + 2.6 ? 2 : 0 : null, flow: roll ? a => this.drum.flow(a, rd, now) : null, solo: door && view === 'me' && (rd.phase === 'lock' || rd.phase === 'reveal') });
    this.fx.update(dt, now, balls, windAt(rd, now), door ? K.z : 0); this.world.show(this.cam); this.draw(dt, tune);
  }
  // 우리 반 숲속 마을
  grove(dt, now, { rd, view, me, cb, tune }) {
    const O = this.woods, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { this.r.clear(); this.cut = true; return; }
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, now, this.narrow); if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .25; this.cam.position.set(P.x + Math.sin(this.t * 53) * s, P.y + Math.sin(this.t * 61) * s, P.z); this.cam.lookAt(K); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0; this.av.interp(now - 190, dt); O.cut(my, this);
    O.update(dt, now, rd, [...this.av.map.values()], this.fx, cb, my, this); this.av.update(dt, now, { near: my, far: 17, floor: (x, z, y) => [floorAt(x, z, y), 0] }); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  // 눈싸움 대작전 (편 색 털모자를 쓰니 내 모자는 잠깐 벗는다)
  duel(dt, now, { rd, view, me, leader, cb, war, tune }) {
    const O = this.snow, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { this.r.clear(); this.cut = true; return; } O.fit(rd.size ?? O.size); const l = [...this.av.map.values()];
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, rd, this.narrow); if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .28; this.cam.position.set(P.x + Math.sin(this.t * 53) * s, P.y + Math.sin(this.t * 61) * s, P.z); this.cam.lookAt(K); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0; this.av.interp(now - 190, dt); this.woods.cut(my, this);
    O.update(dt, now, rd, l, this.fx, cb, my, this, war); this.av.update(dt, now, { leader, near: my, far: 15, floor: (x, z, y) => [snowAt(rd, x, z, y), 0], strip: a => a.snow > now ? 15 : a.team === undefined ? 0 : 1 }); O.dress(now, l); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  // 대왕 문어 대소동
  raid(dt, now, { rd, view, me, leader, cb, tune }) {
    const O = this.octo, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { this.r.clear(); this.cut = true; return; } O.fit(rd.size ?? O.size); const l = [...this.av.map.values()]; if (this.cut) O.cutTh = true;
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, rd, this.narrow, dt, now); this.av.interp(now - 190, dt); const c = this.cut; if (c) { P.set(px, py, pz); K.set(lx, ly, lz); } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .3; this.cam.position.set(P.x + Math.sin(this.t * 53) * s, P.y + Math.sin(this.t * 61) * s, P.z + Math.sin(this.t * 47) * s * .6); this.cam.lookAt(K); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0; this.woods.cut(my, this);
    O.update(dt, now, rd, l, this.fx, cb, my, this); this.cut = false; this.av.update(dt, now, { leader, near: my, far: 9, hide: a => O.behind(a, this.cam.position), strip: a => a.gold ? 1 : 0 }); O.dress(now, l); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  // 유령 저택 숨바꼭질
  manor(dt, now, { rd, view, me, leader, cb, tune }) {
    const O = this.hide, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { this.r.clear(); this.cut = true; return; } O.fit(rd.size ?? 2); const l = [...this.av.map.values()]; this.av.interp(now - 190, dt);
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, rd, this.narrow); if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .25; this.cam.position.set(P.x + Math.sin(this.t * 53) * s, P.y + Math.sin(this.t * 61) * s, P.z); this.cam.lookAt(K); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0;
    O.update(dt, now, rd, l, this.fx, cb, my, this); this.av.update(dt, now, { leader: rd.phase === 'run' ? null : leader, near: my, far: 10, bare: a => a.role, hide: a => O.hush(a, rd), strip: () => rd.phase === 'run' ? 8 : 0 }); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  // 말랑 분식집 대소동 (요리사 모자를 쓰니 내 모자는 잠깐 벗는다)
  diner(dt, now, { rd, view, me, leader, cb, tune, tips }) {
    const O = this.cook, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { this.r.clear(); this.cut = true; return; } O.fit(KOF(rd), this); const l = [...this.av.map.values()]; this.av.interp(now - 190, dt);
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, rd, this.narrow, l, now); if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .25; this.cam.position.set(P.x + Math.sin(this.t * 53) * s, P.y + Math.sin(this.t * 61) * s, P.z); this.cam.lookAt(K); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0; this.woods.cut(null, this);
    O.update(dt, now, rd, l, this.fx, cb, my, this, tips); this.av.update(dt, now, { leader: rd.phase === 'run' ? null : leader, near: my, far: 14, strip: () => rd.phase === 'lobby' ? 0 : 1 }); O.dress(dt, now, l, rd); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  // 꿀꺽 말랑이
  town(dt, now, { rd, view, me, leader, cb, tune }) {
    const O = this.gulp, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { this.r.clear(); this.cut = true; return; } O.fit(rd.size ?? 2, this); const l = [...this.av.map.values()]; this.av.interp(now - 190, dt);
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, rd, this.narrow, l); if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .25 * (my?.see || 2); this.cam.position.set(P.x + Math.sin(this.t * 53) * s, P.y + Math.sin(this.t * 61) * s, P.z); this.cam.lookAt(K); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0; this.woods.cut(my, this);
    O.update(dt, now, rd, l, this.fx, cb, my, this); this.av.update(dt, now, { leader, near: my, far: 11 + 4 * (my?.see || 1), hide: a => a.inn > 0 }); O.dress(now, l); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  // 달나라 땅따먹기: 모두 둥근 달 위에 올려 그린다
  lunar(dt, now, { rd, view, me, leader, cb, tune, land }) {
    const O = this.moon, my = view === 'me' ? me : null, P = this.pos, K = this.look; if (!O.ready) { O.want = rd.size ?? O.want; this.r.clear(); this.cut = true; return; } O.fit(rd.size ?? O.size, this); const l = [...this.av.map.values()]; this.av.interp(now - 190, dt); O.fov = this.cam.fov; O.myId = l.find(a => a.me)?.id;
    const [px, py, pz, lx, ly, lz, k] = O.view(my, view, this.t, rd, this.narrow); if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; } for (const [v, a] of [[P, [px, py, pz]], [K, [lx, ly, lz]]]) { v.x = damp(v.x, a[0], k, dt); v.y = damp(v.y, a[1], k, dt); v.z = damp(v.z, a[2], k, dt); }
    this.shake = damp(this.shake, 0, 3.2, dt); O.aim(this, P, K, this.shake * .25, this.t); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0;
    O.update(dt, now, rd, l, this.fx, cb, my, this, land); this.av.update(dt, now, { leader, near: O.whole ? null : my, far: 13, bend: O, tag: O.whole ? 1.9 : 1, bare: a => a.gone ? 2 : 0, hide: a => rd.phase === 'rest' && !rd.win?.includes(a.id), strip: () => 8 }); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
  race(dt, now, { rd, view, me, leader, cb, race, tune }) {
    const l = [...this.av.map.values()], my = view === 'me' ? me : null, K = this.kart; if (!this.kart.ready) { this.r.clear(); this.cut = true; return; }
    K.view(this, dt, rd, my, view, now, l); this.shake = damp(this.shake, 0, 3.2, dt); this.cam.position.copy(this.pos); this.cam.lookAt(this.look); this.cam.updateMatrixWorld(); U.night.value = damp(U.night.value, 0, 3, dt); U.yard.value = 0;
    K.update(dt, now, rd, l, this.fx, cb, my, this, race); this.av.update(dt, now, { leader, near: my ? this.av.map.get(my.id) : null, eye: this.cam.position }); this.fx.update(dt, now, [], 0, 0); this.draw(dt, tune);
  }
}
