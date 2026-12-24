// 조이스틱, 버튼, 키보드
export class Input {
  constructor(root) {
    this.x = this.z = 0; this.jump = this.dash = this.ball = false; this.keys = new Set(); this.on = false; this.emote = null;
    const zone = root.querySelector('#stick'), base = zone.querySelector('.base'), nub = zone.querySelector('.nub'); let id = null, ox = 0, oy = 0;
    const R = 54, end = () => { id = null; this.sx = this.sz = 0; base.classList.remove('on'); base.style.left = base.style.top = ''; nub.style.transform = ''; };
    zone.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; zone.setPointerCapture(id); const b = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; base.style.left = ox - b.left + 'px'; base.style.top = oy - b.top + 'px'; base.classList.add('on'); });
    zone.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy); if (l > R) { dx *= R / l; dy *= R / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; const m = Math.min(1, l / R), dead = m < .14; this.sx = dead ? 0 : dx / R; this.sz = dead ? 0 : dy / R; });
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end); this.sx = this.sz = 0;
    const btn = (s, f) => root.querySelector(s).addEventListener('pointerdown', e => { e.preventDefault(); f(); });
    btn('#bJump', () => this.jump = true); btn('#bDash', () => this.dash = true); btn('#bBall', () => this.ball = this.fire = true); const ub = root.querySelector('#bBall'), rest = () => this.fire = false; this.fire = false; ub.addEventListener('pointerdown', e => ub.setPointerCapture(e.pointerId)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) ub.addEventListener(n, rest); btn('#kBoost', () => this.dash = true); btn('#kItem', () => this.ball = true);
    const kd = root.querySelector('#kDrift'), off = () => { this.press = false; kd.classList.remove('on'); }; this.press = false; kd.addEventListener('pointerdown', e => { e.preventDefault(); kd.setPointerCapture(e.pointerId); this.press = this.jump = true; kd.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) kd.addEventListener(n, off);
    addEventListener('keydown', e => { if (!this.on || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName) || document.querySelector('dialog[open]')) return;
      const c = e.code; if (/^(Arrow|Key[WASD]$|Space)/.test(c)) e.preventDefault(); if (e.repeat) return; this.keys.add(c);
      if (c === 'Space') this.jump = true; if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyJ') this.dash = true; if (c === 'KeyK' || c === 'Enter') this.ball = true; const n = c.match(/^(?:Digit|Numpad)([1-6])$/); if (n) this.emote = n[1] - 1; });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
  }
  read() {
    const k = this.keys, h = (...c) => c.some(x => k.has(x)) ? 1 : 0;
    const x = this.sx + h('ArrowRight', 'KeyD') - h('ArrowLeft', 'KeyA'), z = this.sz + h('ArrowDown', 'KeyS') - h('ArrowUp', 'KeyW'), o = { x, z, jump: this.jump, hold: this.press || k.has('Space'), dash: this.dash, ball: this.ball, shoot: this.ball || this.fire || k.has('KeyK') || k.has('Enter'), emote: this.emote };
    this.jump = this.dash = this.ball = false; this.emote = null; return o;
  }
}
