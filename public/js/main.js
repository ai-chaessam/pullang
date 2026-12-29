// 홈페이지: 퀴즈 고르기, 맵 고르기, 방 열기, 코드로 들어가기
import './here.js';
import { UNITS, UNIT_BY_ID } from './core/units.js'; import { SUBS, partOf } from './core/subs.js';
import { KINDS, KIND_NAMES, BEST_HUE as BEST, isArena } from './core/game.js'; import { COLORS, coat, face } from './core/coat.js';
import { $, $$, store, math, esc, api, toast, hold } from './util.js';
import { visit } from './first.js';
import * as Again from './again.js';
import { home } from './home.js';
import { pickName, semName, KIND } from './core/report.js'; import { isOwn, revive, ready } from './core/own.js'; import * as Picks from './core/picks.js'; import { isTune, said } from './core/tune.js'; import { picHTML } from './view/pic.js';
const MAPS = [
  { id: 'moon', name: '달나라 땅따먹기', say: '끊길랑 말랑', tip: '작고 둥근 달 위를 달려 선을 긋고, 한 바퀴 돌아오면 그 안이 모두 내 땅! 땅에는 내 색깔 젤리 꽃이 피어나요. 선을 긋는 동안 친구가 밟으면 뚝 끊겨요. 문제를 맞히면 더 빨라지고 보호막도 생겨요.', img: ['img/moon.webp', 1536, 864, '까만 우주에 뜬 작은 달 위에서 청록 말랑이가 빛나는 젤리 선을 길게 그으며 달리고, 차지한 땅마다 색색의 젤리 꽃이 피어난 모습'] },
  { id: 'floor', name: '바닥 무너지기', say: '떨어질랑 말랑', tip: '정답 섬으로 뛰어가요. 틀린 섬은 볼풀로 와르르 떨어져요.', img: ['img/floor.webp', 1664, 936, '뽑기 기계 안에서 노란 젤리 섬이 무너지고 말랑이들이 떨어지는 모습'] },
  { id: 'door', name: '문 뚫고 달리기', say: '뚫릴랑 말랑', tip: '장애물을 넘어 젤리 문에 몸을 던져요. 정답 문만 뻥 뚫리고, 틀린 문에는 철퍼덕 붙어요.', img: ['img/door.webp', 1664, 936, '말랑이들이 색깔 젤리 문을 향해 달려가는 모습'] },
  { id: 'roll', name: '구르는 통 건너기', say: '미끄러질랑 말랑', tip: '빙글빙글 도는 통 위에서 정답 칸을 밟고 버텨요. 틀린 칸에는 슬라임이 퍼져 주르륵 미끄러져요.', img: ['img/roll.webp', 1664, 936, '말랑이들이 볼풀 위에서 구르는 색깔 통에 올라타 버티는 모습'] },
  { id: 'last', name: '마지막 한 마리', say: '살아남을랑 말랑', tip: '밟으면 녹는 3단 젤리 케이크에서 끝까지 버텨요. 볼풀에 떨어지면 딸기를 던져요. 피구처럼 친구를 맞히면 다시 올라가요.', img: ['img/last.webp', 1664, 936, '말랑이들이 3단 젤리 케이크 위에서 녹아내리는 바닥을 피해 뛰는 모습'] },
  { id: 'tail', name: '꼬리 뺏기', say: '잡힐랑 말랑', tip: '밤의 젤리 놀이터에서 친구 꼬리를 쏙 뽑아요. 뽑은 꼬리는 내 뒤에 줄줄이 붙어요. 문제를 맞히면 꼬리를 하나 더 받고 빨라져요.', img: ['img/tail.webp', 1664, 936, '밤의 젤리 놀이터에서 말랑이들이 빛나는 꼬리를 줄줄이 달고 쫓고 쫓기는 모습'] },
  { id: 'kart', name: '말랑 카트', say: '따라잡힐랑 말랑', tip: '노을 지는 화산섬을 카트로 달려요. 드리프트로 돌면 부스터가 차오르고, 문제를 맞히면 더 빨리 차요. 앞 카트 뒤에 붙으면 바람을 타요. 한 바퀴를 돌아 먼저 결승선을 지나면 이겨요.', img: ['img/kart.webp', 1664, 936, '말랑이들이 카트를 타고 노을 지는 화산섬의 해변 도로를 달리는 모습'] },
  { id: 'snow', name: '눈싸움 대작전', say: '맞을랑 말랑', tip: '겨울 눈 마을에서 두 편으로 나뉘어 눈덩이를 던져요. 맞으면 눈사람이 되고, 우리 편이 다가오면 풀려나요. 문제를 맞히면 눈덩이를 더 많이 들어요.', img: ['img/snow.webp', 1664, 936, '빨강 모자와 파랑 모자를 쓴 말랑이들이 눈 마을에서 눈덩이를 던지며 노는 모습'] },
  { id: 'octo', name: '대왕 문어 대소동', say: '붙잡힐랑 말랑', tip: '반 전체가 한 편이 되어 바닷속 대왕 문어에게 진주를 되찾아요. 내려친 다리에 박치기하고, 붙잡힌 친구를 구해요. 문제를 맞히면 박치기 힘이 두 배가 돼요.', img: ['img/octo.webp', 1664, 936, '바닷속 옛 왕국에서 말랑이들이 왕관을 쓴 대왕 문어에게 박치기하는 모습'] },
  { id: 'hide', name: '유령 저택 숨바꼭질', say: '들킬랑 말랑', tip: '한밤의 저택에서 호박, 꽃병, 의자로 변신해 꼭꼭 숨어요. 유령은 등불을 비추며 찾고, 들키면 꼬마 유령이 되어 같이 찾아요. 문제를 맞히면 변신을 두 번 더 해요.', img: ['img/hide.webp', 1664, 936, '달빛이 드는 유령 저택에서 모자 쓴 유령이 등불로 말랑이를 비추고, 호박과 꽃병으로 변신한 말랑이들이 숨어 있는 모습'] },
  { id: 'cook', name: '말랑 분식집 대소동', say: '넘칠랑 말랑', tip: '밤의 도깨비 시장에서 모둠끼리 분식집을 열어요. 재료를 나르고, 보글보글 끓이고, 김밥을 말아 도깨비 손님에게 내요. 너무 늦으면 솥이 넘쳐요. 문제를 맞히면 황금 모자를 쓰고 더 빨라져요.', img: ['img/cook.webp', 1664, 936, '등불 켜진 밤 시장의 분식집에서 말랑이들이 커다란 떡볶이 솥을 둘러싸고 도깨비 손님에게 음식을 나르는 모습'] },
  { id: 'gulp', name: '꿀꺽 말랑이', say: '터질랑 말랑', tip: '장난감 도시를 굴러다니며 무엇이든 꿀꺽! 사과부터 자동차, 집, 대관람차까지 삼키며 점점 커져요. 나보다 큰 친구는 피하고, 작은 친구는 꿀꺽해요. 문제를 맞히면 더 큰 몸으로 시작해요.', img: ['img/gulp.webp', 1664, 936, '햇살 가득한 장난감 도시에서 집채만큼 커진 투명한 말랑이가 입을 크게 벌리고 자동차를 삼키는 모습'] },
];
const st = { sem: '5-k', grade: 0, units: [], count: 10, time: 20, mode: 'score', bots: 0, first: 1, cls: 0, listen: 'tv', map: 'floor', own: [], ownN: 0, done: 0, at: 0, last: null, ...store.get('malang.pick', {}) }; if (!MAPS.some(m => m.id === st.map && m.img)) st.map = 'floor'; Object.assign(st, Picks.tidy(st, u => UNIT_BY_ID[u]) || { units: [], own: [] }); st.last = Picks.tidy(st.last, u => UNIT_BY_ID[u]); if (!st.last?.units.length) st.last = null; st.seat = 0;      // 선생님은 늘 관전으로 시작한다
const look = { kind: 'star', hue: 4, name: '', ...store.get('malang.look', {}) }; const save = () => { st.at = Date.now(); const { ...s } = st; store.set('malang.pick', s); store.set('malang.look', look); };
let early = 0;      // 1 미리 받는 중이거나 받음, 2 미리 받다가 끊김
const room = () => import('./room.js').catch(e => { if (early < 2) throw e; location.reload(); return new Promise(() => {}); }), our = () => import('./our.js'), ban = () => import('./ban.js'), make = () => import('./make.js'), lib = () => import('./lib.js');
// 별명을 쓰거나 맵을 고르는 동안 게임 코드와 말랑이 모형을 미리 받아 둔다
// (끊긴 것을 기억하는 브라우저가 있어서, 미리 받다가 끊겼으면 누를 때 화면을 새로 연다)
const ahead = () => { if (early || R) return; early = 1; setTimeout(() => import('./room.js').then(m => R || m.ready(), () => { early = 2; }), 500); };
let R = null, retry = null;            // R: 불러온 3D 방, retry: 틀린 유형만 다시 풀기

// ---- 화면 옮기기 (주소의 # 뒤를 본다)
const PAGES = ['home', 'quiz', 'maps', 'join'];
const go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
function page(p) { document.body.dataset.page = p; $$('header a[data-p]').forEach(a => a.toggleAttribute('aria-current', a.dataset.p === (p === 'make' || p === 'lib' ? 'quiz' : p))); }
function route() {
  const h = location.hash.slice(1), m = h.match(/^join-(\d{5})$/), b = h.match(/^ban-(\d{6})$/), k = h.match(/^me-([\w-]{8,40})$/), o = h.match(/^our(-.*)?$/), mk = h.match(/^make(-(new|my-\w{1,16}))?$/), lb = h.match(/^lib(-(\w{1,12}))?$/); const p = m ? 'join' : b || k ? 'ban' : o ? 'our' : mk ? 'make' : lb ? 'lib' : PAGES.includes(h) ? h : 'home';
  if (document.body.dataset.page === 'room') { if (R?.open()) R.pause(); else if (R) { R.exit(); return; } }
  $('#dlg').close(); if (m) $('#codeIn').value = m[1]; page(p); if (p === 'home') { $('#tr').poster = 'img/poster.webp'; visit(); homeBans(); } scrollTo(0, 0); if (p === 'home' || h === 'our') st.from = null; if (p === 'quiz' || p === 'maps') backs(); if (p === 'maps' || m || b || k) ahead(); if (p === 'maps') { counts(); bar(); classes(); } if (p === 'quiz' || lb || (mk && !mk[1])) anew(); if (p === 'quiz') units(); if (p === 'join') { $('#joinF .look').append($('#looks')); $('#looks').hidden = false; (m ? $('#nameIn') : $('#codeIn')).focus({ preventScroll: true }); }
  if (p === 'ban') { $('#p-ban .look').append($('#looks')); $('#looks').hidden = true; $('#banGo').hidden = true; ban().then(x => b ? x.show(ctx, b[1]) : x.byKey(ctx, k[1])); }
  if (o) our().then(x => x.show(ctx, o[1] || '')); if (mk) make().then(x => x.show(ctx, mk[2] || '')); if (lb) lib().then(x => x.show(ctx, lb[2] || ''));
}
// 뒤로 가는 길: 우리 반에서 왔으면 그 화면으로, 아니면 처음 화면으로. 맵 고르기에서는 퀴즈 고르기로(리포트에서 '틀린 문제만 다시 풀기' 로 왔으면 리포트로)
function backs() { const f = st.from, set = (e, h, t) => { e.href = '#' + h; e.textContent = `← ${t} 화면으로 돌아가기`; }; f ? set($('#qBack'), f.h, f.t) : set($('#qBack'), 'home', '처음'); retry && f ? set($('#mBack'), f.h, f.t) : set($('#mBack'), 'quiz', '퀴즈 고르는'); }
const enter = () => { document.body.dataset.page = 'room'; scrollTo(0, 0); }, back = () => { document.body.dataset.page = ''; route(); };
const ctx = { look, go, looks: () => looks(), chosen(id, h, t) { st.cls = id; st.from = h ? { h, t } : null; save(); backs(); }, retry(types, title, wrong = []) { const r = revive(wrong); retry = { types: [...types.filter(t => !isOwn(t[0])), ...r.types], own: r.own, title }; st.count = types.length > 5 ? 10 : 5; save(); counts(); }, enter: async (code, who, again) => { R = await room(); enter(); await R.student(code, who, back, again); },
  // 직접 만든 퀴즈: 고른 것은 문제까지 들고 있다가 방을 열 때 함께 보낸다
  own: { on: id => !retry && st.units.includes(id), any: () => !!retry || st.units.length > 0, tray: (box, draw) => tray(box, draw),
    put(o, only) { leave(); Picks.put(st, { id: o.id, name: o.name, qs: o.qs.filter(ready) }, only); if (only) { st.ownN = 0; st.done = 0; } save(); units(); },
    sync(o) { const qs = o.qs.filter(ready); if (!qs.length) return this.drop(o.id, true); Picks.mend(st, { id: o.id, name: o.name, qs }); save(); bar(); }, drop(id, gone) { (gone ? Picks.gone : Picks.cut)(st, id); save(); units(); }, sum: () => st.own.reduce((n, o) => n + o.qs.length, 0), keep: async o => (await make()).adopt(o) },
  woods: async (code, key) => { R = await room(); enter(); await R.woods(code, key, back, c => ctx.enter(c, { skey: key })); }, maps: MAPS, redo: async (m, set) => { const [x, w] = await Promise.all([import('./redo.js'), api('closet', 'POST', { key: m.key }).catch(() => ({}))]); R = await room(); enter(); await R.solo(set, { name: m.nick, kind: w.kind || m.kind, hue: w.hue ?? m.hue, wear: w.wear }, back, x.deal(m.key)); }, closet: async key => { R = await room(); enter(); await R.closet(key, back); }, watch: async (cls, play) => { R = await room(); enter(); await R.woodsTv(cls, back, play); } };
async function busy(b, f) { const t = b.textContent; b.disabled = true; b.textContent = '말랑이를 부르고 있어요'; try { await f(); } catch (e) { console.error(e); $('#toast').textContent = '3D 화면을 열지 못했어요. 다른 브라우저로 열어 주세요.'; $('#toast').classList.add('on'); setTimeout(() => $('#toast').classList.remove('on'), 4000); back(); } b.disabled = false; b.textContent = t; }

// ---- 퀴즈 고르기
// 1~2학년 단원이나 영어 글 읽기를 처음 고르면 읽을 시간을 넉넉히 준다
const slow = () => { const low = st.units.some(u => u[0] < 3 || /^(5-e-8|6-e-[578])$/.test(u)); if (low && !st.low && st.time < 30) { st.time = 30; times(); } st.low = low; };
const G6 = [1, 2, 3, 4, 5, 6], semBtns = (l, on, name) => l.map(s => `<button data-sem="${s}" aria-pressed="${on(s)}">${name(s)}</button>`).join('');
// 학년을 먼저 고르고 과목을 고른다. 사회, 과학, 영어, 음악, 미술, 체육은 3학년부터, 실과는 5학년부터 있다. 수학, 사회, 과학만 학기로 나눈다. 창체는 두 학년씩 묶는다
const TABS = [['k', 'star'], ['', 'glitter'], ['s', 'pudding'], ['c', 'fish'], ['e', 'flower'], ['m', 'music'], ['r', 'art'], ['p', 'sport'], ['h', 'cook'], ['a', 'slime']];
const first = sub => sub === 'h' ? 5 : 'scemrp'.includes(sub || '-') ? 3 : 1, semOf = (g, sub, n) => { if (g < first(sub)) sub = 'k'; return sub === 'a' ? `${g - (g + 1) % 2}-a${n}` : `${g}-${sub}${'kemrph'.includes(sub || '-') ? '' : n}`; }; let half = new Date().getMonth() > 1 && new Date().getMonth() < 7 ? 1 : 2;
// 한 판 한 뒤에 다시 고르러 왔으면 고른 것을 비운다 (core/picks.js). '틀린 문제 다시 풀기' 를 고른 채로 다른 퀴즈를 누르면 그것도 놓는다
let ours = false; const anew = () => { if (Picks.fresh(st, Date.now())) { retry = null; save(); units(); } }, leave = () => { if (retry) { retry = null; st.units = []; st.own = []; } };
addEventListener('malang-play', () => { if (ours) { st.done = 1; save(); } });
// 아래 막대: 고른 퀴즈를 하나씩 보여 주고, 두 개부터는 섞어서 낸다고 알려 준다. ✕ 를 누르면 그것만 빠진다. 고른 것이 없으면 지난번 퀴즈를 한 번에 되살릴 수 있다
const nameOf = u => st.own.find(o => o.id === u)?.name || UNIT_BY_ID[u]?.name || '내 퀴즈';
function tray(box, draw = () => {}) {
  if (!box.firstChild) box.innerHTML = '<p><span aria-live="polite"></span> <button type="button" class="txt">모두 빼기</button></p><div class="chips"></div>';
  const l = retry ? [] : st.units, n = l.length, old = !retry && !n && st.last, [say, none] = box.firstChild.children, c = box.lastChild, t = retry ? retryName() : n > 1 ? `고른 퀴즈 ${n}개를 골고루 섞어서 내요` : n ? '고른 퀴즈' : '퀴즈를 하나 이상 골라 주세요';
  if (say.textContent !== t) say.textContent = t; none.hidden = n < 2; c.hidden = !n && !old;
  c.innerHTML = old ? `<button type="button" class="old">지난번 퀴즈 또 고르기: <b>${esc(pickName(old.units, old.own))}</b></button>` : l.map(u => `<button type="button" data-x="${esc(u)}" aria-label="${esc(nameOf(u))} 빼기"><small>${UNIT_BY_ID[u] ? semName(u) : '내 퀴즈'}</small>${esc(nameOf(u))}<i aria-hidden="true">✕</i></button>`).join('');
  box.onclick = e => { const x = e.target.closest('[data-x]')?.dataset.x; if (x) Picks.cut(st, x); else if (e.target.closest('.old')) Picks.again(st); else if (e.target === none) { st.units = []; st.own = []; } else return; slow(); save(); units(); draw(); box.querySelector('.chips button')?.focus({ preventScroll: true }); };
}
const retryName = () => `${retry.title.replace(/ 다시 풀기$/, '')}에서 틀린 유형 ${retry.types.length}개`;
function units() {
  const { grade, sub, sem } = partOf(st.sem), cha = sub === 'a', on = s => s === st.sem; if (!(cha ? [grade, grade + 1] : [grade]).includes(st.grade)) st.grade = grade; const g = st.grade; if (!cha) half = sem || half; $('#sems').hidden = !sem; $('#sems').ariaLabel = cha ? '종류' : '학기'; $('#all').textContent = sem && !cha ? '이 학기 모두 고르기' : `${semName(st.sem)} 모두 고르기`;
  $('#grades').innerHTML = G6.map(n => `<button data-g="${n}" data-sem="${semOf(n, sub, cha ? sem : half)}" aria-pressed="${n === g}">${n}<span>학년</span></button>`).join('');
  $('#subs').innerHTML = TABS.map(([x, pic]) => `<button ${g < first(x) ? 'disabled' : `data-sem="${semOf(g, x, x === 'a' ? cha ? sem : 1 : half)}"`} aria-pressed="${x === sub}"><img src="img/c-${pic}.webp" loading="lazy" alt="" width="360" height="276">${SUBS[x]}${g < first(x) ? `<small>${first(x)}학년<br>부터</small>` : ''}</button>`).join('');
  $('#sems').innerHTML = semBtns([1, 2].map(n => semOf(g, sub, n)), on, s => cha ? KIND[s.at(-1) - 1] : s.at(-1) + '학기');
  $('#units').innerHTML = UNITS.filter(u => u.id.startsWith(st.sem + '-')).map(u => { const on = !retry && st.units.includes(u.id); return `<article class="${on ? 'on' : ''}"><h3>${u.no}. ${u.name}</h3><p class="ex">${math(u.ex)}</p><div><button class="btn s ${on ? 'y' : ''}" data-u="${u.id}" aria-pressed="${on}">${on ? '골랐어요' : '고르기'}</button><button class="txt" data-see="${u.id}">문제 보기</button></div></article>`; }).join(''); bar();
}
function bar() { const n = retry ? 1 : st.units.length, t = retry ? retryName() : n ? pickName(st.units, st.own) : '퀴즈를 하나 이상 골라 주세요'; tray($('#qTray')); $('#toMaps').disabled = !n; $$('.picked').forEach(e => e.textContent = t); $$('.forEar').forEach(e => e.hidden = !(retry ? retry.types.map(x => x[0]) : st.units).some(u => 'em'.includes(u[2]))); $('#open').disabled = $('#try').disabled = !n; }
$('#subs').onclick = $('#grades').onclick = $('#sems').onclick = e => { const b = e.target.closest('button'), s = b?.dataset.sem, box = e.currentTarget; if (s) { st.sem = s; st.grade = +b.dataset.g || st.grade; save(); units(); box.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); } };
$('#units').onclick = e => { if (e.target.dataset.u) leave(); const u = e.target.dataset.u, v = e.target.dataset.see; if (u) { st.units = st.units.includes(u) ? st.units.filter(x => x !== u) : [...st.units, u]; slow(); save(); units(); $(`[data-u="${u}"]`)?.focus(); } if (v) hold(e.target, () => see(v)); };
$('#all').onclick = () => { leave(); const l = UNITS.filter(u => u.id.startsWith(st.sem + '-')).map(u => u.id), full = l.every(u => st.units.includes(u)); st.units = full ? st.units.filter(u => !l.includes(u)) : [...new Set([...st.units, ...l])]; slow(); save(); units(); };
// 문제와 정답은 서버에 있다. 한 번에 열두 문제씩만 받아 와서 보여 준다
async function see(id) {
  let r; try { r = await api('look/' + id); } catch (e) { return toast(e.message === 'slow' ? '문제를 많이 보셨어요. 1분 뒤에 다시 눌러 주세요' : '문제를 불러오지 못했어요. 인터넷을 확인해 주세요'); }
  $('#seeT').textContent = r.name; $('#seeN').textContent = r.auto ? id[2] === 'm' ? '악보와 소리가 바뀌는 문제는 볼 때마다 달라져요.' : '숫자나 낱말이 바뀌는 문제는 볼 때마다 달라져요.' : `${r.n}문제 가운데 ${r.qs.length}문제예요. 게임에서는 섞여서 나와요.`; $('#seeR').hidden = !r.auto && r.n <= r.qs.length;
  $('#seeL').innerHTML = r.qs.map(q => { return `<li>${picHTML(q.pic)}<p>${math(q.q)}</p>${q.say ? `<button type="button" class="txt" data-say="${esc(q.say)}">${isTune(q.say) ? '🎵 ' + esc(said(q.say)) : `“${esc(q.say)}”`} 들어 보기</button>` : ''}<div>${q.c.map((c, k) => `<span class="${k === q.a ? 'ok' : ''}">${math(c)}</span>`).join('')}</div><small>${math(q.why)} (${q.code})</small></li>`; }).join(''); $('#seeR').onclick = e => hold(e.target, () => see(id)); if (!$('#see').open) $('#see').showModal(); $('#seeL').scrollTop = 0;
}
$('#seeL').onclick = async e => { const t = e.target.dataset.say; if (!t) return; const { Sound } = await import('./audio.js'); if (isTune(t)) { Sound.unlock(); Sound.notes(t, () => toast('소리가 안 나와요. 한 번 더 눌러 주세요'), 1); } else Sound.english(t, () => toast('이 기기에서는 영어 소리가 안 나와요'), 1); };
$('#toMaps').onclick = () => location.hash = 'maps';

// ---- 맵 고르기
const seg = (id, key, l, after) => { const e = $(id); const d = () => e.innerHTML = l.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(st[key]) === String(v)}">${t}</button>`).join(''); e.onclick = x => { const v = x.target.dataset.v; if (v === undefined) return; st[key] = isNaN(v) ? v : +v; save(); d(); after?.(); }; d(); };
// 고른 맵만 노란 테두리를 두른다
function maps() {
  $('#mapList').innerHTML = MAPS.map(m => m.img ? `<button class="map" data-m="${m.id}" aria-pressed="${m.id === st.map}"><img src="${m.img[0]}" srcset="${m.img[0].replace('img/', 'img/s/')} 832w, ${m.img[0]} ${m.img[1]}w" sizes="(max-width:900px) 277px, 360px" loading="lazy" alt="${m.img[3]}" width="${m.img[1]}" height="${m.img[2]}"><span><b class="say2">${m.say}</b><strong>${m.name}</strong><span>${m.tip}</span><em>${m.id === st.map ? '골랐어요' : '이 맵 고르기'}</em></span></button>` : `<article class="soon"><h3>${m.name}</h3><b class="say2">${m.say}</b><p>${m.tip}</p><small>만들고 있어요</small></article>`).join('');
  $$('.forFirst').forEach(e => e.hidden = !!st.cls || isArena(st.map)); const door = st.map === 'door'; $('#sMode').hidden = $('#sMode').previousElementSibling.hidden = st.map !== 'floor';
  seg('#sFirst', 'first', door ? [[1, '먼저 고르고 달리기'], [0, '바로 달리기']] : [[1, '먼저 고르고 뛰기'], [0, '바로 뛰기']]);
}
$('#mapList').onclick = e => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return; st.map = m; save(); maps(); $(`[data-m=${m}]`).focus({ preventScroll: true }); };
// 직접 만든 퀴즈만 골랐으면 그 문제를 모두 내는 것이 기본이다
const onlyOwn = () => !retry && st.units.length > 0 && st.units.every(isOwn), counts = () => { if (!onlyOwn()) return seg('#sCount', 'count', [5, 10, 15, 20].map(n => [n, n + '문제'])); const sum = ctx.own.sum(), l = [5, 10, 15, 20].filter(n => n < sum); if (!l.includes(st.ownN)) st.ownN = 0; seg('#sCount', 'ownN', [[0, `${sum}문제 모두`], ...l.map(n => [n, n + '문제'])]); }; counts(); const times = () => seg('#sTime', 'time', [12, 20, 30].map(n => [n, n + '초'])); times(); seg('#sMode', 'mode', [['score', '점수 모으기'], ['survive', '끝까지 살아남기']]); seg('#sListen', 'listen', [['tv', '큰 화면에서 듣기'], ['me', '각자 기기에서 듣기'], ['off', '듣기 빼기']]); seg('#sBots', 'bots', [[0, '없이'], [5, '5명'], [10, '10명'], [19, '19명']]); const seats = () => seg('#sSeat', 'seat', [[0, '관전하기'], [1, '같이 참여하기']]); seats(); maps();
// 로그인한 적이 있는 선생님에게만 반을 물어본다 (다른 사람은 서버를 부르지 않는다)
let mine = [];
async function classes() {
  const draw = () => { if (!mine.some(c => c.id === st.cls)) st.cls = 0; $$('.forCls').forEach(e => e.hidden = !mine.length); seg('#sCls', 'cls', [[0, '별명으로 누구나'], ...mine.map(c => [c.id, c.name.replace(/[<>&"]/g, '')])], tip); tip(); }, tip = () => { $$('.forFirst').forEach(e => e.hidden = !!st.cls || isArena(st.map)); $('#clsTip').textContent = st.cls ? '반에 등록한 학생이 들어오고, 혼자 고른 답이 리포트에 남아요.' : '기록은 남지 않아요.'; };
  if (store.get('malang.teacher', 0)) try { const t = await (await our()).teacher(true); mine = t.classes; } catch (e) { if (e.message !== 'off') console.error(e); } else mine = []; draw();
  if (R?.open()) st.seat = +R.sitting(); seats(); $('#open').textContent = R?.open() ? '이 퀴즈로 이어서 하기' : '방 열기';
}
const settings = () => ({ map: st.map, units: st.units, own: retry ? retry.own : st.own, ...(retry && { types: retry.types }), first: !!st.first, count: onlyOwn() ? st.ownN || ctx.own.sum() : st.count, time: st.time, mode: st.mode, listen: st.listen, bots: st.bots, gimmick: true });
$('#open').onclick = e => (ours = true, R?.open()) ? (R.resume(), R.go(settings(), !!st.seat)) : busy(e.target, async () => {
  let r = null; try { r = await api('room', 'POST', { settings: settings(), cls: st.cls || undefined }); } catch (x) { if (x.message === 'login') { toast('다시 로그인한 뒤에 우리 반 방을 열 수 있어요'); return go('our'); } if (x.message !== 'off' && x.message !== 'not found') { toast('방을 열지 못했어요. 잠시 뒤에 다시 눌러 주세요'); return; } }
  R = await room(); enter(); await R.host(r, settings(), back, !!st.seat); });
$('#try').onclick = e => busy(e.target, async () => { ours = true; R = await room(); enter(); await R.solo(settings(), { ...look, name: look.name || '나' }, back); });

const homeBans = home({ go, st, half: () => half, play: (b, set, done) => busy(b, async () => { ours = false; R = await room(); done(); enter(); await R.solo(set, { ...look, name: look.name || '나' }, back); }) });

// ---- 코드로 들어가기
// 고른 말랑이는 고른 색을 입은 그림으로 보여 준다
function looks() {
  if (!$('#kinds').firstChild) { $('#kinds').innerHTML = KINDS.map(k => `<button type="button" data-k="${k}"><img loading="lazy" alt="" width="360" height="264">${KIND_NAMES[k]}</button>`).join(''); $('#hues').innerHTML = COLORS.map((c, i) => `<button type="button" data-h="${i}" aria-label="색 ${i + 1}"></button>`).join('') + '<span>색을 누르면 말랑이 색이 바뀌어요</span>'; }
  for (const b of $('#kinds').children) { const k = b.dataset.k, on = k === look.kind, im = b.firstChild, to = face(k, on ? look.hue : BEST[k]); b.setAttribute('aria-pressed', on); if (im.getAttribute('src') !== to) im.src = to; }
  for (const b of $$('#hues button')) { b.style.setProperty('--c', coat(look.kind, +b.dataset.h)); b.setAttribute('aria-pressed', +b.dataset.h === look.hue); }
}
$('#kinds').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k && k !== look.kind) { look.kind = k; look.hue = BEST[k]; save(); looks(); } }; $('#hues').onclick = e => { const h = e.target.dataset.h; if (h) { look.hue = +h; save(); looks(); } };
$('#nameIn').value = look.name; $('#codeIn').oninput = e => e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
$('#joinF').onsubmit = e => { e.preventDefault(); const code = $('#codeIn').value, say = t => $('#joinMsg').textContent = t; if (code.length === 6) return go('ban-' + code); if (code.length !== 5) { say('숫자 다섯 자리나 여섯 자리를 넣어 주세요'); return $('#codeIn').focus(); }
  say(''); look.name = $('#nameIn').value.trim(); save(); busy($('#joinGo'), async () => { let r; try { r = await api('room/' + code); } catch { return say('지금은 방에 들어갈 수 없어요'); } if (!r.ok) return say('그런 방이 없어요. 선생님 화면의 코드를 다시 봐 주세요'); if (r.cls) return go('ban-' + r.cls); await ctx.enter(code, { ...look }); }); };

// ---- 열어 둔 방으로 돌아가기 (새로 고침해도 돌아갈 수 있다)
$('#liveGo').onclick = () => { R.resume(); }; let kept = null; try { kept = JSON.parse(sessionStorage.getItem('malang.room')); } catch {}
if (kept?.key) { document.body.classList.add('live'); $('#liveGo').onclick = e => R?.open() ? R.resume() : busy(e.target, async () => { let ok = false; try { ok = (await api('room/' + kept.code)).ok; } catch {} if (!ok) { document.body.classList.remove('live'); sessionStorage.removeItem('malang.room'); return toast('방이 이미 닫혔어요'); } document.body.classList.remove('live'); ours = true; R = await room(); enter(); await R.host(kept, kept.settings, back, !!kept.seat); }); if (Again.hostBack()) setTimeout(() => $('#liveGo').click()); }
// 튕긴 학생: 탭이 되살아났으면 바로 돌아가고, 새로 열었으면 돌아가는 버튼을 보여 준다
else { const now = Again.here(), again = r => ctx.enter(r.code, r.who, r), alive = async r => { try { return (await api('room/' + r.code)).ok ? r : (Again.forget(), null); } catch { return null; } }; const bar = r => { const b = $('#liveGo'); $('#livebar p').textContent = '하던 게임이 있어요'; b.textContent = '다시 들어가기'; document.body.classList.add('live'); b.onclick = () => busy(b, async () => { document.body.classList.remove('live'); if (await alive(r)) await again(r); else toast('방이 이미 닫혔어요'); }); };
  if (now) busy($('#liveGo'), () => again(now)); else Again.waiting().then(r => r && alive(r)).then(r => r && document.body.dataset.page !== 'room' && bar(r)); }

addEventListener('malang-look', e => { Object.assign(look, e.detail); save(); looks(); }); looks(); units(); addEventListener('hashchange', route); route();
