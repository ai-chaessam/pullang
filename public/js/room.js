// 3D 방: 선생님 화면(큰 화면), 학생 화면, 혼자 해 보기. 필요할 때만 불러온다.
import { Stage } from './view/stage.js';
import { mathHTML, CHOICE, clamp, warm } from './view/kit.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { Play } from './play.js';
import { Hud, sec } from './hud.js';
import { SoloNet, RoomNet } from './net.js';
import { UNIT_BY_ID } from './core/units.js';
import { isTune, said } from './core/tune.js';
import { picHTML } from './view/pic.js';
import { gimmickOf, isArena } from './core/game.js';
import { NAMES, counting, HIDE } from './core/hide.js';
import { kgText, STEPS, kOf, POP } from './core/gulp.js';
import { COLORS } from './view/malang.js';
import { NAMES as SHOPS, FOOD } from './core/cook.js';
import { KC } from './view/cook.js';
import { worth } from './core/yard.js';
import { LAST } from './core/cake.js';
import { share as part } from './core/moon.js';
import { ACORNS } from './core/woods.js';
import { TEAMS } from './core/snow.js';
import { EMOTE_TEXT } from './view/malang.js';
import { hardOnes, typesOf } from './core/report.js';
import { share, sheet } from './first.js';
import { $, toast, qrSvg, copy, HOME, api, hold } from './util.js';
import * as Again from './again.js';
import * as Closet from './closet.js';
export { toast };
export const ready = () => { if (!stage) warm('models/malang.glb', 'models/wear.glb'); };      // 방을 열기 전에 말랑이 모형을 미리 받아 둔다

const body = document.body;
const html = (e, h) => { if (e._h !== h) e.innerHTML = e._h = h; };
let stage, play, input, hud, party = null, role = null, leave = null, info = null, running = false, key = null, mine = -1, plain = 0;        // mine: 내가 먼저 고른 답, plain: 소리가 안 나와 글로 보여 준 문제 번호
const player = () => role === 'student' || role === 'solo' || role === 'woods' || (role === 'host' && !!play.id), wild = () => role === 'woods' || role === 'woodtv';
const big = (t, s = '', c = '') => { const b = $('#big'); b.className = c; b.innerHTML = `<b>${t}</b>${s ? `<span>${s}</span>` : ''}`; void b.offsetWidth; b.classList.add('on'); };
const view = v => { body.dataset.room = v; };          // lobby, play, end

// 맵마다 다른 말
const SAY = {
  floor: { run: '이제 섬으로 뛰어요!', any: '정답이라고 생각하는 섬으로 뛰어요!', go: '뛰어!', lock: '그만!', late: '섬에는 못 갔어요', none: '섬을 못 골랐어요', keys: '방향키로 움직이고, 스페이스로 점프하고, J로 밀쳐요', wait: '과연 정답은?', bad: '아쉬워요!', win: '잘 뛰었어요!' },
  door: { run: '이제 문으로 달려요!', any: '정답이라고 생각하는 문으로 달려요!', go: '출발!', lock: '밀어!', late: '문은 못 뚫었어요', none: '문까지 못 갔어요', keys: '위쪽 방향키로 달리고, 스페이스로 점프하고, J로 밀쳐요', wait: '뚫릴랑 말랑…', bad: '철퍼덕!', win: '뻥 뚫었어요!' },
  roll: { run: '이제 답 칸으로 건너가요!', any: '정답이라고 생각하는 칸으로 건너가요!', go: '버텨!', lock: '그만!', late: '답 칸에는 못 갔어요', none: '칸을 못 골랐어요', keys: '방향키로 걸으며 버티고, 스페이스로 점프하고, J로 밀쳐요', wait: '미끄러질랑 말랑…', bad: '미끄덩!', win: '잘 버텼어요!' },
  last: { run: '', any: '', go: '버텨!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 도망치고, 스페이스로 점프하고, J로 밀쳐요', pool: '방향키로 헤엄쳐 딸기를 줍고, 스페이스로 던져요', wait: '', bad: '아쉬워요!', win: '' },
  tail: { run: '', any: '', go: '꼬리 뽑기!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 쫓아가고, 스페이스로 점프하고, J로 꼬리를 뽑아요', wait: '', bad: '아쉬워요!', win: '' },
  kart: { run: '', any: '', go: '', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 돌고, 스페이스를 꾹 눌러 드리프트하고, J로 부스터, K로 아이템을 써요', wait: '', bad: '아쉬워요!', win: '' },
  snow: { run: '', any: '', go: '눈싸움 시작!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 움직이고, K를 꾹 눌러 던지고, 스페이스로 점프하고, J로 피해요', wait: '', bad: '아쉬워요!', win: '' },
  octo: { run: '', any: '', go: '덤벼라, 대왕 문어!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 헤엄치고, 스페이스로 떠오르고, J로 박치기해요', wait: '', bad: '아쉬워요!', win: '' },
  hide: { run: '', any: '', go: '꼭꼭 숨어라!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 움직이고, J로 변신하거나 덮치고, 스페이스로 변신을 풀어요', wait: '', bad: '아쉬워요!', win: '' },
  cook: { run: '', any: '', go: '어서 오세요!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 다가가면 저절로 집고 놓아요', wait: '', bad: '아쉬워요!', win: '' },
  moon: { run: '', any: '', go: '땅따먹기 시작!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 달려 선을 긋고, 스페이스로 점프하고, J로 쌩 달려요', wait: '', bad: '아쉬워요!', win: '' },
  gulp: { run: '', any: '', go: '꿀꺽꿀꺽 커지기!', lock: '', late: '', none: '답을 못 골랐어요', keys: '방향키로 굴러다니며 먹고, J로 돌진해요', wait: '', bad: '아쉬워요!', win: '' },
}, name = p => String(p?.name || '').replace(/[<>&"]/g, ''), say = () => SAY[play.rd.map] || SAY.floor;
// 영어 듣기: 큰 화면에서 듣기로 했으면 선생님 화면이, 각자 듣기로 했으면 학생 기기가 읽는다
const reads = rd => rd.say && (rd.listen === 'me' ? player() : role === 'host' || role === 'demo'), heard = rd => `<span class="heard">${isTune(rd.say) ? '🎵 ' + mathHTML(said(rd.say)) : `“${mathHTML(rd.say)}”`}</span>`;
const read = rd => isTune(rd.say) ? Sound.notes(rd.say, () => play.rd.n === rd.n && toast(Sound.on ? '화면을 한 번 누르고 다시 듣기를 눌러 주세요' : '소리 켜기를 누르면 들을 수 있어요')) : Sound.english(rd.say, () => { if (play.rd.n !== rd.n) return; if (!reads(rd)) return toast(Sound.on ? '이 기기에는 영어 목소리가 없어요. 큰 화면 소리를 들어 주세요' : '소리 켜기를 누르면 들을 수 있어요'); plain = rd.n; ui.quiz(play.rd); });
const ui = {
  welcome(m) { if (role === 'host') seated(); mine = m.ans; plain = 0; if (m.rd.say && m.rd.answer === undefined && reads(m.rd)) read(m.rd); if (m.rd.phase === 'end') this.result(m.end); this.count(); if (m.rd.phase === 'think') this.ask(m.rd); if (m.rd.phase === 'decide' || m.rd.phase === 'lock') { play.stage.setChoices(m.rd.c); this.ask(m.rd); } },
  count() { if (wild()) return this.wood(); const n = [...play.people.values()].filter(p => !p.bot && !p.boss).length, b = play.people.size - n; html($('#inCount'), role === 'demo' ? `로봇 친구 ${b}명이 놀고 있어요` : n ? `${n}명이 들어왔어요` : '학생이 들어오면 말랑이가 나타나요'); },
  // 숲속 마을의 위쪽 알림판
  wood() { const n = play.people.size, g = play.rd.goals || [0, 0], f = stage.woods.found.size; html($('#wInfo'), `<span>지금 <b>${n}</b>명</span><span>축구 <b>${g[1]} 대 ${g[0]}</b></span>${role === 'woods' ? `<span>도토리 <b>${f}</b> / ${ACORNS}</span>` : ''}`); },
  goal(m) { this.wood(); big('골!', name(play.people.get(m.by)), 'good mini'); },
  acorn(n) { this.wood(); big(n === ACORNS ? '모두 찾았어요!' : '도토리 찾았다!', n === ACORNS ? '내일은 다른 곳에 숨어 있어요' : `${ACORNS - n}개 남았어요`, 'good mini'); },
  // 선생님이 부르면 빛을 타고 떠올라 방으로 간다
  call(m) { Closet.shut(); big('선생님이 불러요!', role === 'woods' && info?.go ? '모두 방으로 슝!' : '숲에 있던 친구들이 방으로 가요', 'good up'); Sound.play('fanfare'); $('#says').hidden = true; const go = info?.go; setTimeout(() => { if (role === 'woods' && go && info?.go === go) { body.classList.add('fly'); setTimeout(() => { go(m.room); setTimeout(() => body.classList.remove('fly'), 900); }, 420); } else if (wild()) stage.woods.calling = 0; }, 1900); },
  quiz(rd) { $('#qText').classList.toggle('has', !!rd.pic); html($('#qText'), picHTML(rd.pic) + '<span>' + mathHTML(rd.q) + (!rd.say ? '' : rd.answer !== undefined || plain === rd.n ? heard(rd) : '<button id="hear" type="button">다시 듣기</button>') + '</span>'); const i = $('#qText img.art'), w = () => $('#qText').classList.toggle('wide', !!i && i.naturalWidth > i.naturalHeight * 2.2); w(); if (i && !i.complete) i.onload = w; },
  ask(rd) { this.quiz(rd); html($('#qNo'), `${rd.n} / ${rd.total} <em>${rd.own ? mathHTML(rd.own) : UNIT_BY_ID[rd.unit].name}</em>`); $('#choices').innerHTML = rd.c.map((c, i) => `<li style="--c:${CHOICE[i]}" class="${i === 1 ? 'dk' : ''}${i === mine ? ' mine' : ''}">${rd.phase === 'think' && player() ? `<button data-i="${i}" aria-pressed="${i === mine}">${mathHTML(c)}</button>` : mathHTML(c)}</li>`).join(''); $('#choices').className = 'n' + rd.c.length; $('#why').hidden = true; this.s = null;
    $('#ask').hidden = !rd.thinkAt || rd.phase === 'reveal'; if (rd.phase === 'run') return this.left(rd); $('#ask').textContent = rd.phase === 'think' ? (player() ? '먼저 혼자 답을 골라요' : '각자 기기에서 답을 골라요') : player() && mine < 0 ? say().any : say().run; },
  left(rd) { if (rd.map === 'kart') return; if (rd.map === 'gulp') return this.table(rd, true); if (rd.map === 'moon') return this.lots(rd, true); if (rd.map === 'cook') return this.till(rd); if (rd.map === 'hide') { const k = rd.spooks || {}, n = [...play.people.keys()].filter(i => !k[i]).length, w = counting(rd, play.now()) ? Math.ceil((rd.runAt + HIDE - play.now()) / 1000) : 0; html($('#ask'), w ? `숨는 시간 <b>${w}</b>초` : `숨은 말랑이 <b>${n}</b>마리`); $('#ask').hidden = false; return; } if (rd.map === 'octo') { const k = clamp(rd.hp / rd.max); html($('#ask'), `<span class="boss"><i>대왕 문어</i><u><b style="transform:scaleX(${k.toFixed(3)})"></b></u><em aria-label="되찾은 진주 ${rd.pearl}개">${[0, 1, 2].map(i => `<s class="${i < rd.pearl ? 'on' : ''}"></s>`).join('')}</em></span>`); $('#ask').hidden = false; return; } if (rd.map === 'snow') { const [a, b] = play.war.sum; html($('#ask'), `<span class="vs"><i>${TEAMS[0]}</i><b>${a}</b><s>대</s><b>${b}</b><i>${TEAMS[1]}</i></span>`); $('#ask').hidden = false; return; } if (rd.map === 'tail') { const k = play.king, o = play.tails.get(play.id); html($('#ask'), o && player() ? `내 꼬리 <b>${worth(o.h)}</b>개` : k ? `꼬리왕 ${name(play.people.get(k))} <b>${play.top}</b>개` : '꼬리를 뽑아요'); $('#ask').hidden = false; return; } html($('#ask'), rd.solo ? `혼자 남은 <b>${rd.solo === play.id ? '나' : name(play.people.get(rd.solo))}</b>` : player() && play.me?.swim ? '친구를 맞히면 다시 올라가요!' : `남은 말랑이 <b>${rd.left}</b>마리`); $('#ask').hidden = false; },
  // 마지막 한 마리에서 누가 떨어졌을 때
  out(m) { if (m.id === play.id && m.left) big('퐁당!', '딸기를 주워서 케이크 위의 친구에게 던져요', 'bad mini'); },
  // 볼풀에서 딸기를 던지고 되살아나는 일
  lob(k, id) {
    const n = name(play.people.get(id)); if (k === 'solo') return big(id === play.id ? '나 혼자 남았어요!' : `${n} 혼자 남았어요!`, id === play.id ? '5초만 더 버티면 우승이에요' : player() && play.me?.swim ? '5초 안에 딸기를 맞혀요!' : '5초만 버티면 우승이에요', 'mini'); if (!player()) return;
    if (k === 'got') big('딸기를 주웠어요!', '던지기 단추를 눌러요', 'mini'); if (k === 'none') big('딸기가 없어요', '반짝이는 딸기까지 헤엄쳐 가요', 'mini'); if (k === 'ouch') big('철퍼덕!', `${n}의 딸기에 맞았어요`, 'bad mini'); if (k === 'hit') big('명중!', `${n}에게 맞았어요`, 'good mini'); if (k === 'back') big('다시 올라왔어요!', '황금 젤리가 잠깐 받쳐 줘요', 'good mini'); if (k === 'last') big('이제 젤리가 안 자라요!', '남은 젤리를 아껴 밟아요', 'mini');
  },
  // 케이크 위에 있는지 볼풀에 있는지에 따라 단추가 바뀐다
  dip(rd, now, me) {
    const run = rd.phase === 'run', in_ = run && !!me?.swim; if (in_ !== this.pool) { this.pool = in_; body.classList.toggle('pool', in_); if (run) this.left(rd); if (me) $('.keys').textContent = in_ ? say().pool : say().keys; $('#bDash').textContent = in_ ? '딸기 던지기' : '밀치기'; } $('#bDash').classList.toggle('hot', in_ && play.lob.has && !!play.lob.aim);
    if (run && now > rd.runAt + LAST && this.dry !== rd.runAt) { this.dry = rd.runAt; if (now < rd.runAt + LAST + 1500 && !in_ && !rd.solo) { if (player()) this.lob('last'); else big('이제 젤리가 안 자라요!', '점점 좁아져요', 'mini'); Sound.play('gong', .6); } }
  },
  // 꼬리 뺏기에서 꼬리가 오갔을 때
  tails(m) { this.left(play.rd); if (m.t === 'pull' && player()) { if (m.by === play.id) big('쏙!', `꼬리 ${m.n}개를 뽑았어요`, 'good mini'); else if (m.id === play.id) big('앗!', '꼬리를 뺏겼어요. 다시 뽑아요!', 'bad mini'); } },
  // 눈싸움에서 맞고 맞히고 구했을 때
  duel(m) {
    if (m.t === 'empty') return big('눈덩이가 없어요', '눈 더미에 올라가면 빨리 뭉쳐요', 'bad mini'); this.left(play.rd); if (!player()) return; const who = i => name(play.people.get(i));
    if (m.t === 'snowed') { if (m.id === play.id) big(m.k ? '왕눈덩이!' : '꽁꽁!', '우리 편이 다가오면 풀려나요', 'bad mini'); else if (m.by === play.id) big('명중!', `${who(m.id)}, 눈사람이 됐어요`, 'good mini'); }
    else if (m.id === play.id) big('풀려났어요!', m.by ? `${who(m.by)} 덕분이에요` : '다시 던져요!', 'good mini'); else if (m.by === play.id) big('구했어요!', `${who(m.id)}, 다시 뛰어요`, 'good mini');
  },
  // 대왕 문어에서 벌어진 일
  raid(m) {
    const rd = play.rd, who = i => name(play.people.get(i)); this.left(rd); if (m.t === 'nap') return big('고래가 도와줘요!', '문어가 어지러울 때 몸통에 박치기!', 'good mini');
    if (m.ko) return big('진주를 모두 되찾았어요!', '대왕 문어가 항복했어요', 'good'); if (m.pearl) return big('진주 하나를 되찾았어요!', `${3 - m.pearl}개 남았어요`, 'good mini');
    if (m.t === 'held') { if (m.id === play.id) big('붙잡혔어요!', '친구들이 다리를 때리면 풀려나요', 'bad mini'); else if (player()) big('친구를 구해요!', `${who(m.id)}, 붙잡은 다리에 박치기!`, 'mini'); }
    if (m.t === 'freed') { if (m.id === play.id) big('풀려났어요!', `${who(m.by)} 덕분이에요`, 'good mini'); else if (m.by === play.id) big('구했어요!', `${who(m.id)}, 다시 헤엄쳐요`, 'good mini'); }
  },
  // 꿀꺽 말랑이에서 벌어진 일
  feast(m) {
    const who = i => name(play.people.get(i)); if (m.t === 'step') return big('쑥쑥!', `이제 ${m.name}까지 먹어요`, 'good mini'); if (m.t === 'warn') return big('터질랑 말랑!', '조금만 더 먹으면 뻥 터져요', 'mini');
    if (m.t === 'burst') { if (m.id === play.id) big('뻥!', '보너스 15점! 다시 먹어 봐요', 'good'); else big('뻥!', `${who(m.id)}, 배가 터졌어요`, 'good mini'); return; }
    if (m.t !== 'chomp' || !player()) return; if (m.id === play.id) big('꿀꺽!', `${who(m.by)} 배 속이에요. 곧 튀어 나가요`, 'bad mini'); else if (m.by === play.id) big('꿀꺽!', `${who(m.id)}, 배 속에 쏙! +5점`, 'good mini');
  },
  // 분식집에서 벌어진 일
  cook(m) {
    const rd = play.rd; if (m.t === 'kits') return this.till(rd); if (m.t === 'trick') return big('도깨비의 장난!', '재료 상자가 뒤섞였어요', 'mini'); const who = m.id ? name(play.people.get(m.id)) : '', shop = SHOPS[m.k];
    if (!player()) { if (m.t === 'boil') big('부글부글!', `${shop} 솥이 넘쳤어요`, 'bad mini'); if (m.t === 'serve' && m.end === 3) big('임금님이 배불러요!', `${shop}, 냥을 듬뿍 받았어요`, 'good mini'); return; } if (!m.my) return;
    if (m.t === 'boil') big('넘쳤어요!', '빨간 국물을 밟으면 미끄러져요', 'bad mini'); if (m.t === 'burn') big('타 버렸어요!', '다 익으면 바로 꺼내요', 'bad mini'); if (m.t === 'huff') big('흥!', '손님이 기다리다 돌아갔어요', 'bad mini'); if (m.t === 'new' && m.item) big('임금 도깨비가 왔어요!', '세 가지를 모두 내면 6냥을 더 받아요', 'mini');
    if (m.t === 'serve') { if (m.end === 3) big('임금님이 배불러요!', `${who}, +${m.c}냥`, 'good mini'); else if (m.mine) big(`${FOOD[m.item]} 나왔어요!`, `+${m.c}냥${m.end === 2 ? ', 빨리 내서 덤도 받았어요' : ''}`, 'good mini'); }
  },
  // 우리 부엌이 번 냥과 부엌 순위
  till(rd) {
    const t = $('#tops'), on = rd.map === 'cook' && !!rd.kits && (rd.phase === 'run' || rd.phase === 'rest'); if (on !== !t.hidden) t.hidden = !on; if (!on) return; const l = rd.kits.map((k, i) => [i, k.c]).sort((a, b) => b[1] - a[1]), my = player() ? play.me?.kit ?? -1 : -1, at = l.findIndex(a => a[0] === my), rank = c => 1 + l.filter(a => a[1] > c).length;
    if (rd.phase === 'run') { html($('#ask'), at >= 0 ? `<span class="shop" style="--c:${KC[my]}"><i>${SHOPS[my]}</i> <b>${l[at][1]}</b>냥 <em>${rank(l[at][1])}등</em></span>` : l[0][1] ? `1등 부엌 <b>${SHOPS[l[0][0]]}</b> ${l[0][1]}냥` : '손님을 배불리 먹여요'); $('#ask').hidden = false; }
    const show = l.slice(0, 5); if (at > 4) show[4] = l[at]; html(t, show.map(([k, c]) => `<li class="${k === my ? 'me' : ''}" style="--c:${KC[k]}"><i>${rank(c)}</i><span>${SHOPS[k]}</span><b>${c}<small>냥</small></b></li>`).join(''));
  },
  // 달나라에서 벌어진 일
  moon(m) {
    const who = i => name(play.people.get(i)); if (m.t === 'got') { this.lots(play.rd, true); return m.n >= m.of * .008 ? big(`+${part({ list: { length: m.of } }, m.n)}%`, m.n >= m.of * .03 ? '우아, 넓은 땅을 차지했어요!' : '꽃밭이 넓어졌어요', 'good mini') : 0; }
    if (m.t === 'gold') return big('황금 별!', `+${m.n * 5}점`, 'good mini'); if (m.t === 'nest') return big('새 둥지!', '여기서 다시 넓혀 봐요', 'mini'); if (m.t === 'guard') return big('보호막이 막아 줬어요!', '얼른 내 땅으로 돌아가요', 'mini');
    if (m.t !== 'snip' || !player()) return; if (m.id === play.id) big('뚝!', m.by ? `${who(m.by)}, 내 선을 밟았어요` : '선이 끊겼어요', 'bad mini'); else if (m.by === play.id) big('싹둑!', `${who(m.id)}, 둥지로 날아가요 +5점`, 'good mini');
  },
  // 내 땅과 순위, 작은 달 지도
  lots(rd, now) {
    const on = rd.map === 'moon' && (rd.phase === 'run' || rd.phase === 'rest') && !!play.land, t = $('#tops'), g = $('#globe'); if (rd.map === 'moon' || this.lot) { this.lot = rd.map === 'moon'; if (on !== !t.hidden) t.hidden = !on; if ((on && player()) !== !g.hidden) g.hidden = !(on && player()); } if (!on) return; const c = performance.now(); if (!now && c - (this.tb || 0) < 250) return; this.tb = c;
    const L = play.land, l = [...play.people.keys()].map(i => [i, L.n.get(i) || 0]).sort((a, b) => b[1] - a[1]), my = player() ? l.findIndex(a => a[0] === play.id) : -1, v = n => part(L.G, n).toFixed(1), pc = n => `${v(n)}<small>%</small>`, no = n => 1 + l.findIndex(a => v(a[1]) === v(n));      // 보이는 숫자가 같으면 등수도 같다
    if (rd.phase === 'run') { html($('#ask'), my >= 0 ? `<span class="lot" style="--c:${COLORS[play.people.get(play.id)?.hue]}"><i></i>내 땅 <b>${pc(l[my][1])}</b><em>${no(l[my][1])}등</em></span>` : `달의 주인 <b>${name(play.people.get(l[0]?.[0]))}</b>`); $('#ask').hidden = false; }
    const show = l.slice(0, 5).map((a, i) => [a, i]); if (my > 4) show[4] = [l[my], my]; html(t, show.map(([[id, n], i]) => { const p = play.people.get(id); return `<li class="${id === play.id && my >= 0 ? 'me' : ''}" style="--c:${COLORS[p?.hue] || '#888'}"><i>${no(n)}</i><span>${name(p)}</span><b>${pc(n)}</b></li>`; }).join('')); if (player()) this.globe(L);
  },
  globe(L) {
    const { N, n, on, c, R } = L.G, x = $('#globe').getContext('2d'), k = 200 / N; if (this.gi?.width !== N) { this.gc = document.createElement('canvas'); this.gc.width = this.gc.height = N; this.gx = this.gc.getContext('2d'); this.gi = this.gx.createImageData(N, N); } const D = this.gi.data, pal = this.gp ??= COLORS.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
    for (let i = 0; i < n; i++) { const o = L.line[i] || L.own[i], q = on[i] ? o ? pal[play.people.get(o)?.hue] || [160, 160, 190] : [128, 132, 170] : [128, 132, 170], b = L.line[i] ? 60 : 0; D[i * 4] = q[0] + b; D[i * 4 + 1] = q[1] + b; D[i * 4 + 2] = q[2] + b; D[i * 4 + 3] = 255; } this.gx.putImageData(this.gi, 0, 0);
    x.clearRect(0, 0, 200, 200); x.save(); x.beginPath(); x.arc(100, 100, 96, 0, 7); x.clip(); x.imageSmoothingEnabled = true; const w = 96 / R * N / 2 * 2; x.drawImage(this.gc, 100 - w / 2, 100 - w / 2, w, w); x.restore(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.beginPath(); x.arc(100, 100, 96, 0, 7); x.stroke();
    const dot = (a, r, s) => { x.beginPath(); x.arc(100 + a.x / R * 96, 100 + a.z / R * 96, r, 0, 7); x.fillStyle = COLORS[a.hue]; x.fill(); x.lineWidth = s; x.strokeStyle = r > 6 ? '#fff' : '#1a2050'; x.stroke(); }; for (const a of stage.av.map.values()) if (!a.me && !a.gone) dot(a, 5, 2.5); const a = stage.av.map.get(play.id); if (a) { dot(a, 9, 5); x.lineWidth = 2.5; x.strokeStyle = '#1a2050'; x.beginPath(); x.arc(100 + a.x / R * 96, 100 + a.z / R * 96, 12, 0, 7); x.stroke(); }
  },
  // 내 몸무게와 다음 먹이, 몸무게 순위
  table(rd, now) {
    if (rd.map === 'cook') return this.till(rd); if (rd.map === 'moon' || this.lot) this.lots(rd, now); if (rd.map === 'moon') return; const on = rd.map === 'gulp' && (rd.phase === 'run' || rd.phase === 'rest'), t = $('#tops'); if (on !== !t.hidden) t.hidden = !on; if (!on) return; const c = performance.now(); if (!now && c - (this.tb || 0) < 200) return; this.tb = c; const rest = rd.phase === 'rest' && rd.live, l = [...stage.av.map.values()].map(a => rest?.[a.id] ? [a.id, rest[a.id][2], rest[a.id][4]] : [a.id, kOf(a.w || 0), 0]).sort((a, b) => b[2] - a[2] || b[1] - a[1]), my = player() ? l.findIndex(a => a[0] === play.id) : -1, kgs = k => { const [v, u] = kgText(k); return `${v}<small>${u}</small>`; };
    if (rd.phase === 'run') { if (my >= 0) { const k = l[my][1], i = STEPS.findIndex(([n]) => k < n), a = i > 0 ? STEPS[i - 1][0] : 1, b = STEPS[i]?.[0] ?? kOf(POP), f = clamp((k - (i < 0 ? STEPS.at(-1)[0] : a)) / (b - (i < 0 ? STEPS.at(-1)[0] : a))); html($('#ask'), `<span class="fat"><i>${kgs(k)}</i><u><b></b></u><em class="${i < 0 ? 'full' : ''}">${i < 0 ? '터질랑 말랑' : '다음 ' + STEPS[i][1]}</em></span>`); $('#ask b').style.transform = `scaleX(${f.toFixed(3)})`; } else html($('#ask'), l[0]?.[1] > 1 ? `가장 큰 말랑이 <b>${name(play.people.get(l[0][0]))}</b>` : '무엇이든 꿀꺽!'); $('#ask').hidden = false; }
    const show = l.slice(0, 5).map((a, i) => [a, i]); if (my > 4) show[4] = [l[my], my]; html(t, show.map(([[id, k], i]) => { const p = play.people.get(id); return `<li class="${id === play.id && my >= 0 ? 'me' : ''}" style="--c:${COLORS[p?.hue] || '#888'}"><i>${i + 1}</i><span>${name(p)}</span><b>${kgs(k)}</b></li>`; }).join(''));
  },
  // 유령 저택에서 벌어진 일
  spook(m) {
    const rd = play.rd, who = i => name(play.people.get(i)), n = NAMES[m.k], ro = n && ((n.charCodeAt(n.length - 1) - 44032) % 28 && (n.charCodeAt(n.length - 1) - 44032) % 28 !== 8 ? '으로' : '로');
    if (m.t === 'no') return big(m.left > 0 ? '물건 옆으로 가요' : '변신을 다 썼어요', m.left > 0 ? '가까이 있는 물건으로 변신해요' : '이제 꼭꼭 숨어 있어요', 'bad mini'); this.left(rd); if (!player()) { if (m.t === 'nab' && !m.left) big('모두 찾았어요!', '', 'good mini'); return; }
    if (m.t === 'morph') return m.k < 0 ? 0 : big(`${n}${ro} 변신!`, m.magic ? '마법으로 저절로 바뀌었어요' : m.left ? `${m.left}번 더 변신할 수 있어요` : '마지막 변신이에요. 가만히 숨어요', 'good mini');
    if (m.t === 'candy') return m.id === play.id ? big('사탕!', '+4점', 'good mini') : 0;
    if (m.id === play.id) big('들켰어요!', '꼬마 유령이 되어 같이 찾아요', 'bad mini'); else if (m.by === play.id) big('찾았다!', `${who(m.id)}, 꼬마 유령이 됐어요`, 'good mini'); else if (!m.left) big('모두 찾았어요!', '', 'good mini'); else if (m.left === 1 && !play.me?.spook) big('마지막 말랑이!', '끝까지 숨어 봐요', 'good mini');
  },
  // 저택에서 단추 글, 눈 감기, 두근거림을 그때그때 맞춘다
  haunt(now, rd, me) {
    const run = rd.map === 'hide' && rd.phase === 'run', s = run && player() && me ? me.spook ? 'g' : 'm' : '', cnt = run && counting(rd, now), w = cnt ? Math.ceil((rd.runAt + HIDE - now) / 1000) : 0; if (body.dataset.spook !== s) body.dataset.spook = s;
    const eye = cnt && s === 'g' && me.spook === 1; if (eye !== this.eye) { this.eye = eye; $('#blind').classList.toggle('on', eye); } if (w !== this.sec) { const was = this.sec; this.sec = w; if (run) { this.left(rd); if (w) { $('#blind b').textContent = w; if (w <= 5) Sound.play('tick', .7); } else if (was) { Sound.play('gong'); if (s) big(s === 'g' ? '이제 찾아요!' : '유령이 와요!', s === 'g' ? '수상한 물건을 덮쳐 봐요' : '가만히 있으면 물건처럼 보여요', 'mini'); else big('유령이 찾으러 가요!', '', 'mini'); } } }
    const f = run || ((rd.map === 'gulp' || rd.map === 'moon') && rd.phase === 'run') ? Math.round((play.fear || 0) * 20) / 20 : 0; if (f !== this.dread) { this.dread = f; $('#dread').style.opacity = f; } if (rd.map !== 'hide') return;
    const t = s === 'g' ? '덮치기' : play.near ? `변신하기<small>${NAMES[play.near.k]}</small>` : `변신하기<small>${run ? play.left + '번' : ''}</small>`; if (t !== this.bt) { this.bt = t; html($('#bDash'), t); } $('#bDash').classList.toggle('hot', !!play.near || (s === 'g' && !cnt)); $('#bJump').classList.toggle('no', run && !(me?.form >= 0));
  },
  // 카트에서 벌어진 일
  race(k, n, rank, ms) {
    n = name({ name: n }); if (k === 'goal') big(`${rank}등으로 골인!`, `${sec(ms)}초`, `mini goal${rank <= 3 ? ' good' : ''}`); if (k === 'first') big(player() ? '1등이 골인!' : `1등 ${n}!`, player() ? '10초 안에 들어와요' : `${sec(ms)}초`, player() ? 'mini' : 'good up'); if (k === 'near') big('결승선이 보여요!', '아껴 둔 부스터를 써요', 'mini');
    if (k === 'watch') big('물풍선!', `${n}, 방패로 막거나 버텨요`, 'bad mini'); if (k === 'hit') big('명중!', `${n}에게 맞았어요`, 'good mini'); if (k === 'spin') big('빙글빙글!', '', 'bad mini'); if (k === 'wind') big('바람 타기!', '', 'good mini');
  },
  pick(i) { const rd = play.rd; if (rd.phase !== 'think' || !player() || i >= rd.c.length) return; mine = i; Sound.play('tap'); play.net.send({ t: 'ans', i }); [...$('#choices').children].forEach((e, k) => { e.classList.toggle('mine', k === i); e.firstElementChild?.setAttribute('aria-pressed', k === i); }); $('#ask').textContent = '골랐어요! 시간 안에는 바꿀 수 있어요'; },
  rd(rd, fresh) {
    $('#hold').textContent = rd.hold ? '이어서 하기' : '잠깐 멈추기'; body.dataset.map = rd.map || 'floor'; if (!fresh) return; body.dataset.phase = rd.phase; if (rd.phase === 'intro' && (role === 'host' || role === 'solo')) dispatchEvent(new Event('malang-play')); if (!['lobby', 'end'].includes(rd.phase)) Closet.shut(); if (rd.map === 'woods') { party = null; view('woods'); $('#wName').textContent = rd.name || '우리 반'; return this.wood(); } if (rd.phase === 'think' || (rd.phase === 'decide' && !rd.thinkAt)) { plain = 0; if (reads(rd)) read(rd); } else Sound.hush();
    if (rd.phase === 'lobby') { party = null; if (player()) $('#score').textContent = '0점'; view('lobby'); return; }
    if (rd.phase === 'end') return this.result(play.end);
    if (body.dataset.room === 'end') { party = null; play.restore(); stage.cut = true; $('#score').textContent = '0점'; } view('play');
    $('.keys').textContent = say().keys; if (rd.phase === 'intro') { mine = -1; $('#choices').innerHTML = ''; html($('#qNo'), `${rd.n} / ${rd.total}`); const g = gimmickOf(rd); big(rd.n === 1 ? '시작!' : g.name, g.tip); }
    if (rd.phase === 'think') { this.ask(rd); $('#big').className = ''; }
    if (rd.phase === 'decide') { this.ask(rd); $('#big').className = ''; if (rd.thinkAt || rd.map !== 'floor') big(say().go); }
    if (rd.phase === 'run') { const r = rd.res?.[play.id]; this.ask(rd); if (rd.map === 'snow') { const t = play.me?.team; body.dataset.team = t ?? ''; big(t === undefined || !player() ? say().go : `나는 ${TEAMS[t]}!`, !r ? '' : r[0] === rd.answer ? '눈덩이를 8개까지 들어요' : '눈덩이를 4개까지 들어요', t === undefined || !player() ? '' : 'team' + t); } else if (rd.map === 'hide') { const g = rd.spooks?.[play.id]; if (!player()) big('꼭꼭 숨어라!', '유령이 숫자를 세는 동안 숨어요'); else if (g) big('나는 유령!', '숫자를 다 세면 등불로 찾아요', 'mini'); else big('꼭꼭 숨어라!', r?.[0] === rd.answer ? '변신을 4번까지 할 수 있어요' : '변신을 2번까지 할 수 있어요', 'mini'); } else if (rd.map !== 'kart') big(rd.map === 'cook' && play.me?.kit >= 0 && player() ? `우리는 ${SHOPS[play.me.kit]}!` : say().go, rd.map === 'cook' ? (!r ? '재료를 날라 손님에게 내요' : r[0] === rd.answer ? '황금 모자! 발도 손도 빨라졌어요' : '재료에 다가가면 저절로 집어요') : rd.map === 'moon' ? (!r ? '달을 우리 색으로 물들여요' : r[0] === rd.answer ? '더 빨라졌어요. 보호막도 하나 받았어요' : '내 땅에서 나가 한 바퀴 돌아와요') : rd.map === 'gulp' ? (!r ? '작은 것부터 먹고 점점 커져요' : r[0] === rd.answer ? '맞혔으니 조금 더 큰 몸으로 시작해요' : '사과와 도넛부터 먹어 봐요') : rd.map === 'octo' ? (!r ? '내려친 다리에 박치기해요' : r[0] === rd.answer ? '황금 조가비를 써서 두 배로 세요' : '내려친 다리에 박치기해요') : !r ? '' : rd.map === 'tail' ? (r[0] === rd.answer ? '꼬리 2개로 시작해요. 더 빨라졌어요!' : '꼬리 1개로 시작해요. 친구 꼬리를 뽑아요!') : r[0] === rd.answer ? '새 젤리가 한 번 받쳐 주고, 딸기도 커져요' : '발밑이 빨리 녹아요. 계속 움직여요', rd.map === 'cook' ? 'mini' : ''); }
    if (rd.phase === 'rest') { const r = rd.live?.[play.id], n = rd.win?.length || 0, one = n === 1 && rd.from > 1; $('#ask').hidden = true; if (r) $('#score').textContent = r[1] + '점';
      if (rd.map === 'kart') { const w = n && rd.live?.[rd.win[0]]; if (r) big(r[2] === 1 ? '1등!' : `${r[2]}등!`, `${r[3] ? sec(r[3]) + '초, ' : ''}+${r[0]}점`, r[2] <= 3 ? 'good up' : 'up'); else big('경주 끝!', n ? `1등 ${name(play.people.get(rd.win[0]))}${w?.[3] ? ` ${sec(w[3])}초` : ''}` : '', 'good up'); return; }
      if (rd.map === 'cook') { const k = play.me?.kit, w = rd.rank.map((v, i) => v === 1 ? i : -1).filter(i => i >= 0), m = rd.mvp && play.people.get(rd.mvp); if (r) big(r[4] === 1 ? '우리가 1등!' : `우리는 ${r[4]}등!`, `${SHOPS[k] || ''} ${r[3]}냥, 내가 한 일 ${r[2]}번, +${r[0]}점`, r[4] === 1 ? 'good up' : 'up'); else big(w.length > 2 ? '모두 잘했어요!' : `1등 ${w.map(i => SHOPS[i]).join(', ')}!`, `${rd.kits[w[0]].c}냥${m ? `, 가장 부지런한 말랑이 ${name(m)}` : ''}`, 'good up'); return; }
      if (rd.map === 'moon') { const m = play.people.get(rd.win[0]), h = m && rd.live[m.id]; if (r) big(r[5] === 1 ? '달의 주인!' : `내 땅 ${r[2]}%, ${r[5]}등!`, `${r[3] ? `선 끊기 ${r[3]}번, ` : ''}${r[4] ? `황금 별 ${r[4]}개, ` : ''}+${r[0]}점`, r[5] <= 3 ? 'good up' : 'up'); else big('달의 주인!', m ? `${name(m)}, 달의 ${h[2]}%` : '', 'good up'); return; }
      if (rd.map === 'gulp') { const m = play.people.get(rd.win[0]), h = m && rd.live[m.id], kg = k => kgText(k).join(''); if (r) big(rd.win[0] === play.id ? '가장 큰 말랑이!' : r[4] ? `뻥! ${r[4]}번 터졌어요` : `${kg(r[2])}까지 컸어요!`, `${rd.win[0] === play.id ? kg(r[2]) + ', ' : ''}${r[3] ? `친구 ${r[3]}마리 꿀꺽, ` : ''}+${r[0]}점`, 'good up'); else big('가장 큰 말랑이!', m ? `${name(m)}, ${h[4] ? `${h[4]}번 뻥 터졌어요` : kg(h[2])}` : '', 'good up'); return; }
      if (rd.map === 'hide') { const n = rd.stay, m = rd.mvp && play.people.get(rd.mvp), t = n ? `${n}마리가 끝까지 숨었어요!` : '유령이 모두 찾았어요!', first = rd.spooks?.[play.id] === 1; big(!r ? t : r[5] ? '끝까지 숨었어요!' : first ? (r[3] ? `${r[3]}마리 찾았어요!` : '꼭꼭 숨었네요!') : `${r[2]}초 숨었어요`, !r ? (m ? `찾기왕 ${name(m)}, ${rd.live[rd.mvp][3]}마리` : '') : `${!first && r[3] ? `친구 ${r[3]}마리 찾기, ` : ''}${r[4] ? `사탕 ${r[4]}개, ` : ''}+${r[0]}점`, r && !r[5] && !r[3] ? 'up' : 'good up'); return; }
      if (rd.map === 'octo') { const k = rd.pearl, m = rd.mvp && play.people.get(rd.mvp), t = k === 3 ? '대왕 문어를 이겼어요!' : k ? `진주 ${k}개를 되찾았어요!` : '문어가 도망갔어요'; big(t, r ? `때린 힘 ${r[2]}, 구하기 ${r[3]}번, +${r[0]}점` : m ? `가장 용감한 말랑이 ${name(m)}, 모은 진주 ${rd.hoard}개` : '', k ? 'good up' : 'up'); return; }
      if (rd.map === 'snow') { const t = rd.side, won = t < 0 ? '비겼어요!' : `${TEAMS[t]}이 이겼어요!`, m = rd.mvp && play.people.get(rd.mvp); if (r) big(t < 0 ? won : rd.win.includes(play.id) ? '우리 편이 이겼어요!' : won, `맞히기 ${r[2]}번, 구하기 ${r[3]}번, +${r[0]}점`, t < 0 || rd.win.includes(play.id) ? 'good up' : 'up'); else big(won, m ? `눈싸움 왕 ${name(m)}, ${rd.live[rd.mvp][2]}번 맞혔어요` : '', 'good up'); return; }
      if (rd.map === 'tail') { if (r) big(rd.win.includes(play.id) ? '꼬리왕!' : r[2] ? `꼬리 ${r[2]}개!` : '꼬리가 없어요', r[0] ? `+${r[0]}점` : '다음에는 꼭 뽑아 봐요', r[0] ? 'good up' : 'up'); else big(n === 1 ? '꼬리왕!' : n ? `꼬리왕이 ${n}마리예요!` : '모두 꼬리가 없어요', n ? `${n === 1 ? name(play.people.get(rd.win[0])) + ', ' : ''}꼬리 ${rd.top}개` : '', 'good up'); return; }
      if (!r) big(one ? '마지막 한 마리!' : n ? `${n}마리가 끝까지 버텼어요!` : '모두 퐁당!', one ? name(play.people.get(rd.win[0])) : '', 'good'); else { const h = r[3] ? `딸기 ${r[3]}번 명중, ` : ''; if (rd.win.includes(play.id)) big(one ? '마지막 한 마리!' : '끝까지 버텼어요!', `${h}+${r[0]}점`, 'good'); else big(`${r[2]}초 버텼어요`, r[0] ? `${h}+${r[0]}점` : '다음에는 더 오래 버텨 봐요'); } }
    if (rd.phase === 'lock') big(say().lock, say().wait);
    $('#next').textContent = rd.map === 'last' ? '버티기 시작하기' : rd.map === 'tail' ? '꼬리 뺏기 시작하기' : rd.map === 'kart' ? '경주 시작하기' : rd.map === 'snow' ? '눈싸움 시작하기' : rd.map === 'octo' ? '문어 만나러 가기' : rd.map === 'hide' ? '숨바꼭질 시작하기' : rd.map === 'moon' ? '땅따먹기 시작하기' : rd.map === 'gulp' ? '꿀꺽 시작하기' : rd.map === 'cook' ? '가게 문 열기' : '다음 문제로 가기'; $('#bDash').textContent = rd.map === 'tail' ? '뽑기' : rd.map === 'snow' ? '피하기' : rd.map === 'octo' ? '박치기' : rd.map === 'moon' && rd.phase === 'run' ? '쌩 달리기' : rd.map === 'gulp' && rd.phase === 'run' ? '돌진하기' : rd.map === 'cook' && rd.phase === 'run' ? '달려가기' : '밀치기'; $('#bJump').textContent = rd.map === 'octo' ? '떠오르기' : rd.map === 'hide' && rd.phase === 'run' ? '변신 풀기' : '점프하기'; this.bt = ''; $('#bJump').classList.remove('no'); this.haunt(play.now(), rd, play.me); this.table(rd, true); this.hand(rd); if (rd.phase === 'reveal') { $('#big').className = ''; if (isArena(rd.map)) { this.ask(rd); $('#ask').hidden = false; $('#ask').textContent = '과연 정답은?'; } }
  },
  judged(rd, r) {
    this.quiz(rd); [...$('#choices').children].forEach((e, i) => { e.classList.add(i === rd.answer ? 'good' : 'bad'); if (role !== 'student') e.insertAdjacentHTML('beforeend', `<em>${rd.count.by[i]}명</em>`); }); $('#ask').hidden = true; $('#why').hidden = false; html($('#why'), mathHTML(rd.why)); const ok = r && r[0] === rd.answer;
    if (!r) return big(`${rd.count.ok}명이 맞혔어요!`, '', 'good');
    if (isArena(rd.map)) { if (ok) big(r[3] > 1 ? `${r[3]}번 연속 정답!` : '정답!', `+${r[1]}점, ${rd.map === 'kart' ? '부스터 세 칸! 게이지도 빨리 차요' : rd.map === 'tail' ? '꼬리도 하나 더 받아요' : rd.map === 'snow' ? '눈덩이도 더 많이 들어요' : rd.map === 'octo' ? '박치기 힘이 두 배예요' : rd.map === 'hide' ? '변신을 두 번 더 해요' : rd.map === 'moon' ? '빨라지고 보호막도 받아요' : rd.map === 'gulp' ? '더 큰 몸으로 시작해요' : rd.map === 'cook' ? '황금 모자를 써요' : '새 젤리도 얻었어요'}`, 'good'); else big(r[0] < 0 ? say().none : say().bad, `${rd.count.ok}명이 맞혔어요`, 'bad'); $('#score').textContent = r[2] + '점'; return; }
    if (rd.thinkAt && !ok && r[6] === rd.answer) { big('답은 맞았어요!', r[1] ? `${say().late.replace('어요', '지만')} +${r[1]}점` : say().late, 'good'); $('#score').textContent = r[2] + '점'; return; }
    if (rd.thinkAt && ok && r[6] !== rd.answer) { big(say().win, `먼저 고른 답은 아쉬웠어요 +${r[1]}점`, 'good'); $('#score').textContent = r[2] + '점'; return; }
    if (ok) big(r[3] > 1 ? `${r[3]}번 연속 정답!` : '정답!', `+${r[1]}점`, 'good'); else big(r[0] === -1 ? say().none : say().bad, `${rd.count.ok}명이 맞혔어요`, 'bad'); $('#score').textContent = r[2] + '점';
  },
  hand(rd) { const on = rd.map === 'snow'; $('#bBall').firstChild.data = on ? '던지기 ' : '얼음 공 '; if (on) { $('#bBall').hidden = rd.phase !== 'run' || !player(); $('#ammo').textContent = Math.floor(play.war.ammo); } else if (!play.ammo) $('#bBall').hidden = true; },
  item(it, n) { $('#bBall').hidden = !n; $('#ammo').textContent = n; if (it) toast({ giant: '왕말랑이로 변신! 아무도 못 밀어요', fast: '번개처럼 빨라졌어요!', ball: '얼음 공 세 개를 얻었어요!' }[it]); },
  tick(now, rd, me) { if (rd.map === 'last' || this.pool) this.dip(rd, now, player() ? me : null); if (rd.map === 'kart') hud.tick(now, rd, player() ? me : null); if (rd.map === 'hide' || rd.map === 'gulp' || rd.map === 'moon' || this.dread || this.eye) this.haunt(now, rd, me); if (rd.map === 'moon' || this.lot) { this.lots(rd); if (rd.map === 'moon') $('#bDash').classList.toggle('hot', rd.phase === 'run' && !!me && !(me.dashCd > 0) && !me.fly); } if (rd.map === 'gulp') { this.table(rd); $('#bDash').classList.toggle('hot', rd.phase === 'run' && !!me && !(me.dashCd > 0) && !me.fly); } const wet = rd.map === 'octo' && rd.phase === 'run' && player() && me?.ink > 0; if (wet !== this.wet) { this.wet = wet; $('#inky').classList.toggle('on', !!wet); } if (rd.map === 'octo') $('#bDash').classList.toggle('hot', !!play.aimed && !me?.held); if (rd.phase === 'run' && rd.map === 'snow' && me) { const n = Math.floor(play.war.ammo); if (n !== this.am) { this.am = n; $('#ammo').textContent = n; $('#bBall').classList.toggle('no', n < 1); } } if (rd.phase === 'run') { const race = rd.map === 'kart', k = clamp(race ? hud.left ?? 1 : (rd.runEnd - now) / (rd.runEnd - rd.runAt)); $('#bar').style.transform = `scaleX(${k})`; $('#bar').classList.toggle('hurry', race ? !!hud.hurry : k < .25); return; } const th = rd.phase === 'think'; if (th || rd.phase === 'decide') { const bar = $('#bar'), k = Math.min(1, Math.max(0, th ? (rd.thinkEnd - now) / (this.len ??= rd.thinkEnd - rd.thinkAt) : (rd.lockAt - now) / (rd.lockAt - rd.decideAt))); bar.style.transform = `scaleX(${k})`; bar.classList.toggle('hurry', k < .25); const s = me && !th ? me.side : -1; if (!th) this.len = undefined; if (s !== this.s) { this.s = s; [...$('#choices').children].forEach((e, i) => e.classList.toggle('me', i === s)); } } else this.s = null; },
  result(end) {
    if (!end || !end.rank.length) return play.net.send({ t: 'lobby' }); const i = play.id ? end.rank.findIndex(p => p.id === play.id) : -1, me = end.rank[i], l = [...end.rank.slice(0, 5).map((p, k) => [p, k + 1]), ...(i > 4 ? [[me, i + 1]] : [])];
    $('#rTitle').textContent = !me ? '모두 잘 뛰었어요!' : i < 5 ? `${i + 1}등이에요!` : '끝까지 뛰었어요!'; $('#rSub').textContent = me && !me.correct && role !== 'host' ? '다음 판에는 더 잘할 수 있어요' : me ? `${end.total}문제 가운데 ${me.correct}개를 ${end.first ? '혼자 힘으로 ' : ''}맞혔어요${role === 'host' && end.acc !== null ? `. 우리 반 정답률은 ${end.acc}%예요` : ''}` : end.acc === null ? `${end.total}문제를 함께 풀었어요` : `우리 반 정답률은 ${end.acc}%예요`;
    $('#rank').innerHTML = l.map(([p, n]) => `<li class="${me && p.id === play.id ? 'me' : ''}"><i>${n}</i><b></b><span>${p.score}점</span></li>`).join(''); [...$('#rank').querySelectorAll('b')].forEach((e, k) => e.textContent = l[k][0].name);
    const hard = role === 'student' ? [] : end.hist.map(h => ({ ...h, r: h.n ? h.ok / h.n : h.okAll / Math.max(1, h.nAll) })).filter(h => h.r < .7).sort((a, b) => a.r - b.r).slice(0, 3); $('#hard').hidden = !hard.length; html($('#hard'), hard.length ? '<h3>다시 보면 좋은 문제</h3>' + hard.map(h => `<p><span>${picHTML(h.pic)}${mathHTML(h.q)}${h.say ? heard(h) : ''}</span><b>${mathHTML(h.c[h.a])}</b><small>${h.r ? `${Math.round(h.r * 100)}%만 맞혔어요` : '아무도 못 맞혔어요'}</small></p>`).join('') : '');
    { const n = me?.jelly || 0; $('#rJelly').hidden = !n; $('#rJelly span').textContent = `젤리 ${n}개를 받았어요!`; if (n && !key) Closet.earn(end.gid, n); }
    $('#retry').hidden = role !== 'host' || !end.hist.some(h => h.n && h.ok < h.n); $('#toReport').hidden = !info?.cls;
    party = { phase: 'lobby', n2: 2 }; view('end'); stage.cut = false; const av = stage.av; av.clear(); end.rank.slice(0, 7).forEach((p, k) => { const a = av.add({ ...p, x: k ? (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 1.9 : 0, y: 0, z: k ? 1 : 2.2, r: 0 }, p.id === play.id); a.local = true; a.f = 0; }); play.leader = end.rank[0].id;
  },
  people() { this.count(); if (role === 'host') woodsN(); },
  msg(m) { if (m.t === 'ans' && play.rd.phase === 'think' && (role === 'host' || !player())) $('#ask').textContent = `${m.of}명 가운데 ${m.n}명이 골랐어요`; if (m.t === 'nopack') { toast(m.none ? '틀린 문제를 모두 다시 맞혔어요!' : m.slow ? '너무 자주 눌렀어요. 1분 뒤에 다시 해 주세요' : '문제를 불러오지 못했어요. 인터넷을 확인하고 다시 눌러 주세요'); if (play.rd.phase === 'lobby' || m.none) return exit(); } if (m.t === 'moved') { Again.leave(); toast('다른 기기에서 들어와서 여기는 닫았어요'); exit(); } if (m.t === 'stranger') { toast('우리 반에 등록한 뒤에 들어올 수 있어요'); exit(); } if (m.t === 'jelly') { if (!key) Closet.earn(m.gid, m.n); toast(`여기까지 젤리 ${m.n}개를 받았어요`); } if (m.t === 'full') { toast('방이 가득 찼어요'); exit(); } if (m.t === 'kicked') { Again.forget(); toast('선생님이 방에서 내보냈어요'); exit(); } },
};

async function boot() {
  if (stage) return; stage = await Stage.create($('#gl'), undefined, Again.lite()); $('#gl').addEventListener('webglcontextlost', () => { if (running && !Again.reopen()) sheet('<h2>기기가 힘들어해요</h2><p>쓰지 않는 앱이나 탭을 닫고 다시 들어와 주세요. 그래도 안 되면 다른 기기로 해 볼 수 있어요.</p><div class="row"><button class="btn s" id="reOpen">다시 들어가기</button></div>'), $('#reOpen').onclick = () => location.reload(); }); input = new Input(body); play = new Play(stage, input, Sound, ui); hud = new Hud(play, big);
  $('#snd').onclick = () => { Sound.unlock(); Sound.toggle(); $('#snd').textContent = Sound.label(); }; Sound.fetch('sfx.json').catch(() => {}); Sound.fetch('sfx').catch(() => {});
  $('#exit').onclick = () => (player() && role !== 'host') || wild() || play.rd.phase === 'lobby' ? shut() : play.net.send({ t: 'lobby' }); $('#toHome').onclick = shut; $('#choices').onclick = e => { const b = e.target.closest('button'); if (b) ui.pick(+b.dataset.i); };
  $('#qText').onclick = e => { if (e.target.id === 'hear') read(play.rd); }; for (const e of ['click', 'touchend']) addEventListener(e, () => Sound.prime(), { once: true });
  $('#other').onclick = () => location.hash = 'quiz'; $('#toReport').onclick = () => location.hash = 'our-' + info.cls.id; $('#retry').onclick = () => { const l = hardOnes(play.end.hist, 20), types = typesOf(l); go({ types, count: types.length > 5 ? 10 : 5 }); };
  $('#start').onclick = $('#again').onclick = () => { Sound.unlock(); if (role === 'host' && !play.people.size) return empty(); play.net.send({ t: 'start' }); }; $('#seat').onclick = $('#seatL').onclick = e => { e.target.blur(); sit(!play.id); }; $('#hold').onclick = () => play.net.send({ t: 'hold' }); $('#next').onclick = () => play.net.send({ t: 'next' });
  $('#says').innerHTML = EMOTE_TEXT.map((s, i) => `<button type="button" data-e="${i}">${s}</button>`).join(''); $('#bSay').onclick = () => { $('#says').hidden = !$('#says').hidden; }; $('#says').onclick = e => { const i = e.target.dataset.e; if (i !== undefined) { play.net?.send({ t: 'emote', e: +i }); $('#says').hidden = true; } };
  $('#callAll').onclick = e => hold(e.target, async () => { try { const { n } = await api(`classes/${info.cls.id}/call`, 'POST'); toast(n ? `숲에서 놀던 ${n}명을 불렀어요` : '지금은 숲에 아무도 없어요'); } catch (x) { toast(x.message === 'login' ? '다시 로그인한 뒤에 부를 수 있어요' : '부르지 못했어요. 잠시 뒤에 다시 눌러 주세요'); } woodsN(true); });
  $('#bDress').onclick = $('#dressE').onclick = () => dress();
  $('#awayGo').onclick = () => { away(true); $('#away').hidden = false; play.net?.again?.(); }; $('#awayNo').onclick = exit;
  $('#lateQr').onclick = () => { sheet(`<h2>중간에 들어와도 돼요</h2><div class="bigqr late">${qrSvg(info.url, '방에 들어오는 QR 코드')}<div><p class="lateCode">${info.cls ? '우리 반 코드' : '방 코드'}<b>${info.cls?.code || info.code}</b></p><p>튕긴 친구는 같은 기기로 이 QR을 찍으면 하던 점수로 이어서 해요.</p></div></div><div class="row"><button class="btn s" data-x>닫기</button></div>`); };
  $('#shutW').onclick = shutWoods; $('#invite').onclick = () => share(info.cls ? `${info.cls.name}, 풀랑말랑 방이 열렸어요! 지금 들어와요` : '풀랑말랑 방이 열렸어요! 지금 같이 해요', info.url); $('#copy').onclick = () => copy(info.url, '들어오는 주소를 복사했어요');
  await document.fonts.load('40px Jalnan', '12').catch(() => {}); stage.av.redraw();
  // (글자를 '12' 로 부르는 까닭: 한글로 부르면 두 조각을 다 받는다. css/fonts.css) 이름에 드문 글자가 있으면 글꼴 조각이 나중에 온다. 그때 이름표와 숲 간판을 다시 그린다
  document.fonts.addEventListener?.('loadingdone', () => { stage.av.redraw(); if (stage.woods) stage.woods.name = ''; });
  let last = performance.now(); const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.1, (t - last) / 1000); last = t; if (!running) return; const v = body.dataset.room; if (Closet.on()) return Closet.frame(dt); if (v === 'end') stage.frame(dt, Date.now(), { rd: party, view: 'party', leader: play.leader }); else play.frame(dt, v === 'lobby' && role === 'host' ? 'lobby' : player() ? 'me' : v === 'lobby' ? 'lobby' : 'tv'); }; requestAnimationFrame(loop); window.__t = { stage, play, ui };
}
// 옷장을 연다. 우리 반 학생(key)이 바꾼 것은 서버가 저장해 두었으니, 방에는 바뀌었다고만 알린다
function dress(done) {
  input.on = false; const net = play.net; const p = play.people.get(play.id); Closet.open(stage, Sound, { key, look: p && { kind: p.kind, hue: p.hue }, tell: l => { if (l && net) { net.send({ t: 'look', ...l }); if (net.hello) Object.assign(net.hello, l); } else net?.send({ t: 'look' }); }, done: done || (() => { input.on = player(); stage.cut = true; }) });
}
// 대기실에서, 숲에 몇 명이 있는지 물어본다. 학생이 들어올 때마다 다시 묻되 5초에 한 번을 넘지 않는다
// 선생님이 숲 안에서 숲을 닫는다. 닫히면 서버가 모두를 내보내고, state('closed') 로 이 화면도 나온다
function shutWoods() { sheet('<h2>숲을 닫을까요?</h2><p>숲에서 놀던 학생도 모두 나오게 돼요. 언제든 다시 열 수 있어요.</p><div class="row"><button class="btn s" id="shutGo">숲 닫기</button><button class="btn w s" data-x>더 놀기</button></div>'); $('#shutGo').onclick = e => hold(e.target, async () => { info.shut = true; try { await api(`classes/${info.wood}/woods`, 'POST', { min: 0 }); } catch { if (info) info.shut = false; toast('숲을 닫지 못했어요. 잠시 뒤에 다시 눌러 주세요'); } $('#dlg').close(); }); }
let askedAt = 0; async function woodsN(now) { const id = info?.cls?.id; if (!id || play.rd.phase !== 'lobby' || (!now && Date.now() - askedAt < 5000)) return; askedAt = Date.now(); let r = null; try { r = await api(`classes/${id}/woods`); } catch {} if (info?.cls?.id !== id || !r) return; $('#callAll').hidden = !r.until; $('#callAll').textContent = r.n ? `우리 반 부르기 (숲에 ${r.n}명)` : '우리 반 부르기'; }
function begin(r, back, k = null) { Closet.shut(); key = k; Sound.as(r === 'woods' || r === 'closet' ? 'student' : r); body.classList.remove('fly'); $('#says').hidden = $('#callAll').hidden = $('#shutW').hidden = true; $('#exit').textContent = r === 'woods' || r === 'woodtv' ? '숲에서 나가기' : '그만하기'; Sound.unlock(); $('#snd').textContent = Sound.label(); play.close(); party = null; info = null; body.classList.remove('live'); role = r; leave = back; running = true; body.dataset.role = r; body.dataset.phase = 'lobby'; stage.cut = true; input.on = player(); $('#score').textContent = r === 'student' || r === 'solo' ? '0점' : ''; ui.item(null, 0); $('#qText').innerHTML = ''; view(wild() ? 'woods' : 'lobby'); if (wild()) body.dataset.map = 'woods'; }
let slept = false;      // 결과 화면을 보는 동안 방이 잠들었다(state)
export function exit() { if (!leave) return; const f = leave; leave = null; slept = false; Closet.shut(); running = false; clearTimeout(awayT); $('#away').hidden = true; if (role === 'student') Again.leave(); Sound.hush(); Sound.scene(null); info = null; body.classList.remove('live'); input.on = false; play.close(); f(); }
const shut = () => { if (role === 'host') { play.net.send({ t: 'close' }); sessionStorage.removeItem('malang.room'); setTimeout(exit, 120); } else exit(); };      // 선생님이 나가면 방도 닫는다
// 아무도 없는 방에서 시작하기를 눌렀을 때
function empty() { sheet('<h2>아직 아무도 들어오지 않았어요</h2><p>큰 화면에는 학생들의 말랑이만 나와요. 학생이 QR이나 코드로 들어온 뒤에 시작해 주세요.</p><p>직접 뛰어 보고 싶으시면 이 방을 닫고 혼자 해 볼 수 있어요.</p><div class="row"><button class="btn s" data-x>학생 기다리기</button><button class="btn w s" id="goSolo">혼자 해 보기</button></div>'); $('#goSolo').onclick = () => { $('#dlg').close(); shut(); setTimeout(() => $('#try').click(), 250); }; }
// 선생님이 방을 열어 둔 채 다른 화면(퀴즈 고르기, 리포트)을 본다
export const open = () => role === 'host' && !!leave;
export function pause() { if (!open()) return exit(); running = false; Sound.hush(); Sound.scene(null); body.classList.add('live'); }
export function resume() { running = true; stage.cut = true; body.classList.remove('live'); Sound.scene(play.rd); Sound.go(); body.dataset.page = 'room'; }
export function go(s, on) { const r = play.net, now = play.rd.phase; if (now !== 'lobby' && now !== 'end') r.send({ t: 'lobby' }); r.send({ t: 'settings', s: { ...info.settings, types: undefined, ...s } }); info.settings = { ...info.settings, types: undefined, ...s }; if (on !== undefined && on !== !!play.id) sit(on); r.send({ t: 'start' }); }
// 인터넷이 끊겼을 때: 잠깐이면 조용히 잇고, 1초가 넘으면 알리는 창을 띄운다. 오래 걸려도 내보내지 않고 기다린다
let awayT = 0; function away(on, wait) { clearTimeout(awayT); const e = $('#away'); if (!on) { if (!e.hidden) { e.hidden = true; toast(wild() ? '숲으로 돌아왔어요' : '다시 들어왔어요'); } return; } $('#awayP').textContent = wait ? '아직 이어지지 않아요. 와이파이가 켜져 있는지 보고 버튼을 눌러 주세요.' : wild() ? '숲으로 돌아가는 중이에요. 조금만 기다려 주세요.' : player() ? '하던 게임으로 돌아가는 중이에요. 내 점수는 방이 기억하고 있어요.' : '방으로 돌아가는 중이에요. 조금만 기다려 주세요.'; if (wait) e.hidden = false; else awayT = setTimeout(() => { e.hidden = false; }, 1000); }
const state = s => {
  // 결과 화면을 보는 동안 방이 잠들었다: 결과는 그대로 두고, 선생님이 단추를 누르면 다시 연다. 학생은 QR이나 "다시 들어가기"로 돌아온다
  if (s === 'idle' && !wild() && play.rd.phase === 'end') { slept = role === 'host'; toast('오래 쉬어서 연결을 쉬고 있어요. 결과는 계속 볼 수 있어요'); return slept ? 'nap' : ''; }
  if (s === 'open') { const back = slept; slept = false; away(false); if (back) toast('방을 다시 열었어요. 학생들이 들어오면 시작해 주세요'); return; } if (s === 'retry' || s === 'wait') return away(true, s === 'wait'); sessionStorage.removeItem('malang.room'); if (role === 'student') Again.forget();
  toast(s === 'closed' ? (wild() ? info?.shut ? '숲을 닫았어요' : '숲속 마을이 문을 닫았어요. 다음에 또 만나요' : '선생님이 방을 닫았어요') : s === 'idle' ? (wild() ? '오래 쉬어서 숲에서 나왔어요. 다시 들어갈 수 있어요' : '오래 쉬어서 방을 닫았어요') : s === 'none' ? '방을 찾지 못했어요. 코드를 다시 봐 주세요' : '연결이 끊어졌어요'); exit();
};

// 선생님이 말랑이로 끼어들거나 구경으로 돌아간다. 서버가 정하고 welcome 으로 알려 준다
const face = () => ({ kind: 'glitter', hue: 8, ...Closet.now() }), sit = on => { play.net.send({ t: 'seat', on, ...(on && face()) }); };
function seated() {
  const on = !!play.id, was = body.dataset.role === 'seat', p = play.people.get(play.id); body.dataset.role = on ? 'seat' : 'host'; input.on = on; stage.cut = true; $('#score').textContent = on ? p.score + '점' : ''; $('#seat').textContent = on ? '관전하기' : '참여하기'; $('#seatL').textContent = on ? '관전으로 바꾸기' : '선생님도 참여하기'; for (const e of [$('#seat'), $('#seatL')]) { e.classList.toggle('y', !on); e.classList.toggle('w', on); }
  if (play.net?.hello) Object.assign(play.net.hello, { seat: on }, on && face()); try { const k = JSON.parse(sessionStorage.getItem('malang.room')); if (k) sessionStorage.setItem('malang.room', JSON.stringify({ ...k, seat: on })); } catch {} if (on !== was) toast(on ? '선생님도 말랑이가 되었어요!' : '이제 구경해요');
}
export const sitting = () => role === 'host' && !!play.id;
// 선생님이 방을 연다. room 이 없으면(서버가 없는 둘러보기) 로봇들로 보여 준다
export async function host(room, settings, back, seat = false) {
  await boot(); begin(room ? 'host' : 'demo', back); info = { code: room?.code, url: HOME + (room ? room.cls ? '#ban-' + room.cls.code : '#join-' + room.code : ''), cls: room?.cls, settings }; if (room) sessionStorage.setItem('malang.room', JSON.stringify({ ...room, settings, seat }));
  $('#codeName').textContent = room?.cls ? `${room.cls.name} 코드` : '방 코드'; $('#invite').hidden = !room; $('#code').textContent = room ? room.cls?.code || room.code : '둘러보기'; $('#roomNote').textContent = !room ? '지금은 화면을 둘러보는 시험판이에요. 학생은 아직 못 들어오고 로봇 친구들이 대신 뛰어요' : room.cls ? '우리 반 코드는 늘 같아요. 반에 등록한 학생이 들어와요' : '카메라로 QR을 찍거나, 이 사이트에서 코드를 넣어요';
  $('#qr').innerHTML = room ? qrSvg(info.url, '방에 들어오는 QR 코드') : '<img src="img/star.webp" alt="">';
  play.open(room ? new RoomNet(room.code, { key: room.key, ...(seat && { seat, ...face() }) }, m => play.on(m), state) : new SoloNet({ ...settings, bots: Math.max(settings.bots, 15) }, m => play.on(m))); if (!room) play.net.send({ t: 'join', host: true }); woodsN(true);
}
// 우리 반 숲속 마을에 들어간다. goRoom(방 코드)은 선생님이 불렀을 때 부른다
export async function woods(code, key, back, goRoom) { await boot(); begin('woods', back, key); info = { go: goRoom }; $('#wName').textContent = '우리 반'; html($('#wInfo'), ''); play.open(new RoomNet(code, { key }, m => play.on(m), state, `woods/${code}/ws`)); }
// 선생님이 큰 화면으로 숲을 구경하거나(play 없음), 말랑이가 되어 들어간다
export async function woodsTv(cls, back, join) { await boot(); begin(join ? 'woods' : 'woodtv', back); info = { wood: cls.id }; $('#shutW').hidden = false; $('#wName').textContent = cls.name; html($('#wInfo'), ''); play.open(new RoomNet(cls.code, join ? { play: true, ...face() } : {}, m => play.on(m), state, `woods/${cls.id}/watch`)); }
export async function student(code, look, back, again) { await boot(); begin('student', back, look.skey || null); const token = await Again.enter(code, look, again); if (!leave) return; play.open(new RoomNet(code, { play: true, token, ...look, ...(!look.skey && Closet.now()) }, m => play.on(m), state)); }
// 방에 들어가지 않고 옷장만 연다 (우리 반 화면에서)
export async function closet(k, back) { await boot(); begin('closet', back, k); view('closet'); dress(exit); }
export async function solo(settings, look, back, redo) { await boot(); begin('solo', back, redo?.key); $('#toHome').textContent = redo ? '우리 반으로 돌아가기' : '방에서 나가기'; $('#other').hidden = !!redo; play.open(new SoloNet({ ...settings, listen: settings.listen === 'off' ? 'off' : 'me', bots: Math.max(settings.bots, 15) }, m => play.on(m), redo)); play.net.send({ t: 'join', host: true, play: true, wear: Closet.worn(), ...look }); play.net.send({ t: 'start' }); }
