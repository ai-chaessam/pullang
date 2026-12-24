# 배경음악 다듬기: 되돌아가는 자리를 찾고, 크기를 맞추고, 앞뒤를 조금씩 겹쳐 넣어 끊기지 않게 한다
# python music.py <원본 폴더> <만든 것을 둘 폴더>
import sys, os, json, subprocess, numpy as np, pyloudnorm, librosa
from multiprocessing import Pool
SR = 44100; PRE = .15
# 이름: (원본, 자르기)  자르기: 0 처음부터 끝까지가 한 바퀴, (가장 짧은, 가장 긴) 되돌아가는 자리를 찾는다
L = {
  'elevator': ('Somewhere_in_the_Elevator', 0), 'morning': ('Good_Morning', 0), 'insect': ('insect_factory', (20, 47)), 'flower': ('flowerbed_fields', 0),
  'hamster': ('AlexBouncy', (24, 60)), 'march': ("March Theme.ogg", 0), 'sky': ('sky_blue_street_bpm165', 0), 'skyfast': ('sky_blue_street_climax', 0), 'funky': ('Funky_House', (24, 64)),
  'wacky': ('wackyworkings', 0), 'carnival': ('carnivalrides.ogg', 0), 'toy': ('toy_soldiers', (40, 110)), 'starlight': ('Starlight City LOOP', 0), 'synesthesia': ('synesthesia', (30, 100)),
  'blossom': ('mountain_remake_bpm140', 0), 'blossomfast': ('climax_remake_bpm155', 0), 'snow': ('Christmas_synths', 0), 'octo': ('Orchestra.mp3', (45, 115)), 'hide': ('musicbox1_spooky_waltz', 0), 'gulp': ('urban_theme_bpm115', 0), 'cook': ('foolsphilosophy', (45, 115)), 'fever': ('fever_stadium_bpm165', 0), 'feverfast': ('fever_stadium_climax', 0), 'road': ('hot_roadway_bpm160', 0), 'roadfast': ('hot_roadway_climax', 0),
}
def load(name):
    f = next(os.path.join(d, x) for d, _, fs in os.walk(sys.argv[1]) for x in fs if name in os.path.join(d, x) and x.endswith(('.ogg', '.mp3', '.wav')))
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).T.astype(float)
def feat(m): return librosa.power_to_db(librosa.feature.melspectrogram(y=m, sr=SR, n_mels=48, hop_length=1024, n_fft=4096), top_db=60)
def seam(y, a, b):                               # b 에서 a 로 돌아갈 때 소리가 얼마나 다르게 바뀌는지: 1 이면 똑같다
    n = int(1.2 * SR); m = y.mean(0); p, q = m[a:a + n], m[b:b + n]; return float(np.corrcoef(p, q)[0, 1]) if len(p) == len(q) else 0
def find(y, lo, hi):
    m = y.mean(0); F = feat(m); F = (F - F.mean(1, keepdims=True)) / (F.std() + 1e-9); W = int(3 * SR / 1024); T = F.shape[1]; best = []
    S = lambda i, j: ((F[:, i:i + W] - F[:, j:j + W]) ** 2).mean()
    for lag in range(int(lo * SR / 1024), min(T - W, int(hi * SR / 1024))):
        d = ((F[:, :T - lag] - F[:, lag:]) ** 2).mean(0); c = np.cumsum(np.r_[0, d]); r = (c[W:] - c[:-W]) / W; k = 43 + r[43:].argmin() if len(r) > 60 else None
        if k is not None: best.append((r[k] - .0008 * lag * 1024 / SR, k, lag))
    s, i, g = min(best); a = (i + W // 2) * 1024; b = a + g * 1024; n = 8192; ref = m[a:a + n]; R = 1500; c = [np.dot(ref, m[b + o:b + o + n]) / (np.linalg.norm(m[b + o:b + o + n]) + 1e-9) for o in range(-R, R)]; return a, b + int(np.argmax(c)) - R, s
def go(k):
    src, cut = L[k]; y = load(src); s = 0
    if cut: a, b, s = find(y, *cut)
    else: a, b = 0, y.shape[1]
    q = seam(y, a, b) if cut else 1; z = y[:, a:b].copy()
    if cut: n = int(.04 * SR); w = np.linspace(0, 1, n); z[:, -n:] = z[:, -n:] * (1 - w) + y[:, a - n:a] * w
    g = 10 ** ((-17 - pyloudnorm.Meter(SR).integrated_loudness(z.T)) / 20); z = np.tanh(z * g * .9) / .9; n = int(PRE * SR); o = np.concatenate([z[:, -n:], z, z[:, :2 * n]], 1); jump = float(abs(z[:, 0] - z[:, -1]).max())
    f = f'{sys.argv[2]}/{k}.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', f], input=o.T.astype(np.float32).tobytes(), check=True)
    e = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6); h = int(.25 * SR); return k, round(z.shape[1] / SR, 5), dict(at=round(a / SR, 2), q=round(q, 2), s=round(float(s), 2), jump=round(jump, 3), end=round(e(z[:, -h:])), start=round(e(z[:, :h])), kb=os.path.getsize(f) // 1000)
if __name__ == '__main__':
    os.makedirs(sys.argv[2], exist_ok=True); want = sys.argv[3:] or list(L)
    with Pool(4) as p: r = list(p.imap(go, want, 1))
    for x in r: print(*x)
    f = sys.argv[2] + '/music.json'; old = json.load(open(f)) if os.path.exists(f) else {}; json.dump({**old, **{k: d for k, d, _ in r}}, open(f, 'w'))
