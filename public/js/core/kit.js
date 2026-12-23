// 문제를 만들 때 함께 쓰는 도구. 뽑기(R)는 build 가 바꿔 끼운다.
export let R = Math.random; export const setR = f => { R = f; };
export const ri = (a, b) => a + Math.floor(R() * (b - a + 1)), pk = a => a[ri(0, a.length - 1)];
export const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a), lcm = (a, b) => a / gcd(a, b) * b;
export const divs = n => { const o = []; for (let i = 1; i <= n; i++) if (n % i === 0) o.push(i); return o; };
// 받침에 따라 조사를 고른다: jo(6, '과와') → '6과'
export const jo = (n, p) => { const s = String(n).replace(/[}\s]|\{.*\//g, ''), c = s.at(-1); const has = /\d/.test(c) ? '013678'.includes(c) : (c.charCodeAt(0) - 0xac00) % 28 > 0; return n + p[has ? 0 : 1]; };
export const ro = n => String(n) + ('036'.includes(String(n).at(-1)) ? '으로' : '로');
export const raw = (n, d) => `{${n}/${d}}`;
// 기약분수로 고쳐 대분수나 자연수로 적는다. 값이 같으면 글자도 같다.
export const fr = (n, d) => { const g = gcd(n, d); n /= g; d /= g; if (d === 1) return String(n); const w = Math.floor(n / d); return w ? `{${w} ${n - w * d}/${d}}` : `{${n}/${d}}`; };
export const dec = (n, p) => { const s = (n / 10 ** p).toFixed(p); return p ? s.replace(/\.?0+$/, '') : s; };
export const cm = n => n.toLocaleString('en-US');
export const mc = (code, q, a, w, why) => ({ code, q, a: String(a), w: w.map(String), why });
export const ox = (code, q, a, why) => ({ code, q, ox: true, a, why });
export const cop = (lo, hi) => { let a, b; do { a = ri(lo, hi); b = ri(lo, hi); } while (a === b || gcd(a, b) !== 1); return [a, b]; };
export const prop = (lo = 3, hi = 9) => { let n, d; do { d = ri(lo, hi); n = ri(1, d - 1); } while (gcd(n, d) !== 1); return [n, d]; };
// 보기를 적게 낸다: few(문제, 2) 는 보기 세 개
export const few = (m, k = 2) => ({ ...m, k });
export const ye = x => { const s = String(x).replace(/[.\s]/g, ''), c = s.at(-1), b = /\d/.test(c) ? '013678'.includes(c) : (c.charCodeAt(0) - 0xac00) % 28 > 0; return x + (b ? '이에요' : '예요'); };
export const sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 서로 다른 수 n개
export const dif = (n, f) => { const s = new Set(); while (s.size < n) s.add(f()); return [...s]; };
// 약분하지 않은 분수: 가분수는 대분수로 고친다
export const mix = (n, d) => n % d === 0 ? String(n / d) : n > d ? `{${Math.floor(n / d)} ${n % d}/${d}}` : `{${n}/${d}}`;
// 한자어로 읽기: 1234 → 천이백삼십사
const D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'], four = n => [[1000, '천'], [100, '백'], [10, '십'], [1, '']].map(([p, t]) => { const d = Math.floor(n / p) % 10; return d ? (d === 1 && p > 1 ? '' : D[d]) + t : ''; }).join('');
export const read = n => { if (!n) return '영'; const e = Math.floor(n / 1e8), m = Math.floor(n / 1e4) % 1e4, r = n % 1e4; return [e && four(e) + '억', m && (m === 1 && !e ? '만' : four(m) + '만'), r && four(r)].filter(Boolean).join(' '); };
// 우리말로 세기: 23 → 스물셋
export const count = n => ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'][Math.floor(n / 10)] + ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'][n % 10];
