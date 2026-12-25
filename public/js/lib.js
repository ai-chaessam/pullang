// 퀴즈 라이브러리: 다른 선생님이 나눈 퀴즈를 찾아보고, 그대로 쓰거나 내 퀴즈로 가져온다. 나누는 창도 여기 있다
// 고른 것은 내 퀴즈처럼 방 설정에 문제까지 담는다. 번호는 my-S12(풀랑말랑이 놓아 둔 것은 my-Ss1)
import { $, $$, api, store, esc, math, toast, hold, copy, HOME } from './util.js';
import { teacher, sheet, sure } from './our.js';
import { MAX_SUM } from './core/own.js';
import { SHELF_SUBS, WHYS } from './core/shelf.js';

const box = $('#p-lib'), PIC = ['star', 'glitter', 'pudding', 'fish', 'flower', 'music', 'art', 'sport', 'cook', 'slime', 'cheese'], pic = s => `img/c-${PIC[SHELF_SUBS.indexOf(s)] || 'cheese'}.webp`, sid = id => 'my-S' + id, G = [0, 1, 2, 3, 4, 5, 6], gName = g => g ? g + '학년' : '모든 학년';
const WHY = { off: '지금은 서버에 연결할 수 없어요', none: '지금은 볼 수 없는 퀴즈예요. 만든 선생님이 내렸을 수 있어요', login: '먼저 로그인해 주세요', slow: '너무 자주 눌렀어요. 1분 뒤에 다시 해 주세요', many: '퀴즈는 100개까지 만들 수 있어요', few: '다 쓴 문제가 5개는 있어야 나눌 수 있어요', nick: '별명을 적어 주세요', where: '학년과 과목을 골라 주세요', bad: '나쁜 말이 들어 있어서 나눌 수 없어요. 고친 뒤 다시 눌러 주세요', private: '전화번호나 메일 주소가 들어 있어서 나눌 수 없어요. 지운 뒤 다시 눌러 주세요', mine: '내가 나눈 퀴즈예요' };
const oops = e => { toast(WHY[e.message] || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); if (!WHY[e.message]) console.error(e); };
let ctx, me = { in: false }, turn = 0, l = [], more = false, timer = 0; const f = { g: 0, s: '', q: '', o: '', p: 0 };

export async function show(c, id) {
  ctx = c; const my = ++turn; if (!box.firstChild) paint(); if (my === turn) await load(); dock();
  teacher().then(x => { me = x; const b = $('#lBad'); if (b) b.hidden = !me.admin; }).catch(() => {}); if (id) see(id).catch(oops);
}
const chips = (l, k, on, name) => `<div class="seg" data-k="${k}" role="group" aria-label="${k === 'g' ? '학년' : '과목'}">${l.map(x => `<button type="button" data-v="${x}" aria-pressed="${x === on}">${name(x)}</button>`).join('')}</div>`;
function paint() {
  box.innerHTML = `<a class="back" href="#quiz">← 퀴즈 고르기로 돌아가기</a><div class="qhead"><h1>퀴즈 라이브러리</h1><a class="btn w s" href="#make">내 퀴즈 나누기</a></div><p class="lead">다른 선생님이 만든 퀴즈를 바로 쓸 수 있어요.</p>
    <div class="find"><form id="lF" role="search"><input id="lQ" type="search" maxlength="20" autocomplete="off" enterkeyhint="search" aria-label="퀴즈 찾기" placeholder="이름이나 문제로 찾기 (예: 속담)"><button class="btn s">찾기</button></form>${chips(G, 'g', f.g, g => g ? g + '학년' : '모든 학년')}${chips(['', ...SHELF_SUBS], 's', f.s, s => s || '모든 과목')}</div>
    <div class="tools2"><div class="seg" data-k="o" role="group" aria-label="보는 순서"><button type="button" data-v="" aria-pressed="true">많이 쓴 순서</button><button type="button" data-v="new" aria-pressed="false">새로 나온 순서</button><button type="button" id="lBad" data-v="bad" aria-pressed="false" hidden>신고 살펴보기</button></div></div>
    <div class="shelf" id="lL"></div><p class="foot"><button class="btn w" id="lM" hidden>더 보기</button></p><p class="hint">선생님들이 직접 만든 문제라 틀린 곳이 있을 수 있어요. 수업 전에 "문제 보기"로 살펴봐 주세요. 이상한 퀴즈는 문제 보기 창에서 신고할 수 있어요.</p>
    <div class="dock"><p></p><button class="btn" id="lGo">맵 고르기</button></div>`;
  $$('#p-lib .seg').forEach(s => s.onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = s.dataset.k, v = b.dataset.v; f[k] = k === 'g' ? +v : v; s.querySelectorAll('button').forEach(x => x.ariaPressed = x === b); f.p = 0; load(); });
  const find = () => { clearTimeout(timer); const q = $('#lQ').value.trim(); if (q === f.q) return; f.q = q; f.p = 0; load(); }; $('#lF').onsubmit = e => { e.preventDefault(); find(); }; $('#lQ').oninput = () => { clearTimeout(timer); timer = setTimeout(find, 500); };
  $('#lM').onclick = e => hold(e.target, () => { f.p++; return load(true); }); $('#lGo').onclick = () => ctx.go('maps');
  $('#lL').onclick = e => { const a = e.target.closest('article'), b = e.target.closest('button'); if (!a || !b) return; const id = a.dataset.id; hold(b, () => 'see' in b.dataset ? see(id) : pick(id)).catch(oops); };
}
const card = o => `<article data-id="${o.id}"><img src="${pic(o.sub)}" alt="" loading="lazy" width="360" height="276"><small>${gName(o.grade)} ${esc(o.sub)}</small><h2>${esc(o.name)}</h2><p class="ex">${math(o.q)}</p><p class="by"><b>${esc(o.nick)}${o.gift ? '' : ' 선생님'}</b> ${o.n}문제${o.uses ? `, ${o.uses.toLocaleString('ko-KR')}번 쓰였어요` : ''}</p>${o.whys ? `<p class="lack">${o.hidden ? '숨겨져 있어요. ' : ''}${String(o.whys).split(',').map(w => WHYS[w]).join(', ')}</p>` : ''}<div><button class="btn s"></button><button class="txt" data-see>문제 보기</button></div></article>`;
async function load(add) {
  const my = ++turn; let r; try { r = await api('shelf?' + new URLSearchParams(f)); } catch (e) { oops(e); if (my === turn && !add) $('#lL').innerHTML = '<p class="hint">퀴즈를 불러오지 못했어요. 인터넷을 확인해 주세요.</p>'; return; } if (my !== turn) return;
  l = [...(add ? l : []), ...r.l, ...r.gift]; more = r.more; $('#lM').hidden = !more;
  $('#lL').innerHTML = l.length ? l.map(card).join('') : `<section class="none"><h2>${f.o === 'bad' ? '들어온 신고가 없어요' : '아직 이런 퀴즈가 없어요'}</h2>${f.o === 'bad' ? '' : '<p>다른 말로 찾아보거나, 처음으로 만들어서 나누어 주세요.</p><a class="btn s" href="#make-new">퀴즈 만들기</a>'}</section>`; marks();
}
const marks = () => $$('#lL article').forEach(a => { const on = ctx.own.on(sid(a.dataset.id)), b = a.querySelector('button'); a.classList.toggle('on', on); b.textContent = on ? '골랐어요' : '고르기'; b.classList.toggle('y', on); b.ariaPressed = on; });
const dock = () => { marks(); const t = ctx.own.title(); $('#p-lib .dock p').textContent = t || '퀴즈를 하나 이상 골라 주세요'; $('#lGo').disabled = !t; };
// 처음 쓸 때만 쓰인 수를 센다
const used = id => { const u = store.get('malang.used', []); if (u.includes(id)) return; store.set('malang.used', [...u, id].slice(-300)); api(`shelf/${id}/use`, 'POST', {}).catch(() => {}); };
async function pick(id, o) {
  if (ctx.own.on(sid(id))) { ctx.own.drop(sid(id)); return dock(); } o ||= await api('shelf/' + id);
  if (ctx.own.sum() + o.qs.length > MAX_SUM && ctx.own.sum()) return toast(`한 번에 ${MAX_SUM}문제까지 고를 수 있어요`); ctx.own.put({ id: sid(id), name: o.name, qs: o.qs }); used(id); dock(); toast('퀴즈를 골랐어요');
}

// ---- 문제 보기, 가져오기, 신고하기
async function see(id) {
  const o = await api('shelf/' + id), on = ctx.own.on(sid(id)), mine = me.in && !o.gift && l.some(x => x.id === o.id && x.mine);
  sheet(`<h2 tabindex="-1" autofocus>${esc(o.name)}</h2><p class="hint">${gName(o.grade)} ${esc(o.sub)}, ${o.n}문제. ${esc(o.nick)}${o.gift ? '이' : ' 선생님이'} 만들었어요.</p><ul class="qlist">${o.qs.map(q => `<li><p>${math(q.q)}</p><div>${q.c.map((c, k) => `<span class="${k === q.a ? 'ok' : ''}">${math(c)}</span>`).join('')}</div>${q.why ? `<small>${math(q.why)}</small>` : ''}</li>`).join('')}</ul>
    <div class="row"><button class="btn s ${on ? 'y' : ''}" id="sPick">${on ? '빼기' : '이 퀴즈 고르기'}</button><button class="btn w s" id="sCopy">내 퀴즈로 가져오기</button><button class="btn w s" data-x>닫기</button></div><p class="more"><button class="txt" id="sLink">주소 복사하기</button>${o.gift || mine ? '' : '<button class="txt" id="sFlag">신고하기</button>'}${me.admin && !o.gift ? '<button class="txt" id="sOkay">신고 지우고 다시 보이기</button><button class="txt" id="sDrop">라이브러리에서 내리기</button>' : ''}</p>`, true);
  const act = (s, g) => { const b = $(s); if (b) b.onclick = () => hold(b, g).catch(oops); }, close = () => $('#dlg').close();
  act('#sPick', async () => { await pick(id, o); close(); }); act('#sLink', () => copy(`${HOME}#lib-${id}`, '이 퀴즈의 주소를 복사했어요'));
  act('#sCopy', async () => { const n = await ctx.own.keep({ name: o.name, qs: o.qs }); used(id); close(); toast('내 퀴즈로 가져왔어요. 마음껏 고쳐 보세요'); ctx.go('make-' + n); });
  act('#sFlag', () => { if (!me.in) { toast('신고하려면 먼저 로그인해 주세요'); return ctx.go('our'); } flag(id); });
  act('#sOkay', async () => { await api(`shelf/${id}/okay`, 'POST', {}); close(); toast('다시 보이게 했어요'); await load(); }); act('#sDrop', async () => { if (!await sure('이 퀴즈를 라이브러리에서 내릴까요?', '만든 선생님의 퀴즈는 지워지지 않아요.', '내리기')) return; await api('shelf/' + id, 'DELETE'); toast('라이브러리에서 내렸어요'); await load(); });
}
function flag(id) {
  sheet(`<h2>무엇이 이상한가요?</h2><p>만든 선생님께는 누가 신고했는지 알리지 않아요.</p><div class="pickl">${WHYS.map((w, i) => `<button class="btn w s" data-w="${i}">${w}</button>`).join('')}</div><div class="row"><button class="btn w s" data-x>그만두기</button></div>`);
  $$('#dlg [data-w]').forEach(b => b.onclick = () => hold(b, async () => { await api(`shelf/${id}/flag`, 'POST', { why: +b.dataset.w }); $('#dlg').close(); toast(b.dataset.w === '0' ? '만든 선생님께 알려 드릴게요. 고마워요' : '신고했어요. 살펴볼게요'); }).catch(oops));
}

// ---- 내 퀴즈 나누기 (내가 만든 퀴즈 화면에서 부른다)
export function give(o, done) {
  const on = o.live, nick = o.nick || store.get('malang.nick', ''), s = { g: on ? o.grade : store.get('malang.give', {}).g ?? 0, s: on ? o.sub : store.get('malang.give', {}).s || '' };
  sheet(`<h2>${on ? '나눈 퀴즈를 바꿔요' : '라이브러리에 나눠요'}</h2><p>${on ? '문제를 고치면 라이브러리에도 바로 바뀌어요.' : '다른 선생님이 이 퀴즈를 보고, 수업에 쓰고, 가져가서 고칠 수 있어요. 언제든 그만 나눌 수 있어요.'}</p>
    <label>보여 줄 별명<input id="vN" maxlength="10" autocomplete="off" placeholder="예: 사과나무" value="${esc(nick)}"></label><p class="vh">학년</p>${chips(G, 'g', s.g, gName)}<p class="vh">과목</p>${chips(SHELF_SUBS, 's', s.s, x => x)}
    ${on ? '' : '<label class="chk"><input type="checkbox" id="vOk"><span>교과서, 문제집, 다른 사이트의 문제를 그대로 옮기지 않았고, 학생의 개인정보가 없어요.</span></label>'}
    <div class="row"><button class="btn s" id="vGo">${on ? '이렇게 바꾸기' : '나누기'}</button>${on ? '<button class="btn w s" id="vNo">그만 나누기</button>' : ''}<button class="btn w s" data-x>닫기</button></div>`, true);
  $$('#dlg .seg').forEach(x => x.onclick = e => { const b = e.target.closest('button'); if (!b) return; s[x.dataset.k] = x.dataset.k === 'g' ? +b.dataset.v : b.dataset.v; x.querySelectorAll('button').forEach(y => y.ariaPressed = y === b); });
  $('#vGo').onclick = e => hold(e.target, async () => {
    const n = $('#vN').value.trim(); if (!n) { $('#vN').focus(); return toast('별명을 적어 주세요'); } if (!s.s) return toast('과목을 골라 주세요'); if (!on && !$('#vOk').checked) { $('#vOk').focus(); return toast('아래 확인란을 눌러 주세요'); }
    await api('shelf', 'POST', { quiz: +o.id.slice(3), nick: n, grade: s.g, sub: s.s }); store.set('malang.nick', n); store.set('malang.give', s); $('#dlg').close(); toast(on ? '바꿨어요' : '라이브러리에 나눴어요. 고마워요!'); done();
  }).catch(oops);
  if (on) $('#vNo').onclick = e => hold(e.target, async () => { await api('shelf/' + o.id.slice(3), 'DELETE'); $('#dlg').close(); toast('그만 나눠요. 이미 가져간 퀴즈는 그 선생님께 남아요'); done(); }).catch(oops);
}
