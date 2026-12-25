// 문제를 브라우저로 조금씩만 내보낸다: 문제 보기(한 번에 12개)와 혼자 하기(한 판 치)
import { UNIT_BY_ID, build, pickQuestions } from './bank.js';
import { cleanSettings } from '../../public/js/core/game.js';
export const LOOK = 12;
const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function look(id) {
  const u = Object.hasOwn(UNIT_BY_ID, id) && UNIT_BY_ID[id]; if (!u) return null; const auto = u.t.some(f => !f.rows);
  const all = u.t.flatMap((f, i) => f.rows ? f.rows.map(r => () => { const c = r.w.length ? sh([r.a, ...r.w.slice(0, 3)]) : ['O', 'X']; return { q: r.q, say: r.say, pic: r.pic, c, a: c.indexOf(r.a), why: r.why, code: f.code }; }) : [() => { const { q, say, pic, c, a, why, code } = build(u, i); return { q, say, pic, c, a, why, code }; }]);
  return { name: u.name, auto, n: all.length, qs: sh(all).slice(0, LOOK).map(f => f()) };
}
export const pack = settings => pickQuestions(cleanSettings(settings));
