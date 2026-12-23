# 구르는 통 맵의 모형을 빚어 GLB로 내보낸다.  실행: python tools/blender/roll.py public/models/roll.glb
# 통은 빵빵한 방석 18개를 둥글게 두른 띠(col)를 여러 줄 이어 붙여 만든다. 옆으로 눕힌 통이라 x 가 축이고 y 가 위다.
# col, edge: 색 = (그늘, 밝은 방석인지, 구멍 속인지).  나머지: 색 = 제 색 x 그늘, uv.x = 제 색(1) / 게임에서 입힌 색(0)
import bpy, sys, math, random
from clay import V, Clay, lin, mix, smooth, save
out = sys.argv[1]; pi = math.pi; random.seed(5)
bpy.ops.wm.read_factory_settings(use_empty=True)
R, N, CW = 9.0, 18, 3.0                    # 통 반지름, 둘레의 방석 수, 띠 너비 (core/roll.js 와 같다)
HOLES, HR, DEEP = (3, 7, 11, 15), 1.05, 2.6
RED, WHITE, YEL, INK, PINK = lin('#ef3b30'), lin('#fffaf0'), lin('#ffc52e'), lin('#1a1420'), lin('#ff7f90')

at = lambda x, f, r: V((x, r * math.cos(f), r * math.sin(f)))       # f: 맨 위에서 앞쪽으로 돌아간 각도
LOW = .3                                   # 방석 사이 골의 깊이
def puff(a, b):                            # 방석 안의 자리(-1~1)에서 볼록한 높이
    k = max(0, (1 - abs(a) ** 5) * (1 - abs(b) ** 5)); return -LOW + LOW * k ** .55

# ---- 띠: 방석 18개, 그중 4개에는 구멍
rad = lambda p: V((0, p.y, p.z)).normalized()
k = Clay(rad); M = 9; grid = [math.sin((-1 + 2 * i / (M - 1)) * pi / 2) for i in range(M)]
for i in range(N):
    f0 = i * 2 * pi / N; half = pi / N; tone = i % 2; col = lambda hole=0: (1, tone, hole)
    P = lambda a, b, dr=0, c=0: k.add(at(a * CW / 2, f0 + b * half, R + puff(a, b) + dr), col(c))
    if i not in HOLES: k.grid([[P(a, b) for b in grid] for a in grid]); continue
    # 네모 방석의 가장자리에서 동그란 구멍으로 이어지는 고리들
    sq = [(-1, b) for b in grid[:-1]] + [(a, 1) for a in grid[:-1]] + [(1, b) for b in grid[:0:-1]] + [(a, -1) for a in grid[:0:-1]]
    ang = [math.atan2(b, a) for a, b in sq]; hw, hl = CW / 2, half * R; rows = []
    lip = HR + .24
    for t in (0, .12, .3, .55, .8, 1):
        rows.append([P(a + (math.cos(q) * lip / hw - a) * t, b + (math.sin(q) * lip / hl - b) * t) for (a, b), q in zip(sq, ang)])
    # 도톰한 입술을 넘어 구멍 속으로
    for d, h, c in ((.235, .1, 0), (.17, .17, 0), (.08, .17, 0), (.015, .08, 0), (0, -.1, .1), (0, -.5, .5), (0, -1.2, .8), (-.04, -2, 1), (-.2, -DEEP, 1)):
        rows.append([k.add(at(math.cos(q) * (HR + d), f0 + math.sin(q) * (HR + d) / R, R + h), col(c)) for q in ang])
    end = k.add(at(0, f0, R - DEEP), col(1)); rows.append([end] * len(sq)); k.grid(rows, True)
ao = k.shade(copies=(-CW, 0, CW)); k.c = [(a, c[1], c[2]) for a, c in zip(ao, k.c)]; k.done('col')

# ---- 칸 끝의 둥근 어깨 (바깥이 +x). 왼쪽 것은 게임에서 180도 돌려 쓴다
k = Clay(lambda p: rad(p) + V((1, 0, 0))); rows = []; SEG = 108
for x, r in [(0, -LOW)] + [(.42 * math.sin(t * pi / 12), -LOW - .42 + .42 * math.cos(t * pi / 12)) for t in range(1, 7)] + [(.42, -1.3), (.3, -2.4), (.3, -5)]:
    rows.append([k.add(at(x, j / SEG * 2 * pi, R + r), (max(.12, 1 + min(0, r + LOW) * .55), .5 + .5 * (r > -LOW - .3), 0)) for j in range(SEG)])
k.grid(rows, True); k.done('edge')

# ---- 뚜껑: 별이 볼록한 단추
k = Clay(lambda p: V((0, 1, 0))); rows = []; star = lambda q: .5 + .16 * math.cos(5 * q) + .03 * math.cos(10 * q); S = 40
for r in (0, .5, .8, 1, 1.12, 1.3, 1.65, 1.9, 2.0, 2.0):
    row = []
    for j in range(S):
        if r == 0 and j: row.append(row[0]); continue
        q = j / S * 2 * pi; e = star(q); d = e * r if r <= 1.3 else e * 1.3 + (HR - .03 - e * 1.3) * (r - 1.3) / .7; h = .2 * math.sqrt(max(0, 1 - (d / (HR + .02)) ** 2)) - .02 + .11 * smooth((1.12 - r) / .3)
        if len(rows) == 9: h = -.5
        c = mix(WHITE, YEL, smooth((1.12 - r) / .1)); row.append(k.add((math.cos(q) * d, h, math.sin(q) * d), c, 1))
    rows.append(row)
k.grid(rows, True); ao = k.shade(.7, 32); k.c = [tuple(x * (.45 + .55 * a) for x in c) for a, c in zip(ao, k.c)]; k.done('lid')

# ---- 양 끝의 꽈배기 사탕 고리, 칸 사이의 구슬 고리
def ring(name, size, tube, seg, sec, col, bulge, twist=0):           # twist: 그물도 줄무늬를 따라 꼬아야 경계가 매끈하다
    k = Clay(lambda p: p - rad(p) * size); rows = []
    for i in range(seg):
        f = i / seg * 2 * pi; row = []
        for j in range(sec):
            q = j / sec * 2 * pi - twist * f; w, c = bulge(q, f), col(q, f); row.append(k.add(at(math.cos(q) * tube * w, f, size + math.sin(q) * tube * w), c, 1))
        rows.append(row)
    rows.append(rows[0]); k.grid(rows, True); k.done(name)
def candy(q, f): s = .5 + .5 * math.sin(3 * q + 36 * f); a = .55 + .45 * s ** .5; w = WHITE if math.sin(1.5 * q + 18 * f + pi / 4) > 0 else RED; return tuple(x * a for x in w)
ring('candy', R + .1, .72, 216, 18, candy, lambda q, f: .86 + .16 * math.sqrt(.5 + .5 * math.sin(3 * q + 36 * f)), 12)
def bead(q, f): s = abs(math.sin(36 * f)); return tuple(x * (.4 + .6 * s ** .5) for x in YEL)
ring('beads', R - .28, .3, 288, 8, bead, lambda q, f: .5 + .55 * abs(math.sin(36 * f)) ** .5)

# ---- 졸린 젤리 혹: 납작한 물방울에 꾸벅꾸벅 조는 얼굴, 머리에는 잠방울
k = Clay(lambda p: p - V((0, .3, 0))); rows = []; S = 32
def dome(d, q):                            # d: 0 꼭대기 ~ 1 바닥. 바닥은 치맛자락처럼 퍼진다
    a = d * pi / 2; r = .98 * math.sin(a) ** .92 + .16 * smooth((d - .78) / .22) * (1 + .3 * math.cos(6 * q)); return V((math.cos(q) * r, 1.12 * math.cos(a) ** .86 - .12 * d, math.sin(q) * r))
for i in range(15):
    d = i / 14; rows.append([k.add(dome(d, j / S * 2 * pi), mix((1, 1, 1), (.62, .62, .62), smooth((d - .55) / .45)), 0) for j in range(S)] if i else [k.add(dome(0, 0), (1, 1, 1), 0)] * S)
k.grid(rows, True)
def on(x, y):                              # 앞쪽(+z) 윗면의 얼굴 자리: x 옆, y 위로
    d = .56 - y; q = pi / 2 - x / max(.3, math.sin(d * pi / 2)); p = dome(d, q); n = (dome(d + .02, q) - p).cross(dome(d, q + .02) - p).normalized(); return p, (n if n.y > 0 else -n)
def stroke(pts, w, col, lift=.012):
    rows = [[], [], []]
    for i, (x, y) in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; t = V((b[0] - a[0], b[1] - a[1])).normalized(); e = w * min(1, .45 + min(i, len(pts) - 1 - i) * .4)
        for j, s in enumerate((-1, 0, 1)): p, n = on(x - t.y * e * s, y + t.x * e * s); rows[j].append(k.add(p + n * (lift + (.02 if s == 0 else 0)), col, 1))
    k.grid(rows)
for s in (-1, 1):
    stroke([(s * .33 + .13 * math.cos(pi + t * pi / 8), .03 + .07 * math.sin(pi + t * pi / 8)) for t in range(9)], .024, INK)
    c = [on(s * .56 + .085 * math.cos(t * pi / 6), -.09 + .05 * math.sin(t * pi / 6)) for t in range(12)]; m, n = on(s * .56, -.09); mid = k.add(m + n * .03, PINK, 1); k.grid([[mid] * 12, [k.add(p + n * .012, PINK, 1) for p, n in c]], True)
c = [on(.055 * math.cos(t * pi / 6), -.09 + .05 * math.sin(t * pi / 6)) for t in range(12)]; m, n = on(0, -.09); mid = k.add(m + n * .016, INK, 1); k.grid([[mid] * 12, [k.add(p + n * .014, INK, 1) for p, n in c]], True)
k.out = lambda p: p - V((.2, .52, .98)); k.ball((.2, .52, .98), (.13, .13, .13), (.8, .96, 1), 1, 14, 9)
k.done('bump')

# ---- 꽈배기 담장: 통에 가로로 누운 사탕 (길이는 칸 너비에 맞춘 세 가지)
for name, L in (('wall4', 4.4), ('wall3', 6.2), ('wall2', 9.6)):
    k = Clay(lambda p: V((0, p.y - .4, p.z))); rows = []; n = int(L * 9); S = 24; r0 = .46
    for i in range(n + 13):
        if i < 6: a = i / 6 * pi / 2; x, r = -L / 2 + r0 - math.cos(a) * r0, math.sin(a)
        elif i > n + 6: a = (n + 12 - i) / 6 * pi / 2; x, r = L / 2 - r0 + math.cos(a) * r0, math.sin(a)
        else: x, r = -L / 2 + r0 + (L - 2 * r0) * (i - 6) / n, 1
        row = []
        for j in range(S):
            q = j / S * 2 * pi - x * 1.4; s = .5 + .5 * math.sin(3 * q + x * 4.2); w = r0 * r * (.86 + .18 * math.sqrt(s)); y = .4 + math.sin(q) * w; c = WHITE if math.sin(1.5 * q + x * 2.1 + pi / 4) > 0 else lin('#7c4dff'); a = (.55 + .45 * s ** .5) * (.55 + .45 * smooth((y + .05) / .6)); row.append(k.add((x, y, math.cos(q) * w), tuple(v * a for v in c), 1))
        rows.append(row)
    k.grid(rows, True); k.done(name)
save(out)
