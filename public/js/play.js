// 한 판을 화면과 이어 준다. 혼자 하기와 온라인 방이 같은 코드를 쓴다.
import { step, newBody, flagsOf, F, SENT, RADIUS } from './core/physics.js';
import { ballHits } from './core/game.js';
import { nearest, worth, flyAt, flyCount, READY } from './core/yard.js';
import * as Woods from './core/woods.js';
import * as Drive from './drive.js';
import * as Fight from './fight.js';
import * as Dive from './dive.js';
import * as Prowl from './prowl.js';
import * as Munch from './munch.js';
import * as Chef from './chef.js';
import * as Lob from './lob.js';
import * as Trace from './trace.js';
import { sets } from './core/cake.js';
import { coat } from './core/coat.js';
const SEND = 190;            // 내 위치는 이 간격(밀리초)보다 자주 보내지 않는다
export class Play {
  constructor(stage, input, sound, ui) { Object.assign(this, { stage, input, sound, ui }); this.reset(); }
  reset() { this.stage.av.clear(); this.people = new Map(); this.end = null; this.rd = { phase: 'lobby' }; this.gifts = []; this.tails = new Map(); this.king = null; this.balls = []; this.me = null; this.id = null; this.score = new Map(); this.leader = null; this.sent = 0; this.last = ''; this.ammo = 0; this.fired = {}; this.kart = false; this.item = null; this.race = { taken: {}, shots: [] }; this.war = Fight.fresh(); this.lob = Lob.fresh(); this.lobbed = false; this.land = null; }
  open(net) { this.net = net; }
  close() { this.sound.engine?.(0); this.net?.close(); this.net = null; this.reset(); }
  now() { return this.net ? this.net.now() : Date.now(); }
  on(m) {
    const av = this.stage.av, snd = this.sound;
    switch (m.t) {
      // 대기실이면 늘 새 장면으로 여긴다. 서버가 다시 켜져 대기실로 돌아왔을 때 옛 문제 화면에 머물지 않게 한다
      case 'welcome': this.reset(); this.end = m.end; this.id = m.you; this.gifts = m.gifts || []; this.kart = m.rd.map === 'kart'; for (const p of m.players) this.join(p); if (m.rd.phase === 'lobby') this.rd = {}; this.setRd(m.rd); this.rd.melt = m.melt || {}; this.rd.fix = m.fix || {}; this.setTails(m.rd); if (m.rd.map === 'snow') Fight.teams(this, m.rd); this.ui.welcome?.(m); break;
      case 'join': this.join(m.p); this.ui.people?.(); break;
      case 'leave': this.tails.delete(m.id); av.remove(m.id); this.people.delete(m.id); this.ui.people?.(); break;
      case 'p': for (let i = 0; i < m.l.length; i += 6) { const [id, x, y, z, r, f] = m.l.slice(i, i + 6), a = av.map.get(id); if (!a) continue; a.ghost = !!(f & F.GHOST); if (a.local) continue; if (this.kart) { Drive.heard(a, m.s, x, y, z, r, f); continue; } const splash = (f & F.SWIM) && !(a.lf & F.SWIM); a.lf = f; if (a.buf.length > 30) a.buf.splice(0, 20); a.buf.push({ t: m.s, x: x / 100, y: y / 100, z: z / 100, r: r / 100, f }); if (splash) { this.stage.fx.splash(x / 100, z / 100, .8); snd.play('pit', .5); } } break;
      case 'rd': this.setRd(m.rd); break;
      case 'hit': { const a = av.map.get(m.id); if (!a) break; av.bump(m.id, 8); av.bump(m.by, 5); this.stage.fx.puff(a.x, a.y + .6, a.z, 7); snd.play('hit', m.id === this.id || m.by === this.id ? 1 : .35); if (m.id === this.id && !this.me.ride) { Object.assign(this.me, { vx: m.dx, vz: m.dz, vy: 4.5, ground: false }); this.stage.shake = .8; } break; }
      case 'melt': { const o = this.rd.melt; for (let i = 0; i < m.l.length; i += 2) if (sets(this.rd, m.l[i], m.l[i + 1])) o[m.l[i]] = m.l[i + 1]; break; }
      case 'fix': { for (const i of m.l) this.rd.fix[i] = m.at; const a = av.map.get(m.id); if (a && m.id !== this.id) this.stage.fx.ring(a.x, a.y + .2, a.z, 2.4, .5, '#ffe14a'); break; }
      case 'out': case 'left': case 'toss': case 'juice': case 'back': case 'again': if (this.rd.map === 'last') Lob.msg(this, m); break;
      // 꼬리 뺏기: by 가 id 의 꼬리 끝 n 개를 뽑았다. 뽑힌 꼬리는 날아가서 새 주인 뒤에 붙는다
      case 'pull': { const o = this.tails.get(m.id), p = this.tails.get(m.by), a = av.map.get(m.id), b = av.map.get(m.by); if (!o || !p) break; const at = o.chain.splice(Math.max(0, o.h.length - m.n)), h = o.h.splice(-m.n); o.safe = m.safe; h.forEach((c, i) => { const q = at[i] || { x: a?.x || 0, y: 1, z: a?.z || 0 }; p.h.push(c); p.chain.push({ ...q, s: 1, ft: -i * .18, from: { x: q.x, y: q.y, z: q.z } }); });
        const mine = m.id === this.id || m.by === this.id; if (a) { av.bump(m.id, 7); this.stage.fx.confetti(a.x, a.y + .8, a.z, mine ? 26 : 12, 5); this.stage.fx.ring(a.x, a.y + .3, a.z, 2.2, .45, '#fff3b0'); } if (b) av.bump(m.by, 4); snd.play('pluck', mine ? 1 : .3); if (m.id === this.id) this.stage.shake = .7; this.crown(); this.ui.tails?.(m); break; }
      case 'fly': { this.rd.got?.push(m.i); const p = this.tails.get(m.id), a = av.map.get(m.id); if (p) p.h.push(m.h); if (a) this.stage.fx.ring(a.x, a.y + .6, a.z, 1.8, .4, '#e8ff7a'); snd.play('pick', m.id === this.id ? 1 : 0); this.crown(); this.ui.tails?.(m); break; }
      case 'sb': case 'snowed': case 'freed': case 'king': if (this.rd.map === 'snow') Fight.msg(this, m); break;
      case 'atk': case 'bop': case 'held': case 'gone': case 'nap': if (this.rd.map === 'octo') Dive.msg(this, m); break;
      case 'morph': case 'nab': case 'thunk': case 'candy': if (this.rd.map === 'hide') Prowl.msg(this, m); break;
      case 'eat': case 'chomp': case 'burst': if (this.rd.map === 'gulp') Munch.msg(this, m); break;
      case 'line': case 'land': case 'snip': case 'guard': case 'wipe': if (this.rd.map === 'moon') Trace.msg(this, m); break;
      case 'cook': case 'trick': if (this.rd.map === 'cook') Chef.msg(this, m); break;
      case 'item': case 'use': case 'ungoo': case 'fin': if (this.kart) Drive.msg(this, m); break;
      case 'ball': this.balls.push(m); snd.play('throw', .6); break;
      case 'gifts': this.gifts = m.l; break;
      case 'got': { const g = this.gifts.find(g => g.i === m.i); this.gifts = this.gifts.filter(g => g.i !== m.i); if (g) this.stage.fx.confetti(g.x, 1, g.z, 16, 5); if (m.id === this.id) { snd.play('pick'); if (m.item === 'giant') this.me.giant = 8; if (m.item === 'fast') this.me.fast = 8; if (m.item === 'ball') this.ammo = 3; this.ui.item?.(m.item, this.ammo); } break; }
      case 'emote': { const a = av.map.get(m.id); if (a) { a.emote = m.e; a.emoteT = 1.9; } break; }
      // 숲속 마을: 공을 찼다, 골이 들어갔다, 선생님이 부른다
      case 'kick': { const far = this.rd.ball && Math.hypot(m.b.x - this.rd.ball.x, m.b.z - this.rd.ball.z), mine = m.b.by === this.id; this.rd.ball = m.b; if (m.b.vx || m.b.vz) { if (!mine) snd.play('bonk', .25); } else if (far > 1) this.stage.fx.ring(Woods.FIELD.x, .1, Woods.FIELD.z, 2, .5); break; }
      case 'goal': { this.rd.goals = m.goals; const x = Woods.FIELD.x + (m.side ? 1 : -1) * Woods.FIELD.hx; this.stage.fx.confetti(x, 1.5, Woods.FIELD.z, 70, 10); const a = av.map.get(m.by); if (a) { a.emote = 5; a.emoteT = 1.9; } snd.play('good', m.by === this.id ? 1 : .4); this.ui.goal?.(m); break; }
      case 'call': this.stage.woods.calling = this.now(); if (this.me) Object.assign(this.me, { ride: { k: 'up', t: 0 }, slide: false }); this.ui.call?.(m); break;
      case 'end': this.end = m.end; break;
      default: this.ui.msg?.(m);
    }
  }
  // 결과 화면에서 줄 세웠던 말랑이들을 다시 판 위로
  restore() { this.stage.av.clear(); for (const p of this.people.values()) this.join(p); this.score.clear(); this.leader = null; }
  // 꼬리를 나눠 받을 때와 도중에 들어왔을 때, 서버가 알려 준 대로 맞춘다
  setTails(rd) { if (!rd.tails) { this.tails.clear(); this.king = null; return; } for (const [id, h] of Object.entries(rd.tails)) { const o = this.tails.get(+id) || { chain: [], safe: 0 }; o.h = [...h]; o.id = +id; this.tails.set(+id, o); } this.crown(); }
  crown() { let b = 0; this.king = null; for (const [id, o] of this.tails) { const n = worth(o.h); if (n > b) { b = n; this.king = id; } } this.top = b; }
  join(p) { if (this.rd.map === 'tail' && this.rd.phase === 'run' && !this.tails.has(p.id)) this.tails.set(p.id, { id: p.id, h: [p.hue], chain: [], safe: 0 }); const old = this.people.get(p.id); this.people.set(p.id, p); if (this.rd.phase === 'end') { const a = this.stage.av.map.get(p.id); if (a) this.restyle(a, p); return; } const me = p.id === this.id, known = this.stage.av.map.get(p.id); if (known && old && (old.wear?.join() !== p.wear?.join() || old.kind !== p.kind || old.hue !== p.hue)) { this.restyle(known, p); if (!this.kart) return; } const a = this.stage.av.add(p, me); a.local = me; this.score.set(p.id, p.score || 0); if (this.kart) return Drive.seat(this, p); if (me && !this.me) { this.me = newBody(p.x, p.z); this.me.y = p.y; if (p.f & F.SWIM) this.me.swim = true; } }
  // 말랑이나 입은 것을 바꿨다: 반짝이며 짠!
  restyle(a, p) { Object.assign(a, { wear: p.wear || null, kind: p.kind, hue: p.hue }); a.col.set(coat(p.kind, p.hue)); a.vsq = 7; if (!this.id) this.sound.play('pick', .5); this.stage.fx.confetti(a.x, a.y + 1.4, a.z, 18, 4); this.stage.fx.ring(a.x, a.y + .3, a.z, 2, .45, '#fff3b0'); }
  // 카트에 타거나 내린다
  swap(k) { this.kart = k; this.me = null; this.stage.cut = true; for (const p of this.people.values()) { const a = this.stage.av.map.get(p.id); if (!a) continue; a.buf.length = 0; const c = { ...p, x: k ? 890 - Math.random() * 34 : (Math.random() - .5) * 6, y: 0, z: (Math.random() - .5) * 6, r: 0 }; if (k) { Drive.seat(this, c); continue; } Drive.unseat(this, a); Object.assign(a, { x: c.x, y: 0, z: c.z, lx: c.x, ly: 0, lz: c.z, f: 0 }); if (a.local) this.me = newBody(c.x, c.z); } this.sound.engine?.(0); }
  setRd(rd) {
    const prev = this.rd; this.rd = rd; if (rd.map === 'woods') this.hunt(rd); if ((rd.map === 'kart') !== this.kart && rd.phase !== 'end') this.swap(rd.map === 'kart'); const same = prev.n === rd.n; rd.melt = same && prev.melt || {}; rd.fix = same && prev.fix || {}; if (rd.map === 'last') rd.toss = same && prev.toss || []; if (rd.map === 'snow') { Fight.teams(this, rd); if (rd.phase === 'run') rd.sum ??= [0, 0]; } const isNew = prev.phase !== rd.phase || prev.n !== rd.n; if (!isNew) { if (rd.map === 'cook') Chef.sync(this, rd); if (rd.map === 'moon') Trace.sync(this, rd); return this.ui.rd?.(rd, false); } if (rd.map === 'tail') this.setTails(rd); if (this.kart) Drive.phase(this, rd); if (rd.map === 'last') Lob.phase(this, rd); if (rd.map === 'octo') Dive.phase(this, rd); if (rd.map === 'hide') Prowl.phase(this, rd); else if (prev.map === 'hide') for (const a of this.stage.av.map.values()) { a.spook = 0; a.form = -1; } if (rd.map === 'gulp') Munch.phase(this, rd); else if (prev.map === 'gulp') Munch.fresh(this); if (rd.map === 'cook') Chef.phase(this, rd); else if (prev.map === 'cook') Chef.fresh(this); if (rd.map === 'moon') Trace.phase(this, rd); else if (this.land) Trace.fresh(this); if (rd.map === 'snow') { Fight.phase(this, rd); if (rd.phase === 'run') Fight.teams(this, rd); } else for (const a of this.stage.av.map.values()) if (a.team !== undefined) { a.team = undefined; a.snow = a.safe = 0; this.stage.av.label(a); }
    this.fired = {}; if (rd.phase === 'intro') { this.ammo = 0; this.balls = []; if (this.me) this.me.giant = this.me.fast = 0; this.sound.play(this.kart && rd.n === rd.total && rd.n > 1 ? 'horn' : 'card'); }
    if (rd.phase === 'decide') { this.stage.setChoices(rd.c); this.sound.play('go'); }
    if (rd.phase === 'run') { const r = rd.res?.[this.id], good = !!r && r[0] === rd.answer; if (this.me && !this.kart) Object.assign(this.me, { good, cush: good ? 1 : 0, steps: [], patch: null }); if (!this.kart) this.sound.play('go'); }
    if (rd.phase === 'rest') { for (const [id, r] of Object.entries(rd.live || {})) this.score.set(+id, r[1]); this.sound.play(!this.id || (this.kart ? rd.live?.[this.id]?.[2] <= 3 : rd.win?.includes(this.id)) ? (this.kart ? 'finish' : 'good') : 'gong'); const w = rd.win?.map(id => this.stage.av.map.get(id)).filter(Boolean) || []; for (const a of w.slice(0, 5)) { this.stage.fx.confetti(a.x, a.y + 1.5, a.z, 60); a.emote = 5; a.emoteT = 1.9; } }
    if (rd.phase === 'lock') { this.gifts = []; this.sound.play('drum'); }
    if (rd.phase === 'reveal') { const r = rd.res?.[this.id]; if ((rd.map === 'door' || rd.map === 'roll') && this.me && r) this.me.side = r[0];      // 어느 문이었는지는 서버 판정을 따른다
      for (const [id, r] of Object.entries(rd.res || {})) { this.score.set(+id, r[2]); const a = this.stage.av.map.get(+id); if (a) a.ghost = !!r[4]; } let b = 0; this.leader = null; for (const [id, s] of this.score) if (s > b && this.stage.av.map.has(id)) { b = s; this.leader = id; } }
    this.sound.scene?.(rd); if (rd.phase === 'end') { this.sound.engine?.(0); this.sound.play('fanfare'); }
    this.ui.rd?.(rd, true);
  }
  // 오늘의 황금 도토리. 찾은 것은 이 기기에만 적어 둔다
  hunt(rd) { const day = Math.floor((this.now() + 9 * 36e5) / 864e5); rd.acorns = Woods.acorns(day); let l = []; try { const o = JSON.parse(localStorage.getItem('malang.acorn')); if (o?.day === day) l = o.l; } catch {} this.day = day; this.stage.woods.found = new Set(l); }
  glade(me, a, now) {
    const { rd, stage, sound } = this; if (now - (this.kickAt || 0) > 220 && !me.ride) { const k = Woods.kick(me, rd.ball, now); if (k) { this.kickAt = now; rd.ball = { ...k, at: now, by: this.id }; rd.ball.goal = Woods.goalOf(rd.ball); this.net.send({ t: 'kick', ...k }); sound.play('bonk', .5); stage.fx.puff(Woods.FIELD.x + k.x, .3, Woods.FIELD.z + k.z, 5); } }
    rd.acorns.forEach((o, i) => { const f = stage.woods.found; if (f.has(i) || Math.hypot(o.x - me.x, o.z - me.z) > 1.25 || Math.abs(o.y - .7 - me.y) > 1.7) return; f.add(i); try { localStorage.setItem('malang.acorn', JSON.stringify({ day: this.day, l: [...f] })); } catch {} stage.fx.confetti(o.x, o.y, o.z, 34, 6); stage.fx.ring(o.x, o.y, o.z, 2.4, .5, '#ffe14a'); sound.play(f.size === Woods.ACORNS ? 'fanfare' : 'pick'); this.ui.acorn?.(f.size); });
  }
  once(k, f) { if (!this.fired[k]) { this.fired[k] = 1; f(); } }
  frame(dt, view) {
    const now = this.now(), { rd, me, stage, sound } = this, av = stage.av, a = av.map.get(this.id);
    if (this.kart && me && a) Drive.frame(this, dt, now, a);
    else if (me && a) {
      const inp = this.input.read(), duel = rd.map === 'snow', dive = rd.map === 'octo', prowl = rd.map === 'hide', munch = rd.map === 'gulp', chef = rd.map === 'cook', trace = rd.map === 'moon', lob = rd.map === 'last', quiet = rd.phase === 'end' || ((duel || dive || prowl || munch || chef || trace) && rd.phase === 'rest'); if (quiet) { inp.x = inp.z = 0; inp.jump = inp.dash = false; } if (duel && me.team === 1) { inp.x = -inp.x; inp.z = -inp.z; } if (dive) { Dive.turn(this, inp); Dive.aim(this, inp, me, rd, now); } if (prowl) Prowl.aim(this, inp, me, rd, now); if (lob) Lob.steer(this, inp, me, rd, now);
      const hunt = rd.map === 'tail' && rd.phase === 'run' && now > rd.runAt + READY, prey = [...this.tails.values()]; me.tn = this.tails.get(this.id)?.h.length || 0;
      if (hunt && inp.dash && me.dashCd <= 0) { const q = nearest(prey, this.id, me.x, me.y, me.z, now, 3.6); if (q) { me.r = Math.atan2(q.x - me.x, q.z - me.z); inp.x = inp.z = 0; } this.reach = now + 420; }      // 가까운 꼬리 쪽으로 몸을 던져 준다
      const way = { x: inp.x, z: inp.z }; let left = Math.min(dt, .1); while (left > 1e-4) { const h = Math.min(1 / 60, left); step(me, inp, rd, now - (left - h) * 1000, h); inp.jump = inp.dash = false; left -= h; }
      if (rd.map === 'woods') this.glade(me, a, now); if (duel) Fight.frame(this, dt, now, me, a, inp); if (dive) Dive.frame(this, now, me, a); if (prowl) Prowl.frame(this, dt, now, me, a); if (munch) Munch.frame(this, dt, now, me, a); if (chef) Chef.frame(this, dt, now, me, a, way); if (trace) Trace.frame(this, dt, now, me, a); if (lob) Lob.frame(this, now, me, a);
      if (hunt && now < this.reach) { const q = nearest(prey, this.id, me.x, me.y, me.z, now); if (q) { this.reach = 0; this.net.send({ t: 'pull', id: q.id }); } }
      if (hunt) for (let i = 0; i < flyCount(rd); i++) if (!rd.got?.includes(i) && now - (this.fired['f' + i] || 0) > 600) { const f = flyAt(rd, i, now); if (Math.hypot(f.x - me.x, f.z - me.z) < 1.35 && Math.abs(f.y - me.y) < 2.2) { this.fired['f' + i] = now; this.net.send({ t: 'fly', i }); } }
      if (inp.ball && !duel && !dive && !prowl && !munch && !chef && !trace && (this.ammo > 0 || a.ghost)) { this.ammo = Math.max(0, this.ammo - 1); this.net.send({ t: 'ball', r: me.r }); this.ui.item?.(null, this.ammo); }
      if (inp.emote !== null && rd.phase === 'think') this.ui.pick(inp.emote); else if (inp.emote !== null) this.net.send({ t: 'emote', e: inp.emote });
      for (const o of av.map.values()) { if (o === a || (o.f | a.f) & (F.SWIM | F.SPLAT) || (prowl && rd.phase === 'run' && (me.spook || o.spook)) || ((munch || trace) && rd.phase !== 'think' && rd.phase !== 'reveal')) continue; const ox = me.x - o.x, oz = me.z - o.z, d = Math.hypot(ox, oz), min = RADIUS * 2 * (me.giant > 0 || o.f & F.GIANT ? 1.5 : 1.08); if (d > min || d < .001 || Math.abs(me.y - o.y) > 1.2 || me.swim) continue; const k = (min - d) * (me.giant > 0 ? .15 : .55); me.x += ox / d * k; me.z += oz / d * k; if (Math.hypot(me.vx, me.vz) > 3 && now - (o.touch || 0) > 260) { o.touch = now; av.bump(o.id, 3); av.bump(this.id, 3); } if (me.dashT > 0 && !((prowl || chef) && rd.phase === 'run') && now - (this.hitAt || 0) > 240) { this.hitAt = now; this.net.send({ t: 'hit', id: o.id, dx: -ox, dz: -oz }); } }
      if (rd.phase === 'decide') for (const g of this.gifts) if (Math.hypot(g.x - me.x, g.z - me.z) < 1.25 && me.y < 1.2 && now - (g.asked || 0) > 500) { g.asked = now; this.net.send({ t: 'pick', i: g.i }); }
      for (const b of this.balls) if (b.by !== this.id && !b.done && me.giant <= 0 && ballHits(b, now, me)) { b.done = true; me.frozen = 1.4; me.vx = me.vz = 0; sound.play('freeze'); }
      for (const e of me.ev.splice(0)) { if (e === 'splash') { stage.fx.splash(me.x, me.z, 1.4); stage.shake = 1; sound.play('pit'); } else if (e === 'land') { stage.fx.puff(me.x, rd.map === 'floor' || rd.map === 'door' ? 0 : me.y, me.z, rd.map === 'moon' ? 9 : 5); sound.play('land', .7); } else if (e === 'honk') { sound.play('honk'); stage.shake = .7; av.bump(this.id, 6); } else if (e === 'bonk') { sound.play('bonk'); stage.shake = .8; } else if (e === 'splat') { sound.play('splat'); stage.shake = 1; av.bump(this.id, 6); } else if (e === 'burst') { sound.play('dash'); stage.shake = 1.2; } else if (e === 'boing') { sound.play('boing'); av.bump(this.id, 6); } else if (e === 'cush') { sound.play('boing'); sound.play('pick'); stage.fx.ring(me.x, me.y + .2, me.z, 3, .6, '#ffe14a'); stage.fx.confetti(me.x, me.y + .5, me.z, 24, 5); av.bump(this.id, 6); } else if (e !== 'respawn') sound.play({ whee: 'splash', juice: 'splat', leap: 'boing', shot: 'burst', slide: 'slip', gunin: 'drop', hopp: 'boing' }[e] || e); }
      if (me.patch) { this.net.send({ t: 'fix', l: me.patch.l }); me.patch = null; }
      a.x = me.x; a.y = me.y; a.z = me.z; a.r = me.r; a.f = flagsOf(me, a.ghost);
      const p = [me.x, me.y, me.z].map(v => Math.round(v * 100)), key = p.map(v => Math.round(v / 5)) + ',' + a.f; if (now - this.sent > SEND && (key !== this.last || me.steps?.length)) { this.sent = now; this.last = key; this.net.send({ t: 'm', p: [...p, Math.round(me.r * 100), a.f & SENT], ...(me.steps?.length && { s: me.steps.splice(0) }) }); }
    }
    this.balls = this.balls.filter(b => now - b.at < 1200 && !b.done);
    if (rd.phase === 'decide' || rd.phase === 'think' || rd.phase === 'run') { const s = Math.ceil(((rd.phase === 'think' ? rd.thinkEnd : rd.runEnd || rd.lockAt) - now) / 1000); if (s <= 3 && s > 0 && !(this.kart && rd.phase === 'run')) this.once(rd.phase + s, () => sound.play('tick')); }
    if (rd.phase === 'reveal' && now > rd.revealAt) { this.once('fall', () => { sound.play({ door: 'burst', roll: 'slip', last: 'card', tail: 'card', kart: 'card', snow: 'card', octo: 'card', hide: 'card', gulp: 'card', cook: 'card', moon: 'card' }[rd.map] || 'crumble'); if (rd.map !== 'last' && rd.map !== 'tail' && rd.map !== 'snow' && rd.map !== 'octo' && rd.map !== 'hide' && rd.map !== 'gulp' && rd.map !== 'cook' && rd.map !== 'moon' && !this.kart) stage.shake = 1.4; }); if (now > rd.revealAt + 1300) this.once('res', () => { const r = rd.res?.[this.id], ok = r && r[0] === rd.answer; sound.play(ok || !r ? 'good' : 'bad'); if (ok && me) stage.fx.confetti(a.x, (this.kart ? a.y : 0) + 1.5, a.z, 70); for (const o of av.map.values()) if (rd.res?.[o.id]?.[0] === rd.answer && o.bot) { o.emote = [0, 1, 5][o.id % 3]; o.emoteT = o.id % 6 ? 0 : 1.9; } this.ui.judged?.(rd, r); }); }
    stage.frame(dt, now, { rd, gifts: this.gifts, balls: this.balls, view, me, tails: this.tails, race: this.race, war: this.war, lob: this.lob, land: this.land, tips: this.tips, leader: (rd.map === 'gulp' || rd.map === 'moon') && (rd.phase === 'run' || rd.phase === 'rest') ? rd.phase === 'rest' ? rd.win?.[0] : this.big : rd.map === 'tail' && (rd.phase === 'run' || rd.phase === 'rest') ? this.king : this.leader, cb: (s, k) => sound.play(s, k) });
    this.ui.tick?.(now, rd, me);
  }
}
