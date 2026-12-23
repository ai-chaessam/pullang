// 한 판을 화면과 이어 준다. 혼자 하기와 온라인 방이 같은 코드를 쓴다.
import { step, newBody, flagsOf, F, SENT, RADIUS } from './core/physics.js';
import { ballHits } from './core/game.js';
const SEND = 190;            // 내 위치는 이 간격(밀리초)보다 자주 보내지 않는다
export class Play {
  constructor(stage, input, sound, ui) { Object.assign(this, { stage, input, sound, ui }); this.reset(); }
  reset() { this.stage.av.clear(); this.people = new Map(); this.end = null; this.rd = { phase: 'lobby' }; this.gifts = []; this.balls = []; this.me = null; this.id = null; this.score = new Map(); this.leader = null; this.sent = 0; this.last = ''; this.ammo = 0; this.fired = {}; }
  open(net) { this.net = net; }
  close() { this.net?.close(); this.net = null; this.reset(); }
  now() { return this.net ? this.net.now() : Date.now(); }
  on(m) {
    const av = this.stage.av, snd = this.sound;
    switch (m.t) {
      case 'welcome': av.clear(); this.people.clear(); this.me = null; this.end = m.end; this.id = m.you; this.gifts = m.gifts || []; for (const p of m.players) this.join(p); this.setRd(m.rd); this.rd.melt = m.melt || {}; this.rd.fix = m.fix || {}; this.ui.welcome?.(m); break;
      case 'join': this.join(m.p); this.ui.people?.(); break;
      case 'leave': av.remove(m.id); this.people.delete(m.id); this.ui.people?.(); break;
      case 'p': for (let i = 0; i < m.l.length; i += 6) { const [id, x, y, z, r, f] = m.l.slice(i, i + 6), a = av.map.get(id); if (!a) continue; a.ghost = !!(f & F.GHOST); if (a.local) continue; const splash = (f & F.SWIM) && !(a.lf & F.SWIM); a.lf = f; if (a.buf.length > 30) a.buf.splice(0, 20); a.buf.push({ t: m.s, x: x / 100, y: y / 100, z: z / 100, r: r / 100, f }); if (splash) { this.stage.fx.splash(x / 100, z / 100, .8); snd.play('pit', .5); } } break;
      case 'rd': this.setRd(m.rd); break;
      case 'hit': { const a = av.map.get(m.id); if (!a) break; av.bump(m.id, 8); av.bump(m.by, 5); this.stage.fx.puff(a.x, a.y + .6, a.z, 7); snd.play('hit', m.id === this.id || m.by === this.id ? 1 : .35); if (m.id === this.id) { Object.assign(this.me, { vx: m.dx, vz: m.dz, vy: 4.5, ground: false }); this.stage.shake = .8; } break; }
      case 'melt': { const o = this.rd.melt; for (let i = 0; i < m.l.length; i += 2) if (!(o[m.l[i]] <= m.l[i + 1])) o[m.l[i]] = m.l[i + 1]; break; }
      case 'fix': { for (const i of m.l) this.rd.fix[i] = m.at; const a = av.map.get(m.id); if (a && m.id !== this.id) this.stage.fx.ring(a.x, a.y + .2, a.z, 2.4, .5, '#ffe14a'); break; }
      case 'out': this.rd.left = m.left; this.ui.out?.(m); break;
      case 'ball': this.balls.push(m); snd.play('throw', .6); break;
      case 'gifts': this.gifts = m.l; break;
      case 'got': { const g = this.gifts.find(g => g.i === m.i); this.gifts = this.gifts.filter(g => g.i !== m.i); if (g) this.stage.fx.confetti(g.x, 1, g.z, 16, 5); if (m.id === this.id) { snd.play('pick'); if (m.item === 'giant') this.me.giant = 8; if (m.item === 'fast') this.me.fast = 8; if (m.item === 'ball') this.ammo = 3; this.ui.item?.(m.item, this.ammo); } break; }
      case 'emote': { const a = av.map.get(m.id); if (a) { a.emote = m.e; a.emoteT = 1.9; } break; }
      case 'end': this.end = m.end; break;
      default: this.ui.msg?.(m);
    }
  }
  // 결과 화면에서 줄 세웠던 말랑이들을 다시 판 위로
  restore() { this.stage.av.clear(); for (const p of this.people.values()) this.join(p); this.score.clear(); this.leader = null; }
  join(p) { this.people.set(p.id, p); if (this.rd.phase === 'end') return; const me = p.id === this.id, a = this.stage.av.add(p, me); a.local = me; this.score.set(p.id, p.score || 0); if (me && !this.me) { this.me = newBody(p.x, p.z); this.me.y = p.y; if (p.f & F.SWIM) this.me.swim = true; } }
  setRd(rd) {
    const prev = this.rd; this.rd = rd; const same = prev.n === rd.n; rd.melt = same && prev.melt || {}; rd.fix = same && prev.fix || {}; const isNew = prev.phase !== rd.phase || prev.n !== rd.n; if (!isNew) return this.ui.rd?.(rd, false);
    this.fired = {}; if (rd.phase === 'intro') { this.ammo = 0; this.balls = []; if (this.me) this.me.giant = this.me.fast = 0; this.sound.play('card'); }
    if (rd.phase === 'decide') { this.stage.setChoices(rd.c); this.sound.play('go'); this.sound.setMood('run'); }
    if (rd.phase === 'run') { const r = rd.res?.[this.id], good = !!r && r[0] === rd.answer; if (this.me) Object.assign(this.me, { good, cush: good ? 1 : 0, steps: [], patch: null }); this.sound.play('go'); this.sound.setMood('run'); }
    if (rd.phase === 'rest') { this.sound.setMood('calm'); for (const [id, r] of Object.entries(rd.live || {})) this.score.set(+id, r[1]); this.sound.play(!this.id || rd.win?.includes(this.id) ? 'good' : 'gong'); const w = rd.win?.map(id => this.stage.av.map.get(id)).filter(Boolean) || []; for (const a of w.slice(0, 5)) { this.stage.fx.confetti(a.x, a.y + 1.5, a.z, 60); a.emote = 5; a.emoteT = 1.9; } }
    if (rd.phase === 'lock') { this.gifts = []; this.sound.setMood('off'); this.sound.play('drum'); }
    if (rd.phase === 'reveal') { const r = rd.res?.[this.id]; if ((rd.map === 'door' || rd.map === 'roll') && this.me && r) this.me.side = r[0];      // 어느 문이었는지는 서버 판정을 따른다
      for (const [id, r] of Object.entries(rd.res || {})) { this.score.set(+id, r[2]); const a = this.stage.av.map.get(+id); if (a) a.ghost = !!r[4]; } let b = 0; this.leader = null; for (const [id, s] of this.score) if (s > b && this.stage.av.map.has(id)) { b = s; this.leader = id; } }
    if (rd.phase === 'lobby' || rd.phase === 'end') this.sound.setMood('calm'); if (rd.phase === 'end') this.sound.play('fanfare');
    this.ui.rd?.(rd, true);
  }
  once(k, f) { if (!this.fired[k]) { this.fired[k] = 1; f(); } }
  frame(dt, view) {
    const now = this.now(), { rd, me, stage, sound } = this, av = stage.av, a = av.map.get(this.id);
    if (me && a) {
      const inp = this.input.read(), quiet = rd.phase === 'end'; if (quiet) inp.x = inp.z = 0;
      let left = Math.min(dt, .1); while (left > 1e-4) { const h = Math.min(1 / 60, left); step(me, inp, rd, now - (left - h) * 1000, h); inp.jump = inp.dash = false; left -= h; }
      if (inp.ball && (this.ammo > 0 || a.ghost)) { this.ammo = Math.max(0, this.ammo - 1); this.net.send({ t: 'ball', r: me.r }); this.ui.item?.(null, this.ammo); }
      if (inp.emote !== null && rd.phase === 'think') this.ui.pick(inp.emote); else if (inp.emote !== null) this.net.send({ t: 'emote', e: inp.emote });
      for (const o of av.map.values()) { if (o === a || (o.f | a.f) & (F.SWIM | F.SPLAT)) continue; const ox = me.x - o.x, oz = me.z - o.z, d = Math.hypot(ox, oz), min = RADIUS * 2 * (me.giant > 0 || o.f & F.GIANT ? 1.5 : 1.08); if (d > min || d < .001 || Math.abs(me.y - o.y) > 1.2 || me.swim) continue; const k = (min - d) * (me.giant > 0 ? .15 : .55); me.x += ox / d * k; me.z += oz / d * k; if (Math.hypot(me.vx, me.vz) > 3 && now - (o.touch || 0) > 260) { o.touch = now; av.bump(o.id, 3); av.bump(this.id, 3); } if (me.dashT > 0 && now - (this.hitAt || 0) > 240) { this.hitAt = now; this.net.send({ t: 'hit', id: o.id, dx: -ox, dz: -oz }); } }
      if (rd.phase === 'decide') for (const g of this.gifts) if (Math.hypot(g.x - me.x, g.z - me.z) < 1.25 && me.y < 1.2 && now - (g.asked || 0) > 500) { g.asked = now; this.net.send({ t: 'pick', i: g.i }); }
      for (const b of this.balls) if (b.by !== this.id && !b.done && me.giant <= 0 && ballHits(b, now, me)) { b.done = true; me.frozen = 1.4; me.vx = me.vz = 0; sound.play('freeze'); }
      for (const e of me.ev.splice(0)) { if (e === 'splash') { stage.fx.splash(me.x, me.z, 1.4); stage.shake = 1; sound.play('pit'); } else if (e === 'land') { stage.fx.puff(me.x, rd.map === 'roll' || rd.map === 'last' ? me.y : 0, me.z, 5); sound.play('land', .7); } else if (e === 'bonk') { sound.play('bonk'); stage.shake = .8; } else if (e === 'splat') { sound.play('splat'); stage.shake = 1; av.bump(this.id, 6); } else if (e === 'burst') { sound.play('dash'); stage.shake = 1.2; } else if (e === 'boing') { sound.play('boing'); av.bump(this.id, 6); } else if (e === 'cush') { sound.play('boing'); sound.play('pick'); stage.fx.ring(me.x, me.y + .2, me.z, 3, .6, '#ffe14a'); stage.fx.confetti(me.x, me.y + .5, me.z, 24, 5); av.bump(this.id, 6); } else if (e !== 'respawn') sound.play(e); }
      if (me.patch) { this.net.send({ t: 'fix', l: me.patch.l }); me.patch = null; }
      a.x = me.x; a.y = me.y; a.z = me.z; a.r = me.r; a.f = flagsOf(me, a.ghost);
      const p = [me.x, me.y, me.z].map(v => Math.round(v * 100)), key = p.map(v => Math.round(v / 5)) + ',' + a.f; if (now - this.sent > SEND && (key !== this.last || me.steps?.length)) { this.sent = now; this.last = key; this.net.send({ t: 'm', p: [...p, Math.round(me.r * 100), a.f & SENT], ...(me.steps?.length && { s: me.steps.splice(0) }) }); }
    }
    this.balls = this.balls.filter(b => now - b.at < 1200 && !b.done);
    if (rd.phase === 'decide' || rd.phase === 'think' || rd.phase === 'run') { const s = Math.ceil(((rd.phase === 'think' ? rd.thinkEnd : rd.runEnd || rd.lockAt) - now) / 1000); if (s <= 3 && s > 0) this.once(rd.phase + s, () => sound.play('tick')); }
    if (rd.phase === 'reveal' && now > rd.revealAt) { this.once('fall', () => { sound.play({ door: 'burst', roll: 'slip', last: 'card' }[rd.map] || 'crumble'); if (rd.map !== 'last') stage.shake = 1.4; }); if (now > rd.revealAt + 1300) this.once('res', () => { const r = rd.res?.[this.id], ok = r && r[0] === rd.answer; sound.play(ok || !r ? 'good' : 'bad'); if (ok && me) stage.fx.confetti(me.x, 1.5, me.z, 70); for (const o of av.map.values()) if (rd.res?.[o.id]?.[0] === rd.answer && o.bot) { o.emote = [0, 1, 5][o.id % 3]; o.emoteT = o.id % 6 ? 0 : 1.9; } this.ui.judged?.(rd, r); }); }
    stage.frame(dt, now, { rd, gifts: this.gifts, balls: this.balls, view, me, leader: this.leader, cb: s => sound.play(s) });
    this.ui.tick?.(now, rd, me);
  }
}
