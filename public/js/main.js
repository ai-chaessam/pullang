import { Stage } from './view/stage.js';
import { mathHTML, CHOICE } from './view/kit.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Play } from './play.js';
import { SoloNet } from './net.js';
import { UNITS, UNIT_BY_ID } from './core/bank.js';
import { GIMMICKS } from './core/layout.js';
import { KINDS, KIND_NAMES, randomName } from './core/game.js';
import { COLORS } from './view/malang.js';

const $ = s => document.querySelector(s), body = document.body, show = s => body.dataset.screen = s;
const html = (e, h) => { if (e._h !== h) e.innerHTML = e._h = h; };
const pick = a => a[Math.random() * a.length | 0];
const look = { kind: 'star', hue: 4 }, set = { sem: '5-2' };

const ui = {
  rd(rd, fresh) {
    if (!fresh) return; const card = $('#card'); body.dataset.phase = rd.phase; const big = (t, s = '', c = '') => { const b = $('#big'); b.className = c; b.innerHTML = `<b>${t}</b>${s ? `<span>${s}</span>` : ''}`; void b.offsetWidth; b.classList.add('on'); };
    if (rd.phase === 'intro') { $('#choices').innerHTML = ''; html($('#qNo'), `${rd.n} / ${rd.total}`); const g = GIMMICKS[rd.gimmick]; big(rd.n === 1 ? '시작!' : g.name, g.tip); }
    if (rd.phase === 'decide') { html($('#qText'), mathHTML(rd.q)); html($('#qNo'), `${rd.n} / ${rd.total} <em>${UNIT_BY_ID[rd.unit].name}</em>`); $('#choices').innerHTML = rd.c.map((c, i) => `<li style="--c:${CHOICE[i]}" class="${i === 1 ? 'dk' : ''}">${mathHTML(c)}</li>`).join(''); $('#choices').className = 'n' + rd.c.length; $('#why').hidden = true; $('#big').className = ''; }
    if (rd.phase === 'lock') big('그만!', '과연 정답은?');
    if (rd.phase === 'reveal') $('#big').className = '';
    if (rd.phase === 'end') this.result(play.end);
  },
  judged(rd, r) {
    [...$('#choices').children].forEach((e, i) => e.classList.add(i === rd.answer ? 'good' : 'bad')); $('#why').hidden = false; html($('#why'), mathHTML(rd.why)); const ok = r && r[0] === rd.answer, b = $('#big');
    b.className = ok ? 'good' : 'bad'; b.innerHTML = ok ? `<b>${r[3] > 1 ? r[3] + '번 연속 정답!' : '정답!'}</b><span>+${r[1]}점</span>` : `<b>${r?.[0] === -1 ? '섬을 못 골랐어요' : '아쉬워요!'}</b><span>${rd.count.ok}명이 맞혔어요</span>`; void b.offsetWidth; b.classList.add('on'); if (r) $('#score').textContent = r[2] + '점';
  },
  item(it, n) { $('#bBall').hidden = !n; $('#ammo').textContent = n; if (it) toast({ giant: '왕말랑이로 변신! 아무도 못 밀어요', fast: '번개처럼 빨라졌어요!', ball: '얼음 공 세 개를 얻었어요!' }[it]); },
  tick(now, rd, me) { const bar = $('#bar'); if (rd.phase === 'decide') { const k = Math.max(0, (rd.lockAt - now) / (rd.lockAt - rd.decideAt)); bar.style.transform = `scaleX(${k})`; bar.classList.toggle('hurry', k < .25); const s = me?.side ?? -1; if (s !== this.s) { this.s = s; [...$('#choices').children].forEach((e, i) => e.classList.toggle('me', i === s)); } } else this.s = null; },
  result(end) {
    const i = end.rank.findIndex(p => p.id === play.id), me = end.rank[i], row = (p, n) => `<li class="${p.id === play.id ? 'me' : ''}"><i>${n}</i><b></b><span>${p.score}점</span></li>`; const top = end.rank.slice(0, 5); $('#rTitle').textContent = i < 5 ? `${i + 1}등이에요!` : '끝까지 뛰었어요!'; $('#rSub').textContent = `${end.total}문제 가운데 ${me.correct}개를 맞혔어요`; const l = [...top.map((p, k) => [p, k + 1]), ...(i > 4 ? [[me, i + 1]] : [])]; $('#rank').innerHTML = l.map(a => row(...a)).join(''); [...$('#rank').querySelectorAll('b')].forEach((e, k) => e.textContent = l[k][0].name); show('end'); play.stage.cut = false; lineup(end.rank);
  },
};
function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200); }
let stage, play, input, demo = null, party = null;

// 처음 화면과 결과 화면에서 춤추는 말랑이들
function lineup(rank) {
  party = { phase: 'lobby', n2: 2 }; const av = stage.av; av.clear(); const l = rank.slice(0, 7); l.forEach((p, i) => { const a = av.add({ ...p, x: (i ? (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 1.9 : 0), y: 0, z: i ? 1 : 2.2, r: 0 }, p.id === play.id); a.local = true; a.f = 0; }); play.leader = rank[0].id;
}
function home() {
  show('home'); party = null; play.close(); stage.cut = true; const av = stage.av, n = 9; KINDS.concat(KINDS).slice(0, n).forEach((k, i) => { const mine = i === 0, a = av.add({ id: -1 - i, name: '', kind: mine ? look.kind : k, hue: mine ? look.hue : (i * 3 + 1) % 10, x: mine ? 0 : Math.cos(i * 2.4) * (3 + i * .55), y: 0, z: mine ? 4.2 : Math.sin(i * 2.4) * (2.4 + i * .3) - 1.5, r: mine ? .1 : Math.sin(i) * .6 }, false); a.local = true; a.f = 0; if (mine) demo = a; });
}
function start() {
  Sound.unlock(); play.close(); party = null; const units = UNITS.filter(u => u.id.startsWith(set.sem)).map(u => u.id); stage.cut = true; play.open(new SoloNet({ units, count: 5, time: 20, bots: 19, gimmick: true }, m => play.on(m)));
  play.net.send({ t: 'join', host: true, play: true, name: '나', ...look }); play.net.send({ t: 'start' }); $('#score').textContent = '0점'; ui.item(null, 0); $('#qText').innerHTML = ''; input.on = true; show('play');
}
async function boot() {
  stage = await Stage.create($('#gl'), window.MALANG_GLB); input = new Input(body); play = new Play(stage, input, Sound, ui);
  $('#sems').innerHTML = ['5-1', '5-2', '6-1', '6-2'].map(s => `<button data-s="${s}" aria-pressed="${s === set.sem}">${s[0]}학년 ${s[2]}학기</button>`).join(''); $('#sems').onclick = e => { const s = e.target.dataset.s; if (!s) return; set.sem = s; for (const b of $('#sems').children) b.setAttribute('aria-pressed', b.dataset.s === s); };
  $('#kinds').innerHTML = KINDS.map(k => `<button data-k="${k}" aria-pressed="${k === look.kind}">${KIND_NAMES[k]}</button>`).join(''); $('#hues').innerHTML = COLORS.map((c, i) => `<button data-h="${i}" style="--c:${c}" aria-label="색 ${i + 1}" aria-pressed="${i === look.hue}"></button>`).join('');
  const re = () => { Object.assign(demo, { kind: look.kind, hue: look.hue }); demo.col.set(COLORS[look.hue]); demo.vsq = 7; Sound.play('jump'); };
  $('#kinds').onclick = e => { const k = e.target.dataset.k; if (!k) return; look.kind = k; for (const b of $('#kinds').children) b.setAttribute('aria-pressed', b.dataset.k === k); re(); }; $('#hues').onclick = e => { const h = e.target.dataset.h; if (!h) return; look.hue = +h; for (const b of $('#hues').children) b.setAttribute('aria-pressed', b.dataset.h === h); re(); };
  $('#go').onclick = start; $('#again').onclick = start; $('#toHome').onclick = $('#exit').onclick = home; $('#snd').onclick = () => { Sound.unlock(); $('#snd').textContent = Sound.toggle() ? '소리 끄기' : '소리 켜기'; }; $('#snd').textContent = Sound.on ? '소리 끄기' : '소리 켜기';
  addEventListener('pointerdown', () => Sound.unlock(), { once: true }); document.fonts.load('40px Jua', '정답 12').then(() => stage.av.redraw()).catch(() => {});
  home(); let last = performance.now(); const loop = t => { const dt = Math.min(.1, (t - last) / 1000); last = t; const s = body.dataset.screen; if (s === 'play') play.frame(dt, 'me'); else stage.frame(dt, Date.now(), { rd: party || { phase: 'lobby', n2: 4 }, view: s === 'end' ? 'party' : 'home', leader: s === 'end' ? play.leader : null }); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  window.__t = { stage, play, start, ui };
}
boot().catch(e => { console.error(e); $('#load').textContent = '3D 화면을 열지 못했어요. 다른 브라우저로 열어 주세요.'; });
