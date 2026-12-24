// 소리는 모두 브라우저가 그 자리에서 만든다 (음원 파일 없음)
let ac, master, music, sfx, verb, timer, on = true; try { on = localStorage.getItem('malang.sound') !== '0'; } catch {}
const hz = n => 440 * 2 ** ((n - 69) / 12);
export const Sound = {
  get on() { return on; },
  toggle() { on = !on; try { localStorage.setItem('malang.sound', on ? '1' : '0'); } catch {} if (master) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); if (!on) this.hush(); return on; },
  unlock() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); master = ac.createGain(); master.gain.value = on ? .8 : 0; const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination);
    music = ac.createGain(); music.gain.value = .3; music.connect(master); sfx = ac.createGain(); sfx.gain.value = .7; sfx.connect(master);
    verb = ac.createConvolver(); const b = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; } verb.buffer = b; const g = ac.createGain(); g.gain.value = .22; verb.connect(g).connect(master); music.connect(verb);
    this.loop();
  },
  tone(f, t, d, { type = 'triangle', v = .3, to, out = sfx, a = .005 } = {}) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .02); },
  noise(t, d, { f = 1200, q = .8, v = .4, to, type = 'bandpass', out = sfx } = {}) { if (!this.nb) { this.nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const x = this.nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .02); },
  play(n, k = 1) {
    if (!ac || !on || ac.state !== 'running') return; const t = ac.currentTime, T = this.tone.bind(this), N = this.noise.bind(this), now = performance.now(); this.last ??= {}; if (now - (this.last[n] || 0) < 45) return; this.last[n] = now;
    ({
      jump: () => { T(240, t, .2, { to: 640, v: .4 * k, type: 'sine' }); T(480, t + .03, .12, { to: 980, v: .12 * k, type: 'sine' }); }, dash: () => N(t, .22, { f: 700, to: 2600, v: .35 * k }), land: () => T(260, t, .13, { to: 95, v: .4 * k, type: 'sine' }), plop: () => T(180, t, .16, { to: 520, v: .3, type: 'sine' }), drop: () => T(420 - Math.random() * 160, t, .2, { to: 110, v: .16, type: 'sine' }), pit: () => { for (let i = 0; i < 7; i++) T(300 + Math.random() * 500, t + i * .035, .09, { to: 180, v: .22 * k, type: 'triangle' }); N(t, .18, { f: 900, v: .25 * k }); },
      zoom: () => { N(t, .55, { f: 380, to: 3200, v: .5 * k, q: .7 }); T(150, t, .45, { to: 620, v: .26 * k, type: 'sawtooth' }); }, hit: () => { T(420, t, .2, { to: 120, v: .55 * k, type: 'sine' }); N(t, .09, { f: 1800, v: .3 * k }); }, bonk: () => { T(520, t, .2, { to: 130, v: .4, type: 'square' }); T(780, t + .02, .16, { to: 200, v: .2 }); },
      splash: () => { N(t, .5, { f: 900, to: 260, v: .6 * k, q: .5 }); N(t + .06, .5, { f: 3200, to: 1200, v: .22 * k }); }, freeze: () => [1800, 2400, 3100].forEach((f, i) => T(f, t + i * .05, .3, { v: .13, type: 'sine' })),
      throw: () => N(t, .2, { f: 1400, to: 500, v: .3 * k }), tick: () => T(880, t, .07, { v: .25, type: 'square' }), tock: () => { T(1320, t, .1, { v: .32, type: 'square' }); T(660, t, .1, { v: .2 }); }, pick: () => [72, 76, 79, 84].forEach((m, i) => T(hz(m), t + i * .06, .2, { v: .24, type: 'square' })),
      drum: () => { for (let i = 0; i < 30; i++) { const s = t + i * .075; N(s, .07, { f: 240, q: 1.2, v: .22 + i * .016 }); } T(98, t, 2.3, { to: 196, v: .16, type: 'sawtooth', a: 1.5 }); },
      crumble: () => { N(t, 1.7, { f: 420, to: 70, v: .95, q: .4 }); for (let i = 0; i < 12; i++) T(170 - i * 8, t + i * .085 + Math.random() * .04, .13, { to: 45, v: .32, type: 'square' }); },
      pluck: () => { T(300, t, .1, { to: 1150, v: .42 * k, type: 'sine' }); T(1500, t + .1, .1, { to: 900, v: .22 * k, type: 'sine' }); [79, 84, 91].forEach((m, i) => T(hz(m), t + .12 + i * .05, .2, { v: .12 * k })); },
      boing: () => { T(170, t, .3, { to: 520, v: .42 * k, type: 'sine' }); T(340, t + .05, .22, { to: 760, v: .16 * k }); }, splat: () => { N(t, .16, { f: 700, to: 180, v: .8 * k, q: .5 }); T(210, t, .2, { to: 60, v: .5 * k, type: 'sine' }); T(620, t + .5, 1.3, { to: 150, v: .14 * k, type: 'sine', a: .1 }); },
      slip: () => { N(t, 1.1, { f: 300, to: 900, v: .5, q: .6 }); for (let i = 0; i < 9; i++) T(260 + Math.random() * 200, t + i * .11, .1, { to: 420, v: .16, type: 'sine' }); T(1500, t + 1, 1.5, { to: 240, v: .22, type: 'sine', a: .06 }); T(1100, t + 1.35, 1.4, { to: 190, v: .14, type: 'sine', a: .06 }); },
      burst: () => { N(t, .35, { f: 1500, to: 200, v: .95, q: .4 }); T(130, t, .35, { to: 48, v: .7, type: 'sine' }); [72, 79, 84].forEach((m, i) => T(hz(m), t + .1 + i * .06, .25, { v: .16 })); },
      good: () => [[67, 0], [72, .1], [76, .2], [79, .3], [84, .42], [76, .42], [88, .6]].forEach(([m, d]) => T(hz(m), t + d, .42, { v: .24, type: 'square' })), bad: () => [[64, 0], [60, .17], [57, .34], [51, .54]].forEach(([m, d]) => T(hz(m), t + d, .32, { to: hz(m - 1.5), v: .26, type: 'sawtooth' })),
      go: () => { T(hz(72), t, .12, { v: .3, type: 'square' }); T(hz(79), t + .12, .35, { v: .32, type: 'square' }); }, card: () => { N(t, .25, { f: 500, to: 2400, v: .25 }); T(hz(76), t + .12, .2, { v: .18 }); }, tap: () => T(620, t, .07, { to: 860, v: .18 }),
      fanfare: () => [[67, 0, .16], [67, .16, .16], [67, .32, .16], [72, .48, .5], [70, .98, .3], [72, 1.28, .9], [76, 1.28, .9], [79, 1.28, .9], [84, 1.6, 1]].forEach(([m, d, l]) => { T(hz(m), t + d, l, { v: .24, type: 'square' }); T(hz(m - 12), t + d, l, { v: .16, type: 'sawtooth' }); }), gong: () => { T(196, t, 1.4, { v: .4, type: 'sine' }); T(294, t, 1, { v: .2, type: 'sine' }); N(t, .3, { f: 3000, v: .15 }); },
    })[n]?.();
  },
  // 카트 엔진: k 빠르기(0 이면 끈다), d 드리프트, b 부스터
  engine(k = 0, d = 0, b = 0) {
    if (!ac || ac.state !== 'running') return; let e = this.eng; if (!e) { if (!k) return; e = this.eng = { o: ac.createOscillator(), p: ac.createOscillator(), f: ac.createBiquadFilter(), g: ac.createGain(), sg: ac.createGain(), sf: ac.createBiquadFilter(), s: ac.createBufferSource() }; e.o.type = 'triangle'; e.p.type = 'square'; e.f.type = 'lowpass'; e.g.gain.value = e.sg.gain.value = 0; const pg = ac.createGain(); pg.gain.value = .22; e.o.connect(e.f); e.p.connect(pg).connect(e.f); e.f.connect(e.g).connect(sfx); this.noise(ac.currentTime, .01, { v: .001 }); e.s.buffer = this.nb; e.s.loop = true; e.sf.type = 'bandpass'; e.sf.frequency.value = 1500; e.sf.Q.value = 2.5; e.s.connect(e.sf).connect(e.sg).connect(sfx); e.o.start(); e.p.start(); e.s.start(); }
    const t = ac.currentTime, f = 52 + k * 92 + b * 26; e.o.frequency.setTargetAtTime(f, t, .06); e.p.frequency.setTargetAtTime(f * 1.5, t, .06); e.f.frequency.setTargetAtTime(260 + k * 620 + b * 500, t, .08); e.g.gain.setTargetAtTime(k ? .13 + k * .05 : 0, t, .08); e.sg.gain.setTargetAtTime(k && d ? .09 : 0, t, .05);
  },
  // 배경 음악: 'calm' 은 대기실, 'run' 은 문제 푸는 시간, 'off' 는 쉼
  mood: 'calm', setMood(m) { this.mood = m; },
  loop() {
    let step = 0, next = ac.currentTime + .1; const CH = [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], ME = [[76, 0, 79, 0, 84, 0, 79, 76, 0, 77, 76, 0, 74, 0, 72, 0], [72, 0, 76, 0, 81, 0, 76, 72, 0, 74, 76, 0, 72, 0, 69, 0], [77, 0, 81, 0, 84, 0, 81, 77, 0, 79, 81, 0, 79, 0, 77, 0], [79, 0, 83, 0, 86, 0, 83, 79, 0, 81, 79, 0, 77, 0, 74, 0]];
    const RC = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], RM = [[69, 0, 69, 72, 0, 76, 0, 74, 72, 0, 71, 0, 69, 0, 64, 0], [69, 0, 69, 72, 0, 77, 0, 76, 74, 0, 72, 0, 69, 0, 65, 0], [67, 0, 67, 72, 0, 76, 0, 79, 76, 0, 74, 0, 72, 0, 67, 0], [67, 0, 67, 71, 0, 74, 0, 79, 77, 0, 74, 0, 71, 0, 67, 0]];
    const KC = [[62, 66, 69], [59, 62, 66], [67, 71, 74], [69, 73, 76]], KM = [[81, 0, 78, 81, 0, 86, 0, 85, 83, 81, 0, 78, 0, 81, 0, 0], [83, 0, 78, 83, 0, 86, 0, 85, 83, 81, 0, 78, 0, 74, 76, 78], [79, 0, 83, 86, 0, 91, 0, 90, 88, 86, 0, 83, 0, 86, 0, 83], [81, 0, 85, 88, 0, 93, 0, 91, 90, 88, 0, 85, 88, 85, 81, 0]];      // 신나는 경주 음악
    const tick = () => { if (ac.state !== 'running') { next = ac.currentTime + .1; return; } while (next < ac.currentTime + .22) { const m = this.mood; const race = m === 'race', run = m === 'run' || race, sp = race ? .101 : run ? .118 : .152, bar = (step >> 4) % 4, s = step % 16;
      if (m !== 'off' && on) { const C = race ? KC[bar] : run ? RC[bar] : CH[bar], n = (race ? KM : run ? RM : ME)[bar][s], o = music;
        if (s % 4 === 0) this.tone(hz(C[0] - (s % 8 ? 17 : 24)), next, .24, { type: 'triangle', v: .6, out: o }); if (s % 4 === 2) C.forEach(c => this.tone(hz(c), next, .13, { type: 'triangle', v: .2, out: o }));
        if (n && ((step >> 6) % 2 || run)) this.tone(hz(n), next, sp * 1.9, { type: 'square', v: .13, out: o }); else if (n && s % 4 === 0) this.tone(hz(n + 12), next, .5, { type: 'sine', v: .2, out: o });
        if (s % 2 === 0) this.noise(next, .04, { f: 8000, v: run ? .16 : .08, type: 'highpass', out: o }); if (run && s % 8 === 0) this.tone(130, next, .13, { type: 'sine', to: 42, v: .8, out: o }); if (s % 8 === 4) this.noise(next, .1, { f: 1900, v: .24, out: o }); }
      next += sp; step++; } };
    timer = setInterval(tick, 60);
  },
  // 영어 문장을 기기에 들어 있는 목소리로 두 번 읽어 준다. 두 사람의 말(' - ')은 높낮이를 바꾼다. 못 읽으면 fail 을 부른다
  english(text, fail, times = 2) {
    const S = window.speechSynthesis; this.hush(); const all = S?.getVoices() || [], en = all.filter(v => /^en/i.test(v.lang)); if (!on || !S || (all.length && !en.length)) return fail?.();
    const rank = v => (/^en[-_]US/i.test(v.lang) ? 4 : 0) + (v.localService ? 2 : 0) + (/Samantha|Google|Aria|Jenny|Zira/i.test(v.name) ? 1 : 0), v = en.sort((a, b) => rank(b) - rank(a))[0], me = this.talk = {}; let ok = false, n = 0;
    const lost = () => { if (this.talk === me && !ok) { this.hush(); fail?.(); } }, parts = text.split(' - '); me.t = setTimeout(lost, 3000); this.duck(true);
    const once = () => { n++; parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = 'en-US'; if (v) u.voice = v; u.rate = .85; u.pitch = parts.length > 1 ? [.85, 1.3][i % 2] : 1; u.onstart = () => { ok = true; clearTimeout(me.t); }; u.onerror = lost; if (i === parts.length - 1) u.onend = () => { if (this.talk !== me) return; if (n < times) me.t = setTimeout(once, 900); else this.hush(); }; (me.us ??= []).push(u); S.speak(u); }); }; once();
  },
  hush() { clearTimeout(this.talk?.t); if (this.talk) { this.talk = null; speechSynthesis.cancel(); } this.duck(false); },
  duck(q) { if (music) music.gain.setTargetAtTime(q ? .05 : .3, ac.currentTime, .12); },
  // 아이폰은 화면을 한 번 누른 뒤에만 목소리를 낼 수 있어서, 소리 없는 말을 미리 한 번 한다
  prime() { if (this.primed || !window.speechSynthesis) return; this.primed = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; if (!this.talk) speechSynthesis.speak(u); },
};
