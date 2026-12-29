// 처음 화면: 방 코드 넣기, 소개 영상, 시작하는 법, 맵 포스터, 혼자 해 보기 창
import { partOf } from './core/subs.js';
import { soloSettings } from './core/solo.js';
import { $, $$, store, esc } from './util.js'; import { face } from './core/coat.js';
export const POSTERS = ['moon', 'cook', 'gulp', 'hide', 'octo', 'snow', 'kart', 'tail', 'last', 'roll', 'door', 'floor'];

export function home({ go, play, st, half }) {
  // 방 코드
  const code = $('#hc'); code.oninput = () => code.value = code.value.replace(/\D/g, '').slice(0, 6);
  $('#homeCode').onsubmit = e => { e.preventDefault(); const v = code.value; code.value = ''; go(v.length === 6 ? 'ban-' + v : v.length === 5 ? 'join-' + v : 'join'); };

  // 우리 반 들어가기: 이 기기로 들어간 적이 있으면 바로, 처음이면 반 코드를 넣는다
  const bans = () => { const l = Object.entries(store.get('malang.bans', {})); $('#myBan').innerHTML = l.map(([c, m]) => `<a class="me" href="#ban-${esc(c)}"><img src="${face(m.kind, m.hue)}" alt="" width="360" height="264"><span><b>${esc(m.cls || '우리 반')} 들어가기</b>${m.no}번 ${esc(m.nick)}</span></a>`).join(''); $('#myBan').hidden = !l.length; return l; };
  $('#goBan').onclick = () => { const l = bans(); if (l.length === 1) return go('ban-' + l[0][0]); $('#hcT').textContent = l.length ? '어느 반에 들어갈까요?' : '반 코드 여섯 자리를 넣어요'; $('.enter').scrollIntoView({ behavior: 'smooth', block: 'center' }); if (!l.length) code.focus({ preventScroll: true }); };

  // 소개 영상: 누를 때만 받는다. 끝나거나 다른 화면으로 가면 처음 그림으로 돌아간다
  const v = $('#tr'), box = v.parentNode, stop = () => { v.pause(); v.controls = false; box.classList.remove('on'); v.removeAttribute('src'); v.load(); };
  $('#play').onclick = () => { box.classList.add('on'); v.controls = true; v.src = innerWidth < 700 ? 'video/trailer-s.mp4' : 'video/trailer.mp4'; v.play().catch(() => {}); v.focus(); };
  v.onended = stop; v.onerror = () => v.hasAttribute('src') && stop();

  // 시작하는 세 단계: 4초마다 넘어가고, 한 번 누르면 멈춘다
  const step = $$('#p-home .st'), shot = $$('#p-home .cine .sc img'), seen = () => document.body.dataset.page === 'home' && !document.hidden; let n = 0, held = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const show = i => { n = i; step.forEach((b, j) => b.setAttribute('aria-pressed', i === j)); shot.forEach((b, j) => { b.classList.toggle('on', i === j); b.loading = 'eager'; }); };
  step.forEach((b, i) => b.onclick = () => { held = true; show(i); }); setInterval(() => held || !seen() || show((n + 1) % 3), 4000);

  // 맵 포스터
  const art = $$('#p-home .acc article'); art.forEach(a => a.onpointerenter = a.onclick = () => art.forEach(b => b.parentNode === a.parentNode && b.classList.toggle('on', a === b)));

  // 혼자 해 보기: 학년과 맵만 고르면 컴퓨터 친구들과 바로 논다
  const d = $('#soloD'), names = Object.fromEntries(art.map(a => [a.querySelector('[data-solo]').dataset.solo, a.querySelector('h3').textContent])); let grade = st.grade || partOf(st.sem).grade, map = 'kart';
  const draw = () => { $('#soloG').innerHTML = [1, 2, 3, 4, 5, 6].map(g => `<button type="button" data-g="${g}" aria-pressed="${g === grade}">${g}학년</button>`).join(''); $('#soloM').innerHTML = POSTERS.map(k => `<button type="button" data-m="${k}" aria-pressed="${k === map}"><img src="img/s/p-${k}.webp" loading="lazy" alt="">${names[k]}</button>`).join(''); };
  const open = m => { if (m) map = m; draw(); d.showModal(); };
  $('#soloG').onclick = e => { const g = +e.target.dataset.g; if (g) { grade = g; draw(); $(`#soloG [data-g="${g}"]`).focus(); } };
  $('#soloM').onclick = e => { const m = e.target.closest('button')?.dataset.m; if (m) { map = m; draw(); $(`#soloM [data-m="${m}"]`).focus(); } };
  $('#soloGo').onclick = () => open(); $$('[data-solo]').forEach(b => b.onclick = () => open(b.dataset.solo)); d.onclick = e => { if (e.target === d) d.close(); };
  $('#soloOn').onclick = e => play(e.target, soloSettings(map, grade, half()), () => d.close());
  addEventListener('hashchange', () => { d.close(); if (box.classList.contains('on')) stop(); });
  return bans;
}
