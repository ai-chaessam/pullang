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
export const ye = x => { const s = String(x).replace(/[.\s\]?!]/g, ''), c = s.at(-1), b = /\d/.test(c) ? '013678'.includes(c) : (c.charCodeAt(0) - 0xac00) % 28 > 0; return x + (b ? '이에요' : '예요'); };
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
// 손으로 쓴 문제 묶음(국어, 사회, 과학). 한 줄에 '본문|답|오답/오답/오답|풀이'. 답이 O나 X면 O, X 문제가 된다.
// 물음의 @ 자리에 본문이 들어가고, ~ 는 줄 바꿈, _ 는 빈칸이다. 풀이를 비우면 why 를 쓰고, why 의 % 는 '답이에요'로 바뀐다.
const blank = s => s.replace(/~/g, '\n').replace(/_/g, '(\u2003)');
// 본문을 <i:별밤> 처럼 시작하면 그 그림이 문제에 붙는다(그리는 법은 view/pic.js). 그림이 같은 문제를 여럿 쓰려면 물음을 다르게 쓴다
// 영어: why 의 & 는 답, # 는 본문이다. rows 끝에 true 를 주면 듣기 문제가 되어 본문을 보여 주지 않고 소리로 읽어 준다(say)
export function rows(code, stem, text, why = '', ear = false) {
  const l = text.trim().split('\n').map(x => { let [b, a, w = '', y = ''] = x.trim().split('|').map(s => s.trim()); const p = /^<([^>]+)>\s*(.*)$/.exec(b); if (p) b = p[2]; return { q: blank(stem.replace('@', () => b)).trim(), ...(p && { pic: p[1] }), a, w: w ? w.split('/').map(s => s.trim()) : [], why: y || why.replace(/[%&#]/g, m => m === '%' ? ye(a) : m === '&' ? a : b), ...(ear && { say: b }) }; });
  const f = () => { const r = pk(l), m = r.a === 'O' || r.a === 'X' ? ox(code, r.q, r.a === 'O', r.why) : { ...mc(code, r.q, r.a, sh(r.w), r.why), k: Math.min(3, r.w.length) }; return r.pic ? { ...m, pic: r.pic } : ear ? { ...m, say: r.say } : m; };
  f.rows = l; f.code = code; f.ear = ear; return f;
}
// 한글 낱자: 글자를 자음자, 모음자, 받침으로 나누고 합친다
export const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
export const split = s => { const n = s.charCodeAt(0) - 0xac00; return [CHO[Math.floor(n / 588)], JUNG[Math.floor(n / 28) % 21], JONG[n % 28]]; };
export const join = (a, b, c = '') => String.fromCharCode(0xac00 + CHO.indexOf(a) * 588 + JUNG.indexOf(b) * 28 + JONG.indexOf(c));
