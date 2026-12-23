# 꼬리 뺏기 맵의 밤 놀이터를 빚어 GLB로 내보낸다.  실행: python tools/blender/yard.py public/models/yard.glb
# 색 = 제 색 x 그늘.  uv.x: 1 제 색, 0 게임에서 입힌 색, 2 제 색으로 빛남, -1 입힌 색으로 빛남
import bpy, sys, math, random
from clay import V, Clay, lin, mix, smooth, save
out = sys.argv[1]; pi = math.pi; random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
CREAM, YEL, INK, CHEEK, LEAF, DEEP, MOON, WARM = map(lin, ('#fffaf0', '#ffd23f', '#2a1c3a', '#ff9d7a', '#2f9d86', '#3b5bb5', '#ffe58a', '#ffcf6b'))
OWN, TINT, GLOW, TGLOW = 1, 0, 2, -1; W = (1, 1, 1)
dim = lambda c, k: tuple(x * k for x in c)
up = lambda p: V((0, 1, 0))
def bake(k, dist, dark, rays=30, floor=None): ao = k.shade(dist, rays, dark=0, floor=floor); k.c = [c if u in (GLOW, TGLOW) else dim(c, dark + (1 - dark) * a) for a, c, u in zip(ao, k.c, k.u)]
def spin(k, prof, seg=32, o=(0, 0, 0)):     # [(반지름, 높이, 색, 재질)] 를 돌려 만든 모양
    rows = [[k.add(V(o) + V((0, y, 0)), c, m)] * seg if r < 1e-4 else [k.add(V(o) + V((math.cos(q) * r, y, math.sin(q) * r)), c, m) for q in (j / seg * 2 * pi for j in range(seg))] for r, y, c, m in prof]; k.grid(rows, True)
def tube(k, pts, rad, col, m, sec=10):       # 점들을 잇는 관. rad, col 은 0~1 의 함수
    pts = [V(p) for p in pts]; rows = []; n = len(pts); ref = V((0, 0, 1)); start = len(k.f)
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); a = d.cross(ref); a = (a if a.length > .05 else d.cross(V((1, 0, 0)))).normalized(); b = d.cross(a); u = i / (n - 1); rows.append([k.add(p + (a * math.cos(q) + b * math.sin(q)) * rad(u), col(u), m) for q in (j / sec * 2 * pi for j in range(sec))])
    for i in range(n - 1):
        for j in range(sec): f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m0 = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m0.dot(k.v[f[0]] - pts[i]) > 0 else f[::-1])

# ---- 꼬리: 통통한 별. 졸린 눈이 달렸다
k = Clay(lambda p: p); seg = 40; e = lambda q: .74 + .22 * math.cos(5 * (q - pi / 2)) + .04 * math.cos(10 * (q - pi / 2)); rows = []
for t in (-1, -.94, -.74, -.4, 0, .4, .74, .94, 1):
    r = math.sqrt(max(0, 1 - t * t)) ** .8; z = t * .40; rows.append([k.add((0, 0, z), mix(W, (1, 1, 1), 1), TGLOW)] * seg if r < .01 else [k.add((math.cos(q) * e(q) * r, math.sin(q) * e(q) * r, z * (1 - .25 * r * r)), dim(W, .78 + .22 * (1 - r)), TGLOW) for q in (j / seg * 2 * pi for j in range(seg))])
k.grid(rows, True)
for z in (-1, 1):
    for s in (-1, 1): k.out = lambda p, c=V((s * .24, .04, z * .37)): p - c; k.ball((s * .24, .04, z * .37), (.065, .10, .05), INK, OWN, 10, 7)
k.done('star')

# ---- 터널: 속이 비치는 젤리 무지개. 길이 5.2, 안 1.75, 밖 2.1
k = Clay(lambda p: V((0, p.y - .6, p.z))); L, ri, ro = 2.6, 1.75, 2.1; n = 60; sec = 26
def arch(r, x, a): return (x, max(-.05, math.sin(a) * r), math.cos(a) * r)
rib = lambda x: .5 + .5 * math.cos(x / (2 * L / 5) * 2 * pi + pi)
rows = [[k.add(arch(ro - .10 + .14 * rib(x) ** .7 - (.10 if i in (0, n) else 0), x, a), dim(W, .70 + .30 * rib(x)), TINT) for a in (j / sec * pi for j in range(sec + 1))] for i, x in enumerate((-L + 2 * L * i / n for i in range(n + 1)))]; k.grid(rows)
k.out = lambda p: V((0, .6 - p.y, -p.z)); rows2 = [[k.add(arch(ri, x, a), dim(W, .5), TINT) for a in (j / sec * pi for j in range(sec + 1))] for x in (-L + 2 * L * i / 8 for i in range(9))]; k.grid(rows2)
for x in (-L, L):                                # 입구를 두른 빛나는 띠
    keep = len(k.f); tube(k, [arch((ri + ro) / 2, x, j / 28 * pi) for j in range(29)], lambda u: .25, lambda u: W, TGLOW, 10)
    for z in (-1, 1): k.out = lambda p, c=V((x, .06, z * (ri + ro) / 2)): p - c; k.ball((x, .08, z * (ri + ro) / 2), (.36, .24, .36), CREAM, OWN, 14, 9)
k.done('tunnel')

# ---- 통통 젤리: 받침 위의 말랑한 푸딩
k = Clay(lambda p: V((p.x, p.y - .1, p.z)))
spin(k, [(1.62, -.06, dim(CREAM, .7), OWN), (1.66, .05, CREAM, OWN), (1.56, .15, CREAM, OWN), (1.40, .17, dim(CREAM, .8), OWN)], 40)
spin(k, [(1.42, .14, W, TGLOW), (1.36, .24, W, TGLOW), (1.26, .27, W, TGLOW)], 40)
spin(k, [(1.27, .22, dim(W, .7), TINT), (1.24, .36, dim(W, .85), TINT), (1.12, .47, W, TINT), (.8, .54, W, TINT), (.4, .57, W, TINT), (0, .58, W, TINT)], 40)
bake(k, .5, .6); 
for i in range(5):                                # 빛나는 점무늬
    a = i / 5 * 2 * pi + .3; c = V((math.cos(a) * .74, .545, math.sin(a) * .74)); k.out = up; mid = k.add(c + V((0, .045, 0)), CREAM, GLOW); k.grid([[mid] * 14, [k.add(c + V((math.cos(q) * .17, .0, math.sin(q) * .17)), CREAM, GLOW) for q in (j / 14 * 2 * pi for j in range(14))]], True)
k.done('pad')

# ---- 뺑뺑이: 반지름 1 인 원판과 손잡이
k = Clay(lambda p: V((p.x * .4, 1, p.z * .4))); S = 72; PIE = [lin(c) for c in ('#4f7bff', '#26c6b0', '#ffc13a', '#ff6a55', '#8f6bff', '#5fd36a')]
for r0, r1, y0, y1 in ((.24, .6, .16, .16), (.6, .955, .16, .15)):
    for s in range(6):
        rows = [[k.add((math.cos(q) * r, y, math.sin(q) * r), PIE[s], OWN) for q in ((s * 12 + j) / S * 2 * pi for j in range(13))] for r, y in ((r0, y0), (r1, y1))]; k.grid(rows)
k.out = lambda p: V((p.x, (p.y - .08) * 3, p.z)); spin(k, [(.95, .15, CREAM, OWN), (.975, .175, CREAM, OWN), (1.0, .12, CREAM, OWN), (1.0, .04, dim(CREAM, .7), OWN), (.96, -.04, dim(CREAM, .5), OWN)], S)
k.out = lambda p: V((p.x, .3, p.z)); spin(k, [(.27, .15, CREAM, OWN), (.25, .22, CREAM, OWN), (.13, .28, CREAM, OWN), (.10, .5, dim(CREAM, .9), OWN), (.11, .62, CREAM, OWN), (.06, .66, CREAM, OWN)], 28)
bake(k, .3, .6)
k.out = lambda p: p - V((0, .78, 0)); k.ball((0, .78, 0), (.17, .17, .17), WARM, GLOW, 20, 14)
for i in range(18): a = i / 18 * 2 * pi; c = V((math.cos(a) * .978, .175, math.sin(a) * .978)); k.out = lambda p, c=c: p - c; k.ball(c, (.026, .026, .026), [WARM, lin('#8fe8ff')][i % 2], GLOW, 8, 5)
k.done('wheel')

# ---- 울타리 기둥: 빛나는 알사탕을 얹었다
k = Clay(lambda p: V((p.x, .1, p.z))); spin(k, [(.30, -.7, dim(CREAM, .5), OWN), (.30, 0, CREAM, OWN), (.22, .10, CREAM, OWN), (.17, .5, CREAM, OWN), (.17, .85, CREAM, OWN), (.23, .95, dim(CREAM, .85), OWN), (.1, 1.02, CREAM, OWN)], 14); bake(k, .4, .6); k.out = lambda p: p - V((0, 1.2, 0)); k.ball((0, 1.2, 0), (.27, .27, .27), W, TGLOW, 16, 11); k.done('post')

# ---- 은방울꽃 가로등
k = Clay(lambda p: V((p.x, 0, p.z))); P = [(0, -.8, 0), (.05, .8, 0), (0, 2.2, 0), (.12, 3.5, 0), (.55, 4.5, 0), (1.25, 5.0, 0), (1.95, 4.95, 0), (2.4, 4.6, 0)]
def curve(u): u = u * (len(P) - 1); i = min(len(P) - 2, int(u)); f = u - i; a, b, c, d = (V(P[max(0, min(len(P) - 1, i + o))]) for o in (-1, 0, 1, 2)); return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
tube(k, [curve(i / 44) for i in range(45)], lambda u: .17 - .11 * u, lambda u: mix(dim(LEAF, .7), lin('#7fe0b0'), u), OWN, 10)
for s, h in ((1, 2.3), (-1, 1.7)):                 # 넓은 잎 두 장
    rows = [[], [], []]
    for j in range(13):
        u = j / 12; w = .42 * math.sin(pi * (u * .93 + .05)) ** .9; c = V((s * (.1 + .95 * u ** 1.6), -.1 + h * math.sin(u * 1.75), .25 * s * u))
        for q, o in enumerate((-1, 0, 1)): rows[q].append(k.add(c + V((s * .10 * abs(o), 0, w * o)), mix(dim(LEAF, .75), lin('#58c99f'), u) if o else dim(LEAF, .8), OWN))
    k.out = lambda p, s=s: V((-s, .8, 0)); k.grid(rows); k.out = lambda p, s=s: V((s, -.8, 0)); k.grid([[k.add(k.v[p] + V((s * .02, -.03, 0)), dim(LEAF, .5), OWN) for p in r] for r in rows])
for u, r in ((.72, .36), (.86, .42), (1, .46)):          # 종 모양 등
    c = curve(u) - V((0, .22, 0)); tube(k, [curve(u), c], lambda u: .03, lambda u: LEAF, OWN, 6); seg = 24; rows = []
    for w, y, fl in ((0, 0, 0), (.5, -.03, 0), (.86, -.22, 0), (1, -.6, 0), (.98, -.95, .02), (1.14, -1.18, .10)): rows.append([k.add(c, CREAM, GLOW)] * seg if w == 0 else [k.add(c + V((math.cos(q) * r * w * (1 + fl * math.cos(6 * q)), r * y - fl * r * .5 * math.cos(6 * q), math.sin(q) * r * w * (1 + fl * math.cos(6 * q)))), mix(CREAM, WARM, smooth(-y * .9)), GLOW) for q in (j / seg * 2 * pi for j in range(seg))])
    k.out = lambda p, c=c: V((p.x - c.x, .3, p.z - c.z)); k.grid(rows, True); k.out = lambda p, c=c: V((c.x - p.x, -.4, c.z - p.z)); k.grid([[k.add(k.v[p] * 1, dim(WARM, .9), GLOW) for p in r] for r in rows[2:]], True); k.out = lambda p, c=c, r=r: p - (c - V((0, r * 1.15, 0))); k.ball(c - V((0, r * 1.15, 0)), (r * .3,) * 3, YEL, GLOW, 12, 8)
k.done('lamp')

# ---- 야광 풀
k = Clay(lambda p: V((p.x, .3, p.z)))
for i in range(5):
    a = i * 2.4 + .4; h = .42 + .2 * (i % 3) / 2; d = V((math.cos(a), 0, math.sin(a))); tube(k, [d * (.10 + .26 * u * u) + V((0, -.05 + h * u, 0)) for u in (j / 5 for j in range(6))], lambda u: .062 * (1 - u) ** .6 + .008, lambda u: mix(dim(LEAF, .55), lin('#5fe3b4'), u), OWN, 6)
    if i % 2 == 0: c = d * .36 + V((0, h - .04, 0)); k.out = lambda p, c=c: p - c; k.ball(c, (.10, .11, .10), W, TGLOW, 10, 7); k.out = lambda p: V((p.x, .3, p.z))
k.done('grass')

# ---- 달: 고깔모자를 쓰고 잠든 초승달
k = Clay(lambda p: p); n, m = 60, 22; rows = []; top = lin('#fff6c8')
for i in range(n + 1):
    u = i / n; a = pi * .36 + u * 2 * pi * .64; w = math.sin(pi * u) ** .62 * .62; r = 1.62 - (.0 + .05) * w; c = V((math.cos(a) * r, math.sin(a) * r, 0)) + V((-w * math.cos(a) * .35, -w * math.sin(a) * .35, 0)); d = V((math.cos(a), math.sin(a), 0)); w = max(w, .012)
    rows.append([k.add(c + d * math.cos(q) * w * .92 + V((0, 0, 1)) * math.sin(q) * w * .85, mix(MOON, top, .5 + .5 * math.cos(q)), GLOW) for q in (j / m * 2 * pi for j in range(m))])
cs = [sum((k.v[p] for p in r), V()) / m for r in rows]
for i in range(n):
    for j in range(m): f = [rows[i][j], rows[i][(j + 1) % m], rows[i + 1][(j + 1) % m], rows[i + 1][j]]; q = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if q.dot(k.v[f[0]] - cs[i]) > 0 else f[::-1])
for z in (-1, 1):
    fz = z * .53
    for x, y in ((-1.62, .16), (-1.12, .16)): tube(k, [(x + .15 * math.cos(q), y - .10 * math.sin(q), fz * (1.03 - .10 * abs(x + 1.37))) for q in (j / 10 * pi for j in range(11))], lambda u: .034, lambda u: INK, OWN, 7)
    tube(k, [(-1.37 + .10 * math.cos(q), -.10 - .09 * math.sin(q), fz * 1.05) for q in (j / 8 * pi for j in range(9))], lambda u: .030, lambda u: INK, OWN, 7)
    for x in (-1.80, -.98): k.out = lambda p, c=V((x, -.08, fz * .86)): p - c; k.ball((x, -.08, fz * .86), (.13, .085, .06), CHEEK, OWN, 12, 7)
# 고깔모자
H = [V(p) for p in ((-.62, 1.28, 0), (-.72, 1.72, 0), (-.95, 2.12, 0), (-1.40, 2.32, 0), (-1.88, 2.10, 0), (-2.02, 1.72, 0))]
def hat(u): u = u * 5; i = min(4, int(u)); f = u - i; a, b, c, d = (H[max(0, min(5, i + o))] for o in (-1, 0, 1, 2)); return .5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
tube(k, [hat(i / 34) for i in range(35)], lambda u: .72 * (1 - u) ** .8 + .05, lambda u: DEEP if math.sin(u * 30) > 0 else lin('#7f9bff'), OWN, 20)
tube(k, [(-.62 + .72 * math.cos(q) * .98, 1.26 + .10 * math.cos(q), .70 * math.sin(q)) for q in (j / 30 * 2 * pi for j in range(31))], lambda u: .17, lambda u: CREAM, OWN, 10)
k.out = lambda p: p - H[-1]; k.ball(H[-1], (.24, .24, .24), CREAM, OWN, 16, 11); k.done('moon')
save(out)
