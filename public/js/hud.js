// 말랑 카트의 화면 표시: 순위, 작은 지도, 부스터 칸, 아이템
import { order, READY, ITEMS } from './drive.js';
import { place, L, GAP } from './core/kart.js';
import { COLORS } from './view/malang.js';
const $ = s => document.querySelector(s), set = (e, v) => { if (e._v !== v) e.textContent = e._v = v; };
export class Hud {
  constructor(play, big) { this.play = play; this.big = big; this.cv = $('#mini'); this.g = this.cv.getContext('2d'); this.at = 0; }
  map() {      // 길 모양은 한 번만 그려 둔다
    const N = 260, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N; const P = []; for (let s = 0; s < L; s += 4) P.push(place(s, 0)); const x0 = Math.min(...P.map(p => p.x)), x1 = Math.max(...P.map(p => p.x)), z0 = Math.min(...P.map(p => p.z)), z1 = Math.max(...P.map(p => p.z)), k = (N - 44) / Math.max(x1 - x0, z1 - z0); this.to = p => [N / 2 + (p.x - (x0 + x1) / 2) * k, N / 2 + (p.z - (z0 + z1) / 2) * k];
    g.lineJoin = g.lineCap = 'round'; for (const [w, col] of [[21, '#3a2140'], [13, '#fff3dc']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...this.to(p))); g.closePath(); g.stroke(); }
    g.lineWidth = 13; g.lineCap = 'butt'; g.strokeStyle = '#ff7a2c'; g.beginPath(); for (let s = GAP[0]; s <= GAP[1]; s += 4) g[s === GAP[0] ? 'moveTo' : 'lineTo'](...this.to(place(s, 0))); g.stroke(); const [a, b] = [this.to(place(12, -11)), this.to(place(12, 11))]; g.lineWidth = 7; g.strokeStyle = '#ff5a3c'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); return this.bg = c;
  }
  tick(now, rd, me) {
    const P = this.play, st = P.stage, ready = st.kart.ready; $('#load').hidden = ready; if (!ready) return; const run = rd.phase === 'run', w = now - (rd.runAt || 0) - READY;
    if (run && w < 0 && w > -3000) { const n = Math.ceil(-w / 1000); if (n !== this.n) { this.n = n; this.big(String(n), n === 3 && me ? `부스터를 ${me.fuel}칸 받았어요` : '', 'count'); P.sound.play('count'); } } else if (run && this.n) { this.n = 0; this.big('출발!', '', 'good count'); P.sound.play('start'); } if (run && w >= 0) P.sound.go?.();
    if (run) { const l = Math.ceil((rd.runEnd - now) / 1000); if (l <= 5 && l > 0 && l !== this.l) { this.l = l; P.sound.play('tick'); } }
    if (now - this.at < 90) return; this.at = now; const l = order(P), my = me ? l.indexOf(P.id) + 1 : 0, live = run || rd.phase === 'rest';
    $('#place').hidden = !my || !live; set($('#place b'), my); set($('#place small'), `/ ${l.length}`); if (run && w > 1500 && my && this.my && my !== this.my) { const e = $('#place'); e.classList.remove('up', 'down'); void e.offsetWidth; e.classList.add(my < this.my ? 'up' : 'down'); P.sound.play(my < this.my ? 'up' : 'down'); } this.my = my; P.leader = live && l[0] || null;
    if (run) { const t = Math.max(0, Math.ceil((rd.runEnd - Math.max(now, rd.runAt + READY)) / 1000)), h = me ? `남은 시간 <b>${t}</b>초` : `지금 1등 <b></b>`, e = $('#ask'); if (e._h !== h) e.innerHTML = e._h = h; if (!me) e.lastChild.textContent = P.people.get(l[0])?.name || ''; e.hidden = false; }
    const ld = $('#ladder'); ld.hidden = !!me || !live; if (!me && live) { while (ld.children.length < 8) ld.append(Object.assign(document.createElement('li'), { innerHTML: '<i></i><span></span>' })); [...ld.children].forEach((e, i) => { const p = P.people.get(l[i]); e.hidden = !p; if (!p) return; set(e.firstChild, i + 1); set(e.lastChild, p.name); e.style.setProperty('--c', COLORS[p.hue]); }); }
    if (me) { const k = $('#kBoost'); if (k._n !== me.fuel) { k._n = me.fuel; k.lastElementChild.innerHTML = '<i></i>'.repeat(me.fuel); k.classList.toggle('no', !me.fuel); } const b = $('#kItem'), it = P.item; if (b._i !== it) { b._i = it; b.hidden = !it; if (it) { b.firstElementChild.src = st.kart.icons[it]; set(b.lastElementChild, ITEMS[it]); } } const d = $('#kDrift'), c = me.dc > 1.6 ? 2 : me.dc > .75 ? 1 : 0; if (d._c !== c) { d._c = c; d.dataset.c = c; } }
    const g = this.g, bg = this.bg || this.map(); g.clearRect(0, 0, 260, 260); g.drawImage(bg, 0, 0); for (let i = l.length; i--;) { const a = st.av.map.get(l[i]); if (!a?.k) continue; const m = l[i] === P.id, [x, y] = this.to(place(a.k.s, a.k.u)); g.beginPath(); g.arc(x, y, m ? 13 : i ? 7.5 : 10, 0, 7); g.fillStyle = COLORS[a.hue]; g.fill(); g.lineWidth = m ? 5 : 3; g.strokeStyle = m ? '#fff' : '#3a2140'; g.stroke(); if (m) { g.lineWidth = 2.5; g.strokeStyle = '#3a2140'; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); } }
  }
}
