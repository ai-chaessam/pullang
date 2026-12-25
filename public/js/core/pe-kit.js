// 체육에서 숫자가 바뀌는 문제를 만드는 도구: 기록 견주기와 맥박
import { ri, pk, sh, dif, mc } from './kit.js';
const KIND = { run: ['50 m 달리기', () => (ri(82, 119) / 10).toFixed(1) + '초', -1, '달리기는 시간이 짧을수록 빨라요.'], jump: ['제자리멀리뛰기', () => ri(95, 185) + ' cm', 1, '멀리뛰기는 거리가 길수록 좋은 기록이에요.'], throw: ['공 멀리 던지기', () => ri(9, 29) + ' m', 1, '던지기는 거리가 길수록 좋은 기록이에요.'] };
const best = (l, d) => l.reduce((a, b) => (parseFloat(b) - parseFloat(a)) * d > 0 ? b : a);
// 네 기록 가운데 가장 좋은 것과 가장 아쉬운 것
export const record = (code, kind) => () => { const [name, f, d, why] = KIND[kind], l = dif(4, f), b = best(l, d), w = best(l, -d), top = ri(0, 2) > 0; return mc(code, `${name} 기록이에요. ${top ? '가장 좋은' : '가장 아쉬운'} 기록은?\n(${l.join(', ')})`, top ? b : w, l.filter(x => x !== (top ? b : w)), why); };
export const pulse = code => () => { const s = pk([10, 15, 20, 30]), k = 60 / s, n = Math.round(ri(66, 138) / k), a = n * k; return mc(code, `${s}초 동안 맥박을 재니 ${n}번이었어요. 1분 동안 뛰는 횟수는?`, a + '번', sh([a + k, a - k, n * (k - 1), a + 10, n + 60].filter((x, i, l) => x !== a && x > 0 && l.indexOf(x) === i)).map(x => x + '번'), `${s}초의 ${k}배가 1분이니 ${n} × ${k} = ${a}번이에요.`); };
