// 구글 로그인. 구글이 서명한 증표(ID 토큰)를 확인하고, 우리 쿠키로 바꿔 준다.
import { db } from './db.js';
const enc = new TextEncoder(), DAYS = 60 * 86400;
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const part = s => JSON.parse(new TextDecoder().decode(b64(s)));

let keys = null, keysAt = 0;
async function googleKeys(fresh) {
  if (!keys || fresh || Date.now() - keysAt > 3600e3) { const r = await fetch('https://www.googleapis.com/oauth2/v3/certs'); if (!r.ok) throw new Error('구글 열쇠를 받지 못함'); keys = (await r.json()).keys; keysAt = Date.now(); }
  return keys;
}
// 맞으면 구글 사용자 번호(sub), 아니면 null
export async function verifyGoogle(token, aud, getKeys = googleKeys, now = Date.now()) {
  try {
    const [h, p, s, x] = String(token).split('.'); if (!s || x !== undefined || !aud) return null;
    const head = part(h), c = part(p); if (head.alg !== 'RS256') return null;
    const k = (await getKeys()).find(k => k.kid === head.kid) || (await getKeys(true)).find(k => k.kid === head.kid); if (!k) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(s), enc.encode(`${h}.${p}`))) return null;
    const t = now / 1000; if (c.aud !== aud || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || !(c.exp > t) || c.iat > t + 300 || !c.sub) return null;
    return String(c.sub);
  } catch (e) { console.error('login', e.message); return null; }
}

export const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
export const secret = (n = 24) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
const cookieOf = req => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ban=([\w-]{20,60})/)?.[1];
const setCookie = (v, age) => ({ 'set-cookie': `__Host-ban=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}` });

export async function login(env, sub) {
  const d = await db(env), now = Date.now(), t = secret(32);
  const { id } = await d.prepare('INSERT INTO teachers (sub, at) VALUES (?1, ?2) ON CONFLICT (sub) DO UPDATE SET sub = sub RETURNING id').bind(sub, now).first();
  await d.prepare('INSERT INTO sessions (hash, teacher, exp) VALUES (?1, ?2, ?3)').bind(await hash(t), id, now + DAYS * 1000).run();
  return setCookie(t, DAYS);
}
export async function logout(env, req) { const t = cookieOf(req); if (t) await (await db(env)).prepare('DELETE FROM sessions WHERE hash = ?1').bind(await hash(t)).run(); return setCookie('', 0); }
export async function teacherOf(env, req) {
  const t = cookieOf(req); if (!t) return null;
  return (await (await db(env)).prepare('SELECT teacher FROM sessions WHERE hash = ?1 AND exp > ?2').bind(await hash(t), Date.now()).first())?.teacher ?? null;
}
