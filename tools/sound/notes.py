# 음악 문제에 쓰는 악기 소리 표본(notes.mp3)을 만들고 자리표(sfx.json 의 notes)를 고친다.
# 악기는 FluidR3 GM(MIT), 장구는 셈으로 만든다. python tools/sound/notes.py public/audio
import sys, json, subprocess, tempfile, os
import numpy as np, soundfile as sf, mido
from scipy.signal import butter, sosfilt
SR = 44100; SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; OUT = sys.argv[1]
# 이름: (번호, 표본 음, 길이). 표본 사이의 음은 화면에서 빠르기를 바꿔 낸다
TONE = dict(piano=(0, [36, 43, 48, 55, 60, 65, 70, 76, 83, 90], 1.9), recorder=(74, [67, 72, 77, 83], 1.3), violin=(40, [55, 62, 69, 76, 83], 1.3), cello=(42, [36, 43, 50, 64], 1.5), flute=(73, [60, 67, 74, 81], 1.3), clarinet=(71, [50, 57, 64, 71, 78], 1.3), oboe=(68, [60, 67, 74], 1.3),
  trumpet=(56, [55, 62, 69, 76], 1.3), trombone=(57, [43, 50, 57, 64], 1.3), horn=(60, [43, 50, 57, 64], 1.3), tuba=(58, [31, 38, 45, 52], 1.3), sax=(65, [50, 57, 64, 71], 1.3), xylophone=(13, [65, 72, 79, 86], .7), guitar=(24, [43, 50, 57, 64, 71], 1.7), harp=(46, [48, 60, 72], 1.7), timpani=(47, [41], 1.3), accordion=(21, [60, 67, 74], 1.3))
HIT = dict(bass=(35, .6), snare=(38, .4), hat=(42, .2), cymbal=(49, 1.6), triangle=(81, 1.5), tambourine=(54, .45), wood=(76, .25), castanets=(85, .3), maracas=(70, .25))
def synth(evs, sec):      # evs: (채널, 악기, 음, 시작, 길이)
    d = tempfile.mkdtemp(); m = mido.MidiFile(ticks_per_beat=1000); t = mido.MidiTrack(); m.tracks.append(t); l = []
    for ch, pr, n, a, dur in evs: l += [(a - .05, mido.Message('program_change', channel=ch, program=pr))] * (ch != 9) + [(a, mido.Message('note_on', channel=ch, note=n, velocity=100)), (a + dur, mido.Message('note_off', channel=ch, note=n))]
    l.sort(key=lambda x: x[0]); now = 0
    for a, x in l: t.append(x.copy(time=round((a - now) * 2000))); now += round((a - now) * 2000) / 2000
    m.save(d + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '1', '-R', '0', '-C', '0', '-r', str(SR), '-F', d + '/a.wav', SF2, d + '/a.mid'], check=True, capture_output=True); y, _ = sf.read(d + '/a.wav'); y = y.mean(1); return np.pad(y, (0, max(0, int(sec * SR) - len(y))))
def cut(y, a, n):         # 조용한 앞을 잘라 첫소리를 맞춘다
    s = y[int(a * SR):int((a + n + .15) * SR)]; k = np.argmax(np.abs(s) > np.abs(s).max() * .03); s = s[max(0, k - 40):][:int(n * SR)].copy(); f = int(.06 * SR); s[-f:] *= np.linspace(1, 0, f); return s
def loud(s, r): w = int(.05 * SR); e = np.sqrt(np.convolve(s * s, np.ones(w) / w, 'same')).max(); s = s * r / e; return s * min(1, .95 / np.abs(s).max())
out, at = [], {}; pos = 0; rng = np.random.default_rng(7)
def add(name, s, m=None):
    global pos; g = np.zeros(int(.04 * SR)); at.setdefault(name, []).append([round(pos / SR, 4), round(len(s) / SR, 3)] + ([m] if m is not None else [])); out.extend([s, g]); pos += len(s) + len(g)
head = np.zeros(int(.25 * SR)); head[int(.1 * SR)] = .9; out.append(head); pos = len(head)      # 기기마다 밀리는 만큼을 재는 '딱' (audio.js 의 load)
evs, a = [], .2
for k, (pr, ns, d) in TONE.items():
    for n in ns: evs.append((0, pr, n, a, d + .1)); a += d + 1.2
y = synth(evs, a + 1); i = 0
for k, (pr, ns, d) in TONE.items():
    for n in ns: add(k, loud(cut(y, evs[i][3], d), .2), n); i += 1
evs, a = [], .2
for k, (n, d) in HIT.items(): evs.append((9, 0, n, a, d)); a += d + 1.6
y = synth(evs, a + 1)
for (k, (n, d)), e in zip(HIT.items(), evs): add(k, loud(cut(y, e[3], d), .2 if k not in ('hat', 'maracas') else .12))
# 장구: 북편(쿵)은 낮고 둥글게, 채편(덕)은 높고 또렷하게. 막이 떨리는 비율로 배음을 겹친다
T = lambda n: np.arange(int(n * SR)) / SR; band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def drum(f, dec, n, click, lo, hi, bend): t = T(n); y = sum(g * np.sin(2 * np.pi * np.cumsum(f * r * (1 + bend * np.exp(-t * 45))) / SR) * np.exp(-t / (dec * q)) for r, g, q in [(1, 1, 1), (1.59, .5, .6), (2.14, .28, .45), (2.65, .16, .35)]); return y + click * band(rng.standard_normal(len(t)), lo, hi) * np.exp(-t / .012)
kung = loud(drum(92, .17, .6, .5, 200, 900, .35), .24); deok = loud(drum(410, .06, .35, 2.2, 1500, 6000, .06), .15); L = len(kung)
mix = lambda *l: sum(np.pad(s, (int(a * SR), 0))[:int(.62 * SR)] if len(s) + int(a * SR) >= int(.62 * SR) else np.pad(s, (int(a * SR), int(.62 * SR) - len(s) - int(a * SR))) for a, s in l)
add('kung', kung); add('deok', deok); add('deong', mix((0, kung), (0, deok))); add('gideok', mix((0, deok * .45), (.075, deok)))
add('roll', mix(*[(x, deok * g) for x, g in [(0, .9), (.13, .62), (.235, .46), (.32, .34), (.39, .24)]]))
y = np.concatenate(out); w = tempfile.mkdtemp() + '/n.wav'; sf.write(w, y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-b:a', '80k', OUT + '/notes.mp3'], check=True)
j = json.load(open(OUT + '/sfx.json')); j['notes'] = at; json.dump(j, open(OUT + '/sfx.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(round(pos / SR, 1), '초', os.path.getsize(OUT + '/notes.mp3') // 1024, 'KB')
