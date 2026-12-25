// 문제에 붙는 그림(q.pic)을 화면에 그린다. 앞 두 글자가 갈래다.
//  i:이름        그림 파일 img/q/이름.webp
//  c:#색,#색     색 카드
//  g:f           악상 기호 하나를 크게
//  s:G 4/4 C4q   오선보. G F 음자리표, 4/4 박자표, #1 b1 조표, 음은 C4 + 길이(w h q e s, 점은 .), 쉼표는 rq, 꼬리를 잇는 묶음은 [ ], 붙임줄과 이음줄은 ~, 마디선은 I 끝은 II 도돌이표는 I: :I, 화음은 C4+E4+G4w
//  n:q e q.      오선 없이 음표만
import { GLYPH as G } from './glyph.js';
let base = 2; const Y = p => { const m = /([A-G])([#b]?)(\d)/.exec(p); return -(('CDEFGAB'.indexOf(m[1]) + (+m[3] - 4) * 7) - base) * 50; };      // 맨 아래 줄(높은음자리표는 E4, 낮은음자리표는 G2)이 0, 한 칸이 100
const put = (k, x, y, s = 1) => `<path d="${G[k][0]}" transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}"/>`;
const TALL = { g: [-480, 790], F: [-140, 430], seg: [-360, 420], cod: [-400, 480] };
function score(src, staff) {
  base = /^F /.test(src) ? -10 : 2; let x = 40, o = '', beam = null, tie = null, last = null, top = -560, bot = 160; const line = (a, b, c, d, w = 12) => `<path d="M${a} ${b}L${c} ${d}" stroke="currentColor" stroke-width="${w}"/>`;
  const flush = () => { const l = beam; beam = null; if (!l?.length) return; const up = l.reduce((a, n) => a + n.y, 0) / l.length > -200, t = up ? Math.min(...l.map(n => n.y)) - 330 : Math.max(...l.map(n => n.y)) + 330, sx = n => n.x + (up ? 112 : 6), k = up ? 1 : -1; for (const n of l) o += line(sx(n), n.y, sx(n), t); const a = sx(l[0]) - 6, b = sx(l.at(-1)) + 6; o += `<path d="M${a} ${t}H${b}v${50 * k}H${a}z"/>`; if (l.every(n => n.d === 's')) o += `<path d="M${a} ${t + 75 * k}H${b}v${50 * k}H${a}z"/>`; top = Math.min(top, t - 40); bot = Math.max(bot, t + 40); };
  for (const t of src.trim().split(/\s+/)) { let m;
    if (t === 'G') { o += put('g', x, -100); x += 330; top = Math.min(top, -640); bot = Math.max(bot, 240); }
    else if (t === 'F') { o += put('F', x, -300); x += 340; }
    else if ((m = /^(\d)\/(\d)$/.exec(t))) { o += put('t' + m[1], x, -300) + put('t' + m[2], x, -100); x += 260; }
    else if ((m = /^([#b])(\d)$/.exec(t))) { const l = m[1] === '#' ? ['F5', 'C5', 'G5', 'D5'] : ['B4', 'E5', 'A4', 'D5']; for (let i = 0; i < +m[2]; i++, x += 105) o += put(m[1] === '#' ? 'sh' : 'fl', x, Y(l[i])); x += 70; }
    else if (t === '[') beam = []; else if (t === ']') { flush(); x += 30; }
    else if (t === '~') tie = last;
    else if (/^I/.test(t) || t === ':I') { const two = t !== 'I'; o += line(x + 10, 0, x + 10, -400, 14); if (t === 'II' || t === ':I') { o += line(x + 62, 0, x + 62, -400, 50); if (t === ':I') o += `<circle cx="${x - 40}" cy="-150" r="22"/><circle cx="${x - 40}" cy="-250" r="22"/>`; } if (t === 'I:') { o += line(x - 40, 0, x - 40, -400, 50) + `<circle cx="${x + 62}" cy="-150" r="22"/><circle cx="${x + 62}" cy="-250" r="22"/>`; } x += two ? 130 : 110; }
    else if ((m = /^r([whqes])(\.?)$/.exec(t))) { const k = { w: 'rw', h: 'rh', q: 'rq', e: 'r8', s: 'r16' }[m[1]]; o += put(k, x, m[1] === 'w' ? -300 : -200); if (m[2]) o += put('dot', x + 130, -250); if (!staff && 'wh'.includes(m[1])) o += line(x - 50, m[1] === 'w' ? -300 : -200, x + 170, m[1] === 'w' ? -300 : -200); x += { w: 330, h: 330, q: 260, e: 230, s: 230 }[m[1]]; }
    else if ((m = /^((?:[A-G][#b]?\d\+?)+)?([whqes])(\.?)$/.exec(t))) {
      const l = staff ? m[1].split('+').map(Y) : [-100], y = l[0], hi = l.at(-1), up = y > -200 || !staff, d = m[2]; if (m[1]?.[1] === '#' || m[1]?.[1] === 'b') { o += put(m[1][1] === '#' ? 'sh' : 'fl', x, y); x += 115; }
      if (staff) { for (let k = 100; k <= y; k += 100) o += line(x - 45, k, x + 163, k); for (let k = -500; k >= y; k -= 100) o += line(x - 45, k, x + 163, k); }
      for (const v of l) o += put({ w: 'w', h: 'h' }[d] || 'b', x, v); if (m[3]) o += put('dot', x + 160, y % 100 ? y : y - 50);
      if (tie) { const a = tie.x + 60, b = x + 60, c = up ? 1 : -1, h = y + 90 * c, g = tie.y + 90 * c; o += `<path d="M${a} ${g}Q${(a + b) / 2} ${Math[up ? 'max' : 'min'](g, h) + 110 * c} ${b} ${h}Q${(a + b) / 2} ${Math[up ? 'max' : 'min'](g, h) + 82 * c} ${a} ${g}z"/>`; bot = Math.max(bot, h + 110); top = Math.min(top, h - 110); tie = null; }
      if (beam) beam.push({ x, y, d }); else if (d !== 'w') { const sx = x + (up ? 112 : 6), sy = up ? hi - 350 : y + 350; o += line(sx, y, sx, sy); if ('es'.includes(d)) o += put((d === 'e' ? 'f8' : 'f16') + (up ? '' : 'd'), sx - 6, sy); top = Math.min(top, sy - 40); bot = Math.max(bot, sy + 40); }
      top = Math.min(top, y - 90); bot = Math.max(bot, y + 90); last = { x, y }; x += ({ w: 420, h: 360, q: 290, e: 250, s: 210 }[d]) + (m[3] ? 70 : 0) + (up && 'es'.includes(d) && !beam ? 60 : 0); }
  }
  flush(); x += 10; const w = Math.max(x, staff ? 700 : 300); if (staff) o = [0, 1, 2, 3, 4].map(i => line(0, -i * 100, w, -i * 100, 10)).join('') + o; else { top = -520; bot = 60; }
  return `<svg class="art score" viewBox="-20 ${top} ${w + 40} ${bot - top}" fill="currentColor" role="img" aria-label="악보" style="--w:${((w + 40) / (bot - top)).toFixed(2)}">${o}</svg>`;
}
export function picHTML(p) {
  if (!p) return ''; const k = p[0], v = p.slice(2);
  if (k === 'i') return `<img class="art" src="img/q/${encodeURIComponent(v)}.webp" alt="문제 그림">`;
  if (k === 'c') { const l = v.split(','), n = l.length; return `<svg class="art chips" viewBox="0 0 ${n * 120} 110" role="img" aria-label="색 카드" style="--w:${(n * 120 / 110).toFixed(2)}">${l.map((c, i) => `<rect x="${i * 120 + 5}" y="5" width="110" height="100" rx="22" fill="${/^#[0-9a-f]{3,8}$/i.test(c) ? c : '#fff'}" stroke="#103d45" stroke-width="5"/>`).join('')}</svg>`; }
  if (k === 'g') { const w = G[v][1], [y, h] = TALL[v] || [-330, 520]; return `<svg class="art score" viewBox="-60 ${y} ${w + 120} ${h}" fill="currentColor" role="img" aria-label="악상 기호" style="--w:${((w + 120) / h).toFixed(2)}">${put(v, 0, 0)}</svg>`; }
  return score(v, k === 's');
}
