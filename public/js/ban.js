// 우리 반(학생 화면): 반 QR로 들어와 번호를 등록하고, 다음부터는 바로 들어간다
import { $, $$, api, store, esc, toast, hold, qrSvg, HOME } from './util.js';
const box = $('#ban'), mine = () => store.get('malang.bans', {}), keep = (code, v) => { const a = mine(); if (v) a[code] = v; else delete a[code]; if (!store.set('malang.bans', a) && v) toast('이 기기는 기억하지 못해요. 내 QR을 저장해 두세요'); };
const WHY = { off: '지금은 반에 들어갈 수 없어요', none: '그런 반이 없어요. 코드를 다시 봐 주세요', closed: '선생님이 등록을 막아 두었어요. 선생님께 말해 주세요', taken: '이미 쓰고 있는 번호예요. 내 번호가 맞으면 선생님께 말해 주세요', no: '번호를 골라 주세요' };
const say = e => { $('#banMsg').textContent = WHY[e.message] || '잘 안 됐어요. 다시 눌러 주세요'; if (!WHY[e.message]) console.error(e); };

export async function show(ctx, code) {
  $('#banMsg').textContent = ''; $('#looks').hidden = true; box.innerHTML = '<p class="hint">반을 찾고 있어요</p>';
  let c; try { c = await api('class/' + code); } catch (e) { box.innerHTML = '<h1>반을 찾지 못했어요</h1><p><a href="#join">코드 다시 넣기</a></p>'; return say(e); }
  if (location.hash !== '#ban-' + code) return; const m = mine()[code]; return m ? home(ctx, code, c, m) : join(ctx, code, c);
}
// 처음 온 학생
function join(ctx, code, c) {
  if (!c.open) { box.innerHTML = `<h1>${esc(c.name)}</h1><p>새 학생 등록은 끝났어요. 전에 등록했다면 선생님께 받은 내 QR을 찍어 주세요.</p>`; return; }
  let no = 0; const max = Math.max(30, ...c.taken.map(n => Math.ceil(n / 10) * 10));
  box.innerHTML = `<h1>${esc(c.name)}에 들어가요</h1><h2>내 번호를 골라요</h2><div class="nos" role="group" aria-label="번호">${Array.from({ length: max }, (_, i) => `<button type="button" data-n="${i + 1}" ${c.taken.includes(i + 1) ? 'disabled' : ''}>${i + 1}</button>`).join('')}</div><button type="button" class="txt" id="moreNo" ${max >= 60 ? 'hidden' : ''}>번호 더 보기</button>
    <label>별명<input id="bNick" maxlength="10" autocomplete="off" placeholder="열 글자까지"></label><p class="hint">진짜 이름이나 학교 이름 말고 별명을 써요. 비워 두면 재미있는 이름을 지어 줘요.</p>`;
  const nos = $('.nos'); nos.onclick = e => { const n = +e.target.dataset.n; if (n) { no = n; [...nos.children].forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); $('#banMsg').textContent = ''; } };
  $('#moreNo').onclick = e => { const k = nos.children.length; nos.insertAdjacentHTML('beforeend', Array.from({ length: 10 }, (_, i) => `<button type="button" data-n="${k + i + 1}">${k + i + 1}</button>`).join('')); e.target.hidden = k + 10 >= 60; };
  $('#looks').hidden = false; $('#bNick').value = ctx.look.name; const go = $('#banGo'); go.hidden = false; go.textContent = '우리 반에 등록하기';
  go.onclick = () => hold(go, async () => { if (!no) throw new Error('no'); const r = await api('class/' + code, 'POST', { no, nick: $('#bNick').value, kind: ctx.look.kind, hue: ctx.look.hue }); const m = { key: r.key, no: r.no, nick: r.nick, kind: ctx.look.kind, hue: ctx.look.hue }; keep(code, m); toast(`${r.no}번 ${r.nick}, 등록했어요`); $('#looks').hidden = true; home(ctx, code, c, m); scrollTo(0, 0); }).catch(e => { say(e); if (e.message === 'taken') { nos.querySelector(`[data-n="${no}"]`).disabled = true; no = 0; } });
}
// 이미 등록한 학생
function home(ctx, code, c, m) {
  $('#banMsg').textContent = ''; const go = $('#banGo'); go.hidden = false;
  box.innerHTML = `<div class="hello"><img src="img/${esc(m.kind)}.webp" alt="" width="300" height="213"><div><h1>${m.no}번 ${esc(m.nick)}</h1><p>${esc(c.name)}, ${c.room ? '방이 열려 있어요!' : '아직 방이 안 열렸어요. 선생님이 열면 아래 버튼을 눌러요.'}</p></div></div><p class="foot"><button type="button" class="txt" id="chg">말랑이 바꾸기</button><button type="button" class="txt" id="mq">내 QR 보기</button><button type="button" class="txt" id="not">나는 ${m.no}번이 아니에요</button></p><div id="mqb" class="bigqr" hidden></div>`;
  go.textContent = c.room ? '들어가기' : '방 다시 찾기';
  $('#chg').onclick = () => { ctx.look.kind = m.kind; ctx.look.hue = m.hue; ctx.looks(); $('#looks').hidden = !$('#looks').hidden; };
  $('#mq').onclick = () => { const b = $('#mqb'); b.hidden = !b.hidden; b.innerHTML = qrSvg(HOME + '#me-' + m.key, '내 QR 코드') + '<div><p>다른 기기에서 이 QR을 찍으면 나로 들어가요. 화면을 찍어 두고, 친구에게는 보여 주지 말아요.</p></div>'; };
  $('#not').onclick = () => { keep(code); show(ctx, code); };
  go.onclick = () => hold(go, async () => {
    if (!$('#looks').hidden && (ctx.look.kind !== m.kind || ctx.look.hue !== m.hue)) { await api('me', 'POST', { key: m.key, kind: ctx.look.kind, hue: ctx.look.hue }); m.kind = ctx.look.kind; m.hue = ctx.look.hue; keep(code, m); }
    c = await api('class/' + code); $('#looks').hidden = true; if (!c.room) { home(ctx, code, c, m); $('#banMsg').textContent = '아직 방이 안 열렸어요. 조금 뒤에 다시 눌러 주세요'; return; }
    await ctx.enter(c.room, { skey: m.key });
  }).catch(e => { if (e.message === 'none') { keep(code); show(ctx, code); } say(e); });
}
// 내 QR 로 들어왔을 때
export async function byKey(ctx, key) {
  box.innerHTML = '<p class="hint">나를 찾고 있어요</p>'; $('#looks').hidden = true; $('#banGo').hidden = true; $('#banMsg').textContent = '';
  try { const s = await api('me', 'POST', { key }); let m = s; if (!s.nick) { m = await api('me', 'POST', { key, kind: s.kind, hue: s.hue }); toast(`별명은 ${m.nick}, 반갑습니다`); } keep(s.code, { key, no: s.no, nick: m.nick, kind: s.kind, hue: s.hue }); location.replace('#ban-' + s.code); }
  catch (e) { box.innerHTML = '<h1>이 QR로는 들어갈 수 없어요</h1><p>새 QR로 바뀌었을 수 있어요. 선생님께 말해 주세요.</p>'; if (e.message !== 'none') say(e); }
}
