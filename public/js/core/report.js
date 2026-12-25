// 수업 기록 계산. 서버와 브라우저가 함께 쓴다.
// 답 하나는 [고른 보기, 걸린 밀리초]. 고르지 못했으면 보기가 -1, 그때 없었으면 null.
import { UNIT_BY_ID } from './units.js'; import { SUBS, partOf } from './subs.js'; import { said } from './tune.js'; import { isOwn } from './own.js';
export const KIND = ['안전교육', '계기교육'];
export const semName = s => { const p = partOf(s); if (p.sub === 'a') return `${p.grade}~${p.grade + 1}학년 ${KIND[p.sem - 1] || SUBS.a}`; return `${p.grade}학년${p.sem ? ` ${p.sem}학기` : ''}${p.sub ? ' ' + SUBS[p.sub] : ''}`; };
// 고른 단원을 한 줄로: 5학년 2학기 분수의 곱셈 외 2개 단원
export const pickName = (units, own) => { const u = UNIT_BY_ID[units[0]], n = units.length - 1, kor = units.filter(x => isOwn(x) || 'kaemrph'.includes(x[2])).length; return `${u ? `${semName(u.id)} ${u.name}` : own?.find(o => o.id === units[0])?.name || '내 퀴즈'}${n ? ` 외 ${n}개${!kor ? ' 단원' : kor > n ? ' 주제' : ''}` : ''}`; };
export const titleOf = ({ units, types, own }) => pickName(units, own) + (types ? ' 다시 풀기' : '');
export const mark = (x, q) => !x ? '' : x[0] === q.a ? 'O' : x[0] < 0 ? '-' : 'X';        // O 맞음, X 틀림, - 못 고름, 빈칸 없었음
export const pct = (ok, n) => n ? Math.round(ok / n * 100) : 0;

// 문제마다 몇 명이 맞혔고, 틀린 답은 무엇이 많았는지
export function questionStats(qs, rows) {
  return qs.map((q, k) => {
    const l = rows.map(r => r.ans[k]).filter(Boolean), by = q.c.map((_, i) => l.filter(x => x[0] === i).length), miss = by.map((n, i) => [n, i]).filter(([n, i]) => i !== q.a && n).sort((a, b) => b[0] - a[0])[0];
    return { ...q, k, n: l.length, ok: by[q.a], by, none: l.filter(x => x[0] < 0).length, miss: miss ? { i: miss[1], n: miss[0] } : null };
  });
}
export const hardOnes = (st, n = 3) => st.filter(q => q.n && q.ok < q.n).sort((a, b) => a.ok / a.n - b.ok / b.n).slice(0, n);
export const typesOf = l => { const seen = new Set(); return l.filter(q => { const k = q.unit + q.i; return !seen.has(k) && seen.add(k); }).map(q => [q.unit, q.i]); };

// 한 학생의 여러 수업을 성취기준으로 묶는다. 많이 틀린 것부터
export function standards(rows) {
  const m = new Map();
  for (const r of rows) r.qs.forEach((q, k) => { const x = r.ans[k]; if (!x) return; const id = q.code || q.unit, e = m.get(id) || { code: q.code, own: q.own, unit: q.unit, ok: 0, n: 0, wrong: [] }; e.n++; if (x[0] === q.a) e.ok++; else e.wrong.push(q); m.set(id, e); });
  return [...m.values()].sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
}
// 엑셀에서 여는 표. 칸이 = + - @ 로 시작하면 계산식으로 바뀌지 않게 막는다
const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && s !== '-') s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function csvOf(lesson, nameOf = () => '') {
  const l = lesson, head = ['번호', '이름', '별명', '맞힌 수', '푼 수', ...l.qs.map((_, k) => `${k + 1}번`)], plain = s => String(s).replace(/\{(?:([^{} ]+) )?([^{}/]+)\/([^{}]+)\}/g, (_, w, n, d) => `${w ? w + '와 ' : ''}${n}/${d}`);
  return '\ufeff' + [head, ...l.rows.map(r => [r.no, nameOf(r.no), r.nick, r.ok, r.ans.filter(Boolean).length, ...l.qs.map((q, k) => mark(r.ans[k], q))]), [], ['문제', '성취기준', '질문', '정답'], ...l.qs.map((q, k) => [`${k + 1}번`, q.code || q.own, plain(q.q) + (q.say ? ` (${said(q.say)})` : ''), plain(q.c[q.a])])].map(r => r.map(cell).join(',')).join('\r\n');
}
