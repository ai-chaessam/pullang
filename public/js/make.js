// 퀴즈 직접 만들기: 내가 만든 퀴즈 목록과, 문제를 쓰는 화면
// 로그인하면 서버에(번호는 my-12), 안 하면 이 기기에만(번호는 my-L1a2b) 둔다
import { $, $$, api, store, esc, math, toast, hold } from './util.js';
import { teacher, google, sheet, sure } from './our.js';
import { give } from './lib.js';
import { blank, draft, ready, lack, isOX, fromTable, LIM, MAX_Q, MAX_SUM } from './core/own.js';

const box = $('#p-make'), day = t => new Date(t).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }), num = id => id.slice(3), here = id => id.startsWith('my-L');
let ctx, me = { in: false }, turn = 0, cur = null, dirty = false, timer = 0, saving = Promise.resolve();
const WHY = { off: '지금은 서버에 연결할 수 없어요', none: '찾지 못했어요. 이미 지웠을 수 있어요', login: '다시 로그인해 주세요', many: '퀴즈는 100개까지 만들 수 있어요', full: '이 기기에 더 저장할 수 없어요' };
const oops = e => { toast(WHY[e.message] || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); if (!WHY[e.message]) console.error(e); };

// ---- 두는 곳
const shelf = () => store.get('malang.quiz', []), keep = l => { if (!store.set('malang.quiz', l)) throw new Error('full'); };
async function list() { const l = shelf().map(o => ({ id: o.id, name: o.name, at: o.at, n: o.qs.filter(ready).length, q: o.qs[0]?.q })); return me.in ? [...l, ...(await api('quizzes')).map(o => ({ ...o, id: 'my-' + o.id }))] : l; }
async function read(id) { if (here(id)) { const o = shelf().find(o => o.id === id); if (!o) throw new Error('none'); return structuredClone(o); } const o = await api('quizzes/' + num(id)); return { ...o, id }; }
async function write(o) {
  const d = draft(o), id = o.id; if (!d.name) d.name = `${day(Date.now())}에 만든 퀴즈`;
  if (id && !here(id)) { await api('quizzes/' + num(id), 'PATCH', d); return { id, name: d.name }; }
  if (!id && me.in) return { id: 'my-' + (await api('quizzes', 'POST', d)).id, name: d.name };
  const x = { ...d, id: id || 'my-L' + Math.random().toString(36).slice(2, 8), at: Date.now() }; keep([x, ...shelf().filter(o => o.id !== x.id)]); return x;
}
const drop = async id => { if (here(id)) keep(shelf().filter(o => o.id !== id)); else await api('quizzes/' + num(id), 'DELETE'); ctx.own.drop(id); };
// 라이브러리에서 가져온 퀴즈를 내 것으로 둔다
export async function adopt(o) { try { me = await teacher(); } catch { me = { in: false }; } return (await write({ name: o.name, qs: o.qs })).id; }
// 로그인하기 전에 이 기기에 만들어 둔 것을 계정으로 옮긴다
async function move() { for (const o of shelf()) { const { id } = await api('quizzes', 'POST', draft(o)), on = ctx.own.on(o.id); keep(shelf().filter(x => x.id !== o.id)); if (on) { ctx.own.drop(o.id); ctx.own.put({ ...o, id: 'my-' + id }); } } }

// ---- 어느 화면을 보여 줄지
export async function show(c, id) {
  const my = ++turn; ctx = c; if (dirty) await flush(); cur = null; box.innerHTML = '<p class="hint">불러오고 있어요</p>';
  try {
    try { me = await teacher(); } catch (e) { if (e.message !== 'off') throw e; me = { in: false, gid: '' }; } if (me.in && shelf().length) await move(); if (my !== turn) return;
    if (!id) return await shelves(my); const o = id === 'new' ? { name: '', qs: [blank()] } : await read(id); if (my !== turn) return; if (!o.qs.length) o.qs = [blank()]; cur = o; paper();
  } catch (e) { oops(e); if (my === turn) box.innerHTML = `<h1>퀴즈를 불러오지 못했어요</h1><p><a href="${id ? '#make' : '#quiz'}">${id ? '내가 만든 퀴즈 보기' : '퀴즈 고르러 가기'}</a></p>`; }
}

// ---- 내가 만든 퀴즈
async function shelves(my) {
  const l = await list(); if (my !== turn) return;
  box.innerHTML = `<a class="back" href="#quiz">← 퀴즈 고르기로 돌아가기</a><div class="qhead"><h1>내가 만든 퀴즈</h1><div class="row"><a class="btn w s" href="#lib">라이브러리 구경하기</a>${l.length ? '<a class="btn s" href="#make-new">새 퀴즈 만들기</a>' : ''}</div></div>
    ${l.length ? `<div class="mylist">${l.map(o => `<article data-id="${o.id}"><h2>${esc(o.name)}</h2><p class="ex">${math(o.q || '아직 문제가 없어요')}</p><small>${o.n}문제, ${day(o.at)}</small>${o.live ? `<p class="by">${o.hidden ? '신고가 모여 잠깐 숨겼어요. 살펴본 뒤에 다시 보여 드려요.' : `나누고 있어요. ${o.uses ? `${o.uses}번 쓰였어요.` : ''}`}${o.wrongs ? ` 틀린 문제가 있다는 알림이 ${o.wrongs}개 왔어요.` : ''}</p>` : ''}<div><button class="btn s"></button><a class="txt" href="#make-${o.id}">고치기</a><button class="txt" data-give>${o.live ? '나누기 바꾸기' : '나누기'}</button></div></article>`).join('')}</div>` : `<section class="none first"><div><h2>우리 반 이야기로 퀴즈를 만들어요</h2><p>문제와 정답, 오답만 적으면 돼요. 만든 퀴즈는 모든 맵에서 풀 수 있고, 우리 반 수업이면 리포트도 똑같이 남아요.</p><a class="btn" href="#make-new">첫 퀴즈 만들기</a></div><img src="img/friends.webp" alt="" width="1672" height="690"></section>`}
    ${me.in ? '' : `<section class="none sign"><div><h2>로그인하면 어디서든 열려요</h2><p>${l.length ? '지금은 이 기기에만 저장돼 있어요. 로그인하면 만든 퀴즈가 계정으로 옮겨져요.' : '학교 컴퓨터에서 만들고 집에서 고칠 수 있어요. 로그인하지 않으면 이 기기에만 저장돼요.'}</p></div>${me.gid ? '<div id="gbtn"></div>' : ''}</section>`}
    <div class="dock"><p></p><button class="btn" id="goMaps">맵 고르기</button></div>`;
  const draw = () => { $$('.mylist article').forEach(a => { const o = l.find(o => o.id === a.dataset.id), on = ctx.own.on(o.id), b = a.querySelector('button'); a.classList.toggle('on', on); b.textContent = on ? '골랐어요' : '고르기'; b.classList.toggle('y', on); b.ariaPressed = on; b.disabled = !o.n; }); const t = ctx.own.title(); $('#p-make .dock p').textContent = t || '퀴즈를 하나 이상 골라 주세요'; $('#goMaps').disabled = !t; };
  $$('.mylist [data-give]').forEach(b => b.onclick = () => { const o = l.find(o => o.id === b.closest('article').dataset.id); if (here(o.id)) return toast('로그인하면 나눌 수 있어요'); if (o.n < 5) return toast('다 쓴 문제가 5개는 있어야 나눌 수 있어요'); give(o, () => location.hash === '#make' && show(ctx, '')); });
  $$('.mylist .btn').forEach(b => b.onclick = () => hold(b, async () => { const { id, n } = l.find(o => o.id === b.closest('article').dataset.id); if (ctx.own.on(id)) ctx.own.drop(id); else if (ctx.own.sum() + n > MAX_SUM && ctx.own.sum()) return toast(`한 번에 ${MAX_SUM}문제까지 고를 수 있어요`); else ctx.own.put(await read(id)); }).catch(oops).then(draw));
  $('#goMaps').onclick = () => ctx.go('maps'); draw(); if (!me.in && me.gid) google(() => location.hash === '#make' && show(ctx, ''), t => { const e = $('#p-make #gbtn'); if (e) e.textContent = t; });
}

// ---- 문제 쓰기
const C = ['#ff5b4d', '#ffbf1f', '#12b58c', '#2f86ff'];
const card = (x, i) => { const ox = isOX(x); return `<li data-i="${i}"><div class="mh"><b>${i + 1}</b><div class="seg" role="group" aria-label="문제 모양"><button type="button" data-t="0" aria-pressed="${!ox}">보기 고르기</button><button type="button" data-t="1" aria-pressed="${ox}">O X</button></div><button type="button" class="txt" data-rm>지우기</button></div>
    <textarea data-f="q" rows="2" maxlength="${LIM.q}" aria-label="${i + 1}번 문제" placeholder="문제를 적어요">${esc(x.q)}</textarea>
    ${ox ? `<div class="mox" role="group" aria-label="정답">${['O', 'X'].map((s, k) => `<button type="button" data-a="${k}" aria-pressed="${x.a === k}">${s}</button>`).join('')}<span>정답을 눌러 주세요</span></div>` : `<div class="mc">${x.c.map((s, k) => `<label style="--c:${C[2 - k] || C[3]}" class="${k ? '' : 'ok'}"><span>${k ? '오답' : '정답'}</span><input data-c="${k}" maxlength="${LIM.c}" autocomplete="off" value="${esc(s)}"></label>`).join('')}</div>`}
    <input class="mw" data-f="why" maxlength="${LIM.why}" autocomplete="off" aria-label="${i + 1}번 풀이" placeholder="풀이 (안 적어도 돼요)" value="${esc(x.why)}"><p class="lack"></p></li>`; };
const touched = x => x.q || x.why || (!isOX(x) && x.c.some(Boolean));
function paper() {
  box.innerHTML = `<a class="back" href="#make">← 내가 만든 퀴즈 보기</a><h1>${cur.id ? '퀴즈 고치기' : '새 퀴즈 만들기'}</h1><label class="mname">퀴즈 이름<input id="mName" maxlength="${LIM.name}" autocomplete="off" placeholder="예: 우리 고장 문화유산" value="${esc(cur.name)}"></label>
    <ol id="mList"></ol><div class="row"><button class="btn y" id="mAdd">문제 더하기</button><button class="btn w" id="mTable">표에서 붙여 넣기</button></div>
    <p class="hint">보기 순서는 게임에서 저절로 섞여요. 오답은 하나만 적어도 돼요. 분수는 {1/2}처럼 적으면 분수 모양으로 나와요. 학생의 이름이나 전화번호 같은 개인정보는 적지 말아 주세요.</p>
    <p class="foot"><button class="txt" id="mDel" ${cur.id ? '' : 'hidden'}>이 퀴즈 지우기</button></p>
    <div class="dock"><p role="status"></p><button class="btn" id="mPlay">이 퀴즈로 놀기</button></div>`;
  cards(); say();
  $('#mName').oninput = e => { cur.name = e.target.value; edit(); };
  const ol = $('#mList'), at = e => cur.qs[e.target.closest('li')?.dataset.i];
  ol.oninput = e => { const x = at(e), { f, c } = e.target.dataset; if (f) x[f] = e.target.value; if (c) x.c[c] = e.target.value; edit(); };
  ol.onfocusout = e => { const li = e.target.closest('li'); if (li && !li.contains(e.relatedTarget)) mark(li); };
  ol.onclick = async e => { const x = at(e), b = e.target.closest('button'), i = +e.target.closest('li')?.dataset.i; if (!b) return; const { t, a } = b.dataset;
    if (a) { x.a = +a; redraw(i); } if (t && +t !== +isOX(x)) { Object.assign(x, +t ? { old: x.c, c: ['O', 'X'], a: 0 } : { c: x.old || blank().c, a: 0 }); redraw(i); } if (a || t) { ol.children[i].querySelector(a ? `[data-a="${a}"]` : `[data-t="${t}"]`).focus(); edit(); }
    if ('rm' in b.dataset) { if (touched(x) && !await sure(`${i + 1}번 문제를 지울까요?`, '되돌릴 수 없어요.', '문제 지우기')) return; cur.qs.splice(cur.qs.indexOf(x), 1); if (!cur.qs.length) cur.qs.push(blank()); cards(); edit(); } };
  $('#mAdd').onclick = () => { if (cur.qs.length >= MAX_Q) return toast(`한 퀴즈에 ${MAX_Q}문제까지 만들 수 있어요`); const ox = isOX(cur.qs.at(-1)); cur.qs.push(blank(ox)); cards(); const li = ol.lastElementChild; li.scrollIntoView({ block: 'center' }); li.querySelector('textarea').focus({ preventScroll: true }); edit(); };
  $('#mTable').onclick = table;
  $('#mDel').onclick = async () => { if (!await sure('이 퀴즈를 지울까요?', '문제가 모두 사라지고 되돌릴 수 없어요.', '퀴즈 지우기')) return; try { clearTimeout(timer); dirty = false; await saving; if (cur.id) await drop(cur.id); cur = null; toast('퀴즈를 지웠어요'); ctx.go('make'); } catch (e) { oops(e); } };
  $('#mPlay').onclick = e => hold(e.target, async () => { const n = cur.qs.filter(ready).length; if (!n) { mark(); return toast('다 쓴 문제가 하나는 있어야 해요'); } if (!await flush()) return; ctx.own.put(cur, true); ctx.go('maps'); });
  if (!cur.id) $('#mName').focus({ preventScroll: true });
}
const redraw = i => { $('#mList').children[i].outerHTML = card(cur.qs[i], i); };
const cards = () => { $('#mList').innerHTML = cur.qs.map(card).join(''); };
// 쓰다가 다른 데로 옮겨 가면 빠진 것을 알려 준다
const mark = one => (one ? [one] : [...$('#mList').children]).forEach(li => { const x = cur?.qs[li.dataset.i]; if (x) li.querySelector('.lack').textContent = touched(x) || !one ? lack(x) : ''; });
function say(t) { const p = $('#p-make .dock p'); if (!p || !cur) return; const n = cur.qs.filter(ready).length, m = cur.qs.filter(touched).length; p.innerHTML = `${m > n ? `${m}문제 가운데 ${n}문제가 다 됐어요` : `${n}문제가 다 됐어요`} <small>${t || (cur.id && !dirty ? '저장했어요' : '')}</small>`; $('#mPlay').disabled = !n; }

// ---- 저절로 저장하기
function edit() { dirty = true; $$('#mList li').forEach(li => { const e = li.querySelector('.lack'); if (e.textContent) mark(li); }); say('저장하고 있어요'); clearTimeout(timer); timer = setTimeout(flush, 1200); }
function flush() {
  clearTimeout(timer); return saving = saving.then(async () => {
    const o = cur; if (!dirty || !o) return true; if (!o.id && !o.name.trim() && !o.qs.some(touched)) { dirty = false; say(); return true; } dirty = false;
    try { const { id, name } = await write(o); if (!o.name.trim()) { o.name = name; if (cur === o && document.activeElement !== $('#mName')) $('#mName').value = name; } if (!o.id) { o.id = id; if (cur === o && location.hash === '#make-new') { history.replaceState(null, '', '#make-' + id); $('#mDel').hidden = false; } } ctx.own.sync(o); say(); return true; }
    catch (e) { dirty = true; oops(e); say('아직 저장하지 못했어요'); clearTimeout(timer); timer = setTimeout(flush, 15000); return false; }
  });
}
addEventListener('pagehide', () => { if (!dirty || !cur) return; if (!cur.id || here(cur.id)) { try { keep([{ ...draft(cur), name: cur.name.trim() || `${day(Date.now())}에 만든 퀴즈`, id: cur.id || 'my-L' + Math.random().toString(36).slice(2, 8), at: Date.now() }, ...shelf().filter(o => o.id !== cur.id)]); } catch {} } else fetch('api/quizzes/' + num(cur.id), { method: 'PATCH', body: JSON.stringify(draft(cur)), headers: { 'content-type': 'application/json' }, keepalive: true }); dirty = false; });

// ---- 표에서 붙여 넣기
function table() {
  sheet(`<h2>표에서 한꺼번에 가져와요</h2><p>엑셀이나 한셀, 구글 시트에 이 순서로 적고, 칸을 드래그해 복사한 뒤 아래에 붙여 넣어요.</p><div class="tb"><table><tr><th>문제</th><th>정답</th><th>오답</th><th>오답</th><th>오답</th><th>풀이</th></tr><tr><td>우리나라의 수도는?</td><td>서울</td><td>부산</td><td>대전</td><td>광주</td><td></td></tr><tr><td>고래는 물고기예요.</td><td>X</td><td></td><td></td><td></td><td>젖먹이 동물이에요.</td></tr></table></div><textarea id="tx" rows="6" aria-label="붙여 넣는 곳" placeholder="여기에 붙여 넣어요"></textarea><p id="tn" role="status">정답 칸에 O나 X를 적으면 O X 문제가 돼요.</p><div class="row"><button class="btn s" id="tok" disabled>가져오기</button><button class="btn w s" data-x>그만두기</button></div>`, true);
  let l = []; $('#tx').oninput = e => { l = fromTable(e.target.value); const bad = l.filter(x => !ready(x)).length; $('#tn').textContent = !l.length ? '아직 문제를 못 찾았어요. 문제 칸과 정답 칸이 나란히 있어야 해요.' : `문제 ${l.length}개를 찾았어요.${bad ? ` ${bad}개는 덜 채워져 있어서 가져온 뒤에 고쳐야 해요.` : ''}`; $('#tok').disabled = !l.length; };
  $('#tok').onclick = () => { const had = cur.qs.filter(touched), room = MAX_Q - had.length; cur.qs = [...had, ...l.slice(0, room)]; if (!cur.qs.length) cur.qs = [blank()]; $('#dlg').close(); cards(); mark(); edit(); toast(l.length > room ? `한 퀴즈에 ${MAX_Q}문제까지라서 ${room}개만 가져왔어요` : `${l.length}문제를 가져왔어요`); };
  $('#tx').focus();
}
