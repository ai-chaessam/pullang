// 악기로 들려주는 문제. 읽어 줄 말(say)이 ♪ 로 시작하면 목소리 대신 악기로 낸다.
// '♪이름|빠르기|세기|악기 음 음 음|악기 음 음'. 음은 C4:길이@세기, 쉼은 -, 화음은 C4+E4+G4, 타악기는 x 나 소리 이름(장구의 deong, deok, kung). 길이는 박, 비우면 1.
// 빠르기와 세기는 80>160 처럼 적으면 처음부터 끝까지 고르게 바뀐다. 이름은 정답을 볼 때 보여 준다
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return m ? (+m[3] + 1) * 12 + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] ? -1 : 0) : null; };
export const isTune = s => s?.[0] === '♪', said = s => isTune(s) ? s.slice(1).split('|')[0] : s;
const ramp = s => { const [a, b = a] = s.split('>').map(Number); return [a, b]; };
export function parse(s) {
  const [name, bpm, vol, ...tr] = s.slice(1).split('|'), [b0, b1] = ramp(bpm), [v0, v1] = ramp(vol), ev = []; let end = 0;
  for (const t of tr) { const [inst, ...l] = t.trim().split(/\s+/); let at = 0; for (const x of l) { const [, n, d = 1, v = 1] = /^([^:@]+)(?::([\d.]+))?(?:@([\d.]+))?$/.exec(x); if (n !== '-') for (const k of n.split('+')) ev.push({ inst: midi(k) === null && k !== 'x' ? k : inst, at, d: +d, v: +v, m: midi(k) }); at += +d; } end = Math.max(end, at); }
  // 박을 초로 바꾼다. 빠르기가 바뀌면 조금씩 더해 간다
  const sec = b => { if (b0 === b1) return b * 60 / b0; let t = 0; const n = Math.ceil(b * 8); for (let i = 0; i < n; i++) t += b / n * 60 / (b0 + (b1 - b0) * Math.min(1, (i + .5) / n * b / end)); return t; };
  return { name, end: sec(end), ev: ev.map(e => ({ inst: e.inst, m: e.m, t: sec(e.at), d: sec(e.at + e.d) - sec(e.at), v: e.v * (v0 + (v1 - v0) * (end ? e.at / end : 0)) })).sort((a, b) => a.t - b.t) };
}
