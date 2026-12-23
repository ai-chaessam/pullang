# 말랑 카트의 노을 화산섬을 빚는다.  node tools/blender/kart-path.mjs > path.json 다음에
# python tools/blender/island.py path.json public/models/island.glb public/models/island.json
# 땅: 색 = 제 색 x 그늘, uv = (해가 닿는 정도, 뜨거운 정도).  길: 색 = (해, 그늘, 0), uv = (u, s).  바다: uv.x = 깊이.  용암: uv = 흐르는 결, 색.r = 빠르기
import bpy, sys, json, math, random
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
from clay import lin, save
J = json.load(open(sys.argv[1])); pi = math.pi; rng = np.random.default_rng(7); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
R = np.array([[a if a is not None else np.nan for a in r] for r in J['rows']], float); N = J['N']; L = J['L']; WALL = J['WALL']; GAP = J['GAP']; CAVE = J['CAVE']; DS = L / N
RX, RY, RZ, RR, RB, RG = R.T; SIDE = np.stack([-np.cos(RR), np.sin(RR)], 1)
sm = lambda t: (lambda t: t * t * (3 - 2 * t))(np.clip(t, 0, 1)); mix = lambda a, b, k: a + (b - a) * k
TAB = rng.random((256, 256))
def noise(x, z):
    i, j = np.floor(x).astype(int), np.floor(z).astype(int); f, g = x - i, z - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); q = lambda a, b: TAB[a & 255, b & 255]
    return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), g) * 2 - 1
def fbm(x, z, o=4):
    s, a = 0, .55
    for k in range(o): s = s + a * noise(x * 2 ** k + 17 * k, z * 2 ** k - 9 * k); a *= .5
    return s
VC = (-4, -22); POOL = (-86, 50, 3.4)
CANAL = np.array([(-13, -25, 99, 2.2), (-22, -27, 99, 2.4), (-32, -29, 99, 2.8), (-46, -33, 18, 3.6), (-62, -38, 11.5, 5), (-82, -40, 7.5, 7), (-102, -38, 5.2, 7.5), (-122, -37, 4, 8), (-134, -36, 1.6, 7.5), (-146, -35, -.7, 6), (-160, -34, -2.5, 6)], float)
def near(x, z):
    sh = x.shape; x, z = x.ravel(), z.ravel(); idx = np.empty(len(x), int); w = np.zeros(len(x)); wy = np.zeros(len(x))
    for a in range(0, len(x), 4000):
        d = (x[a:a + 4000, None] - RX) ** 2 + (z[a:a + 4000, None] - RZ) ** 2; idx[a:a + 4000] = d.argmin(1); q = 1 / (d + 160) ** 1.6; w[a:a + 4000] = q.sum(1); wy[a:a + 4000] = (q * RY).sum(1)
    dx, dz = x - RX[idx], z - RZ[idx]; u = dx * SIDE[idx, 0] + dz * SIDE[idx, 1]; d = np.hypot(dx, dz); return idx.reshape(sh), d.reshape(sh), np.where(u < 0, -1, 1).reshape(sh) * d.reshape(sh), (wy / w).reshape(sh)
def canal(x, z):
    best = np.full(x.shape, 1e9); lv = np.zeros(x.shape); hw = np.ones(x.shape)
    for a, b in zip(CANAL, CANAL[1:]):
        ex, ez = b[0] - a[0], b[1] - a[1]; t = np.clip(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez), 0, 1); d = np.hypot(x - a[0] - ex * t, z - a[1] - ez * t); m = d < best; best = np.where(m, d, best); lv = np.where(m, mix(a[2], b[2], t), lv); hw = np.where(m, mix(a[3], b[3], t), hw)
    return best, lv, hw
def height(x, z, cave=True):
    i, d, u, yi = near(x, z); y = RY[i]; s = i * DS; n1, n2, n3 = fbm(x / 42, z / 42), fbm(x / 15 + 40, z / 15), fbm(x / 6, z / 6 + 80, 3); beach = sm((9.5 - y) / 5)
    dd = d + n1 * 9 + n2 * 2; hb = y - .6 + n2 * .35 - sm((dd - 11) / 30) * (y + 4.4); e = (dd - 13 + n3 * 2.4) / 8; hc = mix(y + n2 * 1.8 + .4, -5, sm(e) * .72 + sm(e * 1.7 - .9) * .28); out = mix(hc, hb, beach)
    inn = mix(yi, y, sm(1 - d / 22)) + (n1 * 6 + 2.4 + n2 * 1.8) * sm((d - 9) / 18); dx, dz = x - VC[0], z - VC[1]; r = np.hypot(dx, dz); a = np.arctan2(dz, dx); r = r * (1 + .07 * np.sin(a * 5 + 1) + .05 * n1); t = np.clip(1 - r / 63, 0, 1)
    rough = sm((r - 12) / 16); cone = 74 * t ** 1.66 * (1 + (.17 * np.sin(a * 9 + n1 * 3.5) * t * (1 - t) * 3.6 + .06 * n3) * rough); rim = 74 * (1 - 11 / 63) ** 1.66 + 1.6 * np.sin(a * 3 + .6); cone = np.where(r < 13, mix(rim - 9 * (1 - np.clip(r / 11, 0, 1) ** 2), cone, sm((r - 10) / 3)), cone); inn = inn + cone
    pw = np.hypot(x - POOL[0], z - POOL[1]) + n2 * 3; out = np.where(pw < 31, np.maximum(out, mix(-6, 7.4 + n2 * 1.4, sm((31 - pw) / 7))), out)
    h = np.where(u < 0, inn, out); k = sm((d - WALL - 1.7) / 8.5); h = mix(y - np.clip(u, -10, 10) * RB[i] - .6, h, k)
    if cave: c = (s > CAVE[0]) & (s < CAVE[1]); m = np.minimum(s - CAVE[0], CAVE[1] - s); top = y + 11.6 + 7 * np.sqrt(np.clip(1 - (d / 30) ** 2, 0, 1)) * (.45 + .55 * sm(m / 26)) + n2 * 2.2; h = np.where(c & (d < 34), np.maximum(h, mix(h, top, 1 - sm((d - 10) / 22))), h)
    dc, lv, hw = canal(x, z); lv = np.minimum(lv, h - .8); h = mix(lv - 1.4, h, sm((dc - hw + n3 * .7) / np.where(lv > 15, 2.2, 3.4)))
    dp = np.hypot(x - POOL[0], z - POOL[1]) + n2 * 2.4; h = mix(POOL[2] - 1.5, h, sm((dp - 12) / 5)); return h, i, d, u, r

obs = bpy.context.collection.objects
def put(name, v, f, col, uv, smooth=True):
    uv = np.asarray(uv, float) * (1, -1) + (0, 1)      # glTF 로 나갈 때 v 가 뒤집힌다
    m = bpy.data.meshes.new(name); v = np.asarray(v, float); m.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], [list(map(int, q)) for q in f]); o = bpy.data.objects.new(name, m); obs.link(o); c = m.color_attributes.new('Col', 'BYTE_COLOR' if 0 else 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.concatenate([np.clip(col, 0, 1), np.ones((len(v), 1))], 1).ravel()); w = m.uv_layers.new(name='UV'); li = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', li); w.data.foreach_set('uv', np.asarray(uv, float)[li].ravel())
    m.polygons.foreach_set('use_smooth', [smooth] * len(m.polygons)); m.color_attributes.active_color = c; print(f'{name:8} 점 {len(v):6}  면 {sum(len(q) - 2 for q in f)}')
def normals(v, f):
    v = np.asarray(v, float); f = np.asarray(f); n = np.zeros_like(v); q = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) + (np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 0]]) if f.shape[1] > 3 else 0)
    for k in range(f.shape[1]): np.add.at(n, f[:, k], q)
    return n / np.maximum(1e-9, np.linalg.norm(n, axis=1, keepdims=True))

# ---- 땅
G = 2.0; gx = np.arange(-178, 168 + G, G); gz = np.arange(-166, 182 + G, G); X, Z = np.meshgrid(gx, gz); X = X + rng.uniform(-.3, .3, X.shape); Z = Z + rng.uniform(-.3, .3, Z.shape)
H, I, D, UU, RV = height(X, Z); S = I * DS; nx = len(gx); incave = (S > CAVE[0]) & (S < CAVE[1]); ids = np.arange(H.size).reshape(H.shape)
quad = np.stack([ids[:-1, :-1], ids[1:, :-1], ids[1:, 1:], ids[:-1, 1:]], -1).reshape(-1, 4); hq, cq, dq = H.ravel()[quad], incave.ravel()[quad], D.ravel()[quad]
keep = (hq.max(1) > -4.2) & ~((cq.any(1) & ~cq.all(1)) & (dq.max(1) < 11.6)); quad = quad[keep]; use, inv = np.unique(quad, return_inverse=True); quad = inv.reshape(-1, 4)
# 가파른 네모는 덜 접히는 쪽으로 자른다
pos = np.stack([X.ravel(), H.ravel(), Z.ravel()], 1)[use]; a, b, c, d = (pos[quad[:, k], 1] for k in range(4)); flip = np.abs(a - c) > np.abs(b - d); tri = np.concatenate([np.where(flip[:, None], quad[:, [0, 1, 3]], quad[:, [0, 1, 2]]), np.where(flip[:, None], quad[:, [1, 2, 3]], quad[:, [0, 2, 3]])])
nor = normals(pos, tri); tri = tri if nor[:, 1].mean() > 0 else tri[:, ::-1]; nor = normals(pos, tri)
# 동굴 속: 길을 덮는 바위 천장
cs = np.arange(CAVE[0] - 2.5, CAVE[1] + 3, 2.0); A = 22; cv, cu = [], []
def at(s, u, y):
    t = (s % L) / DS; i = int(t) % N; j = (i + 1) % N; f = t - int(t); q = lambda k: k[i] + (k[j] - k[i]) * f; sx, sz = q(SIDE[:, 0]), q(SIDE[:, 1]); return (q(RX) + sx * u, q(RY) + y - u * q(RB), q(RZ) + sz * u)
for s in cs:
    for k in range(A + 1): t = k / A * pi; w = 1 + .07 * noise(np.array(s / 5), np.array(k * .6)) + .05 * noise(np.array(s / 2.1 + 9), np.array(k * 1.3)); cv.append(at(s, -math.cos(t) * 10.9 * w, -1.2 + 11.4 * math.sin(t) ** .8 * w)); cu.append((s, k))
cv = np.array(cv); cf = np.array([[i * (A + 1) + k, i * (A + 1) + k + 1, (i + 1) * (A + 1) + k + 1, (i + 1) * (A + 1) + k] for i in range(len(cs) - 1) for k in range(A)]); cn = normals(cv, cf); mid = cn[len(cv) // 2 // (A + 1) * (A + 1) + A // 2]
if mid[1] > 0: cf = cf[:, ::-1]; cn = -cn
# 해와 그늘 굽기
SUN = V((-.84, .44, .32)).normalized(); allv = [V(p) for p in pos] + [V(p) for p in cv]; tree = BVHTree.FromPolygons(allv, tri.tolist() + (cf + len(pos)).tolist()); dirs = [V((math.cos(i * 2.39996) * math.sqrt(k), math.sqrt(1 - k), math.sin(i * 2.39996) * math.sqrt(k))) for i in range(22) for k in [(i + .5) / 22]]; jit = [(SUN + V((random.gauss(0, .035), random.gauss(0, .035), random.gauss(0, .035)))).normalized() for _ in range(5)]
def bake(ps, ns, far=40):
    sun, ao = np.zeros(len(ps)), np.zeros(len(ps))
    for q, (p, n) in enumerate(zip(ps, ns)):
        p, n = V(p), V(n); p = p + n * .25; sun[q] = sum(tree.ray_cast(p, j, 400)[0] is None for j in jit) / len(jit); o = 0
        for d in dirs:
            d = (d + n * .55).normalized()
            if d.dot(n) <= 0: o += .5; continue
            h = tree.ray_cast(p, d, far)
            if h[0] is not None: o += 1 - (h[3] / far) ** .7
        ao[q] = 1 - o / len(dirs)
    return sun, ao
sun, ao = bake(pos, nor)
x, y, z = pos.T; rv, dr, sr, ur = RV.ravel()[use], D.ravel()[use], S.ravel()[use], UU.ravel()[use]; n1, n2, n3 = fbm(x / 30, z / 30), fbm(x / 9, z / 9), fbm(x / 3.5, z / 3.5, 3); st = 1 - nor[:, 1]; Cc = lambda c: np.array(lin(c))[None]; M = lambda a, b, k: a + (b - a) * np.clip(k, 0, 1)[:, None]
col = M(Cc('#5fae4c'), Cc('#8fc957'), .5 + n2 * .9 + n1 * .4); col = M(col, Cc('#3f8f56'), sm((n1 - .05) * 3) * .7)
sand = M(Cc('#ffd9a0'), Cc('#f7bd86'), .4 + n2); sand = M(sand, Cc('#c98a68'), sm((.75 - y) / .9)); col = M(col, sand, sm((6.4 + n2 * 1.6 - y) / 1.8)); strata = .5 + .5 * np.sin(y * 1.9 + n2 * 2.2 + n1 * 3); rockc = M(Cc('#a8665f'), Cc('#7d4a60'), strata); rockc = M(rockc, Cc('#d08a66'), sm(n3 * 1.6 - .1) * .5); col = M(col, rockc, sm((st - .20 + n3 * .06) / .13))
vol = np.clip((60 - rv + n2 * 9) / 22, 0, 1) * np.clip((y - 15) / 8, 0, 1); dark = M(Cc('#57384f'), Cc('#3a2540'), .5 + n3 * .8); dark = M(dark, Cc('#7c4a55'), sm(strata * 1.4 - .7) * .55); col = M(col, dark, sm(vol * 1.4))
dc, _, hw = canal(x, z); dp = np.hypot(x - POOL[0], z - POOL[1]); hot = np.maximum(sm(1 - (dc - hw) / 5.5), sm(1 - (dp - 13) / 5)); hot = np.maximum(hot, sm(1 - (rv - 9) / 7) * (y > 30)); col = M(col, Cc('#38222f'), sm(hot * 1.6)); path = sm(1 - (dr - 9) / 2.6) * (y < 40); col = M(col, M(Cc('#e2a878'), Cc('#b9785f'), sm((sr - 190) / 60) * (sr < 640)), path * .75)
put('land', pos, tri, col * (.34 + .66 * ao[:, None] ** 1.1), np.stack([sun, hot], 1))
csun, cao = np.zeros(len(cv)), None; ce = np.array([min(s - cs[0], cs[-1] - s) for s, _ in cu]); cn2 = fbm(cv[:, 0] / 5 + cv[:, 1] / 4, cv[:, 2] / 5); cc = M(Cc('#6a4a8c'), Cc('#3b2a63'), .5 + cn2); cc = M(cc, Cc('#a8665f'), sm(1 - ce / 9)); put('cave', cv, cf, cc * (.55 + .45 * sm(1 - ce / 12))[:, None], np.stack([csun, csun], 1))

# ---- 길: 판판한 가운데와 통통한 테두리
prof = [(-9.5, -3), (-9.35, -.1), (-9.28, .36), (-9.0, .64), (-8.72, .64), (-8.45, .38), (-8.36, 0)]; prof += [(u, 0) for u in (-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2)] + [(-u, h) for u, h in prof[::-1]]; P = len(prof); rows = []
fine = lambda s: any(abs(s - c) < w for c, w in ((74, 9), (GAP[0] - 7, 9), (GAP[1], 4)))
for i in range(N):
    s = i * DS
    if GAP[0] <= s <= GAP[1]: continue
    if i % 2 and not fine(s): continue
    rows.append((s, RX[i], RY[i], RZ[i], RR[i], RB[i], RG[i]))
rows += [tuple(e) for e in J['edge']]; rows.sort(); rows.append((L, *rows[0][1:])); rv_, ruv, rf = [], [], []
for s, rx, ry, rz, rr, rb, rg in rows:
    for u, h in prof: rv_.append((rx - math.cos(rr) * u, ry + rg + h - u * rb, rz + math.sin(rr) * u)); ruv.append((u, s))
for i in range(len(rows) - 1):
    if rows[i][0] < GAP[0] + 1 and rows[i + 1][0] > GAP[1] - 1: continue
    for k in range(P - 1): a = i * P + k; rf.append((a, a + 1, a + P + 1, a + P))
rv_ = np.array(rv_); rf = np.array(rf); rn = normals(rv_, rf)
if rn[P // 2, 1] < 0: rf = rf[:, ::-1]; rn = -rn
rs, ra = bake(rv_, rn, 26); put('road', rv_, rf, np.stack([rs, ra, ra * 0], 1), ruv)

# ---- 바다
cx, cz = -6, 6; rr_ = list(np.arange(66, 196, 3.2)) + [205, 225, 260, 320, 420, 600, 900, 1500]; q = 190; an = np.arange(q) / q * 2 * pi; sx, sz = np.array([cx + np.cos(an) * r for r in rr_]), np.array([cz + np.sin(an) * r for r in rr_]); dep = -height(sx, sz, False)[0]; dep = np.where(np.hypot(sx - cx, sz - cz) > 215, 6, dep)
sf = np.array([[i * q + k, i * q + (k + 1) % q, (i + 1) * q + (k + 1) % q, (i + 1) * q + k] for i in range(len(rr_) - 1) for k in range(q)]); sf = sf[dep.ravel()[sf].max(1) > -1.2]; use2, inv = np.unique(sf, return_inverse=True); sf = inv.reshape(-1, 4); sv = np.stack([sx.ravel(), sx.ravel() * 0, sz.ravel()], 1)[use2]
if normals(sv, sf)[0, 1] < 0: sf = sf[:, ::-1]
put('sea', sv, sf, np.ones((len(sv), 3)), np.stack([np.clip(dep.ravel()[use2], -2, 8), sv[:, 0] * 0], 1))

# ---- 용암: 분화구, 산을 타고 바다까지 흐르는 골, 길 옆 못
lv, lu, lc, lf = [], [], [], []
def disc(x0, z0, y0, r, sp):
    o = len(lv); lv.append((x0, y0, z0)); lu.append((x0 / 6, z0 / 6)); lc.append((sp, 0, 0))
    for j in range(1, 5):
        for k in range(28): t = k / 28 * 2 * pi; p = (x0 + math.cos(t) * r * j / 4, y0, z0 + math.sin(t) * r * j / 4); lv.append(p); lu.append((p[0] / 6, p[2] / 6)); lc.append((sp, 0, 0))
    for k in range(28): lf.append((o, o + 1 + (k + 1) % 28, o + 1 + k, o))
    for j in range(3):
        for k in range(28): a = o + 1 + j * 28 + k; b = o + 1 + j * 28 + (k + 1) % 28; lf.append((a, b, b + 28, a + 28))
cy = float(height(np.array([VC[0] + .1]), np.array([VC[1] + .1]))[0][0]); print('분화구', cy); disc(VC[0], VC[1], cy + 3.2, 11, .15); disc(POOL[0], POOL[1], POOL[2], 16.5, .2)
pts = []; 
for a, b in zip(CANAL, CANAL[1:]):
    n = max(2, int(np.hypot(*(b - a)[:2]) / 2)); pts += [a + (b - a) * k / n for k in range(n)]
pts = np.array(pts + [CANAL[-1]]); ph = height(pts[:, 0], pts[:, 1])[0] + 1.4; ph = np.minimum.accumulate(ph); ln = 0; o = len(lv); W = 7
for i, p in enumerate(pts):
    a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; e = (b - a)[:2] / np.hypot(*(b - a)[:2]); sd = (-e[1], e[0]); ln += np.hypot(*(p - a)[:2]) if i else 0
    for k in range(W): t = k / (W - 1) * 2 - 1; w = p[3] + 1.6; lv.append((p[0] + sd[0] * w * t, ph[i] + .22 * (1 - t * t), p[1] + sd[1] * w * t)); lu.append((t * w / 6, ln / 6)); lc.append((1, 0, 0))
for i in range(len(pts) - 1):
    for k in range(W - 1): a = o + i * W + k; lf.append((a, a + W, a + W + 1, a + 1))
lf = [f if (np.cross(np.subtract(lv[f[1]], lv[f[0]]), np.subtract(lv[f[2]], lv[f[0]]))[1] > 0) else f[::-1] for f in lf]; lf = [tuple(dict.fromkeys(f)) for f in lf]; put('lava', lv, lf, np.array(lc, float), lu)

# ---- 심을 자리
spots = {k: [] for k in ('palm', 'bush', 'rock', 'flower', 'crystal', 'lamp', 'stack')}; q3 = lambda *a: [round(float(v), 2) for v in a]
def ok(x, z, gap): return all((x - a[0]) ** 2 + (z - a[2]) ** 2 > gap ** 2 for k in ('palm', 'rock', 'bush') for a in spots[k])
cand = rng.permutation(len(pos))
for c in cand:
    px, py, pz = pos[c]; d = dr[c]; s0 = st[c]
    if d < 11.4 or dc[c] < hw[c] + 5 or dp[c] < 18 or s0 > .16 or py < .9 or (CAVE[0] - 6 < sr[c] < CAVE[1] + 6 and d < 34 and rng.random() < .6): continue
    k = rng.random(); lowb = py < 8.5
    if k < .30 and len(spots['palm']) < 92 and rv[c] > 50 and ok(px, pz, 6.2) and (d < 34 or rng.random() < .25): spots['palm'].append(q3(px, py - .3, pz, rng.uniform(.85, 1.35), rng.uniform(0, 6.28)))
    elif k < .48 and len(spots['bush']) < 110 and not (py < 3.6) and rv[c] > 44 and ok(px, pz, 3.4): spots['bush'].append(q3(px, py - .1, pz, rng.uniform(.8, 1.7), rng.uniform(0, 6.28)))
    elif k < .60 and len(spots['rock']) < 90 and ok(px, pz, 4): spots['rock'].append(q3(px, py - .25, pz, rng.uniform(.6, 1.9), rng.uniform(0, 6.28)))
    elif k < .95 and len(spots['flower']) < 220 and py > 4 and rv[c] > 46 and d < 30: spots['flower'].append(q3(px, py, pz, rng.uniform(.8, 1.4), rng.uniform(0, 6.28)))
for k, s in enumerate(np.arange(CAVE[0] + 4, CAVE[1] - 2, 3.4)): e = 1 if k % 2 else -1; p = at(s, e * 9.9, .1); spots['crystal'].append(q3(*p, rng.uniform(.8, 1.7), e)); 
for s in np.arange(6, L - 2, 13.4):
    if GAP[0] - 3 < s < GAP[1] + 3: continue
    for e in (-1, 1): p = at(s, e * 8.86, .5); i = int(s / DS) % N; spots['lamp'].append(q3(p[0], p[1] + (0 if np.isnan(RG[i]) else RG[i]), p[2], s, e))
for a, r_, h in ((.25, 178, 1.5), (1.35, 205, 1), (2.5, 212, 1.7), (3.3, 230, 1.1), (4.15, 214, 1.6), (4.6, 196, .9), (5.3, 226, 1.9), (5.95, 200, 1.2)): spots['stack'].append(q3(cx + math.cos(a) * r_, -2, cz + math.sin(a) * r_, h, a * 3))
json.dump(spots, open(sys.argv[3], 'w'), separators=(',', ':')); print({k: len(v) for k, v in spots.items()}); save(sys.argv[2])
