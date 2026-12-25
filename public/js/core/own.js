// 선생님이 직접 만든 퀴즈. 방 설정(settings.own)에 문제까지 담아 보내서, 서버는 방을 열 때 표를 다시 읽지 않는다.
// 퀴즈 하나: { id: 'my-12', name, qs: [{ q, c, a, why }] }. 보기 고르기는 c 의 첫 칸이 정답(a 0), O X 는 c 가 ['O', 'X']
export const LIM = { name: 24, q: 100, c: 20, why: 100 }, MAX_Q = 50, MAX_SUM = 60;      // 한 퀴즈 50문제, 한 번에 60문제까지
export const isOwn = id => String(id).startsWith('my-');
const cut = (s, n) => [...s].slice(0, n).join('');
const line = (s, n) => cut(String(s ?? '').replace(/[\u0000-\u001f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069]+/g, ' ').replace(/ {2,}/g, ' ').trim(), n);
const lines = (s, n) => cut(String(s ?? '').replace(/\r\n?/g, '\n').split('\n').map(x => line(x, n)).filter(Boolean).slice(0, 4).join('\n'), n).trim();
export const isOX = x => x?.c?.length === 2 && x.c[0] === 'O' && x.c[1] === 'X';
export const blank = ox => ({ q: '', c: ox ? ['O', 'X'] : ['', '', '', ''], a: 0, why: '' });

// 저장할 모습. 덜 쓴 문제도 그대로 둔다
export function draft(o) {
  const qs = (Array.isArray(o?.qs) ? o.qs : []).filter(x => x && typeof x === 'object').slice(0, MAX_Q).map(x => {
    const ox = isOX(x), c = ox ? ['O', 'X'] : Array.from({ length: 4 }, (_, i) => line(Array.isArray(x.c) ? x.c[i] : '', LIM.c));
    return { q: lines(x.q, LIM.q), c, a: ox && x.a === 1 ? 1 : 0, why: line(x.why, LIM.why) };
  });
  return { name: line(o?.name, LIM.name), qs };
}
// 게임에 낼 모습. 덜 썼으면 null
export function ready(x) {
  const q = lines(x?.q, LIM.q), l = Array.isArray(x?.c) ? x.c.slice(0, 4).map(s => line(s, LIM.c)) : [], a = l[x?.a], c = l.filter(Boolean);
  if (!q || !a || c.length < 2 || new Set(c).size < c.length) return null; return { q, c, a: c.indexOf(a), why: line(x.why, LIM.why) };
}
// 무엇이 모자라는지 선생님에게 알려 주는 말
export const lack = x => ready(x) ? '' : !lines(x.q, 9) ? '문제를 적어 주세요' : !line(x.c[0], 9) ? '정답을 적어 주세요' : x.c.filter(s => line(s, 9)).length < 2 ? '오답을 하나 이상 적어 주세요' : '똑같은 보기가 있어요';

// 방 설정에 담겨 온 퀴즈를 믿지 않고 다시 다듬는다. 고른 것(ids)만, 모두 합쳐 60문제까지
export function cleanOwn(l, ids) {
  let left = MAX_SUM; const out = [], seen = new Set();
  for (const o of Array.isArray(l) ? l.slice(0, 20) : []) {
    const id = String(o?.id ?? ''); if (!/^my-\w{1,16}$/.test(id) || seen.has(id) || !ids.includes(id)) continue; seen.add(id);
    const qs = (Array.isArray(o.qs) ? o.qs : []).slice(0, MAX_Q).map(ready).filter(Boolean).slice(0, left); if (!qs.length) continue; left -= qs.length; out.push({ id, name: line(o.name, LIM.name) || '내 퀴즈', qs });
  }
  return out;
}
// 단원처럼 다룰 수 있게 바꾼 것 (bank.js 가 쓴다)
export const ownUnit = o => ({ id: o.id, name: o.name, own: true, t: o.qs });

// 리포트에서 다시 풀 때: 기록에 남은 문제로 퀴즈를 되살린다. { own, types }
export function revive(l) {
  const m = new Map(), types = []; for (const q of l) { if (!isOwn(q.unit)) continue; const o = m.get(q.unit) || { id: q.unit, name: q.own, qs: [] }; if (!o.qs.some(x => x.q === q.q)) { types.push([q.unit, o.qs.length]); o.qs.push({ q: q.q, c: q.c, a: q.a, why: q.why }); } m.set(q.unit, o); }
  return { own: [...m.values()], types };
}

// 표에서 복사한 글을 문제로 바꾼다. 칸 순서: 문제, 정답, 오답, 오답, 오답, 풀이. 정답이 O 나 X 면 O X 문제
export function fromTable(text) {
  const rows = [[]]; let s = String(text ?? '').replace(/\r\n?/g, '\n'), cell = '', q = false; const sep = s.includes('\t') ? '\t' : '|', end = () => { rows.at(-1).push(cell.trim()); cell = ''; };
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += c; i++; } else q = false; } else if (c === '"' && !cell && s.indexOf('"', i + 1) > 0) q = true; else if (c === sep) end(); else if (c === '\n') { end(); rows.push([]); } else cell += c; } end();
  const out = []; for (let r of rows) {
    if (sep === '|' && r[0] === '' && r.length > 2) r = r.slice(1); if (!r[0] || !r[1] || /^문제$/.test(r[0]) || /^[-: ]+$/.test(r[0])) continue;
    const ox = /^[oO○ㅇ0]$/.test(r[1]) ? 0 : /^[xX×✕]$/.test(r[1]) ? 1 : -1, w = r.slice(2, 5).filter(Boolean);
    if (ox >= 0 && w.every(x => /^[oOxX○×✕]$/.test(x) || x === r.slice(2).filter(Boolean).at(-1)) && !(w.length > 1 && !/^[oOxX○×✕]$/.test(w[0]))) { const why = r[5] || (w.length && !/^[oOxX○×✕]$/.test(w.at(-1)) ? w.at(-1) : ''); out.push({ q: r[0], c: ['O', 'X'], a: ox, why }); }
    else out.push({ q: r[0], c: [r[1], r[2] || '', r[3] || '', r[4] || ''], a: 0, why: r[5] || '' });
  }
  return draft({ qs: out }).qs;
}
