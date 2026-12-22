// 홈페이지: 퀴즈 고르기, 맵 고르기, 방 열기, 코드로 들어가기
import { UNITS, UNIT_BY_ID, build } from './core/bank.js';
import { KINDS, KIND_NAMES } from './core/game.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const COLORS = ['#ff6f61', '#ff9f43', '#ffd23f', '#8fd14f', '#23c8a0', '#46b8ff', '#6f86ff', '#ff8fb8', '#c98b5e', '#eef4f7'], BEST = { star: 4, flower: 2, fish: 5, mochi: 9, glitter: 6, cheese: 1 };
const MAPS = [
  { id: 'floor', name: '바닥 무너지기', tip: '정답 섬으로 뛰어가요. 틀린 섬은 볼풀로 와르르 떨어져요.', on: true },
  { id: 'door', name: '문 뚫고 달리기', tip: '정답이 적힌 문만 뚫려요. 틀린 문에는 철퍼덕 붙어요.' },
  { id: 'roll', name: '구르는 통 건너기', tip: '빙글빙글 도는 통 위에서 정답 칸을 밟고 버텨요.' },
  { id: 'tail', name: '꼬리 뺏기', tip: '문제를 맞히면 빨라져요. 친구 꼬리를 쏙 뽑아요.' },
  { id: 'last', name: '마지막 한 마리', tip: '발판이 점점 줄어요. 끝까지 남는 말랑이는 누구일까요?' },
];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const st = { sem: '5-2', units: [], count: 10, time: 20, mode: 'score', bots: 0, ...store.get('malang.pick', {}) }; st.units = st.units.filter(u => UNIT_BY_ID[u]);
const look = { kind: 'star', hue: 4, name: '', ...store.get('malang.look', {}) }; const save = () => { const { ...s } = st; store.set('malang.pick', s); store.set('malang.look', look); };
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), math = s => esc(s).replace(/\{(?:([^{} ]+) )?([^{}/]+)\/([^{}]+)\}/g, (_, w, n, d) => `${w || ''}<span class="fr"><i>${n}</i><i>${d}</i></span>`);
const semName = s => `${s[0]}학년 ${s[2]}학기`, room = () => import('./room.js');

// ---- 화면 옮기기 (주소의 # 뒤를 본다)
const PAGES = ['home', 'quiz', 'maps', 'join'];
function route() {
  const h = location.hash.slice(1), m = h.match(/^join-(\d{5})$/); let p = m ? 'join' : PAGES.includes(h) ? h : 'home'; if (document.body.dataset.page === 'room') room().then(r => r.exit());
  if (m) $('#codeIn').value = m[1]; document.body.dataset.page = p; $$('header a[data-p]').forEach(a => a.toggleAttribute('aria-current', a.dataset.p === p)); scrollTo(0, 0); if (p === 'maps') bar(); if (p === 'join') (m ? $('#nameIn') : $('#codeIn')).focus({ preventScroll: true });
}
const enter = () => { document.body.dataset.page = 'room'; scrollTo(0, 0); }, back = () => { document.body.dataset.page = ''; route(); };
async function busy(b, f) { const t = b.textContent; b.disabled = true; b.textContent = '말랑이를 부르고 있어요'; try { await f(); } catch (e) { console.error(e); $('#toast').textContent = '3D 화면을 열지 못했어요. 다른 브라우저로 열어 주세요.'; $('#toast').classList.add('on'); setTimeout(() => $('#toast').classList.remove('on'), 4000); back(); } b.disabled = false; b.textContent = t; }

// ---- 퀴즈 고르기
const semBtns = s => `<button data-sem="${s}" aria-pressed="${s === st.sem}">${semName(s)}</button>`;
function units() {
  $('#sems').innerHTML = ['5-1', '5-2', '6-1', '6-2'].map(semBtns).join('');
  $('#units').innerHTML = UNITS.filter(u => u.id.startsWith(st.sem)).map(u => { const on = st.units.includes(u.id); return `<article class="${on ? 'on' : ''}"><h3>${u.no}. ${u.name}</h3><p class="ex">${math(build(u, 0, Math.random).q)}</p><div><button class="btn s ${on ? 'y' : ''}" data-u="${u.id}" aria-pressed="${on}">${on ? '골랐어요' : '고르기'}</button><button class="txt" data-see="${u.id}">문제 보기</button></div></article>`; }).join(''); bar();
}
function bar() { const n = st.units.length, f = n ? UNIT_BY_ID[st.units[0]] : null, t = n ? `${semName(f.id)} ${f.name}${n > 1 ? ` 외 ${n - 1}개 단원` : ''}` : '단원을 하나 이상 골라 주세요'; $('#picked').textContent = t; $('#toMaps').disabled = !n; $('#mPicked').textContent = t; $('#open').disabled = $('#try').disabled = !n; }
$('#sems').onclick = e => { const s = e.target.dataset.sem; if (s) { st.sem = s; save(); units(); } };
$('#units').onclick = e => { const u = e.target.dataset.u, v = e.target.dataset.see; if (u) { st.units = st.units.includes(u) ? st.units.filter(x => x !== u) : [...st.units, u]; save(); units(); $(`[data-u="${u}"]`)?.focus(); } if (v) see(v); };
$('#all').onclick = () => { const l = UNITS.filter(u => u.id.startsWith(st.sem)).map(u => u.id), full = l.every(u => st.units.includes(u)); st.units = full ? st.units.filter(u => !l.includes(u)) : [...new Set([...st.units, ...l])]; save(); units(); };
function see(id) { const u = UNIT_BY_ID[id]; $('#seeT').textContent = u.name; $('#seeL').innerHTML = u.t.map((_, i) => { const q = build(u, i, Math.random); return `<li><p>${math(q.q)}</p><div>${q.c.map((c, k) => `<span class="${k === q.a ? 'ok' : ''}">${math(c)}</span>`).join('')}</div><small>${math(q.why)} (${q.code})</small></li>`; }).join(''); $('#seeR').onclick = () => see(id); if (!$('#see').open) $('#see').showModal(); $('#seeL').scrollTop = 0; }
$('#toMaps').onclick = () => location.hash = 'maps';
$$('[data-go]').forEach(b => b.onclick = () => { st.sem = b.dataset.go; save(); units(); location.hash = 'quiz'; });

// ---- 맵 고르기
$('#mapList').innerHTML = MAPS.map(m => `<article class="${m.on ? 'on' : 'soon'}">${m.on ? '<img src="img/floor.webp" alt="뽑기 기계 안에서 노란 젤리 섬이 무너지고 말랑이들이 떨어지는 모습" width="1664" height="936">' : ''}<div><h3>${m.name}</h3><p>${m.tip}</p><small>${m.on ? '골랐어요' : '만들고 있어요'}</small></div></article>`).join('');
const seg = (id, key, l) => { const e = $(id); const d = () => e.innerHTML = l.map(([v, t]) => `<button data-v="${v}" aria-pressed="${String(st[key]) === String(v)}">${t}</button>`).join(''); e.onclick = x => { const v = x.target.dataset.v; if (v === undefined) return; st[key] = key === 'mode' ? v : +v; save(); d(); }; d(); };
seg('#sCount', 'count', [5, 10, 15, 20].map(n => [n, n + '문제'])); seg('#sTime', 'time', [12, 20, 30].map(n => [n, n + '초'])); seg('#sMode', 'mode', [['score', '점수 모으기'], ['survive', '끝까지 살아남기']]); seg('#sBots', 'bots', [[0, '없이'], [5, '5명'], [10, '10명'], [19, '19명']]);
const settings = () => ({ units: st.units, count: st.count, time: st.time, mode: st.mode, bots: st.bots, gimmick: true });
$('#open').onclick = e => busy(e.target, async () => { let r = null; try { const a = await fetch('api/room', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ settings: settings() }) }); if (a.ok) r = await a.json(); } catch {} const m = await room(); enter(); await m.host(r?.code ? r : null, settings(), back); });
$('#try').onclick = e => busy(e.target, async () => { const m = await room(); enter(); await m.solo(settings(), { ...look, name: look.name || '나' }, back); });

// ---- 코드로 들어가기
function looks() { $('#kinds').innerHTML = KINDS.map(k => `<button type="button" data-k="${k}" aria-pressed="${k === look.kind}"><img src="img/${k}.webp" alt="" width="300" height="213">${KIND_NAMES[k]}</button>`).join(''); $('#hues').innerHTML = COLORS.map((c, i) => `<button type="button" data-h="${i}" style="--c:${c}" aria-label="색 ${i + 1}" aria-pressed="${i === look.hue}"></button>`).join(''); }
$('#kinds').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { look.kind = k; look.hue = BEST[k]; save(); looks(); } }; $('#hues').onclick = e => { const h = e.target.dataset.h; if (h) { look.hue = +h; save(); looks(); } };
$('#nameIn').value = look.name; $('#codeIn').oninput = e => e.target.value = e.target.value.replace(/\D/g, '').slice(0, 5);
$('#joinF').onsubmit = e => { e.preventDefault(); const code = $('#codeIn').value; if (code.length !== 5) { $('#joinMsg').textContent = '숫자 다섯 자리를 넣어 주세요'; return $('#codeIn').focus(); } $('#joinMsg').textContent = ''; look.name = $('#nameIn').value.trim(); save(); busy($('#joinGo'), async () => { let ok = null; try { const r = await fetch(`api/room/${code}`); if (r.ok) ok = (await r.json()).ok; } catch {} if (!ok) { $('#joinMsg').textContent = ok === false ? '그런 방이 없어요. 선생님 화면의 코드를 다시 봐 주세요' : '지금은 방에 들어갈 수 없어요'; return; } const m = await room(); enter(); await m.student(code, { ...look }, back); }); };

looks(); units(); addEventListener('hashchange', route); route();
