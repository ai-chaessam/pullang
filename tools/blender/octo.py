# 대왕 문어 대소동의 바닷속 옛 왕국과 대왕 문어를 빚어 GLB로 내보낸다.   python tools/blender/octo.py public/models/octo.glb [모양 이름…]
# 색 = 제 색 x 그늘.  uv.x: 1 제 색, 0 게임에서 입힌 색, 2 제 색으로 빛남, -1 입힌 색으로 빛남.  앞은 +z, 위는 +y
import bpy, sys, math, random
from clay import V, Clay, lin, mix, smooth, save
out = sys.argv[1]; only = sys.argv[2:]; pi = math.pi; random.seed(8)
bpy.ops.wm.read_factory_settings(use_empty=True)
ORANGE, DEEP, SPOT, CREAM, PEACH, BROWN, GOLD, GOLD2, GEM, SHELL, INK, W1 = map(lin, ('#ff6a1a', '#ee3d16', '#b8160f', '#ffdf9e', '#ff8458', '#4a1712', '#ffc21f', '#d98a0c', '#12b886', '#fff0d2', '#14090c', '#fffaf0'))
STONE, STONE2, MOSS, SAND, WOOD, WOOD2, WOOD3, SAIL, BLUE, BLUE2, BELLY, GREEN, GREEN2 = map(lin, ('#b9c7bd', '#7f9a98', '#4f9a78', '#f0dcae', '#8a5a3a', '#5c3a2a', '#b98452', '#d9d2b8', '#2f7fd6', '#1c55a8', '#eef4f0', '#3fae6a', '#1f7d58'))
OWN, TINT, GLOW, TGLOW = 1, 0, 2, -1; W = (1, 1, 1); dim = lambda c, k: tuple(x * k for x in c); cs, sn = math.cos, math.sin
want = lambda *n: not only or any(x in only for x in n)
def n3(x, y, z): return (sn(x * 1.7 + 1.3 * sn(z * 1.1)) + sn(y * 1.9 + 1.7 * sn(x * .9 + 2)) + sn(z * 1.6 + 1.1 * sn(y * 1.3 + 4))) / 3
def bake(k, dist, dark, rays=28, floor=None, cool=.22):      # 그늘은 바닷빛이 돌게
    ao = k.shade(dist, rays, dark=0, floor=floor); k.c = [c if u in (GLOW, TGLOW) else (c[0] * (s ** (1 + cool)), c[1] * s, c[2] * (s ** (1 - cool))) for a, c, u in zip(ao, k.c, k.u) for s in [dark + (1 - dark) * a]]
def spin(k, prof, seg=32, o=(0, 0, 0), wob=None, ax=None):
    X, Y, Z = ax or (V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))); rows = []
    for r, y, c, m in prof:
        if r < 1e-4: rows.append([k.add(V(o) + Y * y, c, m)] * seg); continue
        rows.append([k.add(V(o) + X * (cs(q) * r * w) + Y * y + Z * (sn(q) * r * w), c, m) for q in (j / seg * 2 * pi for j in range(seg)) for w in [wob(q, y) if wob else 1]])
    k.grid(rows, True)
def tube(k, pts, rad, col, m, sec=10, flat=1, ref=(0, 0, 1)):
    pts = [V(p) for p in pts]; rows = []; n = len(pts); ref = V(ref)
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); a = d.cross(ref); a = (a if a.length > .05 else d.cross(V((1, 0, 0)))).normalized(); b = d.cross(a); u = i / (n - 1); rows.append([k.add(p + (a * cs(q) + b * sn(q) * flat) * rad(u), col(u) if col.__code__.co_argcount == 1 else col(u, q), m) for q in (j / sec * 2 * pi for j in range(sec))])
    for i in range(n - 1):
        for j in range(sec): f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m0 = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m0.dot(k.v[f[0]] - pts[i]) > 0 else f[::-1])
    if (pts[0] - pts[-1]).length > 1e-3:
        for i, s in ((0, -1), (n - 1, 1)): d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized() * s; k.out = lambda p, d=d: d; c = k.add(pts[i] + d * rad(i / (n - 1)) * .45, col(i / (n - 1)) if col.__code__.co_argcount == 1 else col(i / (n - 1), 0), m); k.grid([[c] * sec, rows[i]], True)
def curve(P, n):                                 # 점들을 지나는 매끄러운 줄
    P = [V(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; r = []
    for i in range(n + 1):
        t = i / n * (len(P) - 3); j = min(len(P) - 4, int(t)); t -= j; a, b, c, d = P[j:j + 4]; r.append(b * .5 * 2 + ((c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return r
def lump(k, c, h, col, m=OWN, yaw=0, bump=0, seg=20, rings=12, tilt=0, power=4, roll=0):
    c = V(c); ax, ay, az = V((cs(yaw), 0, -sn(yaw))), V((0, 1, 0)), V((sn(yaw), 0, cs(yaw))); rows = []
    if tilt: ax, ay = ax * cs(tilt) + ay * sn(tilt), ay * cs(tilt) - ax * sn(tilt)
    if roll: ay, az = ay * cs(roll) + az * sn(roll), az * cs(roll) - ay * sn(roll)
    e = 2 / power; pw = lambda t: math.copysign(abs(t) ** e, t); k.out = lambda p: p - c; s = random.uniform(0, 90)
    for i in range(rings + 1):
        a = pi * i / rings; row = []
        for j in range(seg):
            if i in (0, rings) and j: row.append(row[0]); continue
            b = 2 * pi * (j + .5) / seg; x, y, z = pw(sn(a)) * pw(cs(b)), pw(cs(a)), pw(sn(a)) * pw(sn(b)); w = 1 + bump * n3(x * 3 + s, y * 3 + s, z * 3 - s); p = c + ax * x * h[0] * w + ay * y * h[1] * w + az * z * h[2] * w; row.append(k.add(p, col(p, x, y, z) if callable(col) else col, m))
        rows.append(row)
    k.grid(rows, True)
def loft(k, S, col, m=OWN, seg=24, power=2):     # 앞뒤(z)로 이어지는 몸통.  S = [(z, x, y, 옆 반지름, 위 반지름, 아래 반지름)]
    rows = []; e = 2 / power; pw = lambda t: math.copysign(abs(t) ** e, t); k.out = lambda p: p - V((0, S[len(S) // 2][2], max(S[-1][0], min(S[0][0], p.z)) if S[0][0] > S[-1][0] else max(S[0][0], min(S[-1][0], p.z))))
    for z, x, y, rx, ru, rd in S:
        if rx < 1e-4: rows.append([k.add((x, y, z), col(x, y, z, 0), m)] * seg); continue
        rows.append([k.add((x + pw(cs(q)) * rx, y + pw(sn(q)) * (ru if sn(q) > 0 else rd), z), col(x + cs(q) * rx, y + sn(q), z, sn(q)), m) for q in (j / seg * 2 * pi for j in range(seg))])
    k.grid(rows, True)

# ---------------- 대왕 문어 ----------------
sph = lambda c, r: (V(c), V(r))
def ell(p, c, r): q = V(((p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z)); l = q.length; g = V((q.x / r.x, q.y / r.y, q.z / r.z)).length; return l * (l - 1) / max(1e-6, g) if g > 1e-6 else -min(r)
def smin(a, b, k): h = max(0, min(1, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h)
def star(k, O, sdf, col, seg, rings, m=OWN, far=9):      # 가운데 O 에서 사방으로 쏘아 겉면을 찾는다
    O = V(O); rows = []; k.out = lambda p: p - O
    for i in range(rings + 1):
        a = pi * i / rings; row = []
        for j in range(seg):
            if i in (0, rings) and j: row.append(row[0]); continue
            b = 2 * pi * j / seg; d = V((sn(a) * sn(b), cs(a), sn(a) * cs(b))); lo, hi = 0, far
            for _ in range(22):
                mid = (lo + hi) / 2
                if sdf(O + d * mid) < 0: lo = mid
                else: hi = mid
            p = O + d * lo; row.append(k.add(p, col(p, d), m))
        rows.append(row)
    k.grid(rows, True)
R_ = random.Random(3); SPOTS = [(V((sn(a) * cs(e), sn(e), cs(a) * cs(e))), r) for a, e, r in ((.95, .75, .22), (-.62, .98, .17), (.15, 1.05, .15), (.55, 1.2, .10), (-1.25, .55, .20), (1.5, .35, .17), (2.1, .8, .26), (-2.0, .85, .27), (2.9, .45, .28), (-2.75, .30, .22), (-2.6, 1.05, .16), (2.45, .05, .19), (-1.75, .10, .16), (1.85, -.05, .10), (3.1, 1.15, .18), (-.28, .72, .07), (.62, .52, .07), (-3.05, -.08, .14), (1.12, .22, .08), (-1.0, .98, .08))]
HC = V((0, 4.15, -.35)); EYE = [V((s * 1.22, 3.50, 2.42)) for s in (-1, 1)]; ER = .98
if want('head'):
    MAN = sph((0, 4.25, -.55), (3.30, 2.78, 3.20)); FACE = sph((0, 2.75, .25), (2.95, 2.05, 2.80)); CH = [sph((s * 2.02, 2.42, 2.18), (.80, .62, .52)) for s in (-1, 1)]; BROW = [sph((s * 1.25, 4.42, 2.10), (1.15, .42, .60)) for s in (-1, 1)]
    def sdf(p):
        d = smin(ell(p, *MAN), ell(p, *FACE), 1.0)
        for b in BROW: d = smin(d, ell(p, *b), .5)
        for c in CH: d = smin(d, ell(p, *c), .16)
        return d
    def col(p, d):
        n = (p - HC).normalized(); h = smooth((p.y - 1.2) / 3.2); c = mix(mix(ORANGE, CREAM, .55 * smooth((2.1 - p.y) / 1.5) * smooth((p.z + 1.5) / 3)), ORANGE, h); c = mix(c, DEEP, .75 * smooth((p.y - 4.2) / 2.6) + .4 * smooth((-p.z - .5) / 3)); s = 0
        for o, r in SPOTS: q = math.acos(max(-1, min(1, n.dot(o)))) * (1 + .10 * n3(n.x * 5, n.y * 5, n.z * 5)); s = max(s, 1 - smooth((q - r * .92) / .035))
        c = mix(c, SPOT, s * .86); ck = max(1 - smooth((ell(p, *x) + .10) / .10) for x in CH); return mix(c, PEACH, ck * .9)
    k = Clay(lambda p: p); star(k, (0, 3.4, 0), sdf, col, 132, 96); bake(k, 1.6, .5, 36); k.done('head')
if want('skirt'):                                # 다리가 돋아나는 아랫몸. 다리 방향은 게임의 armA 와 같다
    L8 = [sph((sn(a) * 2.15, .95, cs(a) * 2.15), (1.22, 1.12, 1.22)) for a in ((n + .5) * pi / 4 for n in range(8))]; MID = sph((0, 1.7, 0), (2.5, 1.75, 2.45))
    def sdf(p):
        d = ell(p, *MID)
        for b in L8: d = smin(d, ell(p, *b), .55)
        return d
    def col(p, d):
        t = min(abs(((math.atan2(p.x, p.z) / (pi / 4) - .5 + .5) % 1) - .5) * 2, 1); return mix(mix(ORANGE, CREAM, .85 * smooth((1.25 - p.y) / 1.1) * (1 - .55 * t)), DEEP, .25 * smooth((p.y - 1.6) / 1.2))
    k = Clay(lambda p: p); star(k, (0, 1.1, 0), sdf, col, 128, 40); bake(k, 1.5, .42, 32, 0); k.done('skirt')
if want('arm'):                                  # y 0(뿌리) ~ 1(끝). x 옆, z 등(+)과 배(-). 게임에서 줄을 따라 구부린다. 뿌리 반지름 1
    N, SEC, LEN = 64, 20, 12.0; th = lambda t: (1.0 - .30 * smooth(t / .25)) * (1 - .82 * t ** 1.25) * (1 if t < .97 else math.sqrt(max(.02, 1 - ((t - .97) / .031) ** 2))); k = Clay(lambda p: V((p.x, 0, p.z))); rows = []; rr = random.Random(4)
    dots = [(t, q, r) for t, q, r in ((.10, .5, .26), (.17, -.6, .22), (.25, .15, .24), (.31, .95, .17), (.34, -.75, .2), (.42, .3, .19), (.48, -.45, .16), (.53, .85, .13), (.57, .05, .14), (.64, -.6, .12), (.69, .5, .10), (.75, -.1, .10), (.82, .5, .07), (.87, -.4, .06))]
    for i in range(N + 1):
        t = i / N; r = th(t); row = []
        for j in range(SEC):
            q = j / SEC * 2 * pi; x, z = sn(q), cs(q); belly = smooth((-z - .12) / .42); c = mix(mix(ORANGE, DEEP, .55 * smooth(z) + .35 * t), CREAM, belly); s = 0
            for a, b, w in dots: u = (t - a) * LEN / r; v = (((q - b + pi) % (2 * pi)) - pi); s = max(s, 1 - smooth((math.hypot(u, v) - w * 1.9) / .16))
            row.append(k.add((x * r, t, z * r * (.92 if z < 0 else 1)), mix(c, SPOT, s * .82 * (1 - belly)), OWN))
        rows.append(row)
    k.grid(rows, True); k.out = lambda p: V((0, 1, 0)); tip = k.add((0, 1.004, 0), DEEP, OWN); k.grid([rows[-1], [tip] * SEC], True)
    t = .10
    while t < .93:                               # 빨판: 두 줄로 어긋나게
        for s in (-1, 1):
            r = th(t); w = r * .36; a = s * .52 * (1 if t < .8 else .7); c = V((sn(a) * r * .97, t + (.0 if s > 0 else w * .9 / LEN), -cs(a) * r * .90)); n = V((sn(a), 0, -cs(a))); x = V((-n.z, 0, n.x)); rows = []; k.out = lambda p, c=c: V((p.x - c.x, (p.y - c.y) * LEN, p.z - c.z))
            for rad, up, cc in ((1.0, -.25, dim(CREAM, .75)), (1.04, .12, CREAM), (.92, .42, W1), (.70, .50, W1), (.50, .30, dim(CREAM, .86)), (.36, .04, dim(PEACH, .72))): rows.append([k.add(c + x * (cs(b) * w * rad) + V((0, sn(b) * w * rad / LEN, 0)) + n * (up * w), cc, OWN) for b in (j / 9 * 2 * pi for j in range(9))])
            rows.append([k.add(c + n * (-.02 * w), dim(PEACH, .6), OWN)] * 9); f0 = len(k.f); k.grid(rows, True)
        t += th(t) * .80 / LEN * 1.0
    k.done('arm')
if want('eye'):                                  # 눈알(앞이 +z), 어질어질한 눈, 눈꺼풀, 눈썹, 입
    k = Clay(lambda p: p); IR, IR2 = lin('#ffc400'), lin('#e87a00'); rows = []
    for i in range(41):
        a = pi * (i / 40) ** 1.25; row = []
        for j in range(36):
            if i in (0, 40) and j: row.append(row[0]); continue
            b = j / 36 * 2 * pi; d = V((sn(a) * cs(b), sn(a) * sn(b), cs(a))); c = INK if a < .30 else mix(IR, IR2, smooth((.62 - a) / .3)) if a < .60 else dim(IR2, .55) if a < .66 else W1; g = 1 if a < .30 else 2 if a < .60 else OWN; row.append(k.add(d * 1.0, c, GLOW if a < .66 else OWN))
        rows.append(row)
    k.grid(rows, True)
    for x, y, r in ((.24, .30, .15), (-.16, -.24, .07)): n = V((x, y, math.sqrt(1 - x * x - y * y))); a = n.cross(V((0, 1, 0))).normalized(); b = n.cross(a); k.out = lambda p, n=n: n; c = k.add(n * 1.012, W, GLOW); k.grid([[c] * 14, [k.add((n * 1.008 + (a * cs(q) + b * sn(q)) * r), W, GLOW) for q in (j / 14 * 2 * pi for j in range(14))]], True)
    k.done('eye')
    k = Clay(lambda p: p); rows = []
    for i in range(61):
        a = pi * (i / 60) ** 1.1; row = []
        for j in range(60):
            if i in (0, 60) and j: row.append(row[0]); continue
            b = j / 60 * 2 * pi; d = V((sn(a) * cs(b), sn(a) * sn(b), cs(a))); s = sn(b + a * 9.5); row.append(k.add(d, mix(INK, W1, smooth(s * 2.4 + .5)) if a < 1.12 else W1, GLOW if a < 1.12 else OWN))
        rows.append(row)
    k.grid(rows, True); k.done('dizzy')
    k = Clay(lambda p: p); rows = []             # 눈꺼풀: 위쪽 반. x 축을 돌려 감고 뜬다
    for i in range(15):
        a = pi / 2 * i / 14; rows.append([k.add(V((sn(b) * cs(a - pi / 2 + pi / 2) if 0 else cs(b), 0, 0)) * 0 + V((cs(b), sn(b) * cs(a) * 0 + sn(b) * sn(a), sn(b) * cs(a))) * 1.075, mix(ORANGE, DEEP, .35 + .3 * (i / 14)), OWN) for b in (j / 24 * pi for j in range(25))])
    k.grid(rows); tube(k, [V((cs(b), 0, sn(b))) * 1.085 for b in (j / 24 * pi for j in range(25))], lambda u: .05, lambda u: mix(ORANGE, DEEP, .5), OWN, 8, ref=(0, 1, 0)); k.done('lid')
    k = Clay(lambda p: p); tube(k, curve([(-.95, -.12, -.25), (-.4, .13, .02), (.25, .16, .02), (.95, -.10, -.30)], 18), lambda u: .20 * (sn(pi * (.12 + .82 * u)) ** .6), lambda u: BROWN, OWN, 12, .85); k.done('brow')
    k = Clay(lambda p: p); Z = (V((1, 0, 0)), V((0, 0, 1)), V((0, 1, 0))); LIP, LIP2, DK = PEACH, mix(PEACH, ORANGE, .6), lin('#5c0d12'); spin(k, [(.62, -.5, LIP2, OWN), (.50, -.05, LIP2, OWN), (.47, .22, LIP, OWN), (.60, .42, LIP, OWN), (.66, .55, LIP, OWN), (.62, .68, mix(LIP, W, .12), OWN), (.48, .73, LIP, OWN), (.36, .64, dim(LIP, .7), OWN), (.31, .4, DK, OWN), (.28, .1, dim(DK, .4), OWN), (0, .05, dim(DK, .3), OWN)], 32, ax=Z); k.done('mouth')
if want('crown'):
    k = Clay(lambda p: V((p.x, 0, p.z))); SEG = 100; top = lambda q: .62 + .62 * (max(0, abs(cs(q * 2.5))) ** 1.4); G = lambda y: mix(GOLD2, GOLD, smooth(.35 + y)); inn = []
    rows = [[k.add((sn(q) * (r + .16 * h * top(q)), y0 + h * top(q), cs(q) * (r + .16 * h * top(q))), G(h), OWN) for q in (j / SEG * 2 * pi for j in range(SEG))] for r, y0, h in ((1.22, 0, 0), (1.22, 0, .3), (1.22, 0, .65), (1.22, 0, 1), (1.14, .02, 1.0))]; k.grid(rows, True); k.out = lambda p: V((-p.x, 0, -p.z)); k.grid([rows[-1]] + [[k.add((sn(q) * (1.12 + .16 * h * top(q)), h * top(q), cs(q) * (1.12 + .16 * h * top(q))), dim(GOLD2, .8), OWN) for q in (j / SEG * 2 * pi for j in range(SEG))] for h in (.6, 0)], True)
    for y, t in ((.03, .115), (.30, .055)): tube(k, [(sn(q) * (1.25 + y * .1), y, cs(q) * (1.25 + y * .1)) for q in (j / 64 * 2 * pi for j in range(65))], lambda u: t, lambda u: GOLD, OWN, 10, ref=(0, 1, 0))
    for i in range(5): q = i / 5 * 2 * pi; k.out = lambda p: p - V((sn(q) * 1.46, 1.36, cs(q) * 1.46)); k.ball((sn(q) * 1.45, 1.38, cs(q) * 1.45), (.19, .19, .19), GOLD, OWN, 18, 12)
    for i in range(1, 5):                        # 초록 보석
        q = i / 5 * 2 * pi; n = V((sn(q), 0, cs(q))); c = n * 1.34 + V((0, .62, 0)); tube(k, [c + (V((n.z, 0, -n.x)) * cs(b) + V((0, 1, 0)) * sn(b)) * .20 for b in (j / 20 * 2 * pi for j in range(21))], lambda u: .05, lambda u: GOLD, OWN, 7, ref=n); lump(k, c, (.17, .19, .11), lambda p, x, y, z: mix(dim(GEM, .8), mix(GEM, W, .6), smooth(y * .9 + z * .3)), GLOW, yaw=q, power=2.2, seg=16, rings=10)
    c = V((0, .34, 1.36)); rows = []; k.out = lambda p: V((0, .1, 1))       # 앞에 붙은 조가비
    for i in range(9):
        u = i / 8; rows.append([k.add(c + V((sn(b) * .62 * u * (1 + .05 * abs(cs(b * 6.5)) * u), cs(b) * .74 * u * (1 + .07 * abs(cs(b * 6.5)) * u), .10 + .16 * sn(pi * (.15 + .75 * u)) + .055 * u * cs(b * 13))), mix(dim(SHELL, .82), SHELL, .5 + .5 * cs(b * 13)), OWN) for b in (-1.18 + j / 52 * 2.36 for j in range(53))])
    k.grid(rows); lump(k, c + V((0, .02, .10)), (.20, .09, .12), SHELL, power=2.5, seg=14, rings=8); bake(k, .7, .5, 24); k.done('crown')

# ---------------- 도와주는 고래와 바다 친구들 ----------------
def fin(k, P, w, col, m=OWN, n=14, thick=.10, ref=(0, 1, 0), sec=12): Q = curve(P, n); tube(k, Q, lambda u: w(u), col, m, sec, thick, ref)
if want('whale'):                                # 길이 약 13. 머리가 +z
    k = Clay(lambda p: p); S = []; prof = [(6.3, 0, .02), (6.2, .1, .75), (5.8, .15, 1.45), (5.1, .2, 2.05), (4, .25, 2.5), (2.6, .3, 2.72), (1, .3, 2.7), (-.8, .3, 2.45), (-2.4, .4, 1.95), (-3.9, .6, 1.35), (-5.1, .85, .85), (-6.0, 1.1, .55), (-6.6, 1.3, .32), (-6.9, 1.4, 0)]
    for a, b in zip(prof, prof[1:]):
        for t in (0, .34, .67): S.append(tuple(a[i] + (b[i] - a[i]) * t for i in range(3)))
    S.append(prof[-1]); groove = lambda x, y, z, q: max(0, -q - .1) * smooth((z + .5) / 2)
    def wc(x, y, z, q): b = smooth((-.12 - q + .10 * sn(z * .9)) / .10); g = .5 + .5 * cs(x * 11); return mix(mix(BLUE, BLUE2, .55 * smooth(q)), mix(BELLY, dim(lin('#bcd6e6'), 1), .8 * (1 - smooth(g * 2.4)) * smooth((z + .8) / 2)), b)
    loft(k, [(z, 0, y, r * 1.08, r * .96, r * .98) for z, y, r in S], wc, seg=64)
    for s in (-1, 1):
        fin(k, [(s * 2.1, -.7, 2.2), (s * 3.4, -1.3, 1.3), (s * 4.5, -1.6, -.2), (s * 4.9, -1.6, -1.4)], lambda u: 1.05 * sn(pi * (.16 + .80 * u)) ** .8, lambda u: mix(BLUE, BLUE2, u * .7), thick=.16); fin(k, [(0, 1.45, -6.5), (s * 1.0, 1.7, -7.1), (s * 2.1, 1.85, -7.9), (s * 2.7, 1.75, -8.7)], lambda u: .85 * sn(pi * (.2 + .76 * u)) ** .8, lambda u: mix(BLUE, BLUE2, u * .8), thick=.17)
        c = V((s * 2.02, .55, 4.25)); k.out = lambda p: p - c; k.ball(c, (.34, .42, .42), INK, GLOW, 18, 12); k.ball(c + V((s * .24, .14, .16)), (.12, .13, .13), W, GLOW, 10, 7); tube(k, curve([(s * 2.36, -.35, 3.1), (s * 2.10, -.42, 4.4), (s * 1.35, -.30, 5.55)], 12), lambda u: .055, lambda u: dim(BLUE2, .45), OWN, 6); lump(k, c + V((s * .10, -.62, .18)), (.10, .20, .34), PEACH, power=2.2, seg=12, rings=8)
    fin(k, [(0, 2.6, -1.0), (0, 3.4, -1.9), (0, 3.7, -2.7)], lambda u: .8 * (1 - u * .75), lambda u: BLUE2, thick=.18, ref=(1, 0, 0), n=8); lump(k, (0, 2.62, 3.1), (.42, .16, .42), dim(BLUE2, .6), power=2.4, seg=14, rings=8)
    bake(k, 1.5, .55, 24); k.done('whale')
if want('fish'):
    k = Clay(lambda p: p); prof = [(.62, 0), (.60, .07), (.54, .15), (.44, .23), (.30, .29), (.175, .32), (.17, .322), (.03, .325), (.02, .324), (-.14, .28), (-.28, .21), (-.4, .14), (-.52, .09), (-.58, 0)]
    loft(k, [(z, 0, 0, r * .52, r, r) for z, r in prof], lambda x, y, z, q: mix(W, dim(W, .82), smooth(q)) if abs(z - .10) > .075 else (1.9, 1.9, 1.8), TINT, 18)
    [fin(k, [(0, 0, -.44), (0, s * .13, -.60), (0, s * .30, -.80), (0, s * .40, -.98)], lambda u: .07 + .12 * sn(pi * min(1, .1 + u * .85)) * (1 - .3 * u), lambda u: mix(W, dim(W, .75), u), TINT, 9, .22, (1, 0, 0), 10) for s in (-1, 1)]; fin(k, [(0, .27, .26), (0, .40, .06), (0, .42, -.16), (0, .28, -.36)], lambda u: .04 + .10 * sn(pi * min(1, .08 + u * .9)), lambda u: dim(W, .8), TINT, 8, .3, (1, 0, 0), 10); [fin(k, [(s * .15, -.10, .18), (s * .30, -.18, .02), (s * .38, -.22, -.14)], lambda u: .03 + .08 * sn(pi * min(1, .1 + u * .85)), lambda u: dim(W, .8), TINT, 7, .3, (0, 1, 0), 7) for s in (-1, 1)]
    for s in (-1, 1): k.ball((s * .125, .07, .38), (.045, .07, .07), W, OWN, 8, 6); k.ball((s * .155, .07, .40), (.03, .042, .042), INK, OWN, 8, 6)
    k.done('fish')
if want('turtle'):
    k = Clay(lambda p: p); SK, SH, SH2 = lin('#7cc46a'), lin('#b5763a'), lin('#5f7f3a')
    def tc(p, x, y, z): a = 9; n = V((x, 0, z)); l = n.length; c = math.floor((math.atan2(x, z) / pi + 1) * 3); e = min(abs(((math.atan2(x, z) / pi + 1) * 3) % 1 - 0), abs(((math.atan2(x, z) / pi + 1) * 3) % 1 - 1)) * l; g = min(e * 1.2, abs(l - .52) * 1.4); return SH2 if y < -.05 else mix(dim(SH2, .7), mix(SH, lin('#e0a552'), .35 * ((c * 7) % 3) / 2 + (.3 if l < .52 else 0)), smooth((g - .03) / .07))
    lump(k, (0, .12, 0), (1.05, .55, 1.25), tc, power=2.3, seg=60, rings=30); lump(k, (0, -.05, 0), (1.12, .18, 1.32), mix(SH2, SH, .3), power=2.6, seg=30, rings=10); lump(k, (0, .12, 1.62), (.36, .34, .44), SK, power=2.2, seg=20, rings=14)
    for s in (-1, 1): fin(k, [(s * .7, -.05, .75), (s * 1.5, -.02, .85), (s * 2.1, .0, .3), (s * 2.35, .02, -.35)], lambda u: .36 * sn(pi * (.2 + .74 * u)) ** .7, lambda u: mix(SK, SH2, u * .4), OWN, 10, .28); fin(k, [(s * .6, -.05, -.95), (s * 1.0, -.03, -1.45), (s * 1.1, -.02, -1.8)], lambda u: .26 * sn(pi * (.25 + .7 * u)) ** .7, lambda u: SK, OWN, 7, .3); k.ball((s * .29, .22, 1.82), (.07, .10, .10), INK, GLOW, 10, 7); k.ball((s * .33, .26, 1.86), (.03, .035, .035), W, GLOW, 7, 5)
    bake(k, .6, .55, 20); k.done('turtle')
if want('jelly'):
    k = Clay(lambda p: p); spin(k, [(0, .72, W, TINT), (.30, .68, W, TINT), (.56, .52, W, TINT), (.72, .26, W, TINT), (.76, .02, dim(W, .9), TINT), (.70, -.06, dim(W, .8), TINT), (.5, .06, dim(W, .65), TINT), (0, .16, dim(W, .6), TINT)], 28, wob=lambda q, y: 1 + .05 * cs(q * 8) * (1 if y < .3 else 0))
    for i in range(8): q = i / 8 * 2 * pi; tube(k, [(cs(q) * .52 + .06 * sn(j * 1.1 + i), .02 - j * .2, sn(q) * .52 + .06 * cs(j * 1.3 + i)) for j in range(9)], lambda u: .05 * (1 - u * .7), lambda u: dim(W, .95), TINT, 5)
    for s in (-1, 1): k.ball((s * .24, .26, .68), (.06, .085, .05), INK, OWN, 8, 6)
    k.done('jelly')

# ---------------- 옛 왕국 ----------------
mossy = lambda base: lambda p, x, y, z: mix(mix(base, STONE2, .5 + .5 * n3(p.x * 2.1, p.y * 2.3, p.z * 2.2)), MOSS, .75 * smooth((n3(p.x * 1.2 + 4, p.y * 1.1, p.z * 1.3) + y * .8 - .35) / .35))
def pillar(k, base, H, broken, X=V((1, 0, 0)), Y=V((0, 1, 0)), Z=V((0, 0, 1))):
    seg = 64; ax = (X, Y, Z); flute = lambda q, y: 1 - .055 * (abs(sn(q * 8)) ** .6 < .55); prof = []; b = V(base); n = 14
    for i in range(n + 1): y = H * i / n; prof.append((.78 * (1 - .10 * i / n), y, mix(mix(STONE, STONE2, .5 + .5 * n3(i * .9, base[0], 2)), MOSS, .5 * smooth(1 - i / 4)), OWN))
    k.out = lambda p: (p - b) - Y * (p - b).dot(Y); rows = []
    for i, (r, y, c, m) in enumerate(prof): rows.append([k.add(b + X * (cs(q) * r * flute(q, y)) + Z * (sn(q) * r * flute(q, y)) + Y * (y + (.32 * n3(cs(q) * 2 + base[2], sn(q) * 2, 1) if broken and i == n else 0)), c, m) for q in (j / seg * 2 * pi for j in range(seg))])
    k.grid(rows, True); k.out = lambda p: Y; t = k.add(b + Y * (H - (.15 if broken else 0)), dim(STONE, .8), OWN); k.grid([rows[-1], [t] * seg], True)
if want('column'):
    k = Clay(lambda p: p); lump(k, (0, .16, 0), (1.18, .20, 1.18), mossy(STONE), power=7, bump=.02); spin(k, [(1.0, .3, STONE, OWN), (1.02, .42, STONE, OWN), (.92, .54, STONE, OWN), (.80, .60, STONE2, OWN)], 40); pillar(k, (0, .55, 0), 3.9, False); spin(k, [(.72, 4.4, STONE2, OWN), (.88, 4.56, STONE, OWN), (1.0, 4.72, STONE, OWN), (1.0, 4.82, STONE, OWN)], 40); lump(k, (0, 4.98, 0), (1.14, .19, 1.14), mossy(STONE), power=7, bump=.02); bake(k, 1.2, .45, 24, 0); k.done('column')
    k = Clay(lambda p: p); lump(k, (0, .16, 0), (1.18, .20, 1.18), mossy(STONE), power=7, bump=.02); spin(k, [(1.0, .3, STONE, OWN), (1.02, .42, STONE, OWN), (.92, .54, STONE, OWN), (.80, .60, STONE2, OWN)], 40); pillar(k, (0, .55, 0), 1.9, True)
    pillar(k, (2.0, .62, -.6), 2.6, True, V((0, 1, 0)), V((.94, .04, .34)).normalized(), V((-.34, 0, .94)).normalized())
    for x, z, r in ((1.35, .9, .32), (-1.2, .8, .26), (1.7, 1.3, .2), (-.9, -1.3, .3)): lump(k, (x, r * .5, z), (r, r * .75, r), mossy(STONE), yaw=x * 3, bump=.10, power=4, seg=14, rings=9)
    bake(k, 1.2, .45, 24, 0); k.done('ruin')
if want('gate'):                                 # 무너진 성문
    k = Clay(lambda p: p)
    for s in (-1, 1):
        for i in range(6): lump(k, (s * 3.0 + random.uniform(-.06, .06), .62 + i * 1.18, 0), (1.02, .57, 1.1), mossy(mix(STONE, SAND, .25 * (i % 2))), yaw=random.uniform(-.05, .05), bump=.025, power=6, seg=24, rings=12)
        lump(k, (s * 3.0, 7.55, 0), (1.35, .30, 1.4), mossy(STONE), power=7, bump=.02)
    for i in range(9):
        q = pi * (i + .5) / 9
        if i in (6,): continue
        lump(k, (cs(q) * 3.0, 7.85 + sn(q) * 2.7, 0), (.62, .50, 1.05), mossy(mix(STONE, SAND, .3 * (i % 2))), tilt=q - pi / 2 + pi / 2, bump=.03, power=6, seg=20, rings=12)
    lump(k, (1.4, .45, 2.3), (.62, .5, 1.0), mossy(STONE), yaw=.8, tilt=.3, bump=.04, power=6); bake(k, 1.6, .42, 22, 0); k.done('gate')
if want('ship'):                                 # 가라앉은 보물선. 길이 약 17, 기울기는 게임에서 준다
    k = Clay(lambda p: p); S = []; hw = lambda u: 2.5 * (max(0, sn(pi * (.10 + .86 * u))) ** .55); top_ = lambda u: 2.9 + 3.1 * (abs(u - .52) * 2) ** 2.4 + (1.2 if u < .2 else 0); n = 40; planks = 9; rows = [[], []]
    for side in (-1, 1):
        g = []
        for j in range(planks * 3 + 1):
            v = j / (planks * 3); row = []
            for i in range(n + 1): u = i / n; z = 8.2 - 16.4 * u; w = hw(u) * (sn(pi / 2 * min(1, v * 1.15 + .05)) ** .75); line = (j % 3 == 0) * .10; y = -1.6 + (top_(u) + 1.6) * v; row.append(k.add((side * (w - line * .8), y, z), mix(mix(WOOD2 if j % 3 == 0 else WOOD, WOOD3, .30 + .3 * n3(z * .8, j // 3 * 2.0, side)), MOSS, .55 * smooth((n3(z * .5, y * .7, side * 2) - .15) / .4)), OWN))
            g.append(row)
        k.out = lambda p, s=side: V((s, 0, 0)); k.grid(g); k.out = lambda p, s=side: V((-s, .3, 0)); k.grid([[k.add(k.v[i] - V((side * .22, 0, 0)), dim(k.c[i], .5), OWN) for i in r] for r in g[-16:]])
        tube(k, [k.v[i] + V((0, .06, 0)) for i in g[-1]], lambda u: .17, lambda u: WOOD3, OWN, 8); tube(k, [k.v[i] + V((side * .05, 0, 0)) for i in g[-10]], lambda u: .13, lambda u: mix(WOOD3, GOLD2, .4), OWN, 8)
        for i in range(5): z = 4.6 - i * 2.1; u = (8.2 - z) / 16.4; lump(k, (side * (hw(u) + .02), 1.35 + .4 * abs(i - 2) * .3, z), (.10, .36, .36), WOOD3, power=5, seg=16, rings=8); lump(k, (side * (hw(u) + .10), 1.35 + .4 * abs(i - 2) * .3, z), (.05, .25, .25), dim(WOOD2, .22), power=5, seg=14, rings=6)
    k.out = lambda p: V((0, 1, 0)); k.grid([[k.add((x * hw(i / 24) * .96, 2.0 + .02 * ((i + j) % 2), 8.0 - 16 * i / 24), mix(WOOD2, WOOD, .5 + .4 * n3(j * 3, i * .4, 1)), OWN) for j, x in enumerate((-1, -.66, -.33, 0, .33, .66, 1))] for i in range(25)])
    tube(k, curve([(0, 5.2, 7.6), (0, 6.3, 9.6), (0, 7.0, 11.8)], 8), lambda u: .24 - .12 * u, lambda u: WOOD, OWN, 10); lump(k, (0, 4.2, -6.9), (1.9, 1.7, 1.2), lambda p, x, y, z: mix(WOOD, WOOD3, .5 + .4 * n3(p.y * 4, 1, p.x)), power=6, seg=28, rings=14)
    for x in (-.95, 0, .95): lump(k, (x, 4.4, -8.05), (.32, .46, .08), lin('#ffcf73'), GLOW, power=4, seg=14, rings=8); tube(k, [V((x + a * .38, 4.4 + b * .52, -8.1)) for a, b in ((-1, -1), (-1, 1), (1, 1), (1, -1), (-1, -1))], lambda u: .07, lambda u: GOLD2, OWN, 6)
    for z, h, br in ((2.9, 9.5, 0), (-2.4, 6.2, 1)):
        tube(k, [(0, 1.6, z), (0, 1.6 + h * .5, z), (.1, 1.6 + h, z)], lambda u: .30 - .12 * u, lambda u: mix(WOOD, WOOD3, u * .5), OWN, 12); spin(k, [(.3, 1.6 + h * .72, WOOD2, OWN), (.75, 1.6 + h * .76, WOOD, OWN), (.8, 1.6 + h * .86, WOOD3, OWN), (.66, 1.6 + h * .86, WOOD2, OWN), (0, 1.6 + h * .78, WOOD2, OWN)], 16, (0, 0, z))
        tube(k, [(-3.0, 1.2 + h * .66, z), (3.0, 1.9 + h * .66, z)], lambda u: .13, lambda u: WOOD3, OWN, 8)
        if not br: 
            rows = []; k.out = lambda p: V((0, 0, 1))
            for i in range(13): v = i / 12; rows.append([k.add((-2.7 + 5.4 * u, 1.2 + h * .66 + .7 * u - v * 4.2 * (1 - .28 * abs(sn(u * 9 + 1)) * (v > .4)) , z + .2 + 1.0 * sn(pi * min(1, v * 1.1)) * sn(pi * (.1 + .8 * u))), mix(SAIL, MOSS, .35 * smooth(n3(u * 6, v * 5, 1) * 2)), OWN) for u in (j / 20 for j in range(21))])
            f0 = len(k.f); k.grid(rows); hole = lambda f: any((k.v[i].x - 1.0) ** 2 + ((k.v[i].y - 5.0) * 1.0) ** 2 < .55 for i in f); k.f[f0:] = [f for f in k.f[f0:] if not hole(f)]; k.f += [f[::-1] for f in k.f[f0:]]
    bake(k, 2.2, .36, 20); k.done('ship')
if want('clam'):
    k = Clay(lambda p: p); 
    for up in (0, 1):
        tilt = 1.05 if up else -.06; X, Y, Z = V((1, 0, 0)), V((0, cs(tilt), -sn(tilt) * -1 if 0 else sn(tilt) * -1)), V((0, sn(tilt), cs(tilt))); base = V((0, .55, -1.35)); 
        for face in (1, -1):
            rows = []; k.out = lambda p, face=face: (Y if up else -Y) * face
            for i in range(15): u = i / 14; rows.append([k.add(base + X * (sn(b) * 1.75 * u * (1 + .07 * abs(cs(b * 4)) * u)) + Z * (cs(b) * 1.55 * u + 1.25 * u) * (1 + .10 * abs(cs(b * 4)) * u) + (Y if up else -Y) * ((.72 if face > 0 else .60) * sn(pi * (.12 + .88 * u)) ** .8 * (1 if u < .99 else 0) + .10 * cs(b * 8) * u), mix(dim(lin('#9a7bd0'), .8), lin('#d9c8f2'), .5 + .5 * cs(b * 8)) if face > 0 else mix(lin('#ffe9c9'), lin('#ffb27a'), u * .5), OWN) for b in (-1.45 + j / 56 * 2.9 for j in range(57))])
            k.grid(rows)
    lump(k, (0, .62, .15), (1.15, .26, .85), lin('#ff9c6a'), power=2.6, bump=.05); k.out = lambda p: p - V((0, 1.02, .25)); k.ball((0, 1.02, .25), (.46, .46, .46), lin('#fffaf0'), GLOW, 24, 16); bake(k, 1.0, .45, 24, 0); k.done('clam')
if want('chest'):
    k = Clay(lambda p: p); 
    for i in range(4): lump(k, (0, .20 + i * .27, 0), (1.2, .135, .78), mix(WOOD, WOOD3, .3 * (i % 2)), power=9, seg=20, rings=8)
    for x in (-1.0, 0, 1.0): lump(k, (x, .58, 0), (.10, .62, .84), GOLD2, power=9, seg=16, rings=8)
    lid = V((0, 1.18, -.78)); T = 1.0
    for i in range(7): q = pi * (i + .5) / 7; p = V((0, sn(q) * .55, .78 - cs(q) * .78)); p = lid + V((0, p.y * cs(T) + p.z * sn(T), p.z * cs(T) - p.y * sn(T))); lump(k, p, (1.2, .10, .19), mix(WOOD, WOOD3, .3 * (i % 2)), power=7, roll=-(q - pi / 2) * 1 - T, seg=18, rings=8)
    rr = random.Random(2)
    for i in range(70): a, d = rr.uniform(0, 6.28), rr.uniform(0, 1) ** .5; lump(k, (cs(a) * d * 1.0, 1.12 + .34 * (1 - d * d) + rr.uniform(-.03, .05), sn(a) * d * .6), (.14, .035, .14), mix(GOLD, GOLD2, rr.uniform(0, .5)), yaw=a, tilt=rr.uniform(-.7, .7), power=5, seg=12, rings=5)
    for x, z, c in ((.35, .2, GEM), (-.4, .1, lin('#ff4b3a')), (.0, .35, lin('#3f8cff'))): lump(k, (x, 1.52, z), (.16, .14, .16), c, GLOW, power=1.6, seg=10, rings=7)
    bake(k, .8, .45, 24, 0); k.done('chest')
    k = Clay(lambda p: V((p.x, 0, p.z))); CL, CL2 = lin('#d98a55'), lin('#2f6f8f'); spin(k, [(.0, .02, CL, OWN), (.42, .02, CL, OWN), (.62, .35, CL, OWN), (.80, .85, CL, OWN), (.82, 1.05, CL2, OWN), (.80, 1.25, CL2, OWN), (.66, 1.55, CL, OWN), (.36, 1.85, CL, OWN), (.32, 2.05, CL, OWN), (.48, 2.22, CL2, OWN), (.44, 2.28, CL2, OWN), (.28, 2.1, dim(CL, .4), OWN), (0, 1.6, dim(CL, .2), OWN)], 32)
    for s in (-1, 1): tube(k, curve([(s * .34, 2.02, 0), (s * .80, 2.02, 0), (s * .86, 1.65, 0), (s * .66, 1.45, 0)], 12), lambda u: .075, lambda u: CL, OWN, 8)
    bake(k, .7, .5, 20, 0); k.done('urn')

# ---------------- 산호와 바위와 바닷말 ----------------
if want('coral'):
    k = Clay(lambda p: p); rr = random.Random(11)
    def branch(p, d, l, r, n):
        q = p + d * l; m = (p + q) / 2 + V((rr.uniform(-.1, .1), 0, rr.uniform(-.1, .1))) * l; e = r * .72; tube(k, curve([p, m, q], 5), lambda u: r + (e - r) * u, lambda u: mix(dim(W, .55 + .1 * (4 - n)), W, smooth((q.y * u + p.y * (1 - u)) / 2.2)), TINT, 9)
        if n:
            for i in range(3 if n > 2 else 2): a = rr.uniform(0, 6.28); branch(q - d * r * .4, (d + V((cs(a), rr.uniform(.1, .7), sn(a))) * .72).normalized(), l * rr.uniform(.66, .86), e, n - 1)
        else: k.out = lambda p: p - q; k.ball(q, (e * 1.35,) * 3, W, TINT, 10, 7)
    for a in range(3): t = a * 2.1; branch(V((cs(t) * .22, 0, sn(t) * .22)), V((cs(t) * .5, 1, sn(t) * .5)).normalized(), .72, .17, 3)
    bake(k, .8, .5, 14, 0); k.done('coral')
    k = Clay(lambda p: p); lump(k, (0, .45, 0), (1.15, .85, 1.05), lambda p, x, y, z: mix(dim(W, .45), W, smooth(.5 + 1.3 * sn(p.x * 9 + 2.6 * sn(p.z * 6 + p.y * 3)) * cs(p.y * 7 + 2.2 * sn(p.x * 5)))), TINT, power=2.3, bump=.06, seg=72, rings=44)
    for i, (n, v) in enumerate([(None, v) for v in k.v]): v += (v - V((0, .45, 0))) * (.055 * (sum(k.c[i]) / 3 - .7))
    bake(k, .8, .5, 16, 0); k.done('brain')
    k = Clay(lambda p: p); rr = random.Random(7)
    for i in range(13): a, d = i * 2.4, .12 + .085 * i ** .95; h = rr.uniform(.8, 1.9) * (1.25 - d * .55); r = rr.uniform(.13, .22); b = V((cs(a) * d, 0, sn(a) * d)); L = V((cs(a) * d * .5, 0, sn(a) * d * .5)); Y = (L + V((0, h, 0))).normalized(); X = Y.cross(V((0, 0, 1))).normalized(); spin(k, [(r * .8, 0, dim(W, .5), TINT), (r * .9, h * .5, dim(W, .8), TINT), (r * 1.05, h * .92, W, TINT), (r * 1.2, h, W, TINT), (r * 1.02, h * 1.03, W, TINT), (r * .8, h * .97, dim(W, .5), TINT), (0, h * .6, dim(W, .15), TINT)], 14, b, ax=(X, Y, X.cross(Y)))
    bake(k, .7, .5, 16, 0); k.done('tubes')
    k = Clay(lambda p: V((0, 0, 1))); rows = []; N = 40           # 부채 산호
    for i in range(25): u = i / 24; rows.append([k.add((sn(b) * 1.5 * u, .1 + cs(b) * 1.75 * u * (1 + .08 * sn(b * 9)), .10 * sn(b * 3 + u * 4) * u), mix(dim(W, .45), W, smooth(abs(sn(b * 17 + 2.5 * sn(u * 7))) * 1.6 - .2) * .8 + .2 * u), TINT) for b in (-1.35 + j / N * 2.7 for j in range(N + 1))])
    k.grid(rows); k.f += [f[::-1] for f in k.f]
    for b in (-.95, -.5, -.05, .45, .9): tube(k, curve([(0, 0, 0), (sn(b) * .6, .1 + cs(b) * .75, .02), (sn(b * 1.1) * 1.35, .1 + cs(b * 1.1) * 1.65, .02)], 8), lambda u: .075 * (1 - u * .7), lambda u: dim(W, .9), TINT, 7)
    k.done('fan')
    k = Clay(lambda p: p); lump(k, (0, .12, 0), (.62, .26, .62), dim(W, .5), TINT, power=2.4)
    for i in range(34): a, d = i * 2.4, .095 * i ** .5; b = V((cs(a) * d, .25, sn(a) * d)); o = V((cs(a), 0, sn(a))) * (d * 1.0); h = .72 - d * .35; tube(k, curve([b, b + o * .5 + V((0, h * .55, 0)), b + o * 1.0 + V((0, h, 0))], 5), lambda u: .062 * (1.05 - .25 * u + .35 * smooth((u - .8) * 5)), lambda u: mix(dim(W, .55), mix(W, (1.6, 1.5, 1.2), .5) if u > .85 else W, u), TINT, 7)
    bake(k, .4, .5, 12, 0); k.done('anemone')
if want('rock'):
    k = Clay(lambda p: p); RK, RK2 = lin('#5f8fa0'), lin('#33596f'); lump(k, (0, .5, 0), (2.3, 1.5, 1.8), lambda p, x, y, z: mix(mix(RK2, RK, smooth(.4 + .6 * n3(p.x * 1.3, p.y * 2.0, p.z * 1.2) + y * .4)), MOSS, .6 * smooth((y - .45 + .3 * n3(p.x * 2, 1, p.z * 2)) / .3)), bump=.17, power=3.2, seg=48, rings=26); lump(k, (1.9, .2, .9), (1.0, .7, .9), lambda p, x, y, z: mix(mix(RK2, RK, smooth(.5 + .5 * y)), MOSS, .5 * smooth((y - .5) / .3)), bump=.17, power=3.2, seg=30, rings=16); bake(k, 1.4, .42, 18, 0); k.done('rock')
    k = Clay(lambda p: V((p.x, .2, p.z))); C1, C2 = lin('#3f7f9a'), lin('#1f4c6a'); rows = []; pr = [(3.4, -1), (3.1, 1.5), (2.7, 4), (2.95, 6.5), (2.2, 9), (2.3, 11.5), (1.5, 14), (.9, 16), (0, 17)]       # 먼 바위 기둥
    for i, (r, y) in enumerate(pr): rows.append([k.add((cs(q) * r * w * 1.25, y + .5 * n3(q * 3, y, 2), sn(q) * r * w), mix(mix(C2, C1, smooth(.5 + .7 * n3(cs(q) * 2, y * .5, sn(q) * 2))), MOSS, .35 * smooth((y - 6) / 8)), OWN) for q in (j / 26 * 2 * pi for j in range(26)) for w in [1 + .22 * n3(cs(q) * 2.2, y * .45, sn(q) * 2.2 + 3)]] if r else [k.add((0, y, 0), C1, OWN)] * 26)
    k.grid(rows, True); k.done('spire')
if want('kelp'):                                 # 길이 1 로 만들고 게임에서 늘린다. 물결은 게임에서
    k = Clay(lambda p: V((0, 0, 1))); rows = []
    for i in range(19): u = i / 18; w = .034 * (1 - u ** 3) * (1 + .35 * sn(u * 40)) + .002; rows.append([k.add((s * w * 1.0, u, .010 * sn(u * 26 + s)), mix(GREEN2, mix(GREEN, lin('#c9d84a'), .5 * u), .35 + .65 * u) if s else mix(GREEN2, GREEN, u), OWN) for s in (-1, 0, 1)])
    k.grid(rows); k.f += [f[::-1] for f in k.f]
    for i in range(3, 17, 2):
        u = i / 18
        for s in (-1, 1):
            r2 = []; k.out = lambda p: V((0, 0, 1))
            for j in range(6): v = j / 5; w = .026 * sn(pi * (.08 + .92 * v)) ** .8; c = V((s * (.02 + v * .15), u + .05 * v - .03 * v * v, .02 * sn(v * 5) * s)); r2.append([k.add(c + V((0, a * w, 0)), mix(GREEN, lin('#c9d84a'), .35 * v + .3 * u), OWN) for a in (-1, 1)])
            f0 = len(k.f); k.grid(r2); k.f += [f[::-1] for f in k.f[f0:]]
    k.done('kelp')
    k = Clay(lambda p: V((0, 0, 1)))
    for b in range(7):
        a = b * 2.4; x0, z0 = cs(a) * .05 * b, sn(a) * .05 * b; h = .8 + .3 * sn(b * 3); f0 = len(k.f); rows = []; dx, dz = cs(a), sn(a); k.out = lambda p: V((-dz, 0, dx))
        for i in range(6): u = i / 5; w = .055 * (1 - u ** 2) + .003; rows.append([k.add((x0 + dx * u * u * .22 - dz * s * w, h * u, z0 + dz * u * u * .22 + dx * s * w), mix(GREEN2, lin('#8fd06a'), u), OWN) for s in (-1, 1)])
        k.grid(rows); k.f += [f[::-1] for f in k.f[f0:]]
    k.done('grass')

# ---------------- 말랑이 것 ----------------
if want('helm'):                                 # 문제를 맞힌 말랑이가 쓰는 황금 조가비 관. 머리 위 (0, 0, 0) 에 얹는다
    k = Clay(lambda p: V((p.x, 0, p.z))); G2 = lin('#ffe08a')
    for y, t, c in ((.06, .075, GOLD), (.19, .05, G2)): tube(k, [(sn(q) * (.50 - y * .12), y, cs(q) * (.50 - y * .12)) for q in (j / 44 * 2 * pi for j in range(45))], lambda u: t, lambda u: c, OWN, 9, ref=(0, 1, 0))
    def scallop(c, yaw, w, h, back=0, mm=11):    # 부채처럼 펼친 조가비
        c = V(c); X = V((cs(yaw), 0, -sn(yaw))); Z = V((sn(yaw), 0, cs(yaw)))
        for side in (1, -1):
            rows = []; k.out = lambda p, side=side: Z * side
            for i in range(9): u = i / 8; rows.append([k.add(c + X * (sn(b) * w * u) + V((0, cs(b) * h * u * (1 + .10 * abs(cs(b * mm / 2.5)) * u), 0)) + Z * (side * (.035 + .13 * sn(pi * (.1 + .8 * u)) * (1 if side > 0 else .5)) * (1 if u < 1 else .3) + .035 * u * cs(b * mm) - back * u), mix(GOLD2, mix(GOLD, SHELL, .65 * u), .5 + .5 * cs(b * mm)), OWN) for b in (-1.12 + j / 44 * 2.24 for j in range(45))])
            k.grid(rows)
    scallop((0, .10, .46), 0, .46, .66); [scallop((s * .43, .12, .16), s * 1.15, .26, .40, .10, 9) for s in (-1, 1)]; lump(k, (0, .14, .60), (.13, .13, .10), lin('#fffaf0'), GLOW, power=2, seg=16, rings=10); [lump(k, (s * .27, .10, .47), (.055, .06, .05), GEM, GLOW, power=2, seg=10, rings=7) for s in (-1, 1)]; bake(k, .4, .6, 20); k.done('helm')
if want('star'):                                 # 불가사리 (어질어질할 때 머리 위를 돈다)
    k = Clay(lambda p: p); rows = []; seg = 60; pr = lambda q: .52 + .48 * (abs(cs(q * 2.5)) ** 1.6); SC, SC2 = lin('#ffd23f'), lin('#ff9d1f')
    for u, h in ((0, .30), (.25, .28), (.5, .22), (.75, .15), (.93, .08), (1, 0), (.93, -.08), (.5, -.12), (0, -.13)): rows.append([k.add((sn(q) * u * pr(q), cs(q) * u * pr(q), h), mix(SC, SC2, smooth(u * 1.1 - .1 + .15 * sn(u * 40))), OWN) for q in (j / seg * 2 * pi for j in range(seg))] if u else [k.add((0, 0, h), SC, OWN)] * seg)
    k.grid(rows, True)
    for s in (-1, 1): k.ball((s * .13, .06, .28), (.045, .06, .03), INK, OWN, 8, 6)
    k.done('star')
# ---- 여러 번 놓거나 멀리서 보는 것은 면을 줄인다 (평평한 곳부터). 다리는 구부러지므로 그대로 둔다
if not only:
    for name, r in dict(head=.42, skirt=.45, dizzy=.4, lid=.6, crown=.5, whale=.6, turtle=.45, column=.6, ruin=.42, gate=.32, clam=.42, chest=.34, urn=.7, ship=.6, rock=.3, coral=.14, brain=.17, tubes=.38, anemone=.27, fan=.36, helm=.27, fish=.24, jelly=.5).items():
        o = bpy.data.objects[name]; bpy.context.view_layer.objects.active = o; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = r; bpy.ops.object.modifier_apply(modifier='d')
        for p in o.data.polygons: p.use_smooth = True
save(out)
