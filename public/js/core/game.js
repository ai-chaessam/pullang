// 게임 진행. 온라인 방(Durable Object)과 혼자 하기(브라우저)가 이 파일을 함께 쓴다.
import { layoutOf, tileAt, fallTime, barAngle, barOn, GIMMICKS, SEA_Y } from './layout.js';
import { newBody, step, respawn, flagsOf, F, SENT, RADIUS } from './physics.js';
import * as Door from './door.js';
import * as Roll from './roll.js';
import * as Cake from './cake.js';
import * as Yard from './yard.js';
import * as Race from './race.js';
import * as Snow from './snow.js';
import * as Battle from './battle.js';
import * as Octo from './octo.js';
import * as Raid from './raid.js';
import * as Hide from './hide.js';
import * as Spook from './spook.js';
import * as Gulp from './gulp.js';
import * as Feast from './feast.js';
import * as Cook from './cook.js';
import * as Diner from './diner.js';
import * as Dodge from './dodge.js';
import * as Moon from './moon.js';
import * as Lunar from './lunar.js';
import { KART_GIMMICKS } from './kart.js';
import { titleOf } from './report.js';
import { cleanWear, randomWear, jellyOf } from './wear.js';
import { UNIT_BY_ID } from './units.js';
import { cleanOwn, isOwn } from './own.js';

export const KINDS = ['star', 'flower', 'fish', 'mochi', 'glitter', 'cheese', 'pudding', 'slime', 'galaxy', 'cloud', 'dino', 'unicorn', 'melon', 'fox', 'axol', 'capy', 'panda', 'bee', 'shark', 'cat'];      // 저장되는 이름이라 바꾸지 않고 뒤에 잇는다
export const KIND_NAMES = { star: '별젤리', flower: '꽃젤리', fish: '물고기젤리', mochi: '찹쌀떡', glitter: '반짝이', cheese: '치즈', pudding: '푸딩', slime: '슬라임', galaxy: '은하수', cloud: '구름', dino: '아기 공룡', unicorn: '유니콘', melon: '수박', fox: '구미호', axol: '우파루파', capy: '카피바라', panda: '판다', bee: '꿀벌', shark: '상어', cat: '고양이' };
const ADJ = ['용감한', '신나는', '졸린', '배고픈', '번개', '반짝', '포근한', '씩씩한', '느긋한', '수줍은', '엉뚱한', '날쌘', '말랑한', '든든한', '웃는', '춤추는'];
export const randomName = (kind, rnd = Math.random) => `${ADJ[Math.floor(rnd() * ADJ.length)]} ${KIND_NAMES[kind]}`;
export const BEST_HUE = { star: 4, flower: 2, fish: 5, mochi: 9, glitter: 8, cheese: 1, pudding: 0, slime: 3, galaxy: 7, cloud: 5, dino: 6, unicorn: 9, melon: 0, fox: 1, axol: 7, capy: 1, panda: 9, bee: 2, shark: 5, cat: 9 };   // 원화에 그린 색
export const HUES = 10, EMOTES = 6, MAX_PLAYERS = 45;
const BAD = /시발|씨발|씨바|ㅅㅂ|ㅂㅅ|병신|개새|새끼|ㅈㄴ|존나|좆|지랄|닥쳐|꺼져|미친|fuck|shit|sex|섹스|보지|자지|느금|엠창|한남|한녀|장애인/i;

export const DEFAULTS = { units: ['5-2-1', '5-2-2', '5-2-3', '5-2-4', '5-2-5', '5-2-6'], count: 10, time: 20, mode: 'score', gimmick: true, bots: 0, first: true, map: 'floor' };
export const MAP_IDS = ['floor', 'door', 'roll', 'last', 'tail', 'kart', 'snow', 'octo', 'hide', 'gulp', 'cook', 'moon'];
export const LISTEN = ['tv', 'me', 'off'];                 // 영어 듣기: 큰 화면에서, 각자 기기에서, 빼기
export const isArena = map => map === 'last' || map === 'tail' || map === 'kart' || map === 'snow' || map === 'octo' || map === 'hide' || map === 'gulp' || map === 'cook' || map === 'moon';         // 답을 먼저 고르고 나서 한바탕 노는 맵
const COURSE = { door: Door, roll: Roll, last: Cake, tail: Yard, snow: Snow, octo: Octo, hide: Hide, gulp: Gulp, cook: Cook, moon: Moon }, GIMS = { floor: GIMMICKS, door: Door.DOOR_GIMMICKS, roll: Roll.ROLL_GIMMICKS, last: Cake.CAKE_GIMMICKS, tail: Yard.YARD_GIMMICKS, kart: KART_GIMMICKS, snow: Snow.SNOW_GIMMICKS, octo: Octo.OCTO_GIMMICKS, hide: Hide.HIDE_GIMMICKS, gulp: Gulp.GULP_GIMMICKS, cook: Cook.COOK_GIMMICKS, moon: Moon.MOON_GIMMICKS };
export const gimmickOf = rd => (GIMS[rd.map] || GIMMICKS)[rd.gimmick] || GIMMICKS.none;
export function cleanSettings(s = {}) {
  const pick = (v, list, d) => list.includes(v) ? v : d;
  const want = [...new Set(Array.isArray(s.units) ? s.units : DEFAULTS.units)].filter(u => typeof u === 'string'), ty = (Array.isArray(s.types) ? s.types : []).filter(Array.isArray); let own = cleanOwn(s.own, ty.length ? ty.map(t => t[0]) : want);
  const len = u => own.find(o => o.id === u)?.qs.length || (Object.hasOwn(UNIT_BY_ID, u) ? UNIT_BY_ID[u].n : 0); let units = want.filter(len);
  const types = ty.filter(t => Number.isInteger(t[1]) && t[1] >= 0 && t[1] < len(t[0])).slice(0, 20).map(([u, i]) => [u, i]);
  if (types.length) units = [...new Set(types.map(t => t[0]))];
  if (!units.length) units = [...DEFAULTS.units];
  own = own.filter(o => units.includes(o.id)); const sum = own.reduce((n, o) => n + o.qs.length, 0);
  const map = pick(s.map, MAP_IDS, 'floor');
  return { map, units, ...(own.length && { own }), count: units.every(isOwn) ? Math.max(1, Math.min(sum, s.count | 0 || sum)) : pick(s.count, [5, 10, 15, 20], 10), time: pick(s.time, [12, 20, 30], 20),
    mode: map !== 'floor' ? 'score' : pick(s.mode, ['score', 'survive'], 'score'), gimmick: s.gimmick !== false, first: isArena(map) || s.first !== false, listen: pick(s.listen, LISTEN, 'tv'), ...(types.length && { types }), bots: Math.max(0, Math.min(30, s.bots | 0)) };
}
export function cleanName(n, kind) {
  n = String(n || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 10);
  return !n || BAD.test(n.replace(/\s/g, '')) ? randomName(kind) : n;
}

const INTRO = 3600, LOCK = 2600, REVEAL = 7200, GRACE = 380, RUN = { floor: 12000, door: 14000, roll: 16000, last: 0, tail: 0, kart: 0, snow: 0, octo: 0, hide: 0, gulp: 0, cook: 0, moon: 0 };       // RUN: 답을 고른 뒤 섬이나 문으로 뛰는 시간
const SHOW = 6500, REST = 4300;                     // 마지막 한 마리와 꼬리 뺏기: 정답을 보여 주는 시간, 결과를 보여 주는 시간

const SEAT = ['lobby', 'end', 'intro', 'think', 'reveal'];
// 답을 고른 수와 정답률은 학생으로만 센다. 학생이 하나도 없으면 선생님이라도 센다
const pupils = l => { const h = l.filter(p => !p.bot), k = h.filter(p => !p.boss); return k.length ? k : h; };

export class GameRoom {
  // send(clientId | null, message): null 이면 모두에게
  constructor({ send, now = () => Date.now(), settings, solo = false, report = null, deal }) { if (deal) this.deal = deal;      // deal: 설정을 받아 이번 판의 문제를 내놓는다. 문제 은행은 서버에만 있다(src/quiz)
   
    this.report = report; this.past = new Map(); this.chair = 'chair-' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);      // 선생님 자리의 이름표. 학생은 알 수 없다
    this.send = send; this.now = now; this.solo = solo;
    this.settings = cleanSettings(settings);
    this.clients = new Map(); this.players = new Map(); this.nextId = 1;
    this.rd = { phase: 'lobby', map: this.settings.map, at: now() }; this.last = now(); this.balls = []; this.gifts = []; this.hist = []; this.qs = []; this.qi = 0;
    this.syncBots();
  }

  // ---- 사람 드나들기
  attach(cid) { this.clients.set(cid, { host: false, pid: null }); }
  detach(cid) {
    const c = this.clients.get(cid); if (!c) return; this.clients.delete(cid);
    const p = this.players.get(c.pid); if (!p || p.cid !== cid) return;
    if (this.rd.phase === 'lobby') this.remove(p.id); else { p.gone = this.now(); p.f |= F.AWAY; p.dirty = true; }
  }
  // 하던 도중 나간 사람의 기록은 따로 두었다가, 다시 오면 돌려준다
  remove(id) { const p = this.players.get(id); if (p && !p.bot && p.token && this.playing) this.past.set(p.token, p); if (this.players.delete(id)) { this.send(null, { t: 'leave', id }); Lunar.left(this, id); } }
  get playing() { return this.rd.phase !== 'lobby' && this.rd.phase !== 'end'; }
  get humans() { let n = 0; for (const p of this.players.values()) if (!p.bot) n++; return n; }
  spawnPoint() { if (this.rd.map === 'kart') return Race.spot(this); const M = COURSE[this.rd.map]; if (M) return M.startSpot(this.rd); const L = layoutOf(this.rd), c = L.centers[Math.floor(Math.random() * L.n)], a = Math.random() * 6.28, d = Math.random() * L.R * .7; return [c.x + Math.cos(a) * d, c.z + Math.sin(a) * d]; }
  makePlayer(o) {
    const [x, z] = this.spawnPoint();
    const last = this.rd.map === 'last', late = last && this.rd.phase === 'run';      // 버티는 도중에 들어오면 볼풀에서 시작한다
    const p = { id: this.nextId++, x, y: late ? SEA_Y : last ? Cake.TOP : 0, z, r: 0, f: late ? F.SWIM : 0, out: late ? 1 : 0, score: 0, combo: 0, best: 0, correct: 0, ghost: false, streak: 0, side: -1, sideAt: 0, ans: -1, ms: 0, log: [], ammo: 0, tails: [], chain: [], safe: 0, dmg: 0, saves: 0, held: 0, dirty: true, bot: false, wheels: this.rd.map === 'kart', s0: x, ...o }; if (this.rd.map === 'tail' && this.rd.phase === 'run') p.tails = [p.hue];
    this.players.set(p.id, p); this.enroll(p); return p;
  }
  // 하던 도중에 온 친구를 이번 문제에 끼워 준다
  enroll(p) { if (this.rd.map === 'snow' && this.playing) { Battle.seat(this, p); if (this.rd.phase === 'run') [p.x, p.z] = Snow.homeSpot(this.rd, p.team); } if (this.rd.map === 'hide' && this.playing) Spook.late(this, p); if (this.rd.map === 'gulp' && this.playing) Feast.late(this, p); if (this.rd.map === 'cook' && this.playing) Diner.late(this, p); if (this.rd.map === 'last' && this.rd.phase === 'run') Dodge.late(this, p); if (this.rd.map === 'moon' && this.playing) Lunar.late(this, p); }
  // 튕겼다가 돌아온 친구: 없는 동안 문제나 놀이가 새로 시작했으면 처음 온 친구처럼 끼워 주고, 아니면 하던 그대로 둔다
  comeBack(p, left) {
    if (!this.playing) return; const rd = this.rd, arena = isArena(rd.map), since = arena && (rd.phase === 'run' || rd.phase === 'rest') ? rd.runAt : rd.at, spot = () => { [p.x, p.z] = this.spawnPoint(); p.y = 0; p.f = 0; };
    if (left < since) {
      if (rd.map === 'last') { const late = rd.phase === 'run'; spot(); p.y = late ? SEA_Y : Cake.TOP; p.f = late ? F.SWIM : 0; p.out = 0; p.stay = p.hits = p.backs = 0; p.upAt = 0; } else if (rd.map === 'tail') { spot(); p.chain = []; p.tails = rd.phase === 'run' ? [p.hue] : []; } else if (rd.map === 'octo') { spot(); Object.assign(p, { dmg: 0, saves: 0, held: 0 }); } else if (rd.map === 'kart') { p.gone = left; spot(); p.gone = 0; p.s0 = p.x; p.item = null; } else if (!arena || rd.map === 'hide' || rd.map === 'gulp' || rd.map === 'moon') spot();
      this.enroll(p);
    } else if (rd.map === 'cook') Diner.back(this, p);
    p.dirty = true; this.sendRd();
  }
  pub(p) { return { id: p.id, name: p.name, kind: p.kind, hue: p.hue, x: p.x, y: p.y, z: p.z, r: p.r, f: p.f, score: p.score, combo: p.combo, ghost: p.ghost, bot: p.bot, ...(p.boss && { boss: 1 }), ...(p.wear && { wear: p.wear }), ...(p.team !== undefined && this.rd.map === 'snow' && { team: p.team }) }; }

  join(cid, m) {
    const c = this.clients.get(cid); if (!c) return;
    c.host = !!m.host; const boss = c.host && !!m.seat; if (boss) m = { ...m, token: this.chair, name: '선생님' };      // 선생님이 말랑이로 함께 논다
    if (m.play || boss) {
      let p = m.token && [...this.players.values()].find(p => p.token === m.token);
      if (p) { if (p.cid !== cid && this.clients.has(p.cid)) { this.clients.get(p.cid).pid = null; if (boss) this.greet(p.cid); else this.send(p.cid, { t: 'moved' }); } const left = p.gone; p.cid = cid; p.gone = 0; p.f &= ~F.AWAY; if (left) this.comeBack(p, left); }
      else {
        if (!boss && this.humans >= MAX_PLAYERS) return this.send(cid, { t: 'full' });
        const kind = KINDS.includes(m.kind) ? m.kind : KINDS[0];
        p = this.makePlayer({ cid, ...(this.playing && m.token && ((o) => o && { home: o.home, team: o.team })(this.past.get(m.token))), token: String(m.token || ''), kind, hue: Math.abs(m.hue | 0) % HUES, name: cleanName(m.name, kind), wear: cleanWear(m.wear), sid: boss ? null : m.sid ?? null, no: m.no ?? 0, ...(boss && { boss: true }) });
        const old = p.token && this.past.get(p.token); if (old && this.playing) for (const k of ['score', 'combo', 'best', 'correct', 'ghost', 'streak', 'log']) p[k] = old[k]; this.past.delete(p.token);
        this.send(null, { t: 'join', p: this.pub(p) });
      }
      c.pid = p.id;
    }
    this.greet(cid);
  }
  greet(cid) {
    const c = this.clients.get(cid); this.send(cid, { t: 'welcome', you: c.pid, host: c.host, now: this.now(), players: [...this.players.values()].map(p => this.pub(p)), settings: c.host ? this.settings : { ...this.settings, own: undefined }, rd: this.pubRd(), gifts: this.gifts, melt: this.rd.melt, fix: this.rd.fix, end: this.end, ans: this.players.get(c.pid)?.ans ?? -1 });
  }

  // least: 눈싸움은 두 편이, 숨바꼭질은 술래가 있어야 해서, 사람이 적으면 노는 동안만 로봇 친구를 채운다
  syncBots(least = 0) {
    const want = Math.max(this.settings.bots, least);
    const bots = [...this.players.values()].filter(p => p.bot);
    for (let i = bots.length; i < want; i++) {
      const kind = KINDS[Math.floor(Math.random() * KINDS.length)];
      const p = this.makePlayer({ bot: true, kind, hue: Math.random() < .6 ? BEST_HUE[kind] : Math.floor(Math.random() * HUES), name: randomName(kind), wear: randomWear() });
      p.ai = { skill: .5 + Math.random() * .4, tx: p.x, tz: p.z, think: 0, choice: null, input: { x: 0, z: 0 } }; if (p.wheels) p.body = Race.botBody(p); else { p.body = newBody(p.x, p.z); p.body.y = p.y; if (p.out) p.body.swim = true; }
      this.send(null, { t: 'join', p: this.pub(p) });
    }
    for (const p of bots.slice(want)) this.remove(p.id);
  }

  // ---- 메시지
  onMsg(cid, m) {
    const c = this.clients.get(cid); if (!c || !m) return;
    const p = this.players.get(c.pid), now = this.now(), rd = this.rd;
    switch (m.t) {
      case 'ping': return this.send(cid, { t: 'pong', c: m.c, s: now });
      case 'join': return this.join(cid, m);
      case 'm': {
        if (!p || !Array.isArray(m.p)) return;
        const [x, y, z, r, f] = m.p; if (![x, y, z, r].every(Number.isFinite)) return; if (rd.map === 'kart') return Race.moved(this, p, m.p);
        p.x = Math.max(-40, Math.min(40, x / 100)); p.y = Math.max(-9, Math.min(20, y / 100)); p.z = Math.max(rd.map === 'door' ? -1000 : -40, Math.min(40, z / 100)); p.r = r / 100; p.f = f & SENT; p.dirty = true; if (rd.phase === 'run' && rd.map === 'last') { if (Array.isArray(m.s)) Dodge.stepOn(this, p, m.s); if (f & F.SWIM) Dodge.fell(this, p); } if (m.s && rd.map === 'gulp') Feast.ate(this, p, m.s); if (m.s && rd.map === 'moon') Lunar.path(this, p, m.s);
        const M = COURSE[rd.map]; if (M) { if (rd.phase === 'decide' || (rd.phase === 'lock' && !rd.judged)) { const s = M.sideAt(rd, p.x, p.y, p.z); if (rd.map === 'door' || s >= 0) this.setSide(p, s); if (f & F.SWIM) p.dip = true; } return; }
        if (p.y > -.3 && p.y < .3 && (rd.phase === 'decide' || rd.phase === 'lobby' || (rd.phase === 'lock' && !rd.judged))) {
          const L = layoutOf(rd), g = tileAt(L, p.x, p.z); if (g >= 0) p.side = L.tiles[g].zone;
        }
        return;
      }
      case 'ans': {                          // 섬으로 뛰기 전에 각자 고른 답. 시간 안에는 바꿀 수 있다
        if (!p || rd.phase !== 'think' || !Number.isInteger(m.i) || m.i < 0 || m.i >= this.qs[this.qi].c.length) return;
        p.ans = m.i; p.ms = now - rd.thinkAt; const l = pupils([...this.players.values()].filter(p => !p.gone)), n = l.filter(p => p.ans >= 0).length;
        this.send(null, { t: 'ans', n, of: l.length }); if (n === l.length && rd.thinkEnd > now + 1200) { rd.thinkEnd = now + 1200; this.sendRd(); } return;
      }
      case 'fix': return p && Dodge.patch(this, p, m.l);
      case 'toss': return p && rd.map === 'last' && Dodge.toss(this, p, m);
      case 'pull': return p && this.pull(p, m.id);
      case 'fly': return p && this.fly(p, m.i);
      case 'bub': return p && rd.map === 'kart' && Race.bubble(this, p);
      case 'use': return p && rd.map === 'kart' && Race.use(this, p);
      case 'ungoo': return p && rd.map === 'kart' && Race.wipe(this, p, m.i);
      case 'thr': return p && Battle.toss(this, p, m);
      case 'ouch': return p && (rd.map === 'last' ? Dodge : Battle).ouch(this, p, m);
      case 'king': return p && Battle.shoveKing(this, p, m);
      case 'bop': return p && Raid.bop(this, p, m);
      case 'held': return p && Raid.held(this, p, m);
      case 'morph': return p && Spook.morph(this, p, m);
      case 'nab': return p && Spook.nab(this, p, m);
      case 'thunk': return p && Spook.thunk(this, p, m);
      case 'candy': return p && Spook.sweet(this, p, m);
      case 'chomp': return p && Feast.chomp(this, p, m);
      case 'do': return p && Diner.act(this, p, m.s);
      case 'hit': return p && this.shove(p, m.id, +m.dx || 0, +m.dz || 0);
      case 'ball': return p && this.throwBall(p, m);
      case 'pick': return p && this.pick(p, m.i);
      case 'emote': if (p && now - (p.emoteAt || 0) > 700) { p.emoteAt = now; this.send(null, { t: 'emote', id: p.id, e: Math.abs(m.e | 0) % EMOTES }); } return;
      case 'look': return p && !p.sid && this.dress(p, m);         // 우리 반 학생은 서버(src/worker.js)가 저장된 것을 읽어 입힌다
    }
    if (!c.host) return;
    switch (m.t) {
      case 'settings': if (rd.phase === 'lobby' || rd.phase === 'end') { this.settings = cleanSettings(this.report ? { ...m.s, first: true } : m.s); if (rd.phase === 'lobby' && rd.map !== this.settings.map) { rd.map = this.settings.map; this.fit(); this.sendRd(); } this.syncBots(); this.send(cid, { t: 'settings', s: this.settings }); } return;
      // 선생님이 끼어들거나 구경으로 돌아간다. 문제를 푸는 동안과 놀이가 멈춘 때에만 된다
      case 'seat': if (!SEAT.includes(rd.phase)) return; if (m.on) return this.join(cid, { ...m, host: true, seat: true, play: false }); for (const q of [...this.players.values()]) if (q.boss) { const o = this.clients.get(q.cid); if (o) o.pid = null; this.remove(q.id); } return this.greet(cid);
      case 'start': if (rd.phase === 'lobby' || rd.phase === 'end') this.start(); return;
      case 'lobby': return this.toLobby();
      case 'next': if (rd.phase === 'reveal' || rd.phase === 'rest') { rd.hold = false; rd.nextAt = now; } return;
      case 'hold': if (rd.phase === 'reveal') { rd.hold = !rd.hold; if (!rd.hold) rd.nextAt = Math.max(rd.nextAt, now + 1200); this.sendRd(); } return;
      case 'kick': { const k = this.players.get(m.id); if (k && !k.bot) { this.send(k.cid, { t: 'kicked' }); const kc = this.clients.get(k.cid); if (kc) kc.pid = null; this.remove(k.id); } return; }
    }
  }

  // 놀이가 멈춰 있을 때(대기실, 결과 화면) 말랑이와 입은 것을 바꾼다
  dress(p, m) {
    if (this.playing) return; if (KINDS.includes(m.kind)) p.kind = m.kind; if (Number.isInteger(m.hue)) p.hue = Math.abs(m.hue) % HUES; if (m.wear !== undefined) p.wear = cleanWear(m.wear);
    const r = this.end?.rank.find(r => r.id === p.id); if (r) Object.assign(r, { kind: p.kind, hue: p.hue, wear: p.wear }); this.send(null, { t: 'join', p: this.pub(p) });
  }
  setSide(p, s) { if (s !== p.side) { p.side = s; p.sideAt = this.now(); } }
  shove(from, id, dx, dz) {
    const to = this.players.get(id), now = this.now(); if (!to || to === from || this.rd.map === 'kart' || ((this.rd.map === 'hide' || this.rd.map === 'gulp' || this.rd.map === 'cook' || this.rd.map === 'moon') && this.rd.phase === 'run') || now - (from.hitAt || 0) < 220) return;
    from.hitAt = now;
    const l = Math.hypot(dx, dz) || 1, big = from.f & F.GIANT;
    if ((to.f & F.GIANT) && !big) return;
    const p = big ? 17 : this.rd.map === 'tail' ? 7 : this.rd.map === 'snow' || this.rd.map === 'octo' ? 6 : 11.5; dx = dx / l * p; dz = dz / l * p;
    this.send(null, { t: 'hit', id, by: from.id, dx, dz });
    if (to.bot) { const b = to.body; b.vx = dx; b.vz = dz; b.vy = big ? 7 : 4.5; b.ground = false; }
  }
  throwBall(p, m) {
    const now = this.now();
    if (p.ghost ? now - (p.ballAt || 0) < 2400 : p.ammo <= 0) return;
    if (!p.ghost) p.ammo--; p.ballAt = now;
    const b = { t: 'ball', by: p.id, x: p.x, y: Math.max(0, p.y) + .9, z: p.z, r: +m.r || 0, at: now };
    this.balls.push({ ...b }); this.send(null, b);
  }
  pick(p, i) {
    const k = this.gifts.findIndex(g => g.i === i); if (k < 0) return;
    const g = this.gifts[k]; if (Math.hypot(g.x - p.x, g.z - p.z) > 3) return;
    this.gifts.splice(k, 1);
    const item = ['giant', 'fast', 'ball'][Math.floor(Math.random() * 3)];
    if (item === 'ball') p.ammo = 3;
    if (p.bot) { if (item === 'giant') p.body.giant = 8; if (item === 'fast') p.body.fast = 8; }
    this.send(null, { t: 'got', i, id: p.id, item });
  }

  // ---- 진행
  leave() { if (!this.playing || !this.hist.length) return; this.sendReport(); for (const p of this.players.values()) { const n = p.bot ? 0 : this.jelly(p); if (n) this.send(p.cid, { t: 'jelly', gid: this.gid, n }); } }
  jelly(p) { return jellyOf(p.log, this.hist.map(h => h.a)); }
  toLobby() {
    this.leave(); this.past.clear();
    this.rd = { phase: 'lobby', map: this.settings.map, at: this.now() }; this.gifts = []; this.end = null; this.fit(); this.resetScores();
    for (const p of [...this.players.values()]) if (p.gone) this.remove(p.id);
    this.syncBots(); this.sendRd();
  }
  // 카트 맵으로 들어가거나 나올 때 태우고 내린다
  fit() { if (this.rd.map === 'kart') return Race.board(this); for (const p of this.players.values()) if (p.wheels) { p.wheels = false; p.f &= F.AWAY; p.r = p.y = 0; [p.x, p.z] = this.spawnPoint(); if (this.rd.map === 'last') p.y = Cake.TOP; if (p.bot) { p.body = newBody(p.x, p.z); p.body.y = p.y; } p.dirty = true; } }
  resetScores() { for (const p of this.players.values()) { p.score = p.combo = p.best = p.correct = p.streak = p.ammo = 0; p.log = []; p.ans = -1; p.ghost = false; p.out = 0; p.f &= ~F.GHOST; p.dirty = true; if (p.bot && p.body.swim) respawn(p.body, this.rd, this.now()); } }
  start() {
    this.qs = (this.deal || GameRoom.deal)(this.settings); if (!this.qs.length) return;
    this.qi = -1; this.hist = []; this.end = null; this.past.clear(); this.began = this.now(); this.gid = Math.random().toString(36).slice(2, 12); this.resetScores();
    // 특별 규칙은 처음 한 문제 쉬고, 같은 것이 이어지지 않게
    const all = Object.keys(GIMS[this.settings.map]).filter(g => g !== 'none'); let bag = []; let prev = null;
    this.gims = this.qs.map((_, i) => {
      if (!this.settings.gimmick || i === 0) return 'none';
      if (!bag.length) bag = all.map(g => [Math.random(), g]).sort((a, b) => a[0] - b[0]).map(a => a[1]);
      let g = bag.pop(); if (g === prev && bag.length) { bag.unshift(g); g = bag.pop(); }
      return prev = g;
    });
    this.send(null, { t: 'begin', total: this.qs.length, mode: this.settings.mode });
    this.nextQ();
  }
  nextQ() {
    const now = this.now();
    if (++this.qi >= this.qs.length) return this.finish();
    const first = this.settings.first, thinkAt = now + INTRO, thinkEnd = thinkAt + this.settings.time * 1000, decideAt = first ? thinkEnd : thinkAt, lockAt = decideAt + (first ? RUN[this.settings.map] : this.settings.time * 1000);
    if (this.settings.map === 'snow' || this.settings.map === 'hide' || this.settings.map === 'gulp' || this.settings.map === 'moon') this.syncBots(6 - this.humans); if (this.settings.map === 'cook') this.syncBots(Diner.fill(this)); const n2 = this.qs[this.qi].c.length; if (n2 !== layoutOf(this.rd).n || COURSE[this.settings.map]) for (const p of this.players.values()) p.side = -1;   // 섬이 바뀌면 고른 것도 지운다
    this.rd = { phase: 'intro', map: this.settings.map, n2, ...(this.settings.map === 'last' && { size: Cake.sizeFor([...this.players.values()].filter(p => !p.gone).length), melt: {}, fix: {} }), ...(this.settings.map === 'snow' && { size: Snow.sizeFor([...this.players.values()].filter(p => !p.gone).length) }), ...(this.settings.map === 'hide' && { size: Hide.sizeFor([...this.players.values()].filter(p => !p.gone).length) }), ...(this.settings.map === 'gulp' && { size: Gulp.sizeFor([...this.players.values()].filter(p => !p.gone).length) }), ...(this.settings.map === 'octo' && { size: Octo.sizeFor([...this.players.values()].filter(p => !p.gone).length) }), ...(this.settings.map === 'tail' && { size: Yard.sizeFor([...this.players.values()].filter(p => !p.gone).length) }), n: this.qi + 1, total: this.qs.length, gimmick: this.gims[this.qi], seed: Math.floor(Math.random() * 1e6), at: now, decideAt, lockAt, revealAt: lockAt + LOCK, nextAt: lockAt + LOCK + REVEAL, mode: this.settings.mode, ...(first && { thinkAt, thinkEnd }) };
    for (const p of this.players.values()) { p.ammo = 0; p.dip = false; p.out = 0; p.tails = []; p.chain = []; p.safe = 0; p.ans = -1; p.ms = 0; if (p.bot) { p.body.giant = p.body.fast = 0; if (p.body.swim) respawn(p.body, this.rd, now); p.ai.choice = null; p.ai.sure = false; p.ai.think = decideAt + Math.random() * 1500; } }
    this.fit(); if (this.rd.map === 'kart') Race.lineUp(this, this.rd); if (this.rd.map === 'snow') Battle.sides(this); if (this.rd.map === 'octo') Raid.open(this, this.rd); if (this.rd.map === 'hide') Spook.open(this, this.rd); if (this.rd.map === 'gulp') Feast.open(this); if (this.rd.map === 'cook') Diner.open(this, this.rd); if (this.rd.map === 'moon') Lunar.open(this, this.rd); else this.land = null; this.gifts = []; this.sendRd();
  }
  pubRd() {
    const { judged, giftAt, melt, fix, sweetLeft, ...r } = this.rd, q = this.qs[this.qi];
    if (q && (r.phase === 'think' || r.phase === 'run' || r.phase === 'rest' || r.phase === 'decide' || r.phase === 'lock' || r.phase === 'reveal')) { r.q = q.q; r.c = q.c; r.unit = q.unit; if (q.own) r.own = q.own; if (q.pic) r.pic = q.pic; if (q.say) { r.say = q.say; r.listen = this.settings.listen; } }
    if (['reveal', 'run', 'rest'].includes(r.phase)) { r.answer = q.a; r.why = q.why; r.res = this.res; r.count = this.count; }
    if (r.map === 'snow' && this.playing) { r.team = Battle.teams(this); if (r.phase === 'run') { r.out = Battle.outs(this, this.now()); r.kings = r.kings.map(k => ({ ...k, hit: undefined })); } }
    if (r.map === 'cook' && this.playing) { r.hands = {}; for (const p of this.players.values()) if (p.hand) r.hands[p.id] = p.hand; }
    if (r.map === 'moon' && this.playing) Lunar.pub(this, r);
    if (r.map === 'gulp' && r.phase === 'run') { r.fat = {}; for (const p of this.players.values()) r.fat[p.id] = p.w; }
    if (r.map === 'tail' && (r.phase === 'run' || r.phase === 'rest')) { r.tails = {}; for (const p of this.players.values()) r.tails[p.id] = p.tails; }
    return r;
  }
  sendRd() { this.send(null, { t: 'rd', rd: this.pubRd(), now: this.now() }); }

  // 문에 일찍 닿을수록 최고 30점까지 더 준다
  // 구르는 통에서는 볼풀에 한 번도 안 빠지면 30점
  early(p) { const r = this.rd; if (r.map === 'roll') return p.dip ? 0 : 30; return r.map === 'door' ? Math.round(Math.max(0, Math.min(1, 1 - (p.sideAt - r.decideAt) / (r.lockAt - r.decideAt))) * 6) * 5 : 0; }
  judge() {
    const rd = this.rd, q = this.qs[this.qi], ans = q.a, ps = [...this.players.values()].filter(p => !p.gone);
    rd.judged = true; const first = this.settings.first;
    for (const p of ps) { if (p.bot || !first) p.ans = p.side; if (!p.bot) p.log[this.qi] = [p.ans, p.ms]; }
    const right = ps.filter(p => p.side === ans), rare = ps.length >= 4 && right.length / ps.length <= .34;
    const aliveBefore = ps.filter(p => !p.ghost), saveAll = this.settings.mode === 'survive' && aliveBefore.length && !aliveBefore.some(p => p.side === ans);
    this.res = {};
    for (const p of ps) {
      const ok = p.side === ans; let d = first && !p.bot && p.ans === ans ? 50 : 0, back = 0;      // 혼자 고른 답이 맞으면 50점
      if (p.ans === ans) p.correct++; p.score += d;
      if (ok) { p.combo++; p.best = Math.max(p.best, p.combo); const g = 100 + Math.min(p.combo - 1, 5) * 20 + (rare ? 50 : 0) + this.early(p); d += g; p.score += g; }
      else p.combo = 0;
      if (this.settings.mode === 'survive') {
        if (p.ghost) { p.streak = ok ? p.streak + 1 : 0; if (p.streak >= 2) { p.ghost = false; p.streak = 0; back = 1; } }
        else if (!ok && !saveAll) { p.ghost = true; p.streak = 0; }
      }
      this.res[p.id] = [p.side, d, p.score, p.combo, p.ghost ? 1 : 0, back, p.ans];
    }
    this.count = { by: q.c.map((_, i) => ps.filter(p => p.side === i).length), ok: right.length, n: ps.length, rare: rare && right.length > 0, saveAll };
    const hum = pupils(ps);
    this.hist.push({ q: q.q, c: q.c, a: q.a, why: q.why, unit: q.unit, i: q.i, code: q.code, ...(q.own && { own: q.own }), ...(q.say && { say: q.say }), ...(q.pic && { pic: q.pic }), by: q.c.map((_, i) => hum.filter(p => p.ans === i).length), ok: hum.filter(p => p.ans === ans).length, n: hum.length, okAll: right.length, nAll: ps.length });
  }
  // 우리 반 수업이면 학생마다 처음 고른 답을 모아 넘긴다. 못 푼 문제는 null
  sendReport() {
    if (!this.report) return; const qs = this.hist.map(({ q, c, a, why, unit, i, code, own, say, pic }) => ({ q, c, a, why, unit, i, code, ...(own && { own }), ...(say && { say }), ...(pic && { pic }) })), l = new Map();
    for (const p of [...this.past.values(), ...this.players.values()]) if (p.sid && p.log.some(Boolean)) l.set(p.sid, p);
    const rows = [...l.values()].map(p => { const ans = qs.map((_, k) => p.log[k] || null); return { sid: p.sid, ans, ok: ans.filter((x, k) => x && x[0] === qs[k].a).length, score: p.score, jelly: this.jelly(p) }; });
    if (rows.length) this.report({ id: crypto.randomUUID(), at: this.began, title: titleOf(this.settings), total: qs.length, qs, rows });
  }
  finish() {
    this.sendReport();
    const ps = [...this.players.values()].filter(p => !p.gone || p.score > 0);
    const sv = this.settings.mode === 'survive';
    ps.sort((a, b) => (sv ? (a.ghost - b.ghost) : 0) || b.score - a.score || b.best - a.best);
    const h = this.hist, ok = h.reduce((s, x) => s + x.ok, 0), n = h.reduce((s, x) => s + x.n, 0);
    this.end = { gid: this.gid, rank: ps.map(p => ({ id: p.id, name: p.name, kind: p.kind, hue: p.hue, wear: p.wear, jelly: p.bot ? 0 : this.jelly(p), score: p.score, correct: p.correct, best: p.best, ghost: p.ghost, bot: p.bot })), total: h.length, first: this.settings.first, acc: n ? Math.round(ok / n * 100) : null, hist: h, mode: this.settings.mode, units: this.settings.units };
    this.rd = { phase: 'end', map: this.settings.map, at: this.now() }; this.gifts = [];
    this.send(null, { t: 'end', end: this.end }); this.sendRd();
  }

  tick() {
    const now = this.now(), rd = this.rd, dt = Math.min(.4, (now - this.last) / 1000); this.last = now;
    if (rd.phase === 'intro' && rd.thinkAt && now >= rd.thinkAt) { rd.phase = 'think'; this.sendRd(); }
    else if (isArena(rd.map) && rd.phase !== 'intro' && this.playing) this.tickArena(now, rd, dt);
    else if (rd.phase === 'think' ? now >= rd.thinkEnd : rd.phase === 'intro' && !rd.thinkAt && now >= rd.decideAt) {
      if (rd.thinkAt) { rd.decideAt = now; rd.lockAt = now + RUN[rd.map]; rd.revealAt = rd.lockAt + LOCK; rd.nextAt = rd.revealAt + REVEAL; }   // 모두 일찍 고르면 일찍 뛴다
      rd.phase = 'decide'; rd.giftAt = now + 1500; this.sendRd();
    }
    else if (rd.phase === 'decide') {
      if (rd.giftAt && now > rd.giftAt) { rd.giftAt = 0; this.dropGifts(); }
      if (now >= rd.lockAt) { rd.phase = 'lock'; this.gifts = []; this.sendRd(); }
    } else if (rd.phase === 'lock') {
      if (!rd.judged && now >= rd.lockAt + GRACE) this.judge();
      if (now >= rd.revealAt) { rd.phase = 'reveal'; rd.answer = this.qs[this.qi].a; this.sendRd(); }
    } else if (rd.phase === 'reveal' && !rd.hold && now >= rd.nextAt) this.nextQ();

    this.moveBots(now, dt);
    this.balls = this.balls.filter(b => { if (now - b.at > 1200) return false; for (const p of this.players.values()) if (p.bot && p.id !== b.by && p.body.giant <= 0 && ballHits(b, now, p.body)) { p.body.frozen = 1.4; p.body.vx = p.body.vz = 0; return false; } return true; });

    const l = [];
    for (const p of this.players.values()) {
      if (p.gone && now - p.gone > 90000) { this.remove(p.id); continue; }
      if (!p.dirty) continue; p.dirty = false;
      l.push(p.id, Math.round(p.x * 100), Math.round(p.y * 100), Math.round(p.z * 100), Math.round(p.r * 100), p.f | (p.ghost ? F.GHOST : 0));
    }
    if (l.length) this.send(null, { t: 'p', s: now, l });
  }
  // ---- 마지막 한 마리와 꼬리 뺏기: 답 고르기(think) → 정답(reveal) → 놀기(run) → 결과(rest)
  tickArena(now, rd, dt) {
    if (rd.phase === 'think' && now >= rd.thinkEnd) {
      const { a, c } = this.qs[this.qi]; for (const p of this.players.values()) p.side = !p.bot ? p.ans : Math.random() < p.ai.skill ? a : (a + 1 + Math.floor(Math.random() * (c.length - 1))) % c.length;
      this.judge(); rd.phase = 'reveal'; rd.revealAt = now; rd.nextAt = now + SHOW; rd.answer = a; this.sendRd();
    } else if (rd.phase === 'reveal' && !rd.hold && now >= rd.nextAt) {
      if (rd.map === 'kart') return Race.go(this, now, rd); if (rd.map === 'snow') return Battle.go(this, now, rd); if (rd.map === 'octo') return Raid.go(this, now, rd); if (rd.map === 'hide') return Spook.go(this, now, rd); if (rd.map === 'gulp') return Feast.go(this, now, rd); if (rd.map === 'cook') return Diner.go(this, now, rd); if (rd.map === 'moon') return Lunar.go(this, now, rd); if (rd.map === 'tail') return this.handOut(now, rd); return Dodge.go(this, now, rd);
    } else if (rd.phase === 'run') {
      if (rd.map === 'kart') return Race.tick(this, now, rd); if (rd.map === 'snow') return Battle.tick(this, now, rd, dt); if (rd.map === 'octo') return Raid.tick(this, now, rd); if (rd.map === 'hide') return Spook.tick(this, now, rd); if (rd.map === 'gulp') return Feast.tick(this, now, rd); if (rd.map === 'cook') return Diner.tick(this, now, rd, dt); if (rd.map === 'moon') return Lunar.tick(this, now, rd); if (rd.map === 'tail') { for (const p of this.players.values()) Yard.drag(p.chain, p.tails.length, rd, p, dt); if (now >= rd.runEnd) this.tally(now, rd); return; }
      return Dodge.tick(this, now, rd);
    } else if (rd.phase === 'rest' && now >= rd.nextAt) this.nextQ();
  }
  // ---- 꼬리 뺏기
  handOut(now, rd) {                         // 모두 꼬리 하나씩, 문제를 맞혔으면 하나 더
    const l = [...this.players.values()].filter(p => !p.gone); rd.phase = 'run'; rd.runAt = now; rd.runEnd = now + Yard.RUN; rd.got = []; rd.from = l.length;
    for (const p of l) { const good = p.side === rd.answer; p.tails = good ? [p.hue, p.hue] : [p.hue]; p.chain = []; p.safe = 0; p.reach = 0; if (p.bot) p.body.good = good; }
    if (rd.gimmick === 'gold' && l.length) { const low = Math.min(...l.map(p => p.score)), m = l.filter(p => p.score === low); m[Math.floor(Math.random() * m.length)].tails.push(Yard.GOLD); }      // 황금 꼬리는 점수가 가장 낮은 말랑이에게
    this.sendRd();
  }
  pull(p, id) {
    const o = this.players.get(id), now = this.now(), rd = this.rd; if (!o || o === p || rd.map !== 'tail' || rd.phase !== 'run' || now < rd.runAt + Yard.READY || !o.tails.length || o.safe > now || now - (p.pullAt || 0) < 450) return;
    if (Math.hypot(o.x - p.x, o.z - p.z) > 4.6 + o.tails.length * Yard.GAP) return;
    const n = Yard.pluck(o.tails.length); p.tails.push(...o.tails.splice(-n)); o.safe = now + Yard.SAFE; p.pullAt = now; p.pulls = (p.pulls || 0) + 1; this.send(null, { t: 'pull', by: p.id, id, n, safe: o.safe });
  }
  fly(p, i) {
    const rd = this.rd, now = this.now(); if (rd.map !== 'tail' || rd.phase !== 'run' || !Number.isInteger(i) || i < 0 || i >= Yard.flyCount(rd) || rd.got.includes(i)) return; const f = Yard.flyAt(rd, i, now); if (Math.hypot(f.x - p.x, f.z - p.z) > 3) return;
    const h = i % HUES; rd.got.push(i); p.tails.push(h); this.send(null, { t: 'fly', i, id: p.id, h });
  }
  tally(now, rd) {                           // 꼬리 하나에 10점, 최고 100점
    const ps = [...this.players.values()].filter(p => !p.gone), top = Math.max(0, ...ps.map(p => Yard.worth(p.tails))); rd.live = {};
    for (const p of ps) { const n = Yard.worth(p.tails), d = Math.min(100, n * 10); p.score += d; rd.live[p.id] = [d, p.score, n]; }
    rd.win = top ? ps.filter(p => Yard.worth(p.tails) === top).map(p => p.id) : []; rd.top = top; rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + REST; this.sendRd();
  }
  dropGifts() {
    const L = layoutOf(this.rd), n = Math.max(L.n, Math.min(8, Math.round(this.players.size / 5)));
    const M = COURSE[this.rd.map]; if (M) { for (let i = 0; i < n; i++) { const [x, z] = M.giftSpot(this.rd); this.gifts.push({ i: this.rd.n * 100 + i, x, z }); } return this.send(null, { t: 'gifts', l: this.gifts }); }
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = 1.6 + Math.random() * (L.R - 2.9), c = L.centers[i % L.n]; this.gifts.push({ i: this.rd.n * 100 + i, x: c.x + Math.cos(a) * d, z: c.z + Math.sin(a) * d }); }
    this.send(null, { t: 'gifts', l: this.gifts });
  }

  // ---- 로봇 친구
  moveBots(now, dt) {
    if (this.rd.map === 'kart') return Race.moveBots(this, now, dt);
    const rd = this.rd, bots = [...this.players.values()].filter(p => p.bot); if (!bots.length || rd.phase === 'end') return;
    const M = COURSE[rd.map], all = [...this.players.values()], L = layoutOf(rd), any = () => Math.floor(Math.random() * L.n);
    for (const p of bots) {
      const b = p.body, ai = p.ai, inp = ai.input; inp.jump = inp.dash = false;
      const spot = k => { const home = rd.map === 'moon' && this.land?.nest.get(p.id); if (home) { ai.tx = home[0] + Math.random() * 3 - 1.5; ai.tz = home[1] + Math.random() * 3 - 1.5; return; } if (M) return M.plan(ai, rd.map === 'snow' ? { ...rd, me: p } : rd, k); const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * (L.R - 2), c = L.centers[k]; ai.to = k; ai.tx = c.x + Math.cos(a) * d; ai.tz = c.z + Math.sin(a) * d; };
      if (now > ai.think) {
        if (rd.phase === 'decide') {
          const left = (rd.lockAt - now) / 1000, ans = this.qs[this.qi].a;
          if (ai.choice === null) ai.choice = any();                  // 처음엔 아무 데나
          else if (!ai.sure) { ai.choice = Math.random() < ai.skill ? ans : (ans + 1 + Math.floor(Math.random() * (L.n - 1))) % L.n; ai.sure = Math.random() < .8; }
          spot(ai.choice); ai.think = now + (left < 4 ? 900 : 1200) + Math.random() * 2200;
        } else if (rd.phase === 'lobby' || rd.phase === 'intro' || rd.phase === 'think') { ai.sure = false; spot(any()); ai.think = now + 1800 + Math.random() * 4000; if (Math.random() < .1) this.send(null, { t: 'emote', id: p.id, e: Math.floor(Math.random() * EMOTES) }); }
        else if (rd.phase === 'reveal') { ai.think = now + 700 + Math.random() * 900; if (b.ground) { inp.jump = true; b.r = Math.random() * 6.28; if (Math.random() < .03) this.send(null, { t: 'emote', id: p.id, e: Math.floor(Math.random() * EMOTES) }); } }
      }
      b.tn = p.tails.length; if (rd.map === 'snow') b.team = p.team; if (M) M.drive(b, ai, { ...rd, answer: this.qs[this.qi]?.a, who: all, me: p, balls: this.sb, toss: this.toss, land: this.land, ...(rd.map === 'moon' && { kind: new Set(all.filter(o => !o.bot).map(o => o.id)) }) }, now, inp); else {
      let tx = ai.tx, tz = ai.tz;
      if (rd.phase === 'lock' || rd.phase === 'reveal') { tx = b.x; tz = b.z; }
      // 다른 섬으로 갈 때는 가운데를 거친다
      const here = tileAt(L, b.x, b.z), zone = here < 0 ? b.side : L.tiles[here].zone;
      if (!b.swim && ai.to !== undefined && zone >= 0 && zone !== ai.to && rd.phase !== 'lock' && rd.phase !== 'reveal') { tx = 0; tz = 0; }
      let dx = tx - b.x, dz = tz - b.z; const d = Math.hypot(dx, dz);
      if (d < .5) { inp.x = inp.z = 0; } else { inp.x = dx / d * .92; inp.z = dz / d * .92; }
      if (b.ground) {
        const k = rd.gimmick === 'ice' ? .75 : .3, nx = b.x + b.vx * k, nz = b.z + b.vz * k, g = tileAt(L, nx, nz);
        if (rd.phase !== 'lock' && rd.phase !== 'reveal' && (g < 0 || fallTime(g, rd) < now + 200)) {
          const g2 = tileAt(L, b.x + b.vx * .62, b.z + b.vz * .62);
          if (g2 >= 0 && fallTime(g2, rd) > now + 500 && d > 1.5) inp.jump = true;
          else { const c = L.centers[zone] || { x: 0, z: 0 }; inp.x = c.x - b.x; inp.z = c.z - b.z; if (Math.random() < .2) ai.think = now; }
        }
        if (barOn(rd, now) && zone >= 0) { const c = L.centers[zone], a = barAngle(rd, now + 170, zone), ex = b.x - c.x, ez = b.z - c.z; if (Math.hypot(ex, ez) < L.bar + .5 && Math.abs(-ex * Math.sin(a) + ez * Math.cos(a)) < 1.15 && Math.random() < ai.skill * .75) inp.jump = true; }
      } }
      if (b.ground) {
        if (rd.phase === 'decide' || rd.phase === 'lobby' || (rd.phase === 'run' && rd.map === 'last')) for (const o of all) if (o !== p && b.dashCd <= 0 && Math.abs(o.y - b.y) < 1 && Math.hypot(o.x - b.x, o.z - b.z) < 2 && Math.random() < (rd.phase === 'run' ? .004 : .012)) { b.r = Math.atan2(o.x - b.x, o.z - b.z); inp.x = inp.z = 0; inp.dash = true; }
      }
      let left = dt; while (left > .001) { const h = Math.min(.034, left); step(b, inp, rd, now - (left - h) * 1000, h); inp.jump = inp.dash = false; left -= h; }
      if (rd.map === 'octo' && rd.phase === 'run') Raid.botHit(this, p, now);
      if (rd.map === 'hide' && rd.phase === 'run') Spook.botHit(this, p, now);
      if (rd.map === 'gulp' && rd.phase === 'run') Feast.botHit(this, p, now);
      if (rd.map === 'cook' && rd.phase === 'run') Diner.botHit(this, p, now, inp);
      if (rd.map === 'moon' && rd.phase === 'run') Lunar.botHit(this, p, now);
      if (rd.map === 'tail' && rd.phase === 'run') { if (b.ev.includes('dash')) p.reach = now + 420; if (now < p.reach) { const q = Yard.nearest(all, p.id, b.x, b.y, b.z, now); if (q) { p.reach = 0; this.pull(p, q.id); } } if (ai.fly >= 0) { const f = Yard.flyAt(rd, ai.fly, now); if (Math.hypot(f.x - b.x, f.z - b.z) < 1.2) { this.fly(p, ai.fly); ai.fly = -1; ai.look = 0; } } }
      b.ev.length = 0; if (rd.phase === 'run' && rd.map === 'last') { if (b.steps?.length) this.mel.push(...b.steps.splice(0)); if (b.patch) { this.send(null, { t: 'fix', id: p.id, ...b.patch }); b.patch = null; p.cush = false; } }
      if (b.swim && rd.phase !== 'lobby' && rd.phase !== 'decide' && rd.phase !== 'intro' && rd.phase !== 'think') { b.vx *= .9; b.vz *= .9; }
      // 서로 밀어내기
      for (const o of (rd.map === 'gulp' || rd.map === 'moon') && rd.phase === 'run' ? [] : all) { if (o === p) continue; const ox = b.x - o.x, oz = b.z - o.z, od = Math.hypot(ox, oz), min = RADIUS * 2 * (b.giant > 0 || (o.f & F.GIANT) ? 1.5 : 1);
        if (od < min && od > .001 && Math.abs(b.y - o.y) < 1.2) { const push = (min - od) * .5; if (b.giant <= 0) { b.x += ox / od * push; b.z += oz / od * push; } if (b.dashT > 0) this.shove(p, o.id, -ox, -oz); } }
      if (rd.phase === 'decide') for (const g of this.gifts) if (Math.hypot(g.x - b.x, g.z - b.z) < 1.2 && b.y < 1) { this.pick(p, g.i); break; }
      if (rd.phase === 'decide' && (p.ammo > 0 || p.ghost) && Math.random() < .03) this.throwBall(p, { r: b.r });
      p.x = b.x; p.y = b.y; p.z = b.z; p.r = b.r; p.f = flagsOf(b, p.ghost); if (isArena(rd.map)) { if (rd.map === 'last' && rd.phase === 'run' && b.swim) Dodge.fell(this, p); } else if (rd.phase !== 'lock' || !rd.judged) this.setSide(p, b.side); p.dirty = true;
    }
  }
}

export const BALL_SPEED = 17;
export function ballPos(b, now) { const t = (now - b.at) / 1000; return [b.x + Math.sin(b.r) * (BALL_SPEED * t + .8), b.y + t * 1.6 - t * t * 3.2, b.z + Math.cos(b.r) * (BALL_SPEED * t + .8)]; }
export function ballHits(b, now, t) { const [x, y, z] = ballPos(b, now); return Math.hypot(x - t.x, z - t.z) < 1.05 && Math.abs(y - (t.y + .8)) < 1.3; }
