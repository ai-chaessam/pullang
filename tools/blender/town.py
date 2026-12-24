# 꿀꺽 말랑이의 장난감 도시: 먹을거리, 길가 물건, 자동차, 집, 가게, 분수, 시계탑, 대관람차를 빚어 GLB로 내보낸다.   python tools/blender/town.py public/models/town.glb [모양 이름…]
# 크기는 게임의 core/gulp.js 에 적은 둘레(r)와 맞춘다. 앞은 +z, 위는 +y
import sys
from shapes import *
out = sys.argv[1]; only = sys.argv[2:]; random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True)
CREAM, CREAM2, WHITE, INK, STONE, STONE2, STONE3 = map(lin, ('#fff0d0', '#e9cfa0', '#ffffff', '#2a2a3a', '#f3e6cc', '#cdb894', '#a9977a'))
RED, RED2, BLUE, BLUE2, YEL, YEL2, MINT, MINT2, ORG, ORG2 = map(lin, ('#ee3f36', '#b52222', '#3d86f0', '#2355b8', '#ffc828', '#e59a10', '#5fd8b4', '#2fa588', '#ff8a24', '#dd5f0c'))
LEAF, LEAF2, LEAF3, WAL, WAL2, WAL3, TIRE, CHROME, GLASS, GLASS2 = map(lin, ('#5cc443', '#2c8a34', '#a6e25c', '#a9653a', '#774020', '#d08d54', '#34363f', '#dfe6ee', '#9adcf5', '#5aa9dc'))
IRON, IRON2, LIT, LIT2, GOLD, GOLD2, GOLD3, CHOC, CHOC2, LILAC = map(lin, ('#46506a', '#2b3247', '#ffe48a', '#ffb63c', '#ffd02e', '#e09a10', '#fff0a0', '#8a4a2c', '#5e2d1a', '#b58cf0'))
want = lambda *n: not only or any(x in only for x in n)
UP = lambda c1, c2, y0, y1: (lambda p, *a: mix(c2, c1, smooth((p.y - y0) / (y1 - y0))))
NEW = lambda: Clay(lambda p: p); circ = lambda r, y, n=40, o=(0, 0): [(o[0] + sn(q) * r, y, o[1] + cs(q) * r) for q in (j / n * 2 * pi for j in range(n + 1))]
def ringt(k, r, y, t, c, o=(0, 0), n=40, m=OWN, sec=8): tube(k, circ(r, y, n, o), lambda u: t, lambda u: c, m, sec, ref=(0, 1, 0))
def orb(k, c, r, col, m=OWN, seg=14): k.out = lambda p: p - V(c); k.ball(c, (r, r, r) if not hasattr(r, '__len__') else r, col, m, seg, max(6, seg * 2 // 3))
def wheel(k, x, y, z, r, w=.10, yaw=0):          # 옆(x)을 보는 바퀴
    X = V((1 if x > 0 else -1, 0, 0)); ax = (V((0, 0, 1)), X, V((0, 1, 0))); spin(k, [(0, -w, TIRE, OWN), (r * .82, -w, TIRE, OWN), (r, -w * .5, TIRE, OWN), (r, w * .5, TIRE, OWN), (r * .82, w, TIRE, OWN), (r * .60, w * 1.02, TIRE, OWN), (r * .56, w * .9, CHROME, OWN), (r * .30, w * .95, CHROME, OWN), (r * .2, w * 1.35, WHITE, OWN), (0, w * 1.4, WHITE, OWN)], 20, (x, y, z), ax=ax)
def window(k, x, y, z, w, h, frame=WAL, arch=True, box=False, yaw=0, lit=True, muntin=True):      # 벽에 붙은 창. yaw 로 벽 쪽을 정한다
    at = lambda a, b, c: (x + a * cs(yaw) + c * sn(yaw), y + b, z - a * sn(yaw) + c * cs(yaw)); P = [(-w, -h), (w, -h), (w, h * .35)] + ([(cs(q) * w, h * .35 + sn(q) * h * .65) for q in (pi * i / 10 for i in range(1, 10))] if arch else [(w, h), (-w, h)]) + [(-w, h * .35)]
    plate(k, P, -.02, .03, lambda a, b, c: mix(LIT2, LIT, smooth((b + h) / h * .7)), GLOW if lit else OWN, bev=.005, at=at); tube(k, [at(a, b, .05) for a, b in P + P[:1]], lambda u: .055, lambda u: frame, OWN, 7)
    if muntin: tube(k, [at(0, -h, .05), at(0, h * .97, .05)], lambda u: .028, lambda u: frame, OWN, 6); tube(k, [at(-w, 0, .05), at(w, 0, .05)], lambda u: .028, lambda u: frame, OWN, 6)
    rbox(k, at(0, -h - .06, .07), (w + .10, .05, .10), .03, mix(frame, CREAM, .25), yaw=yaw)
    if box:
        rbox(k, at(0, -h - .20, .17), (w + .04, .10, .11), .04, WAL3, yaw=yaw)
        for i in range(7): a = -w + (i + .5) * 2 * w / 7; orb(k, at(a, -h - .04 + .03 * (i % 2), .18 + .04 * ((i * 7) % 3 - 1)), .10, mix(LEAF2, LEAF, .3 + .1 * (i % 5)), seg=8)
        for i in range(5): a = -w + (i + .7) * 2 * w / 5.4; orb(k, at(a, -h + .06, .24), .055, (WHITE, YEL, WHITE, RED, WHITE)[i], seg=7)
def door(k, x, y, z, w, h, c=WAL, yaw=0):
    at = lambda a, b, cc: (x + a * cs(yaw) + cc * sn(yaw), y + b, z - a * sn(yaw) + cc * cs(yaw)); P = [(-w, 0), (w, 0), (w, h - w)] + [(cs(q) * w, h - w + sn(q) * w) for q in (pi * i / 12 for i in range(1, 12))] + [(-w, h - w)]
    plate(k, P, -.02, .06, lambda a, b, cc: mix(dim(c, .82), c, .5 + .5 * math.copysign(1, sn(a * 24))), bev=.02, at=at); tube(k, [at(a, b, .06) for a, b in P[1:] + P[:1]], lambda u: .07, lambda u: STONE2, OWN, 8); orb(k, at(w * .55, h * .45, .11), .05, GOLD, seg=9); rbox(k, at(0, .05, .24), (w + .18, .07, .26), .04, STONE, yaw=yaw)
def shingles(k, W, y0, H, D, c1, c2, rows=5, cols=6, over=.22, thick=.075):   # 말랑한 기와를 겹겹이 얹은 박공지붕. 용마루는 x 쪽으로 길다
    L = math.hypot(D, H); tilt = math.atan2(H, D)
    for s in (-1, 1):
        k.out = lambda p, s=s: V((0, 1, s)); k.grid([[k.add((x, y0 + H * u - .03, s * D * (1 - u) * 1.02), dim(c2, .8), OWN) for x in (-W - over, 0, W + over)] for u in (0, .5, 1)])
        for r in range(rows):
            u = (r + .5) / rows; n = cols + (r % 2); cw = 2 * (W + over) / cols
            for j in range(n):
                x = -W - over + (j + (.5 if r % 2 == 0 else 0)) * cw; hw = cw * .5
                if r % 2 and j in (0, n - 1): x += hw * (.5 if j == 0 else -.5); hw *= .5
                yy = y0 + H * u; zz = s * D * (1 - u); c = mix(c2, c1, .45 + .55 * ((r * 7 + j * 5) % 6) / 5); rbox(k, (x, yy + .03, zz), (hw * .985, thick, L / rows * .62), thick * .9, lambda p, a, b, cc, c=c: mix(dim(c, .82), c, smooth(.6 + .5 * b)), pitch=s * (tilt + .06), b=2)
    tube(k, [(-W - over - .04, y0 + H + .05, 0), (0, y0 + H + .07, 0), (W + over + .04, y0 + H + .05, 0)], lambda u: .13, lambda u: c1, OWN, 12)
def gable(k, W, y0, H, D, c, z=0):               # 지붕 밑 세모 벽
    for s in (-1, 1): plate(k, [(-D, 0), (D, 0), (0, H)], -.05, .05, c, bev=.01, at=lambda a, b, cc, s=s: (s * (W - .06) + cc * s, y0 + b, -a * s))
def awning(k, x, y, z, w, d, drop, c1, c2, n=6, yaw=0):
    N = n * 6; rows = []; k.out = lambda p: V((sn(yaw) * .5, 1, cs(yaw) * .5)); at = lambda a, b, c: (x + a * cs(yaw) + c * sn(yaw), y + b, z - a * sn(yaw) + c * cs(yaw))
    f0 = len(k.f)
    for i in range(8):
        u = i / 6; row = []
        for j in range(N + 1):
            a = -w + 2 * w * j / N; cell = min(n - 1, int(j / 6)); sc = abs(sn(pi * (j % 6) / 6)) if j % 6 else 0; c = (c1, c2)[cell % 2]
            if i <= 6: b, cc = -drop * u ** 1.5, d * u
            else: b, cc = -drop - .10 - .12 * sc, d + .02
            row.append(k.add(at(a, b, cc), dim(c, 1 if i < 7 else .92), OWN))
        rows.append(row)
    k.grid(rows); k.f += [f[::-1] for f in k.f[f0:]]; tube(k, [at(-w, 0, 0), at(w, 0, 0)], lambda u: .06, lambda u: c2, OWN, 8)
def bloom(k, c, r, col, mid=YEL, n=7, tilt=(0, 1, 0)):
    c = V(c); N = V(tilt).normalized(); A = N.cross(V((0, 0, 1))); A = (A if A.length > .1 else N.cross(V((1, 0, 0)))).normalized(); B = N.cross(A)
    for i in range(n): q = i / n * 2 * pi; d = A * cs(q) + B * sn(q); p = c + d * r * .62; k.out = lambda v, p=p: v - p; lump(k, p, (r * .40, r * .16, r * .30), col, power=2, seg=8, rings=5, yaw=-math.atan2(d.z, d.x)) if N.y > .8 else orb(k, p, r * .32, col, seg=8)
    orb(k, c + N * r * .10, r * .30, mid, seg=9)

def at_z(S, z):                                  # loft 단면 사이를 잇는 값 (y, 옆, 위)
    for a, b in zip(S, S[1:]):
        if a[0] <= z <= b[0]: t = (z - a[0]) / (b[0] - a[0]); return [a[i] + (b[i] - a[i]) * t for i in (2, 3, 4)]
def side_x(S, z, y, pw): cy, rx, ru = at_z(S, z); return rx * max(0, 1 - min(1, max(0, y - cy) / ru) ** pw) ** (1 / pw)
def top_y(S, z, x, pw): cy, rx, ru = at_z(S, z); return cy + ru * max(0, 1 - min(1, abs(x) / rx) ** pw) ** (1 / pw)
def skin(k, rows, N): k.out = lambda p: N; k.grid(rows)
def shield(k, S, pw, z0, z1, w0, w1, lift=.016, n=9, m=5):      # 몸통 겉에 붙은 앞유리, 뒷유리
    d = 1 if z0 > z1 else -1; skin(k, [[k.add((x, top_y(S, z, x, pw) + lift, z + lift * d), mix(GLASS2, GLASS, i / (m - 1)), OWN) for x in ((j / (n - 1) * 2 - 1) * (w0 + (w1 - w0) * i / (m - 1)) for j in range(n))] for i in range(m) for z in [z0 + (z1 - z0) * i / (m - 1)]], V((0, .6, d)))
def pane(k, S, pw, a, b, y0, y1, lift=.016, n=6):               # 옆 유리. a, b 는 아래와 위의 (뒤, 앞) z
    for s in (-1, 1): skin(k, [[k.add((s * (side_x(S, z, y, pw) + lift), y, z), mix(GLASS2, GLASS, v), OWN) for z in (l + (h - l) * j / 5 for j in range(6))] for v in (i / (n - 1) for i in range(n)) for y in [y0 + (y1 - y0) * v] for l, h in [(a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v)]], V((s, 0, 0)))

# ================ 작은 먹을거리 ================
if want('apple'):
    k = NEW(); rows = []; N = 24
    for i in range(15):
        a = pi * i / 14; rows.append([k.add((sn(q) * r, y, cs(q) * r), mix(mix(RED2, RED, smooth(.35 + .55 * (y / .6))), YEL, .55 * smooth((cs(a) - .72) * 4)), OWN) for q in (j / N * 2 * pi for j in range(N)) for r, y in [(max(.0, sn(a)) ** .85 * .355 * (1 + .035 * cs(5 * q) * max(0, -cs(a))), .32 + cs(a) * .315 - .13 * math.exp(-(sn(a) / .28) ** 2) * (1 if cs(a) > 0 else -.6))]])
    k.grid(rows, True); tube(k, curve([(0, .48, 0), (.02, .64, 0), (.07, .74, .01)], 5), lambda u: .024 + .012 * u, lambda u: WAL2, OWN, 7); leaf(k, (.03, .62, 0), (.9, .5, .2), .30, .10, lambda u, s: mix(LEAF2, LEAF3, .3 + .6 * u), n=6, bendy=.5); bake(k, .4, .55, 20); k.done('apple')
if want('donut'):
    k = NEW(); R = .245; t = .145; rows = []; N = 20
    for i in range(9): a = i / 9 * 2 * pi; rows.append([k.add((sn(q) * (R + cs(a) * t), .16 + sn(a) * t * .95, cs(q) * (R + cs(a) * t)), mix(lin('#d98f43'), lin('#f4bd72'), .5 + .5 * sn(a)), OWN) for q in (j / N * 2 * pi for j in range(N))])
    k.out = lambda p: p - V((p.x, 0, p.z)).normalized() * R - V((0, .16, 0)); k.grid(rows + rows[:1], True); rows = []
    for i in range(7): a = -.15 + i / 6 * (pi + .3); rows.append([k.add((sn(q) * (R + cs(b) * (t + .022)), .165 + sn(b) * (t + .022), cs(q) * (R + cs(b) * (t + .022))), mix(MINT2, MINT, smooth(.4 + sn(b))), OWN) for q in (j / N * 2 * pi for j in range(N)) for b in [a - (.28 * sn(q * 5) * (1 if i == 0 else 0)) + (.2 * sn(q * 4 + 1) * (1 if i == 6 else 0))]])
    k.grid(rows, True)
    for i in range(18): q = i * 2.4; a = .5 + 1.9 * ((i * .618) % 1); r = t + .028; p = V((sn(q) * (R + cs(a) * r), .165 + sn(a) * r, cs(q) * (R + cs(a) * r))); lump(k, p, (.042, .020, .017), (WHITE, YEL, RED, BLUE, ORG)[i % 5], power=2, seg=5, rings=2, yaw=i * 1.3)
    bake(k, .3, .6, 18); k.done('donut')
if want('daisy'):
    k = NEW(); tube(k, curve([(0, 0, 0), (.02, .22, .01), (-.01, .44, .03)], 6), lambda u: .030, lambda u: mix(LEAF2, LEAF, u), OWN, 7)
    for a in (.5, 2.4, 4.3): leaf(k, (0, .04, 0), (sn(a), .55, cs(a)), .34, .10, lambda u, s: mix(LEAF2, LEAF, .3 + .7 * u), n=6, bendy=.9)
    N = V((0, .82, .57)); A = V((1, 0, 0)); B = N.cross(A); C = V((-.01, .50, .05))
    for i in range(9): q = i / 9 * 2 * pi; d = A * cs(q) + B * sn(q); S = N.cross(d); k.out = lambda p: N; rows = []; f0 = len(k.f); [rows.append([k.add(C + d * (.05 + .25 * u) + S * (s * .085 * sn(pi * min(1, .12 + .84 * u)) ** .6) + N * (.03 * abs(s) + .05 * sn(u * 2.6)), mix(dim(WHITE, .86), WHITE, u), OWN) for s in (-1, 0, 1)]) for u in (0, .35, .7, .92, 1)]; k.grid(rows); k.f += [f[::-1] for f in k.f[f0:]]
    orb(k, C + N * .035, .09, YEL, seg=12); bake(k, .35, .6, 18); k.done('daisy')
if want('cone'):
    k = NEW(); rbox(k, (0, .045, 0), (.33, .045, .33), .035, ORG2, b=2); [spin(k, [(a, y0, c, OWN), (b, y1, c, OWN)], 20) for a, y0, b, y1, c in ((.27, .085, .204, .25, ORG), (.206, .25, .150, .415, WHITE), (.149, .415, .070, .66, ORG))]; spin(k, [(.070, .66, ORG, OWN), (.055, .70, ORG, OWN), (0, .705, ORG2, OWN)], 20); bake(k, .35, .6, 18); k.done('cone')
if want('cake'):                                 # 황금 케이크
    k = NEW(); spin(k, [(0, 0, GOLD2, OWN), (.60, 0, GOLD2, OWN), (.62, .03, WHITE, OWN), (.60, .06, WHITE, OWN), (.50, .06, GOLD, OWN), (.50, .40, GOLD, OWN), (.46, .46, GOLD3, OWN), (.34, .47, GOLD3, OWN), (.33, .48, GOLD, OWN), (.33, .74, GOLD, OWN), (.29, .80, GOLD3, OWN), (0, .80, GOLD3, OWN)], 40)
    for r, y, n in ((.50, .42, 12), (.33, .76, 9)):
        for i in range(n): q = i / n * 2 * pi; orb(k, (sn(q) * r, y, cs(q) * r), (.085, .095, .085), WHITE, seg=9); orb(k, (sn(q) * (r + .02), y - .12 - .05 * (i % 2), cs(q) * (r + .02)), (.05, .10, .05), WHITE, seg=8)
    orb(k, (0, .93, 0), .13, RED, seg=14); tube(k, curve([(0, 1.02, 0), (.03, 1.14, 0), (.10, 1.20, 0)], 4), lambda u: .014, lambda u: WAL2, OWN, 6)
    for i in range(5): q = i / 5 * 2 * pi + .3; orb(k, (sn(q) * .42, .50, cs(q) * .42), .065, RED, seg=9)
    bake(k, .4, .6, 20); k.done('cake')

# ================ 길가 물건 ================
if want('hydrant'):
    k = NEW(); c = lambda y: mix(RED2, RED, smooth(y * 1.6)); spin(k, [(0, 0, RED2, OWN), (.34, 0, RED2, OWN), (.35, .07, RED, OWN), (.27, .10, RED2, OWN), (.255, .14, RED, OWN), (.245, .62, RED, OWN), (.32, .64, RED2, OWN), (.33, .70, RED, OWN), (.31, .74, RED, OWN), (.25, .84, RED, OWN), (.14, .92, RED, OWN), (.09, .94, GOLD, OWN), (.09, 1.02, GOLD, OWN), (0, 1.04, GOLD, OWN)], 28)
    for yaw, r in ((0, .13), (pi / 2, .10), (-pi / 2, .10)): d = V((sn(yaw), 0, cs(yaw))); X = d.cross(V((0, 1, 0))); spin(k, [(r, .18, RED2, OWN), (r, .32, RED, OWN), (r * 1.25, .33, GOLD, OWN), (r * 1.25, .39, GOLD, OWN), (r * .5, .41, GOLD2, OWN), (r * .5, .46, GOLD, OWN), (0, .47, GOLD, OWN)], 14, (0, .48, 0), ax=(X, d, V((0, 1, 0))))
    [orb(k, (sn(i * pi / 4) * .30, .085, cs(i * pi / 4) * .30), .03, GOLD, seg=7) for i in range(8)]; bake(k, .45, .5, 22); k.done('hydrant')
if want('mail'):
    k = NEW(); spin(k, [(0, 0, IRON2, OWN), (.24, 0, IRON2, OWN), (.24, .06, IRON, OWN), (.10, .10, IRON, OWN), (.085, .5, IRON, OWN), (.12, .54, IRON, OWN)], 16); W, D = .34, .44; P = [(-W, .52), (W, .52), (W, .90)] + [(cs(q) * W, .90 + sn(q) * W) for q in (pi * i / 14 for i in range(1, 14))] + [(-W, .90)]
    plate(k, P, -D, D, lambda x, y, z: mix(BLUE2, BLUE, smooth((y - .45) * 1.6)), bev=.05); plate(k, [(x * .82, .56 + (y - .52) * .86) for x, y in P], D - .01, D + .035, mix(BLUE, WHITE, .18), bev=.02); rbox(k, (0, .93, D + .05), (.19, .028, .02), .01, INK, b=1); rbox(k, (0, .75, D + .045), (.13, .09, .012), .008, WHITE, b=1); tube(k, [(-.12, .83, D + .06), (0, .75, D + .062), (.12, .83, D + .06)], lambda u: .012, lambda u: RED, OWN, 5)
    tube(k, [(W + .02, .86, -.05), (W + .07, .86, -.05), (W + .07, 1.12, -.05)], lambda u: .022, lambda u: GOLD, OWN, 7); rbox(k, (W + .075, 1.16, .05), (.02, .075, .13), .015, RED, b=2); bake(k, .45, .5, 22); k.done('mail')
if want('bench'):
    k = NEW(); 
    for z, y, t in ((-.12, .50, 0), (.08, .50, 0), (.28, .49, 0)): rbox(k, (0, y, z), (.86, .045, .085), .035, mix(WAL, WAL3, .5 + z), b=2)
    for y, z in ((.72, -.30), (.92, -.36)): rbox(k, (0, y, z), (.86, .085, .04), .035, mix(WAL, WAL3, y - .4), pitch=-.28, b=2)
    for s in (-1, 1): x = s * .66; tube(k, curve([(x, 0, .34), (x, .24, .28), (x, .44, .30)], 5), lambda u: .045, lambda u: IRON2, OWN, 8); tube(k, curve([(x, 0, -.36), (x, .28, -.24), (x, .46, -.24), (x, .78, -.36), (x, 1.02, -.43)], 9), lambda u: .045, lambda u: IRON2, OWN, 8); tube(k, [(x, .44, .32), (x, .43, -.26)], lambda u: .04, lambda u: IRON2, OWN, 8); tube(k, curve([(x, .48, .30), (x + s * .12, .60, .34), (x + s * .13, .70, .20), (x + s * .12, .72, -.30)], 9), lambda u: .035, lambda u: IRON, OWN, 7)
    bake(k, .5, .5, 22); k.done('bench')
if want('lamp'):
    k = NEW(); spin(k, [(0, 0, IRON2, OWN), (.30, 0, IRON2, OWN), (.31, .10, IRON, OWN), (.22, .15, IRON2, OWN), (.17, .30, IRON, OWN), (.20, .36, IRON, OWN), (.09, .44, IRON2, OWN), (.07, 1.4, IRON, OWN), (.10, 1.44, IRON, OWN), (.10, 1.5, IRON, OWN), (.06, 1.54, IRON2, OWN), (.055, 2.35, IRON, OWN), (.17, 2.44, IRON, OWN), (.19, 2.50, IRON, OWN)], 18)
    spin(k, [(.17, 2.50, LIT2, GLOW), (.25, 2.92, LIT, GLOW), (.0, 2.93, LIT, GLOW)], 6); [tube(k, [(sn(a) * .18, 2.48, cs(a) * .18), (sn(a) * .27, 2.94, cs(a) * .27)], lambda u: .026, lambda u: IRON2, OWN, 6) for a in (pi / 6 + i * pi / 3 for i in range(6))]
    spin(k, [(.34, 2.93, IRON2, OWN), (.35, 2.97, IRON, OWN), (.20, 3.12, IRON, OWN), (.08, 3.20, IRON2, OWN), (.06, 3.24, GOLD, OWN), (.08, 3.29, GOLD, OWN), (0, 3.36, GOLD, OWN)], 18); bake(k, .5, .55, 22); k.done('lamp')
if want('tree'):
    k = NEW(); tube(k, curve([(0, 0, 0), (.03, .5, .0), (-.02, 1.1, .02), (0, 1.5, 0)], 8), lambda u: .30 - .10 * u + .16 * (1 - u) ** 6, lambda u, q: mix(WAL2, WAL, .5 + .5 * sn(q * 4 + u * 5)), OWN, 14); [tube(k, curve([(0, .95, 0), (sn(a) * .30, 1.3, cs(a) * .30), (sn(a) * .55, 1.55, cs(a) * .55)], 5), lambda u: .11 - .05 * u, lambda u: WAL, OWN, 8) for a in (.4, 2.5, 4.6)]
    rr = random.Random(3); B = [(0, 2.45, 0, .82), (.62, 1.95, .16, .60), (-.58, 1.98, .28, .60), (.10, 1.86, .66, .58), (-.20, 1.95, -.62, .60), (.46, 2.45, -.42, .52), (-.46, 2.55, -.14, .52), (.30, 2.62, .42, .50)]
    for x, y, z, r in B: s = rr.uniform(0, 9); lump(k, (x, y, z), (r, r * .92, r), lambda p, a, b, c: mix(LEAF2, mix(LEAF, LEAF3, .55 * smooth((b - .2) * 1.2)), smooth(.42 + .45 * b + .30 * n3(p.x * 6, p.y * 6, p.z * 6))), power=2.1, bump=.13, seg=22, rings=13)
    bake(k, .8, .40, 26); k.done('tree')
if want('stall'):                                # 과일 가판대
    k = NEW(); [rbox(k, (x, 1.05, z), (.055, 1.05, .055), .03, WAL) for x in (-1.0, 1.0) for z in (-.55, .62)]; rbox(k, (0, .42, .08), (1.08, .40, .62), .05, lambda p, *a: mix(WAL, WAL3, .5 + .5 * math.copysign(1, sn(p.x * 14)))); rbox(k, (0, .84, .10), (1.14, .045, .68), .03, WAL3)
    for j, (x, c, c2) in enumerate(((-.72, RED, RED2), (0, YEL, YEL2), (.72, ORG, ORG2))):
        rbox(k, (x, .98, .20), (.33, .10, .44), .03, WAL, pitch=.16); [orb(k, (x - .20 + .20 * a, 1.10 + .03 * ((a + b) % 2) - .055 * b, -.05 + .20 * b), .115, (c, mix(c, WHITE, .12), c)[(a + b) % 3], seg=10) for a in range(3) for b in range(4)]
    awning(k, 0, 2.42, -.72, 1.24, 1.55, .52, RED, WHITE, 7); [tube(k, [(x, 2.05, -.55), (x, 2.40, -.70)], lambda u: .05, lambda u: WAL, OWN, 7) for x in (-1.0, 1.0)]; rbox(k, (0, 1.45, -.60), (1.0, .60, .04), .03, WAL3)
    rbox(k, (0, .50, .73), (.46, .20, .03), .02, CREAM, b=2); orb(k, (0, .49, .77), (.12, .115, .05), RED, seg=10); leaf(k, (.01, .59, .78), (.6, .5, .1), .13, .05, LEAF, n=4)
    bake(k, .7, .45, 24); k.done('stall')

# ================ 탈것 ================
if want('car'):                                  # 몸은 게임에서 색을 입힌다
    k = NEW(); T = (1, 1, 1); B = [(-1.19, 0, .52, 0, 0, 0), (-1.16, 0, .52, .40, .16, .16), (-1.10, 0, .52, .54, .25, .22), (-.80, 0, .54, .60, .34, .26), (-.3, 0, .54, .62, .36, .27), (.3, 0, .54, .62, .35, .27), (.78, 0, .53, .60, .30, .26), (1.06, 0, .50, .55, .23, .22), (1.15, 0, .48, .42, .14, .16), (1.18, 0, .48, 0, 0, 0)]; loft(k, B, lambda x, y, z, s: dim(T, .84 + .16 * smooth(s + .6)), TINT, 28, 3)
    G = [(-.84, 0, .80, .44, .05, .02), (-.70, 0, .82, .50, .38, .05), (-.40, 0, .82, .515, .56, .05), (.05, 0, .82, .515, .58, .05), (.38, 0, .82, .50, .40, .05), (.62, 0, .80, .44, .04, .02)]; loft(k, G, lambda x, y, z, s: T, TINT, 28, 2.8)
    pane(k, G, 2.8, (-.62, -.17), (-.46, -.17), .90, 1.22); pane(k, G, 2.8, (-.07, .40), (-.07, .24), .90, 1.22); shield(k, G, 2.8, .585, .385, .37, .33); shield(k, G, 2.8, -.81, -.70, .35, .32)
    for s in (-1, 1):
        for z in (-.68, .70): wheel(k, s * .55, .25, z, .26, .11); tube(k, [(s * .60, .25 + sn(q) * .32, z + cs(q) * .32) for q in (pi * i / 9 for i in range(10))], lambda u: .045, lambda u: T, TINT, 7, ref=(1, 0, 0))
        orb(k, (s * .37, .56, 1.08), (.115, .115, .06), CHROME, seg=12); orb(k, (s * .37, .56, 1.115), (.088, .088, .045), LIT, GLOW, 12); rbox(k, (s * .42, .60, -1.12), (.07, .055, .03), .02, RED, b=2); orb(k, (s * .575, .88, .40), (.05, .055, .035), T, TINT, 8)
        rbox(k, (s * .635, .70, -.10), (.012, .016, .07), .008, CHROME, b=1)
    rbox(k, (0, .33, 1.14), (.50, .065, .05), .045, CHROME); rbox(k, (0, .33, -1.16), (.50, .065, .05), .045, CHROME); tube(k, [(-.14, .47, 1.165), (0, .44, 1.175), (.14, .47, 1.165)], lambda u: .018, lambda u: IRON, OWN, 6)
    bake(k, .45, .5, 24); k.done('car')
if want('truck'):                                # 아이스크림 트럭
    k = NEW(); loft(k, [(-1.63, 0, 1.18, 0, 0, 0), (-1.62, 0, 1.18, .66, .70, .74), (-1.54, 0, 1.18, .74, .78, .80), (-1.0, 0, 1.18, .80, .84, .82), (.20, 0, 1.18, .80, .84, .82), (.58, 0, 1.18, .78, .80, .82), (.64, 0, 1.18, .70, .72, .74), (.66, 0, 1.18, 0, 0, 0)], lambda x, y, z, s: CREAM if y > 1.0 else MINT, OWN, 32, 5)
    CB = [(.56, 0, .86, .76, .80, .50), (.80, 0, .86, .78, .74, .50), (1.14, 0, .82, .78, .26, .44), (1.44, 0, .74, .72, .20, .40), (1.58, 0, .68, .62, .14, .32), (1.61, 0, .68, 0, 0, 0)]; loft(k, CB, lambda x, y, z, s: MINT, OWN, 32, 4.5); shield(k, CB, 4.5, 1.10, .84, .60, .60)
    for s in (-1, 1):
        [wheel(k, s * .70, .32, z, .33, .13) for z in (-1.02, 1.02)]; orb(k, (s * .50, .74, 1.50), .12, LIT, GLOW, 12); tube(k, [(s * .82, .98, -1.4), (s * .825, .98, .55)], lambda u: .03, lambda u: WHITE, OWN, 6)
        rbox(k, (s * .80, 1.42, -.42), (.03, .30, .62), .02, mix(WAL2, INK, .3), b=2); rbox(k, (s * .86, 1.12, -.42), (.10, .03, .68), .02, WHITE, b=2); awning(k, s * .82, 1.86, -.42, .74, .50, .20, RED, WHITE, 6, yaw=s * pi / 2)
    rbox(k, (0, .42, 1.60), (.66, .07, .06), .05, CHROME); spin(k, [(0, 2.0, lin('#e8a758'), OWN), (.10, 2.0, lin('#e8a758'), OWN), (.24, 2.42, lin('#f4c27c'), OWN), (.26, 2.46, lin('#e8a758'), OWN), (.2, 2.47, CREAM, OWN)], 20, (0, 0, -.5))
    for y, r in ((2.52, .27), (2.70, .22), (2.86, .15)): orb(k, (0, y, -.5), (r, r * .62, r), WHITE, seg=16)
    orb(k, (0, 3.0, -.5), .08, RED, seg=10); bake(k, .6, .5, 24); k.done('truck')

# ================ 건물 ================
def home(name, c1, c2, wall, wallk, W=1.55, D=1.25, H=1.65, RH=1.25, chim=(-.75, -.45), dc=WAL, frame=WAL):
    k = NEW(); rbox(k, (0, .10, 0), (W + .12, .12, D + .12), .06, STONE2); rbox(k, (0, .1 + H / 2, 0), (W, H / 2, D), .10, UP(wall, wallk, 0, H * 1.1), cut=5); gable(k, W, H + .02, RH * .98, D * .98, wall); shingles(k, W, H - .10, RH + .10, D + .28, c1, c2)
    for s in (-1, 1): tube(k, [(s * (W + .23), H - .08, D + .32), (s * (W + .23), H + RH + .06, 0), (s * (W + .23), H - .08, -D - .32)], lambda u: .07, lambda u: WAL, OWN, 8, ref=(1, 0, 0))
    x, z = chim; rbox(k, (x, H + RH * .85, z), (.20, .52, .20), .04, lambda p, *a: mix(lin('#c96a48'), lin('#e08a62'), .5 + .5 * sn(p.y * 26))); rbox(k, (x, H + RH * .85 + .54, z), (.26, .07, .26), .04, STONE)
    door(k, -.52, .12, D + .01, .30, 1.12, dc); window(k, .62, 1.0, D + .01, .36, .40, frame, True, True); [window(k, s * (W + .01), .98, 0, .32, .38, frame, True, True, yaw=s * pi / 2) for s in (-1, 1)]; window(k, -.6, 1.0, -D - .01, .32, .36, frame, True, False, yaw=pi); window(k, .6, 1.0, -D - .01, .32, .36, frame, True, False, yaw=pi)
    [window(k, s * (W + .02), H + RH * .36, 0, .19, .21, frame, True, False, yaw=s * pi / 2) for s in (-1, 1)]
    return k, W, D, H, RH
if want('house'):
    k, W, D, H, RH = home('house', RED, RED2, CREAM, CREAM2)
    for x, z in ((.25, D + .30), (.62, D + .34), (1.0, D + .30), (1.36, D + .22)): orb(k, (x, .22, z), (.24, .22, .22), mix(LEAF2, LEAF, .5 + .3 * sn(x * 9)), seg=11); orb(k, (x + .06, .40, z + .10), .06, (YEL, WHITE)[int(x * 10) % 2], seg=7)
    bake(k, .6, .72, 26, warm=.08); k.done('house')
if want('villa'):                                # 파란 지붕, 앞에 둥근 현관 지붕
    k, W, D, H, RH = home('villa', BLUE, BLUE2, lin('#fdf6e6'), lin('#dcc7a6'), dc=lin('#c8482e'), chim=(.8, -.4), frame=lin('#c98a4a'))
    tube(k, [(-.52 + cs(q) * .52, 1.05 + sn(q) * .42, D + .30) for q in (pi * i / 14 for i in range(15))], lambda u: .13, lambda u: YEL, OWN, 11, flat=2.0); [rbox(k, (-.52 + s * .50, .56, D + .42), (.06, .52, .06), .03, CREAM) for s in (-1, 1)]
    for x, z in ((.35, D + .28), (.95, D + .30), (1.34, D + .2)): orb(k, (x, .24, z), (.26, .26, .23), mix(LEAF2, LEAF, .55 + .3 * sn(x * 7)), seg=11)
    bake(k, .6, .72, 26, warm=.08); k.done('villa')
if want('shop'):                                 # 지붕에 큰 컵케이크가 앉은 빵집
    k = NEW(); W, D, H = 1.95, 1.55, 2.15; WA, WB = lin('#ffe9b0'), lin('#f0c878'); rbox(k, (0, .10, 0), (W + .14, .12, D + .14), .06, STONE2); rbox(k, (0, .1 + H / 2, 0), (W, H / 2, D), .14, UP(WA, WB, 0, H), cut=5); rbox(k, (0, .36, 0), (W + .05, .24, D + .05), .05, MINT); rbox(k, (0, H + .16, 0), (W + .16, .16, D + .16), .10, MINT); rbox(k, (0, H + .34, 0), (W + .04, .07, D + .04), .05, CREAM)
    door(k, 0, .12, D + .02, .36, 1.35, lin('#d07a3c')); [window(k, s * 1.12, 1.12, D + .02, .48, .44, WAL, False, False) for s in (-1, 1)]; awning(k, 0, 2.02, D + .02, W + .02, .72, .34, YEL, WHITE, 8)
    for s in (-1, 1): [window(k, s * (W + .02), 1.18, z, .30, .40, WAL, True, True, yaw=s * pi / 2) for z in (-.72, .72)]
    [window(k, x, 1.2, -D - .02, .32, .40, WAL, True, False, yaw=pi) for x in (-1.1, 0, 1.1)]
    CP = 28; spin(k, [(.0, H + .38, YEL2, OWN), (.80, H + .38, YEL2, OWN), (1.12, H + 1.16, YEL, OWN), (1.05, H + 1.22, YEL2, OWN), (0, H + 1.2, YEL2, OWN)], CP * 2, wob=lambda q, y: 1 + .035 * cs(q * CP))
    for i, (y, r) in enumerate(((1.30, 1.16), (1.66, .92), (1.98, .66), (2.24, .38))): spin(k, [(r * .80, H + y - .20, dim(CHOC, .85), OWN), (r * .98, H + y - .10, CHOC, OWN), (r, H + y, mix(CHOC, WAL3, .25), OWN), (r * .90, H + y + .14, mix(CHOC, WAL3, .35), OWN), (r * .6, H + y + .20, CHOC, OWN)], 40, wob=lambda q, y, i=i: 1 + .03 * sn(q * 3 + i))
    orb(k, (0, H + 2.62, 0), .30, RED, seg=18); tube(k, curve([(0, H + 2.85, 0), (.06, H + 3.05, 0), (.20, H + 3.14, 0)], 5), lambda u: .035, lambda u: WAL2, OWN, 7)
    for i in range(22): q = i * 2.4; j = i % 3; r = (1.13, .90, .64)[j]; lump(k, (sn(q) * r, H + (1.40, 1.76, 2.07)[j], cs(q) * r), (.10, .035, .035), (WHITE, YEL, MINT, RED, BLUE)[i % 5], power=2, seg=7, rings=4, yaw=i)
    bake(k, .7, .70, 26, warm=.08); k.done('shop')
if want('fount'):                                # 분수. 물은 게임에서
    k = NEW(); spin(k, [(0, 0, STONE2, OWN), (2.46, 0, STONE2, OWN), (2.50, .10, STONE, OWN), (2.40, .18, STONE, OWN), (2.18, .20, STONE2, OWN), (2.14, .56, STONE, OWN), (2.26, .62, STONE, OWN), (2.28, .74, WHITE, OWN), (2.18, .80, WHITE, OWN), (1.92, .78, STONE, OWN), (1.88, .60, STONE2, OWN), (1.86, .30, lin('#3fb0e0'), OWN), (0, .30, lin('#3fb0e0'), OWN)], 56, up=0)
    [rbox(k, (sn(a) * 2.17, .40, cs(a) * 2.17), (.16, .22, .08), .05, STONE, yaw=a) for a in (i * pi / 6 for i in range(12))]
    spin(k, [(.62, .28, STONE2, OWN), (.60, .42, STONE, OWN), (.36, .54, STONE, OWN), (.27, .80, STONE2, OWN), (.30, 1.22, STONE, OWN), (.50, 1.34, STONE, OWN), (1.10, 1.50, STONE, OWN), (1.20, 1.60, WHITE, OWN), (1.14, 1.68, WHITE, OWN), (1.04, 1.64, STONE2, OWN), (1.0, 1.58, lin('#5cc8f0'), OWN), (0, 1.58, lin('#5cc8f0'), OWN)], 44); spin(k, [(.26, 1.56, STONE2, OWN), (.16, 1.72, STONE, OWN), (.14, 2.02, STONE, OWN), (.30, 2.12, STONE, OWN), (.56, 2.22, WHITE, OWN), (.54, 2.30, WHITE, OWN), (.44, 2.26, lin('#7fd8f6'), OWN), (0, 2.28, lin('#7fd8f6'), OWN)], 30)
    P = [(cs(pi / 2 + i * pi / 5) * (.30 if i % 2 == 0 else .15), sn(pi / 2 + i * pi / 5) * (.30 if i % 2 == 0 else .15)) for i in range(10)]; plate(k, P, -.09, .09, GOLD, bev=.05, at=lambda x, y, z: (x, 2.62 + y, z)); tube(k, [(0, 2.2, 0), (0, 2.42, 0)], lambda u: .06, lambda u: GOLD2, OWN, 8); bake(k, .7, .5, 26, floor=0); k.done('fount')
if want('tower'):                                # 시계탑: 높이 8.6
    k = NEW(); rbox(k, (0, .22, 0), (1.55, .22, 1.55), .08, STONE2); rbox(k, (0, .55, 0), (1.38, .18, 1.38), .08, STONE); BR = lambda p, *a: mix(STONE2, STONE, smooth(.62 + .5 * n3(math.floor(p.y * 2.6) * 3.1, math.floor((p.x + p.z) * 1.7 + (math.floor(p.y * 2.6) % 2) * .5) * 2.7, 1)))
    rbox(k, (0, 2.6, 0), (1.12, 2.0, 1.12), .07, BR, cut=16); [rbox(k, (sx * 1.08, y, sz * 1.08), (.17, .16, .17), .05, STONE if j % 2 else STONE3) for sx in (-1, 1) for sz in (-1, 1) for j, y in enumerate(.88 + .36 * i for i in range(11))]
    rbox(k, (0, 4.72, 0), (1.36, .14, 1.36), .08, STONE); rbox(k, (0, 5.62, 0), (1.22, .80, 1.22), .08, CREAM, cut=3); rbox(k, (0, 6.50, 0), (1.42, .13, 1.42), .08, STONE)
    for j in range(4):
        a = j * pi / 2; X, Z = V((cs(a), 0, -sn(a))), V((sn(a), 0, cs(a))); at = lambda x, y, z, X=X, Z=Z: tuple(X * x + V((0, y, 0)) + Z * z); spin(k, [(.0, .04, WHITE, OWN), (.72, .04, lin('#fffaf0'), OWN), (.74, .06, WAL, OWN), (.84, .05, WAL, OWN), (.86, .0, WAL2, OWN), (.84, -.06, WAL2, OWN)], 36, at(0, 5.62, 1.25), ax=(X, Z, V((0, 1, 0))))
        window(k, *at(0, 3.55, 1.13), .26, .42, WAL, True, False, yaw=a)
        if j != 0: window(k, *at(0, 1.9, 1.13), .24, .38, WAL, True, False, yaw=a)
    door(k, 0, .70, 1.12, .40, 1.45, WAL); n = 7
    for r in range(n):                                # 파란 네모 뿔 지붕, 기와를 겹친다
        u = r / n; w = 1.55 * (1 - u) + .10; y = 6.62 + 1.75 * u; sz = 1.75 / n
        for j in range(4):
            a = j * pi / 2; m = max(1, round(5 * (1 - u)) + (r % 2)); X, Z = V((cs(a), 0, -sn(a))), V((sn(a), 0, cs(a)))
            for i in range(m): cw = 2 * w / m; p = X * (-w + (i + .5) * cw) + Z * (w - .02) + V((0, y + .10, 0)); rbox(k, p, (cw * .49, .065, sz * .80), .055, mix(BLUE2, BLUE, .5 + .5 * ((r * 3 + i * 5 + j) % 4) / 3), yaw=a, pitch=.90, b=2)
    spin(k, [(1.45, 6.6, BLUE2, OWN), (.08, 8.32, BLUE2, OWN)], 4); spin(k, [(.16, 8.30, GOLD2, OWN), (.18, 8.40, GOLD, OWN), (.06, 8.50, GOLD, OWN), (.13, 8.62, GOLD, OWN), (.10, 8.74, GOLD, OWN), (0, 8.98, GOLD3, OWN)], 14); [orb(k, (sx * 1.32, 6.74, sz * 1.32), .15, GOLD, seg=10) for sx in (-1, 1) for sz in (-1, 1)]
    bake(k, .7, .70, 26, warm=.08); k.done('tower'); k = NEW()
    for j in range(4):                                # 시계 눈금과 바늘은 면을 줄이지 않게 따로 만든다 (게임에서 시계탑에 붙인다)
        a = j * pi / 2; at = lambda x, y, z: (cs(a) * x + sn(a) * z, y, -sn(a) * x + cs(a) * z); bar = lambda q, r0, r1, w, z, c: k.f.append([k.add(at(sn(q) * r + cs(q) * s, 5.62 + cs(q) * r - sn(q) * s, z), c, OWN) for r, s in ((r0, w), (r1, w * .7), (r1, -w * .7), (r0, -w))])
        k.out = lambda p, a=a: V((sn(a), 0, cs(a))); [k.f.append([k.add(at(sn(q) * r, 5.62 + cs(q) * r, z), c, OWN) for q in [-i * pi / 16 for i in range(32)]]) for r, z, c in ((.80, 1.330, GOLD), (.70, 1.337, CREAM))]; [bar(h * pi / 6, .53, .65, .035 if h % 3 == 0 else .02, 1.344, INK) for h in range(12)]; bar(-1.05, -.08, .34, .055, 1.350, INK); bar(.62, -.10, .54, .038, 1.356, RED)
    k.done('clock')
if want('wheel'):                                # 대관람차의 다리와 바닥. 도는 바퀴(rim)와 칸(cabin)은 따로. 축은 y 4.6
    k = NEW(); spin(k, [(0, 0, STONE2, OWN), (3.05, 0, STONE2, OWN), (3.1, .12, STONE, OWN), (2.95, .24, WHITE, OWN), (0, .24, STONE, OWN)], 48); ringt(k, 3.02, .28, .06, YEL, n=48)
    for s in (-1, 1):
        for x in (-1.55, 1.55): tube(k, [(x, .2, s * 1.25), (0, 4.6, s * .72)], lambda u: .15 - .03 * u, lambda u: mix(WHITE, STONE, .2), OWN, 12)
        tube(k, [(-1.02, 1.7, s * 1.07), (1.02, 1.7, s * 1.07)], lambda u: .08, lambda u: RED, OWN, 9); spin(k, [(0, 0, YEL, OWN), (.34, 0, YEL, OWN), (.36, .10, YEL, OWN), (.24, .22, RED, OWN), (0, .24, RED, OWN)], 20, (0, 4.6, s * .72), ax=(V((1, 0, 0)), V((0, 0, s)), V((0, 1, 0))))
    rbox(k, (0, .50, 1.9), (.55, .28, .42), .10, RED); rbox(k, (0, .84, 1.9), (.62, .07, .5), .06, WHITE); bake(k, .7, .55, 22); k.done('wheel')
if want('rim'):
    k = NEW(); R = 3.35
    for s in (-1, 1):
        tube(k, [(sn(q) * R, cs(q) * R, s * .46) for q in (i / 64 * 2 * pi for i in range(65))], lambda u: .10, lambda u: YEL, OWN, 9, ref=(0, 0, 1)); tube(k, [(sn(q) * R * .52, cs(q) * R * .52, s * .46) for q in (i / 40 * 2 * pi for i in range(41))], lambda u: .06, lambda u: WHITE, OWN, 7, ref=(0, 0, 1))
        for i in range(8): q = i * pi / 4; tube(k, [(0, 0, s * .46), (sn(q) * R, cs(q) * R, s * .46)], lambda u: .065, lambda u: (RED, WHITE)[i % 2], OWN, 7); [orb(k, (sn(q + d) * R, cs(q + d) * R, s * .58), .075, LIT, GLOW, 7) for d in (0, .262, .524)]
    for i in range(8): q = i * pi / 4; tube(k, [(sn(q) * R, cs(q) * R, -.46), (sn(q) * R, cs(q) * R, .46)], lambda u: .06, lambda u: STONE2, OWN, 7)
    spin(k, [(0, -.66, YEL2, OWN), (.40, -.66, YEL, OWN), (.42, -.5, YEL, OWN), (.42, .5, YEL, OWN), (.40, .66, YEL, OWN), (0, .66, YEL2, OWN)], 22, ax=(V((1, 0, 0)), V((0, 0, 1)), V((0, 1, 0)))); P = [(cs(pi / 2 + i * pi / 5) * (.36 if i % 2 == 0 else .17), sn(pi / 2 + i * pi / 5) * (.36 if i % 2 == 0 else .17)) for i in range(10)]; [plate(k, P, .66, .74, RED, bev=.03, at=lambda x, y, z, s=s: (x * s, y, z * s)) for s in (-1, 1)]; k.done('rim')
if want('cabin'):                                # 매다는 곳이 원점. 색은 게임에서
    k = NEW(); T = (1, 1, 1); tube(k, [(0, .02, 0), (0, -.34, 0)], lambda u: .05, lambda u: IRON, OWN, 7); spin(k, [(0, -.28, dim(T, .9), TINT), (.30, -.34, T, TINT), (.50, -.48, T, TINT), (.52, -.54, dim(T, .8), TINT), (0, -.56, dim(T, .6), TINT)], 20); [tube(k, [(sn(a) * .40, -.54, cs(a) * .40), (sn(a) * .42, -.86, cs(a) * .42)], lambda u: .03, lambda u: WHITE, OWN, 6) for a in (i * pi / 3 for i in range(6))]
    spin(k, [(.46, -.84, WHITE, OWN), (.49, -.88, WHITE, OWN), (.48, -1.0, T, TINT), (.36, -1.22, dim(T, .85), TINT), (0, -1.28, dim(T, .7), TINT)], 20); k.done('cabin')

# ================ 도시 바깥 ================
if want('hill'):                                 # 둥근 언덕 하나와 나무 몇 그루. 반지름 1
    k = NEW(); rows = []; G1, G2, G3 = lin('#8edb58'), lin('#58b64a'), lin('#c2ee7a')
    for i in range(12): a = i / 11 * pi / 2; rows.append([k.add((sn(q) * sn(a) * w, cs(a) * .62 * w, cs(q) * sn(a) * w), mix(G2, mix(G1, G3, smooth(cs(a) * 1.6 - .7)), smooth(cs(a) * 2)), OWN) for q in (j / 36 * 2 * pi for j in range(36)) for w in [1 + .05 * sn(q * 3 + 1) * sn(a) + .03 * sn(q * 5) * sn(a)]])
    k.out = lambda p: p + V((0, .2, 0)); k.grid(rows, True); rr = random.Random(5)
    for i in range(16): q = rr.uniform(0, 6.28); a = rr.uniform(.35, 1.15); x, y, z = sn(q) * sn(a), cs(a) * .62, cs(q) * sn(a); s = rr.uniform(.032, .055); tube(k, [(x, y - .02, z), (x, y + s * 1.1, z)], lambda u: s * .22, lambda u: WAL, OWN, 6); lump(k, (x, y + s * 2.0, z), (s, s * 1.25, s), lambda p, a, b, c: mix(LEAF2, LEAF, smooth(.5 + .6 * b)), power=2, seg=9, rings=6, bump=.1)
    k.done('hill')
if want('cloud'):
    k = NEW(); [lump(k, c, h, lambda p, a, b, cc: mix(lin('#cfe6fb'), WHITE, smooth(.55 + .7 * b)), power=2, seg=18, rings=11, bump=.05) for c, h in (((0, .1, 0), (1.0, .55, .6)), ((-.95, -.05, .1), (.7, .40, .5)), ((.95, -.05, .05), (.72, .42, .5)), ((.35, .45, 0), (.62, .50, .5)), ((-.40, .34, .05), (.55, .42, .45)), ((1.55, -.16, 0), (.42, .25, .35)), ((-1.5, -.18, 0), (.42, .24, .34)))]; k.done('cloud')
if want('balloon'):                              # 열기구. 색은 게임에서
    k = NEW(); T = (1, 1, 1); rows = []; N = 48
    for i in range(16): a = i / 15 * 2.55; rows.append([k.add((sn(q) * r, cs(a) * 1.25, cs(q) * r), T if (j // 4) % 2 else WHITE, TINT if (j // 4) % 2 else OWN) for j in range(N) for q in [j / N * 2 * pi] for r in [sn(a) * 1.12 * (1 - .22 * max(0, a - 1.6) ** 1.5) * (1 + .03 * cs(q * 12))]])
    k.out = lambda p: p; k.grid(rows, True); [tube(k, [(sn(a) * .42, -1.02, cs(a) * .42), (sn(a) * .26, -1.62, cs(a) * .26)], lambda u: .016, lambda u: WAL2, OWN, 5) for a in (pi / 4 + i * pi / 2 for i in range(4))]; rbox(k, (0, -1.82, 0), (.28, .20, .28), .06, lambda p, *a: mix(WAL, WAL3, .5 + .5 * sn(p.y * 40))); rbox(k, (0, -1.62, 0), (.31, .035, .31), .03, WAL); k.done('balloon')
if want('fence'):                                # 도시 둘레의 하얀 울타리 한 칸. 너비 1.5
    k = NEW(); [plate(k, [(-.13, 0), (.13, 0), (.13, .74), (0, .92), (-.13, .74)], -.045, .045, lambda x, y, z: mix(lin('#d6cdb8'), WHITE, smooth(y * 2)), bev=.03, at=lambda x, y, z, c=c: (x + c, y, z)) for c in (-.56, -.19, .19, .56)]; [rbox(k, (0, y, -.07), (.76, .055, .035), .02, WHITE, b=2) for y in (.26, .56)]; bake(k, .4, .6, 16); k.done('fence')
if want('hedge'):                                # 울타리 밖 둥근 덤불과 꽃. 너비 2.6
    k = NEW(); rr = random.Random(8); L = [(-.95, .38, 0, .52), (-.25, .46, .10, .60), (.50, .42, -.05, .56), (1.08, .32, .08, .44)]; [lump(k, (x, y, z), (r, r * .92, r * .85), lambda p, a, b, c: mix(LEAF2, mix(LEAF, LEAF3, .4 * smooth(b)), smooth(.45 + .5 * b + .25 * n3(p.x * 7, p.y * 7, p.z * 7))), power=2.1, bump=.12, seg=16, rings=10) for x, y, z, r in L]
    for i in range(13): x, y, z, r = L[i % 4]; q = rr.uniform(-1.4, 1.4); a = rr.uniform(.2, 1.2); d = V((sn(q) * sn(a), cs(a), cs(q) * sn(a))); orb(k, V((x, y, z)) + d * r * .97, .085, (WHITE, YEL, ORG, WHITE, LILAC)[i % 5], seg=7)
    bake(k, .5, .5, 18); k.done('hedge')
if want('maw'):                                  # 크게 벌린 입. 말랑이 몸 겉면에 붙는다: x, y 는 입 가운데에서 잰 자리(반지름 1), z 는 두께
    k = NEW(); M1, M2, TG, TG2 = lin('#7a1626'), lin('#3d0712'), lin('#ff6f73'), lin('#e2484f'); k.out = lambda p: V((0, 0, 1)); N = 28; sh = lambda q: (sn(q) * (1 + .06 * abs(sn(q))), cs(q) * (.92 if cs(q) > 0 else .86) + (.10 * abs(sn(q)) ** 2 if cs(q) > 0 else 0)); rows = [[k.add((sh(q)[0] * r, sh(q)[1] * r, 0), mix(M2, M1, r ** 2), OWN) for q in (j / N * 2 * pi for j in range(N))] for r in (0, .3, .6, .85, 1)]; k.grid(rows, True)
    rows = [[k.add((x * (.62 - .10 * v), -.84 + .62 * v * (1 - .35 * x * x) + (.16 * x * x) * (1 - v), .02), mix(TG2, TG, smooth(v * 1.4 - .1 + (.0 if abs(x) > .1 else -.35 * (1 - v)))), OWN) for x in (i / 6 - 1 for i in range(13))] for v in (0, .35, .7, 1)]; k.grid(rows); k.done('maw')
if not only:
    HARD = 'cone mail bench stall truck house villa shop tower wheel fence car'.split()
    R = dict(apple=.55, daisy=.8, cake=.5, hydrant=.5, mail=.6, bench=.55, lamp=.6, tree=.34, stall=.5, car=.62, truck=.55, house=.42, villa=.42, shop=.42, fount=.6, tower=.36, wheel=.6, rim=.5, cabin=.7, hill=.8, cloud=.7, balloon=.7, fence=.7, hedge=.34)
    for n, r in R.items(): finish(n, r, n in HARD)
else:
    for o in list(bpy.data.objects): finish(o.name, 1, o.name not in ('apple', 'tree'))
print('줄인 뒤:', ' '.join(f'{o.name} {sum(len(p.vertices) - 2 for p in o.data.polygons)}' for o in bpy.data.objects)); save(out); pack(out)
