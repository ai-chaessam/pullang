// 소리. 효과음은 한 줄로 이어 붙인 파일(audio/sfx.mp3, kart.mp3, snow.mp3, octo.mp3, hide.mp3, gulp.mp3, cook.mp3, moon.mp3, loops.mp3)에서 잘라 쓰고, 배경음악은 맵마다 한 곡이다.
// 만드는 법과 출처는 tools/sound/README.md
import { parse } from './core/tune.js';
const PRE = .15;                       // 곡 앞에 덧붙인 길이. 여기부터 한 바퀴를 돈다
const TUNES = { lobby: 61.4458, floor: 105.93104, door: 116.36365, roll: 39.61168, last: 64, tail: 96, kart: 102.85714, kartfast: 92.90322, woods: 121.08109, snow: 84, octo: 106.65889, hide: 106.66701, gulp: 87.65218, cook: 80.0002, moon: 100.17392 }, OWN = ['kart', 'snow', 'octo', 'hide', 'gulp', 'cook', 'moon'];      // 한 바퀴(초)
const BARS = 13.71429;                // 카트 곡의 여덟 마디
const PITCHED = 'tick go card pick good bad drum fanfare gong count start item up down horn finish charge1 charge2 warn level uhoh honk ding coin king bell hex hot'.split(' ');      // 높이를 바꾸면 안 되는 소리
const GAPS = { pass: 900, up: 600, down: 2200, drop: 80, pit: 90, toss: 250, bump: 180, puff: 70, fling: 60, pack: 90, bop: 90, swim: 90, splot: 60, slam: 120, rise: 160, heart: 300, morph: 90, thunk: 90, nom: 60, swallow: 120, crunch: 160, chomp: 200, honk: 500, pop: 300, lift: 60, pat: 60, dish: 90, coin: 70, ding: 120, bell: 350, rolly: 200, hot: 700, huff: 250, sizzle: 150 };      // 너무 자주 울리지 않게(밀리초)
const get = f => fetch('audio/' + f).then(r => r.ok ? r : Promise.reject(new Error(f)));
let ac, master, music, tone, sfx, map, role = 'big', mode = 'all'; const sheets = {}, tunes = new Map(), file = {};
const KEY = () => 'malang.sound.' + role;
export const Sound = {
  get on() { return mode !== 'off'; }, get mode() { return mode; },
  // 학생 기기는 효과음만으로 시작한다. 스무 대가 저마다 음악을 틀면 교실이 시끄러워서, 음악은 큰 화면이 맡는다
  as(r) { role = r === 'student' ? 'me' : 'big'; mode = role === 'me' ? 'sfx' : 'all'; try { if (localStorage.getItem('malang.sound') === '0') mode = 'off'; mode = localStorage.getItem(KEY()) || mode; } catch {} this.apply(); },
  label() { return { all: '음악 끄기', sfx: '소리 끄기', off: '소리 켜기' }[mode]; },
  toggle() { mode = { all: 'sfx', sfx: 'off', off: 'all' }[mode]; try { localStorage.removeItem('malang.sound'); localStorage.setItem(KEY(), mode); } catch {} this.apply(); if (mode === 'off') this.hush(); },
  apply() { if (!ac) return; master.gain.setTargetAtTime(mode === 'off' ? 0 : 1.05, ac.currentTime, .05); this.tune(); },
  // 파일은 미리 받아 두고, 화면을 한 번 누른 뒤에 풀어 쓴다
  fetch(n) { return file[n] ??= get(n + (n === 'sfx.json' ? '' : '.mp3')).then(r => n === 'sfx.json' ? r.json() : r.arrayBuffer()).catch(e => { delete file[n]; throw e; }); },
  unlock() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A({ latencyHint: 'interactive' }); if (ac.state !== 'running') ac.resume(); const c = ac.createDynamicsCompressor(); c.threshold.value = -10; c.ratio.value = 14; c.attack.value = .003; c.release.value = .18; master = ac.createGain(); master.gain.value = mode === 'off' ? 0 : 1.05; master.connect(c).connect(ac.destination);
    sfx = ac.createGain(); sfx.connect(master); music = ac.createGain(); music.gain.value = 0; tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 18000; tone.Q.value = .4; music.connect(tone).connect(master);
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume()); for (const e of ['pointerdown', 'touchend', 'keydown']) addEventListener(e, () => ac.state !== 'running' && !document.hidden && ac.resume(), { passive: true });
    this.load('sfx'); this.tune();
  },
  // 효과음 한 줄을 푼다. 맨 앞 0.1초에 넣어 둔 '딱'의 자리로, 기기마다 조금씩 밀리는 만큼을 잰다
  async load(n) {
    if (!ac || sheets[n]) return; sheets[n] = {}; try { const [m, b] = await Promise.all([this.fetch('sfx.json'), this.fetch(n)]); const buf = await ac.decodeAudioData(b.slice(0)), d = buf.getChannelData(0); let k = 0; for (let i = 0; i < buf.sampleRate * .21; i++) if (Math.abs(d[i]) > Math.abs(d[k])) k = i; sheets[n] = { buf, at: m[n], off: Math.abs(d[k]) > .2 ? k / buf.sampleRate - .1 : 0 }; delete file[n]; } catch (e) { console.warn('소리를 받지 못했어요', e); delete sheets[n]; }
  },
  // n 이름, k 세기(0~1), pan 왼쪽 -1 ~ 오른쪽 1
  play(n, k = 1, pan = 0) {
    if (!ac || mode === 'off' || ac.state !== 'running' || k <= 0) return; const now = performance.now(), sh = [map?.map, ...OWN].map(k => sheets[k]).find(s => s?.at?.[n]) || sheets.sfx, l = sh?.at?.[n]; if (!l) return; this.last ??= {}; if (now - (this.last[n] || -9999) < (GAPS[n] || 45)) return; this.last[n] = now;
    const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), [a, d] = l[Math.floor(Math.random() * l.length)]; s.buffer = sh.buf; if (!PITCHED.includes(n)) s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = Math.min(1.2, k); s.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(sfx); } else g.connect(sfx); s.start(t, a + sh.off, d + .02);
    if (['good', 'bad', 'fanfare', 'finish', 'start', 'horn'].includes(n)) this.dip(n === 'fanfare' ? 3 : 1.1);
  },
  // 이어지는 카트 소리: k 빠르기(0 이면 끈다), d 미끄러지기(0 아니면 찬 만큼 1~3), b 분사. 기어를 바꾸며 음이 오르내린다
  engine(k = 0, d = 0, b = 0) {
    if (!ac) return; if (!k && !this.eng) return; if (!sheets.kart) this.load('kart'); if (!sheets.loops) this.load('loops'); const sh = sheets.loops, t = ac.currentTime; if (!sh?.buf) return;
    const e = this.eng ??= Object.fromEntries(Object.entries(sh.at).map(([n, [a, len]]) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = sh.buf; s.loop = true; s.loopStart = a + sh.off; s.loopEnd = a + sh.off + len; g.gain.value = 0; s.connect(g).connect(sfx); s.start(t, a + sh.off + Math.random() * len); return [n, { s, g }]; }));
    const v = Math.max(0, (k - .18) / .81), gear = v < .34 ? 0 : v < .67 ? 1 : 2, x = Math.min(1.15, (v - [0, .34, .67][gear]) / [.34, .33, .33][gear]), f = (v < .02 ? 36 : [48, 62, 76][gear] + x * [38, 42, 46][gear]) * (b ? 1.1 : 1), F = { e1: 31.6, e2: 50.6, e3: 80.4, e4: 131 }, names = Object.keys(F), vol = k ? .34 + v * .2 : 0;
    names.forEach((n, i) => { const lo = F[names[i - 1]] || 1, hi = F[names[i + 1]] || 999, c = F[n], w = f < c ? Math.max(0, i ? Math.log(f / lo) / Math.log(c / lo) : 1) : Math.max(0, i < 3 ? Math.log(hi / f) / Math.log(hi / c) : 1); e[n].s.playbackRate.setTargetAtTime(f / c * 1.12, t, .07); e[n].g.gain.setTargetAtTime(vol * Math.sqrt(w), t, .06); });
    e.skid.g.gain.setTargetAtTime(k && d ? .5 : 0, t, .05); e.skid.s.playbackRate.setTargetAtTime(.86 + d * .1, t, .08); e.wind.g.gain.setTargetAtTime(k ? Math.max(0, v - .45) * .8 : 0, t, .15); e.wind.s.playbackRate.setTargetAtTime(.8 + v * .5, t, .2); e.jet.g.gain.setTargetAtTime(k && b ? .5 : 0, t, b ? .04 : .18);
  },
  // 배경음악. 문제를 풀 때는 벽 너머처럼 작고 먹먹하게, 뛰기 시작하면 또렷하게 들린다
  scene(rd) {
    if (!rd) { map = null; return this.tune(); } const p = rd.phase, home = p === 'lobby' || p === 'end', kart = rd.map === 'kart', cue = kart && p === 'run';
    map = { map: rd.map, tune: home ? 'lobby' : kart && rd.n === rd.total && (p === 'run' || p === 'rest') ? 'kartfast' : rd.map || 'floor', hot: p === 'decide' || p === 'run' || p === 'free', vol: p === 'lock' ? .12 : p === 'think' ? .3 : home ? .5 : p === 'intro' || p === 'reveal' ? .42 : p === 'rest' ? .4 : p === 'free' ? .5 : .62, late: p === 'end' ? 3.4 : 0, cue: !cue ? -1 : rd.n === rd.total ? 0 : ((rd.n - 1) * 3 % 7) * BARS, wait: cue }; if (kart) { this.load('kart'); this.load('loops'); } else if (OWN.includes(rd.map)) this.load(rd.map); this.tune();
  },
  go() { if (map?.wait) { map.wait = false; this.tune(); } },      // 카트는 '출발!'에 맞춰 음악을 터뜨린다
  async tune() {
    if (!ac) return; const want = map && mode === 'all' ? map : null, t = ac.currentTime; const cur = this.cur, stop = c => { c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0, t, .14); try { c.s.stop(t + .9); } catch {} };
    if (!want || want.wait) { if (cur) { stop(cur); this.cur = null; } this.want = null; return; }
    this.level(); const id = want.tune + want.cue; if ((cur?.tune === want.tune && (want.cue < 0 || cur.cue === want.cue)) || this.want === id) return; this.want = id; let b = tunes.get(want.tune); if (b) { tunes.delete(want.tune); tunes.set(want.tune, b); }
    if (!b) { try { b = await ac.decodeAudioData((await this.fetch('m-' + want.tune)).slice(0)); delete file['m-' + want.tune]; tunes.set(want.tune, b); if (tunes.size > 2) tunes.delete(tunes.keys().next().value); } catch (e) { console.warn('음악을 받지 못했어요', e); if (this.want === id) this.want = null; return; } }
    if (this.want !== id) return; this.want = null; const n = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain(), len = TUNES[want.tune], at = n + (want.late || 0) + .02; if (this.cur) stop(this.cur);
    s.buffer = b; s.loop = true; s.loopStart = PRE; s.loopEnd = PRE + len; g.gain.value = 1; s.connect(g).connect(music); s.start(at, PRE + Math.max(0, want.cue) % len); this.cur = { s, g, tune: want.tune, cue: want.cue };
  },
  level() { if (!ac) return; const t = ac.currentTime, low = this.low || t < (this.dipT || 0); music.gain.setTargetAtTime((map?.vol ?? 0) * (this.low ? .12 : low ? .45 : 1), t, low ? .06 : .2); tone.frequency.setTargetAtTime(!map || map.hot || map.tune === 'lobby' ? 18000 : 1100, t, map?.hot ? .05 : .25); },
  dip(s) { if (!ac) return; this.dipT = ac.currentTime + s; this.level(); clearTimeout(this.dipI); this.dipI = setTimeout(() => { this.dipT = 0; this.level(); }, s * 1000); },
  // 영어 문장을 기기에 들어 있는 목소리로 두 번 읽어 준다. 두 사람의 말(' - ')은 높낮이를 바꾼다. 못 읽으면 fail 을 부른다
  english(text, fail, times = 2) {
    const S = window.speechSynthesis; this.hush(); const all = S?.getVoices() || [], en = all.filter(v => /^en/i.test(v.lang)); if (mode === 'off' || !S || (all.length && !en.length)) return fail?.();
    const rank = v => (/^en[-_]US/i.test(v.lang) ? 4 : 0) + (v.localService ? 2 : 0) + (/Samantha|Google|Aria|Jenny|Zira/i.test(v.name) ? 1 : 0), v = en.sort((a, b) => rank(b) - rank(a))[0], me = this.talk = {}; let ok = false, n = 0;
    const lost = () => { if (this.talk === me && !ok) { this.hush(); fail?.(); } }, parts = text.split(' - '); me.t = setTimeout(lost, 3000); this.duck(true);
    const once = () => { n++; parts.forEach((p, i) => { const u = new SpeechSynthesisUtterance(p); u.lang = 'en-US'; if (v) u.voice = v; u.rate = .85; u.pitch = parts.length > 1 ? [.85, 1.3][i % 2] : 1; u.onstart = () => { ok = true; clearTimeout(me.t); }; u.onerror = lost; if (i === parts.length - 1) u.onend = () => { if (this.talk !== me) return; if (n < times) me.t = setTimeout(once, 900); else this.hush(); }; (me.us ??= []).push(u); S.speak(u); }); }; once();
  },
  // 음악 문제의 가락을 악기 표본(notes.mp3)으로 낸다. 길면 한 번, 짧으면 두 번. 소리가 꺼져 있으면 fail 을 부른다
  async notes(say, fail, times = 2) {
    this.hush(); if (mode === 'off') return fail?.(); this.unlock(); const me = this.talk = { l: [] }; this.duck(true); await this.load('notes'); for (let k = 0; k < 40 && !sheets.notes?.buf && this.talk === me; k++) await new Promise(r => setTimeout(r, 100));
    if (this.talk !== me) return; const sh = sheets.notes; if (!sh?.buf || ac.state !== 'running') { this.hush(); return fail?.(); } const p = parse(say), n = p.end > 5.5 ? 1 : times;
    for (let k = 0; k < n; k++) for (const e of p.ev) { const l = sh.at[e.inst]; if (!l) continue; const [a, d, m] = e.m === null ? l[0] : l.reduce((x, y) => Math.abs(y[2] - e.m) < Math.abs(x[2] - e.m) ? y : x), s = ac.createBufferSource(), g = ac.createGain(), r = m ? 2 ** ((e.m - m) / 12) : 1, t = ac.currentTime + .12 + k * (p.end + 1.1) + e.t, ring = m ? (/piano|guitar|harp|xylo|timp/.test(e.inst) ? .3 : .1) : 9, len = Math.min(d / r, e.d + (m ? 0 : 9)), stop = Math.min(d / r, len + ring);
      s.buffer = sh.buf; s.playbackRate.value = r; g.gain.setValueAtTime(e.v * 1.5, t); if (m) { g.gain.setValueAtTime(e.v * 1.5, t + Math.max(.02, stop - ring)); g.gain.linearRampToValueAtTime(0, t + stop); } s.connect(g).connect(sfx); s.start(t, a + sh.off, stop * r + .02); me.l.push(s); }
    me.t = setTimeout(() => this.talk === me && this.hush(), (n * (p.end + 1.1) + .4) * 1000);
  },
  hush() { clearTimeout(this.talk?.t); if (this.talk) { for (const s of this.talk.l || []) try { s.stop(); } catch {} const v = this.talk.us; this.talk = null; if (v || window.speechSynthesis?.speaking) speechSynthesis.cancel(); } this.duck(false); },
  duck(q) { this.low = q; this.level(); },
  // 아이폰은 화면을 한 번 누른 뒤에만 목소리를 낼 수 있어서, 소리 없는 말을 미리 한 번 한다
  prime() { if (this.primed || !window.speechSynthesis) return; this.primed = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; if (!this.talk) speechSynthesis.speak(u); },
};
