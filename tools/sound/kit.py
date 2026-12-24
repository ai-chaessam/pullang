# 효과음 만드는 도구: 녹음한 소리(CC0), 사운드폰트 악기(FluidR3), 셈으로 만든 소리를 겹친다
import subprocess, os, glob, tempfile, zlib, numpy as np, mido, pyloudnorm
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'; SRC = os.environ.get('SND', 'sfx')
R = np.random.default_rng(7); _files = None; _meter = pyloudnorm.Meter(SR, block_size=.2)
db = lambda v: 10 ** (v / 20)
def st(x): return np.stack([x, x]) if x.ndim == 1 else x
def pad(x, n): return np.pad(x, ((0, 0), (0, max(0, n - x.shape[1]))))
def mix(*l):                                    # (몇 초, 소리, dB) 를 겹친다
    n = max(int(t * SR) + x.shape[-1] for t, x, _ in l); o = np.zeros((2, n))
    for t, x, g in l: a = int(t * SR); o[:, a:a + x.shape[-1]] += st(x) * db(g)
    return o
def filt(x, lo=0, hi=0, order=2):
    if hi: x = sosfilt(butter(order, hi, 'low', fs=SR, output='sos'), x)
    if lo: x = sosfilt(butter(order, lo, 'high', fs=SR, output='sos'), x)
    return x
def fade(x, a=.002, r=.02):
    x = x.copy(); a, r = (min(x.shape[-1], max(1, int(v * SR))) for v in (a, r)); x[..., :a] *= np.linspace(0, 1, a); x[..., -r:] *= np.linspace(1, 0, r) ** 1.5; return x
def rate(x, k):                                  # 빠르기와 높이를 함께 바꾼다
    n = int(x.shape[-1] / k); i = np.arange(n) * k; j = np.arange(x.shape[-1]); return np.stack([np.interp(i, j, c) for c in st(x)])
def smp(name, a=0, b=None, k=1, lo=0, hi=0, r=.03):   # 녹음한 소리: 앞뒤 빈 곳을 자르고 크기를 1로 맞춘다
    global _files
    if _files is None: _files = {os.path.relpath(f, SRC): f for f in glob.glob(SRC + '/**/*.*', recursive=True) if 'MACOSX' not in f}
    f = min((f for p, f in _files.items() if name in p), key=lambda f: (not f.endswith(('.wav', '.flac')), len(f)))
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).T.astype(float)
    e = abs(y).max(0); i = np.where(e > e.max() * .03)[0]; y = y[:, max(0, i[0] - 40):i[-1] + 400]; y = y[:, int(a * SR):int(b * SR) if b else None]; y = y / (abs(y).max() + 1e-9)
    if k != 1: y = rate(y, k)
    if lo or hi: y = filt(y, lo, hi)
    return fade(y, .001, r)
def env(n, a, d, curve=5): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * curve / d)
def sweep(f0, f1, d, a=.004, curve=4.5, h=(1, .25, .08), vib=0, vr=6, bend=1):     # 높이가 미끄러지는 말랑한 소리
    n = int(d * SR); t = np.linspace(0, 1, n); f = f0 * (f1 / f0) ** (t ** bend) * (1 + vib * np.sin(2 * np.pi * vr * t * d)); p = 2 * np.pi * np.cumsum(f) / SR
    return fade(sum(g * np.sin(p * (i + 1)) for i, g in enumerate(h)) * env(n, a, d, curve), .001, .015)
def noise(d, f0, f1, q=1.2, a=.01, curve=4.5, bend=1):      # 바람: 좁은 띠를 옮겨 가며 거른다
    n = int(d * SR); o = np.zeros((2, n)); H = 512
    for c in range(2):
        x = R.standard_normal(n + 4096); 
        w = np.hanning(2 * H); fr = np.fft.rfftfreq(2 * H, 1 / SR)
        for i in range(0, n - H, H):
            u = (i / n) ** bend; f = f0 * (f1 / f0) ** u; g = np.exp(-(np.log2(np.maximum(fr, 20) / f) * q) ** 2); s = np.fft.irfft(np.fft.rfft(x[i:i + 2 * H] * w) * g)[:n - i]; o[c, i:i + len(s)] += s
    o /= abs(o).max() + 1e-9; return fade(o * env(n, a, d, curve), .002, .03)
def whistle(f0, f1, d, vib=.012, vr=6.5, bend=1):      # 미끄럼 피리
    n = int(d * SR); t = np.linspace(0, 1, n); f = f0 * (f1 / f0) ** (t ** bend) * (1 + vib * np.sin(2 * np.pi * vr * t * d)); p = 2 * np.pi * np.cumsum(f) / SR; b = filt(R.standard_normal(n), 900, 5200) * .05
    return fade((np.sin(p) + .12 * np.sin(2 * p) + .05 * np.sin(3 * p) + b * (1 + np.sin(p))) * np.minimum(1, t * 18), .01, .07)
_cache = {}
def play(prog, notes, tail=1.2, drum=False, bends=()):      # 악기: notes = (몇 초, 음, 길이, 세기)
    m = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); m.tracks.append(tr); ch = 9 if drum else 0; tr.append(mido.Message('program_change', channel=ch, program=prog)); ev = []
    for t, k, d, v in notes: ev += [(t, 1, mido.Message('note_on', channel=ch, note=k, velocity=int(v))), (t + d, 0, mido.Message('note_off', channel=ch, note=k))]
    ev += [(t, 0, mido.Message('pitchwheel', channel=ch, pitch=int(b))) for t, b in bends]; ev.sort(key=lambda e: (e[0], e[1])); last = 0
    for t, _, g in ev: g.time = round((t - last) * 960); last += g.time / 960; tr.append(g)
    end = max(t + d for t, _, d, _ in notes) + tail
    with tempfile.TemporaryDirectory() as D:
        m.save(D + '/a.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '1', '-r', str(SR), '-O', 'float', '-T', 'raw', '-F', D + '/a.raw', SF, D + '/a.mid'], check=True, capture_output=True); y = np.fromfile(D + '/a.raw', np.float32).reshape(-1, 2).T.astype(float)
    y = pad(y, int(end * SR))[:, :int(end * SR)]; return fade(y / (abs(y).max() + 1e-9), .001, .15)
def room(x, wet=-14, d=.9, hi=6500):                     # 울림
    n = int(d * SR); ir = np.stack([R.standard_normal(n) for _ in 'LR']) * np.exp(-np.arange(n) * 6.5 / n); ir[:, :int(.012 * SR)] = 0; ir = filt(ir, 250, hi); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); y = pad(x, x.shape[1] + n); return y + np.stack([fftconvolve(c, i)[:y.shape[1]] for c, i in zip(y, ir)]) * db(wet)
def loud(x):                                             # 귀에 들리는 크기(가장 큰 0.2초)
    y = pad(x, int(.5 * SR)).T; return max(_meter.integrated_loudness(y[i:i + int(.21 * SR)]) for i in range(0, max(1, len(y) - int(.21 * SR)), int(.05 * SR)))
def level(x, target, top=-1):                           # 크기를 맞추고 튀는 곳만 부드럽게 누른다
    i = np.where(abs(x).max(0) > abs(x).max() * .004)[0]; x = fade(x[:, max(0, i[0] - 30):i[-1] + 1], .001, .03); x = x * db(target - loud(x)); t = db(top); a = abs(x); k = t * .7; return np.where(a > k, np.sign(x) * (k + (t - k) * np.tanh((a - k) / (t - k))), x)
