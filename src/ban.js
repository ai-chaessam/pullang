// 우리 반: 선생님이 반과 학생, 수업 기록을 다루고, 학생이 반에 등록하는 길
import { db, dropClasses, LIFE } from './db.js';
import { verifyGoogle, login, logout, teacherOf, secret, hash } from './auth.js';
import { KINDS, HUES, BEST_HUE, cleanName } from '../public/js/core/game.js';
import { ITEM, GIFT, cleanWear, listOf } from '../public/js/core/wear.js';
import { draft, ready } from '../public/js/core/own.js';
import { shelf, unfit } from './shelf.js';
import { redo, doneOf } from './redo.js';

const MAX_CLASS = 20, MAX_NO = 60, MAX_QUIZ = 100;
export const json = (o, s = 200, h = {}) => Response.json(o, { status: s, headers: { 'cache-control': 'no-store', ...h } });
const no = (s, error) => json({ error }, s);
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const num = v => Number.isInteger(v) && v >= 1 && v <= MAX_NO ? v : 0;
export async function readBody(req, max = 8000) { try { const t = await req.text(); if (t.length > max) return {}; const o = JSON.parse(t); return o && typeof o === 'object' ? o : {}; } catch { return {}; } }
const lookOf = b => { const kind = KINDS.includes(b.kind) ? b.kind : KINDS[0]; return [kind, Number.isInteger(b.hue) ? Math.abs(b.hue) % HUES : BEST_HUE[kind]]; };

// 모르는 주소면 undefined
export async function ban(req, env, p, live, woods) {
  const M = req.method, seg = p.split('/').slice(2), [a, id, sub] = seg;
  if (!['login', 'logout', 'teacher', 'classes', 'students', 'lessons', 'class', 'me', 'closet', 'quizzes', 'shelf', 'redo'].includes(a)) return;
  const body = M === 'POST' || M === 'PATCH' ? await readBody(req, a === 'quizzes' ? 40000 : 8000) : {}, d = await db(env), now = Date.now();

  // ---- 학생
  if (a === 'class' && /^\d{6}$/.test(id || '')) {
    const c = await d.prepare('SELECT c.id, c.name, c.open, c.room, c.room_at, w.until FROM classes c LEFT JOIN woods w ON w.class = c.id WHERE c.code = ?1').bind(id).first(); if (!c) return no(404, 'none');
    if (M === 'GET') {
      const kids = (await d.prepare("SELECT no, nick, kind, hue FROM students WHERE class = ?1 AND nick != '' ORDER BY no").bind(c.id).all()).results;
      return json({ name: c.name, open: !!c.open, kids, woods: c.until > now, room: c.room && now - c.room_at < LIFE && await live(c.room) ? c.room : null });
    }
    if (M === 'POST') {
      const n = num(body.no); if (!n) return no(400, 'no');
      // 이미 등록한 학생이 다른 기기에서 번호만 눌러 들어온다
      if (body.back) { const s = await d.prepare("SELECT no, nick, kind, hue, key FROM students WHERE class = ?1 AND no = ?2 AND nick != ''").bind(c.id, n).first(); return s ? json(s) : no(404, 'none'); }
      if (!c.open) return no(403, 'closed');
      const [kind, hue] = lookOf(body), nick = cleanName(body.nick, kind);
      // 선생님이 번호만 만들어 둔 자리는 채우고, 이미 쓰는 번호는 건드리지 않는다
      const r = await d.prepare("INSERT INTO students (class, no, nick, kind, hue, key, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT (class, no) DO UPDATE SET nick = excluded.nick, kind = excluded.kind, hue = excluded.hue WHERE nick = '' RETURNING no, nick, key").bind(c.id, n, nick, kind, hue, secret(12), now).first();
      return r ? json(r) : no(409, 'taken');
    }
  }
  if (a === 'me' && M === 'POST') {
    const s = await d.prepare('SELECT s.id, s.no, s.nick, s.kind, s.hue, c.code, c.name FROM students s JOIN classes c ON c.id = s.class WHERE s.key = ?1').bind(String(body.key || '')).first(); if (!s) return no(404, 'none');
    if (body.kind) { [s.kind, s.hue] = lookOf(body); if (!s.nick) s.nick = cleanName(body.nick, s.kind); await d.prepare('UPDATE students SET kind = ?2, hue = ?3, nick = ?4 WHERE id = ?1').bind(s.id, s.kind, s.hue, s.nick).run(); }
    delete s.id; return json(s);
  }

  if (a === 'redo' && M === 'POST') { const r = await redo(d, body, now); return r ? json(r) : no(404, 'none'); }      // 틀린 문제 다시 풀기

  // 내 옷장: 젤리와 가진 것을 돌려준다. buy 는 젤리로 얻기, wear 는 입기, kind 와 hue 는 말랑이 바꾸기
  if (a === 'closet' && M === 'POST') {
    const s = await d.prepare('SELECT s.id, s.kind, s.hue, c.jelly, c.got, c.wear FROM students s LEFT JOIN closets c ON c.student = s.id WHERE s.key = ?1').bind(String(body.key || '')).first(); if (!s) return no(404, 'none');
    if (s.jelly === null) { await d.prepare('INSERT OR IGNORE INTO closets (student, jelly) VALUES (?1, ?2)').bind(s.id, GIFT).run(); Object.assign(s, await d.prepare('SELECT jelly, got, wear FROM closets WHERE student = ?1').bind(s.id).first()); }
    if (body.buy !== undefined) {
      const i = Object.hasOwn(ITEM, body.buy) && ITEM[body.buy]; if (!i) return no(400, 'item'); if (listOf(s.got).includes(i.id)) return no(409, 'have');
      const r = await d.prepare("UPDATE closets SET jelly = jelly - ?2, got = got || ?3 || ',' WHERE student = ?1 AND jelly >= ?2 AND instr(got, ',' || ?3 || ',') = 0 RETURNING jelly, got").bind(s.id, i.cost, String(i.id)).first(); if (!r) return no(409, 'poor'); Object.assign(s, r);
    }
    if (body.wear !== undefined) { s.wear = (cleanWear(body.wear, listOf(s.got)) || []).join(','); await d.prepare('UPDATE closets SET wear = ?2 WHERE student = ?1').bind(s.id, s.wear).run(); }
    if (body.kind) { [s.kind, s.hue] = lookOf(body); await d.prepare('UPDATE students SET kind = ?2, hue = ?3 WHERE id = ?1').bind(s.id, s.kind, s.hue).run(); }
    return json({ jelly: s.jelly, got: listOf(s.got), wear: cleanWear(s.wear), kind: s.kind, hue: s.hue });
  }

  // ---- 선생님
  if (a === 'login' && M === 'POST') { const g = await verifyGoogle(body.credential, env.GOOGLE_CLIENT_ID); return g ? json({ ok: true }, 200, await login(env, g)) : no(401, 'login'); }
  if (a === 'logout' && M === 'POST') return json({ ok: true }, 200, await logout(env, req));
  const me = await teacherOf(env, req), admin = !!me && String(me) === String(env.ADMIN || '');
  if (a === 'shelf') return shelf(req, { d, M, id, sub, me, body, now, admin });
  if (a === 'teacher' && M === 'GET') return json({ in: !!me, ...(admin && { admin }), gid: env.GOOGLE_CLIENT_ID || '', vault: me ? await vaultOf(d, me) : null, classes: me ? (await d.prepare('SELECT c.id, c.name, c.code, (SELECT COUNT(*) FROM students s WHERE s.class = c.id) AS n FROM classes c WHERE teacher = ?1 ORDER BY id').bind(me).all()).results : [] });
  if (!me) return no(401, 'login');
  if (a === 'teacher' && !id && M === 'DELETE') { for (const w of (await d.prepare('SELECT w.class FROM woods w JOIN classes c ON c.id = w.class WHERE c.teacher = ?1').bind(me).all()).results) await woods(w.class).open(w.class, '', 0); await d.batch([...dropClasses(d, 'teacher = ?1', me), d.prepare('DELETE FROM sessions WHERE teacher = ?1').bind(me), d.prepare('DELETE FROM vaults WHERE teacher = ?1').bind(me), d.prepare('DELETE FROM flags WHERE teacher = ?1 OR quiz IN (SELECT id FROM quizzes WHERE teacher = ?1)').bind(me), d.prepare('DELETE FROM shelf WHERE teacher = ?1').bind(me), d.prepare('DELETE FROM quizzes WHERE teacher = ?1').bind(me), d.prepare('DELETE FROM teachers WHERE id = ?1').bind(me)]); return json({ ok: true }, 200, await logout(env, req)); }

  // 이름 비밀번호: 잠긴 열쇠만 맡는다. 처음 정하기, 비밀번호만 바꾸기(was 는 예전 salt), 이름을 지우고 새로 정하기(reset)
  if (a === 'teacher' && id === 'vault') {
    const drop = d.prepare('DELETE FROM rolls WHERE class IN (SELECT id FROM classes WHERE teacher = ?1)').bind(me);
    if (M === 'DELETE') { await d.batch([drop, d.prepare('DELETE FROM vaults WHERE teacher = ?1').bind(me)]); return json({ ok: true }); }
    if (M !== 'POST') return no(404, 'none');
    // 번호가 맞을 때만 잠긴 열쇠를 내준다. 다섯 번 틀리면 10분, 그 뒤로는 틀릴 때마다 두 배씩(하루까지) 막는다
    if (sub === 'open') {
      const r = await d.prepare('UPDATE vaults SET fails = CASE WHEN proof = ?2 THEN 0 ELSE fails + 1 END, until = CASE WHEN proof = ?2 OR fails < 4 THEN 0 ELSE ?3 + MIN(86400000, 600000 << MIN(fails - 4, 8)) END WHERE teacher = ?1 AND until <= ?3 RETURNING kid, wrap, proof = ?2 AS ok, until').bind(me, await hash(String(body.proof || '')), now).first();
      return r?.ok ? json({ kid: r.kid, wrap: r.wrap }) : !r && !await vaultOf(d, me) ? no(409, 'vault') : !r || r.until ? no(429, 'wait') : no(403, 'pin');
    }
    const v = [body.kid, body.salt, body.wrap, body.proof]; if (![22, 22, 80, 43].every((n, i) => typeof v[i] === 'string' && v[i].length === n && !/[^\w-]/.test(v[i]))) return no(400, 'vault'); v[3] = await hash(v[3]);
    if (body.reset) { await d.batch([drop, d.prepare('INSERT OR REPLACE INTO vaults (teacher, kid, salt, wrap, proof) VALUES (?1, ?2, ?3, ?4, ?5)').bind(me, ...v)]); return json({ ok: true }); }
    const r = body.was ? d.prepare('UPDATE vaults SET salt = ?3, wrap = ?4, proof = ?5, fails = 0, until = 0 WHERE teacher = ?1 AND kid = ?2 AND salt = ?6 RETURNING kid').bind(me, ...v, String(body.was)) : d.prepare('INSERT INTO vaults (teacher, kid, salt, wrap, proof) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (teacher) DO NOTHING RETURNING kid').bind(me, ...v);
    return await r.first() ? json({ ok: true }) : no(409, 'vault');
  }
  if (a === 'classes' && !id && M === 'POST') {
    const name = clean(body.name, 20); if (!name) return no(400, 'name');
    if ((await d.prepare('SELECT COUNT(*) AS n FROM classes WHERE teacher = ?1').bind(me).first()).n >= MAX_CLASS) return no(409, 'many');
    for (let i = 0; i < 8; i++) { const code = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000), r = await d.prepare('INSERT INTO classes (teacher, name, code, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (code) DO NOTHING RETURNING id, name, code').bind(me, name, code, now).first(); if (r) return json(r); }
    return no(503, 'busy');
  }
  const n = /^\d{1,12}$/.test(id || '') ? +id : 0;
  if (a === 'classes' && n) {
    const c = await d.prepare('SELECT id, name, code, open FROM classes WHERE id = ?1 AND teacher = ?2').bind(n, me).first(); if (!c) return no(404, 'none');
    if (sub === 'students' && M === 'POST') {
      const to = num(body.to); if (!to) return no(400, 'to');
      const st = d.prepare("INSERT INTO students (class, no, nick, kind, hue, key, at) VALUES (?1, ?2, '', ?3, ?4, ?5, ?6) ON CONFLICT (class, no) DO NOTHING");
      await d.batch(Array.from({ length: to }, (_, i) => { const k = KINDS[i % KINDS.length]; return st.bind(n, i + 1, k, BEST_HUE[k], secret(12), now); })); return json({ ok: true });
    }
    // 잠근 명렬표. was 는 이 기기가 마지막으로 본 판. 다른 기기가 먼저 바꿨으면 거절한다
    if (sub === 'roll' && M === 'GET') return json(await rollOf(d, n));
    if (sub === 'roll' && M === 'POST') {
      if (typeof body.box !== 'string' || body.box.length > 6000 || /[^\w-]/.test(body.box)) return no(400, 'box'); if ((await vaultOf(d, me))?.kid !== body.kid) return no(409, 'vault');
      const was = Number.isInteger(body.was) ? body.was : 0, r = await d.prepare('INSERT INTO rolls (class, box, at) SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM vaults WHERE teacher = ?5 AND kid = ?6) ON CONFLICT (class) DO UPDATE SET box = excluded.box, at = excluded.at WHERE at = ?4 RETURNING at').bind(n, body.box, Math.max(now, was + 1), was, me, String(body.kid)).first();
      return r ? json(r) : no(409, 'newer');
    }
    // 숲속 마을을 한 차시(많아도 40분) 동안 연다(0 이면 닫는다), 그 안의 학생을 지금 방으로 부른다
    if (sub === 'woods' && M === 'GET') { const w = await d.prepare('SELECT until FROM woods WHERE class = ?1 AND until > ?2').bind(n, now).first(); return json({ until: w?.until || 0, n: w ? await woods(n).count() : 0 }); }
    if (sub === 'woods' && M === 'POST') { const min = Math.max(0, Math.min(40, +body.min || 0)), until = min ? now + Math.round(min * 60e3) : 0; await (min ? d.prepare('INSERT INTO woods (class, until) VALUES (?1, ?2) ON CONFLICT (class) DO UPDATE SET until = excluded.until').bind(n, until) : d.prepare('DELETE FROM woods WHERE class = ?1').bind(n)).run(); await woods(n).open(n, c.name, until); return json({ until, n: min ? await woods(n).count() : 0 }); }
    if (sub === 'call' && M === 'POST') { const r = await d.prepare('SELECT room, room_at FROM classes WHERE id = ?1').bind(n).first(); return r.room && now - r.room_at < LIFE && await live(r.room) ? json({ n: await woods(n).call(r.room) }) : no(409, 'room'); }
    if (sub) return no(404, 'none');
    if (M === 'GET') { const [s, l] = await d.batch([d.prepare('SELECT id, no, nick, kind, hue, key FROM students WHERE class = ?1 ORDER BY no').bind(n), d.prepare('SELECT id, at, title, total, n, ok FROM lessons WHERE class = ?1 ORDER BY at DESC LIMIT 100').bind(n)]); return json({ ...c, open: !!c.open, vault: await vaultOf(d, me), roll: await rollOf(d, n), students: s.results, lessons: l.results }); }
    if (M === 'PATCH') { const name = clean(body.name ?? c.name, 20) || c.name, open = typeof body.open === 'boolean' ? +body.open : c.open; await d.prepare('UPDATE classes SET name = ?2, open = ?3 WHERE id = ?1').bind(n, name, open).run(); return json({ ...c, name, open: !!open }); }
    if (M === 'DELETE') { await woods(n).open(n, '', 0); await d.batch(dropClasses(d, 'id = ?1', n)); return json({ ok: true }); }
  }
  // 직접 만든 퀴즈. n 은 게임에 낼 수 있게 다 쓴 문제 수
  if (a === 'quizzes') {
    if (!id && M === 'GET') return json((await d.prepare("SELECT q.id, q.name, q.n, q.at, json_extract(q.qs, '$[0].q') AS q, s.live, s.hidden, s.uses, s.grade, s.sub, s.nick, (SELECT COUNT(*) FROM flags f WHERE f.quiz = q.id AND f.why = 0) AS wrongs FROM quizzes q LEFT JOIN shelf s ON s.quiz = q.id WHERE q.teacher = ?1 ORDER BY q.at DESC").bind(me).all()).results);
    if (id && !n) return no(404, 'none'); const o = M === 'POST' || M === 'PATCH' ? draft(body) : null, v = o && [o.name, o.qs.filter(ready).length, JSON.stringify(o.qs), now]; if (o && !o.name && !o.qs.length) return no(400, 'empty');
    if (!id && M === 'POST') { const r = await d.prepare('INSERT INTO quizzes (teacher, name, n, qs, at) SELECT ?1, ?2, ?3, ?4, ?5 WHERE (SELECT COUNT(*) FROM quizzes WHERE teacher = ?1) < ?6 RETURNING id').bind(me, ...v, MAX_QUIZ).first(); return r ? json(r) : no(409, 'many'); }
    if (M === 'PATCH') {
      if (!await d.prepare('UPDATE quizzes SET name = ?3, n = ?4, qs = ?5, at = ?6 WHERE id = ?2 AND teacher = ?1 RETURNING id').bind(me, n, ...v).first()) return no(404, 'none');
      if (unfit(v[0] + v[2])) await d.prepare('UPDATE shelf SET live = 0 WHERE quiz = ?1').bind(n).run(); return json({ id: n });      // 나눈 뒤에 고친 글도 살펴보고, 안 되는 말이 있으면 내린다
    }
    if (M === 'GET') { const r = await d.prepare('SELECT id, name, qs, at FROM quizzes WHERE id = ?2 AND teacher = ?1').bind(me, n).first(); return r ? json({ ...r, qs: JSON.parse(r.qs) }) : no(404, 'none'); }
    if (M === 'DELETE') { if (await d.prepare('DELETE FROM quizzes WHERE id = ?2 AND teacher = ?1 RETURNING id').bind(me, n).first()) await d.batch(['shelf', 'flags'].map(t => d.prepare(`DELETE FROM ${t} WHERE quiz = ?1`).bind(n))); return json({ ok: true }); }
  }
  if (a === 'students' && n) {
    const s = await d.prepare('SELECT s.id, s.class, s.no, s.nick FROM students s JOIN classes c ON c.id = s.class WHERE s.id = ?1 AND c.teacher = ?2').bind(n, me).first(); if (!s) return no(404, 'none');
    if (M === 'GET') return json({ rows: (await d.prepare('SELECT l.id, l.at, l.title, l.total, l.qs, r.ans, r.ok, r.score, v.done FROM (SELECT * FROM lessons WHERE class = ?1 ORDER BY at DESC LIMIT 40) l JOIN results r ON r.lesson = l.id AND r.student = ?2 LEFT JOIN reviews v ON v.lesson = l.id AND v.student = ?2 ORDER BY l.at DESC').bind(s.class, n).all()).results.map(r => ({ ...r, qs: JSON.parse(r.qs), ans: JSON.parse(r.ans), done: doneOf(r.done) })) });
    if (M === 'PATCH') { const nick = body.nick === undefined ? s.nick : body.nick === '' ? '' : cleanName(body.nick, 'star'), r = await d.prepare('UPDATE students SET nick = ?2, key = COALESCE(?3, key) WHERE id = ?1 RETURNING nick, key').bind(n, nick, body.rekey ? secret(12) : null).first(); return json(r); }
    if (M === 'DELETE') { await d.batch([...['results', 'reviews'].map(t => d.prepare(`DELETE FROM ${t} WHERE student = ?1 AND lesson IN (SELECT id FROM lessons WHERE class = ?2)`).bind(n, s.class)), d.prepare('DELETE FROM closets WHERE student = ?1').bind(n), d.prepare('DELETE FROM students WHERE id = ?1').bind(n)]); return json({ ok: true }); }
  }
  if (a === 'lessons' && /^[\w-]{10,40}$/.test(id || '')) {
    const l = await d.prepare('SELECT l.* FROM lessons l JOIN classes c ON c.id = l.class WHERE l.id = ?1 AND c.teacher = ?2').bind(id, me).first(); if (!l) return no(404, 'none');
    if (M === 'GET') return json({ ...l, qs: JSON.parse(l.qs), rows: (await d.prepare('SELECT r.student, r.ans, r.ok, r.score, s.no, s.nick, v.done FROM results r JOIN students s ON s.id = r.student LEFT JOIN reviews v ON v.lesson = r.lesson AND v.student = r.student WHERE r.lesson = ?1 ORDER BY s.no').bind(id).all()).results.map(r => ({ ...r, ans: JSON.parse(r.ans), done: doneOf(r.done) })) });
    if (M === 'DELETE') { await d.batch([d.prepare('DELETE FROM results WHERE lesson = ?1').bind(id), d.prepare('DELETE FROM reviews WHERE lesson = ?1').bind(id), d.prepare('DELETE FROM lessons WHERE id = ?1').bind(id)]); return json({ ok: true }); }
  }
  return no(404, 'none');
}

const vaultOf = (d, t) => d.prepare('SELECT kid, salt FROM vaults WHERE teacher = ?1').bind(t).first(), rollOf = (d, c) => d.prepare('SELECT box, at FROM rolls WHERE class = ?1').bind(c).first();

// 방을 열 때: 내 반이 맞는지 보고, 반에 지금 방 번호를 적어 둔다
export async function classFor(env, req, id) { const me = await teacherOf(env, req); return me && Number.isInteger(id) ? (await db(env)).prepare('SELECT id, name, code, room FROM classes WHERE id = ?1 AND teacher = ?2').bind(id, me).first() : null; }
export const setRoom = async (env, id, code) => (await db(env)).prepare('UPDATE classes SET room = ?2, room_at = ?3 WHERE id = ?1').bind(id, code, Date.now()).run();
const WHO = 'SELECT s.id, s.no, s.nick, s.kind, s.hue, c.wear FROM students s LEFT JOIN closets c ON c.student = s.id WHERE ', dressed = s => s && { ...s, wear: cleanWear(s.wear) };
export const studentBy = async (env, cls, key) => dressed(await (await db(env)).prepare(WHO + "s.key = ?1 AND s.class = ?2 AND s.nick != ''").bind(String(key || ''), cls).first());
export const lookNow = async (env, id) => dressed(await (await db(env)).prepare(WHO + 's.id = ?1').bind(id).first());
// 숲속 마을에 이어 줄 반: 학생은 반 코드로, 구경하는 선생님은 로그인한 반 번호로 찾는다
export async function woodsFor(env, req, code, watch) { const me = watch ? await teacherOf(env, req) : 0; if (watch && !me) return null; return (await db(env)).prepare(`SELECT c.id FROM classes c JOIN woods w ON w.class = c.id AND w.until > ?2 WHERE ${watch ? 'c.id = ?1 AND c.teacher = ?3' : 'c.code = ?1'}`).bind(...[code, Date.now(), ...(watch ? [me] : [])]).first(); }
