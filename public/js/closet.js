// 옷장: 젤리로 얻고 갈아입는 화면. 우리 반 학생의 옷장은 서버에(열쇠로 연다), 그냥 온 학생의 옷장은 이 기기에 있다. room.js 가 연다
import { $, store, api, toast } from './util.js';
import { ITEMS, ITEM, SLOTS, GIFT, PER, cleanWear } from './core/wear.js';
import { KINDS, KIND_NAMES, BEST_HUE, HUES } from './core/game.js';
import { coat, face } from './core/coat.js';
import { Closet } from './view/closet.js';
const KEY = 'malang.closet', bare = [0, 0, 0, 0], body = document.body;
const own = () => { const v = store.get(KEY, {}) || {}, got = Array.isArray(v.got) ? v.got.filter(i => ITEM[i]) : []; return { jelly: Number.isInteger(v.jelly) && v.jelly >= 0 ? v.jelly : GIFT, got, wear: cleanWear(v.wear, got), last: Array.isArray(v.last) ? v.last : [] }; };
export const worn = () => own().wear;                       // 이 기기 옷장에서 입고 있는 것
export const now = () => { const { kind, hue } = store.get('malang.look', {}); return { wear: worn(), ...(kind && { kind, hue }) }; };      // 튕겼다가 돌아와도 방금 갈아입은 모습으로
// 이 기기 옷장에 젤리를 넣는다. 같은 판(gid)은 한 번만
export function earn(gid, n) { const v = own(); if (!n || !gid || v.last.includes(gid)) return; v.jelly += n; v.last = [gid, ...v.last].slice(0, 12); store.set(KEY, v); }

let scene = null, C = null;        // C: 열려 있는 옷장 { key, s: 가진 것과 입은 것, slot, pick: 눌러 본 아이템, tell, done }
export const on = () => !!C, frame = dt => scene.frame(dt);
const base = () => ({ wear: bare, got: [], jelly: 0 });
export async function open(stage, sound, { key = null, look: mine, tell, done }) {      // mine: 지금 방에서 내 말랑이의 모습
  const me = C = { key, tell, done, sound, slot: 4, pick: 0, s: null, dirty: null, t: 0 }; body.classList.add('dress'); scene ??= new Closet(stage); if (!scene.lab) wire(); scene.lab = true; place(); $('#cJelly b').textContent = ''; $('#cList').innerHTML = ''; $('#cBar').innerHTML = '<p>옷장을 여는 중이에요</p>'; tabs();
  const look = { kind: 'star', hue: 4, ...store.get('malang.look', {}), ...mine };
  try { const [s] = await Promise.all([key ? api('closet', 'POST', { key }) : { ...own(), kind: look.kind, hue: look.hue }, scene.load()]); if (C !== me) return; me.s = { ...base(), ...s, wear: s.wear || bare }; draw(); scene.show(me.s, me.slot); $('#cTabs [aria-selected=true]').focus({ preventScroll: true }); }
  catch (e) { if (C !== me) return; console.error('closet', e); toast('옷장을 열지 못했어요. 잠시 뒤에 다시 열어 주세요'); shut(); }
}
export function shut() { if (!C) return; const c = C; flush(c); C = null; body.classList.remove('dress'); c.done?.(); }

// ---- 바꾸기. 화면은 바로 바꾸고, 서버에는 잠깐 모았다가 한 번만 보낸다
function change(o, pop = 1) { Object.assign(C.s, o); C.dirty = { ...C.dirty, ...o }; clearTimeout(C.t); const c = C; C.t = setTimeout(() => flush(c), c.key ? 600 : 60); scene.show(C.s, C.slot, pop); draw(); }
async function flush(c) {
  clearTimeout(c.t); const d = c.dirty; if (!d || !c.s) return; c.dirty = null; const { kind, hue, wear } = c.s;
  if (!c.key) { store.set(KEY, { ...own(), wear, got: c.s.got }); store.set('malang.look', { ...store.get('malang.look', {}), kind, hue }); dispatchEvent(new CustomEvent('malang-look', { detail: { kind, hue } })); return c.tell?.({ kind, hue, wear }); }
  try { await api('closet', 'POST', { key: c.key, ...(d.wear && { wear: d.wear }), ...(d.kind && { kind, hue }) }); if (d.kind) { const a = store.get('malang.bans', {}); for (const m of Object.values(a)) if (m.key === c.key) Object.assign(m, { kind, hue }); store.set('malang.bans', a); } c.tell?.(null); } catch (e) { console.error('closet', e); toast('바꾼 것을 저장하지 못했어요. 인터넷을 확인해 주세요'); }
}
const wearing = (slot, id) => C.s.wear.map((v, i) => i === slot ? id : v);
async function buy(id) {
  const c = C, i = ITEM[id], wear = wearing(i.slot, id); if (c.busy || c.s.jelly < i.cost || c.s.got.includes(id)) return; c.busy = true;
  try {
    if (c.key) { await flush(c); const r = await api('closet', 'POST', { key: c.key, buy: id, wear }); Object.assign(c.s, { jelly: r.jelly, got: r.got, wear: r.wear || bare }); c.tell?.(null); } else { const v = own(); v.jelly -= i.cost; v.got.push(id); v.wear = wear; if (v.jelly < 0 || !store.set(KEY, v)) throw new Error('store'); Object.assign(c.s, { jelly: v.jelly, got: v.got, wear }); c.dirty = { wear }; flush(c); }
    if (C === c) { c.sound.play('good'); scene.show(c.s, c.slot, 2); draw(); $('#cJelly').classList.remove('hop'); void $('#cJelly').offsetWidth; $('#cJelly').classList.add('hop'); }
  } catch (e) { console.error('closet', e); toast(e.message === 'poor' ? '젤리가 모자라요' : '얻지 못했어요. 잠시 뒤에 다시 눌러 주세요'); if (C === c && c.key) api('closet', 'POST', { key: c.key }).then(r => { if (C === c) { Object.assign(c.s, r, { wear: r.wear || bare }); scene.show(c.s, c.slot); draw(); } }).catch(() => {}); }
  c.busy = false;
}

// ---- 그리기
const TABS = [...SLOTS, '말랑이'], ORDER = [4, 0, 1, 2, 3];      // 말랑이 바꾸기를 맨 앞에 두고, 열면 그것부터 보여 준다
const tabs = () => { $('#cTabs').innerHTML = ORDER.map(i => `<button type="button" role="tab" data-t="${i}" aria-selected="${i === C.slot}">${TABS[i]}</button>`).join(''); };
const pic = id => `<i class="wpic" style="background-position:${(id - 1) % 6 * 20}% ${((id - 1) / 6 | 0) * 100 / 3}%"></i>`;
// 말랑이와 색. 고른 말랑이는 고른 색을 입은 그림으로 보여 준다. 다시 만들지 않고 바뀐 것만 고쳐서 깜빡이지 않는다
function looks(L, s) {
  const first = !L.querySelector('.dots'); if (first) L.innerHTML = `<div class="dots" role="group" aria-label="색">${Array.from({ length: HUES }, (_, i) => `<button type="button" data-h="${i}" aria-label="색 ${i + 1}"></button>`).join('')}</div>` + KINDS.map(k => `<button type="button" data-k="${k}"><img alt="" width="360" height="264"><b>${KIND_NAMES[k]}</b></button>`).join('');
  for (const b of L.querySelectorAll('[data-h]')) { b.style.setProperty('--c', coat(s.kind, +b.dataset.h)); b.setAttribute('aria-pressed', +b.dataset.h === s.hue); }
  for (const b of L.querySelectorAll('[data-k]')) { const k = b.dataset.k, on = k === s.kind, im = b.firstChild, to = face(k, on ? s.hue : BEST_HUE[k]); b.setAttribute('aria-pressed', on); if (im.getAttribute('src') !== to) im.src = to; if (on && first) requestAnimationFrame(() => { const o = b.offsetTop + b.offsetHeight - L.offsetTop - L.clientHeight + 10; if (o > 0) L.scrollTop = o; }); }
}
function draw() {
  const { s, slot, pick } = C, L = $('#cList'); $('#cJelly b').textContent = s.jelly;
  if (slot === 4) looks(L, s);
  else L.innerHTML = ITEMS.filter(i => i.slot === slot).map(i => { const got = s.got.includes(i.id), on = s.wear[slot] === i.id; return `<button type="button" data-i="${i.id}" aria-pressed="${on}" class="${got ? '' : 'yet'} ${pick === i.id ? 'pick' : ''}">${pic(i.id)}<b>${i.name}</b><small>${on ? '입고 있어요' : got ? '가지고 있어요' : `<img src="img/jelly.webp" alt="젤리">${i.cost}`}</small></button>`; }).join('');
  bar();
}
function bar() {
  const { s, slot, pick } = C, i = ITEM[pick], b = $('#cBar'), from = i?.from ? `${i.from}에서 온 아이템` : '';
  if (i && !s.got.includes(i.id)) { const less = i.cost - s.jelly; b.innerHTML = `<p><b>${i.name}</b><small>${less > 0 ? `젤리를 ${less}개 더 모으면 얻을 수 있어요` : from || '잘 어울려요!'}</small></p>${less > 0 ? '' : `<button type="button" class="btn s" id="cBuy">젤리 ${i.cost}개로 얻기</button>`}`; if (less <= 0) $('#cBuy').onclick = () => buy(i.id); return; }
  const w = ITEM[s.wear[slot]]; if (w) { b.innerHTML = `<p><b>${w.name}</b><small>${w.from ? `${w.from}에서 온 아이템` : '잘 어울려요!'}</small></p><button type="button" class="btn w s" id="cOff">벗기</button>`; $('#cOff').onclick = () => { C.pick = 0; C.sound.play('tap'); change({ wear: wearing(slot, 0) }); }; return; }
  b.innerHTML = slot === 4 ? '<p>좋아하는 말랑이와 색을 골라요</p>' : !s.got.length ? `<p><b>젤리로 하나 골라 봐요!</b><small>처음 온 선물로 젤리 ${GIFT}개를 넣어 두었어요</small></p>` : `<p><b>눌러서 입어 봐요</b><small>퀴즈를 맞힐 때마다 젤리를 ${PER}개씩 받아요</small></p>`;
}
function tap(e) {
  const b = e.target.closest('button'); if (!b || !C?.s) return; const { s, slot } = C, id = +b.dataset.i;
  if (b.dataset.k) { C.sound.play('tap'); return change({ kind: b.dataset.k, hue: BEST_HUE[b.dataset.k] }); } if (b.dataset.h) { C.sound.play('tap'); return change({ kind: s.kind, hue: +b.dataset.h }); } if (!id) return;
  if (s.got.includes(id)) { C.pick = 0; C.sound.play('pick'); return change({ wear: wearing(slot, s.wear[slot] === id ? 0 : id) }); }
  C.pick = C.pick === id ? 0 : id; C.sound.play('tap'); scene.show(C.pick ? { ...s, wear: wearing(slot, id) } : s, slot, 1); const y = $('#cList').scrollTop; draw(); $('#cList').scrollTop = y; $(`#cList [data-i="${id}"]`)?.focus({ preventScroll: true });
}
// 옷 고르는 판이 가리지 않는 자리에 말랑이를 세운다
function place() { if (!C) return; const r = $('#closet .panel').getBoundingClientRect(), tall = innerWidth / innerHeight < 1; scene.view = tall ? { x: 0, y: 0, w: innerWidth, h: r.top } : { x: 0, y: 0, w: r.left, h: innerHeight }; }
function wire() {
  addEventListener('resize', place); $('#cOut').onclick = shut; $('#cList').onclick = tap;
  $('#cTabs').onclick = e => { const t = e.target.dataset.t; if (t === undefined || !C.s) return; C.slot = +t; C.pick = 0; C.sound.play('tap'); tabs(); scene.show(C.s, C.slot); draw(); $('#cList').scrollTop = 0; $('#cTabs [aria-selected=true]').focus({ preventScroll: true }); };
  $('#cTabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: 4 }[e.key]; if (d) $(`#cTabs [data-t="${ORDER[(ORDER.indexOf(C.slot) + d) % 5]}"]`).click(); };
  const t = $('#cTurn'); let x = null; t.onpointerdown = e => { x = e.clientX; t.setPointerCapture(e.pointerId); }; t.onpointermove = e => { if (x === null) return; scene.drag((e.clientX - x) * .012); x = e.clientX; }; t.onpointerup = t.onpointercancel = () => { x = null; };
}
