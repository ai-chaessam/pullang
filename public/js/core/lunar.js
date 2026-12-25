// 달나라 땅따먹기의 진행: 선 긋기, 땅 차지하기, 선 끊기, 별똥별과 청소 로봇, 점수. game.js 의 GameRoom 이 부른다 (g)
// 땅은 한 판(모든 문제) 내내 이어진다: g.land = { size, G, own, line, paths: 번호 → 지금 긋는 선, nest: 번호 → 둥지 }
// p.got 이번 문제에 새로 차지한 칸, p.cuts 끊은 선, p.gold 황금 별, p.guard 보호막, p.safe 안 끊기는 시각, p.air 둥지로 날아가는 중
import * as M from './moon.js';
const here = g => [...g.players.values()].filter(p => !p.gone), on = g => g.rd.map === 'moon' && g.rd.phase === 'run' && g.land;
const fresh = p => Object.assign(p, { got: 0, cuts: 0, gold: 0, guard: 0, safe: 0, air: 0 });

export function open(g, rd) {
  const l = here(g); if (rd.n === 1 || !g.land) { const size = M.sizeFor(l.length), G = M.gridOf(size); g.land = { size, G, own: new Uint16Array(G.n), line: new Uint16Array(G.n), paths: new Map(), nest: new Map() }; rd.size = size; const at = M.nests(size, l.length); [...l].sort(() => Math.random() - .5).forEach((p, i) => settle0(g, p, at[i])); }
  rd.size = g.land.size; g.land.line.fill(0); g.land.paths.clear(); for (const p of l) { fresh(p); if (!g.land.nest.has(p.id)) settle0(g, p, M.freeSpot(g.land.G, g.land.own, [...g.land.nest.values()])); if (p.bot) { p.body.fly = null; p.body.trk = null; p.ai.way = null; } } rd.at0 = {}; for (const p of l) stand(g, p, 0);      // 답을 고르는 동안에도 내 땅에 서 있는다
  for (const id of [...g.land.nest.keys()]) if (!g.players.has(id)) gone(g, id);
}
// 둥지와 처음 땅
function settle0(g, p, at) { const { G, own, nest } = g.land; at ??= M.freeSpot(G, own, [...nest.values()]); nest.set(p.id, at); for (const i of M.disc(G, at[0], at[1], M.NEST)) own[i] = p.id; }
// 내 땅에 세운다
function stand(g, p, r) { const L = g.land, [x, z] = M.home(L.G, L.own, p.id, L.nest.get(p.id)) || (settle0(g, p), L.nest.get(p.id)); Object.assign(p, { x, y: 0, z, r, dirty: true }); g.rd.at0[p.id] = [x, z]; if (p.bot) { Object.assign(p.body, { x, y: 0, z, r, vx: 0, vy: 0, vz: 0, ground: true, dashT: 0, swim: false, ev: [] }); Object.assign(p.ai, { tx: x, tz: z }); } }
function gone(g, id) { const L = g.land; L.nest.delete(id); for (const i of L.G.list) { if (L.own[i] === id) L.own[i] = 0; if (L.line[i] === id) L.line[i] = 0; } L.paths.delete(id); }

export function go(g, now, rd) {
  Object.assign(rd, { phase: 'run', runAt: now, runEnd: now + M.RUN, at0: {}, guard: {}, took: {}, k: Array(M.golds(rd)).fill(0) }); g.news = []; g.fell = 0; const L = g.land, l = here(g); rd.fair = L.G.list.length / Math.max(6, l.length);
  for (const p of l) { fresh(p); const good = p.side === rd.answer; stand(g, p, Math.PI); p.keen = good; p.guard = good ? 1 : 0; if (good) rd.guard[p.id] = 1; p.trk = null; if (p.bot) Object.assign(p.body, { fly: null, keen: good, trk: null }); if (p.bot) Object.assign(p.ai, { way: null, prey: -1, look: 0, peek: 0 }); }
  g.sendRd();
}
const flush = g => { if (g.news?.length) { g.send(null, { t: 'line', l: g.news }); g.news = []; } };
// 칸을 차례로 밟았다
export function path(g, p, l) {
  if (!on(g) || !Array.isArray(l) || l.length > 80 || g.now() < p.air || g.now() < g.rd.runAt + M.READY - 200) return; const { G, own, line, paths } = g.land, now = g.now(); let my = paths.get(p.id), add = null;
  for (const i of l) {
    if (!Number.isInteger(i) || i < 0 || i >= G.n || !G.on[i]) continue; const [x, z] = M.mid(G, i); if (Math.hypot(x - p.x, z - p.z) > 9) continue;
    const q = line[i]; if (q && q !== p.id) cut(g, g.players.get(q), p, i);
    if (own[i] === p.id) { if (my?.length) { flush(g); claim(g, p, i); my = null; add = null; } continue; }
    if (line[i] === p.id || (line[i] && my?.includes(i))) continue; if (!my) paths.set(p.id, my = []); if (my.length && !M.touch(G, my.at(-1), i)) { const [a, b] = M.mid(G, my.at(-1)); if (Math.hypot(a - x, b - z) > 5) continue; } my.push(i); line[i] ||= p.id; if (!add) g.news.push(add = [p.id]); add.push(i);
  }
}
function rub(g, id) { const { line, paths } = g.land, l = paths.get(id); if (!l) return; for (const i of l) if (line[i] === id) line[i] = 0; paths.delete(id); }
function claim(g, p, c) {
  const rd = g.rd, now = g.now(), { G, own } = g.land, l = M.enclose(G, own, g.land.paths.get(p.id) || [], p.id), lost = new Set(); rub(g, p.id); for (const i of l) { if (own[i]) lost.add(own[i]); own[i] = p.id; } p.got += l.length; const stars = [];
  if (M.gim(rd) === 'gold') for (let j = 0; j < rd.k.length; j++) { const [x, z] = M.goldAt(rd, j, rd.k[j]), i = M.cellAt(G, x, z); if (l.includes(i)) { p.gold++; stars.push(j); for (let n = 0; n < 6; n++) { rd.k[j]++; const q = M.cellAt(G, ...M.goldAt(rd, j, rd.k[j])); if (own[q] !== p.id) break; } } }
  g.send(null, { t: 'land', id: p.id, c, l: M.pack(l), at: now, ...(stars.length && { g: stars, k: rd.k }) }); for (const id of lost) poor(g, id);
}
// 땅을 모두 잃은 친구에게는 선 자리에 새 둥지를 준다
function poor(g, id) {
  const { G, own, nest, paths } = g.land, p = g.players.get(id); if (!p || p.gone) return; for (const i of G.list) if (own[i] === id) return; flush(g); if (paths.has(id)) rub(g, id); const now = g.now(), x = Math.round(p.x), z = Math.round(p.z), d = Math.hypot(x, z), k = d > G.R - 3 ? (G.R - 3) / d : 1, at = [Math.round(x * k), Math.round(z * k)], l = M.disc(G, ...at, M.NEST), other = new Set(); nest.set(id, at);
  for (const i of l) { if (own[i]) other.add(own[i]); own[i] = id; } p.safe = now + M.SAFE; g.send(null, { t: 'land', id, c: M.cellAt(G, ...at), l: M.pack(l), at: now, nest: at }); for (const o of other) if (o !== id) poor(g, o);
}
// q 의 선이 끊겼다. by 가 없으면 별똥별이나 청소 로봇 때문이다
function cut(g, q, by, c) {
  const now = g.now(), { G, own, nest } = g.land; if (!q || !g.land.paths.has(q.id)) { if (g.land.line[c]) g.land.line[c] = 0; return; } if (now < q.safe) return;
  flush(g); if (q.guard) { q.guard = 0; q.safe = now + M.CALM; delete g.rd.guard[q.id]; return g.send(null, { t: 'guard', id: q.id, by: by?.id || 0, c, safe: q.safe }); }
  const [x, z] = M.home(G, own, q.id, nest.get(q.id)) || (settle0(g, q, M.freeSpot(G, own, [...nest.values()])), nest.get(q.id)); rub(g, q.id); q.air = now + M.FLY; q.safe = q.air + M.CALM; if (by) by.cuts++; if (q.bot) { M.soar(q.body, x, z); q.ai.way = null; } g.send(null, { t: 'snip', id: q.id, by: by?.id || 0, c, x, z, safe: q.safe });
}
// 땅이 지워진다: 별똥별, 청소 로봇
function wipe(g, l, o) { const { own, line } = g.land, out = [], lost = new Set(); for (const i of l) { if (line[i]) cut(g, g.players.get(line[i]), null, i); if (own[i]) { lost.add(own[i]); own[i] = 0; out.push(i); } } if (out.length || o) g.send(null, { t: 'wipe', l: M.pack(out), at: g.now(), ...o }); for (const id of lost) poor(g, id); }
export function tick(g, now, rd) {
  flush(g); const L = g.land, k = M.gim(rd), t = now - rd.runAt; if (!L) return;
  if (k === 'star') { const l = M.stars(rd); while (g.fell < l.length && l[g.fell].at <= t) { const s = l[g.fell++]; wipe(g, M.disc(L.G, s.x, s.z, s.r), { s: s.i }); } }
  if (k === 'sweep' && t > M.READY) for (let i = 0; i < M.sweeps(rd); i++) { const o = M.sweepAt(rd, i, now); wipe(g, M.disc(L.G, o.x, o.z, M.BOT)); }
  if (now >= rd.runEnd) settle(g, now, rd, here(g));
}
// 로봇이 한 걸음 움직인 뒤에 부른다
export function botHit(g, p, now) { if (!on(g)) return; const b = p.body; if (b.fly || now < g.rd.runAt + M.READY) return; b.trk ??= { at: -1 }; p.x = b.x; p.z = b.z; const l = M.walk(g.land.G, b.trk, b.x, b.z); if (l.length) path(g, p, l); }
function settle(g, now, rd, l) {
  const L = g.land, m = M.tally(L.G, L.own), top = [...l].sort((a, b) => (m.get(b.id) || 0) - (m.get(a.id) || 0) || b.got - a.got); L.line.fill(0); L.paths.clear(); rd.live = {};
  top.forEach((p, i) => { const n = m.get(p.id) || 0, d = M.points(p.got, rd.fair, p.cuts, p.gold, i === 0 && n > 0); p.score += d; rd.live[p.id] = [d, p.score, M.share(L.G, n), p.cuts, p.gold, i + 1]; if (p.bot) p.body.fly = null; });
  rd.win = top.slice(0, 1).map(p => p.id); rd.top = top.slice(0, 3).map(p => p.id); rd.phase = 'rest'; rd.endAt = now; rd.nextAt = now + 6500; g.sendRd();
}
// 도중에 온 친구
export function late(g, p) { const L = g.land; if (!L) return; fresh(p); if (!L.nest.has(p.id)) settle0(g, p, M.freeSpot(L.G, L.own, [...L.nest.values()])); rub(g, p.id); const [x, z] = M.home(L.G, L.own, p.id, L.nest.get(p.id)) || L.nest.get(p.id); Object.assign(p, { x, y: 0, z, keen: false, trk: null, safe: g.now() + M.SAFE }); }
export const left = (g, id) => { if (g.land?.nest.has(id)) { const l = g.land.G.list.filter(i => g.land.own[i] === id); gone(g, id); if (l.length && g.playing) g.send(null, { t: 'wipe', l: M.pack(l), at: g.now() }); } };
// 모두에게 보낼 땅 모양
export function pub(g, r) { const L = g.land; if (!L || r.phase === 'lobby') return; r.turf = M.packAll(L.G, L.own); r.nest = Object.fromEntries(L.nest); if (r.phase === 'run') r.lines = Object.fromEntries(L.paths); }
