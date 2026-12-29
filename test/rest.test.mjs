import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { tired } from '../src/rest.js';
const M = 60e3;
test('쉬는 방 재우기: 아무도 안 쓰는 방만 일찍 닫는다', () => {
  assert.ok(!tired({ phase: 'end' }, true, 9 * M, 9 * M)); assert.ok(tired({ phase: 'end' }, true, 11 * M, 11 * M), '결과 화면에서 10분');
  assert.ok(!tired({ phase: 'end' }, true, 25 * M, 2 * M), '선생님이 결과를 넘기며 설명하는 중이면 둔다'); assert.ok(!tired({ phase: 'end' }, true, 3 * M, 25 * M), '막 끝난 판은 둔다');
  assert.ok(!tired({ phase: 'lobby' }, false, 25 * M, 25 * M), '첫 판 전에 QR 을 띄워 둔 대기실은 30분'); assert.ok(tired({ phase: 'lobby' }, false, 31 * M, 0)); assert.ok(tired({ phase: 'lobby' }, true, 21 * M, 21 * M), '한 판 하고 돌아온 대기실은 20분');
  for (const phase of ['intro', 'think', 'decide', 'lock', 'run', 'rest', 'reveal']) assert.ok(!tired({ phase }, true, 999 * M, 999 * M), phase + ' 은 저절로 넘어가니 두어도 된다');
  assert.ok(!tired({ phase: 'reveal', hold: true }, true, 999 * M, 29 * M)); assert.ok(tired({ phase: 'reveal', hold: true }, true, 0, 31 * M), '멈춘 채 잊은 방');
});

// 가짜 웹소켓으로 잠들고 깨는 일을 본다
test('잠든 방: 선생님이 단추를 누르면 다시 이어지고, 바꾼 설정만 챙겨 간다', async () => {
  const socks = []; class WS { constructor(u) { this.u = u; this.readyState = 0; this.sent = []; socks.push(this); } send(s) { this.sent.push(JSON.parse(s)); } close() { this.readyState = 3; } up(m) { this.readyState = 1; this.onopen(); this.onmessage({ data: JSON.stringify(m) }); } down(code) { this.readyState = 3; this.onclose({ code }); } }
  const old = {}; for (const [k, v] of Object.entries({ WebSocket: WS, location: { protocol: 'https:', host: 'x' }, document: { hidden: false, addEventListener() {}, removeEventListener() {} }, addEventListener() {}, removeEventListener() {} })) { old[k] = globalThis[k]; globalThis[k] = v; }
  const { RoomNet } = await import('../public/js/net.js'); const mk = keep => { const says = []; return { says, net: new RoomNet('12345', { key: 'k' }, () => {}, s => { says.push(s); return s === 'idle' ? keep : undefined; }) }; }, W = { t: 'welcome', now: 1, players: [], rd: { phase: 'lobby' } };
  try {
    const { net, says } = mk('nap'), a = socks.at(-1); a.up(W); assert.deepEqual(says, ['open']); assert.equal(a.sent[1].a, 1, '첫 ping 은 화면을 연 것으로 친다'); net.ping(); assert.equal(a.sent.at(-1).a, undefined, '건드리지 않으면 표시가 없다');
    a.down(4006); assert.equal(says.at(-1), 'idle'); assert.ok(!net.dead); const n = socks.length; net.check(true); net.check(); assert.equal(socks.length, n, '화면이 다시 켜져도 저절로 깨우지 않는다'); net.send({ t: 'close' }); assert.equal(socks.length, n, '나갈 때도 깨우지 않는다');
    net.send({ t: 'settings', s: { map: 'kart' } }); net.send({ t: 'start' }); assert.equal(socks.length, n + 1); const b = socks.at(-1); b.up(W); assert.deepEqual(b.sent.map(m => m.t), ['join', 'ping', 'settings'], '시작하기는 빼고 설정만'); assert.equal(says.at(-1), 'open'); net.send({ t: 'start' }); assert.equal(b.sent.at(-1).t, 'start', '깨어난 뒤에는 그대로 보낸다'); net.close();
    const s = mk(''); socks.at(-1).up(W); socks.at(-1).down(4006); assert.ok(s.net.dead); const k = socks.length; s.net.send({ t: 'look' }); assert.equal(socks.length, k, '학생 기기는 방을 깨우지 않는다');
    const q = mk('nap'), w = socks.at(-1); w.up(W); w.readyState = 2; const j = socks.length; q.net.check(); q.net.check(true); assert.equal(socks.length, j, '닫히는 중에는 까닭을 들을 때까지 기다린다'); w.down(4006); assert.deepEqual(q.says, ['open', 'idle']); q.net.close();
    const c = mk(); socks.at(-1).up(W); socks.at(-1).down(4005); assert.equal(c.says.at(-1), 'closed'); assert.ok(c.net.dead);
  } finally { for (const [k, v] of Object.entries(old)) if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
});
test('방 서버가 이 규칙을 쓰고, 화면을 건드린 소식만 센다', () => { const s = readFileSync(new URL('../src/worker.js', import.meta.url), 'utf8'); assert.match(s, /tired\(g\.rd/); assert.match(s, /m\?\.t !== 'ping' \|\| m\.a/); });
// 잡음 그림(uNz)과 이어 붙는 무늬(uTl)를 읽는 셰이더에 그림을 넣는 것을 잊으면 까맣게 나온다
test('함께 쓰는 잡음 그림을 읽는 화면은 그림도 넣는다', () => {
  const d = new URL('../public/js/view/', import.meta.url); for (const f of readdirSync(d).filter(f => f.endsWith('.js') && f !== 'kit.js')) { const s = readFileSync(new URL(f, d), 'utf8'), shared = /import \{[^}]*\bNOISE\b[^}]*\} from '\.\/kit\.js'/.test(s); if (shared) assert.ok((s.match(/uNz: U\.nz|uNz = U\.nz/g) || []).length >= (s.match(/\$\{NOISE\}/g) || []).length, f + ' 의 재질마다 uNz'); if (/\buTl\b/.test(s)) assert.ok(/uTl: U\.tile/.test(s) && /tile\(stage\.r\)/.test(s), f + ' 의 uTl'); }
});
