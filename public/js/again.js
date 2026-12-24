// 튕긴 학생이 하던 게임으로 돌아가는 길. 방 코드, 별명과 말랑이, 이 방에서 쓰는 이름표(token)를 기기에 세 시간만 둔다.
// 탭마다(sessionStorage) 하나, 기기에(localStorage) 하나: 탭이 되살아나면 저절로 돌아가고, 새 탭으로 오면 "다시 들어가기"를 보여 준다
import { store } from './util.js';
const ME = 'malang.me', TAB = 'malang.in', LITE = 'malang.lite', KEEP = 3 * 3600e3, tab = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const ok = r => r?.code && r.token && Date.now() - r.at < KEEP ? r : null, lock = t => 'malang.' + t; let free = null;
const inUse = async t => { try { return (await navigator.locks.query()).held.some(l => l.name === lock(t)); } catch { return false; } };
export const last = () => ok(store.get(ME, null)), here = () => ok(tab.get(TAB));
// 이 기기에서 하던 게임이 있고, 다른 탭에서 하고 있지 않으면 알려 준다
export async function waiting() { const r = last(); return r && !(await inUse(r.token)) ? r : null; }
// 방에 들어갈 때: 같은 방에 같은 별명으로 다시 오면 같은 이름표를 쓴다. again 은 되돌아갈 때 쓰던 것
export async function enter(code, who, again) {
  const old = again || last(), same = old?.code === code && (again || who.skey || !who.name || who.name === old.who.name) && !(await inUse(old.token)); const r = { code, who, token: same ? old.token : crypto.randomUUID(), at: Date.now() };
  store.set(ME, r); tab.set(TAB, { ...r, on: 1 }); free?.(); try { navigator.locks.request(lock(r.token), () => new Promise(f => { free = f; })).catch(() => {}); } catch {} return r.token;
}
export function leave() { tab.set(TAB, null); free?.(); free = null; }                       // 스스로 나갔다. 마음이 바뀌면 돌아갈 수 있게 기기에는 둔다
export function forget() { leave(); try { localStorage.removeItem(ME); } catch {} }      // 방이 닫혔다
addEventListener('pagehide', () => { const r = tab.get(TAB); if (r) tab.set(TAB, { ...r, on: 0 }); }); addEventListener('pageshow', e => { const r = e.persisted && tab.get(TAB); if (r) tab.set(TAB, { ...r, on: 1 }); });

// ---- 힘이 달리는 기기. 화면이 멎어서 꺼졌으면(pagehide 없이 사라졌으면) 다음에는 가볍게 그린다
export const lite = () => !!tab.get(LITE); if (tab.get(TAB)?.on) tab.set(LITE, 1);
// 그래픽이 꺼졌을 때 화면을 새로 연다. 2분 안에 세 번이면 그만둔다
export function reopen() { const l = (tab.get('malang.re') || []).filter(t => Date.now() - t < 120000); if (l.length > 2) return false; tab.set('malang.re', [...l, Date.now()]); tab.set(LITE, 1); tab.set('malang.host', 1); location.reload(); return true; }
export function hostBack() { const v = tab.get('malang.host'); tab.set('malang.host', null); return !!v; }
