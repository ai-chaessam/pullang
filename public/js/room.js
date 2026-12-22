// 3D 방: 선생님 화면(큰 화면), 학생 화면, 혼자 해 보기. 필요할 때만 불러온다.
import { Stage } from './view/stage.js';
import { mathHTML, CHOICE } from './view/kit.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Play } from './play.js';
import { SoloNet, RoomNet } from './net.js';
import { UNIT_BY_ID } from './core/bank.js';
import { GIMMICKS } from './core/layout.js';
import qrcode from './vendor/qr.min.js';

const $ = s => document.querySelector(s), body = document.body;
const html = (e, h) => { if (e._h !== h) e.innerHTML = e._h = h; };
let stage, play, input, party = null, role = null, leave = null, info = null, running = false;
export const toast = s => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); };
const big = (t, s = '', c = '') => { const b = $('#big'); b.className = c; b.innerHTML = `<b>${t}</b>${s ? `<span>${s}</span>` : ''}`; void b.offsetWidth; b.classList.add('on'); };
const view = v => { body.dataset.room = v; };          // lobby, play, end

const ui = {
  welcome(m) { if (m.rd.phase === 'end') this.result(m.end); this.count(); if (m.rd.phase === 'decide' || m.rd.phase === 'lock') { play.stage.pads.setChoices(m.rd.c); this.ask(m.rd); } },
  count() { const n = [...play.people.values()].filter(p => !p.bot).length, b = play.people.size - n; html($('#inCount'), role === 'demo' ? `로봇 친구 ${b}명이 놀고 있어요` : n ? `${n}명이 들어왔어요` : '들어오기를 기다리고 있어요'); },
  ask(rd) { html($('#qText'), mathHTML(rd.q)); html($('#qNo'), `${rd.n} / ${rd.total} <em>${UNIT_BY_ID[rd.unit].name}</em>`); $('#choices').innerHTML = rd.c.map((c, i) => `<li style="--c:${CHOICE[i]}" class="${i === 1 ? 'dk' : ''}">${mathHTML(c)}</li>`).join(''); $('#choices').className = 'n' + rd.c.length; $('#why').hidden = true; },
  rd(rd, fresh) {
    $('#hold').textContent = rd.hold ? '이어서 하기' : '잠깐 멈추기'; if (!fresh) return; body.dataset.phase = rd.phase;
    if (rd.phase === 'lobby') { party = null; view('lobby'); return; }
    if (rd.phase === 'end') return this.result(play.end);
    if (body.dataset.room === 'end') { party = null; play.restore(); stage.cut = true; $('#score').textContent = '0점'; } view('play');
    if (rd.phase === 'intro') { $('#choices').innerHTML = ''; html($('#qNo'), `${rd.n} / ${rd.total}`); const g = GIMMICKS[rd.gimmick]; big(rd.n === 1 ? '시작!' : g.name, g.tip); }
    if (rd.phase === 'decide') { this.ask(rd); $('#big').className = ''; }
    if (rd.phase === 'lock') big('그만!', '과연 정답은?');
    if (rd.phase === 'reveal') $('#big').className = '';
  },
  judged(rd, r) {
    [...$('#choices').children].forEach((e, i) => { e.classList.add(i === rd.answer ? 'good' : 'bad'); if (role !== 'student') e.insertAdjacentHTML('beforeend', `<em>${rd.count.by[i]}명</em>`); }); $('#why').hidden = false; html($('#why'), mathHTML(rd.why)); const ok = r && r[0] === rd.answer;
    if (!r) return big(`${rd.count.ok}명이 맞혔어요!`, '', 'good');
    if (ok) big(r[3] > 1 ? `${r[3]}번 연속 정답!` : '정답!', `+${r[1]}점`, 'good'); else big(r[0] === -1 ? '섬을 못 골랐어요' : '아쉬워요!', `${rd.count.ok}명이 맞혔어요`, 'bad'); $('#score').textContent = r[2] + '점';
  },
  item(it, n) { $('#bBall').hidden = !n; $('#ammo').textContent = n; if (it) toast({ giant: '왕말랑이로 변신! 아무도 못 밀어요', fast: '번개처럼 빨라졌어요!', ball: '얼음 공 세 개를 얻었어요!' }[it]); },
  tick(now, rd, me) { if (rd.phase === 'decide') { const bar = $('#bar'), k = Math.max(0, (rd.lockAt - now) / (rd.lockAt - rd.decideAt)); bar.style.transform = `scaleX(${k})`; bar.classList.toggle('hurry', k < .25); const s = me ? me.side : -1; if (s !== this.s) { this.s = s; [...$('#choices').children].forEach((e, i) => e.classList.toggle('me', i === s)); } } else this.s = null; },
  result(end) {
    if (!end || !end.rank.length) return play.net.send({ t: 'lobby' }); const i = play.id ? end.rank.findIndex(p => p.id === play.id) : -1, me = end.rank[i], l = [...end.rank.slice(0, 5).map((p, k) => [p, k + 1]), ...(i > 4 ? [[me, i + 1]] : [])];
    $('#rTitle').textContent = !me ? '모두 잘 뛰었어요!' : i < 5 ? `${i + 1}등이에요!` : '끝까지 뛰었어요!'; $('#rSub').textContent = me ? `${end.total}문제 가운데 ${me.correct}개를 맞혔어요` : end.acc === null ? `${end.total}문제를 함께 풀었어요` : `우리 반 정답률은 ${end.acc}%예요`;
    $('#rank').innerHTML = l.map(([p, n]) => `<li class="${me && p.id === play.id ? 'me' : ''}"><i>${n}</i><b></b><span>${p.score}점</span></li>`).join(''); [...$('#rank').querySelectorAll('b')].forEach((e, k) => e.textContent = l[k][0].name);
    const hard = role === 'student' ? [] : end.hist.map(h => ({ ...h, r: h.n ? h.ok / h.n : h.okAll / Math.max(1, h.nAll) })).filter(h => h.r < .7).sort((a, b) => a.r - b.r).slice(0, 3); $('#hard').hidden = !hard.length; html($('#hard'), hard.length ? '<h3>다시 보면 좋은 문제</h3>' + hard.map(h => `<p>${mathHTML(h.q)}<b>${mathHTML(h.c[h.a])}</b><small>${h.r ? `${Math.round(h.r * 100)}%만 맞혔어요` : '아무도 못 맞혔어요'}</small></p>`).join('') : '');
    party = { phase: 'lobby', n2: 2 }; view('end'); stage.cut = false; const av = stage.av; av.clear(); end.rank.slice(0, 7).forEach((p, k) => { const a = av.add({ ...p, x: k ? (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 1.9 : 0, y: 0, z: k ? 1 : 2.2, r: 0 }, p.id === play.id); a.local = true; a.f = 0; }); play.leader = end.rank[0].id;
  },
  people() { this.count(); },
  msg(m) { if (m.t === 'full') { toast('방이 가득 찼어요'); exit(); } if (m.t === 'kicked') { toast('선생님이 방에서 내보냈어요'); exit(); } },
};

async function boot() {
  if (stage) return; stage = await Stage.create($('#gl')); input = new Input(body); play = new Play(stage, input, Sound, ui);
  $('#snd').onclick = () => { Sound.unlock(); $('#snd').textContent = Sound.toggle() ? '소리 끄기' : '소리 켜기'; }; $('#snd').textContent = Sound.on ? '소리 끄기' : '소리 켜기';
  $('#exit').onclick = () => role === 'student' || role === 'solo' || play.rd.phase === 'lobby' ? exit() : play.net.send({ t: 'lobby' }); $('#toHome').onclick = exit;
  $('#start').onclick = $('#again').onclick = () => { Sound.unlock(); play.net.send({ t: 'start' }); }; $('#hold').onclick = () => play.net.send({ t: 'hold' }); $('#next').onclick = () => play.net.send({ t: 'next' });
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(info.url); toast('들어오는 주소를 복사했어요'); } catch { toast(info.url); } };
  await document.fonts.load('40px Jalnan', '정답 12').catch(() => {}); stage.av.redraw();
  let last = performance.now(); const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000); last = t; if (!running) return; const v = body.dataset.room; if (v === 'end') stage.frame(dt, Date.now(), { rd: party, view: 'party', leader: play.leader }); else play.frame(dt, role === 'student' || role === 'solo' ? 'me' : v === 'lobby' ? 'lobby' : 'tv'); }; requestAnimationFrame(loop); window.__t = { stage, play, ui };
}
function begin(r, back) { Sound.unlock(); play.close(); party = null; role = r; leave = back; running = true; body.dataset.role = r; body.dataset.phase = 'lobby'; stage.cut = true; input.on = r === 'student' || r === 'solo'; $('#score').textContent = r === 'student' || r === 'solo' ? '0점' : ''; ui.item(null, 0); $('#qText').innerHTML = ''; view('lobby'); }
export function exit() { if (!running) return; running = false; input.on = false; play.close(); const f = leave; leave = null; f?.(); }
const state = s => { if (s === 'none') { toast('방을 찾지 못했어요. 코드를 다시 봐 주세요'); exit(); } if (s === 'lost') { toast('연결이 끊어졌어요'); exit(); } if (s === 'retry') toast('다시 연결하고 있어요'); };

// 선생님이 방을 연다. room 이 없으면(서버가 없는 둘러보기) 로봇들로 보여 준다
export async function host(room, settings, back) {
  await boot(); begin(room ? 'host' : 'demo', back); info = { url: `${location.origin}${location.pathname}${room ? '#join-' + room.code : ''}` };
  $('#code').textContent = room ? room.code : '둘러보기'; $('#roomNote').textContent = room ? '카메라로 QR을 찍거나, 이 사이트에서 코드를 넣어요' : '지금은 화면을 둘러보는 시험판이에요. 학생은 아직 못 들어오고 로봇 친구들이 대신 뛰어요';
  const q = qrcode(0, 'M'); q.addData(info.url); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; $('#qr').innerHTML = room ? `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="방에 들어오는 QR 코드"><path d="${d}"/></svg>` : '<img src="img/star.webp" alt="">';
  play.open(room ? new RoomNet(room.code, { key: room.key }, m => play.on(m), state) : new SoloNet({ ...settings, bots: Math.max(settings.bots, 15) }, m => play.on(m))); if (!room) play.net.send({ t: 'join', host: true });
}
export async function student(code, look, back) { await boot(); begin('student', back); let token = sessionStorage.getItem('token'); if (!token) sessionStorage.setItem('token', token = crypto.randomUUID()); play.open(new RoomNet(code, { play: true, token, ...look }, m => play.on(m), state)); }
export async function solo(settings, look, back) { await boot(); begin('solo', back); play.open(new SoloNet({ ...settings, bots: Math.max(settings.bots, 15) }, m => play.on(m))); play.net.send({ t: 'join', host: true, play: true, ...look }); play.net.send({ t: 'start' }); }
