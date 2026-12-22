// 홈페이지와 우리 반 화면이 함께 쓰는 작은 도구
import qrcode from './vendor/qr.min.js';
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const math = s => esc(s).replace(/\{(?:([^{} ]+) )?([^{}/]+)\/([^{}]+)\}/g, (_, w, n, d) => `${w || ''}<span class="fr"><i>${n}</i><i>${d}</i></span>`);
export const toast = s => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 3000); };
export const HOME = location.origin + location.pathname;
export function qrSvg(text, label) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}"><path d="${d}"/></svg>`; }
export async function copy(text, done) { try { await navigator.clipboard.writeText(text); toast(done); } catch { toast(text); } }
// 서버 부르기. 실패하면 이유를 담아 던진다: none, taken, closed, login ... 서버가 없으면 off
export async function api(path, method = 'GET', body) {
  let r; try { r = await fetch('api/' + path, { method, ...(body && { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }) }); } catch { throw new Error('off'); }
  if (!r.headers.get('content-type')?.includes('json')) throw new Error('off'); const o = await r.json(); if (!r.ok) throw new Error(o.error || 'server'); return o;
}
// 버튼을 누르는 동안 두 번 눌리지 않게
export async function hold(b, f) { if (b.disabled) return; b.disabled = true; try { return await f(); } finally { b.disabled = false; } }
