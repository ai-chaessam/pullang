// 우리 반(학생 화면): 반 QR이나 코드로 와서 번호만 누르면 들어온다. 선생님이 부르기 전에는 숲속 마을에서 논다
import { $, $$, api, store, esc, toast, hold, qrSvg, HOME } from './util.js';
const box = $('#ban'), mine = () => store.get('malang.bans', {}), keep = (code, v) => { const a = mine(); if (v) a[code] = v; else delete a[code]; if (!store.set('malang.bans', a) && v) toast('이 기기는 기억하지 못해요. 내 QR을 저장해 두세요'); };
const WHY = { off: '지금은 반에 들어갈 수 없어요', none: '그런 반이 없어요. 코드를 다시 봐 주세요', closed: '선생님이 새 학생 등록을 막아 두었어요. 선생님께 말해 주세요', taken: '방금 다른 친구가 고른 번호예요. 내 번호를 다시 눌러 주세요', no: '번호를 골라 주세요' };
const say = e => { $('#banMsg').textContent = WHY[e.message] || '잘 안 됐어요. 다시 눌러 주세요'; if (!WHY[e.message]) console.error(e); };

export async function show(ctx, code) {
  $('#banMsg').textContent = ''; $('#looks').hidden = true; box.innerHTML = '<p class="hint">반을 찾고 있어요</p>';
  let c; try { c = await api('class/' + code); } catch (e) { box.innerHTML = '<h1>반을 찾지 못했어요</h1><p><a href="#join">코드 다시 넣기</a></p>'; return say(e); }
  if (location.hash !== '#ban-' + code) return; const m = mine()[code]; return m ? home(ctx, code, c, m) : join(ctx, code, c);
}
// 이 기기로 처음 온 학생: 번호만 누르면 들어온다. 처음 쓰는 번호일 때만 말랑이를 고른다
function join(ctx, code, c) {
  const kid = Object.fromEntries(c.kids.map(k => [k.no, k])), max = Math.max(30, ...c.kids.map(k => Math.ceil(k.no / 10) * 10)), go = $('#banGo'); go.hidden = true; $('#looks').hidden = true;
  const cell = n => { const k = kid[n]; return `<button type="button" data-n="${n}" ${!k && !c.open ? 'disabled' : ''} class="${k ? 'in' : ''}">${k ? `<img src="img/c-${esc(k.kind)}.webp" alt="" width="276" height="200">` : ''}<b>${n}</b>${k ? `<small>${esc(k.nick)}</small>` : ''}</button>`; }, cells = (a, n) => Array.from({ length: n }, (_, i) => cell(a + i + 1)).join('');
  box.innerHTML = `<h1>${esc(c.name)}에 들어가요</h1><h2>내 번호를 눌러요</h2><div class="nos kidsNo" role="group" aria-label="번호">${cells(0, max)}</div>${c.open && max < 60 ? '<button type="button" class="txt" id="moreNo">번호 더 보기</button>' : ''}${c.open ? '' : '<p class="hint">새 학생 등록은 끝났어요. 내 번호가 안 눌리면 선생님께 말해 주세요.</p>'}`;
  const nos = $('.nos'), more = $('#moreNo'); if (more) more.onclick = () => { const k = nos.children.length; nos.insertAdjacentHTML('beforeend', cells(k, 10)); more.hidden = k + 10 >= 60; };
  nos.onclick = e => { const b = e.target.closest('button'), n = +b?.dataset.n; if (!n) return; if (!kid[n]) return fresh(ctx, code, c, n); hold(b, async () => { const r = await api('class/' + code, 'POST', { no: n, back: true }); inside(ctx, code, c, r); }).catch(say); };
}
const inside = (ctx, code, c, r) => { const m = { key: r.key, no: r.no, nick: r.nick, kind: r.kind, hue: r.hue, cls: c.name }; keep(code, m); home(ctx, code, c, m); scrollTo(0, 0); };
// 아무도 안 쓴 번호: 말랑이를 고르고 등록한다. 별명은 안 적어도 된다
function fresh(ctx, code, c, no) {
  $('#banMsg').textContent = ''; box.innerHTML = `<h1>${no}번, 반가워요!</h1><h2>내 말랑이를 골라요</h2><label>별명 (안 적어도 돼요)<input id="bNick" maxlength="10" autocomplete="off" placeholder="비워 두면 지어 줘요"></label><p class="hint">진짜 이름이나 학교 이름은 쓰지 말아요.</p><button type="button" class="txt" id="reNo">번호 다시 고르기</button>`; scrollTo(0, 0);
  $('#reNo').onclick = () => show(ctx, code); $('#looks').hidden = false; ctx.looks(); const go = $('#banGo'); go.hidden = false; go.textContent = '우리 반에 들어가기';
  go.onclick = () => hold(go, async () => { const r = await api('class/' + code, 'POST', { no, nick: $('#bNick').value, kind: ctx.look.kind, hue: ctx.look.hue }); toast(`${r.no}번 ${r.nick}, 반가워요!`); $('#looks').hidden = true; inside(ctx, code, c, { ...r, kind: ctx.look.kind, hue: ctx.look.hue }); }).catch(e => { say(e); if (e.message === 'taken') { show(ctx, code).then(() => say(e)); } });
}
// 들어온 학생: 선생님이 연 방이나 숲속 마을로 간다
function home(ctx, code, c, m) {
  $('#banMsg').textContent = ''; const go = $('#banGo'); go.hidden = false; if (m.cls !== c.name) { m.cls = c.name; keep(code, m); }
  box.innerHTML = `<div class="hello"><img src="img/c-${esc(m.kind)}.webp" alt="" width="276" height="200"><div><h1>${m.no}번 ${esc(m.nick)}</h1><p>${esc(c.name)}, ${c.room ? '퀴즈 방이 열려 있어요!' : c.woods ? '숲속 마을이 열려 있어요!' : '아직 열린 곳이 없어요. 선생님이 열면 아래 버튼을 눌러요.'}</p></div></div>${c.woods ? `<button type="button" class="toWoods" id="toW"><img src="img/woods.webp" alt="" width="1280" height="720"><span>숲속 마을로 들어가기</span></button>` : ''}<p class="foot"><button type="button" class="txt" id="chg">말랑이 바꾸기</button><button type="button" class="txt" id="mq">내 QR 보기</button><button type="button" class="txt" id="not">나는 ${m.no}번이 아니에요</button></p><div id="mqb" class="bigqr" hidden></div>`;
  go.textContent = c.room ? '퀴즈 방으로 들어가기' : '열렸는지 다시 보기'; go.hidden = !c.room && c.woods;
  $('#chg').onclick = () => { ctx.look.kind = m.kind; ctx.look.hue = m.hue; ctx.looks(); $('#looks').hidden = !$('#looks').hidden; if (!$('#looks').hidden) { go.hidden = false; go.textContent = '이 말랑이로 바꾸기'; } else home(ctx, code, c, m); };
  $('#mq').onclick = () => { const b = $('#mqb'); b.hidden = !b.hidden; b.innerHTML = qrSvg(HOME + '#me-' + m.key, '내 QR 코드') + '<div><p>다른 기기에서 이 QR을 찍으면 나로 들어가요. 화면을 찍어 두고, 친구에게는 보여 주지 말아요.</p></div>'; };
  $('#not').onclick = () => { keep(code); show(ctx, code); };
  const fail = e => { if (e.message === 'none') { keep(code); show(ctx, code); } say(e); };
  if (c.woods) $('#toW').onclick = () => hold($('#toW'), async () => { const s = $('#toW span'), t = s.textContent; s.textContent = '숲을 불러오고 있어요'; try { await ctx.woods(code, m.key); } finally { s.textContent = t; } }).catch(fail);
  go.onclick = () => hold(go, async () => {
    if (!$('#looks').hidden) { if (ctx.look.kind !== m.kind || ctx.look.hue !== m.hue) { await api('me', 'POST', { key: m.key, kind: ctx.look.kind, hue: ctx.look.hue }); m.kind = ctx.look.kind; m.hue = ctx.look.hue; keep(code, m); toast('말랑이를 바꿨어요'); } $('#looks').hidden = true; return home(ctx, code, c, m); }
    c = await api('class/' + code); if (c.room) return ctx.enter(c.room, { skey: m.key }); home(ctx, code, c, m); if (!c.woods) $('#banMsg').textContent = '아직 안 열렸어요. 조금 뒤에 다시 눌러 주세요';
  }).catch(fail);
}
// 내 QR 로 들어왔을 때
export async function byKey(ctx, key) {
  box.innerHTML = '<p class="hint">나를 찾고 있어요</p>'; $('#looks').hidden = true; $('#banGo').hidden = true; $('#banMsg').textContent = '';
  try { const s = await api('me', 'POST', { key }); let m = s; if (!s.nick) { m = await api('me', 'POST', { key, kind: s.kind, hue: s.hue }); toast(`별명은 ${m.nick}, 반갑습니다`); } keep(s.code, { key, no: s.no, nick: m.nick, kind: s.kind, hue: s.hue }); location.replace('#ban-' + s.code); }
  catch (e) { box.innerHTML = '<h1>이 QR로는 들어갈 수 없어요</h1><p>새 QR로 바뀌었을 수 있어요. 선생님께 말해 주세요.</p>'; if (e.message !== 'none') say(e); }
}
