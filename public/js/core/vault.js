// 이름 잠그기. 학생의 진짜 이름은 선생님 기기에서 잠근 뒤에만 서버로 보낸다. 서버는 비밀번호(숫자 네 자리)도 여는 열쇠도 받지 않는다.
// 이름은 아무렇게나 뽑은 열쇠(key)로 잠그고, 그 열쇠를 비밀번호로 한 번 더 잠가(wrap) 서버에 맡긴다. 그래서 비밀번호만 바꿀 때 이름을 다시 잠그지 않아도 된다.
// 네 자리는 만 가지뿐이라, 서버가 맞는 번호라는 표시(proof)를 본 뒤에만 wrap 을 내주고 여러 번 틀리면 막는다. 서버 자료를 통째로 가진 사람은 풀 수 있다.
const enc = new TextEncoder(), ROUNDS = 300000, S = globalThis.crypto?.subtle;
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n)), aes = u => S.importKey('raw', u, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lock(k, data, tag) { const iv = rnd(12), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(tag) }, k, data)), o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
async function unlock(k, s, tag) { try { const u = raw(s); return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12), additionalData: enc.encode(tag) }, k, u.slice(12))); } catch { return null; } }
// 비밀번호에서 두 가지를 만든다: 열쇠를 여는 것(kek, 기기 밖으로 안 나간다)과 맞는 번호라는 표시(proof)
export async function prove(pin, salt) { const u = await S.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: raw(salt), iterations: ROUNDS }, await S.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']), 512); return { kek: await aes(u.slice(0, 32)), proof: b64(u.slice(32)) }; }
// 쓸 수 있는 번호면 빈 글, 아니면 고칠 점
export const weak = pin => !/^\d{4}$/.test(pin) ? '숫자 네 자리를 적어 주세요' : /^(\d)\1{3}$|^(1234|4321|0123)$/.test(pin) ? '너무 쉬운 번호예요. 다른 번호로 정해 주세요' : '';
// 열쇠를 비밀번호로 잠근다. key 를 주지 않으면 새로 뽑는다
export async function wrap(pin, key = b64(rnd(32)), kid = b64(rnd(16))) { const salt = b64(rnd(16)), { kek, proof } = await prove(pin, salt); return { key, vault: { kid, salt }, send: { kid, salt, proof, wrap: await lock(kek, raw(key), kid) } }; }
// 서버가 내준 wrap 에서 열쇠를 꺼낸다. 안 맞으면 null
export async function open(kek, w, kid) { const u = await unlock(kek, w, kid); return u && b64(u); }
export const seal = async (key, names, cls) => lock(await aes(raw(key)), enc.encode(JSON.stringify(names)), 'c' + cls);
export async function unseal(key, box, cls) { const u = await unlock(await aes(raw(key)), box, 'c' + cls); return u && JSON.parse(new TextDecoder().decode(u)); }
