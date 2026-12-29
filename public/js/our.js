// 우리 반(선생님 화면): 로그인, 반과 명단, 학생 QR 인쇄, 수업 기록과 리포트
import { $, $$, api, store, esc, math, toast, hold, qrSvg, copy, HOME } from './util.js';
import { mark, pct, questionStats, hardOnes, typesOf, standards, csvOf } from './core/report.js';
import { STANDARDS } from './core/standards.js'; import { isTune, said } from './core/tune.js'; import { picHTML } from './view/pic.js';
import { demoApi } from './demo.js'; import { face } from './core/coat.js';

const box = $('#p-our'), day = t => new Date(t).toLocaleString('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', hour: 'numeric', minute: '2-digit' });
let ctx, me = null, call = api, cls = null, tab = 'students';
// 학생 이름은 계정에 있다(서버가 잠가 두고, 반을 열 때 students 의 name 으로 준다). 예전에는 기기에만 두었다: 그때 적은 이름이 이 기기에 남아 있으면 보여 주고, 계정으로 옮길지 한 번 묻는다
const OLD = 'malang.names', olds = id => store.get(OLD, {})[id], forget = id => { const a = store.get(OLD, {}); delete a[id]; store.set(OLD, a); };
const saveNames = async (id, l) => { await api(`classes/${id}/students`, 'POST', { to: Math.max(...Object.keys(l).map(Number)), names: l }); forget(id); };
const nameOf = no => cls.students.find(s => s.no === no)?.name || '', who = s => `${s.no}번 ${esc(nameOf(s.no) || s.nick || '아직 등록 안 함')}`;
const WHY = { off: '지금은 서버에 연결할 수 없어요', demo: '예시 반이라 바꿀 수 없어요', none: '찾지 못했어요. 이미 지웠을 수 있어요', login: '다시 로그인해 주세요', many: '반은 20개까지 만들 수 있어요', name: '반 이름을 적어 주세요' };
const oops = e => { if (e.message === 'login') { me = null; store.set('malang.teacher', 0); ctx.go('our'); } toast(WHY[e.message] || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); if (!WHY[e.message]) console.error(e); };
export { sheet, sure };
const act = (sel, f) => $$(sel).forEach(b => b.onclick = e => hold(b, () => f(b, e)).catch(oops));
const names2 = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' 그리고 ' + l.at(-1) : l[0];

export async function teacher(fresh) { if (!me || fresh) me = await api('teacher'); store.set('malang.teacher', me.in ? 1 : 0); return me; }

// ---- 묻는 창
const dlg = $('#dlg');
function sheet(h, wide) { dlg.innerHTML = h; dlg.className = wide ? 'wide' : ''; if (!dlg.open) dlg.showModal(); dlg.querySelectorAll('[data-x]').forEach(b => b.onclick = () => dlg.close()); return dlg; }
const sure = (t, p, verb) => new Promise(ok => { sheet(`<h2>${t}</h2><p>${p}</p><div class="row"><button class="btn s" id="yes">${verb}</button><button class="btn w s" data-x>그만두기</button></div>`); let y = false; $('#yes').onclick = () => { y = true; dlg.close(); }; dlg.onclose = () => { dlg.onclose = null; ok(y); }; });

// ---- 어느 화면을 보여 줄지
let turn = 0;
export async function show(c, rest) {
  const my = ++turn; ctx = c;      // 불러오는 사이에 다른 화면으로 옮겼으면 늦게 온 것은 그리지 않는다
  const m = rest.match(/^(?:-(\d+|demo)(?:-(l|s)-([\w-]+))?)?$/) || ['']; const [, id, kind, sub] = m;
  call = id === 'demo' ? demoApi : api; if (!box.firstChild || !id) box.innerHTML = '<p class="hint">불러오고 있어요</p>';
  try {
    if (id !== 'demo') { try { await teacher(); } catch (e) { if (e.message !== 'off') throw e; me = { in: false, gid: '', classes: [], off: true }; } if (my !== turn) return; if (!me.in) return gate(); }
    if (!id) return list();
    if (!cls || String(cls.id) !== id || !kind) { const c = await load(id); if (my !== turn) return; cls = c; }
    if (kind === 'l') await lesson(sub); else if (kind === 's') await student(+sub); else klass();
  } catch (e) { oops(e); if (e.message !== 'login') box.innerHTML = '<h1>화면을 불러오지 못했어요</h1><p><a href="#our">우리 반으로 돌아가기</a></p>'; }
}

async function load(id) { const c = await call('classes/' + id), a = olds(c.id), o = a && Object.fromEntries(c.students.filter(s => a[s.no]).map(s => [s.no, a[s.no]])); if (a && (c.students.some(s => s.name) || !Object.keys(o).length)) forget(c.id); else if (o) { c.old = o; for (const s of c.students) s.name = o[s.no] || ''; } return c; }

// ---- 로그인
function gate() {
  box.innerHTML = `<section class="gate"><div><h1>누가 무엇을 틀렸는지 한눈에 봐요</h1><p>반 이름과 명렬표만 넣으면 돼요. 학생은 번호로 들어와요. 놀이가 끝나면 학생마다 어떤 문제를 틀렸는지, 우리 반이 무엇을 어려워하는지 남아요.</p>
    <div id="gbtn"></div>${me.gid ? '<p class="hint">카카오톡 안에서는 구글 로그인이 안 될 수 있어요. 크롬이나 사파리로 열어 주세요.</p>' : '<p class="hint">선생님 로그인은 아직 준비하고 있어요. 먼저 예시 반으로 둘러보세요.</p>'}
    <a class="btn y" href="#our-demo">예시 반 둘러보기</a><p class="hint">구글에서 받은 이름과 이메일은 저장하지 않아요. 학생 이름은 잠가서 저장하고, 로그인한 선생님에게만 보여요.</p></div><img src="img/friends.webp" alt="" width="1672" height="690"></section>`;
  if (me.gid) google(() => location.hash === '#our' && list());
}
let gsi = null;
// 구글 로그인 단추를 #gbtn 에 그린다. 직접 만들기 화면도 함께 쓴다. 이 함수와 구글 도구의 이름이 같으니, 구글 것은 꼭 window.google 로 부른다(그냥 부르다가 로그인이 막힌 적이 있다)
export function google(done, fail = toast) {
  const draw = () => { const G = window.google.accounts.id; G.initialize({ client_id: me.gid, callback: async r => { try { await api('login', 'POST', { credential: r.credential }); await teacher(true); done(); } catch (e) { toast(e.message === 'login' ? '로그인하지 못했어요. 다시 해 주세요' : WHY[e.message] || '잘 안 됐어요. 잠시 뒤에 다시 해 주세요'); } } }); if ($('#gbtn')) G.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ko', width: 280 }); };
  gsi ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = () => window.google?.accounts?.id ? ok() : no(); s.onerror = no; document.head.append(s); });
  gsi.then(draw).catch(e => { if (e) console.error('gsi', e); gsi = null; fail('구글 로그인을 불러오지 못했어요. 학교 인터넷이 막았을 수 있어요'); });
}

// ---- 반 목록
function list() {
  const l = me.classes;
  box.innerHTML = `<h1>우리 반</h1>${l.length ? `<ul class="bans">${l.map(c => `<li><a href="#our-${c.id}"><b>${esc(c.name)}</b><span>${c.n ? `학생 ${c.n}명` : '아직 학생이 없어요'}</span></a></li>`).join('')}</ul>` : `<p>아직 만든 반이 없어요. 첫 반을 만들어 보세요.</p><section class="mkBox">${mkForm()}</section>`}${l.length ? '<button class="btn" id="mkOpen">새 반 만들기</button>' : ''}
    <p class="foot"><a href="#our-demo">예시 반 둘러보기</a><button class="txt" id="out">로그아웃하기</button><button class="txt" id="bye">모두 지우고 탈퇴하기</button></p>`;
  if (l.length) act('#mkOpen', () => { sheet('<h2>새 반을 만들어요</h2>' + mkForm(true)); making(); }); else making();
  // 예전에 이 기기에만 적어 둔 이름이 남아 있을 때만 묻는다. 계정에 있는 이름은 기기에 남지 않는다
  act('#out', async () => { await api('logout', 'POST'); if (Object.keys(store.get(OLD, {})).length && await sure('이 기기에 적어 둔 학생 이름도 지울까요?', '학교에서 함께 쓰는 컴퓨터라면 지우는 게 좋아요. 지우면 다시 적어야 해요.', '이름 지우기')) store.set(OLD, {}); me = cls = null; store.set('malang.teacher', 0); ctx.chosen(0); toast('로그아웃했어요'); show(ctx, ''); });
  act('#bye', async () => { if (!await sure('모두 지우고 탈퇴할까요?', '만든 반과 학생, 수업 기록, 직접 만든 퀴즈와 라이브러리에 나눈 퀴즈가 모두 사라지고 되돌릴 수 없어요.', '모두 지우기')) return; await api('teacher', 'DELETE'); store.set(OLD, {}); me = cls = null; store.set('malang.teacher', 0); ctx.chosen(0); toast('모두 지웠어요'); show(ctx, ''); });
}

// 반 만들기: 이름과 명렬표를 한 번에 넣는다. 명렬표는 비워 두고 나중에 넣어도 된다
const mkForm = quit => `<form id="mk" class="mk"><label>반 이름<input id="mkName" maxlength="20" autocomplete="off" placeholder="햇살반"></label><p class="hint">학교 이름은 쓰지 말고 우리끼리 아는 이름으로 지어 주세요.</p>${rosterBox('명렬표 (나중에 넣어도 돼요)', 8)}<div class="row"><button class="btn">반 만들기</button>${quit ? '<button type="button" class="btn w" data-x>그만두기</button>' : ''}</div></form>`;
function making() { rosterOn(); $('#mk').onsubmit = e => { e.preventDefault(); hold($('#mk .btn'), async () => { const l = parseRoster($('#ro').value), c = await api('classes', 'POST', { name: $('#mkName').value, names: l }); await teacher(true); toast(Object.values(l).some(Boolean) ? '반을 만들고 학생 이름을 저장했어요' : '반을 만들었어요'); ctx.go('our-' + c.id); }).catch(oops); }; }

// ---- 반 화면
const back = (href, t) => `<a class="back" href="#${href}">← ${t}</a>`;
function klass() {
  const c = cls, demo = c.id === 'demo', here = c.students.filter(s => s.nick);
  box.innerHTML = `${back('our', '우리 반 목록 보기')}<div class="head"><div><h1>${esc(c.name)}</h1><p>${demo ? '지어낸 아이들과 기록이에요. 눌러 보며 둘러보세요.' : `반 코드 <b class="code">${c.code}</b> ${c.open ? '새 학생 등록을 받고 있어요' : '새 학생 등록을 막아 두었어요'}`}</p></div><button class="btn" id="openRoom">${demo ? '퀴즈 고르러 가기' : '이 반과 퀴즈 하기'}</button></div>
    <section class="wood" id="wood1"><img src="img/woods.webp" alt="" width="1280" height="720"><div><h2>우리 반 숲속 마을</h2><p id="wSay">${demo ? '우리 반 학생끼리 만나 자유롭게 노는 곳이에요. 내 반을 만들면 열 수 있어요.' : '우리 반 학생끼리 만나 자유롭게 노는 곳이에요.'}</p><div class="row" id="wBtn"></div></div></section>
    <div class="acts2">${[['qr', '반 QR 띄우기'], ['roster', c.students.some(s => s.name) ? '명렬표 고치기' : '명렬표 넣기'], ['print', '학생 QR 인쇄하기'], ['set', '반 설정 바꾸기']].map(([k, t]) => `<button class="btn w s" data-a="${k}">${t}</button>`).join('')}</div>
    <div class="seg tabs" role="group" aria-label="보기"><button data-t="students" aria-pressed="${tab === 'students'}">학생 ${c.students.length}명</button><button data-t="lessons" aria-pressed="${tab === 'lessons'}">수업 기록 ${c.lessons.length}개</button></div>
    ${tab === 'students' ? c.students.length ? `<ul class="kids">${c.students.map(s => `<li><a href="#our-${c.id}-s-${s.id}" class="${s.nick ? '' : 'empty'}">${s.nick ? `<img src="${face(s.kind, s.hue)}" alt="" width="360" height="264">` : ''}<b>${who(s)}</b>${s.nick && nameOf(s.no) ? `<span>${esc(s.nick)}</span>` : ''}</a></li>`).join('')}</ul>` : '<div class="none"><h2>아직 학생이 없어요</h2><p>반 QR을 띄우면 학생이 찍고 들어와 번호를 눌러요. 명렬표를 먼저 넣고 QR을 나눠 줘도 돼요.</p></div>'
    : c.lessons.length ? `<ul class="days">${c.lessons.map(l => `<li><a href="#our-${c.id}-l-${l.id}"><b>${esc(l.title)}</b><span>${day(l.at)}</span><span>${l.n}명이 ${l.total}문제를 풀어 평균 ${pct(l.ok, l.n * l.total)}%를 맞혔어요</span></a></li>`).join('')}</ul>` : '<div class="none"><h2>아직 수업 기록이 없어요</h2><p>이 반과 퀴즈를 한 판 하면 여기에 저절로 남아요.</p></div>'}`;
  $$('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; klass(); });
  if (!demo) woods().catch(e => e.message === 'off' || oops(e));
  act('#openRoom', () => { ctx.chosen(demo ? 0 : c.id, 'our-' + c.id, c.name); ctx.go('quiz'); }); if (c.old) move();
  act('[data-a]', async b => { if (demo) throw new Error('demo'); await ({ qr, roster, print, set })[b.dataset.a](); });
}
// 이 기기에만 있던 이름을 계정으로 옮긴다. 미루면 다음에 이 화면을 새로 열 때 다시 묻는다
let asked = false;
function move() {
  if (asked) return; asked = true; const { id, old } = cls; sheet('<h2>학생 이름을 계정에 저장할까요?</h2><p>전에 적은 이름이 이 기기에만 있어요. 계정에 저장하면 구글로 로그인한 어느 기기에서나 보여요. 이름은 잠가서 저장하고, 로그인한 선생님에게만 보여요.</p><div class="row"><button class="btn s" id="mv">계정에 저장하기</button><button class="btn w s" data-x>나중에 하기</button></div>');
  act('#mv', async () => { await saveNames(id, old); dlg.close(); toast('이제 어느 기기에서나 이름이 보여요'); await reload(); });
}
// 숲속 마을: 정한 시간이 지나면 저절로 닫힌다
async function woods(min) {
  const id = cls.id, w = await api(`classes/${id}/woods`, ...(min === undefined ? [] : ['POST', { min }])), box = $('#wBtn'); if (!box || cls?.id !== id) return; const till = new Date(w.until).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
  $('#wSay').textContent = w.until ? `${till}까지 열려 있고, 그때 저절로 닫혀요. 지금 ${w.n ? `${w.n}명이 놀고 있어요.` : '아무도 없어요.'} 방을 열면 대기실에서 우리 반을 부를 수 있어요.` : '우리 반 학생끼리 만나 자유롭게 노는 곳이에요. 선생님도 말랑이가 되어 같이 놀 수 있어요.';
  box.innerHTML = w.until ? '<button class="btn s" id="wIn">숲에 들어가기</button><button class="btn w s" id="wSee">구경하기</button><button class="btn w s" data-m="0">숲 닫기</button>' : '<button class="btn s" data-m="40" data-in="1">숲 열고 들어가기</button><button class="btn w s" data-m="40">숲 열기만 하기</button><small>한 차시(40분) 뒤에 저절로 닫혀요. 그 전에도 언제든 닫을 수 있어요.</small>';
  act('#wBtn [data-m]', async b => { const m = +b.dataset.m; if (!m && w.n && !await sure('숲을 닫을까요?', '숲에서 놀던 학생이 모두 나오게 돼요.', '숲 닫기')) return; await woods(m); if (b.dataset.in) return ctx.watch(cls, true); toast(m ? '숲을 열었어요. 학생은 반 코드나 반 QR로 들어와요' : '숲을 닫았어요'); }); act('#wSee', () => ctx.watch(cls)); act('#wIn', () => ctx.watch(cls, true));
}
const reload = async () => { cls = await load(cls.id); klass(); }, link = () => HOME + '#ban-' + cls.code;
function qr() {
  sheet(`<h2>${esc(cls.name)}에 들어와요</h2><div class="bigqr">${qrSvg(link(), '우리 반에 들어오는 QR 코드')}<div><p>카메라로 찍거나, 코드로 들어가기에서 이 숫자를 넣어요</p><strong>${cls.code}</strong></div></div><p>${cls.open ? '학생은 자기 번호만 누르면 들어와요. 모두 들어왔으면 새 학생 등록을 막아 두세요.' : '새 학생 등록을 막아 두었어요. 이미 등록한 학생은 들어올 수 있어요.'}</p><div class="row"><button class="btn s" id="tog">${cls.open ? '등록 막기' : '등록 받기'}</button><button class="btn w s" id="cp">주소 복사하기</button><button class="btn w s" data-x>닫기</button></div>`, true);
  act('#cp', () => copy(link(), '반 주소를 복사했어요')); act('#tog', async () => { Object.assign(cls, await api('classes/' + cls.id, 'PATCH', { open: !cls.open })); qr(); }); dlg.onclose = () => { dlg.onclose = null; if (location.hash === '#our-' + cls.id) reload().catch(oops); };
}
// 한 줄에 한 명. "3 김하늘", "3번 김하늘", "김하늘" 을 모두 알아듣는다
export function parseRoster(t) { const o = {}; let n = 0; for (const line of t.split(/\r?\n/)) { const m = line.trim().match(/^(?:(\d{1,2})\s*(?:번|[.),\t])?\s*)?(.*)$/), name = m[2].split('\t')[0].replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); if ((!m[1] && !name) || /^(번호|순번|이름|성명)$/.test(name)) continue; n = m[1] ? +m[1] : n + 1; if (n >= 1 && n <= 60) o[n] = name; } return o; }
// 명렬표를 적는 칸. 몇 명인지 바로 세어 보여 준다
const rosterBox = (t, rows) => `<label>${t}<textarea id="ro" rows="${rows}" spellcheck="false" placeholder="1 가온&#10;2 나래&#10;3 다온"></textarea></label><p class="hint"><b id="roN" role="status"></b> 한 줄에 한 명씩 적어요. 엑셀에서 복사해 붙여 넣어도 돼요. 이름은 잠가서 저장하고 로그인한 선생님에게만 보여요.</p>`;
const rosterOn = () => { const f = () => { const l = Object.values(parseRoster($('#ro').value)), n = l.filter(Boolean).length; $('#roN').textContent = n ? `이름 ${n}명을 적었어요.` : l.length ? `번호 ${l.length}개만 적었어요.` : ''; }; $('#ro').oninput = f; f(); };
function roster() {
  const max = Math.max(0, ...cls.students.map(s => s.no)); sheet(`<h2>${cls.students.some(s => s.name) ? '명렬표를 고쳐요' : '명렬표를 넣어요'}</h2>${rosterBox('학생 번호와 이름', 10)}<div class="row"><button class="btn s" id="ok">명렬표 저장하기</button><button class="btn w s" data-x>그만두기</button></div>`);
  $('#ro').value = Array.from({ length: max }, (_, i) => `${i + 1} ${nameOf(i + 1)}`.trim()).join('\n'); rosterOn();
  act('#ok', async () => { const l = parseRoster($('#ro').value); if (!Object.keys(l).length) return toast('한 명 이상 적어 주세요'); await saveNames(cls.id, l); dlg.close(); toast('명렬표를 저장했어요'); await reload(); });
}
function print() {
  if (!cls.students.length) return toast('먼저 학생을 넣어 주세요');
  $('#print').innerHTML = `<h1>${esc(cls.name)} 내 QR</h1><p>자기 QR을 찍으면 어느 기기에서든 바로 들어와요. 잘 보관해요.</p><div>${cls.students.map(s => `<article>${qrSvg(HOME + '#me-' + s.key, s.no + '번 QR')}<b>${s.no}번 ${esc(nameOf(s.no))}</b><span>${esc(s.nick)}</span></article>`).join('')}</div>`; window.print();
}
function set() {
  sheet(`<h2>반 설정을 바꿔요</h2><label>반 이름<input id="nm" maxlength="20" autocomplete="off"></label><div class="row"><button class="btn s" id="sv">이름 바꾸기</button><button class="btn w s" data-x>닫기</button></div><hr><p>지우면 학생과 수업 기록이 함께 사라져요.</p><button class="txt" id="rm">이 반 지우기</button>`); $('#nm').value = cls.name;
  act('#sv', async () => { Object.assign(cls, await api('classes/' + cls.id, 'PATCH', { name: $('#nm').value })); await teacher(true); dlg.close(); klass(); });
  act('#rm', async () => { if (!await sure(`${esc(cls.name)}을 지울까요?`.replace(/([가-힣])을 지/, (_, c) => c + ((c.charCodeAt(0) - 0xac00) % 28 ? '을' : '를') + ' 지'), `학생 ${cls.students.length}명과 수업 기록 ${cls.lessons.length}개가 사라지고 되돌릴 수 없어요.`, '반 지우기')) return; await api('classes/' + cls.id, 'DELETE'); forget(cls.id); ctx.chosen(0); cls = null; await teacher(true); ctx.go('our'); });
}

// ---- 수업 하나
const stdOf = q => esc(STANDARDS[q.code] || q.own || '');       // 직접 만든 퀴즈는 성취기준 대신 퀴즈 이름
const sec = ms => `${Math.max(1, Math.round(ms / 1000))}초`;
const cell = (x, q, re) => { const m = mark(x, q); re &&= m === 'X' || m === '-'; return `<td class="m${{ O: 'o', X: re ? 'x re' : 'x', '-': re ? 'x re' : 'n' }[m] || ''}" title="${re ? '나중에 다시 풀어서 맞혔어요. ' : ''}${m === 'X' ? '고른 답: ' + esc(q.c[x[0]].replace(/[{}]/g, '')) : m === '-' ? '고르지 못했어요' : m ? '맞혔어요' : '이때 없었어요'}">${{ O: '○', X: '✕', '-': '–' }[m] || ''}</td>`; };
const qHtml = q => `<p class="q">${math(q.q)}</p>${picHTML(q.pic)}${q.say ? `<p>${isTune(q.say) ? `들은 소리: ${esc(said(q.say))}` : `들은 말 “${esc(q.say)}”`}</p>` : ''}<p class="a">정답 <b>${math(q.c[q.a])}</b></p>`;
async function lesson(id) {
  const l = await call('lessons/' + id), st = questionStats(l.qs, l.rows), hard = hardOnes(st), wrong = hardOnes(st, 20), demo = cls.id === 'demo', all = l.rows.reduce((s, r) => s + r.ans.filter(Boolean).length, 0), ok = l.rows.reduce((s, r) => s + r.ok, 0), full = l.rows.filter(r => r.ok === l.qs.length && r.ans.every(Boolean));
  box.innerHTML = `${back('our-' + cls.id, esc(cls.name) + ' 보기')}<h1>${esc(l.title)}</h1><p>${day(l.at)}</p><p class="lead">${l.rows.length}명이 ${l.qs.length}문제를 풀어 평균 <b>${pct(ok, all)}%</b>를 맞혔어요.${full.length ? ` ${full.length}명은 모두 맞혔어요.` : ''}</p>${wrong.length ? `<p class="lead">${l.rows.some(r => r.done?.length) ? `${l.rows.filter(r => r.done?.length).length}명이 틀린 문제를 다시 풀어 ${l.rows.reduce((s, r) => s + (r.done?.length || 0), 0)}개를 맞혔어요.` : '학생은 우리 반 화면에서 자기가 틀린 문제를 게임으로 다시 풀 수 있어요.'}</p>` : ''}
    <div class="acts2">${wrong.length ? '<button class="btn s" id="again2">틀린 문제만 다시 풀기</button>' : ''}<button class="btn w s" id="csv">엑셀 표로 저장하기</button></div>
    ${hard.length ? `<h2>많이 틀린 문제</h2><ol class="hard">${hard.map(q => `<li><small>${q.k + 1}번 ${stdOf(q)}</small>${qHtml(q)}<p><b>${q.n}명 가운데 ${q.n - q.ok}명</b>이 틀렸어요.</p>${q.miss ? `<p>가장 많이 고른 오답은 <b>${math(q.c[q.miss.i])}</b>, ${q.miss.n}명이에요.</p>` : ''}<p class="why2">${math(q.why)}</p></li>`).join('')}</ol>` : ''}
    <h2>학생마다 어떻게 풀었나요?</h2><p class="hint">섬으로 뛰기 전에 혼자 고른 답이에요. ○ 맞음, ✕ 틀림, – 못 고름, 빈칸은 그때 없었어요. ✕ 옆의 작은 ○는 나중에 혼자 다시 풀어서 맞힌 거예요.</p>
    <div class="scroll" tabindex="0" role="region" aria-label="학생별 답 표"><table><thead><tr><th>학생</th>${l.qs.map((_, k) => `<th>${k + 1}</th>`).join('')}<th>맞힘</th></tr></thead><tbody>${l.rows.map(r => `<tr><th><a href="#our-${cls.id}-s-${r.student}">${who(r)}</a></th>${l.qs.map((q, k) => cell(r.ans[k], q, r.done?.includes(k))).join('')}<td>${r.ok}</td></tr>`).join('')}</tbody><tfoot><tr><th>맞힌 사람</th>${st.map(q => `<td>${q.ok}</td>`).join('')}<td></td></tr></tfoot></table></div>
    <details><summary>문제 모두 보기</summary><ol class="allq">${st.map(q => `<li>${qHtml(q)}<small>${q.code} ${stdOf(q)}, ${q.n}명 가운데 ${q.ok}명 맞힘</small></li>`).join('')}</ol></details>${demo ? '' : '<p class="foot"><button class="txt" id="del">이 기록 지우기</button></p>'}`;
  act('#again2', () => { ctx.retry(typesOf(wrong), l.title, wrong); ctx.chosen(demo ? 0 : cls.id, location.hash.slice(1), '수업 기록'); ctx.go('maps'); });
  act('#csv', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csvOf(l, nameOf)], { type: 'text/csv' })); a.download = `${cls.name}_${new Date(l.at).toLocaleDateString('sv')}_수업기록.csv`.replace(/[\\/:*?"<>|]/g, ''); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); });
  act('#del', async () => { if (await sure('이 수업 기록을 지울까요?', '되돌릴 수 없어요.', '기록 지우기')) { await api('lessons/' + id, 'DELETE'); ctx.go('our-' + cls.id); } });
}

// ---- 학생 하나
async function student(id) {
  const s = cls.students.find(s => s.id === id); if (!s) throw new Error('none'); const { rows } = await call('students/' + id), std = standards(rows), demo = cls.id === 'demo';
  const n = std.reduce((a, x) => a + x.n, 0), ok = std.reduce((a, x) => a + x.ok, 0), t = rows.flatMap(r => r.ans).filter(x => x && x[0] >= 0), weak = std.filter(x => x.n >= 2 && x.ok / x.n < .6), good = std.filter(x => x.n >= 2 && x.ok / x.n >= .8), nm = std => names2(std.slice(0, 3).map(x => `<b>${stdOf(x) || x.code}</b>`));
  box.innerHTML = `${back('our-' + cls.id, esc(cls.name) + ' 보기')}<div class="head kid">${s.nick ? `<img src="${face(s.kind, s.hue)}" alt="" width="360" height="264">` : ''}<div><h1>${who(s)}</h1>${nameOf(s.no) && s.nick ? `<p>별명은 ${esc(s.nick)}</p>` : ''}</div></div>
    ${n ? `<p class="lead">수업 ${rows.length}번에서 ${n}문제를 풀어 <b>${pct(ok, n)}%</b>를 맞혔어요. 답을 고르는 데 평균 ${sec(t.reduce((a, x) => a + x[1], 0) / Math.max(1, t.length))} 걸렸어요.</p>${weak.length ? `<p class="lead weak">${nm(weak)}, 여기를 더 살펴봐 주세요.</p>` : ''}${good.length ? `<p class="lead">${nm([...good].reverse())}, 여기는 잘해요.</p>` : ''}
    <h2>배운 내용마다 이렇게 풀었어요</h2><ul class="stds">${std.map(x => `<li><b>${stdOf(x)}</b><small>${x.code}</small><span>${x.n}문제 가운데 ${x.ok}개 맞힘</span><i>${'○'.repeat(x.ok)}<em>${'✕'.repeat(x.n - x.ok)}</em></i></li>`).join('')}</ul>
    <h2>틀린 문제</h2>${std.some(x => x.wrong.length) ? `<ol class="allq">${rows.flatMap(r => r.qs.map((q, k) => [q, r.ans[k], r.done?.includes(k)])).filter(([q, x]) => x && x[0] !== q.a).slice(0, 30).map(([q, x, re]) => `<li>${qHtml(q)}${re ? '<small class="redo1">나중에 다시 풀어서 맞혔어요</small> ' : ''}<small>${x[0] < 0 ? '답을 고르지 못했어요' : `고른 답 ${math(q.c[x[0]])}`}</small></li>`).join('')}</ol>` : '<p>틀린 문제가 없어요.</p>'}
    <h2>수업마다 보기</h2><ul class="days">${rows.map(r => `<li><a href="#our-${cls.id}-l-${r.id}"><b>${esc(r.title)}</b><span>${day(r.at)}</span><span>${r.ans.filter(Boolean).length}문제 가운데 ${r.ok}개 맞힘</span></a></li>`).join('')}</ul>` : '<div class="none"><h2>아직 푼 문제가 없어요</h2><p>이 반으로 퀴즈를 하면 여기에 남아요.</p></div>'}
    ${demo ? '' : `<p class="foot"><button class="txt" id="myqr">이 학생 QR 보기</button>${s.nick ? '<button class="txt" id="nick">별명 바꾸기</button>' : ''}<button class="txt" id="rmS">학생 지우기</button></p>`}`;
  const showQr = () => { sheet(`<h2>${who(s)}의 QR</h2><div class="bigqr">${qrSvg(HOME + '#me-' + s.key, '학생 QR 코드')}<div><p>이 QR을 찍으면 어느 기기에서든 이 학생으로 들어와요.</p></div></div><div class="row"><button class="btn w s" id="rk">새 QR로 바꾸기</button><button class="btn s" data-x>닫기</button></div><p class="hint">QR을 잃어버렸으면 새로 바꿔 주세요. 예전 QR은 못 쓰게 돼요. 학생은 반 코드를 넣고 번호를 눌러도 들어올 수 있어요.</p>`, true); act('#rk', async () => { Object.assign(s, await api('students/' + id, 'PATCH', { rekey: true })); showQr(); toast('새 QR로 바꿨어요'); }); };
  act('#myqr', showQr);
  act('#nick', () => { sheet(`<h2>별명을 바꿔요</h2><label>별명<input id="nn" maxlength="10" autocomplete="off"></label><div class="row"><button class="btn s" id="ok">별명 저장하기</button><button class="btn w s" data-x>그만두기</button></div>`); $('#nn').value = s.nick; act('#ok', async () => { const v = $('#nn').value.trim(); if (!v) return toast('별명을 적어 주세요'); Object.assign(s, await api('students/' + id, 'PATCH', { nick: v })); dlg.close(); await student(id); }); });
  act('#rmS', async () => { if (!await sure(`${s.no}번 학생을 지울까요?`, '이 학생의 수업 기록도 사라지고 되돌릴 수 없어요.', '학생 지우기')) return; await api('students/' + id, 'DELETE'); ctx.go('our-' + cls.id); });
}
