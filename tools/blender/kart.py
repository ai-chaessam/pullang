# 말랑 카트의 물건들: 카트, 야자나무, 바위, 꽃, 수정, 등, 동굴 문, 출발 문, 열기구, 화산 얼굴, 아이템.  python tools/blender/kart.py public/models/kart.glb
# 색 = 제 색 x 그늘.  uv.x: 1 제 색, 0 게임에서 입힌 색, 2 제 색으로 빛남, -1 입힌 색으로 빛남.  카트는 +z 를 보고 바닥이 y 0
import bpy, sys, math, random
from clay import V, Clay, lin, mix, smooth, save
out = sys.argv[1]; pi = math.pi; random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True)
CREAM, INK, YEL, DARK, METAL, CORAL, LEAF, PINKC, VIOL = map(lin, ('#fff6e4', '#2b1d33', '#ffcf3a', '#3a2c44', '#cfd6e6', '#ff6a4d', '#3fae5a', '#ff8f7a', '#6d4a92'))
OWN, TINT, GLOW, TGLOW = 1, 0, 2, -1; W = (1, 1, 1); dim = lambda c, k: tuple(x * k for x in c)
def bake(k, dist, dark, rays=30, floor=None): ao = k.shade(dist, rays, dark=0, floor=floor); k.c = [c if u in (GLOW, TGLOW) else dim(c, dark + (1 - dark) * a) for a, c, u in zip(ao, k.c, k.u)]
def spin(k, prof, seg=32, o=(0, 0, 0), ax='y'):      # [(반지름, 높이, 색, 재질)] 를 돌린 모양
    put = {'y': lambda r, y, q: V((math.cos(q) * r, y, math.sin(q) * r)), 'x': lambda r, y, q: V((y, math.cos(q) * r, math.sin(q) * r)), 'z': lambda r, y, q: V((math.cos(q) * r, math.sin(q) * r, y))}[ax]; o = V(o)
    rows = [[k.add(o + put(0, y, 0), c, m)] * seg if r < 1e-4 else [k.add(o + put(r, y, j / seg * 2 * pi), c, m) for j in range(seg)] for r, y, c, m in prof]; k.grid(rows, True)
def tube(k, pts, rad, col, m, sec=10, flat=1, ref=(0, 0, 1), closed=False):
    pts = [V(p) for p in pts]; rows = []; n = len(pts); ref = V(ref)
    for i, p in enumerate(pts):
        d = ((pts[(i + 1) % n] - pts[i - 1]) if closed else (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)])).normalized(); a = d.cross(ref); a = (a if a.length > .05 else d.cross(V((1, 0, 0)))).normalized(); b = d.cross(a); u = i / (n - 1); rows.append([k.add(p + (a * math.cos(q) + b * math.sin(q) * flat) * rad(u), col(u), m) for q in (j / sec * 2 * pi for j in range(sec))])
    if closed: rows.append(rows[0]); pts.append(pts[0])
    for i in range(len(rows) - 1):
        for j in range(sec): f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m0 = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m0.dot(k.v[f[0]] - pts[i]) > 0 else f[::-1])
def ball(k, c, r, col, m=OWN, seg=18, rings=11): old = k.out; k.out = lambda p, c=V(c): p - c; k.ball(c, r if isinstance(r, tuple) else (r,) * 3, col, m, seg, rings); k.out = old
def arc(a, b, n, f): return [f(a + (b - a) * i / (n - 1)) for i in range(n)]
sup = lambda t, e: math.copysign(abs(t) ** e, t)

# ---- 카트 몸: 통통한 조개배 모양. 앞이 들리고 뒤에 부스터 구멍이 둘
k = Clay(lambda p: V((p.x, p.y - .55, p.z * .6))); seg = 36; rows = []
def rim(q, w, l, e=.62): return sup(math.cos(q), e) * w, sup(math.sin(q), e) * l
for w, l, y, c, m in ((0, 0, .20, dim(W, .5), TINT), (.62, .98, .20, dim(W, .5), TINT), (.82, 1.24, .27, dim(W, .7), TINT), (.93, 1.40, .42, W, TINT), (.97, 1.46, .60, W, TINT), (.95, 1.43, .78, W, TINT), (.90, 1.36, .90, W, TINT)):
    rows.append([k.add((0, y, 0), c, m)] * seg if w == 0 else [k.add((x * (1 - .14 * max(0, z) / 1.4), y + (.16 * max(0, z) ** 2 * .5 if y > .5 else .20 * max(0, z / 1.4) ** 2) + (.05 * max(0, -z) if y > .8 else 0), z), c, m) for x, z in (rim(j / seg * 2 * pi, w, l) for j in range(seg))])
k.grid(rows, True); lip = rows[-1]
k.out = lambda p: V((0, 1, 0)); hole = [[], [], []]                         # 윗면과 말랑이가 앉는 구멍
for j in range(seg):
    a = j / seg * 2 * pi; p = k.v[lip[j]]; hx, hz = math.cos(a) * .70, math.sin(a) * .70 - .22
    for q, t in enumerate((.10, .55, 1)): z = p.z + (hz - p.z) * t; hole[q].append(k.add((p.x + (hx - p.x) * t, p.y + (.10 * math.sin(pi * min(1, t * .9)) + (.96 - p.y) * t * .5) + .0, z), W if t < .9 else dim(W, .8), TINT))
k.grid([lip, *hole], True); inner = [[k.add((math.cos(j / seg * 2 * pi) * r, y, math.sin(j / seg * 2 * pi) * r - .22), dim(DARK, d), OWN) for j in range(seg)] for r, y, d in ((.66, .94, 1), (.60, .62, .6), (.0001, .52, .5))]; k.grid(inner, True)
tube(k, [(math.cos(q) * .71, k.v[hole[2][0]].y + .03 + .05 * math.sin(q) , math.sin(q) * .71 - .22) for q in (j / 28 * 2 * pi for j in range(28))], lambda u: .085, lambda u: CREAM, OWN, 7, 1, (0, 1, 0), True)      # 구멍을 두른 쿠션
tube(k, [(x * 1.03, .50 + .20 * max(0, z / 1.4) ** 2, z * 1.03) for x, z in (rim(j / 40 * 2 * pi, .97, 1.46) for j in range(40))], lambda u: .115, lambda u: CREAM, OWN, 8, 1, (0, 1, 0), True)      # 부딪쳐도 말랑한 범퍼
bake(k, .7, .55, 26, 0)
for s in (-1, 1):
    ball(k, (s * .50, .82, 1.26), (.20, .21, .15), CREAM); ball(k, (s * .50, .82, 1.33), (.145, .155, .12), lin('#fff2b8'), GLOW)      # 전조등
    old = len(k.v); spin(k, [(.0, -1.30, INK, OWN), (.13, -1.30, INK, OWN), (.15, -1.58, INK, OWN), (.23, -1.66, CREAM, OWN), (.25, -1.60, CREAM, OWN), (.20, -1.44, METAL, OWN), (.17, -1.2, dim(METAL, .7), OWN)], 20, (s * .40, .60, 0), 'z')
# 뒷날개
k.out = lambda p: p - V((0, 1.22, -1.42)); wing = []
for i in range(17):
    t = i / 16 * 2 - 1; c = V((t * .92, 1.24 + .13 * t * t, -1.40 - .05 * t * t)); h = .235 * (1 - .30 * abs(t) ** 6); wing.append([k.add(c + V((0, math.sin(q) * .055 + math.cos(q) * h * .35, math.cos(q) * h)), W if abs(t) < .72 else CREAM, TINT if abs(t) < .72 else OWN) for q in (j / 12 * 2 * pi for j in range(12))])
k.grid(wing, True); 
for i in (0, 16): k.out = lambda p, s=(i - 8): V((s, 0, 0)); k.grid([[k.add(sum((k.v[a] for a in wing[i]), V()) / 12 + V(((i - 8) * .006, 0, 0)), CREAM, OWN)] * 12, wing[i]], True)
for s in (-1, 1): tube(k, [(s * .5, .86, -1.16), (s * .52, 1.05, -1.30), (s * .52, 1.24, -1.38)], lambda u: .06, lambda u: CREAM, OWN, 8)
# 코의 별
rows = []; star = lambda q: .74 + .26 * math.cos(5 * (q - pi / 2))
for t in (0, .5, .85, 1): rows.append([k.add(V((math.cos(q) * star(q) * .21 * math.sqrt(1 - t * t * .98), .98 + math.sin(q) * star(q) * .10 * math.sqrt(1 - t * t * .98) + .07 * t, 1.02 - math.sin(q) * star(q) * .19 * math.sqrt(1 - t * t * .98))), YEL, OWN) for q in (j / 30 * 2 * pi for j in range(30))])
k.out = lambda p: V((0, 1, .3)); k.grid(rows, True); k.done('kart')

# ---- 바퀴: 도톰한 타이어 (x 축으로 돈다)
k = Clay(lambda p: p); tr = [(.13, -.20, METAL), (.20, -.215, CREAM), (.24, -.17, CREAM), (.26, -.20, INK), (.36, -.215, DARK), (.445, -.15, DARK), (.47, 0, DARK), (.445, .15, DARK), (.36, .215, DARK), (.26, .20, INK), (.24, .17, CREAM), (.20, .215, CREAM), (.13, .20, METAL)]
rows = [[k.add((0, y, 0) if r < 0 else (y, math.cos(q) * r * (1 - (.05 if r > .43 and j % 2 else 0)), math.sin(q) * r * (1 - (.05 if r > .43 and j % 2 else 0))), c, OWN) for j, q in ((j, j / 26 * 2 * pi) for j in range(26))] for r, y, c in tr]; k.grid(rows, True)
for s in (-1, 1): ball(k, (s * .195, 0, 0), (.07, .15, .15), W, TINT, 12, 6)
k.done('wheel')

# ---- 운전대
k = Clay(lambda p: p); tube(k, [(math.cos(q) * .25, math.sin(q) * .25, 0) for q in (j / 28 * 2 * pi for j in range(28))], lambda u: .05, lambda u: DARK, OWN, 5, 1, (0, 0, 1), True); [tube(k, [(0, 0, 0), (math.cos(q) * .25, math.sin(q) * .25, 0)], lambda u: .032, lambda u: CREAM, OWN, 7) for q in (pi / 2, pi * 7 / 6, pi * 11 / 6)]; ball(k, (0, 0, -.01), (.085, .085, .06), YEL); k.done('steer')

# ---- 야자나무: 통통한 줄기와 말랑한 잎
for name, TN, TS, LN in (('palm', 28, 9, 9), ('palm_lo', 5, 5, 4)):
    k = Clay(lambda p: V((p.x, 0, p.z)))
    trunk = lambda u: V((1.5 * u * u, 7.2 * u, .25 * math.sin(u * 3))); T1, T2 = lin('#c78a5e'), lin('#8f5a48'); tube(k, [trunk(i / TN) for i in range(TN + 1)], lambda u: (.40 - .16 * u + .16 * max(0, 1 - u * 7)) * (1 + .10 * abs(math.sin(u * 9 * pi)) ** 3), lambda u: mix(T2, T1, abs(math.sin(u * 9 * pi)) ** .6), OWN, TS); top = trunk(1)
    G1, G2 = lin('#2f8f54'), lin('#9bdc5a')
    for i in range(9):
        a = i / 9 * 2 * pi + .2; dr = .9 + .25 * (i % 3); d = V((math.cos(a), 0, math.sin(a))); sd = V((-math.sin(a), 0, math.cos(a))); up, dn = [], []
        for j in range(LN + 1):
            t = j / LN; c = top + d * (3.5 * t - .3 * t * t) + V((0, 1.25 * math.sin(t * 2.0) * (1.2 - .3 * dr) - 1.9 * dr * t ** 2.2, 0)); w = .62 * math.sin(pi * min(1, t * .90 + .08)) ** .7 * (1 + .14 * math.cos(j * pi) * (LN > 6)); cc = mix(G1, G2, .2 + .8 * t); up.append([k.add(c + sd * w * o + V((0, -.30 * abs(o) * w - (.0 if o else -.05), 0)), cc if o else mix(cc, G2, .5), OWN) for o in ((-1, -.5, 0, .5, 1) if LN > 6 else (-1, 0, 1))]); dn.append([k.add(c + sd * w * o + V((0, -.30 * abs(o) * w - .07, 0)), dim(cc, .55), OWN) for o in (-1, 0, 1)])
        k.out = lambda p: V((0, 1, 0)); k.grid(up); k.out = lambda p: V((0, -1, 0)); k.grid(dn)
    for i in range(3): a = i * 2.1; ball(k, top + V((math.cos(a) * .36, -.28, math.sin(a) * .36)), .30, lin('#ff9a4a') if i else lin('#ffc14a'), OWN, *((12, 8) if LN > 6 else (6, 4)))
    bake(k, 2, .6, 16); k.done(name)

# ---- 덤불, 꽃, 바위
k = Clay(lambda p: p)
for i, (x, y, z, r) in enumerate(((0, .55, 0, .85), (.7, .4, .25, .6), (-.62, .42, .3, .62), (.12, .36, -.68, .6), (.1, .35, .75, .5))): ball(k, (x, y, z), (r, r * .86, r), mix(lin('#2f8a55'), lin('#79c851'), i / 5 + .15), OWN, 11, 7)
k.c = [mix(c, lin('#c7ee7a'), smooth((p.y - .75) * 1.2) * .7) for p, c in zip(k.v, k.c)]; bake(k, 1.2, .5, 20, -.1)
for i in range(6): a = i * 1.05; p = V((math.cos(a) * .72, .72 + .2 * math.sin(i * 2.2), math.sin(a) * .72)); ball(k, p, .13, W, TINT, 7, 5)
k.done('bush')
k = Clay(lambda p: V((0, 1, 0))); tube(k, [(0, -.1, 0), (.03, .35, 0), (0, .62, .06)], lambda u: .045, lambda u: LEAF, OWN, 6); c = V((0, .66, .08)); nz = V((0, .75, .66)).normalized(); ax = V((1, 0, 0)); ay = nz.cross(ax)
for i in range(5):
    a = i / 5 * 2 * pi; d = ax * math.cos(a) + ay * math.sin(a); s = nz.cross(d); g = [[k.add(c + d * r + s * w * o + nz * (.10 * r / .4 * (1 if r < .3 else .6) - .05 * abs(o)), mix(dim(W, .72), W, r / .45), TINT) for o in (-1, 0, 1)] for r, w in ((.03, .05), (.16, .15), (.31, .19), (.42, .12), (.46, .02))]; k.out = lambda p: nz; k.grid(g); k.out = lambda p: -nz; k.grid([[k.add(k.v[q] - nz * .012, dim(k.c[q], .7), TINT) for q in r] for r in g])
tube(k, [c, c + nz * .26 + V((0, .04, 0))], lambda u: .03, lambda u: YEL, OWN, 6); ball(k, c + nz * .28 + V((0, .04, 0)), .055, YEL, OWN, 8, 6); k.done('flower')
def lump(k, c, r, col1, col2, seed, seg=16, rings=11, amp=.24):
    rnd = random.Random(seed); D = [(V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(), rnd.uniform(.35, .85)) for _ in range(9)]; o = len(k.v); ball(k, c, r, (1, 1, 1), OWN, seg, rings); C = V(c)
    for i in range(o, len(k.v)):
        d = k.v[i] - C; n = V((d.x / r[0], d.y / r[1], d.z / r[2])).normalized(); cut = min(1, min((q / max(.05, n.dot(e)) if n.dot(e) > .05 else 9) for e, q in D)); f = 1 - amp + amp * cut; k.v[i] = C + V((d.x * f, d.y * f, d.z * f)); k.c[i] = mix(col2, col1, smooth(.5 + n.y * .55))
k = Clay(lambda p: p); lump(k, (0, .55, 0), (1.05, .95, .9), lin('#e0a184'), lin('#7f5068'), 1); lump(k, (.95, .25, .4), (.5, .45, .5), lin('#d99a80'), lin('#7f5068'), 5, 12, 8); bake(k, 1.2, .55, 20, -.1); k.done('rock')

# ---- 바다의 바위 기둥 (꼭대기에 풀)
k = Clay(lambda p: V((p.x, 0, p.z))); seg = 22; rows = []; pr = [(8.5, -3), (7.6, 0), (6.2, 3), (6.6, 7), (5.6, 11), (6.6, 15), (7.4, 18), (6.6, 19.4), (3.6, 20.4), (0, 20.8)]
for i, (r, y) in enumerate(pr): rows.append([k.add((0, y, 0), G2, OWN)] * seg if r == 0 else [k.add((math.cos(q) * r * (1 + .13 * math.sin(3 * q + i * .5) + .06 * math.sin(7 * q + i)), y + .7 * math.sin(2 * q + 1) * (y > 1), math.sin(q) * r * (1 + .13 * math.sin(3 * q + i * .5) + .06 * math.sin(7 * q + i))), [lin('#6b4660'), lin('#8a5a68'), lin('#c08070'), lin('#8a5a68'), lin('#c98a72'), lin('#94606a'), lin('#4f9a52'), lin('#79c04f'), lin('#8fd057')][min(8, i)], OWN) for q in (j / seg * 2 * pi for j in range(seg))])
k.grid(rows, True); bake(k, 9, .55, 20); k.done('stack')

# ---- 젤리 수정
k = Clay(lambda p: V((p.x, .2, p.z)))
for x, z, h, r, tx, tz in ((0, 0, 2.6, .52, .04, .03), (.62, .18, 1.6, .36, .34, .12), (-.52, .30, 1.9, .38, -.30, .16), (.10, -.55, 1.3, .32, .05, -.34)):
    rows = []; 
    for u, w in ((-.12, .92), (.35, 1), (.72, .92), (.90, .52), (.985, .16), (1, 0)): c = V((x + tx * h * u, h * u, z + tz * h * u)); rows.append([k.add(c, W, TGLOW)] * 24 if w == 0 else [k.add(c + V((math.cos(q), 0, math.sin(q))) * r * w * (1 - .12 * (1 - abs(((q / pi * 3) % 1) * 2 - 1)) ), dim(W, .5 + .55 * max(0, u)), TGLOW) for q in (j / 24 * 2 * pi for j in range(24))])
    k.out = lambda p, x=x, z=z: V((p.x - x, .1, p.z - z)); k.grid(rows, True)
k.done('crystal')

# ---- 길가의 작은 등
k = Clay(lambda p: V((p.x, .1, p.z))); spin(k, [(.22, -.1, DARK, OWN), (.22, .06, CREAM, OWN), (.13, .12, CREAM, OWN), (.10, .30, dim(CREAM, .8), OWN)], 12); ball(k, (0, .44, 0), .21, W, TGLOW, 12, 8); k.done('lamp')

# ---- 동굴 문: 둥글둥글한 바위 아치
k = Clay(lambda p: p); n = 17
for i in range(n):
    a = pi * (-.06 + 1.12 * i / (n - 1)); r = 12.6 + .5 * math.sin(i * 2.3); lump(k, (-math.cos(a) * r * .985, -1.0 + math.sin(a) * r * 1.0, .3 * math.sin(i * 1.7)), (2.5 + .5 * math.sin(i * 1.3), 2.3 + .4 * math.cos(i * 2.1), 2.9 + .5 * math.sin(i)), lin('#e8a583'), lin('#7d4c66'), 20 + i, 16, 10, .30)
bake(k, 4, .5, 20); k.done('portal')

# ---- 출발 문: 알록달록 젤리 풍선 아치
k = Clay(lambda p: p); n = 23
for i in range(n): a = pi * (-.02 + 1.04 * i / (n - 1)); ball(k, (-math.cos(a) * 11.2, math.sin(a) * 8.6 + .3, 0), 1.02 + .08 * (i % 2), [lin(c) for c in ('#ff6a4d', '#ffcf3a', '#2fc6a4', '#4aa3ff')][i % 4], OWN, 14, 9)
bake(k, 1.4, .55, 18); k.out = lambda p: p - V((0, 10.4, 0)); board = []
for z, e in ((-.45, .9), (-.32, 1), (.32, 1), (.45, .9)): board.append([k.add((sup(math.cos(q), .45) * 5.0 * (1 - (1 - e) * .25), 9.1 + sup(math.sin(q), .45) * 1.35 * e, z * 2.6), CREAM, OWN) for q in (j / 40 * 2 * pi for j in range(40))])
k.grid(board, True)
for i, z in ((0, -1), (-1, 1)): k.out = lambda p, z=z: V((0, 0, z)); k.grid([[k.add((0, 9.1, .45 * 2.6 * z), CREAM, OWN)] * 40, board[i]], True)
k.done('gate')

# ---- 끊어진 다리 끝: 부러진 나무판과 밧줄 기둥  (+z 가 허공 쪽)
k = Clay(lambda p: V((p.x, .3, p.z))); WD = [lin(c) for c in ('#c98a5a', '#b5764c', '#d79a66')]
for i in range(9):
    x = (i - 4) * 1.95; l = 1.1 + 1.1 * abs(math.sin(i * 2.7)); c = V((x, -.32, l * .5 - .5)); k.out = lambda p, c=c: V(((p.x - c.x) / .8, (p.y - c.y) / .14, (p.z - c.z) / l)); rows = []
    for z, e in ((-.5, .96), (-.46, 1), (.42, 1), (.5, .86)): rows.append([k.add(c + V((sup(math.cos(q), .4) * .86 * e, sup(math.sin(q), .4) * .17 * e, z * l * 1.5 + .16 * math.sin(q * 3 + i) * (z > .4))), mix(WD[i % 3], dim(WD[i % 3], .6), .5 + .5 * math.sin(q * 2)), OWN) for q in (j / 20 * 2 * pi for j in range(20))])
    k.grid(rows, True); k.out = lambda p: V((0, 0, 1)); k.grid([[k.add(c + V((0, 0, .52 * l * 1.5)), lin('#e8b27e'), OWN)] * 20, rows[-1]], True)
for s in (-1, 1): k.out = lambda p, s=s: V((p.x - s * 9.1, .1, p.z)); spin(k, [(.42, -2.5, dim(WD[1], .6), OWN), (.44, .2, WD[1], OWN), (.36, 1.9, WD[0], OWN), (.46, 2.0, WD[2], OWN), (.40, 2.3, WD[2], OWN), (0, 2.45, WD[2], OWN)], 14, (s * 9.1, 0, -.4)); [tube(k, [(s * 9.1 + math.cos(q) * .43, y, -.4 + math.sin(q) * .43) for q in (j / 16 * 2 * pi for j in range(16))], lambda u: .09, lambda u: CREAM, OWN, 7, 1, (0, 1, 0), True) for y in (1.25, 1.42, 1.59)]; tube(k, [(s * 9.1, 1.4, -.1), (s * 9.3, .5, .9), (s * 9.35, -1.4, 1.3), (s * 9.2, -3.2, 1.5)], lambda u: .09, lambda u: CREAM, OWN, 7)
bake(k, 1.5, .6, 18); k.done('broken')

# ---- 꺾인 길 안내판: 화살표 젤리
k = Clay(lambda p: V((p.x, p.y - 1.9, p.z))); [spin(k, [(.13, -.8, dim(CREAM, .6), OWN), (.13, 1.2, CREAM, OWN)], 9, (s * .9, 0, -.1)) for s in (-1, 1)]; k.out = lambda p: p - V((0, 1.95, 0)); rows = []
for z, e in ((-.22, .92), (-.15, 1), (.15, 1), (.22, .92)): rows.append([k.add((sup(math.cos(q), .4) * 1.55 * e, 1.95 + sup(math.sin(q), .4) * 1.0 * e, z), CORAL, OWN) for q in (j / 32 * 2 * pi for j in range(32))])
k.grid(rows, True); 
for z in (-1, 1): k.out = lambda p, z=z: V((0, 0, z)); k.grid([[k.add((0, 1.95, z * .24), CORAL, OWN)] * 32, rows[0 if z < 0 else -1]], True)
for x0 in (-.65, .25): k.out = lambda p: V((0, 0, 1)); k.grid([[k.add((x0 + o + (1 - abs(t)) * .55, 1.95 + t * .62, .27), CREAM, GLOW) for t in (-1, -.5, 0, .5, 1)] for o in (0, .34)])
k.done('arrow')

# ---- 열기구: 말랑이 얼굴 풍선
k = Clay(lambda p: p - V((0, 8, 0))); seg = 40; rows = []
for i in range(21):
    t = i / 20; a = pi * t; r = 4.6 * math.sin(a) ** .9 * (1 if t < .55 else 1 - .42 * smooth((t - .55) / .45)); y = 8.6 + 4.6 * math.cos(a) * (1 if t < .5 else 1.18); rows.append([k.add((0, y, 0), W, TINT)] * seg if i in (0, 20) else [k.add((math.cos(q) * r * (1 + .025 * math.cos(10 * q)), y, math.sin(q) * r * (1 + .025 * math.cos(10 * q))), W if (j // 4) % 2 else mix(CREAM, W, 0), TINT if (j // 4) % 2 else OWN) for j, q in ((j, j / seg * 2 * pi) for j in range(seg))])
k.grid(rows, True)
for s in (-1, 1): ball(k, (s * 1.35, 8.9, 4.22), (.46, .62, .30), INK, OWN, 14, 9); ball(k, (s * 1.35 + .14, 9.14, 4.5), (.15, .17, .08), CREAM, GLOW, 8, 6); ball(k, (s * 2.3, 8.0, 3.85), (.52, .30, .28), CORAL, OWN, 12, 7); 
tube(k, [(math.cos(q) * .50, 8.15 + math.sin(q) * .34, 4.52) for q in (pi + pi * j / 12 for j in range(13))], lambda u: .11, lambda u: INK, OWN, 8)
k.out = lambda p: V((p.x, 0, p.z)); spin(k, [(0, .2, WD[1], OWN), (.95, .2, WD[1], OWN), (1.15, 1.5, WD[0], OWN), (1.28, 1.55, CREAM, OWN), (1.28, 1.75, CREAM, OWN), (1.05, 1.75, CREAM, OWN), (.9, .6, dim(WD[1], .5), OWN), (0, .5, dim(WD[1], .5), OWN)], 20); [tube(k, [(math.cos(q) * 1.1, 1.7, math.sin(q) * 1.1), (math.cos(q) * 1.5, 4.4, math.sin(q) * 1.5)], lambda u: .05, lambda u: CREAM, OWN, 6) for q in (pi / 4 + j * pi / 2 for j in range(4))]; k.done('balloon')

# ---- 화산 얼굴: 잠든 눈, 깬 눈  (z = 0 이 산의 겉면, 폭 약 20)
def brow(k, x, y, s, a): tube(k, [(x + s * 3.0 * t, y + a * t - .9 * t * t, 1.0 - .3 * t * t) for t in (j / 5 - 1 for j in range(11))], lambda u: .62 * math.sin(pi * (u * .86 + .07)) ** .6, lambda u: INK, OWN, 9)
for name in ('sleepy', 'awake'):
    k = Clay(lambda p: p)
    for s in (-1, 1):
        if name == 'sleepy': tube(k, [(s * 5.4 + 2.5 * math.cos(q), 1.4 - 1.7 * math.sin(q), .9) for q in (j / 14 * pi for j in range(15))], lambda u: .52, lambda u: INK, OWN, 10)
        else: ball(k, (s * 5.2, 1.6, .5), (2.5, 3.0, 1.4), CREAM, GLOW, 22, 14); ball(k, (s * 4.8, 1.3, 1.45), (1.35, 1.75, .8), INK, OWN, 18, 11); ball(k, (s * 4.8 + .5, 2.1, 2.1), (.5, .55, .3), CREAM, GLOW, 10, 7); brow(k, s * 5.4, 5.6, s, -s * .9 * s)
        ball(k, (s * 8.8, -2.2, .1), (2.0, 1.25, .9), lin('#ff7a52'), GLOW, 16, 9)
    if name == 'sleepy': tube(k, [(1.5 * math.cos(q), -2.3 - 1.25 * math.sin(q), 1.0) for q in (j / 12 * pi for j in range(13))], lambda u: .42, lambda u: INK, OWN, 9)
    else: ball(k, (0, -3.0, .5), (2.1, 1.75, 1.0), INK, OWN, 20, 12); ball(k, (0, -3.7, 1.1), (1.35, .85, .6), lin('#ff8a3c'), GLOW, 14, 8)
    k.done(name)

# ---- 아이템
k = Clay(lambda p: p)                                                       # 끈적 젤리 (길에 깔린 것)
rows = [[k.add((0, .34, 0), W, TINT)] * 36] + [[k.add((math.cos(q) * r * (1 + f * math.sin(5 * q + 1) + f * .6 * math.sin(3 * q)), y, math.sin(q) * r * (1 + f * math.sin(5 * q + 1) + f * .6 * math.sin(3 * q))), dim(W, .75 + .25 * y / .34), TINT) for q in (j / 36 * 2 * pi for j in range(36))] for r, y, f in ((.45, .33, .02), (.85, .25, .08), (1.15, .15, .14), (1.32, .04, .16), (1.34, -.05, .16))]; k.out = lambda p: V((p.x, 1, p.z)); k.grid(rows, True); [ball(k, (x, y, z), r, W, TINT, 12, 8) for x, y, z, r in ((.35, .32, .2, .26), (-.45, .28, -.25, .20), (-.1, .30, .5, .15))]; k.done('goo')
k = Clay(lambda p: p); seg = 28; rows = []                                  # 물풍선
for i in range(17): t = i / 16; a = pi * t; r = .62 * math.sin(a) ** .85 * (1 - .32 * smooth((.42 - t) / .42)); y = .70 * math.cos(a) * (1.12 if t < .5 else .92); rows.append([k.add((0, y, 0), W, TINT)] * seg if i in (0, 16) else [k.add((math.cos(q) * r, y, math.sin(q) * r), dim(W, .8 + .2 * (1 - t)), TINT) for q in (j / seg * 2 * pi for j in range(seg))])
k.grid(rows, True); ball(k, (0, .84, 0), (.13, .10, .13), dim(W, .8), TINT, 12, 7); ball(k, (-.26, .28, .42), (.12, .17, .08), CREAM, GLOW, 10, 7); k.done('splash')
k = Clay(lambda p: V((p.x, p.y, 0))); spin(k, [(0, 1.25, CORAL, OWN), (.20, 1.12, CORAL, OWN), (.38, .80, CORAL, OWN), (.46, .50, CORAL, OWN), (.47, .46, CREAM, OWN), (.50, 0, CREAM, OWN), (.44, -.5, CREAM, OWN), (.40, -.55, YEL, OWN), (.33, -.70, YEL, OWN), (.24, -.72, INK, OWN), (0, -.6, INK, OWN)], 28, (0, 0, 0), 'z')      # 로켓 (+z 가 앞)
for i in range(3):
    q = i / 3 * 2 * pi + pi / 2; d = V((math.cos(q), math.sin(q), 0)); t = V((-d.y, d.x, 0)); k.out = lambda p, t=t: t
    for e in (-1, 1): k.out = lambda p, t=t, e=e: t * e; k.grid([[k.add(d * r + V((0, 0, z)) + t * e * w, CORAL, OWN) for r, z, w in ((.40, -.05, .05), (.66, -.40, .07), (.80, -.86, .03))], [k.add(d * r + V((0, 0, z)) + t * e * w, CORAL, OWN) for r, z, w in ((.38, -.55, .05), (.58, -.72, .07), (.80, -.88, .03))]])
ball(k, (0, .40, .32), (.17, .10, .17), lin('#7fd8ff'), GLOW, 14, 8); k.done('rocket')
k = Clay(lambda p: V((p.x, 0, p.z))); spin(k, [(0, -.62, dim(W, .7), TINT), (.34, -.60, dim(W, .7), TINT), (.42, -.48, W, TINT), (.42, .30, W, TINT), (.34, .42, W, TINT), (.18, .47, W, TINT), (.17, .60, CREAM, OWN), (.21, .62, CREAM, OWN), (.21, .74, CREAM, OWN), (0, .76, CREAM, OWN)], 26); k.out = lambda p: V((0, 0, 1)); bolt = ((.06, .30), (-.20, -.06), (-.02, -.06), (-.08, -.36), (.20, .04), (.02, .04)); k.f.append([k.add((x, y, .44), YEL, GLOW) for x, y in bolt[::-1]]); k.done('fuel')
k = Clay(lambda p: V((p.x, p.y, 0))); rows = [[k.add((0, .02, z), dim(W, c), TINT)] * 30 if e == 0 else [k.add((sup(math.cos(q), .8) * .58 * e, (.60 if math.sin(q) > 0 else .74) * math.sin(q) * e * (1 if math.sin(q) > 0 else 1), z), W if e < .8 else CREAM, TINT if e < .8 else OWN) for q in (j / 30 * 2 * pi for j in range(30))] for e, z, c in ((0, .20, 1), (.5, .18, 1), (.79, .12, 1), (.80, .15, 1), (.95, .13, 1), (1, .04, 1), (.95, -.08, 1), (0, -.10, .7))]; k.out = lambda p: V((p.x * .3, p.y * .3, p.z)); k.grid(rows, True); ball(k, (-.18, .22, .16), (.10, .14, .05), CREAM, GLOW, 10, 6); k.done('shield')
save(out)
