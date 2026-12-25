// 라이브러리: 선생님이 나눈 퀴즈를 찾고, 쓰고, 신고한다. 내용은 quizzes 표를 그대로 읽어서 고치면 바로 바뀐다
import { json } from './ban.js';
import { ready } from '../public/js/core/own.js';
import { SHELF_SUBS, PAGE, HIDE } from '../public/js/core/shelf.js';
import { GIFT } from './quiz/gift.js';
const no = (s, error) => json({ error }, s), clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
// 여러 사람이 보는 곳이라 나눌 때만 살펴본다. 평범한 말(시발점, 번개새)까지 걸리지 않게 좁게 잡는다
const BAD = /씨발|씨팔|병신|좆|존나|엠창|느금마|니애미|fuck/i, PHONE = /01[016789][-. ]?\d{3,4}[-. ]?\d{4}|[\w.+-]+@[\w-]+\.\w{2,}/;
const card = g => ({ id: g.id, name: g.name, n: g.qs.length, q: g.qs[0].q, nick: g.nick, grade: g.grade, sub: g.sub, gift: true });
// 여러 사람에게 보여도 되는 글인지. 안 되면 까닭을 돌려준다
export const unfit = t => BAD.test(t) ? 'bad' : PHONE.test(t) ? 'private' : '';
const text = l => l.map(x => [x.q, ...x.c, x.why].join(' ')).join(' ');

export async function shelf(req, { d, M, id, sub, me, body, now, admin }) {
  const url = new URL(req.url), n = /^\d{1,12}$/.test(id || '') ? +id : 0;
  if (!id && M === 'GET') {
    const g = Math.max(0, Math.min(6, +url.searchParams.get('g') || 0)), s = SHELF_SUBS.includes(url.searchParams.get('s')) ? url.searchParams.get('s') : '', q = clean(url.searchParams.get('q'), 20), p = Math.max(0, Math.min(200, +url.searchParams.get('p') || 0)), fresh = url.searchParams.get('o') === 'new', bad = url.searchParams.get('o') === 'bad'; if (bad && !admin) return no(403, 'admin');
    const l = (await d.prepare(`SELECT s.quiz AS id, q.name, q.n, json_extract(q.qs, '$[0].q') AS q, s.nick, s.grade, s.sub, s.uses, s.at, s.teacher = ?6 AS mine${bad ? ', s.hidden, (SELECT group_concat(why) FROM flags f WHERE f.quiz = s.quiz) AS whys' : ''} FROM shelf s JOIN quizzes q ON q.id = s.quiz WHERE s.live = 1 AND q.n > 0 AND ${bad ? 'EXISTS (SELECT 1 FROM flags f WHERE f.quiz = s.quiz)' : 's.hidden = 0'} AND (?1 = 0 OR s.grade IN (0, ?1)) AND (?2 = '' OR s.sub = ?2) AND (?3 = '' OR instr(q.name, ?3) OR instr(s.nick, ?3) OR instr(q.qs, ?3)) ORDER BY ${bad ? 's.hidden DESC, ' : ''}${fresh || bad ? '' : 's.uses DESC, '}s.at DESC LIMIT ?4 OFFSET ?5`).bind(g, s, q, PAGE + 1, p * PAGE, me || 0).all()).results;
    const gift = p || bad ? [] : GIFT.filter(x => (!g || !x.grade || x.grade === g) && (!s || x.sub === s) && (!q || x.name.includes(q) || text(x.qs).includes(q))).map(card);
    return json({ l: l.slice(0, PAGE), gift, more: l.length > PAGE });
  }
  const gift = GIFT.find(x => x.id === id); if (gift && M === 'GET') return json({ ...card(gift), qs: gift.qs }); if (gift && sub === 'use') return json({ ok: true });
  if (n && !sub && M === 'GET') { const r = await d.prepare(`SELECT s.quiz AS id, q.name, q.qs, s.nick, s.grade, s.sub, s.uses, s.at, s.hidden FROM shelf s JOIN quizzes q ON q.id = s.quiz WHERE s.quiz = ?1 AND s.live = 1`).bind(n).first(); if (!r || r.hidden && !admin) return no(404, 'none'); const qs = JSON.parse(r.qs).map(ready).filter(Boolean); return json({ ...r, qs, n: qs.length }); }
  if (n && sub === 'use' && M === 'POST') { await d.prepare('UPDATE shelf SET uses = uses + 1 WHERE quiz = ?1 AND live = 1').bind(n).run(); return json({ ok: true }); }
  if (M === 'GET') return no(404, 'none');
  if (!me) return no(401, 'login');
  // 나누기. 이미 나눈 것이면 별명과 학년, 과목만 바꾼다. 숨겨진 것은 살펴보기 전까지 그대로 숨겨 둔다
  if (!id && M === 'POST') {
    const q = await d.prepare('SELECT name, qs FROM quizzes WHERE id = ?1 AND teacher = ?2').bind(body.quiz | 0, me).first(); if (!q) return no(404, 'none'); const qs = JSON.parse(q.qs).map(ready).filter(Boolean), nick = clean(body.nick, 10), all = `${nick} ${q.name} ${text(qs)}`;
    if (qs.length < 5) return no(409, 'few'); if (!nick) return no(400, 'nick'); if (!SHELF_SUBS.includes(body.sub) || !(body.grade >= 0 && body.grade <= 6)) return no(400, 'where'); if (unfit(all)) return no(409, unfit(all));
    await d.prepare('INSERT INTO shelf (quiz, teacher, nick, grade, sub, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT (quiz) DO UPDATE SET live = 1, nick = excluded.nick, grade = excluded.grade, sub = excluded.sub').bind(body.quiz, me, nick, body.grade | 0, body.sub, now).run(); return json({ ok: true });
  }
  if (!n) return no(404, 'none');
  if (!sub && M === 'DELETE') { await d.prepare(`UPDATE shelf SET live = 0 WHERE quiz = ?1 AND (teacher = ?2 OR ?3 = 1)`).bind(n, me, +admin).run(); return json({ ok: true }); }
  // 신고. 0 은 틀린 문제 알림이라 숨기지 않고 만든 선생님에게만 보여 준다. 나머지는 서로 다른 세 사람이면 숨긴다
  if (sub === 'flag' && M === 'POST') {
    if (![0, 1, 2, 3].includes(body.why)) return no(400, 'why'); const r = await d.prepare('SELECT teacher FROM shelf WHERE quiz = ?1 AND live = 1').bind(n).first(); if (!r) return no(404, 'none'); if (r.teacher === me) return no(409, 'mine');
    await d.batch([d.prepare('INSERT INTO flags (quiz, teacher, why, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (quiz, teacher) DO UPDATE SET why = excluded.why').bind(n, me, body.why, now), d.prepare('UPDATE shelf SET hidden = 1 WHERE quiz = ?1 AND (SELECT COUNT(*) FROM flags WHERE quiz = ?1 AND why > 0) >= ?2').bind(n, HIDE)]); return json({ ok: true });
  }
  if (sub === 'okay' && M === 'POST') { if (!admin) return no(403, 'admin'); await d.batch([d.prepare('UPDATE shelf SET hidden = 0 WHERE quiz = ?1').bind(n), d.prepare('DELETE FROM flags WHERE quiz = ?1').bind(n)]); return json({ ok: true }); }
  return no(404, 'none');
}
