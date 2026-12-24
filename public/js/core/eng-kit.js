// 영어 낱말 표로 문제를 만드는 도구. 표는 한 줄에 '갈래: 낱말=뜻=그림, ...' 이고, 오답은 같은 갈래에서 고른다.
import { rows } from './kit.js';
export const table = s => s.trim().split('\n').map(l => l.slice(l.indexOf(':') + 1).split(',').map(x => { const [en, ko, pic] = x.trim().split('='); return { en, ko, pic }; }));
const near = (g, i) => [1, 2, 3, 4, 5].map(k => g[(i + k) % g.length]).filter((x, k, l) => x !== g[i] && l.indexOf(x) === k);
const lines = (t, q, a, want = () => true) => t.flatMap(g => g.map((w, i) => want(w) && `${q(w)}|${a(w)}|${near(g, i).map(a).join('/')}|${w.en}의 뜻은 ${w.ko}`).filter(Boolean)).join('\n');
const end = f => { for (const r of f.rows) { const c = r.why.at(-1), n = c.charCodeAt(0) - 0xac00; if (n >= 0 && n < 11172) r.why += n % 28 ? '이에요.' : '예요.'; } return f; };
const en = w => w.en, ko = w => w.ko;
// 그림 보고 낱말, 낱말 보고 뜻, 뜻 보고 낱말, 듣고 뜻, 듣고 낱말
export const picWord = (c, t) => end(rows(c, '@\n그림에 맞는 낱말은?', lines(t, w => w.pic, en, w => w.pic)));
export const wordKo = (c, t) => end(rows(c, '@\n이 말의 뜻은?', lines(t, en, ko)));
export const koWord = (c, t) => end(rows(c, '영어로 하면?\n@', lines(t, ko, en)));
export const hearKo = (c, t) => end(rows(c, '🔊 잘 들어요. 들은 말의 뜻은?', lines(t, en, ko), '', true));
export const hearWord = (c, t) => end(rows(c, '🔊 잘 들어요. 들은 말은?', lines(t, en, en), '', true));
// 듣기 한 줄: '읽어 줄 말|답|오답/오답/오답'. 두 사람이 주고받는 말은 ' - ' 로 나누면 목소리를 바꿔 읽는다
export const hear = (c, stem, text, why = '“#” 하고 말했어요.') => rows(c, '🔊 잘 들어요. ' + stem, text, why, true);
