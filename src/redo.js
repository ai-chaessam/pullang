// 틀린 문제 다시 풀기: 우리 반 학생이 수업에서 틀린 문제를 모아 혼자 다시 푼다. 다시 맞힌 문제 번호만 저장한다
import { UNIT_BY_ID, build } from './quiz/bank.js';
import { isOX } from '../public/js/core/own.js';
import { PER } from '../public/js/core/wear.js';
const LESSONS = 20, PLAY = 10, idOf = (l, k) => `${l}.${k}`;
const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const doneOf = s => String(s || '').split(',').filter(Boolean).map(Number);

// 수업 기록에서 아직 다시 맞히지 못한 문제. 같은 문제를 여러 번 틀렸으면 하나로 묶는다(ids). 고르지 못한 것도 틀린 것으로 본다
export function wrongs(rows) {
  const m = new Map(); let done = 0;
  for (const r of rows) { const ans = JSON.parse(r.ans), did = doneOf(r.done); JSON.parse(r.qs).forEach((q, k) => { const x = ans[k]; if (!x || x[0] === q.a) return; if (did.includes(k)) return done++; const key = [q.q, q.c[q.a], q.say || '', q.pic || ''].join('\n'), o = m.get(key); if (o) o.ids.push(idOf(r.id, k)); else m.set(key, { ids: [idOf(r.id, k)], q, pick: x[0], at: r.at, title: r.title }); }); }
  return { list: [...m.values()], done };
}
// 게임에 낼 문제: 숫자나 낱말이 바뀌는 유형은 새로 만들고, 나머지는 틀린 바로 그 문제를 보기만 섞어서 낸다
export function again({ ids, q }) {
  const u = Object.hasOwn(UNIT_BY_ID, q.unit) && UNIT_BY_ID[q.unit], f = u && u.t[q.i]; if (f && !f.rows) try { const n = build(u, q.i); if (n.code === q.code) return { ...n, rid: ids[0] }; } catch (e) { console.error('redo', e.message); }
  const { by, ok, n, okAll, nAll, ...x } = q; if (isOX(x)) return { ...x, rid: ids[0] }; const a = x.c[x.a], c = sh([...x.c]); return { ...x, c, a: c.indexOf(a), rid: ids[0] };
}

export async function redo(d, body, now) {
  const s = await d.prepare("SELECT id, class FROM students WHERE key = ?1 AND nick != ''").bind(String(body.key || '')).first(); if (!s) return null;
  const { list, done } = wrongs((await d.prepare('SELECT l.id, l.at, l.title, l.qs, r.ans, v.done FROM (SELECT * FROM lessons WHERE class = ?2 ORDER BY at DESC LIMIT ?3) l JOIN results r ON r.lesson = l.id AND r.student = ?1 LEFT JOIN reviews v ON v.lesson = l.id AND v.student = ?1 ORDER BY l.at DESC').bind(s.id, s.class, LESSONS).all()).results);
  if (body.play) return { qs: sh(list.slice(0, PLAY).map(again)) };
  if (Array.isArray(body.done)) {
    const hit = list.filter(x => body.done.slice(0, 60).includes(x.ids[0])), by = {}; for (const x of hit) for (const id of x.ids) { const i = id.lastIndexOf('.'); (by[id.slice(0, i)] ||= []).push(+id.slice(i + 1)); } if (!hit.length) return { n: 0, left: list.length, jelly: 0 };
    // 같은 문제로 젤리를 두 번 주지 않는다: 이미 적힌 번호는 위에서 빠졌다
    await d.batch([...Object.entries(by).map(([l, ks]) => d.prepare("INSERT INTO reviews (lesson, student, done, at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (lesson, student) DO UPDATE SET done = done || ',' || excluded.done, at = excluded.at").bind(l, s.id, ks.join(','), now)), d.prepare('UPDATE closets SET jelly = jelly + ?2 WHERE student = ?1').bind(s.id, hit.length * PER)]);
    return { n: hit.length, left: list.length - hit.length, jelly: hit.length * PER };
  }
  return { n: list.length, done, list: body.list ? list.slice(0, 60).map(({ q, pick, at, title }) => ({ q: q.q, c: q.c, a: q.a, why: q.why, say: q.say, pic: q.pic, pick, at, title })) : undefined };
}
