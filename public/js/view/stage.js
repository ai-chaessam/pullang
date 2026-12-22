import { T, U, damp, clamp, lerp } from './kit.js';
import { World } from './world.js';
import { Arena } from './arena.js';
import { Avatars } from './avatars.js';
import { Fx } from './fx.js';
import { SIDE_X, windAt } from '../core/layout.js';

export class Stage {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(48, 1, .3, 900);
    this.world = new World(this.scene);
    const pm = new T.PMREMGenerator(r), es = new T.Scene(); es.add(this.world.sky.clone()); this.scene.environment = pm.fromScene(es, 0, .1, 900).texture; pm.dispose();
    this.arena = new Arena(this.scene); this.av = new Avatars(this.scene); this.fx = new Fx(this.scene);
    this.pos = new T.Vector3(0, 16, 30); this.look = new T.Vector3(0, 0, 0); this.shake = 0; this.t = 0; this.q = Math.min(devicePixelRatio || 1, 2); this.ft = 16; this.qt = 0; this.cut = true;
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.q); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.narrow = w / h < 1; this.cam.fov = this.narrow ? 62 : 48; this.cam.updateProjectionMatrix(); this.world.px.value = this.q * h / 800; }

  // 느린 기기에서는 화질을 스스로 낮춘다
  tune(dt) {
    if (document.hidden || dt > .3) return; this.ft = lerp(this.ft, dt * 1000, .04); this.qt += dt; if (this.qt < 2.5) return; this.qt = 0;
    if (this.ft > 27) { if (this.q > .8) { this.q = Math.max(.75, this.q * .8); this.resize(); } else if (this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.world.sun.castShadow = false; } }
    else if (this.ft < 17.5 && this.q < Math.min(devicePixelRatio || 1, 2) && !this.dropped) { this.q = Math.min(this.q * 1.15, Math.min(devicePixelRatio || 1, 2)); this.resize(); }
    if (this.ft > 27) this.dropped = true;
  }

  // view: 'me' | 'tv' | 'home' | 'party'
  frame(dt, now, { rd, gifts, balls, view, me, leader, cb, tune = true }) {
    this.t += dt; const t = this.t, P = this.pos, K = this.look; let px, py, pz, lx, ly, lz, k = 4; const nr = this.narrow;
    const won = rd.phase === 'reveal' && now > rd.revealAt + 1500;
    if (view === 'home') { const a = Math.sin(t * .11) * .55; px = Math.sin(a) * 27 + (nr ? 0 : -4); pz = Math.cos(a) * 25; py = nr ? 17 : 11.5; lx = nr ? 0 : -6.5; ly = nr ? 3.5 : .8; lz = 0; k = 1.6; }
    else if (view === 'party') { px = Math.sin(t * .25) * 5; py = 5.2; pz = nr ? 21 : 15.5; lx = 0; ly = nr ? 4 : 3; lz = -1; k = 1.8; }
    else if (view === 'tv') {
      if (rd.phase === 'reveal') { const s = rd.answer ? 1 : -1; const c = won ? -s : s; px = c * (won ? 7 : 5); py = won ? 7.5 : 9; pz = won ? 16 : 19; lx = c * (won ? 9.2 : 6); ly = won ? 1.8 : -.4; lz = 0; k = 2.2; }
      else if (rd.phase === 'lock') { px = 0; py = 9; pz = 24; lx = 0; ly = 1.5; lz = -4; k = 2; }
      else { px = Math.sin(t * .2) * 7; py = 15.5; pz = 21.5; lx = Math.sin(t * .2) * 1.5; ly = -.6; lz = 0; k = 1.5; }
      if (nr) { py += 7; pz += 12; }
    } else {
      const b = me || { x: 0, y: 0, z: 0 }; const y = Math.max(-1.5, b.y); px = b.x * .9; py = 9.2 + y * .35; pz = b.z + 12.2; lx = b.x * .95; ly = 1 + y * .4; lz = b.z - 1.6; k = 7;
      if (rd.phase === 'lock') { py += 1.5; pz += 5; lx *= .55; px *= .72; lz -= 3; k = 3; } if (rd.phase === 'reveal') { pz += 1; k = 3; }
      if (nr) { py += 3; pz += 4; }
    }
    if (this.cut) { P.set(px, py, pz); K.set(lx, ly, lz); this.cut = false; }
    P.x = damp(P.x, px, k, dt); P.y = damp(P.y, py, k, dt); P.z = damp(P.z, pz, k, dt); K.x = damp(K.x, lx, k, dt); K.y = damp(K.y, ly, k, dt); K.z = damp(K.z, lz, k, dt);
    this.shake = damp(this.shake, 0, 3.2, dt); const s = this.shake * .3;
    this.cam.position.set(P.x + Math.sin(t * 53) * s, P.y + Math.sin(t * 61) * s, P.z); this.cam.lookAt(K);
    const wind = windAt(rd, now), night = rd.gimmick === 'night' && (rd.phase === 'decide' || rd.phase === 'lock' || rd.phase === 'intro') ? 1 : 0;
    const pose = view === 'party' || view === 'home' ? 'party' : rd.phase === 'lock' ? 'think' : rd.phase === 'reveal' ? rd.answer : 'idle';
    this.world.update(dt, t, { pose, night, wind, onSplash: (x, z, k) => this.fx.splash(x, z, k) });
    this.arena.update(dt, now, rd, gifts, this.fx, cb);
    this.av.interp(now - 190, dt); this.av.update(dt, now, { leader, party: view === 'party' || (won && false), showNames: view !== 'home' });
    this.fx.update(dt, now, balls, wind);
    this.r.render(this.scene, this.cam); if (tune) this.tune(dt);
  }
  // 결과 사진: 바로 그린 뒤 같은 순간에 읽어 온다
  snap() { this.r.render(this.scene, this.cam); const c = document.createElement('canvas'), s = this.r.domElement; c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; }
}
