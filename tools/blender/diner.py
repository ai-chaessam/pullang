# 말랑 분식집 대소동의 모형: 떡볶이 판, 김밥 말이 상, 튀김솥, 재료 상자, 손님 자리, 재료와 음식, 도깨비 시장의 손님들, 등불과 가게들을 빚어 GLB로 내보낸다.
# python tools/blender/diner.py public/models/diner.glb [모양 이름…]     크기는 게임의 core/cook.js 와 맞춘다. 앞은 +z, 위는 +y
import sys
from shapes import *
out = sys.argv[1]; only = sys.argv[2:]; random.seed(11); bpy.ops.wm.read_factory_settings(use_empty=True)
CREAM, CREAM2, WHITE, INK, STEEL, STEEL2, STEEL3 = map(lin, ('#fff0d0', '#ecd2a2', '#ffffff', '#22222e', '#cfd6d8', '#949da2', '#646e76'))
TEAL, TEAL2, TEAL3, BRASS, BRASS2, BRASS3, WOOD, WOOD2, WOOD3 = map(lin, ('#1f9c94', '#126b6b', '#54c9b8', '#ffc53a', '#d98e14', '#ffe69a', '#c98248', '#8a4f28', '#eab87c'))
RED, RED2, ORG, ORG2, YEL, YEL2, LEAF, LEAF2, LEAF3, RICE, RICE2, GIM, GIM2 = map(lin, ('#e8361f', '#a8190f', '#ff8a24', '#dd5f0c', '#ffd23a', '#f0a51c', '#4fb93c', '#2a7f34', '#b4e86a', '#fffaf0', '#e6dcc8', '#1c3a30', '#0f211d'))
FRY, FRY2, FRY3, SHR, SHR2, EGG, YOLK, LIT, LIT2, NAVY, NAVY2, PAPER = map(lin, ('#f7b340', '#d98420', '#ffd98a', '#ff9d6e', '#f2643c', '#fffdf6', '#ffb91a', '#fff0b0', '#ffb74a', '#2c3f78', '#1c2850', '#fff6df'))
want = lambda *n: not only or any(x in only for x in n)
NEW = lambda: Clay(lambda p: p); circ = lambda r, y, n=40, o=(0, 0): [(o[0] + sn(q) * r, y, o[1] + cs(q) * r) for q in (j / n * 2 * pi for j in range(n + 1))]
grad = lambda c1, c2, y0, y1: (lambda p, *a: mix(c2, c1, smooth((p.y - y0) / (y1 - y0))))
def ringt(k, r, y, t, c, o=(0, 0), n=40, m=OWN, sec=8): tube(k, circ(r, y, n, o), lambda u: t, lambda u: c, m, sec, ref=(0, 1, 0))
def orb(k, c, r, col, m=OWN, seg=14, rings=0): k.out = lambda p: p - V(c); k.ball(c, (r, r, r) if not hasattr(r, '__len__') else r, col, m, seg, rings or max(6, seg * 2 // 3))
def knob(k, c, r, d=(0, 0, 1)):
    d = V(d).normalized(); X = d.cross(V((0, 1, 0))); X = (X if X.length > .1 else V((1, 0, 0))).normalized(); spin(k, [(0, 0, BRASS2, OWN), (r * 1.15, 0, BRASS2, OWN), (r * 1.15, r * .35, BRASS, OWN), (r * .8, r * .5, BRASS, OWN), (r * .72, r * 1.0, BRASS, OWN), (r * .5, r * 1.15, BRASS3, OWN), (0, r * 1.18, BRASS3, OWN)], 14, c, ax=(X, d, X.cross(d)))
def cabinet(k, c, h, doors=2, face=(0, 0, 1), top=WOOD, body=TEAL):           # 청록 서랍장과 나무 상판
    x, y, z = c; rbox(k, (x, y, z), h, .10, lambda p, a, b, cc: mix(dim(body, .72), body, smooth(b * .5 + .6)), cut=2); rbox(k, (x, y - h[1] + .06, z), (h[0] + .04, .09, h[2] + .04), .04, TEAL2)
    rbox(k, (x, y + h[1] + .09, z), (h[0] + .10, .11, h[2] + .10), .07, lambda p, a, b, cc: mix(WOOD, WOOD3, .35 + .3 * sn(p.z * 7 + 2 * sn(p.x * 2)) * sn(p.x * 3)) if top is WOOD else top)
    fx, _, fz = face; W = h[2] if fx else h[0]; D = (h[0] if fx else h[2]) + .015
    for i in range(doors):
        a = -W + (i + .5) * 2 * W / doors; w = W / doors - .10; q = (x + fx * D + (0 if fx else a), y - .02, z + fz * D + (a if fx else 0)); rbox(k, q, (.03 if fx else w, h[1] - .20, w if fx else .03), .03, mix(body, TEAL3, .35)); knob(k, (q[0] + fx * .03, q[1] + h[1] * .35, q[2] + fz * .03), .07, face)

ONE = (1, 1, 1)
def rod(k, L, r, c1, c2, sec=14, c=(0, 0, 0), yaw=0, pitch=0):          # 양 끝이 둥근 떡
    X = V((cs(yaw) * cs(pitch), sn(pitch), -sn(yaw) * cs(pitch))); Y = X.cross(V((0, 1, 0))).normalized(); j = len(k.v); q = [(sn(pi / 2 * i / 4), cs(pi / 2 * i / 4)) for i in range(4)]; e = r * .55
    P = [(a * (r - e) + (r - e) * .0 + (e * a if a else 0), -L + e * (1 - (1 - (1 - b)))) for a, b in q]; P = [(0, -L)] + [(r - e + e * sn(t), -L + e - e * cs(t)) for t in (0, pi / 6, pi / 3, pi / 2)] + [(r, 0)] + [(r - e + e * sn(t), L - e + e * cs(t)) for t in (pi / 2, pi / 3, pi / 6, 0)] + [(0, L)]
    spin(k, [(a, b, c1, OWN) for a, b in P], sec, c, ax=(Y, X, X.cross(Y)))
    for i in range(j, len(k.v)): k.c[i] = mix(c2, c1, smooth((k.v[i].y - c[1]) / r * .5 + .5))
# ================ 떡볶이 판 (가운데, 반지름 1.65) ================
if want('stove'):
    k = NEW(); spin(k, [(0, .02, TEAL2, OWN), (1.60, .02, TEAL2, OWN), (1.66, .06, TEAL2, OWN), (1.66, .16, TEAL2, OWN), (1.56, .20, dim(TEAL, .8), OWN), (1.54, .50, TEAL, OWN), (1.56, .60, TEAL3, OWN), (1.50, .66, TEAL3, OWN), (1.30, .66, dim(TEAL2, .7), OWN), (0, .60, dim(TEAL2, .4), OWN)], 56)
    for i in range(8): a = i / 8 * 2 * pi + pi / 8; knob(k, (sn(a) * 1.55, .36, cs(a) * 1.55), .10, (sn(a), 0, cs(a)))
    ringt(k, 1.55, .205, .025, BRASS, n=48, sec=6)
    for i in range(6): a = i / 6 * 2 * pi; rbox(k, (sn(a) * 1.2, .72, cs(a) * 1.2), (.09, .09, .34), .04, STEEL3, yaw=a)
    bake(k, .7, .5, 22, floor=0); k.done('stove')
    # 판. 안쪽 바닥은 비워 두고 국물은 게임에서 그린다
    k = NEW(); spin(k, [(0, .80, STEEL3, OWN), (1.10, .80, STEEL3, OWN), (1.36, .86, STEEL2, OWN), (1.56, 1.02, STEEL2, OWN), (1.66, 1.20, STEEL, OWN), (1.72, 1.24, STEEL, OWN), (1.72, 1.28, WHITE, OWN), (1.64, 1.29, WHITE, OWN), (1.58, 1.24, STEEL, OWN), (1.50, 1.08, STEEL2, OWN), (1.34, .94, dim(RED2, .8), OWN), (0, .90, dim(RED2, .8), OWN)], 64)
    for s in (-1, 1): tube(k, curve([(s * 1.62, 1.14, -.36), (s * 1.90, 1.20, -.34), (s * 2.04, 1.22, 0), (s * 1.90, 1.20, .34), (s * 1.62, 1.14, .36)], 18), lambda u: .075, lambda u: mix(STEEL2, WHITE, .5 + .5 * sn(u * pi)), OWN, 10); [orb(k, (s * 1.63, 1.14, z), (.06, .10, .12), STEEL2, seg=10) for z in (-.36, .36)]
    bake(k, .6, .6, 20); k.done('pan')
# ---------------- 판 속 건더기 ----------------
if want('tteok'):
    k = NEW(); rod(k, .36, .115, WHITE, dim(WHITE, .72)); k.u = [TINT] * len(k.u); k.done('redrod')                # 빨갛게 익은 떡
    k = NEW()
    for y, z, a in ((.13, -.14, .05), (.13, .14, -.08), (.36, 0, .12)): rod(k, .42, .135, WHITE, RICE2, c=(0, y, z), yaw=a)
    bake(k, .3, .7, 16); k.done('tteok')                                                              # 하얀 가래떡 (재료)
    k = NEW(); spin(k, [(.11, 0, LEAF, OWN), (.13, .02, LEAF, OWN), (.13, .07, LEAF3, OWN), (.11, .09, LEAF3, OWN), (.06, .09, LEAF3, OWN), (.055, .05, LEAF2, OWN), (.06, 0, LEAF2, OWN), (.11, 0, LEAF, OWN)], 14); k.done('ring')            # 송송 썬 파
    k = NEW(); lump(k, (0, .07, 0), (.24, .10, .18), EGG, power=2.2, seg=18, rings=8); spin(k, [(.125, .155, YOLK, OWN), (.115, .185, YOLK, OWN), (.06, .20, mix(YOLK, YEL, .5), OWN), (0, .205, mix(YOLK, YEL, .5), OWN)], 16, up=1); k.done('egg')
    # 어묵 세모
    k = NEW(); plate(k, [(-.20, -.12), (.20, -.12), (0, .20)], -.03, .03, lambda x, y, z: mix(FRY, FRY3, .5 + .5 * sn(x * 30) * sn(y * 26)), bev=.02, at=lambda x, y, z: (x, z + .03, -y)); k.done('eomuk')
if want('leek'):                                    # 파 한 단
    k = NEW()
    for i, (x, z, t) in enumerate(((-.09, .04, -.10), (.08, .05, .08), (0, -.07, .02))):
        P = curve([(-.42, .10 + .02 * i, z), (-.1, .11, z * 1.1), (.14, .13, z * 1.4)], 8); tube(k, P, lambda u: .055 + .02 * (1 - u), lambda u: mix(WHITE, LEAF3, smooth((u - .35) * 2)), OWN, 9)
        for j in range(3): leaf(k, (.12, .13, z * 1.4), (.9, .12 + .16 * (j - 1) + .1 * i, .34 * (j - 1)), .46, .055, lambda u, s: mix(LEAF, LEAF2, smooth(u * 1.1)), n=5, bendy=.3, cup=.5)
    ringt(k, .15, 0, .025, YEL2, n=16); j = len(k.v) - 17 * 8; k.v[j:] = [V((-.02 + p.y, .11 + p.x * .75, p.z)) for p in k.v[j:]]; bake(k, .3, .6, 16); k.done('leek')
if want('bap'): k = NEW(); lump(k, (0, .03, 0), (.40, .045, .30), lambda p, x, y, z: mix(RICE2, WHITE, .5 + .5 * n3(p.x * 40, 0, p.z * 40)), power=3, bump=.05, seg=26, rings=7); k.done('bap')
if want('gim'):                                     # 김 석 장
    k = NEW()
    for i in range(4): a = (.12, -.08, .05, -.02)[i]; k.out = lambda p: V((0, 1, 0)); rbox(k, (0, .03 + i * .045, 0), (.36, .018, .30), .016, lambda p, x, y, z: mix(GIM2, GIM, .4 + .6 * (sn(p.x * 41) * sn(p.z * 37) > .1)), yaw=a, b=1)
    k.done('gim')
if want('rice'):                                    # 밥 한 덩이
    k = NEW(); spin(k, [(0, .02, TEAL2, OWN), (.17, .0, TEAL2, OWN), (.18, .04, TEAL, OWN), (.32, .13, TEAL, OWN), (.40, .28, TEAL3, OWN), (.41, .31, WHITE, OWN), (.37, .31, WHITE, OWN), (.30, .24, CREAM, OWN), (0, .22, CREAM, OWN)], 28); lump(k, (0, .30, 0), (.35, .24, .35), lambda p, x, y, z: mix(RICE2, WHITE, .5 + .5 * y), power=2.1, bump=.04, seg=22, rings=11); random.seed(3)
    for i in range(54): a, b = random.uniform(0, 6.28), random.uniform(.05, 1.40); d = V((sn(a) * sn(b) * .345, cs(b) * .235, cs(a) * sn(b) * .345)); lump(k, V((0, .30, 0)) + d, (.050, .026, .028), mix(RICE2, WHITE, random.uniform(.5, 1)), power=2, seg=6, rings=4, yaw=random.uniform(0, 3))
    bake(k, .2, .72, 14); k.done('rice')
def shrimp(k, c, s, body, body2, tail, bump=0, yaw=0, fried=False):
    c = V(c); P = curve([(-.30, -.02, 0), (-.22, .11, 0), (-.02, .16, 0), (.16, .09, 0), (.24, -.05, 0)], 16); j = len(k.v); tube(k, P, lambda u: (.105 if not fried else .13) * (.35 + .65 * sn(pi * min(1, .22 + .78 * u) ** .8)) * (1 + (bump * abs(sn(u * 34)) if fried else .06 * sn(u * 50))), lambda u, q: mix(body2, body, (int(u * 16 + .5) % 2) if not fried else .5 + .5 * sn(u * 31 + q * 3)), OWN, 11)
    if fried:
        for i in range(26): u = random.uniform(.08, .96); a = random.uniform(0, 6.28); p = P[int(u * 16)]; orb(k, p + V((0, cs(a), sn(a))) * .115, random.uniform(.03, .055), mix(FRY2, FRY3, random.uniform(.2, 1)), seg=6, rings=4)
    for a in (-.5, .5): leaf(k, (-.29, -.01, 0), (-.8, -.2, a), .20, .07, lambda u, s: mix(tail, SHR2, u), n=4, bendy=-.3)
    k.v[j:] = [c + V((p.x * cs(yaw) + p.z * sn(yaw), p.y, p.z * cs(yaw) - p.x * sn(yaw))) * s for p in k.v[j:]]
if want('shrimp'): k = NEW(); random.seed(5); shrimp(k, (0, .18, .08), 1.25, SHR, SHR2, ORG); shrimp(k, (.02, .16, -.16), 1.1, SHR, SHR2, ORG, yaw=.5); bake(k, .25, .7, 14); k.done('shrimp')
# ================ 음식 (접시에 담긴) ================
def dish(k, r=.52, rim=TEAL3): spin(k, [(0, .02, WHITE, OWN), (r * .55, .02, WHITE, OWN), (r * .60, .05, WHITE, OWN), (r * .96, .13, WHITE, OWN), (r, .16, rim, OWN), (r * .97, .175, rim, OWN), (r * .90, .15, WHITE, OWN), (r * .60, .085, CREAM, OWN), (0, .08, CREAM, OWN)], 32)
def move(k, j, c, yaw=0, s=1, pitch=0): k.v[j:] = [V((c[0] + (p.x * cs(yaw) + p.z * sn(yaw)) * s, c[1] + p.y * s, c[2] + (p.z * cs(yaw) - p.x * sn(yaw)) * s)) for p in k.v[j:]]
if want('topokki'):
    k = NEW(); dish(k); spin(k, [(.40, .13, RED2, OWN), (.36, .16, RED, OWN), (.2, .19, RED, OWN), (0, .19, RED, OWN)], 24, up=1); random.seed(4)
    for a, y, x, z in ((.3, .24, -.12, .10), (1.4, .24, .16, .02), (2.3, .25, -.04, -.17), (.9, .36, .0, .02), (2.8, .35, .10, .14)): rod(k, .24, .088, mix(mix(RED, ORG2, .4), ORG, .6), mix(RED, ORG2, .25), 12, (x, y, z), a)
    j = len(k.v); lump(k, (0, .05, 0), (.15, .075, .12), EGG, power=2.2, seg=14, rings=7); spin(k, [(.08, .115, YOLK, OWN), (.04, .14, YOLK, OWN), (0, .143, YOLK, OWN)], 12, up=1); move(k, j, (-.17, .30, -.10), .4)
    for x, y, z in ((.12, .46, .0), (-.02, .45, .12), (.2, .32, .22), (-.22, .30, .18)): ringt(k, .045, y, .022, LEAF3, (x, z), 10, sec=5)
    bake(k, .25, .62, 18); k.done('topokki')
def slice_(k, c, yaw, r=.17, d=.075):             # 김밥 한 조각. 앞을 본다
    j = len(k.v); ax = (V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0)))
    spin(k, [(0, -d, GIM, OWN), (r * .97, -d, GIM2, OWN), (r * 1.03, -d * .8, GIM, OWN), (r * 1.03, d * .8, GIM, OWN), (r * .95, d, GIM2, OWN), (r * .88, d * 1.02, WHITE, OWN), (0, d * 1.05, WHITE, OWN)], 18, ax=ax)
    for i, col in enumerate((YEL, ORG, LEAF, mix(RED, SHR, .5), YEL2)): a = i / 5 * 2 * pi; spin(k, [(r * .24, d * 1.0, col, OWN), (r * .24, d * 1.25, col, OWN), (r * .12, d * 1.4, mix(col, WHITE, .2), OWN), (0, d * 1.4, mix(col, WHITE, .2), OWN)], 8, (cs(a) * r * .42, sn(a) * r * .42, 0), ax=ax)
    move(k, j, c, yaw)
if want('kimbap'):
    k = NEW(); dish(k)
    for i in range(4): slice_(k, (-.27 + .18 * i, .30, .02 + .02 * i), .55)
    for i in range(2): slice_(k, (-.10 + .19 * i, .28, .24), .35, .15)
    bake(k, .25, .62, 18); k.done('kimbap')
    k = NEW(); ax = (V((0, 0, 1)), V((1, 0, 0)), V((0, 1, 0))); r = .20; spin(k, [(0, -.72, WHITE, OWN), (r * .85, -.72, WHITE, OWN), (r, -.70, GIM, OWN), (r * 1.02, 0, GIM, OWN), (r, .70, GIM, OWN), (r * .85, .72, WHITE, OWN), (0, .72, WHITE, OWN)], 20, (0, .20, 0), ax=ax)
    for s in (-1, 1):
        for i, col in enumerate((YEL, ORG, LEAF, RED)): a = i / 4 * 2 * pi; orb(k, (s * .72, .20 + cs(a) * .085, sn(a) * .085), (.03, .05, .05), col, seg=7)
    k.done('roll')
if want('fried'):
    k = NEW(); dish(k); random.seed(6); shrimp(k, (-.12, .28, .12), 1.15, FRY, FRY2, ORG, .16, .3, True); shrimp(k, (.10, .30, -.12), 1.15, FRY, FRY3, ORG, .16, -.4, True)
    leaf(k, (.26, .16, .22), (.4, .8, .4), .26, .10, lambda u, s: mix(LEAF, LEAF3, u), n=5); bake(k, .22, .62, 16); k.done('fried')
    k = NEW(); random.seed(8); shrimp(k, (0, .1, 0), 1.3, FRY, FRY3, ORG, .16, 0, True); k.done('frying')
# ================ 옆 자리: 김밥 말이 상과 튀김솥 (여는 쪽이 +x) ================
if want('mat'):
    k = NEW(); cabinet(k, (0, .52, 0), (.70, .50, 1.75), 3, (1, 0, 0)); bake(k, .6, .55, 18, floor=0)
    for i in range(23): z = -.62 + i * 1.24 / 22; tube(k, [(-.50 + .1 * j, 1.265, z) for j in range(11)], lambda u: .030, (lambda cc: lambda u: cc)(mix(WOOD3, YEL, .25) if i % 2 else WOOD3), OWN, 6)
    for x in (-.32, .32): tube(k, [(x, 1.295, -.66 + .12 * j) for j in range(12)], lambda u: .012, lambda u: WHITE, OWN, 5)
    # 고명 통 셋
    for i, col in enumerate((YEL, ORG, LEAF)):
        z = -1.36 if i == 0 else 1.0 + (i - 1) * .52; rbox(k, (-.05, 1.30, z), (.40, .10, .22), .05, STEEL); j = len(k.v)
        for t in range(11): a = random.uniform(-.35, .35); x, zz = random.uniform(-.24, .24), random.uniform(-.10, .10); tube(k, [(x - .11 * cs(a), 1.42 + .012 * t % .05, z + zz - .11 * sn(a)), (x, 1.44, z + zz), (x + .11 * cs(a), 1.42, z + zz + .11 * sn(a))], lambda u: .028, (lambda cc: lambda u: cc)(mix(col, WHITE, .12)), OWN, 5)
    k.done('mat')
if want('fryer'):
    k = NEW(); cabinet(k, (0, .52, 0), (.70, .50, 1.75), 3, (1, 0, 0), top=STEEL); rows = [(0, 1.02, FRY2, OWN)]
    spin(k, [(.62, 1.22, STEEL2, OWN), (.70, 1.24, STEEL, OWN), (.72, 1.46, STEEL, OWN), (.76, 1.50, WHITE, OWN), (.72, 1.54, WHITE, OWN), (.66, 1.50, STEEL, OWN), (.62, 1.30, STEEL2, OWN), (0, 1.28, FRY2, OWN)], 36, (0, 0, -.25)); bake(k, .5, .55, 18, floor=0)
    for s in (-1, 1): tube(k, curve([(-.2, 1.42, -.25 + s * .72), (-.18, 1.46, -.25 + s * .88), (.18, 1.46, -.25 + s * .88), (.2, 1.42, -.25 + s * .72)], 10), lambda u: .04, lambda u: STEEL2, OWN, 8)
    # 건져 두는 망과 집게
    rbox(k, (0, 1.27, 1.18), (.46, .035, .42), .03, STEEL2)
    for i in range(7): tube(k, [(-.40 + .133 * i, 1.33, .82), (-.40 + .133 * i, 1.33, 1.54)], lambda u: .018, lambda u: BRASS, OWN, 5)
    for z in (.82, 1.54): tube(k, [(-.44, 1.33, z), (.44, 1.33, z)], lambda u: .026, lambda u: BRASS, OWN, 6)
    for a in (-.06, .06): tube(k, curve([(.30, 1.40, 1.44), (.05, 1.43, 1.2 + a), (-.25, 1.40, 1.02 + a * 2)], 8), lambda u: .026, lambda u: STEEL, OWN, 6)
    k.done('fryer')
    k = NEW(); N = 26            # 튀김 바구니 (가운데가 솥 가운데)
    for y, r in ((.0, .40), (.12, .50), (.24, .56)): ringt(k, r, y, .020 if y < .2 else .032, BRASS, n=28, sec=6)
    for i in range(14): a = i / 14 * 2 * pi; tube(k, [(sn(a) * .12, -.03, cs(a) * .12), (sn(a) * .38, -.01, cs(a) * .38), (sn(a) * .50, .12, cs(a) * .50), (sn(a) * .56, .24, cs(a) * .56)], lambda u: .014, lambda u: BRASS2, OWN, 5)
    tube(k, curve([(.54, .24, 0), (.80, .36, 0), (1.12, .42, 0)], 8), lambda u: .035 if u < .5 else .06, lambda u: BRASS if u < .5 else WOOD2, OWN, 8); k.done('basket')
# ================ 재료 상자 ================
if want('crate'):
    k = NEW(); W, H, D = 1.02, .36, .52
    for s in (-1, 1):
        for i in range(2): c = mix(WOOD, WOOD3, .25 + .35 * i); rbox(k, (0, .20 + i * .30, s * D), (W, .135, .05), .035, c); rbox(k, (s * W, .20 + i * .30, 0), (.05, .135, D), .035, c)
    rbox(k, (0, .06, 0), (W, .05, D), .03, WOOD2)
    for x in (-1, 1):
        for z in (-1, 1): rbox(k, (x * W, .36, z * D), (.085, .36, .085), .04, WOOD)
    for x in (-W, W):
        for y in (.20, .50): orb(k, (x, y, D + .09), .032, BRASS, seg=7)
    rbox(k, (0, .34, .40 * 0), (W - .06, .02, D - .06), .015, dim(WOOD2, .55)); bake(k, .5, .5, 20, floor=0); k.done('crate')
# ================ 손님 자리 ================
if want('counter'):
    k = NEW(); W = 6.05; rbox(k, (0, .50, 0), (W, .48, .34), .06, lambda p, x, y, z: mix(dim(WOOD2, .8), WOOD, smooth(.5 + .4 * y) * (.72 + .28 * (sn(p.x * 7.4) > -.93))), cut=2)
    rbox(k, (0, 1.05, -.04), (W + .12, .085, .56), .06, lambda p, x, y, z: mix(WOOD, WOOD3, .5 + .32 * sn(p.z * 11 + 1.6 * sn(p.x * 1.3)))); rbox(k, (0, .09, .02), (W + .02, .09, .38), .04, WOOD2)
    for i in range(3): rbox(k, ((i - 1) * 4, 1.15, -.04), (.62, .022, .40), .02, (TEAL3, YEL, TEAL3)[i])
    for x in (-2, 2): spin(k, [(0, 1.14, WOOD2, OWN), (.15, 1.14, WOOD2, OWN), (.17, 1.38, WOOD, OWN), (.13, 1.38, WOOD2, OWN), (0, 1.30, WOOD2, OWN)], 12, (x, 0, -.08)); [tube(k, [(x + a * .5, 1.32, -.08 + b * .5), (x + a, 1.66, -.08 + b)], lambda u: .018, lambda u: WOOD3, OWN, 5) for a, b in ((-.08, .05), (.06, .07), (.02, -.08), (.09, -.03))]
    bake(k, .5, .5, 18, floor=0); k.done('counter')
# ================ 양옆 차양과 기둥 (가운데 줄이 x = 0) ================
if want('awn'):
    k = NEW(); Z = 5.6; Y = 3.7
    for z in (-Z + .1, 0, Z - .1): spin(k, [(0, 0, WOOD2, OWN), (.17, 0, WOOD2, OWN), (.17, .16, WOOD2, OWN), (.10, .22, WOOD, OWN), (.095, Y - .1, WOOD, OWN), (0, Y, WOOD, OWN)], 12, (0, 0, z))
    bake(k, .6, .6, 14, floor=0); tube(k, [(0, Y, -Z - .1), (0, Y, 0), (0, Y, Z + .1)], lambda u: .10, lambda u: WOOD, OWN, 10); n = 14
    for s in (-1, 1):
        rows = []; k.out = lambda p, s=s: V((s * .5, 1, 0)); f0 = len(k.f)
        for i in range(9):
            u = min(1, i / 6); row = []
            for j in range(n * 6 + 1): z = -Z - .1 + (2 * Z + .2) * j / (n * 6); sc = abs(sn(pi * (j % 6) / 6)); drop = {7: .13 + .11 * sc, 8: .15 + .13 * sc}.get(i, 0); row.append(k.add((s * (1.28 * u + (.03 if i > 6 else 0)), Y + .06 - .70 * u ** 1.4 - drop - (.03 * sn(pi * u) * sc), z), ONE if min(n - 1, j // 6) % 2 else CREAM, TINT if min(n - 1, j // 6) % 2 else OWN))
            rows.append(row)
        k.grid(rows); k.f += [f[::-1] for f in k.f[f0:]]
    k.done('awn')
if want('lantern'):                                 # 한지 등불. 매다는 곳이 (0, 0, 0)
    k = NEW(); ringt(k, .05, -.05, .018, BRASS, n=10, sec=5); spin(k, [(0, -.10, WOOD2, OWN), (.16, -.10, WOOD2, OWN), (.18, -.16, WOOD2, OWN), (.18, -.18, LIT2, TGLOW), (.32, -.28, LIT, TGLOW), (.38, -.45, LIT, TGLOW), (.32, -.62, LIT, TGLOW), (.18, -.72, LIT2, TGLOW), (.18, -.74, WOOD2, OWN), (.15, -.80, WOOD2, OWN), (0, -.80, WOOD2, OWN)], 20)
    for y, r in ((-.28, .325), (-.45, .385), (-.62, .325)): ringt(k, r, y, .012, mix(LIT2, WOOD, .4), n=20, sec=4)
    for i in range(5): a = i * 1.26; tube(k, [(sn(a) * .03, -.80, cs(a) * .03), (sn(a) * .05, -1.04, cs(a) * .05)], lambda u: .016, lambda u: RED, OWN, 4)
    k.done('lantern')
if want('pot'):                                     # 흰 꽃 화분
    k = NEW(); spin(k, [(0, 0, ORG2, OWN), (.30, 0, ORG2, OWN), (.40, .44, ORG, OWN), (.46, .46, ORG, OWN), (.46, .58, ORG, OWN), (.38, .58, ORG2, OWN), (0, .54, WOOD2, OWN)], 20); random.seed(9)
    for i in range(26): a = random.uniform(0, 6.28); b = random.uniform(.2, 1); leaf(k, (sn(a) * .12, .56, cs(a) * .12), (sn(a) * b, .5 + random.uniform(.2, .7), cs(a) * b), random.uniform(.5, .8), .16, lambda u, s: mix(LEAF2, LEAF, u + .2 * abs(s)), n=5)
    for i in range(6): a = i * 1.05 + .3; c = V((sn(a) * .34, 1.02 + .14 * (i % 3), cs(a) * .34)); [orb(k, c + V((sn(q) * .10, 0, cs(q) * .10)), (.075, .035, .075), WHITE, seg=7) for q in (j * 1.257 for j in range(5))]; orb(k, c + V((0, .03, 0)), .055, YEL, seg=7)
    bake(k, .5, .5, 14, floor=0); k.done('pot')
# ================ 냥과 요리사 모자 ================
if want('coin'):
    k = NEW(); ax = (V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0))); r = .30
    n = 32; sq = lambda q: .085 / max(abs(sn(q)), abs(cs(q))); rows = []
    for rr, z, c in ((1, -.0, BRASS2), (1, .05, BRASS), (.92, .065, BRASS3), (.84, .045, BRASS), (-1, .045, BRASS), (-1.25, .065, BRASS3), (-1.25, .0, BRASS2)): rows.append([k.add((sn(q) * (rr * r if rr > 0 else sq(q) * -rr), cs(q) * (rr * r if rr > 0 else sq(q) * -rr), z), c, OWN) for q in (j / n * 2 * pi for j in range(n))])
    k.out = lambda p: V((0, 0, 1)) if p.z > .02 else p; k.grid(rows[:5][::-1] if 0 else rows, True); f = k.f[:]; b = len(k.v); 
    for p, c, u in zip(k.v[:b], k.c[:b], k.u[:b]): k.v.append(V((p.x, p.y, -p.z))); k.c.append(c); k.u.append(u)
    k.f += [[i + b for i in g][::-1] for g in f]; k.done('coin')
if want('hat'):                                     # 바닥이 (0, 0, 0)
    k = NEW(); spin(k, [(.31, 0, dim(ONE, .82), TINT), (.33, .02, dim(ONE, .9), TINT), (.33, .26, ONE, TINT), (.30, .30, ONE, TINT)], 24)
    k.out = lambda p: p - V((0, .44, 0)); rows = []
    for i in range(12):
        a = pi * (.02 + i / 11 * .80); rows.append([k.add((sn(q) * sn(a) * .46 * w, .42 + cs(a) * .24 * (1 + .10 * cs(6 * q) * sn(a)), cs(q) * sn(a) * .46 * w), dim(ONE, 1 - .16 * max(0, -cs(6 * q)) * sn(a)), TINT) for q in (j / 36 * 2 * pi for j in range(36)) for w in [1 + .13 * cs(6 * q) * sn(a) ** 1.5]])
    k.grid(rows, True); bake(k, .3, .72, 16); k.done('hat')
# ================ 뒤편의 시장: 기와지붕 가게, 가로등, 언덕 ================
def giwa(k, W, y0, H, D, c1, c2, rows=7, cols=11, z=0):    # 처마 끝이 들린 기와지붕
    lift = lambda x: .42 * (abs(x) / W) ** 3
    for s in (-1, 1):
        rs = []; k.out = lambda p, s=s: V((0, 1, s * .6))
        for r in range(rows + 1):
            u = r / rows; rs.append([k.add((x * (1 - .14 * u), y0 + H * (u ** 1.35) + lift(x) * (1 - u), z + s * D * (1 - u)), c2, OWN) for x in (-W + 2 * W * j / 24 for j in range(25))])
        k.grid(rs)
        for j in range(cols):
            x = -W * .97 + 2 * W * .97 * j / (cols - 1); tube(k, [(x * (1 - .14 * u), y0 + H * (u ** 1.35) + lift(x) * (1 - u) + .06, z + s * D * (1 - u) * 1.01) for u in (i / 8 for i in range(9))], lambda u: .13, lambda u: mix(c2, c1, .5 + .5 * sn(u * 40)), OWN, 7, ref=(1, 0, 0)); orb(k, (x, y0 + lift(x) + .05, z + s * D * 1.02), (.15, .15, .06), mix(c1, BRASS, .35), seg=9)
    tube(k, [(x * .86, y0 + H + .12 + lift(x) * .8, z) for x in (-W + 2 * W * j / 12 for j in range(13))], lambda u: .22, lambda u: c1, OWN, 10)
if want('shopA', 'shopB'):
    def shop(name, c1, c2, wall, cloth, seed):
        k = NEW(); random.seed(seed); W, D, H = 3.0, 1.5, 2.9; rbox(k, (0, .22, 0), (W + .25, .22, D + .3), .08, STEEL3); rbox(k, (0, .42 + H / 2, -.1), (W, H / 2, D - .1), .06, grad(wall, dim(wall, .7), .4, 3.2))
        for x in (-W, -W / 3, W / 3, W): spin(k, [(0, .4, WOOD2, OWN), (.17, .4, WOOD2, OWN), (.15, .42 + H, WOOD2, OWN), (0, .43 + H, WOOD2, OWN)], 10, (x, 0, D))
        rbox(k, (0, .42 + H - .10, D), (W + .15, .13, .13), .05, WOOD2)
        for i in range(3):      # 불 켜진 문살
            x = (i - 1) * 2 * W / 3; w = W / 3 - .22; k.out = lambda p: V((0, 0, 1)); k.grid([[k.add((x + a * w, .62 + b * 2.0, D - .14), mix(LIT2, LIT, .3 + .6 * b), GLOW) for a in (-1, 1)] for b in (0, .5, 1)])
            for a in range(5): tube(k, [(x - w + a * w / 2, .60, D - .10), (x - w + a * w / 2, 2.64, D - .10)], lambda u: .035, lambda u: WOOD, OWN, 5)
            for b in range(5): tube(k, [(x - w, .62 + b * .5, D - .10), (x + w, .62 + b * .5, D - .10)], lambda u: .035, lambda u: WOOD, OWN, 5)
        for i in range(7): x = -W + .43 + i * (2 * W - .86) / 6; c = cloth if i % 2 else CREAM; k.out = lambda p: V((0, 0, 1)); f0 = len(k.f); k.grid([[k.add((x + a * .40, .42 + H - .26 - b * (.62 + .10 * (1 - a * a)), D + .18 + .06 * sn(a * 2 + b)), dim(c, 1 - .2 * b), OWN) for a in (-1, -.5, 0, .5, 1)] for b in (0, .5, 1)]); k.f += [f[::-1] for f in k.f[f0:]]
        giwa(k, W + .9, .42 + H, 1.5, D + .95, c1, c2); bake(k, 1.0, .5, 14, floor=0); k.done(name)
    shop('shopA', NAVY, NAVY2, lin('#e9c99a'), TEAL, 3); shop('shopB', lin('#2c7a78'), lin('#174a50'), lin('#f0dcb4'), ORG, 5)
if want('post'):                                    # 등불 거는 기둥
    k = NEW(); spin(k, [(0, 0, STEEL3, OWN), (.30, 0, STEEL3, OWN), (.26, .22, STEEL3, OWN), (.10, .30, WOOD2, OWN), (.085, 4.3, WOOD2, OWN), (.13, 4.36, BRASS, OWN), (.05, 4.52, BRASS, OWN), (0, 4.54, BRASS, OWN)], 12)
    for s in (-1, 1): tube(k, curve([(0, 3.9, 0), (s * .45, 4.06, 0), (s * .82, 3.92, 0), (s * .86, 3.74, 0)], 10), lambda u: .045, lambda u: WOOD2, OWN, 6)
    k.done('post')
if want('pine'):
    k = NEW(); tube(k, curve([(0, 0, 0), (.16, 1.2, 0), (-.12, 2.3, .1), (.1, 3.2, 0)], 12), lambda u: .26 - .15 * u, lambda u: WOOD2, OWN, 9); random.seed(2)
    for c, r in (((.1, 3.5, 0), 1.15), ((-1.0, 2.6, .2), .85), ((.95, 2.45, -.1), .8)): lump(k, c, (r, r * .42, r), lambda p, x, y, z: mix(lin('#17504a'), lin('#3c9a6a'), smooth(.5 + .5 * y)), power=2.4, bump=.12, seg=18, rings=9)
    bake(k, .8, .5, 14, floor=0); k.done('pine')
if want('hill'): k = NEW(); lump(k, (0, 0, 0), (1, 1, 1), lambda p, x, y, z: mix(lin('#1f3a6e'), lin('#3f62a8'), smooth(y * 1.1)), power=2, bump=.05, seg=26, rings=14); k.done('hill')
exec(open(__file__.replace('diner.py', 'guests.py')).read())
if not only:
    HARD = 'mat fryer crate counter shopA shopB'.split()
    R = dict(stove=.5, pan=.5, topokki=.55, kimbap=.5, fried=.55, mat=.45, fryer=.5, basket=.6, crate=.6, counter=.6, pot=.5, rice=.36, tteok=.6, shrimp=.7, shopA=.42, shopB=.42, hat=.6, redrod=.7, leek=.7, lantern=.7, pine=.6, hill=.6, coin=.8, awn=.55, goblin=.40, rabbit=.5, fox=.42, king=.40)
    for n, r in R.items(): finish(n, r, n in HARD)
else:
    for o in list(bpy.data.objects): finish(o.name, 1, o.name in ('mat', 'fryer', 'crate', 'counter', 'shopA', 'shopB'))
print('줄인 뒤:', ' '.join(f'{o.name} {sum(len(p.vertices) - 2 for p in o.data.polygons)}' for o in bpy.data.objects)); save(out); pack(out)
