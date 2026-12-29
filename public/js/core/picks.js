// 고른 퀴즈 담아 두기. st: { units: [번호], own: [직접 만든 퀴즈], done: 한 판 했는지, at: 마지막으로 만진 시각, last: { units, own } }
// 한 판 한 뒤에 다시 고르러 오면 빈손으로 시작한다. 앞에 고른 것이 남아 있으면 모르고 하나 더 골라 두 개가 섞인다. 앞의 것은 last 에 두었다가 한 번 눌러 되살린다.
import { isOwn } from './own.js';
export const OLD = 3 * 3600e3;      // 세 시간 넘게 그대로면 지난 수업에 고른 것으로 본다

export function fresh(st, now) {
  if (!st.done && !(st.units.length && now - (st.at || 0) >= OLD)) return false;
  if (st.units.length) st.last = { units: st.units, own: st.own }; st.done = 0; st.units = []; st.own = []; return true;
}
// 지난번 퀴즈를 되살린다. 그 사이에 고른 것이 있으면 함께 둔다
export function again(st) { const l = st.last; if (!l) return; st.last = null; st.own = [...st.own.filter(o => !l.own.some(x => x.id === o.id)), ...l.own]; st.units = [...new Set([...l.units, ...st.units])]; }
export function put(st, o, only) { st.own = only ? [o] : [...st.own.filter(x => x.id !== o.id), o]; st.units = only ? [o.id] : [...new Set([...st.units, o.id])]; }
export function cut(st, id) { st.units = st.units.filter(u => u !== id); st.own = st.own.filter(o => o.id !== id); }
// 지운 퀴즈는 지난번 것에서도 뺀다. 고친 퀴즈는 고친 대로 바꾼다
export function gone(st, id) { cut(st, id); if (st.last) { cut(st.last, id); if (!st.last.units.length) st.last = null; } }
export function mend(st, o) { for (const x of [st, st.last]) if (x) x.own = x.own.map(y => y.id === o.id ? o : y); }
// 기기에 적어 둔 것을 읽을 때, 없어진 단원과 짝이 안 맞는 것을 버린다
export function tidy(x, known) {
  if (!x || !Array.isArray(x.units)) return null; const own = Array.isArray(x.own) ? x.own.filter(o => isOwn(o?.id) && Array.isArray(o.qs)) : [], units = x.units.filter(u => known(u) || own.some(o => o.id === u));
  return { units, own: own.filter(o => units.includes(o.id)) };
}
