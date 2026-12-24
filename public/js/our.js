// 우리 반(선생님 화면): 로그인, 반과 명단, 학생 QR 인쇄, 수업 기록과 리포트
import { $, $$, api, store, esc, math, toast, hold, qrSvg, copy, HOME } from './util.js';
import { mark, pct, questionStats, hardOnes, typesOf, standards, csvOf } from './core/report.js';
import { STANDARDS } from './core/standards.js';
import { demoApi, demoNames } from './demo.js';

const box = $('#p-our'), day = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });
let ctx, me = null, call = api, cls = null, tab = 'students';
const names = id => id === 'demo' ? demoNames : store.get('malang.names', {})[id] || {};
const setNames = (id, o) => { const a = store.get('malang.names', {}); if (o) a[id] = o; else delete a[id]; return store.set('malang.names', a); };
const nameOf = no => names(cls.id)[no] || '', who = s => `${s.no}번 ${esc(nameOf(s.no) || s.nick || '아직 등록 안 함')}`;
const WHY = { off: '지금은 서버에 연결할 수 없어요', demo: '예시 반이라 바꿀 수 없어요', none: '찾지 못했어요. 이미 지웠을 수 있어요', login: '다시 로그인해 주세요', many: '반은 20개까지 만들 수 있어요', name: '반 이름을 적어 주세요' };
const oops = e => { if (e.message === 'login') { me = null; store.set('malang.teacher', 0); ctx.go('our'); } toast(WHY[e.message] || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); if (!WHY[e.message]) console.error(e); };
const act = (sel, f) => $$(sel).forEach(b => b.onclick = e => hold(b, () => f(b, e)).catch(oops));
const names2 = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' 그리고 ' + l.at(-1) : l[0];

export async function teacher(fresh) { if (!me || fresh) me = await api('teacher'); store.set('malang.teacher', me.in ? 1 : 0); return me; }

// ---- 묻는 창
const dlg = $('#dlg');
function sheet(h, wide) { dlg.innerHTML = h; dlg.className = wide ? 'wide' : ''; if (!dlg.open) dlg.showModal(); dlg.querySelectorAll('[data-x]').forEach(b => b.onclick = () => dlg.close()); return dlg; }
const sure = (t, p, verb) => new Promise(ok => { sheet(`<h2>${t}</h2><p>${p}</p><div class="row"><button class="btn s" id="yes">${verb}</button><button class="btn w s" data-x>그만두기</button></div>`); let y = false; $('#yes').onclick = () => { y = true; dlg.close(); }; dlg.onclose = () => { dlg.onclose = null; ok(y); }; });

// ---- 어느 화면을 보여 줄지
export async function show(c, rest) {
  ctx = c; const m = rest.match(/^(?:-(\d+|demo)(?:-(l|s)-([\w-]+))?)?$/) || ['']; const [, id, kind, sub] = m;
  call = id === 'demo' ? demoApi : api; if (!box.firstChild || !id) box.innerHTML = '<p class="hint">불러오고 있어요</p>';
  try {
    if (id !== 'demo') { try { await teacher(); } catch (e) { if (e.message !== 'off') throw e; me = { in: false, gid: '', classes: [], off: true }; } if (!me.in) return gate(); }
    if (!id) return list();
    if (!cls || String(cls.id) !== id || !kind) cls = await call('classes/' + id);
    if (kind === 'l') await lesson(sub); else if (kind === 's') await student(+sub); else klass();
  } catch (e) { oops(e); if (e.message !== 'login') box.innerHTML = '<h1>화면을 불러오지 못했어요</h1><p><a href="#our">우리 반으로 돌아가기</a></p>'; }
}

// ---- 로그인
function gate() {
  box.innerHTML = `<section class="gate"><div><h1>누가 무엇을 틀렸는지 한눈에 봐요</h1><p>반을 만들어 두면 학생이 번호로 들어와요. 놀이가 끝나면 학생마다 어떤 문제를 틀렸는지, 우리 반이 무엇을 어려워하는지 남아요.</p>
    <div id="gbtn"></div>${me.gid ? '<p class="hint">카카오톡 안에서는 구글 로그인이 안 될 수 있어요. 크롬이나 사파리로 열어 주세요.</p>' : '<p class="hint">선생님 로그인은 아직 준비하고 있어요. 먼저 예시 반으로 둘러보세요.</p>'}
    <a class="btn y" href="#our-demo">예시 반 둘러보기</a><p class="hint">구글에서 받은 이름과 이메일은 저장하지 않아요. 학생은 번호와 별명만 저장해요.</p></div><img src="img/friends.webp" alt="" width="1672" height="690"></section>`;
  if (!me.gid) return;
  const draw = () => { google.accounts.id.initialize({ client_id: me.gid, callback: async r => { try { await api('login', 'POST', { credential: r.credential }); await teacher(true); if (location.hash === '#our') list(); } catch (e) { toast(e.message === 'login' ? '로그인하지 못했어요. 다시 해 주세요' : WHY[e.message] || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); } } }); if ($('#gbtn')) google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ko', width: 280 }); };
  if (window.google?.accounts) return draw(); const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = draw; s.onerror = () => toast('구글 로그인을 불러오지 못했어요. 학교 인터넷이 막았을 수 있어요'); document.head.append(s);
}

// ---- 반 목록
function list() {
  const l = me.classes;
  box.innerHTML = `<h1>우리 반</h1>${l.length ? `<ul class="bans">${l.map(c => `<li><a href="#our-${c.id}"><b>${esc(c.name)}</b><span>${c.n ? `학생 ${c.n}명` : '아직 학생이 없어요'}</span></a></li>`).join('')}</ul>` : '<p>아직 만든 반이 없어요. 반 이름을 적고 첫 반을 만들어 보세요.</p>'}
    <form id="mk" class="mk"><label>새 반 이름<input id="mkName" maxlength="20" autocomplete="off" placeholder="햇살반"></label><button class="btn">반 만들기</button></form><p class="hint">학교 이름은 쓰지 말고 우리끼리 아는 이름으로 지어 주세요.</p>
    <p class="foot"><a href="#our-demo">예시 반 둘러보기</a><button class="txt" id="out">로그아웃하기</button><button class="txt" id="bye">모두 지우고 탈퇴하기</button></p>`;
  $('#mk').onsubmit = e => { e.preventDefault(); hold(e.submitter || $('#mk button'), async () => { const c = await api('classes', 'POST', { name: $('#mkName').value }); await teacher(true); ctx.go('our-' + c.id); }).catch(oops); };
  act('#out', async () => { await api('logout', 'POST'); const had = Object.keys(store.get('malang.names', {})).length; if (had && await sure('이 기기에 적어 둔 학생 이름도 지울까요?', '학교에서 함께 쓰는 컴퓨터라면 지우는 게 좋아요. 지우면 다시 적어야 해요.', '이름 지우기')) store.set('malang.names', {}); me = null; store.set('malang.teacher', 0); ctx.chosen(0); show(ctx, ''); });
  act('#bye', async () => { if (!await sure('모두 지우고 탈퇴할까요?', '만든 반과 학생, 수업 기록이 모두 사라지고 되돌릴 수 없어요.', '모두 지우기')) return; await api('teacher', 'DELETE'); store.set('malang.names', {}); me = null; store.set('malang.teacher', 0); ctx.chosen(0); toast('모두 지웠어요'); show(ctx, ''); });
}

// ---- 반 화면
const back = (href, t) => `<a class="back" href="#${href}">${t}</a>`;
function klass() {
  const c = cls, demo = c.id === 'demo', here = c.students.filter(s => s.nick);
  box.innerHTML = `${back('our', '우리 반 목록 보기')}<div class="head"><div><h1>${esc(c.name)}</h1><p>${demo ? '지어낸 아이들과 기록이에요. 눌러 보며 둘러보세요.' : `반 코드 <b class="code">${c.code}</b> ${c.open ? '새 학생 등록을 받고 있어요' : '새 학생 등록을 막아 두었어요'}`}</p></div><button class="btn" id="openRoom">${demo ? '퀴즈 고르러 가기' : '이 반과 퀴즈 하기'}</button></div>
    <section class="wood" id="wood1"><img src="img/woods.webp" alt="" width="1280" height="720"><div><h2>우리 반 숲속 마을</h2><p id="wSay">${demo ? '우리 반 학생끼리 만나 자유롭게 노는 곳이에요. 내 반을 만들면 열 수 있어요.' : '우리 반 학생끼리 만나 자유롭게 노는 곳이에요.'}</p><div class="row" id="wBtn"></div></div></section>
    <div class="acts2">${[['qr', '반 QR 띄우기'], ['roster', '명렬표 넣기'], ['print', '학생 QR 인쇄하기'], ['set', '반 설정 바꾸기']].map(([k, t]) => `<button class="btn w s" data-a="${k}">${t}</button>`).join('')}</div>
    <div class="seg tabs" role="group" aria-label="보기"><button data-t="students" aria-pressed="${tab === 'students'}">학생 ${c.students.length}명</button><button data-t="lessons" aria-pressed="${tab === 'lessons'}">수업 기록 ${c.lessons.length}개</button></div>
    ${tab === 'students' ? c.students.length ? `<ul class="kids">${c.students.map(s => `<li><a href="#our-${c.id}-s-${s.id}" class="${s.nick ? '' : 'empty'}">${s.nick ? `<img src="img/${s.kind}.webp" alt="" width="300" height="213">` : ''}<b>${who(s)}</b>${s.nick && nameOf(s.no) ? `<span>${esc(s.nick)}</span>` : ''}</a></li>`).join('')}</ul>` : '<div class="none"><h2>아직 학생이 없어요</h2><p>반 QR을 띄우면 학생이 찍고 들어와 번호를 눌러요. 명렬표를 먼저 넣고 QR을 나눠 줘도 돼요.</p></div>'
    : c.lessons.length ? `<ul class="days">${c.lessons.map(l => `<li><a href="#our-${c.id}-l-${l.id}"><b>${esc(l.title)}</b><span>${day(l.at)}</span><span>${l.n}명이 ${l.total}문제를 풀어 평균 ${pct(l.ok, l.n * l.total)}%를 맞혔어요</span></a></li>`).join('')}</ul>` : '<div class="none"><h2>아직 수업 기록이 없어요</h2><p>이 반과 퀴즈를 한 판 하면 여기에 저절로 남아요.</p></div>'}`;
  $$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; klass(); });
  if (!demo) woods().catch(e => e.message === 'off' || oops(e));
  act('#openRoom', () => { ctx.chosen(demo ? 0 : c.id); ctx.go('quiz'); });
  act('[data-a]', async b => { if (demo) throw new Error('demo'); await ({ qr, roster, print, set })[b.dataset.a](); });
}
// 숲속 마을: 정한 시간이 지나면 저절로 닫힌다
async function woods(min) {
  const id = cls.id, w = await api(`classes/${id}/woods`, ...(min === undefined ? [] : ['POST', { min }])), box = $('#wBtn'); if (!box || cls?.id !== id) return; const till = new Date(w.until).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  $('#wSay').textContent = w.until ? `${till}까지 열려 있고, 그때 저절로 닫혀요. 지금 ${w.n ? `${w.n}명이 놀고 있어요.` : '아무도 없어요.'} 방을 열면 대기실에서 우리 반을 부를 수 있어요.` : '우리 반 학생끼리 만나 자유롭게 노는 곳이에요. 얼마 동안 열까요? 시간이 지나면 저절로 닫혀요.';
  box.innerHTML = w.until ? '<button class="btn s" id="wSee">숲 구경하기</button><button class="btn w s" data-m="0">숲 닫기</button>' : [[20, '20분 열기'], [60, '1시간 열기'], [180, '3시간 열기']].map(([m, t], i) => `<button class="btn s ${i ? 'w' : ''}" data-m="${m}">${t}</button>`).join('');
  act('#wBtn [data-m]', async b => { const m = +b.dataset.m; if (!m && w.n && !await sure('숲을 닫을까요?', '숲에서 놀던 학생이 모두 나오게 돼요.', '숲 닫기')) return; await woods(m); toast(m ? '숲을 열었어요. 학생은 반 코드나 반 QR로 들어와요' : '숲을 닫았어요'); }); act('#wSee', () => ctx.watch(cls));
}
const reload = async () => { cls = await call('classes/' + cls.id); klass(); }, link = () => HOME + '#ban-' + cls.code;
function qr() {
  sheet(`<h2>${esc(cls.name)}에 들어와요</h2><div class="bigqr">${qrSvg(link(), '우리 반에 들어오는 QR 코드')}<div><p>카메라로 찍거나, 코드로 들어가기에서 이 숫자를 넣어요</p><strong>${cls.code}</strong></div></div><p>${cls.open ? '학생은 자기 번호만 누르면 들어와요. 모두 들어왔으면 새 학생 등록을 막아 두세요.' : '새 학생 등록을 막아 두었어요. 이미 등록한 학생은 들어올 수 있어요.'}</p><div class="row"><button class="btn s" id="tog">${cls.open ? '등록 막기' : '등록 받기'}</button><button class="btn w s" id="cp">주소 복사하기</button><button class="btn w s" data-x>닫기</button></div>`, true);
  act('#cp', () => copy(link(), '반 주소를 복사했어요')); act('#tog', async () => { Object.assign(cls, await api('classes/' + cls.id, 'PATCH', { open: !cls.open })); qr(); }); dlg.onclose = () => { dlg.onclose = null; if (location.hash === '#our-' + cls.id) reload().catch(oops); };
}
// 한 줄에 한 명. "3 김하늘", "3번 김하늘", "김하늘" 을 모두 알아듣는다
export function parseRoster(t) { const o = {}; let n = 0; for (const line of t.split(/\r?\n/)) { const m = line.trim().match(/^(?:(\d{1,2})\s*(?:번|[.),\t])?\s*)?(.*)$/), name = m[2].replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!m[1] && !name) continue; n = m[1] ? +m[1] : n + 1; if (n >= 1 && n <= 60) o[n] = name; } return o; }
function roster() {
  const o = names(cls.id), max = Math.max(0, ...cls.students.map(s => s.no), ...Object.keys(o));
  sheet(`<h2>명렬표를 넣어요</h2><p>한 줄에 한 명씩 붙여 넣으세요. 엑셀에서 복사해도 돼요.</p><textarea id="ro" rows="10" spellcheck="false" aria-label="명렬표" placeholder="1 가온&#10;2 나래&#10;3 다온"></textarea><p class="hint">이름은 <b>이 기기에만</b> 저장하고 서버로 보내지 않아요. 서버에는 번호만 만들어요. 다른 기기에서도 이름을 보려면 거기서 한 번 더 넣어 주세요.</p><div class="row"><button class="btn s" id="ok">명렬표 저장하기</button><button class="btn w s" data-x>그만두기</button></div>`);
  $('#ro').value = Array.from({ length: max }, (_, i) => `${i + 1} ${o[i + 1] || ''}`.trim()).join('\n');
  act('#ok', async () => { const l = parseRoster($('#ro').value), k = Object.keys(l).map(Number); if (!k.length) return toast('한 명 이상 적어 주세요'); if (Math.max(...k) > Math.max(0, ...cls.students.map(s => s.no))) await api(`classes/${cls.id}/students`, 'POST', { to: Math.max(...k) }); const kept = setNames(cls.id, Object.fromEntries(Object.entries(l).filter(([, v]) => v))); dlg.close(); toast(kept ? '명렬표를 저장했어요' : '번호는 만들었지만 이 기기에 이름을 저장하지 못했어요'); await reload(); });
}
function print() {
  if (!cls.students.length) return toast('먼저 학생을 넣어 주세요');
  $('#print').innerHTML = `<h1>${esc(cls.name)} 내 QR</h1><p>자기 QR을 찍으면 어느 기기에서든 바로 들어와요. 잘 보관해요.</p><div>${cls.students.map(s => `<article>${qrSvg(HOME + '#me-' + s.key, s.no + '번 QR')}<b>${s.no}번 ${esc(nameOf(s.no))}</b><span>${esc(s.nick)}</span></article>`).join('')}</div>`; window.print();
}
function set() {
  sheet(`<h2>반 설정을 바꿔요</h2><label>반 이름<input id="nm" maxlength="20" autocomplete="off"></label><div class="row"><button class="btn s" id="sv">이름 바꾸기</button><button class="btn w s" data-x>닫기</button></div><hr><p>지우면 학생과 수업 기록이 함께 사라져요.</p><button class="txt" id="rm">이 반 지우기</button>`); $('#nm').value = cls.name;
  act('#sv', async () => { Object.assign(cls, await api('classes/' + cls.id, 'PATCH', { name: $('#nm').value })); await teacher(true); dlg.close(); klass(); });
  act('#rm', async () => { if (!await sure(`${esc(cls.name)}을 지울까요?`.replace(/([가-힣])을 지/, (_, c) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '을' : '를') + ' 지'), `학생 ${cls.students.length}명과 수업 기록 ${cls.lessons.length}개가 사라지고 되돌릴 수 없어요.`, '반 지우기')) return; await api('classes/' + cls.id, 'DELETE'); setNames(cls.id); ctx.chosen(0); cls = null; await teacher(true); ctx.go('our'); });
}

// ---- 수업 하나
const sec = ms => `${Math.max(1, Math.round(ms / 1000))}초`;
const cell = (x, q) => { const m = mark(x, q); return `<td class="m${{ O: 'o', X: 'x', '-': 'n' }[m] || ''}" title="${m === 'X' ? '고른 답: ' + esc(q.c[x[0]].replace(/[{}]/g, '')) : m === '-' ? '고르지 못했어요' : m ? '맞혔어요' : '이때 없었어요'}">${{ O: '○', X: '✕', '-': '–' }[m] || ''}</td>`; };
const qHtml = q => `<p class="q">${math(q.q)}</p>${q.say ? `<p>들은 말 “${esc(q.say)}”</p>` : ''}<p class="a">정답 <b>${math(q.c[q.a])}</b></p>`;
async function lesson(id) {
  const l = await call('lessons/' + id), st = questionStats(l.qs, l.rows), hard = hardOnes(st), wrong = hardOnes(st, 20), demo = cls.id === 'demo', all = l.rows.reduce((s, r) => s + r.ans.filter(Boolean).length, 0), ok = l.rows.reduce((s, r) => s + r.ok, 0), full = l.rows.filter(r => r.ok === l.qs.length && r.ans.every(Boolean));
  box.innerHTML = `${back('our-' + cls.id, esc(cls.name) + ' 보기')}<h1>${esc(l.title)}</h1><p>${day(l.at)}</p><p class="lead">${l.rows.length}명이 ${l.qs.length}문제를 풀어 평균 <b>${pct(ok, all)}%</b>를 맞혔어요.${full.length ? ` ${full.length}명은 모두 맞혔어요.` : ''}</p>
    <div class="acts2">${wrong.length ? '<button class="btn s" id="again2">틀린 문제만 다시 풀기</button>' : ''}<button class="btn w s" id="csv">엑셀 표로 저장하기</button></div>
    ${hard.length ? `<h2>많이 틀린 문제</h2><ol class="hard">${hard.map(q => `<li><small>${q.k + 1}번 ${STANDARDS[q.code] || ''}</small>${qHtml(q)}<p><b>${q.n}명 가운데 ${q.n - q.ok}명</b>이 틀렸어요.</p>${q.miss ? `<p>가장 많이 고른 오답은 <b>${math(q.c[q.miss.i])}</b>, ${q.miss.n}명이에요.</p>` : ''}<p class="why2">${math(q.why)}</p></li>`).join('')}</ol>` : ''}
    <h2>학생마다 어떻게 풀었나요?</h2><p class="hint">섬으로 뛰기 전에 혼자 고른 답이에요. ○ 맞음, ✕ 틀림, – 못 고름, 빈칸은 그때 없었어요.</p>
    <div class="scroll" tabindex="0" role="region" aria-label="학생별 답 표"><table><thead><tr><th>학생</th>${l.qs.map((_, k) => `<th>${k + 1}</th>`).join('')}<th>맞힘</th></tr></thead><tbody>${l.rows.map(r => `<tr><th><a href="#our-${cls.id}-s-${r.student}">${who(r)}</a></th>${l.qs.map((q, k) => cell(r.ans[k], q)).join('')}<td>${r.ok}</td></tr>`).join('')}</tbody><tfoot><tr><th>맞힌 사람</th>${st.map(q => `<td>${q.ok}</td>`).join('')}<td></td></tr></tfoot></table></div>
    <details><summary>문제 모두 보기</summary><ol class="allq">${st.map(q => `<li>${qHtml(q)}<small>${q.code} ${STANDARDS[q.code] || ''}, ${q.n}명 가운데 ${q.ok}명 맞힘</small></li>`).join('')}</ol></details>${demo ? '' : '<p class="foot"><button class="txt" id="del">이 기록 지우기</button></p>'}`;
  act('#again2', () => { ctx.retry(typesOf(wrong), l.title); ctx.chosen(demo ? 0 : cls.id); ctx.go('maps'); });
  act('#csv', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csvOf(l, nameOf)], { type: 'text/csv' })); a.download = `${cls.name}_${new Date(l.at).toLocaleDateString('sv')}_수업기록.csv`.replace(/[\\/:*?"<>|]/g, ''); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); });
  act('#del', async () => { if (await sure('이 수업 기록을 지울까요?', '되돌릴 수 없어요.', '기록 지우기')) { await api('lessons/' + id, 'DELETE'); ctx.go('our-' + cls.id); } });
}

// ---- 학생 하나
async function student(id) {
  const s = cls.students.find(s => s.id === id); if (!s) throw new Error('none'); const { rows } = await call('students/' + id), std = standards(rows), demo = cls.id === 'demo';
  const n = std.reduce((a, x) => a + x.n, 0), ok = std.reduce((a, x) => a + x.ok, 0), t = rows.flatMap(r => r.ans).filter(x => x && x[0] >= 0), weak = std.filter(x => x.n >= 2 && x.ok / x.n < .6), good = std.filter(x => x.n >= 2 && x.ok / x.n >= .8), nm = std => names2(std.slice(0, 3).map(x => `<b>${STANDARDS[x.code] || x.code}</b>`));
  box.innerHTML = `${back('our-' + cls.id, esc(cls.name) + ' 보기')}<div class="head kid">${s.nick ? `<img src="img/${s.kind}.webp" alt="" width="300" height="213">` : ''}<div><h1>${who(s)}</h1>${nameOf(s.no) && s.nick ? `<p>별명은 ${esc(s.nick)}</p>` : ''}</div></div>
    ${n ? `<p class="lead">수업 ${rows.length}번에서 ${n}문제를 풀어 <b>${pct(ok, n)}%</b>를 맞혔어요. 답을 고르는 데 평균 ${sec(t.reduce((a, x) => a + x[1], 0) / Math.max(1, t.length))} 걸렸어요.</p>${weak.length ? `<p class="lead weak">${nm(weak)}, 여기를 더 살펴봐 주세요.</p>` : ''}${good.length ? `<p class="lead">${nm([...good].reverse())}, 여기는 잘해요.</p>` : ''}
    <h2>배운 내용마다 이렇게 풀었어요</h2><ul class="stds">${std.map(x => `<li><b>${STANDARDS[x.code] || ''}</b><small>${x.code}</small><span>${x.n}문제 가운데 ${x.ok}개 맞힘</span><i>${'○'.repeat(x.ok)}<em>${'✕'.repeat(x.n - x.ok)}</em></i></li>`).join('')}</ul>
    <h2>틀린 문제</h2>${std.some(x => x.wrong.length) ? `<ol class="allq">${rows.flatMap(r => r.qs.map((q, k) => [q, r.ans[k]])).filter(([q, x]) => x && x[0] !== q.a).slice(0, 30).map(([q, x]) => `<li>${qHtml(q)}<small>${x[0] < 0 ? '답을 고르지 못했어요' : `고른 답 ${math(q.c[x[0]])}`}</small></li>`).join('')}</ol>` : '<p>틀린 문제가 없어요.</p>'}
    <h2>수업마다 보기</h2><ul class="days">${rows.map(r => `<li><a href="#our-${cls.id}-l-${r.id}"><b>${esc(r.title)}</b><span>${day(r.at)}</span><span>${r.ans.filter(Boolean).length}문제 가운데 ${r.ok}개 맞힘</span></a></li>`).join('')}</ul>` : '<div class="none"><h2>아직 푼 문제가 없어요</h2><p>이 반으로 퀴즈를 하면 여기에 남아요.</p></div>'}
    ${demo ? '' : `<p class="foot"><button class="txt" id="myqr">이 학생 QR 보기</button>${s.nick ? '<button class="txt" id="nick">별명 바꾸기</button>' : ''}<button class="txt" id="rmS">학생 지우기</button></p>`}`;
  const showQr = () => { sheet(`<h2>${who(s)}의 QR</h2><div class="bigqr">${qrSvg(HOME + '#me-' + s.key, '학생 QR 코드')}<div><p>이 QR을 찍으면 어느 기기에서든 이 학생으로 들어와요.</p></div></div><div class="row"><button class="btn w s" id="rk">새 QR로 바꾸기</button><button class="btn s" data-x>닫기</button></div><p class="hint">QR을 잃어버렸으면 새로 바꿔 주세요. 예전 QR은 못 쓰게 돼요. 학생은 반 코드를 넣고 번호를 눌러도 들어올 수 있어요.</p>`, true); act('#rk', async () => { Object.assign(s, await api('students/' + id, 'PATCH', { rekey: true })); showQr(); toast('새 QR로 바꿨어요'); }); };
  act('#myqr', showQr);
  act('#nick', () => { sheet(`<h2>별명을 바꿔요</h2><label>별명<input id="nn" maxlength="10" autocomplete="off"></label><div class="row"><button class="btn s" id="ok">별명 저장하기</button><button class="btn w s" data-x>그만두기</button></div>`); $('#nn').value = s.nick; act('#ok', async () => { const v = $('#nn').value.trim(); if (!v) return toast('별명을 적어 주세요'); Object.assign(s, await api('students/' + id, 'PATCH', { nick: v })); dlg.close(); await student(id); }); });
  act('#rmS', async () => { if (!await sure(`${s.no}번 학생을 지울까요?`, '이 학생의 수업 기록도 사라지고 되돌릴 수 없어요.', '학생 지우기')) return; await api('students/' + id, 'DELETE'); const o = { ...names(cls.id) }; delete o[s.no]; setNames(cls.id, o); ctx.go('our-' + cls.id); });
}
