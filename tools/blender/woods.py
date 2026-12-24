# 우리 반 숲속 마을의 물건을 빚어 GLB로 내보낸다.
# node tools/blender/woods-path.mjs > path.json 다음에  python tools/blender/woods.py path.json public/models/woods.glb
# 색 = 제 색 x 그늘.  uv.x: 1 제 색, 0 게임에서 입힌 색, 2 제 색으로 빛남
import bpy, sys, math, random, json
from clay import V, Clay, lin, mix, smooth, save
J = json.load(open(sys.argv[1])); out = sys.argv[2]; pi = math.pi; random.seed(8); T = J['TREE']
bpy.ops.wm.read_factory_settings(use_empty=True)
CREAM, BARK, BARK2, WOOD, WOOD2, LEAF, WARM, MOSS, YEL, RED, STONE, INK = map(lin, ('#fff4dc', '#8a5a3c', '#5f3a2a', '#d79a5b', '#a96b3c', '#6fc24a', '#ffd571', '#7fb648', '#ffc72c', '#ef4b3f', '#b9b4a6', '#43290a'))
OWN, TINT, GLOW = 1, 0, 2; W = (1, 1, 1); dim = lambda c, k: tuple(x * k for x in c); cs, sn = math.cos, math.sin
up = lambda p: V((0, 1, 0))
def n3(p):                                       # 부드러운 덩어리 무늬
    x, y, z = p; return (sn(x * 1.7 + 1.3 * sn(z * 1.1)) + sn(y * 1.9 + 1.7 * sn(x * .9 + 2)) + sn(z * 1.6 + 1.1 * sn(y * 1.3 + 4))) / 3
def bake(k, dist, dark, rays=30, floor=None): ao = k.shade(dist, rays, dark=0, floor=floor); k.c = [c if u == GLOW else dim(c, dark + (1 - dark) * a) for a, c, u in zip(ao, k.c, k.u)]
def spin(k, prof, seg=32, o=(0, 0, 0), wob=None):
    rows = []
    for r, y, c, m in prof:
        if r < 1e-4: rows.append([k.add(V(o) + V((0, y, 0)), c, m)] * seg); continue
        row = []
        for j in range(seg): q = j / seg * 2 * pi; w = wob(q, y) if wob else 1; row.append(k.add(V(o) + V((cs(q) * r * w, y, sn(q) * r * w)), dim(c, .82 + .18 * min(1.2, w)) if wob else c, m))
        rows.append(row)
    k.grid(rows, True)
def tube(k, pts, rad, col, m, sec=10):
    pts = [V(p) for p in pts]; rows = []; n = len(pts); ref = V((0, 0, 1))
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); a = d.cross(ref); a = (a if a.length > .05 else d.cross(V((1, 0, 0)))).normalized(); b = d.cross(a); u = i / (n - 1); rows.append([k.add(p + (a * cs(q) + b * sn(q)) * rad(u), col(u), m) for q in (j / sec * 2 * pi for j in range(sec))])
    for i in range(n - 1):
        for j in range(sec): f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m0 = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m0.dot(k.v[f[0]] - pts[i]) > 0 else f[::-1])
    for i, s in ((0, -1), (n - 1, 1)):           # 끝을 둥글게 막는다
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized() * s; k.out = lambda p, d=d: d; c = k.add(pts[i] + d * rad(i / (n - 1)) * .35, col(i / (n - 1)), m); k.grid([[c] * sec, rows[i]], True)
def box(k, c, h, col, m=OWN, yaw=0, bev=.06, tilt=0):        # 모서리가 둥근 널빤지. h = 반 크기
    c = V(c); ax = V((cs(yaw), 0, -sn(yaw))); az = V((sn(yaw), 0, cs(yaw))); ay = V((0, 1, 0))
    if tilt: ax, ay = ax * cs(tilt) + ay * sn(tilt), ay * cs(tilt) - ax * sn(tilt)
    P = lambda x, y, z: c + ax * x + ay * y + az * z; hx, hy, hz = h; b = min(bev, hx * .5, hy * .5, hz * .5); k.out = lambda p: p - c; seg = 16
    def ring(y, i):
        r = []
        for q in range(4):
            for e in (0, 1, 2, 3): a = (q + e / 3) * pi / 2; sx = 1 if q in (0, 3) else -1; sz = 1 if q in (0, 1) else -1; r.append(k.add(P(sx * (hx - b) + cs(a) * (b - i), y, sz * (hz - b) + sn(a) * (b - i)), col, m))
        return r
    lo, hi = k.add(P(0, -hy, 0), col, m), k.add(P(0, hy, 0), col, m); k.grid([[lo] * seg, ring(-hy, b * .7), ring(-hy + b * .7, 0), ring(hy - b * .7, 0), ring(hy, b * .7), [hi] * seg], True)
# 잎 덩어리: 작은 잎 무더기가 뭉친 구름
FIB = [V((cs(i * 2.39996) * math.sqrt(1 - z * z), z, sn(i * 2.39996) * math.sqrt(1 - z * z))) for i in range(64) for z in [1 - (i + .5) / 32]]
def puff(k, c, r, base=W, seg=26, rings=17, bump=.17, sq=.86, low=.52, m=TINT):
    c = V(c); rr = random.Random(int(abs(c.x * 71 + c.y * 37 + c.z * 13) * 10)); dirs = [(d + V((rr.uniform(-.16, .16), rr.uniform(-.16, .16), rr.uniform(-.16, .16)))).normalized() for d in FIB]; k.out = lambda p: p - c; rows = []
    for i in range(rings + 1):
        a = pi * i / rings; row = []
        for j in range(seg):
            if i in (0, rings) and j: row.append(row[0]); continue
            b = 2 * pi * j / seg + (i % 2) * pi / seg; d = V((sn(a) * cs(b), cs(a), sn(a) * sn(b))); q = sorted((d - e).length for e in dirs)[:2]; h = smooth(min(1, (q[1] - q[0]) / .24)); s = r * (1 - bump * .5 + bump * h); t = .5 + .5 * d.y
            row.append(k.add(c + V((d.x * s, d.y * s * sq, d.z * s)), dim(base, (low + (1 - low) * t ** .8) * (.80 + .22 * h)), m))
        rows.append(row)
    k.grid(rows, True)
bark = lambda q, y, n=11: 1 + .055 * sn(q * n + 1.6 * sn(y * .7 + q * 2)) + .03 * sn(q * n * 2.3 + y * 1.4)

# ---- 나무집: 큰 그루터기를 뿌리 길이 감아 오르고, 위에 마루와 줄기가 있다 (나무집 가운데가 0)
k = Clay(lambda p: V((p.x, .0, p.z))); r0, ro, Y, a0, a1, a2 = T['r'], T['ro'], T['y'], T['a0'], T['a1'], T['a2']
spin(k, [(6.1, -.4, dim(BARK2, .8), OWN), (5.75, .3, BARK, OWN), (5.45, 1.2, BARK, OWN), (5.3, 2.4, BARK, OWN), (5.28, 3.6, BARK, OWN), (5.35, 4.8, BARK, OWN), (5.5, 5.5, dim(BARK, .9), OWN)], 110, wob=lambda q, y: bark(q, y, 23))
N = 96; hh = lambda a: Y * min(1, max(0, (a - a0) / (a1 - a0))); A = [a0 + (a2 - a0) * i / N for i in range(N + 1)]
rows = []                                        # 길의 바깥 벽(나무껍질)
for a in A:
    h = hh(a); row = []
    for j in range(10): y = -.4 + (h + .1 - (-.4)) * j / 9; w = 1 + .010 * sn(a * 60 + sn(y * 1.3) * 2) + .006 * sn(a * 131 + y * 2) + .035 * (1 - smooth((y + .4) / 1.1)); row.append(k.add((cs(a) * ro * w, y, sn(a) * ro * w), dim(mix(BARK2, BARK, .3 + .7 * j / 9), .8 + 9 * (w - 1) if w < 1.03 else 1.05), OWN))
    rows.append(row)
k.grid(rows)
for a, s in ((a0, -1), (a2, 1)):                 # 양 끝 벽
    k.out = lambda p, a=a, s=s: V((-sn(a) * s, 0, cs(a) * s)); h = hh(a); k.grid([[k.add((cs(a) * r, y, sn(a) * r), dim(BARK, .8), OWN) for r in (r0 - .3, 6.8, ro)] for y in (-.4, h * .5, h)])
npl = 34                                         # 길에 깐 널빤지
for i in range(npl):
    p, q = a0 + (a2 - a0) * i / npl, a0 + (a2 - a0) * (i + 1) / npl; g = .012; col = mix(WOOD, WOOD2, random.uniform(0, .45)); hp, hq = hh(p), hh(q); r1, r2 = r0 - .15, ro + .14 + random.uniform(-.05, .07); k.out = lambda p: V((0, 1, 0)); f = lambda a, r, h: (cs(a) * r, h, sn(a) * r); m = 5
    top = [[k.add(f(p + g + (q - p - 2 * g) * u, r1 + (r2 - r1) * v / m, (hp + (hq - hp) * u) + .03 - (.05 if u in (0, 1) else 0)), dim(col, .8 if u in (0, 1) else 1), OWN) for v in range(m + 1)] for u in (0, .12, .88, 1)]; k.grid(top)
    k.out = lambda v, a=(p + q) / 2: V((cs(a), 0, sn(a))); k.grid([[k.add(f(p + g + (q - p - 2 * g) * u, r2, (hp + (hq - hp) * u) + d), dim(col, .75), OWN) for d in (.0, -.2)] for u in (0, 1)])
for a, rr in ((a0 + .02, ro + .1), (a0 + .5, ro + .1), (a0 + 1.0, ro + .1), (a0 + 1.5, ro + .1), (a0 + 2.0, ro + .1), (a1 + .03, ro + .1)):      # 길가 말뚝
    c = V((cs(a) * rr, hh(a), sn(a) * rr)); k.out = lambda p, c=c: V((p.x - c.x, .1, p.z - c.z)); spin(k, [(.17, -.4, WOOD2, OWN), (.17, .5, WOOD, OWN), (.2, .62, WOOD, OWN), (.13, .74, CREAM, OWN), (0, .77, CREAM, OWN)], 12, c)
L = [V((cs(a) * (ro + .1), hh(a) + .5 - .16 * abs(sn((a - a0) / .5 * pi)), sn(a) * (ro + .1))) for a in [a0 + .02 + (a1 + .01 - a0) * i / 70 for i in range(71)]]; tube(k, L, lambda u: .05, lambda u: CREAM, OWN, 7)
seg = 72; k.out = up                             # 마루
for i in range(-9, 9):
    z0, z1 = i * .625 + .015, (i + 1) * .625 - .015; col = mix(WOOD, WOOD2, random.uniform(0, .5)); rr = r0 + .02
    def edge(z): return math.sqrt(max(.02, rr * rr - z * z))
    zs = [z0, z0 + .05, z1 - .05, z1]; k.grid([[k.add((edge(z) * (-1 + 2 * j / 12), Y + (.0 if 0 < q < 3 else -.05), z), dim(col, 1 if 0 < q < 3 else .72), OWN) for j in range(13)] for q, z in enumerate(zs)])
k.out = lambda p: V((p.x, 0, p.z)); spin(k, [(r0 - .1, Y - .75, dim(WOOD2, .7), OWN), (r0 + .1, Y - .55, WOOD2, OWN), (r0 + .16, Y - .3, WOOD, OWN), (r0 + .1, Y - .03, WOOD, OWN), (r0 - .05, Y + .02, dim(WOOD, .9), OWN)], seg)
for i in range(9):                               # 뒤쪽 난간
    a = pi * (1.02 + .72 * i / 8); c = V((cs(a) * (r0 - .15), Y, sn(a) * (r0 - .15))); k.out = lambda p, c=c: V((p.x - c.x, .1, p.z - c.z)); spin(k, [(.13, -.1, WOOD2, OWN), (.12, 1, WOOD, OWN), (.17, 1.1, CREAM, OWN), (0, 1.22, CREAM, OWN)], 10, c)
for h in (.45, .92): tube(k, [(cs(a) * (r0 - .15), Y + h - .08 * abs(sn((a / pi - 1.02) / .09 * pi)), sn(a) * (r0 - .15)) for a in (pi * (1.02 + .72 * i / 64) for i in range(65))], lambda u: .05, lambda u: CREAM, OWN, 7)
tx, tz = T['tx'] - T['x'], T['tz'] - T['z']; o = V((tx, Y, tz)); k.out = lambda p: V((p.x - tx, 0, p.z - tz))      # 위로 뻗은 줄기
spin(k, [(3.1, -.2, BARK2, OWN), (2.75, .25, BARK, OWN), (2.45, 1.0, BARK, OWN), (2.25, 2.4, BARK, OWN), (2.15, 4, BARK, OWN), (2.2, 5.6, BARK, OWN), (2.5, 7.4, dim(BARK, .8), OWN), (3.2, 9, dim(BARK, .6), OWN)], 60, o, lambda q, y: bark(q, y, 12))
for a, l, h in ((.5, 5.2, 4.8), (2.5, 5.4, 4.6), (4.2, 4.6, 5.2), (5.6, 4.8, 5.0)):
    d = V((cs(a), 0, sn(a))); tube(k, [o + d * (1.6 + l * u) + V((0, h + 3.6 * u ** 1.4, 0)) for u in (j / 12 for j in range(13))], lambda u: .8 - .45 * u, lambda u: mix(BARK, BARK2, u), OWN, 12)
def window(k, c, n, r, col=WARM):                # 둥근 창. n 바깥쪽
    c, n = V(c), V(n).normalized(); a = V((0, 1, 0)).cross(n).normalized(); b = n.cross(a); k.out = lambda p: n; mid = k.add(c + n * .10, mix(col, W, .35), GLOW); R = lambda s, d, col, m: [k.add(c + a * cs(q) * s + b * sn(q) * s + n * d, col, m) for q in (j / 24 * 2 * pi for j in range(24))]; k.grid([[mid] * 24, R(r * .5, .10, col, GLOW), R(r, .08, dim(col, .85), GLOW)], True)
    tube(k, [c + a * cs(q) * r * 1.06 + b * sn(q) * r * 1.06 + n * .08 for q in (j / 28 * 2 * pi for j in range(29))], lambda u: .13 * (r / .7) ** .5, lambda u: CREAM, OWN, 8)
    for d in (a, b): tube(k, [c - d * r + n * .13, c + n * .15, c + d * r + n * .13], lambda u: .05, lambda u: CREAM, OWN, 6)
def door(k, c, n, w, h, col):
    c, n = V(c), V(n).normalized(); a = V((0, 1, 0)).cross(n).normalized(); k.out = lambda p: n; pts = [(-1, 0)] + [(-cs(q), h / w - 1 + sn(q)) for q in (j / 14 * pi for j in range(15))] + [(1, 0)]; mid = k.add(c + V((0, h * .45, 0)) + n * .16, col, OWN); ring = [k.add(c + a * x * w + V((0, y * w, 0)) + n * .10, dim(col, .8), OWN) for x, y in pts]; ring2 = [k.add(c + a * x * w * .85 + V((0, .04 + y * w * .9, 0)) + n * .16, col, OWN) for x, y in pts]; k.grid([[mid] * len(pts), ring2, ring], True)
    tube(k, [c + a * x * w * 1.06 + V((0, y * w * 1.03, 0)) + n * .10 for x, y in pts], lambda u: .13, lambda u: CREAM, OWN, 8); q = c + a * w * .5 + V((0, h * .45, 0)) + n * .24; k.out = lambda p: p - q; k.ball(q, (.09, .09, .09), YEL, OWN, 10, 7)
for a, y, r in ((1.02, .95, .42), (1.34, 1.35, .55), (1.78, 2.1, .68), (2.18, 1.2, .6), (2.2, 3.5, .62), (2.66, 2.9, .74)): window(k, (cs(a) * (ro - .02), y, sn(a) * (ro - .02)), (cs(a), 0, sn(a)), r)
door(k, (cs(2.56) * (ro - .04), -.05, sn(2.56) * (ro - .04)), (cs(2.56), 0, sn(2.56)), .62, 1.75, RED)
door(k, (tx, Y, tz + 2.62), (0, 0, 1), .8, 2.05, lin('#2aa58f')); window(k, (tx + 1.62, Y + 1.55, tz + 1.72), (.7, 0, .72), .42); window(k, (tx - 1.62, Y + 1.55, tz + 1.72), (-.7, 0, .72), .42)
bake(k, 1.6, .42, 26, -.1)
for i in range(46):                              # 이끼와 작은 버섯
    a = random.uniform(-.4, pi + .9); on = a0 < a < a2; r = (ro if on else 5.6) + .02; h = random.uniform(.0, max(.3, (hh(a) if on else 5) - .5)); c = V((cs(a) * r, h, sn(a) * r)); s = random.uniform(.16, .42); k.out = lambda p, c=c: p - c; k.ball(c, (s, s * .7, s), dim(MOSS, random.uniform(.6, 1.05)), OWN, 9, 6)
k.done('house')
# 문패: 우리 반 이름이 들어갈 널빤지 (글자는 게임이 그린다)
k = Clay(lambda p: p); box(k, (0, 0, 0), (3.1, .78, .13), WOOD, bev=.12); box(k, (0, .82, .02), (3.2, .11, .2), WOOD2, bev=.08); box(k, (0, -.82, .02), (3.2, .11, .2), WOOD2, bev=.08)
for x in (-2.6, 2.6): tube(k, [(x, .85, 0), (x, 1.9, -.25)], lambda u: .06, lambda u: CREAM, OWN, 7); k.out = lambda p, c=V((x, .0, .16)): p - c; k.ball((x, .0, .16), (.11, .11, .07), YEL, OWN, 10, 7)
bake(k, .5, .7); k.done('board')
k = Clay(lambda p: p); random.seed(3)            # 나무집 위의 잎 구름 (줄기 가운데, 마루 높이가 0)
for x, y, z, r in ((0, 11.2, 0, 5.2), (5.4, 9.7, 1.0, 3.9), (-5.5, 9.6, .8, 3.9), (3.2, 9.6, -4.0, 4.0), (-3.4, 9.7, -4.0, 4.0), (2.6, 9.4, 3.4, 3.1), (-2.7, 9.5, 3.3, 3.1), (7.9, 8.4, -1.6, 2.6), (-8.1, 8.3, -1.4, 2.7), (.4, 14.2, -1.4, 3.6), (4.2, 12.6, -.6, 3.3), (-4.1, 12.5, -.8, 3.3)): puff(k, (x, y, z), r, seg=34, rings=22, bump=.13)
bake(k, 3, .5, 20); k.done('crown')

# ---- 미끄럼틀 (숲 자리 그대로)
S = J['slide']; k = Clay(up); rows = []; under = []; n = 14; wid = 1.02
for i, (x, y, z, r, g) in enumerate(S):
    s = V((cs(r), 0, -sn(r))); prof = [(-1.16, .62), (-1.14, .72), (-1.02, .74), (-.94, .62), (-.84, .30), (-.6, .10), (-.3, .02), (0, 0), (.3, .02), (.6, .10), (.84, .30), (.94, .62), (1.02, .74), (1.14, .72), (1.16, .62)]
    rows.append([k.add(V((x, y - .06 + h, z)) + s * u * wid, CREAM if abs(u) > .93 else dim(YEL, .9 + .1 * cs(i * .7)), OWN) for u, h in prof]); under.append([k.add(V((x, y - .16 + h * .96 - .04, z)) + s * u * 1.02 * wid, dim(YEL, .72), OWN) for u, h in prof])
k.grid(rows); k.out = lambda p: V((0, -1, 0)); k.grid(under)
for a, b in ((rows, under),):
    for e in (0, -1): k.out = lambda p, e=e: V((0, .4, 0)); k.grid([[r[e] for r in a], [r[e] for r in b]])
    for i in (0, -1): k.grid([a[i], b[i]])
for i in range(12, len(S) - 2, 11):
    x, y, z, r, g = S[i]; s = V((cs(r), 0, -sn(r)))
    for q in (-1, 1): p = V((x, y, z)) + s * q * .8; tube(k, [(p.x + s.x * q * .35, g - .3, p.z + s.z * q * .35), (p.x, y - .1, p.z)], lambda u: .13, lambda u: WOOD, OWN, 9)
    if y - g > 1.6: tube(k, [V((x, g + (y - g) * .5, z)) - s * 1.0, V((x, g + (y - g) * .5, z)) + s * 1.0], lambda u: .08, lambda u: WOOD2, OWN, 7)
bake(k, .9, .6, 22); k.done('slide')

# ---- 통통 버섯: 갓(반지름 1, 꼭대기가 0)과 자루(높이 1)
k = Clay(lambda p: p - V((0, -.35, 0))); prof = [(0, 0), (.25, -.012), (.5, -.06), (.72, -.16), (.88, -.30), (.98, -.46), (1.0, -.58), (.95, -.66), (.84, -.66)]
spin(k, [(r, y, dim(W, .72 + .28 * smooth(1 + y * 1.3)), TINT) for r, y in prof], 44); k.out = lambda p: V((0, -1, 0)); spin(k, [(.85, -.655, dim(CREAM, .9), OWN), (.6, -.60, dim(CREAM, .74), OWN), (.25, -.56, dim(CREAM, .5), OWN)], 44)
dome = lambda r: -.012 - .30 * r * r if r < .7 else -.16 - (r - .7) * 1.0
for i in range(13):
    a = i * 2.39996 + .5; r = [0, .42, .47, .40, .72, .76, .73, .78, .70, .93, .92, .94, .93][i]; s = [.19, .12, .15, .1, .12, .09, .13, .1, .11, .07, .09, .06, .08][i]; y = [-.0, -.045, -.055, -.04, -.165, -.19, -.17, -.205, -.15, -.38, -.36, -.40, -.37][i]; c = V((cs(a) * r, y, sn(a) * r)); nn = V((cs(a) * r * (.5 if r < .6 else 1.1), 1 if r < .6 else .8 if r < .85 else .3, sn(a) * r * (.5 if r < .6 else 1.1))).normalized(); x = nn.cross(V((.3, .2, 1))).normalized(); z = nn.cross(x); k.out = lambda p, nn=nn: nn; k.grid([[k.add(c + nn * .035, CREAM, OWN)] * 14, [k.add(c + (x * cs(q) + z * sn(q)) * s * .7 + nn * .028, CREAM, OWN) for q in (j / 14 * 2 * pi for j in range(14))], [k.add(c + (x * cs(q) + z * sn(q)) * s - nn * .02, dim(CREAM, .85), OWN) for q in (j / 14 * 2 * pi for j in range(14))]], True)
k.done('cap')
k = Clay(lambda p: V((p.x, 0, p.z))); spin(k, [(.66, -.35, dim(CREAM, .6), OWN), (.62, 0, dim(CREAM, .82), OWN), (.50, .28, CREAM, OWN), (.44, .6, CREAM, OWN), (.46, .82, dim(CREAM, .85), OWN), (.52, 1.0, dim(CREAM, .6), OWN)], 28, wob=lambda q, y: 1 + .03 * sn(q * 7 + y * 3)); k.done('stem')

# ---- 버섯집
k = Clay(lambda p: V((p.x, 0, p.z))); spin(k, [(2.35, -.5, dim(CREAM, .7), OWN), (2.2, 0, CREAM, OWN), (2.0, .7, CREAM, OWN), (1.85, 1.7, CREAM, OWN), (1.9, 2.6, dim(CREAM, .9), OWN), (2.2, 3.1, dim(CREAM, .6), OWN)], 48, wob=lambda q, y: 1 + .018 * sn(q * 6 + y * 2))
door(k, (0, 0, 2.1), (0, 0, 1), .66, 1.7, lin('#2aa58f')); window(k, (1.45, 1.35, 1.35), (.72, 0, .7), .42); window(k, (-1.45, 1.35, 1.35), (-.72, 0, .7), .42)
for i in range(5): s = .5 - i * .06; k.out = lambda p, c=V((0, -.1, 2.7 + i * .75)): p - c; k.ball((.25 * sn(i * 2), -.06, 2.75 + i * .8), (s, .14, s * .8), dim(STONE, random.uniform(.85, 1.1)), OWN, 14, 7)
tube(k, [(1.7, 4.2, -.6), (1.72, 5.4, -.6)], lambda u: .30, lambda u: STONE, OWN, 14); tube(k, [(1.72, 5.35, -.6), (1.72, 5.6, -.6)], lambda u: .40, lambda u: dim(STONE, .85), OWN, 14); bake(k, 1.1, .55, 26, 0)
k.out = lambda p: p - V((0, 3.2, 0)); R = 3.35; roof = [(0, 5.75), (.6, 5.68), (1.25, 5.35), (1.95, 4.75), (2.65, 4.0), (3.15, 3.3), (3.38, 2.75), (3.3, 2.42), (3.0, 2.4)]; spin(k, [(r, y, dim(W, .62 + .38 * smooth((y - 2.2) / 2.6)), TINT) for r, y in roof], 52); k.out = lambda p: V((0, -1, 0)); spin(k, [(3.02, 2.41, dim(CREAM, .8), OWN), (2.4, 2.6, dim(CREAM, .6), OWN), (1.8, 2.75, dim(CREAM, .4), OWN)], 52)
def onroof(r): i = next(i for i in range(len(roof) - 1) if roof[i + 1][0] >= r); (a, b), (c, d) = roof[i], roof[i + 1]; f = (r - a) / (c - a); t = V((c - a, d - b)).normalized() if 0 else None; return b + (d - b) * f, math.atan2(b - d, c - a)
for i in range(17):
    a = i * 2.39996; r = .35 + 2.55 * math.sqrt(i / 16); s = random.uniform(.24, .46); y, t = onroof(r); c = V((cs(a) * r, y, sn(a) * r)); nn = V((cs(a) * sn(t), cs(t), sn(a) * sn(t))); x = V((-sn(a), 0, cs(a))); z = nn.cross(x); k.out = lambda p, nn=nn: nn; k.grid([[k.add(c + nn * .10, CREAM, OWN)] * 16, [k.add(c + (x * cs(q) + z * sn(q)) * s * .7 + nn * .08, CREAM, OWN) for q in (j / 16 * 2 * pi for j in range(16))], [k.add(c + (x * cs(q) + z * sn(q)) * s - nn * .05, dim(CREAM, .82), OWN) for q in (j / 16 * 2 * pi for j in range(16))]], True)
k.done('hut')

# ---- 통나무 대포: 포신(뒤끝이 0, +z 로 뻗음)과 받침
k = Clay(lambda p: V((p.x, p.y, 0))); seg = 44; bk = lambda q, z: 1 + .035 * sn(q * 13 + sn(z * 2) * 1.5) + .02 * sn(q * 29 + z * 3); zz = [-1.3, -1.15, -.6, 0, .6, 1.2, 1.8, 2.3, 2.5]; rr = [.85, 1.1, 1.2, 1.2, 1.17, 1.15, 1.18, 1.26, 1.22]
ringz = lambda r, z, col, w=True: [k.add((cs(q) * r * (bk(q, z) if w else 1), sn(q) * r * (bk(q, z) if w else 1), z), dim(col, .8 + 4 * (bk(q, z) - 1)) if w else col, OWN) for q in (j / seg * 2 * pi for j in range(seg))]
k.grid([ringz(r, z, BARK) for r, z in zip(rr, zz)], True); k.out = lambda p: V((0, 0, -1)); k.grid([[k.add((0, 0, -1.42), WOOD, OWN)] * seg] + [ringz(r, -1.40 + r * .1, WOOD if i % 2 else WOOD2, False) for i, r in enumerate((.2, .36, .52, .68, .84))], True)
k.out = lambda p: V((0, 0, 1)); k.grid([ringz(1.21, 2.5, WOOD2), ringz(1.12, 2.56, WOOD, False), ringz(1.02, 2.56, WOOD2, False), ringz(.92, 2.5, WOOD, False)], True); k.out = lambda p: V((-p.x, -p.y, 0)); k.grid([ringz(.92, 2.5, dim(WOOD, .8), False), ringz(.9, 1.6, dim(BARK2, .6), False), ringz(.88, .4, dim(BARK2, .2), False)], True); k.out = lambda p: V((0, 0, 1)); k.grid([[k.add((0, 0, .4), dim(BARK2, .12), OWN)] * seg, ringz(.88, .4, dim(BARK2, .2), False)], True)
for z in (-.75, 1.7): tube(k, [(cs(q) * 1.25, sn(q) * 1.25, z) for q in (j / 40 * 2 * pi for j in range(41))], lambda u: .11, lambda u: RED, OWN, 9)
tube(k, [(0, 1.15, .3), (.05, 1.6, .3), (.2, 1.95, .25)], lambda u: .07, lambda u: LEAF, OWN, 7)
for s in (-1, 1): k.out = lambda p, c=V((.2 + s * .3, 2.05, .25)): p - c; k.ball((.2 + s * .32, 2.05, .25), (.34, .10, .2), dim(LEAF, 1.1), OWN, 14, 8)
bake(k, .5, .6); k.done('gun')
k = Clay(lambda p: p)
for s in (-1, 1):
    box(k, (s * 1.42, .75, -.1), (.16, .75, .95), WOOD2, bev=.12)
    for z in (-.95, .95):
        c = V((s * 1.72, .5, z)); k.out = lambda p, s=s, c=c: V((s, 0, 0)) + (p - c) * .8; R = lambda r, x, col: [k.add(c + V((x * s, sn(q) * r, cs(q) * r)), col, OWN) for q in (j / 28 * 2 * pi for j in range(28))]; k.grid([R(.5, -.2, dim(BARK, .7)), R(.56, -.12, BARK), R(.56, .10, BARK), R(.5, .16, WOOD2), R(.36, .16, WOOD), R(.3, .15, WOOD2), R(.16, .16, WOOD), [k.add(c + V((.2 * s, 0, 0)), YEL, OWN)] * 28], True)
box(k, (0, .35, -.6), (1.4, .16, .2), WOOD2); box(k, (0, .35, .7), (1.4, .16, .2), WOOD2); bake(k, .6, .6, 24, 0); k.done('cart')

# ---- 골대: 가지를 엮은 틀과 그물 (입구가 x=0, 그물은 +x 쪽)
k = Clay(lambda p: p); g = J['FIELD']['g']; H = 2.15; D = 1.75; pt = lambda z: V((.0, 0, z))
for z in (-g, g): tube(k, [(0, -.3, z), (.03, .8, z * 1.01), (-.02, 1.6, z * .995), (0, H, z)], lambda u: .20 - .03 * u, lambda u: CREAM if int(u * 7) % 2 else RED, OWN, 14); tube(k, [(0, H, z), (D * .55, H * .82, z), (D, .0, z)], lambda u: .09, lambda u: WOOD, OWN, 9); k.out = lambda p, c=V((0, H + .06, z)): p - c; k.ball((0, H + .06, z), (.28, .28, .28), YEL, OWN, 16, 11)
tube(k, [(0, H, -g + 2 * g * i / 14) for i in range(15)], lambda u: .17, lambda u: CREAM if int(u * 11) % 2 else RED, OWN, 14); tube(k, [(D, .05, -g), (D, .05, g)], lambda u: .09, lambda u: WOOD, OWN, 8); back = lambda u, z: (V((0, H, z)) * (1 - u) + V((D * .55, H * .82, z)) * u) if 0 else V((D * u ** .8 * (1.0), H * (1 - u ** 2.2) , z))
for i in range(1, 10): z = -g + 2 * g * i / 10; tube(k, [back(u / 9, z) for u in range(10)], lambda u: .022, lambda u: W, OWN, 4)
for i in range(1, 8): tube(k, [back(i / 8, -g), back(i / 8, 0), back(i / 8, g)], lambda u: .022, lambda u: W, OWN, 4)
for z in (-g, g):
    for i in range(1, 6): u = i / 6; q = back(u, z); tube(k, [(q.x, 0, z), tuple(q)], lambda v: .02, lambda v: W, OWN, 4)
k.done('goal')
# ---- 공: 알록달록 큰 공
k = Clay(lambda p: p); seg = 48; rings = 28; PAN = [RED, CREAM, YEL, CREAM, lin('#2f9fe0'), CREAM]; rows = []
for i in range(rings + 1):
    a = pi * i / rings; row = []
    for j in range(seg): q = 2 * pi * j / seg; g2 = min(j % 8, 8 - j % 8) / 4; s = 1 - (.03 if j % 8 == 0 and .3 < a < 2.84 else 0); row.append(k.add((sn(a) * cs(q) * s, cs(a) * s, sn(a) * sn(q) * s), YEL if a < .34 or a > pi - .34 else dim(PAN[(j // 8) % 6], .8 if j % 8 == 0 else 1), OWN))
    rows.append(row)
k.grid(rows, True); k.done('ball')

# ---- 연잎과 연꽃
k = Clay(up); seg = 40; f = lambda j: .22 + j / seg * (2 * pi - .44); rows = [[k.add((0, 0, 0), dim(W, .75), TINT)] * (seg + 1)]
for r, y in ((.3, .005), (.62, .0), (.88, .03), (1.0, .10), (1.02, .09)): rows.append([k.add((cs(f(j)) * r, y + .012 * sn(j * 1.571) * r, sn(f(j)) * r), dim(W, (.92 if j % 5 else .72) * (.85 + .2 * r)), TINT) for j in range(seg + 1)])
k.grid(rows); k.out = lambda p: V((p.x, -1, p.z)); k.grid([[k.add((cs(f(j)) * r, y, sn(f(j)) * r), dim(W, .45), TINT) for j in range(seg + 1)] for r, y in ((1.02, .09), (.8, -.05), (.2, -.05))]); k.done('lily')
k = Clay(lambda p: V((p.x, .5, p.z)))
for ring, (n, r, h, t) in enumerate(((8, .46, .20, .25), (7, .34, .36, .7), (5, .2, .44, 1.1))):
    for i in range(n):
        a = i / n * 2 * pi + ring * .4; d = V((cs(a), 0, sn(a))); w = V((-sn(a), 0, cs(a))); rows = []
        for j in range(7): u = j / 6; s = sn(pi * (u * .86 + .07)) * .15; c = d * (r * sn(u * 1.45)) + V((0, .05 + h * u ** 1.6, 0)); rows.append([k.add(c + w * q * s + V((0, abs(q) * .04, 0)) + d * abs(q) * -.03, dim(mix(W, CREAM, 1 - u), .8 + .2 * u), TINT) for q in (-1, 0, 1)])
        k.out = lambda p: V((0, 1, 0)); k.grid(rows); k.out = lambda p: V((0, -1, 0)); k.grid([[k.add(k.v[q] - V((0, .012, 0)), dim(W, .7), TINT) for q in r2] for r2 in rows])
k.out = lambda p: p - V((0, .12, 0)); k.ball((0, .14, 0), (.10, .09, .10), YEL, OWN, 12, 7); k.done('lotus')

# ---- 나무 세 가지
def trunk(k, h, r, seg=22): k.out = lambda p: V((p.x, 0, p.z)); spin(k, [(r * 1.75, -.5, BARK2, OWN), (r * 1.4, 0, BARK, OWN), (r * 1.02, .5, BARK, OWN), (r * .86, h * .5, BARK, OWN), (r * .8, h, dim(BARK, .7), OWN)], seg, wob=lambda q, y: bark(q, y, 7))
for name, h, r, P in (('oak', 2.6, .55, ((0, 4.5, 0, 2.1), (1.5, 3.7, .5, 1.45), (-1.5, 3.8, .3, 1.5), (.3, 3.6, -1.5, 1.4), (-.3, 3.5, 1.45, 1.3), (.5, 5.9, -.1, 1.35))), ('birch', 3.4, .32, ((0, 5.2, 0, 1.55), (.7, 4.2, .4, 1.1), (-.75, 4.4, -.2, 1.15), (0, 6.5, 0, 1.05)))):
    k = Clay(lambda p: p); trunk(k, h, r)
    if name == 'birch': k.c = [mix(CREAM, INK, .75 if sn(p.y * 7 + sn(p.x * 9 + p.z * 5) * 2) > .86 else .06) for p in k.v]
    for x, y, z, q in P: puff(k, (x, y, z), q, seg=18, rings=12, bump=.15)
    bake(k, 1.6, .5, 18, 0); k.done(name)
k = Clay(lambda p: V((p.x, .5, p.z))); trunk(k, 1.4, .36, 14); k.out = lambda p: V((p.x, .5, p.z))
for y, r, h in ((.9, 1.75, 2.0), (2.1, 1.42, 1.9), (3.25, 1.08, 1.7), (4.3, .72, 1.6)):
    fl = lambda q, yy, y=y: 1 + .09 * cs(q * 9 + y * 3) * (1 - min(1, (yy - y) / .5)); spin(k, [(r * .55, y + .12, dim(W, .35), TINT), (r * .96, y - .04, dim(W, .6), TINT), (r, y + .08, dim(W, .85), TINT), (r * .72, y + h * .34, W, TINT), (r * .36, y + h * .68, W, TINT), (0, y + h, W, TINT)], 30, wob=fl)
bake(k, .9, .55, 18, 0); k.done('pine')
k = Clay(lambda p: p); puff(k, (0, .42, 0), .8, seg=15, rings=9, bump=.2, sq=.8); puff(k, (.72, .3, .15), .55, seg=12, rings=7, bump=.2, sq=.8); puff(k, (-.66, .3, .2), .58, seg=12, rings=7, bump=.2, sq=.8); bake(k, .7, .5, 16, 0); k.done('bush')

# ---- 풀, 꽃, 고사리, 돌, 그루터기, 도토리
k = Clay(lambda p: V((p.x, .3, p.z)))
for i in range(5):
    a = i * 2.4 + .3; h = .36 + .22 * (i % 3) / 2; d = V((cs(a), 0, sn(a))); w = V((-sn(a), 0, cs(a))); rows = []
    for j in range(3): u = j / 2; c = d * (.05 + .22 * u * u) + V((0, -.05 + h * u, 0)); s = .055 * (1 - u) + .004; rows.append([k.add(c + w * s * q + d * (.02 if q == 0 else 0), dim(W, .5 + .6 * u), TINT) for q in (-1, 0, 1)])
    k.out = lambda p, d=d: d + V((0, .5, 0)); k.grid(rows); k.out = lambda p, d=d: -d; k.grid([[k.add(k.v[q], k.c[q], TINT) for q in r] for r in rows])
k.done('grass')
k = Clay(lambda p: V((p.x, .3, p.z))); tube(k, [(0, -.05, 0), (.03, .2, 0), (0, .46, .02)], lambda u: .026, lambda u: dim(LEAF, .8), OWN, 5); c = V((0, .47, .03)); tl = V((0, .85, .5)).normalized(); x = V((1, 0, 0)); z = tl.cross(x)
for i in range(6): a = i / 6 * 2 * pi; d = x * cs(a) + z * sn(a); q = c + d * .125; k.out = lambda p, q=q: p - q; k.ball(q, (.095, .06, .095), W, TINT, 7, 3)
k.out = lambda p: p - c; k.ball(c + tl * .03, (.075, .07, .075), YEL, OWN, 8, 4)
for s in (-1, 1): q = V((s * .1, .14, 0)); k.out = lambda p, q=q: p - q; k.ball(q, (.11, .03, .05), LEAF, OWN, 6, 3)
k.done('bloom')
k = Clay(lambda p: p); rows = []; R2 = random.Random(4); dr = [V((R2.gauss(0, 1), R2.gauss(0, 1), R2.gauss(0, 1))).normalized() for _ in range(11)]; k.out = lambda p: p - V((0, .3, 0))
for i in range(15):
    a = pi * i / 14; row = []
    for j in range(22):
        if i in (0, 14) and j: row.append(row[0]); continue
        b = 2 * pi * j / 22; d = V((sn(a) * cs(b), cs(a), sn(a) * sn(b))); s = min(1.0, min(.82 / max(.05, d.dot(e)) for e in dr)); row.append(k.add((d.x * s, .3 + d.y * s * .72, d.z * s * .86), dim(mix(STONE, W, .1), .75 + .3 * max(0, d.y)), OWN))
    rows.append(row)
k.grid(rows, True); k.done('rock')
k = Clay(lambda p: V((p.x, .02, p.z))); r = 2.3; spin(k, [(r * 1.12, -.4, BARK2, OWN), (r * 1.05, 0, BARK, OWN), (r, .3, BARK, OWN), (r * .98, .37, dim(BARK, .8), OWN)], 64, wob=lambda q, y: bark(q, y, 19)); k.out = up; pr = [0] + [r * .97 * (i / 13) for i in range(1, 14)]; spin(k, [(q, .38, [WOOD, mix(WOOD, WOOD2, .75)][i % 2] if i else WOOD, OWN) for i, q in enumerate(pr)], 64, wob=lambda q, y: 1 + .012 * sn(q * 5 + 1)); k.done('stage')
k = Clay(lambda p: p); spin(k, [(0, -.52, dim(YEL, .8), OWN), (.05, -.47, YEL, OWN), (.22, -.36, YEL, OWN), (.33, -.14, mix(YEL, W, .1), OWN), (.36, .08, YEL, OWN), (.34, .16, dim(YEL, .8), OWN)], 26); k.out = lambda p: p - V((0, .12, 0)); spin(k, [(.36, .06, dim(WOOD2, .8), OWN), (.43, .12, WOOD2, OWN), (.42, .22, WOOD2, OWN), (.32, .34, mix(WOOD2, WOOD, .5), OWN), (.14, .41, WOOD2, OWN), (0, .42, WOOD2, OWN)], 26, wob=lambda q, y: 1 + .03 * sn(q * 13 + y * 40)); tube(k, [(0, .38, 0), (.02, .5, 0), (.07, .6, 0)], lambda u: .05, lambda u: BARK, OWN, 8); k.done('acorn')
save(out)
