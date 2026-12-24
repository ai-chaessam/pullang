// 말랑 카트의 화면 표시: 순위, 작은 지도, 부스터 칸, 아이템
import { order, READY, ITEMS, GOAL } from './drive.js';
import { place, L, GAP, LINE, TAIL } from './core/kart.js';
import { COLORS } from './view/malang.js';
const $ = s => document.querySelector(s), set = (e, v) => { if (e._v !== v) e.textContent = e._v = v; };
export const sec = ms => (Math.max(0, ms) / 1000).toFixed(2);
export class Hud {
  constructor(play, big) { this.play = play; this.big = big; this.cv = $('#mini'); this.g = this.cv.getContext('2d'); this.at = 0; }
  map() {      // 길 모양은 한 번만 그려 둔다
    const N = 260, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N; const P = []; for (let s = 0; s < L; s += 4) P.push(place(s, 0)); const x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), z0 = Math.min(...P.map(p => p.z)), z1 = Math.max(...P.map(p => p.z)), k = (N - 44) / Math.max(x1 - x0, z1 - z0); this.to = p => [N / 2 + (p.x - (x0 + x1) / 2) * k, N / 2 + (p.z - (z0 + z1) / 2) * k];
    g.lineJoin = g.lineCap = 'round'; for (const [w, col] of [[21, '#3a2140'], [13, '#fff3dc']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...this.to(p))); g.closePath(); g.stroke(); }
    g.lineWidth = 13; g.lineCap = 'butt'; g.strokeStyle = '#ff7a2c'; g.beginPath(); for (let s = GAP[0]; s <= GAP[1]; s += 4) g[s === GAP[0] ? 'moveTo' : 'lineTo'](...this.to(place(s, 0))); g.stroke(); const q = place(LINE, 0), [x, y] = this.to(q); g.save(); g.translate(x, y); g.rotate(-q.r); g.fillStyle = '#3a2140'; g.fillRect(-19, -9, 38, 18); for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#3a2140'; g.fillRect(-15 + i * 5, -5 + j * 5, 5, 5); } g.restore(); return this.bg = c;      // 출발선이자 결승선은 바둑무늬
  }
  tick(now, rd, me) {
    const P = this.play, st = P.stage, ready = st.kart.ready; $('#load').hidden = ready; if (!ready) return; const run = rd.phase === 'run', w = now - (rd.runAt || 0) - READY;
    if (run && w < 0 && w > -3000) { const n = Math.ceil(-w / 1000); if (n !== this.n) { this.n = n; this.big(String(n), n === 3 && me ? me.keen ? '부스터 3칸! 게이지도 빨리 차요' : '부스터 1칸, 드리프트로 채워요' : '', 'count'); P.sound.play('count'); } } else if (run && this.n) { this.n = 0; this.big('출발!', '', 'good count'); P.sound.play('start'); } if (run && w >= 0) P.sound.go?.();
    const won = run && Object.keys(rd.fin || {}).length > 0, last = won && !rd.over && !me?.done, left = Math.max(0, Math.ceil((rd.runEnd - now) / 1000)); if (last && left <= 5 && left > 0 && left !== this.l) { this.l = left; P.sound.play('tick'); } if (!run) this.l = 0;
    const out = !!me?.done && run; if (this.out !== out) { this.out = out; document.body.classList.toggle('goal', out); }
    if (me) { const e = Math.round((me.fuel >= 4 ? 1 : me.gas) * 100) / 100, k = $('#kBoost'); if (k._g !== e) { k._g = e; k.style.setProperty('--g', e); } if (k._k !== me.keen) { k._k = me.keen; k.classList.toggle('keen', me.keen); } }
    if (now - this.at < 90) return; this.at = now; const l = order(P), my = me ? l.indexOf(P.id) + 1 : 0, live = run || rd.phase === 'rest';
    $('#place').hidden = !my || !live; set($('#place b'), my); set($('#place small'), `/ ${l.length}`); if (run && w > 1500 && my && this.my && my !== this.my) { const e = $('#place'); e.classList.remove('up', 'down'); void e.offsetWidth; e.classList.add(my < this.my ? 'up' : 'down'); P.sound.play(my < this.my ? 'up' : 'down'); } this.my = my; P.leader = live && l[0] || null;
    if (run) {      // 결승선까지 남은 거리. 1등이 들어온 뒤에는 남은 시간
      const s = me ? me.s : st.av.map.get(l[0])?.k?.s ?? 0, d = Math.max(0, Math.ceil((GOAL - s) / 10) * 10), h = last ? `<b>${left}</b>초 안에 골인!` : me?.done ? `기록 <b>${sec((rd.fin?.[P.id] || me.done) - rd.runAt - READY)}</b>초` : me ? `결승선까지 <b>${d}</b>m` : `${won ? '골인한' : '지금'} 1등 <b class="n"></b>`, e = $('#ask');
      this.left = last ? (rd.runEnd - now) / TAIL : me?.done || won ? 0 : Math.min(1, (GOAL - s) / L); this.hurry = last; if (e._h !== h) e.innerHTML = e._h = h; const nm = e.querySelector('.n'); if (nm) set(nm, P.people.get(l[0])?.name || ''); e.hidden = false;
    }
    const ld = $('#ladder'); ld.hidden = !!me || !live; if (!me && live) { while (ld.children.length < 8) ld.append(Object.assign(document.createElement('li'), { innerHTML: '<i></i><span></span><em></em>' })); [...ld.children].forEach((e, i) => { const p = P.people.get(l[i]), f = rd.fin?.[l[i]]; e.hidden = !p; if (!p) return; set(e.firstChild, i + 1); set(e.children[1], p.name); set(e.lastChild, f ? sec(f - rd.runAt - READY) : ''); e.style.setProperty('--c', COLORS[p.hue]); }); }
    if (me) { const k = $('#kBoost'); if (k._n !== me.fuel) { k._n = me.fuel; k.lastElementChild.innerHTML = '<i></i>'.repeat(me.fuel); k.classList.toggle('no', !me.fuel); if (me.fuel > (this.f || 0)) { k.classList.remove('up'); void k.offsetWidth; k.classList.add('up'); } this.f = me.fuel; } const b = $('#kItem'), it = P.item; if (b._i !== it) { b._i = it; b.hidden = !it; if (it) { b.firstElementChild.src = st.kart.icons[it]; set(b.lastElementChild, ITEMS[it]); } } const d = $('#kDrift'), c = me.dc > 1.6 ? 2 : me.dc > .75 ? 1 : 0; if (d._c !== c) { d._c = c; d.dataset.c = c; } }
    const g = this.g, bg = this.bg || this.map(); g.clearRect(0, 0, 260, 260); g.drawImage(bg, 0, 0); for (let i = l.length; i--;) { const a = st.av.map.get(l[i]); if (!a?.k) continue; const m = l[i] === P.id, [x, y] = this.to(place(a.k.s, a.k.u)); g.beginPath(); g.arc(x, y, m ? 13 : i ? 7.5 : 10, 0, 7); g.fillStyle = COLORS[a.hue]; g.fill(); g.lineWidth = m ? 5 : 3; g.strokeStyle = m ? '#fff' : '#3a2140'; g.stroke(); if (m) { g.lineWidth = 2.5; g.strokeStyle = '#3a2140'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); } }
  }
}
