# 마지막 한 마리 맵의 젤리 케이크를 빚어 GLB로 내보낸다.  실행: python tools/blender/cake.py public/models/cake.glb
# 색 = 제 색 x 그늘, uv.x = 제 색(1) / 게임에서 입힌 색(0)
import bpy, sys, math, random
from clay import V, Clay, lin, mix, smooth, save
out = sys.argv[1]; pi = math.pi; random.seed(8)
bpy.ops.wm.read_factory_settings(use_empty=True)
HEX = .95; Y = (5.6, 1.6, -2.4)            # 조각 크기와 단마다 윗면 높이 (core/layout.js, core/cake.js 와 같다)
RED, CREAM, YEL, INK, CHEEK, LEAF, SPONGE, GOLD, CHOCO = map(lin, ('#f0352f', '#fffaf0', '#ffce3a', '#2a1218', '#ff8f8a', '#3fae49', '#f7c873', '#ffb21e', '#6b3a20'))
SPR = [lin(c) for c in ('#ff4d6d', '#ffd23f', '#3fa7ff', '#57cc6a', '#ffffff', '#a86cf5')]
dim = lambda c, k: tuple(x * k for x in c)
up = lambda p: V((0, 1, 0))
def bake(k, dist, dark, rays=32, floor=None): ao = k.shade(dist, rays, dark=0, floor=floor); k.c = [dim(c, dark + (1 - dark) * a) for a, c in zip(ao, k.c)]
def pill(k, c, ax, r, L, col, seg=7):      # 누운 알약 모양 (장식용 설탕 알갱이)
    ax = V(ax).normalized(); s = ax.cross(V((0, 1, 0)) if abs(ax.y) < .8 else V((1, 0, 0))).normalized(); t = ax.cross(s); rows = []
    for x, w in ((-L / 2 - r, 0), (-L / 2 - r * .5, .82), (-L / 2, 1), (L / 2, 1), (L / 2 + r * .5, .82), (L / 2 + r, 0)):
        rows.append([k.add(V(c) + ax * x, col, 1)] * seg if w == 0 else [k.add(V(c) + ax * x + (s * math.cos(q) + t * math.sin(q)) * r * w, col, 1) for q in (j / seg * 2 * pi for j in range(seg))])
    keep = k.out; k.out = lambda p, c=V(c), ax=ax: (p - c) - ax * (p - c).dot(ax) * .9; k.grid(rows, True); k.out = keep

# ---- 케이크 한 조각: 위에 젤리가 흘러내리고, 가운데 크림, 아래 빵
SEG = 24
def hexr(q, soft=.86):                     # 모서리가 둥근 육각형의 반지름
    a = (q + pi / 6) % (pi / 3) - pi / 6; flat = math.cos(pi / 6) / math.cos(abs(a) - pi / 6); return min(HEX * flat, HEX * (soft + .14 * math.cos(6 * q) * .55 + .05)) * .955
k = Clay(lambda p: V((p.x, (p.y + .5) * 1.4, p.z))); rows = []
drip = lambda q: .13 + .10 * math.sin(3 * q + .6) + .07 * math.sin(7 * q + 2) if math.sin(3 * q + .6) + .5 * math.sin(7 * q + 2) > -.4 else .05
for w, y, d, c, own in ((0, 0, 0, 1, 0), (.62, 0, 0, 1, 0), (.86, -.012, 0, 1, 0), (.965, -.07, 0, 1, 0), (1, -.19, 0, 1, 0), (.995, -.30, 1, .93, 0), (.93, -.33, 1, .6, 0),
                        (.90, -.36, .6, CREAM, 1), (.955, -.52, .15, CREAM, 1), (.90, -.62, 0, dim(CREAM, .82), 1), (.915, -.70, 0, SPONGE, 1), (.90, -.96, 0, dim(SPONGE, .86), 1), (.78, -1.02, 0, dim(SPONGE, .72), 1), (0, -1.02, 0, dim(SPONGE, .66), 1)):
    col = c if isinstance(c, tuple) else (c, c, c)
    if w == 0: rows.append([k.add((0, y, 0), col, own)] * SEG); continue
    rows.append([k.add((math.cos(q) * hexr(q) * w, y - d * drip(q), math.sin(q) * hexr(q) * w), col, own) for q in (j / SEG * 2 * pi for j in range(SEG))])
k.grid(rows, True); bake(k, .5, .55, 24); k.done('tile')

# ---- 조각 위의 장식: 설탕 알갱이, 볼록한 별
k = Clay(up)
for i in range(7): a = i * 2.4; r = .16 + .19 * math.sqrt(i); b = random.random() * pi; pill(k, (math.cos(a) * r, .035, math.sin(a) * r), (math.cos(b), .05, math.sin(b)), .042, .13, SPR[i % 6])
k.done('sprinkle')
def star(k, c, R, H, col, seg=30):
    rows = []; e = lambda q: R * (.74 + .24 * math.cos(5 * q) + .05 * math.cos(10 * q))
    for r, h in ((0, 1), (.4, .93), (.75, .66), (.95, .3), (1, 0)): rows.append([k.add(V(c) + V((0, H * h, 0)), col, 1)] * seg if r == 0 else [k.add(V(c) + V((math.cos(q) * e(q) * r, H * h, math.sin(q) * e(q) * r)), dim(col, .75 + .25 * h), 1) for q in (j / seg * 2 * pi for j in range(seg))])
    k.grid(rows, True)
k = Clay(up); star(k, (0, -.01, 0), .42, .13, YEL); k.done('star')

# ---- 딸기: 씨가 콕콕 박히고 잎이 달렸다. face 는 기둥 꼭대기에 앉은 졸린 딸기
def straw(name, S, o, face):
    prof = lambda t: (math.sin(pi * t) ** .62) * (.60 + .42 * t ** 1.15)            # t: 0 아래 끝 ~ 1 꼭지
    body = lambda t, q, lift=0: V((math.cos(q) * (prof(t) + lift), -.95 + 1.78 * t - .16 * smooth((t - .86) / .14), math.sin(q) * (prof(t) + lift))) * S + V(o)
    k = Clay(lambda p: p - V(o)); rows = []; n = 30
    for i in range(23): t = .5 - .5 * math.cos(i / 22 * pi); rows.append([k.add(body(t, 0) if i in (0, 22) else V(), mix(RED, lin('#ff7a4a'), smooth((t - .72) / .28) * .8), 1)] * n if i in (0, 22) else [k.add(body(t, j / n * 2 * pi), mix(RED, lin('#ff7a4a'), smooth((t - .72) / .28) * .8), 1) for j in range(n)])
    k.grid(rows, True)
    for i in range(6):
        t = .2 + i * .115; m = max(5, round(prof(t) * 10))
        for j in range(m):
            q = (j + (i % 2) * .5) / m * 2 * pi; f = (q - pi / 2 + pi) % (2 * pi) - pi
            if face and abs(f) < .75 and .36 < t < .74: continue
            c = body(t, q, .012); nrm = (c - V(o)).normalized(); s = nrm.cross(V((0, 1, 0))).normalized(); u = s.cross(nrm); mid = k.add(c + nrm * .035 * S, YEL, 1)
            k.out = lambda p, nrm=nrm: nrm; k.grid([[mid] * 8, [k.add(c + (s * math.cos(a) * .042 + u * (math.sin(a) * .07 - .01)) * S, dim(YEL, .8), 1) for a in (h / 8 * 2 * pi for h in range(8))]], True)
    k.out = up
    for i in range(7):                     # 잎
        a = i / 7 * 2 * pi; d = V((math.cos(a), 0, math.sin(a))); s = V((-d.z, 0, d.x)); rows = [[], [], []]
        for j in range(7):
            u = j / 6; w = .21 * math.sin(pi * min(1, u * .86 + .14)) ** .8 * (1 if j < 6 else 0); r = .06 + .74 * u; y = .80 + .17 * math.sin(u * 2.6) - .30 * u * u
            for h, e in enumerate((-1, 0, 1)): rows[h].append(k.add((d * r + s * w * e + V((0, y + (.05 if e == 0 else 0), 0))) * S + V(o), mix(LEAF, lin('#8bdc5a'), u * .5) if e else dim(LEAF, .85), 1))
        k.grid(rows); k.grid([[k.add(k.v[p] - V((0, .03 * S, 0)), dim(LEAF, .55), 1) for p in r] for r in rows[::-1]])
    k.out = lambda p: V((p.x - o[0], 0, p.z - o[2])); stem = [[k.add(V((math.cos(q) * r, y, math.sin(q) * r)) * S + V(o), LEAF, 1) for q in (j / 8 * 2 * pi for j in range(8))] for r, y in ((.09, .85), (.065, 1.05), (.075, 1.16), (.001, 1.18))]; k.grid(stem, True)
    if face:
        def on(x, y, lift=.02): t = .545 + y * .56; q = pi / 2 - x / prof(t); return body(t, q, lift)
        nz = lambda p: (p - V(o)).normalized()
        def spot(x, y, rx, ry, col, h=.03, n=16): k.out = lambda p: V((0, 0, 1)); mid = k.add(on(x, y, .02 + h), col, 1); k.grid([[mid] * n, [k.add(on(x + rx * .7 * math.cos(a), y + ry * .7 * math.sin(a), .02 + h * .75), col, 1) for a in (j / n * 2 * pi for j in range(n))], [k.add(on(x + rx * math.cos(a), y + ry * math.sin(a), .012), col, 1) for a in (j / n * 2 * pi for j in range(n))]], True)
        for s in (-1, 1): spot(s * .29, .03, .085, .12, INK); spot(s * .29 + .03, .075, .03, .036, (1, 1, 1), .045); spot(s * .29 - .025, -.02, .014, .016, (1, 1, 1), .043); spot(s * .50, -.13, .10, .06, CHEEK, .012)
        pts = [(-.12 + .24 * j / 10, -.10 - .075 * math.sin(pi * j / 10)) for j in range(11)]; rows = [[k.add(on(x, y + e * .021 * (.5 + .5 * math.sin(pi * j / 10)), .03 if e else .045), INK, 1) for j, (x, y) in enumerate(pts)] for e in (-1, 0, 1)]; k.out = lambda p: V((0, 0, 1)); k.grid(rows)
    bake(k, .5 * S, .5); k.done(name)
straw('berry', 1.0, (0, 0, 0), False)

# ---- 크림 소용돌이: 나선으로 감아 올린 아이스크림
def swirl(k, o, S, turns=2.6, col=CREAM, sec=12):
    rows = []; n = int(turns * 22); o = V(o)
    for i in range(n + 1):
        u = i / n; a = u * turns * 2 * pi; r = (.98 * (1 - u) ** .85) * .62; w = (.40 * (1 - u) ** .7 + .03); c = V((math.cos(a) * r, .30 + 1.38 * u, math.sin(a) * r)); d = V((math.cos(a), 0, math.sin(a)))
        rows.append([k.add(o + (c + d * math.cos(q) * w + V((0, 1, 0)) * math.sin(q) * w * .86) * S, col, 1) for q in (j / sec * 2 * pi for j in range(sec))])
    cs = [sum((k.v[p] for p in r), V()) / sec for r in rows]; start = len(k.f)
    for i in range(n):
        for j in range(sec):
            f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m.dot(k.v[f[0]] - cs[i]) > 0 else f[::-1])
    rows = [[k.add(o + V((math.cos(q) * r, y, math.sin(q) * r)) * S, col, 1) for q in (j / 24 * 2 * pi for j in range(24))] for r, y in ((.98, .3), (.94, .02), (.6, -.1))]; keep = k.out; k.out = lambda p: V((p.x - o.x, 0, p.z - o.z)); k.grid(rows, True); k.out = keep
k = Clay(lambda p: V((p.x, .2, p.z))); swirl(k, (0, 0, 0), 1); k.out = lambda p: p - V((0, 1.98, 0)); k.ball((0, 1.98, 0), (.3, .29, .3), lin('#e3202c'), 1, 18, 11); k.ball((-.1, 2.12, .16), (.06, .04, .05), (1, .85, .85), 1, 8, 5); bake(k, .7, .5); k.done('cream')

# ---- 도넛: 초콜릿 옷과 알갱이
k = Clay(lambda p: p - V((p.x, 0, p.z)).normalized()); rows = []; n, m = 48, 18
for i in range(n):
    f = i / n * 2 * pi; row = []
    for j in range(m):
        q = j / m * 2 * pi; ch = math.sin(q) > -.05 + .16 * math.sin(5 * f) + .1 * math.sin(9 * f + 1); w = .47 + (.035 if ch else 0); row.append(k.add((math.cos(f) * (1 + math.cos(q) * w), math.sin(q) * w * .84, math.sin(f) * (1 + math.cos(q) * w)), CHOCO if ch else lin('#f2b663'), 1))
    rows.append(row)
rows.append(rows[0]); k.grid(rows, True); bake(k, .8, .55)
for i in range(30): f = i * 2.39996; q = .35 + 2.4 * random.random(); d = V((math.cos(f), 0, math.sin(f))); c = d * (1 + math.cos(q) * .51) + V((0, math.sin(q) * .43, 0)); b = random.random() * pi; t = V((-d.z, 0, d.x)); u = (d * -math.sin(q) + V((0, math.cos(q), 0))); pill(k, c, t * math.cos(b) + u * math.sin(b), .034, .11, SPR[i % 6], 6)
k.done('donut')

# ---- 돌아가는 과자 막대 (길이 2, 게임에서 늘인다)
k = Clay(lambda p: V((0, p.y, p.z))); rows = []; n = 60; S = 16
for i in range(n + 1):
    x = -1 + 2 * i / n; row = []
    for j in range(S): q = j / S * 2 * pi; s = math.sin(2 * (q + x * 13)); row.append(k.add((x, math.cos(q) * .30 * (1 + .04 * s), math.sin(q) * .30 * (1 + .04 * s)), mix(lin('#d98f3f'), CHOCO, smooth(s * 1.6 + .2)), 1))
    rows.append(row)
k.grid(rows, True); k.done('wafer')

# ---- 가운데 기둥: 꽈배기 사탕, 단마다 크림 띠와 금빛 받침, 꼭대기의 졸린 딸기
k = Clay(lambda p: V((p.x, 0, p.z))); rows = []; S = 24; n = 150; y0, y1 = -9, Y[0] + 3.2
for i in range(n + 1):
    y = y0 + (y1 - y0) * i / n; row = []
    for j in range(S):
        q = j / S * 2 * pi + y * 1.15; s = .5 + .5 * math.sin(4 * (q - y * 2.3)); w = .60 * (.86 + .14 * math.sqrt(s)); c = CREAM if math.sin(2 * (q - y * 2.3) + pi / 4) > 0 else RED; row.append(k.add((math.cos(q) * w, y, math.sin(q) * w), dim(c, .55 + .45 * s ** .5), 1))
    rows.append(row)
k.grid(rows, True)
def ring(y, r, w, col, lump=0, seg=40, sec=8):
    rows = [[k.add((math.cos(f) * (r + math.cos(q) * w * b), y + math.sin(q) * w * b, math.sin(f) * (r + math.cos(q) * w * b)), dim(col, .6 + .4 * (.5 + .5 * math.sin(q))), 1) for q in (j / sec * 2 * pi for j in range(sec))] for f, b in ((i / seg * 2 * pi, 1 + lump * math.sin(i / seg * 2 * pi * 10)) for i in range(seg))]
    rows.append(rows[0]); keep = k.out; k.out = lambda p: p - V((p.x, 0, p.z)).normalized() * r - V((0, y, 0)); k.grid(rows, True); k.out = keep
for y in Y: ring(y + .10, .66, .20, CREAM, .22); ring(y - 1.12, .66, .16, GOLD)
swirl(k, (0, Y[0] + 3.0, 0), .95, 1.35); k.done('pole')
straw('topper', 1.5, (0, Y[0] + 5.0, 0), True)
save(out)
