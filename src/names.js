// 학생의 진짜 이름. 이름마다 따로 잠가서(AES-GCM) 표 names 에 둔다. 여는 열쇠는 표가 있는 D1 이 아니라 따로 둔 창고(Safe)에 있어서, 표만 새어 나가면 읽을 수 없다.
// 이름은 그 반을 만든 선생님에게만 내준다(ban.js). 학생이 부르는 길에는 절대로 싣지 않는다.
const enc = new TextEncoder(), dec = new TextDecoder(), tag = id => enc.encode('s' + id);      // 누구의 이름인지도 함께 묶어서, 다른 학생 자리로 옮기면 열리지 않는다
const b64 = u => btoa(String.fromCharCode(...u)), raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let key = null;
export async function keyOf(env) { return key ??= await crypto.subtle.importKey('raw', await env.SAFE.get(env.SAFE.idFromName('names')).key(), 'AES-GCM', false, ['encrypt', 'decrypt']); }
export async function lock(k, id, name) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: tag(id) }, k, enc.encode(name))), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
// 못 열면 빈 이름(그때는 별명이 보인다)
export async function unlock(k, id, box) { try { const u = raw(box); return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: tag(id) }, k, u.slice(12))); } catch (e) { console.error('name', id, e.message); return ''; } }
