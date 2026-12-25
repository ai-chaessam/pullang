// 틀린 문제 다시 풀기(학생 화면): 수업에서 틀린 문제를 살펴보고, 맵을 골라 게임으로 다시 푼다
import { $, $$, api, store, esc, math, toast, hold } from './util.js';
import { picHTML } from './view/pic.js';
import { isTune, said } from './core/tune.js';
import { POSTERS } from './home.js';
import { PER } from './core/wear.js';

// 우리 반 화면에 놓는 카드. 틀린 문제가 없으면 아무것도 안 보인다
export async function card(box, m, open) {
  let r; try { r = await api('redo', 'POST', { key: m.key }); } catch { return; } if (!box?.isConnected) return;
  if (r.n) { box.innerHTML = `<button type="button" class="redoC"><img src="img/c-star.webp" alt="" width="360" height="276"><span><b>틀린 문제 다시 풀기</b>${r.n}문제가 기다려요. 다시 맞히면 젤리도 받아요.</span></button>`; box.firstChild.onclick = open; }
  else if (r.done) box.innerHTML = '<p class="redoC all"><img src="img/c-star.webp" alt="" width="360" height="276"><span><b>틀린 문제를 모두 다시 맞혔어요!</b>정말 멋져요.</span></p>';
}

export async function show(ctx, box, m, back) {
  const r = await api('redo', 'POST', { key: m.key, list: true }); if (!r.n) { toast('틀린 문제가 없어요. 멋져요!'); return back(); }
  let map = store.get('malang.redo', 'kart'); if (!POSTERS.includes(map)) map = 'kart'; const name = Object.fromEntries(ctx.maps.map(x => [x.id, x.name])), low = r.list.some(q => /^[12]/.test(q.unit || ''));
  $('#banGo').hidden = true; $('#banMsg').textContent = '';
  box.innerHTML = `<button type="button" class="back" id="rBack">← 우리 반 화면으로 돌아가기</button><h1>틀린 ${r.n}문제를 다시 풀어요</h1><p class="lead">다시 맞힌 문제는 여기에서 사라지고, 하나마다 젤리를 ${PER}개씩 받아요.${r.n > 10 ? ' 한 판에 10문제씩 나와요.' : ''}</p>
    <h2>어디에서 풀까요?</h2><div class="pp" id="rM" role="group" aria-label="맵">${POSTERS.map(k => `<button type="button" data-m="${k}" aria-pressed="${k === map}"><img src="img/p-${k}.webp" alt="" loading="lazy">${name[k]}</button>`).join('')}</div><button type="button" class="btn l" id="rGo">게임으로 다시 풀기</button>
    <h2 class="look1">먼저 살펴봐요</h2><p class="hint">숫자나 낱말이 바뀌는 문제는 게임에서 새로 바뀌어 나와요.</p><ol class="redoL">${r.list.map(q => `<li><p class="q">${math(q.q)}</p>${picHTML(q.pic)}${q.say ? `<p>${isTune(q.say) ? `들은 소리: ${esc(said(q.say))}` : `들은 말 “${esc(q.say)}”`}</p>` : ''}<div><span class="no">${q.pick < 0 ? '고르지 못했어요' : `내가 고른 답 <b>${math(q.c[q.pick])}</b>`}</span><span class="ok">정답 <b>${math(q.c[q.a])}</b></span></div>${q.why ? `<small>${math(q.why)}</small>` : ''}</li>`).join('')}</ol>`; scrollTo(0, 0);
  $('#rBack').onclick = back; $('#rM').onclick = e => { const b = e.target.closest('button'); if (!b) return; map = b.dataset.m; store.set('malang.redo', map); $$('#rM button').forEach(x => x.ariaPressed = x === b); };
  $('#rGo').onclick = () => hold($('#rGo'), async () => { const b = $('#rGo'), t = b.textContent; b.textContent = '말랑이를 부르고 있어요'; try { await ctx.redo(m, { map, units: ['5-2-1'], first: true, count: 10, time: low ? 30 : 20, mode: 'score', bots: 15, gimmick: true, listen: 'me' }); } catch (e) { console.error(e); toast('잘 안 됐어요. 다시 눌러 주세요'); } b.textContent = t; });
}
// 3D 방이 쓰는 것: 문제를 받아 오고, 다시 맞힌 것을 알린다
export const deal = key => ({ key, get: () => api('redo', 'POST', { key, play: true }), done: async ids => { try { const r = await api('redo', 'POST', { key, done: ids }); if (r.n) toast(r.left ? `${r.n}문제를 다시 맞혔어요. ${r.left}문제 남았어요` : '틀린 문제를 모두 다시 맞혔어요!'); } catch (e) { console.error('redo', e.message); toast('다시 맞힌 것을 저장하지 못했어요. 인터넷을 확인해 주세요'); } } });
