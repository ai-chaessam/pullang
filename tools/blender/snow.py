# 눈싸움 대작전의 겨울 눈 마을을 빚어 GLB로 내보낸다.   python tools/blender/snow.py public/models/snow.glb
# 색 = 제 색 x 그늘.  uv.x: 1 제 색, 0 게임에서 입힌 색(편 색, 집마다 다른 색), 2 제 색으로 빛남, -1 입힌 색으로 빛남
import bpy, sys, math, random
from clay import V, Clay, lin, mix, smooth, save
out = sys.argv[1]; pi = math.pi; random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
SNOW, ICE, SHADE, WOOD, WOOD2, DARK, CREAM, WARM, YEL, RED, STONE, STONE2, INK, PINE, PINE2, CARROT, METAL = map(lin, ('#f6faff', '#bfe3f7', '#a9c4ea', '#b0713f', '#7c4a2a', '#4b2c1e', '#fff1d6', '#ffcf73', '#ffc72c', '#e8453a', '#a9b0c0', '#7f879c', '#2a2430', '#2f7d5f', '#1f5a4d', '#ff8a2b', '#9fb3c8'))
OWN, TINT, GLOW, TGLOW = 1, 0, 2, -1; W = (1, 1, 1); dim = lambda c, k: tuple(x * k for x in c); cs, sn = math.cos, math.sin
def n3(x, y, z): return (sn(x * 1.7 + 1.3 * sn(z * 1.1)) + sn(y * 1.9 + 1.7 * sn(x * .9 + 2)) + sn(z * 1.6 + 1.1 * sn(y * 1.3 + 4))) / 3
def cold(k):                                     # 그늘진 눈은 파르스름하게
    return lambda c: (c[0] * (k ** 1.35), c[1] * (k ** 1.08), c[2] * (k ** .72))
def bake(k, dist, dark, rays=28, floor=None):
    ao = k.shade(dist, rays, dark=0, floor=floor); r = []
    for a, c, u in zip(ao, k.c, k.u):
        s = dark + (1 - dark) * a; snowy = min(c) > .62 and c[2] >= c[0] * .98; r.append(c if u in (GLOW, TGLOW) else cold(s)(c) if snowy else dim(c, s))
    k.c = r
def spin(k, prof, seg=32, o=(0, 0, 0), wob=None):
    rows = []
    for r, y, c, m in prof:
        if r < 1e-4: rows.append([k.add(V(o) + V((0, y, 0)), c, m)] * seg); continue
        rows.append([k.add(V(o) + V((cs(q) * r * w, y, sn(q) * r * w)), c, m) for q in (j / seg * 2 * pi for j in range(seg)) for w in [wob(q, y) if wob else 1]])
    k.grid(rows, True)
def tube(k, pts, rad, col, m, sec=10):
    pts = [V(p) for p in pts]; rows = []; n = len(pts); ref = V((0, 0, 1))
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); a = d.cross(ref); a = (a if a.length > .05 else d.cross(V((1, 0, 0)))).normalized(); b = d.cross(a); u = i / (n - 1); rows.append([k.add(p + (a * cs(q) + b * sn(q)) * rad(u), col(u), m) for q in (j / sec * 2 * pi for j in range(sec))])
    for i in range(n - 1):
        for j in range(sec): f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m0 = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m0.dot(k.v[f[0]] - pts[i]) > 0 else f[::-1])
    if (pts[0] - pts[-1]).length > 1e-3:
        for i, s in ((0, -1), (n - 1, 1)): d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized() * s; k.out = lambda p, d=d: d; c = k.add(pts[i] + d * rad(i / (n - 1)) * .35, col(i / (n - 1)), m); k.grid([[c] * sec, rows[i]], True)
# 모서리가 둥글고 겉이 울퉁불퉁한 덩이. h = 반 크기, bump = 울퉁불퉁한 정도
def lump(k, c, h, col, m=OWN, yaw=0, r=.35, bump=0, seg=20, rings=12, tilt=0, power=4):
    c = V(c); ax, ay, az = V((cs(yaw), 0, -sn(yaw))), V((0, 1, 0)), V((sn(yaw), 0, cs(yaw))); rows = []
    if tilt: ax, ay = ax * cs(tilt) + ay * sn(tilt), ay * cs(tilt) - ax * sn(tilt)
    e = 2 / power; pw = lambda t: math.copysign(abs(t) ** e, t); k.out = lambda p: p - c; s = random.uniform(0, 90)
    for i in range(rings + 1):
        a = pi * i / rings; row = []
        for j in range(seg):
            if i in (0, rings) and j: row.append(row[0]); continue
            b = 2 * pi * (j + .5) / seg; x, y, z = pw(sn(a)) * pw(cs(b)), pw(cs(a)), pw(sn(a)) * pw(sn(b)); w = 1 + bump * n3(x * 3 + s, y * 3 + s, z * 3 - s); row.append(k.add(c + ax * x * h[0] * w + ay * y * h[1] * w + az * z * h[2] * w, col, m))
        rows.append(row)
    k.grid(rows, True)
box = lambda k, c, h, col, m=OWN, yaw=0, tilt=0, seg=16, rings=8: lump(k, c, h, col, m, yaw, tilt=tilt, seg=seg, rings=rings, power=9)
def panel(k, c, n, w, h, col, m=OWN, top=0, d=0):     # 벽에 붙는 납작한 판 (top: 위가 둥근 정도)
    c, n = V(c), V(n).normalized(); a = V((0, 1, 0)).cross(n).normalized(); k.out = lambda p: n; pts = [(-w, 0)] + [(-cs(q) * w, h - top + sn(q) * top) for q in (j / 12 * pi for j in range(13))] + [(w, 0)] if top else [(-w, 0), (-w, h), (w, h), (w, 0)]
    mid = k.add(c + V((0, h * .5, 0)) + n * d, col, m); ring = [k.add(c + a * x + V((0, y, 0)) + n * d, dim(col, .82) if m != OWN else col, m) for x, y in pts]; k.grid([[mid] * len(pts), ring], True); return a, pts
def window(k, c, n, w, h, top=0, col=WARM, frame=CREAM):
    n = V(n).normalized(); a, pts = panel(k, c, n, w, h, mix(col, W, .25), GLOW, top, .05); c = V(c); P = [c + a * x + V((0, y, 0)) + n * .07 for x, y in pts]; tube(k, P + [P[0]], lambda u: .065, lambda u: frame, OWN, 6)
    tube(k, [c + n * .09, c + n * .09 + V((0, h, 0))], lambda u: .035, lambda u: frame, OWN, 5); tube(k, [c + n * .09 - a * w + V((0, h * .5, 0)), c + n * .09 + a * w + V((0, h * .5, 0))], lambda u: .035, lambda u: frame, OWN, 5)
    lump(k, c + n * .16 + V((0, -.02, 0)), (w + .14, .085, .16), SNOW, yaw=math.atan2(n.x, n.z), power=3, bump=.08, seg=14, rings=6)       # 창틀에 쌓인 눈

# ---- 눈벽: 꾹꾹 눌러 쌓은 눈 벽돌 (절반 길이 1.7, 두께 절반 .5, 높이 1.3)
k = Clay(lambda p: p); L = 1.7
for row, (y, n) in enumerate(((.20, 5), (.60, 4), (.98, 5))):
    w = 2 * L / n
    for i in range(n): off = 0; lump(k, (-L + w * (i + .5), y, random.uniform(-.02, .02)), (w * .5 - .012, .205, .47 + random.uniform(-.025, .02) - row * .02), mix(SNOW, ICE, random.uniform(0, .32)), bump=.035, power=5, seg=16, rings=8, yaw=random.uniform(-.03, .03))
for i in range(5): lump(k, (-1.36 + i * .68, 1.18 + random.uniform(-.015, .02), 0), (.44, .13, .50), SNOW, bump=.07, power=3, seg=16, rings=8)       # 꼭대기에 소복한 눈
for x, z, r in ((-1.75, .3, .3), (1.72, -.25, .34), (-.8, .58, .26), (.6, .6, .3), (.1, -.6, .28), (-1.3, -.55, .24), (1.4, .5, .22)): lump(k, (x, .03, z), (r, r * .6, r), SNOW, bump=.1, power=2.2, seg=12, rings=7)
bake(k, .8, .38, 30, 0); k.done('wall')

# ---- 이글루 (반지름 1.75)
k = Clay(lambda p: p); R = 1.75
for j in range(5):
    a0, a1 = j / 5 * pi / 2 * .93, (j + 1) / 5 * pi / 2 * .93; n = (15, 14, 12, 9, 5)[j]; y0, y1 = sn(a0) * R, sn(a1) * R; r0, r1 = cs(a0) * R, cs(a1) * R
    for i in range(n):
        q0, q1 = (i + j * .5) / n * 2 * pi, (i + 1 + j * .5) / n * 2 * pi; g = .012; col = mix(SNOW, ICE, random.uniform(.0, .45)); k.out = lambda p: V((p.x, p.y, p.z)); m = 6; rows = []
        for u in range(m + 1):
            row = []
            for v in range(m + 1):
                uu, vv = u / m, v / m; e = min(uu, 1 - uu, vv, 1 - vv) * m; d = {0: -.075, 1: -.004}.get(int(e), 0); a = a0 + (a1 - a0) * (g + (1 - 2 * g) * uu); q = q0 + (q1 - q0) * (g + (1 - 2 * g) * vv); rr = R + d + .02 * n3(a * 9 + i, q * 5, j); row.append(k.add((cs(a) * cs(q) * rr, sn(a) * rr, cs(a) * sn(q) * rr), col, OWN))
            rows.append(row)
        k.grid(rows)
k.out = lambda p: p; spin(k, [(R - .09, 0, SHADE, OWN)] + [(cs(a) * (R - .09), sn(a) * (R - .09), SHADE, OWN) for a in (i / 9 * pi / 2 for i in range(1, 9))] + [(0, R - .09, SHADE, OWN)], 40)
lump(k, (0, R - .05, 0), (.42, .13, .42), SNOW, bump=.05, power=2.4)
for i in range(9): q = pi * i / 8; lump(k, (cs(q) * .70, .10 + sn(q) * .82, R + .02), (.17, .17, .30), mix(SNOW, ICE, (i % 2) * .35), bump=.05, power=3.4, seg=14, rings=8)     # 들머리
k.out = lambda p: V((0, 0, 1)); mid = k.add((0, .34, R + .16), mix(WARM, W, .1), GLOW); k.grid([[mid] * 15, [k.add((-cs(q) * .60, .04 + sn(q) * .74, R + .16), dim(WARM, .62), GLOW) for q in (j / 14 * pi for j in range(15))]], True)
for i in range(15): q = i / 15 * 2 * pi + .2; r = random.uniform(.2, .36); lump(k, (cs(q) * (R + .02), .02, sn(q) * (R + .02)), (r, r * .6, r), SNOW, bump=.1, power=2.2, seg=10, rings=6)
bake(k, .8, .40, 26, 0); k.done('igloo')

# ---- 눈 덮인 소나무: 두툼한 가지 층마다 눈이 소복하다
def pine(name, layers, tr, th, seg, snow=1, bulbs=False):
    k = Clay(lambda p: V((p.x, .5, p.z))); spin(k, [(tr * 1.6, -.3, DARK, OWN), (tr * 1.1, .15, WOOD2, OWN), (tr, th, dim(WOOD2, .6), OWN)], 14)
    for li, (y, r, h) in enumerate(layers):
        lob = 9 + li % 2 * 2; f = lambda q, t, li=li, lob=lob: 1 + (.13 * abs(cs(q * lob / 2 + li * 1.3)) - .05) * t; rows = []; k.out = lambda p, y=y, h=h: V((p.x, (p.y - y) * .4 + .1, p.z))
        prof = [(.35, .16, .3), (.80, -.02, .62), (.98, -.10, .85), (1.0, -.02, 1), (.92, .10, 1), (.72, .32, 1), (.45, .62, 1), (.18, .92, 1), (0, 1.0, 1)]
        for i, (a, b, s) in enumerate(prof):
            row = []
            for j in range(seg):
                q = j / seg * 2 * pi; t = min(1, a); rr = r * a * f(q, t); yy = y + b * h - (.10 * r * (1 - abs(cs(q * lob / 2 + li * 1.3))) * t if a > .5 else 0)
                if a == 0: row.append(row[0] if row else k.add((0, yy, 0), SNOW, OWN)); continue
                w = smooth((n3(cs(q) * rr * 2.1 + li * 7, yy * 2.4, sn(q) * rr * 2.1) + snow * .9 + (b - .15) * 1.1 - (1.5 if b < 0 else 0)) / .5); row.append(k.add((cs(q) * rr, yy + .05 * w * r * .6, sn(q) * rr), mix(dim(mix(PINE2, PINE, s), .55 + .45 * s), SNOW, w), OWN))
            rows.append(row)
        k.grid(rows, True)
    bake(k, 1.1, .45, 18, 0); k.done(name)
pine('pine', ((.75, 1.02, 1.5), (1.55, .84, 1.35), (2.3, .62, 1.2), (2.95, .4, 1.0)), .17, 1.0, 40, .35)
pine('far', ((.9, 1.5, 2.1), (2.3, 1.12, 1.9), (3.6, .7, 1.8)), .22, 1.0, 18, .25)

# ---- 눈 더미: 뭉쳐 놓은 눈덩이가 쌓여 있다 (반지름 1.25, 높이 .4)
k = Clay(lambda p: V((p.x * .2, 1, p.z * .2))); hh = lambda d: .4 * (.5 + .5 * cs(min(1, d) * pi)); rows = []
for i in range(15): rr = 1.34 * i / 14; rows.append([k.add((cs(q) * rr * (1 + .05 * sn(q * 5)), hh(rr / 1.25) - (.06 if i == 14 else 0) + .02 * n3(cs(q) * rr * 4, 1, sn(q) * rr * 4) * (1 if i else 0), sn(q) * rr * (1 + .05 * sn(q * 5))), SNOW, OWN) for q in (j / 36 * 2 * pi for j in range(36))])
k.grid(rows, True)
for a, r, y, s in ((.3, 1.12, .12, .2), (.95, 1.18, .10, .17), (.62, 1.12, .36, .18), (2.5, 1.15, .12, .2), (3.0, 1.12, .11, .18), (4.6, 1.14, .12, .21), (5.15, 1.15, .1, .17), (4.88, 1.1, .4, .18)): lump(k, (cs(a) * r, y, sn(a) * r), (s, s, s), W, bump=.05, power=2, seg=14, rings=9)
bake(k, .5, .55, 24); k.done('pile')

# ---- 눈덩이와 왕눈덩이 (반지름 1)
for name, seg, rings, amp in (('ball', 16, 10, .07), ('king', 60, 38, .055)):
    k = Clay(lambda p: p); rows = []
    for i in range(rings + 1):
        a = pi * i / rings; row = []
        for j in range(seg):
            if i in (0, rings) and j: row.append(row[0]); continue
            b = 2 * pi * j / seg; d = V((sn(a) * cs(b), cs(a), sn(a) * sn(b))); n = n3(d.x * 3.2, d.y * 3.2, d.z * 3.2) + (.5 * n3(d.x * 9, d.y * 9 + 3, d.z * 9) if name == 'king' else 0); s = 1 + amp * n; g = smooth(.5 + n * .7); row.append(k.add(d * s, mix(mix(SHADE, SNOW, .55), W, g), OWN))
        rows.append(row)
    k.grid(rows, True)
    if name == 'king':                           # 구르다가 붙은 나뭇가지와 솔잎
        for i in range(9):
            d = V((sn(i * 2.4) * cs(i * 1.9), cs(i * 2.4 + 1), sn(i * 1.9))).normalized(); x = d.cross(V((.3, .8, .2))).normalized(); tube(k, [d * .97 - x * .16, d * 1.05, d * 1.0 + x * .17], lambda u: .024, lambda u: WOOD2, OWN, 6)
            if i % 3 == 0: tube(k, [d * 1.04, d * 1.16 + x * .06], lambda u: .018, lambda u: WOOD2, OWN, 5)
    k.done(name)

# ---- 눈사람이 된 말랑이: 얼굴만 빼꼼 보이는 눈옷과 양동이 모자, 나뭇가지 팔
H, BW, BD, Y0 = 1.10, .80, .63, .27
def prof(y): return 0 if y >= H or y <= 0 else max(0, 1 - ((y - Y0) / (H - Y0)) ** 2.15) ** .5 if y > Y0 else math.sqrt(max(0, 1 - .13 * ((Y0 - y) / Y0) ** 2))
k = Clay(lambda p: p - V((0, .45, 0))); seg, up = 44, 22; rows = []
def cover(q, t):                                 # t 0 꼭대기 … 1 바닥
    y = H * (1 - t) if t < 1 else 0; r = prof(min(max(y, .02), H - .004)); p = V((sn(q) * BW * r, y, cs(q) * BD * r)); n = V((sn(q) * .8, (y - .35) * .9, cs(q))).normalized(); w = .11 + .05 * n3(p.x * 5, p.y * 5, p.z * 5) + .13 * (1 - smooth(y / .5)); return p + n * w
def hole(p): return p.z > .2 and (p.x / .56) ** 2 + ((p.y - .47) / .30) ** 2
TT = [(i / up) ** .8 for i in range(up + 1)]; grid = [[cover(j / seg * 2 * pi, t) for j in range(seg)] for t in TT]
idx = [[k.add(p, SNOW, OWN) for p in row] for row in grid]
for a, b, ga, gb in zip(idx, idx[1:], grid, grid[1:]):
    for j in range(seg):
        j2 = (j + 1) % seg; Q = (ga[j], ga[j2], gb[j2], gb[j])
        if all(p.z > .2 and (p.x / .56) ** 2 + ((p.y - .47) / .30) ** 2 < 1 for p in Q): continue
        k.f.append([a[j], b[j], b[j2], a[j2]])
def rim(q):
    x, y = cs(q) * .55, .47 + sn(q) * .29; r = prof(y); return V((x, y, BD * math.sqrt(max(.02, r * r - (x / BW) ** 2)) + .10))
tube(k, [rim(j / 40 * 2 * pi) for j in range(41)], lambda u: .085 + .018 * sn(u * 40), lambda u: W, OWN, 10)
B = V((0, 1.13, -.02)); k.out = lambda p: V((p.x, .0, p.z)); spin(k, [(.40, .0, dim(METAL, .8), TINT), (.42, .04, W, TINT), (.40, .07, W, TINT), (.36, .09, dim(W, .85), TINT), (.30, .42, W, TINT), (.315, .45, W, TINT), (.28, .47, dim(W, .8), TINT), (0, .47, dim(W, .75), TINT)], 30, B); tube(k, [B + V((cs(q) * .42, .04 + .0 * q, sn(q) * .42)) for q in (j / 24 * 2 * pi for j in range(25))], lambda u: .025, lambda u: dim(W, .8), TINT, 6)
lump(k, B + V((0, .48, 0)), (.27, .07, .27), SNOW, bump=.08, power=2.4)
for s in (-1, 1): p = V((s * .84, .52, .05)); tube(k, [p, p + V((s * .2, .16, .04)), p + V((s * .42, .24, .02))], lambda u: .042 - .014 * u, lambda u: WOOD2, OWN, 7); e = p + V((s * .30, .20, .03)); tube(k, [e, e + V((s * .06, .15, .02))], lambda u: .024, lambda u: WOOD2, OWN, 6); tube(k, [e + V((s * .03, .01, 0)), e + V((s * .16, -.05, .06))], lambda u: .022, lambda u: WOOD2, OWN, 6)
for x in (-.13, 0, .13): k.out = lambda p: p; k.ball((x, .135, .80 - abs(x) * .15), (.035, .035, .03), INK, OWN, 10, 6)
bake(k, .4, .55, 24); k.done('shell')

# ---- 털모자와 목도리 (편 색)
k = Clay(lambda p: p - V((0, .1, 0))); seg = 30; knit = lambda q, y: 1 + .022 * abs(sn(q * 10))
spin(k, [(.46, .16, dim(W, .72), TINT), (.455, .22, dim(W, .95), TINT), (.43, .32, W, TINT), (.36, .44, W, TINT), (.24, .54, W, TINT), (.10, .59, dim(W, .9), TINT), (0, .6, W, TINT)], seg, wob=knit)
for y, r, t in ((.09, .475, .075),): tube(k, [(cs(q) * r, y + .012 * sn(q * 20), sn(q) * r) for q in (j / 40 * 2 * pi for j in range(41))], lambda u: t * (1 + .08 * sn(u * 2 * pi * 20)), lambda u: SNOW, OWN, 7)
k.out = lambda p: p - V((0, .68, 0)); rows = []
for i in range(9):
    a = pi * i / 8; rows.append([k.add(V((sn(a) * cs(b), cs(a), sn(a) * sn(b))) * (.135 + (.022 if (i + j) % 2 and 0 < i < 8 else 0)) + V((0, .68, 0)), dim(SNOW, 1 if (i + j) % 2 else .8), OWN) for j, b in ((j, j / 14 * 2 * pi) for j in range(14))])
k.grid(rows, True); bake(k, .3, .6, 18); k.done('hat')
k = Clay(lambda p: V((p.x, 0, p.z)))
ring = lambda q, y, g: V((sn(q) * (BW + g) * prof(y), y, cs(q) * (BD + g) * prof(y))); tube(k, [ring(j / 40 * 2 * pi, .17 + .012 * sn(j / 40 * 4 * pi), .045) for j in range(41)], lambda u: .078, lambda u: W if int(u * 30) % 5 else dim(W, .72), TINT, 7)
for dx, l, a in ((.30, .20, .10), (.43, .15, .32)): p = ring(dx * 1.1, .17, .10); d = V((a, -.12, .22)); tube(k, [p, p + d * .5 + V((0, .02, .0)), p + d + V((0, -.02, 0))], lambda u: .07 + .02 * u, lambda u: W if u < .8 else SNOW, TINT, 9)
bake(k, .25, .7, 14); k.done('scarf')

# ---- 통나무집
def roof(k, x0, x1, y, h, d, over=.45, t=.16, cy=0, snow=.26):          # 앞뒤로 기운 지붕과 그 위의 눈 이불
    n = V((0, d, h)).normalized()
    for s in (-1, 1):
        for lay, (th, col, ex, wav) in enumerate(((t, WOOD2, 0, 0), (snow, SNOW, .08, .10))):
            rows = []; base = 0 if lay == 0 else t * .8; k.out = lambda p, s=s: V((0, d, h * s))
            for i in range(9):
                u = i / 8; row = []
                for j in range(17):
                    v = j / 16; x = x0 - over - ex + (x1 - x0 + 2 * over + 2 * ex) * v; z = s * (d + over + ex * 2) * u; yy = y + h - h / d * abs(z); edge = min(1, min(v, 1 - v) * 9, (1 - u) * 5 + .0); puffy = math.sqrt(max(0, min(1, edge))) if lay else 1; w = wav * n3(x * 1.3, z * 1.3, s * 2 + x0); q = V((x, yy, z)) + V((0, n.y, n.z * s)) * (base + th * (puffy * (1 + w * 1.6))); row.append(k.add(q, SNOW if lay else col, OWN))
                rows.append(row)
            k.grid(rows)
            if lay == 0:                         # 처마 밑
                k.out = lambda p, s=s: V((0, -d, -h * s)); k.grid([[k.add((x0 - over + (x1 - x0 + 2 * over) * j / 4, y + h - h / d * (d + over) * i / 3 - .02, s * (d + over) * i / 3), dim(WOOD2, .6), OWN) for j in range(5)] for i in range(4)])
            else:                                # 눈 이불의 가장자리
                for lo in (lambda j: rows[-1][j],): L0 = [lo(j) for j in range(17)]; k.out = lambda p, s=s: V((0, -.3, s)); k.grid([L0, [k.add(k.v[i] - V((0, .20 + .07 * sn(i * 2.1), .02 * s)), dim(SNOW, .95), OWN) for i in L0]])
                for e in (0, -1): k.out = lambda p, e=e: V((1 if e else -1, 0, 0)); E = [r[e] for r in rows]; k.grid([E, [k.add(k.v[i] - V((0, .30, 0)), dim(SNOW, .9), OWN) for i in E]])
def chimney(k, x, z, y0, y1): box(k, (x, (y0 + y1) / 2, z), (.36, (y1 - y0) / 2, .36), STONE2, seg=20); box(k, (x, y1, z), (.46, .13, .46), STONE); lump(k, (x, y1 + .16, z), (.45, .13, .45), SNOW, bump=.06, power=3)
k = Clay(lambda p: p); hx, hz, hy = 2.7, 2.1, 2.3
for i in range(7):
    y = .18 + i * .34
    for s in (-1, 1): col = mix(WOOD, WOOD2, random.uniform(.05, .5)); tube(k, [(-hx - .28, y, s * hz), (0, y, s * hz), (hx + .28, y, s * hz)], lambda u: .18, lambda u: col, OWN, 12); tube(k, [(s * hx, y + .17, -hz - .28), (s * hx, y + .17, 0), (s * hx, y + .17, hz + .28)], lambda u: .18, lambda u: col, OWN, 12)
for s in (-1, 1):                                # 박공벽
    for i in range(5): y = hy + .3 + i * .36; w = max(.1, (1 - (i + .3) / 5.2) * hz); tube(k, [(s * (hx - .02), y, -w), (s * (hx - .02), y, w)], lambda u: .18, lambda u: mix(WOOD, WOOD2, .2 + .1 * (i % 3)), OWN, 10)
roof(k, -hx, hx, hy + .15, 1.95, hz); chimney(k, 1.5, -.8, 2.9, 4.9)
panel(k, (-.95, .12, hz + .16), (0, 0, 1), .5, 1.65, lin('#c9443a'), top=.4, d=.05); tube(k, [(-1.47, .1, hz + .22), (-1.47, 1.4, hz + .22), (-1.32, 1.68, hz + .22), (-.95, 1.82, hz + .22), (-.58, 1.68, hz + .22), (-.43, 1.4, hz + .22), (-.43, .1, hz + .22)], lambda u: .08, lambda u: CREAM, OWN, 8); k.ball((-.62, .85, hz + .28), (.06, .06, .06), YEL, OWN, 10, 6)
R = [V((-.95 + cs(q) * .25, 1.2 + sn(q) * .25, hz + .28)) for q in (j / 20 * 2 * pi for j in range(21))]; tube(k, R, lambda u: .075 + .015 * sn(u * 60), lambda u: PINE, OWN, 8); lump(k, (-.95, .97, hz + .36), (.13, .07, .05), RED, power=3)      # 문에 건 동그란 장식
window(k, (.75, .85, hz + .16), (0, 0, 1), .55, .95); window(k, (hx + .16, .95, 0), (1, 0, 0), .6, .95); window(k, (-hx - .16, .95, 0), (-1, 0, 0), .6, .95); window(k, (hx + .14, 2.75, 0), (1, 0, 0), .34, .62, .33); window(k, (-hx - .14, 2.75, 0), (-1, 0, 0), .34, .62, .33)
for x, z, r in ((-2.7, 2.4, .6), (-1.9, 2.6, .4), (1.6, 2.5, .5), (2.7, 2.3, .65), (3.0, 0, .55), (-3.0, .3, .6), (0, -2.4, .7), (2.4, -2.3, .7), (-2.4, -2.3, .6)): lump(k, (x, .0, z), (r, r * .55, r * .8), SNOW, bump=.09, power=2.3, seg=14, rings=8)
bake(k, 1.0, .42, 24, 0); k.done('cabin')

# ---- 뾰족지붕 이층집: 벽 색은 게임에서 입힌다
k = Clay(lambda p: p); hx, hz, hy = 1.9, 1.75, 3.7
box(k, (0, .25, 0), (hx + .12, .35, hz + .12), STONE2, seg=24); box(k, (0, hy / 2 + .2, 0), (hx, hy / 2, hz), W, TINT, seg=32, rings=16)
k.out = lambda p: V((p.x, 0, 0))
for s in (-1, 1): a = [k.add((s * hx * .985, hy + .15, -hz * .98), W, TINT), k.add((s * hx * .985, hy + .15, hz * .98), W, TINT)]; b = [k.add((s * hx * .985, hy + 2.35, 0), W, TINT)] * 2; k.grid([a, b])
for x in (-hx, hx):
    for z in (-hz, hz): box(k, (x * .985, hy / 2 + .2, z * .985), (.12, hy / 2, .12), DARK)
for y in (1.95, hy + .12): box(k, (0, y, 0), (hx + .06, .10, hz + .06), DARK, seg=24)
for s in (-1, 1): tube(k, [(s * (hx + .02), hy + .2, -.0), (s * (hx + .02), hy + 2.2, 0)], lambda u: .08, lambda u: DARK, OWN, 6); tube(k, [(-1.7, .5, s * (hz + .02)), (-1.05, 1.9, s * (hz + .02))], lambda u: .07, lambda u: DARK, OWN, 6); tube(k, [(1.7, .5, s * (hz + .02)), (1.05, 1.9, s * (hz + .02))], lambda u: .07, lambda u: DARK, OWN, 6)
roof(k, -hx, hx, hy + .05, 2.7, hz, over=.4); chimney(k, -1.1, .7, 4.7, 6.7)
panel(k, (0, .1, hz + .02), (0, 0, 1), .48, 1.6, lin('#2aa58f'), top=.42, d=.06); tube(k, [(-.52, .1, hz + .08), (-.52, 1.25, hz + .08), (-.36, 1.6, hz + .08), (0, 1.74, hz + .08), (.36, 1.6, hz + .08), (.52, 1.25, hz + .08), (.52, .1, hz + .08)], lambda u: .075, lambda u: CREAM, OWN, 8); k.ball((.3, .8, hz + .14), (.06, .06, .06), YEL, OWN, 10, 6)
for x in (-.95, .95): window(k, (x, 2.4, hz + .02), (0, 0, 1), .38, .9)
for s in (-1, 1): window(k, (s * (hx + .02), 2.35, 0), (s, 0, 0), .5, .95); window(k, (s * (hx + .02), .85, 0), (s, 0, 0), .45, .75); window(k, (s * (hx + .02), 4.35, .32), (s, 0, 0), .24, .6, .2); window(k, (s * (hx + .02), 4.35, -.32), (s, 0, 0), .24, .6, .2)
for x, z, r in ((-1.9, 1.95, .5), (1.9, 1.95, .55), (2.05, -1, .5), (-2.05, -.8, .55), (0, -1.95, .6), (-.95, 2.05, .3), (1.05, 2.05, .35)): lump(k, (x, .0, z), (r, r * .55, r * .8), SNOW, bump=.09, power=2.3, seg=14, rings=8)
bake(k, 1.0, .42, 24, 0); k.done('house')

# ---- 시계탑
k = Clay(lambda p: p); r = 1.55
for j in range(17):                              # 돌벽돌
    n = 14; y = .3 + j * .52; rr = r * (1.12 - .14 * min(1, j / 10))
    for i in range(n): q = (i + (j % 2) * .5) / n * 2 * pi; lump(k, (cs(q) * rr, y, sn(q) * rr), (rr * pi / n - .01, .25, .2), mix(STONE, STONE2, random.uniform(0, .7)), yaw=pi / 2 - q, power=5, bump=.03, seg=8, rings=4)
k.out = lambda p: V((p.x, 0, p.z)); spin(k, [(r * 1.0, 0, dim(STONE2, .5), OWN), (r * .9, 9, dim(STONE2, .5), OWN)], 24)
box(k, (0, 10.3, 0), (1.75, 1.45, 1.75), CREAM, seg=28, rings=14)
for x in (-1.72, 1.72):
    for z in (-1.72, 1.72): box(k, (x, 10.3, z), (.17, 1.5, .17), WOOD2)
box(k, (0, 8.9, 0), (1.98, .18, 1.98), WOOD2, seg=24); box(k, (0, 11.75, 0), (2.0, .16, 2.0), WOOD2, seg=24)
for nx, nz in ((0, 1), (0, -1), (1, 0), (-1, 0)):
    n = V((nx, 0, nz)); a = V((0, 1, 0)).cross(n); c = V((0, 10.3, 0)) + n * 1.76; k.out = lambda p, n=n: n; mid = k.add(c + n * .06, W, GLOW); k.grid([[mid] * 32, [k.add(c + a * cs(q) * 1.08 + V((0, sn(q) * 1.08, 0)) + n * .05, mix(W, WARM, .55), GLOW) for q in (j / 32 * 2 * pi for j in range(32))]], True); tube(k, [c + a * cs(q) * 1.12 + V((0, sn(q) * 1.12, 0)) + n * .08 for q in (j / 36 * 2 * pi for j in range(37))], lambda u: .13, lambda u: YEL, OWN, 8)
    for i in range(12): q = i / 12 * 2 * pi; k.out = lambda p, n=n: n; k.ball(c + a * cs(q) * .88 + V((0, sn(q) * .88, 0)) + n * .08, (.055 if i % 3 else .085,) * 3, INK, OWN, 8, 5)
    for q, l in ((1.15, .55), (2.35, .8)): tube(k, [c + n * .11, c + n * .11 + a * cs(q) * l + V((0, sn(q) * l, 0))], lambda u: .06 - .03 * u, lambda u: INK, OWN, 6)
    k.out = lambda p, c=c: p - c; k.ball(c + n * .11, (.09, .09, .09), INK, OWN, 10, 6)
k.out = lambda p: V((p.x, .5, p.z)); N = 48; sq = lambda q: 1 / max(abs(cs(q)), abs(sn(q))) ** .55
spin(k, [(2.35, 11.75, dim(WOOD2, .6), OWN), (2.45, 11.95, SNOW, OWN), (2.3, 12.35, SNOW, OWN), (1.75, 13.2, SNOW, OWN), (1.2, 14.4, SNOW, OWN), (.72, 15.7, SNOW, OWN), (.32, 16.9, SNOW, OWN), (.1, 17.4, SNOW, OWN), (0, 17.45, SNOW, OWN)], N, wob=lambda q, y: sq(q) * (1 + .02 * sn(q * 7 + y * 2)))
k.out = lambda p: V((0, -1, 0)); spin(k, [(2.35, 11.76, dim(WOOD2, .5), OWN), (.5, 11.8, dim(WOOD2, .4), OWN)], N, wob=lambda q, y: sq(q)); k.ball((0, 17.7, 0), (.22, .22, .22), YEL, OWN, 14, 9); tube(k, [(0, 17.8, 0), (0, 18.6, 0)], lambda u: .05, lambda u: YEL, OWN, 7)
panel(k, (0, 0, r * 1.12 + .22), (0, 0, 1), .62, 1.9, lin('#8a3a2c'), top=.6, d=.04); tube(k, [(-cs(q) * .7, 1.3 + sn(q) * .7, r * 1.12 + .28) for q in (j / 12 * pi for j in range(13))], lambda u: .11, lambda u: CREAM, OWN, 8)
for y, q in ((3.6, .0), (6.0, .5), (6.0, -.5)): window(k, (sn(q) * (r * 1.02 + .18), y, cs(q) * (r * 1.02 + .18)), (sn(q), 0, cs(q)), .3, .9, .3)
for i in range(12): q = i / 12 * 2 * pi; lump(k, (cs(q) * 1.95, 0, sn(q) * 1.95), (.6, .32, .5), SNOW, bump=.1, power=2.3, seg=12, rings=7)
bake(k, 1.0, .45, 18, 0); k.done('tower')

# ---- 광장의 큰 나무: 전구는 따로(빛남), 꼭대기 별
k = Clay(lambda p: p); LAY = ((1.2, 3.1, 2.6), (2.9, 2.65, 2.4), (4.5, 2.15, 2.2), (6.0, 1.65, 2.0), (7.3, 1.12, 1.8), (8.4, .65, 1.6)); spin(k, [(.75, -.2, DARK, OWN), (.55, .4, WOOD2, OWN), (.5, 1.6, dim(WOOD2, .6), OWN)], 18)
for li, (y, r, h) in enumerate(LAY):
    lob = 15 + li % 2 * 2; rows = []; k.out = lambda p, y=y, h=h: V((p.x, (p.y - y) * .4 + .1, p.z))
    for a, b, s in ((.30, .14, .3), (.80, -.02, .62), (.98, -.09, .85), (1.0, -.02, 1), (.93, .10, 1), (.75, .3, 1), (.5, .58, 1), (.22, .88, 1), (0, 1, 1)):
        row = []
        for j in range(60):
            q = j / 60 * 2 * pi; c0 = abs(cs(q * lob / 2 + li)); rr = r * a * (1 + (.12 * c0 - .05) * a); yy = y + b * h - (.14 * r * (1 - c0) * a if a > .5 else 0)
            if a == 0: row.append(row[0] if row else k.add((0, yy, 0), SNOW, OWN)); continue
            w = smooth((n3(cs(q) * rr * 1.5 + li * 7, yy * 1.7, sn(q) * rr * 1.5) + .05 + (b - .15) * .9 - (1.5 if b < 0 else 0)) / .5); row.append(k.add((cs(q) * rr, yy + .06 * w, sn(q) * rr), mix(dim(mix(PINE2, PINE, s), .55 + .45 * s), SNOW, w), OWN))
        rows.append(row)
    k.grid(rows, True)
bake(k, 1.6, .5, 18, 0); BUL = [lin(c) for c in ('#ffcf3f', '#ff5a4a', '#46c8ff', '#7be05a', '#ffa03c', '#c08bff')]
for i in range(150):
    t = i / 149; y = 1.15 + 8.6 * t; q = i * .62; li = max(j for j, l in enumerate(LAY) if y >= l[0] - .06); ly, lr, lh = LAY[li]; f = max(0, min(1, (y - ly) / lh)); rr = lr * (1.02 - .93 * f ** .8) + .10; k.out = lambda p, c=V((cs(q) * rr, y, sn(q) * rr)): p - c; k.ball((cs(q) * rr, y, sn(q) * rr), (.13, .15, .13), BUL[i % 6], GLOW, 7, 4)
P = lambda i, r: V((sn(i / 10 * 2 * pi) * r, 10.75 + cs(i / 10 * 2 * pi) * r, 0))
for s in (-1, 1): k.out = lambda p, s=s: V((0, 0, s)); m = k.add((0, 10.75, .24 * s), mix(YEL, W, .5), GLOW); k.grid([[m] * 10, [k.add(P(i, .4 if i % 2 else .95), YEL, GLOW) for i in range(10)]], True)
k.done('tree')

# ---- 가로등, 깃발, 꼬마 눈사람, 썰매, 선물 상자
k = Clay(lambda p: V((p.x, 0, p.z))); IR = lin('#33415c'); spin(k, [(.26, 0, IR, OWN), (.24, .22, IR, OWN), (.12, .34, IR, OWN), (.08, .6, IR, OWN), (.07, 2.7, IR, OWN), (.13, 2.8, IR, OWN), (.2, 2.92, IR, OWN)], 14); k.out = lambda p: p - V((0, 3.2, 0)); spin(k, [(.17, 2.92, WARM, GLOW), (.27, 3.4, mix(WARM, W, .4), GLOW)], 8); spin(k, [(.36, 3.4, IR, OWN), (.34, 3.47, IR, OWN), (.14, 3.68, IR, OWN), (0, 3.8, IR, OWN)], 12)
for i in range(4): q = i / 4 * 2 * pi + pi / 4; tube(k, [(cs(q) * .19, 2.92, sn(q) * .19), (cs(q) * .29, 3.4, sn(q) * .29)], lambda u: .025, lambda u: IR, OWN, 5)
lump(k, (0, 3.66, 0), (.33, .15, .33), SNOW, bump=.07, power=2.4); lump(k, (0, .02, 0), (.5, .18, .45), SNOW, bump=.1, power=2.2); bake(k, .5, .6, 20, 0); k.done('lamp')
k = Clay(lambda p: p); tube(k, [(0, -.2, 0), (0, 2, 0), (0, 4.3, 0)], lambda u: .075, lambda u: WOOD, OWN, 10); k.out = lambda p: p - V((0, 4.4, 0)); k.ball((0, 4.42, 0), (.15, .15, .15), YEL, OWN, 14, 9); lump(k, (0, .02, 0), (.55, .25, .5), SNOW, bump=.1, power=2.2); bake(k, .5, .6, 18, 0)
for s in (1, -1): k.out = lambda p, s=s: V((0, 0, s)); k.grid([[k.add((.07 + 1.9 * i / 14, 4.15 - j / 6 * (1.25 - .0 * i) + (.0 if 1 else 0) - (.0), .015 * s), dim(W, .92 + .08 * (j % 2)), TINT) for j in range(7)] for i in range(15)])      # 바람에 날리는 모양은 게임이 만든다
k.done('flag')
k = Clay(lambda p: p); lump(k, (0, .62, 0), (.82, .74, .8), SNOW, bump=.03, power=2.1, seg=28, rings=18); lump(k, (0, 1.68, 0), (.58, .54, .57), SNOW, bump=.03, power=2.1, seg=26, rings=16)
for s in (-1, 1): k.out = lambda p, c=V((s * .2, 1.8, .52)): p - c; k.ball((s * .2, 1.8, .52), (.07, .085, .05), INK, OWN, 12, 7); tube(k, [(s * .72, .9, .1), (s * 1.15, 1.25, .2), (s * 1.42, 1.32, .2)], lambda u: .05 - .02 * u, lambda u: WOOD2, OWN, 7); tube(k, [(s * 1.12, 1.23, .2), (s * 1.2, 1.5, .24)], lambda u: .03, lambda u: WOOD2, OWN, 5)
tube(k, [(0, 1.66, .5), (0, 1.63, .78), (.01, 1.61, 1.02)], lambda u: .11 - .095 * u, lambda u: CARROT, OWN, 12)
for i in range(5): q = -.7 + i * .35; k.out = lambda p: V((0, 0, 1)); k.ball((sn(q) * .26, 1.42 - cs(q) * .07 + abs(q) * .06, .56 - abs(q) * .04), (.034, .034, .025), INK, OWN, 8, 5)
for y in (.95, .68, .4): k.out = lambda p: V((0, 0, 1)); k.ball((0, y, .80 - (.95 - y) * -.03 - abs(y - .62) * .16), (.06, .06, .04), INK, OWN, 10, 6)
tube(k, [(cs(q) * .5, 1.24 + .02 * sn(q * 3), sn(q) * .49) for q in (j / 36 * 2 * pi for j in range(37))], lambda u: .13, lambda u: W, TINT, 10); tube(k, [(.32, 1.2, .46), (.44, .9, .74), (.42, .6, .82)], lambda u: .12, lambda u: W, TINT, 9)
k.out = lambda p: p - V((0, 2.1, 0)); spin(k, [(.62, 2.09, dim(INK, .8), OWN), (.64, 2.13, INK, OWN), (.40, 2.17, INK, OWN), (.36, 2.24, W, TINT), (.36, 2.34, W, TINT), (.35, 2.36, INK, OWN), (.37, 2.72, INK, OWN), (0, 2.74, INK, OWN)], 28); lump(k, (0, 2.74, 0), (.35, .08, .35), SNOW, bump=.08, power=2.4); bake(k, .6, .5, 24, 0); k.done('snowman')
k = Clay(lambda p: p)
for s in (-1, 1): tube(k, [(s * .42, .36 - cs(a) * .29, 1.02 + sn(a) * .29) for a in (i / 10 * 4.3 for i in range(11))], lambda u: .055, lambda u: RED, OWN, 8); tube(k, [(s * .42, .07, -1.1), (s * .42, .06, 0), (s * .42, .07, 1.02)], lambda u: .055, lambda u: RED, OWN, 8); [tube(k, [(s * .42, .07, z), (s * .36, .38, z)], lambda u: .045, lambda u: WOOD2, OWN, 6) for z in (-.75, 0, .7)]
for i in range(5): box(k, (-.4 + i * .2, .42, -.05), (.092, .045, 1.1), mix(WOOD, WOOD2, random.uniform(0, .4)))
def gift(k, c, h, col, rib, yaw): box(k, c, h, col, yaw=yaw, seg=24, rings=12); box(k, c, (h[0] * 1.015, h[1] * 1.012, h[2] * .2), rib, yaw=yaw); box(k, c, (h[0] * .2, h[1] * 1.012, h[2] * 1.015), rib, yaw=yaw); t = V(c) + V((0, h[1] + .05, 0)); [lump(k, t + V((s * .13 * cs(yaw), .05, -s * .13 * sn(yaw))), (.14, .08, .08), rib, yaw=yaw, tilt=s * .4, power=2, seg=12, rings=7) for s in (-1, 1)]
gift(k, (-.1, .78, -.55), (.34, .3, .32), lin('#2f9fe0'), CREAM, .2); gift(k, (.12, .70, .2), (.3, .22, .28), YEL, RED, -.3); gift(k, (-.05, 1.22, -.5), (.2, .16, .2), RED, YEL, .6); lump(k, (0, .47, .75), (.42, .07, .3), SNOW, bump=.1, power=2.3); bake(k, .5, .55, 24, 0); k.done('sled')

# ---- 멀리 있는 눈 산 (너비 약 60)
k = Clay(lambda p: V((p.x * .02, 1, p.z * .02))); N, M = 88, 24; rows = []; PK = [(-20, 16, 13), (-6, 26, 12), (10, 21, 12), (22, 13, 10)]
def rg(x, z): return 1 - abs(sn(x * .42 + 1.3 * sn(z * .31 + 1) + z * .25))
def mh(x, z):
    e = 0
    for px, h, w in PK: d = math.hypot((x - px) / (w * 1.15), z / 10.5); t = max(0, 1 - d); e = math.sqrt(e * e + (h * t ** .92) ** 2) if t else e
    f = .60 + .26 * rg(x, z) + .13 * rg(x * 2.1 + 3, z * 2.3) + .05 * rg(x * 4.7, z * 4.9 + 2); return e * f * .92
for i in range(M + 1):
    z = -10 + 20 * i / M; row = []
    for j in range(N + 1): x = -33 + 66 * j / N; y = mh(x, z); e = .5; sl = math.hypot(mh(x + e, z) - mh(x - e, z), mh(x, z + e) - mh(x, z - e)); rock = smooth((sl - 2.5 - .5 * n3(x * 1.1, y * .5, z * 1.3) - .5 * sn(y * 1.3 + x * .3)) / .9); lee = smooth(.5 + (mh(x + e, z) - mh(x - e, z)) * .28); row.append(k.add((x, y - .4, z), mix(mix(SNOW, lin('#9db8e6'), .75 * lee), mix(lin('#7587b5'), lin('#55679a'), lee), rock * .85), OWN))
    rows.append(row)
k.grid(rows); k.done('peak')
# ---- 멀리서 보는 것과 여러 번 놓는 것은 면을 줄인다 (모양은 지키고, 평평한 곳부터)
for name, r in dict(far=.55, house=.42, cabin=.42, tower=.4, tree=.6, wall=.5, igloo=.5, sled=.42, snowman=.55, peak=.6, shell=.62, king=.6, pile=.6, pine=.7).items():
    o = bpy.data.objects[name]; bpy.context.view_layer.objects.active = o; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = r; bpy.ops.object.modifier_apply(modifier='d')
    for p in o.data.polygons: p.use_smooth = True
    print(f'{name:8} 줄인 면 {sum(len(p.vertices) - 2 for p in o.data.polygons)}')
save(out)
