# 달나라 땅따먹기의 모형: 둥지 로켓, 빛나는 젤리 꽃, 큰 젤리 나무, 별 등불, 황금 별, 별똥별, 청소 로봇, 온실 돔, 안테나, 기지, 바위, 인공위성, 비행접시를 빚어 GLB로 내보낸다.
# python tools/blender/moon.py public/models/moon.glb [모양 이름…]     크기는 게임의 core/moon.js 와 맞춘다. 앞은 +z, 위는 +y
import sys
from shapes import *
out = sys.argv[1]; only = sys.argv[2:]; random.seed(7); bpy.ops.wm.read_factory_settings(use_empty=True)
WHITE, CREAM, CREAM2, STEEL, STEEL2, STEEL3, INK = map(lin, ('#ffffff', '#fff6e4', '#e3dccb', '#cdd6e2', '#8d9ab2', '#55617c', '#1b2138'))
ORG, ORG2, YEL, YEL2, YEL3, TEAL, TEAL2, NAVY, NAVY2, SKY, LIT, RED = map(lin, ('#ff8a2a', '#d9600f', '#ffcf33', '#f2a01a', '#fff0a0', '#23b8a8', '#13807c', '#2b3f86', '#18224f', '#8fe6ff', '#ffe9a0', '#f2453a'))
ROCK, ROCK2, ROCK3, LEAF, LEAF2 = map(lin, ('#a9a6bd', '#6f6c88', '#d6d3e2', '#48c78a', '#1f8a68'))
want = lambda *n: not only or any(x in only for x in n); NEW = lambda: Clay(lambda p: p)
grad = lambda c1, c2, y0, y1: (lambda p, *a: mix(c2, c1, smooth((p.y - y0) / (y1 - y0))))
def ringt(k, r, y, t, c, o=(0, 0), n=32, m=OWN, sec=8): tube(k, [(o[0] + sn(q) * r, y, o[1] + cs(q) * r) for q in (j / n * 2 * pi for j in range(n + 1))], lambda u: t, lambda u: c, m, sec, ref=(0, 1, 0))
def orb(k, c, r, col, m=OWN, seg=14, rings=0): k.out = lambda p: p - V(c); k.ball(c, (r, r, r) if not hasattr(r, '__len__') else r, col, m, seg, rings or max(6, seg * 2 // 3))
def eyes(k, y, z, w, r, tilt=0):                 # 까만 눈 둘과 반짝임, 볼
    for s in (-1, 1): orb(k, (s * w, y, z), (r, r * 1.25, r * .55), INK, OWN, 12); orb(k, (s * w + r * .32, y + r * .5, z + r * .42), r * .34, WHITE, GLOW, 8)
def star2(k, c, r0, r1, th, col, m, tip=5, ax=((1, 0, 0), (0, 1, 0), (0, 0, 1)), puff=.55):      # 통통한 별
    c = V(c); X, Y, Z = map(V, ax); n = tip * 2; rows = []; k.out = lambda p: p - c
    for t, w in ((0, 0), (.45, .82), (1, 1)): pass
    ring = lambda f, z: [k.add(c + X * (sn(i / n * 2 * pi) * (r0 if i % 2 == 0 else r1) * f) + Y * (cs(i / n * 2 * pi) * (r0 if i % 2 == 0 else r1) * f) + Z * z, col(f, z) if callable(col) else col, m) for i in range(n)]
    A = k.add(c + Z * th, col(0, th) if callable(col) else col, m); B = k.add(c - Z * th, col(0, -th) if callable(col) else col, m)
    k.grid([[A] * n, ring(.55, th * .86), ring(.92, th * .36), ring(1, 0), ring(.92, -th * .36), ring(.55, -th * .86), [B] * n], True)

# ================ 둥지 로켓: 몸은 주인의 색
if want('rocket'):
    k = NEW(); body = [(0, .30), (.34, .30), (.50, .52), (.585, .90), (.56, 1.28), (.43, 1.62), (.24, 1.88), (0, 2.02)]
    spin(k, [(r, y, mix(W, dim(W, .82), smooth((.9 - y) / .6)) if y < 1.45 else CREAM, TINT if y < 1.45 else OWN) for r, y in [(0, .30), (.34, .30), (.50, .52), (.585, .90), (.56, 1.28), (.505, 1.44)]], 26)
    k.out = lambda p: p - V((0, 1.2, 0)); spin(k, [(.505, 1.44, CREAM, OWN), (.43, 1.62, CREAM, OWN), (.27, 1.84, WHITE, OWN), (.10, 1.965, WHITE, OWN), (0, 1.99, WHITE, OWN)], 26)
    ringt(k, .515, 1.445, .035, YEL); ringt(k, .40, .37, .05, STEEL2); orb(k, (0, 2.03, 0), .075, YEL, GLOW, 10)
    spin(k, [(.30, .30, STEEL3, OWN), (.34, .10, STEEL2, OWN), (.30, .10, INK, OWN), (0, .22, INK, OWN)], 18)      # 분사구
    k.out = lambda p: p - V((0, 1.02, 0)); X, Y, Z = V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0)); spin(k, [(.27, .47, YEL2, OWN), (.285, .60, YEL, OWN), (.215, .635, YEL3, OWN), (.205, .58, NAVY, OWN), (0, .60, SKY, GLOW)], 22, (0, 1.02, 0), ax=(X, Y, Z))       # 창문
    for i in range(3):          # 날개
        a = i / 3 * 2 * pi + pi; X = V((sn(a), 0, cs(a))); S = V((cs(a), 0, -sn(a))); plate(k, [(.36, .52), (.60, .20), (.86, .02), (.90, .10), (.84, .46), (.66, .82), (.50, .96)], -.07, .07, lambda x, y, z: mix(ORG2, ORG, smooth(y * 1.6)), OWN, .035, at=lambda x, y, z, X=X, S=S: X * x + V((0, y, 0)) + S * z)
    bake(k, .5, .55, 20, floor=0); k.done('rocket')
# ================ 땅에 피는 젤리 꽃. 주인의 색으로 빛난다. 칸마다 하나라서 아주 가볍게 빚는다
if want('bulb'):        # 막대사탕 꽃
    k = NEW(); tube(k, curve([(0, 0, 0), (.05, .3, .02), (0, .62, 0)], 4), lambda u: .035, lambda u: mix(LEAF2, LEAF, u), OWN, 5); orb(k, (0, .74, 0), (.19, .18, .19), W, TGLOW, 9, 6); leaf(k, (0, .06, 0), (.8, .9, .2), .34, .08, lambda u, s: mix(LEAF2, LEAF, u), n=3); k.done('bulb')
if want('tulip'):       # 젤리 튤립
    k = NEW(); tube(k, [(0, 0, 0), (.02, .22, 0), (0, .40, 0)], lambda u: .035, lambda u: mix(LEAF2, LEAF, u), OWN, 5)
    spin(k, [(0, .36, dim(W, .62), TINT), (.13, .40, dim(W, .75), TINT), (.175, .54, W, TINT), (.15, .70, W, TGLOW)], 8, wob=lambda q, y: 1 + .16 * abs(sn(q * 2)) * (y > .6)); spin(k, [(.14, .69, W, TGLOW), (.09, .56, YEL3, GLOW), (0, .54, YEL3, GLOW)], 6, up=1); leaf(k, (0, .04, 0), (-.7, .9, .3), .36, .07, lambda u, s: mix(LEAF2, LEAF, u), n=3); k.done('tulip')
if want('crys'):        # 수정 덩이
    k = NEW()
    for x, z, h, r, t, a in ((0, 0, .62, .11, .05, 0), (.17, .06, .40, .085, .42, 1.3), (-.14, .10, .34, .08, .45, 4.4)):
        Y = V((sn(a) * sn(t), cs(t), cs(a) * sn(t))); X = Y.cross(V((0, 0, 1))).normalized(); spin(k, [(r * .8, -.05, dim(W, .55), TINT), (r, h * .62, W, TINT), (0, h, W, TGLOW)], 6, (x, 0, z), ax=(X, Y, X.cross(Y)))
    k.done('crys')
if want('cap'):         # 버섯 둘
    k = NEW()
    for x, z, h, r in ((0, 0, .34, .21), (.21, .12, .20, .13)):
        tube(k, [(x, 0, z), (x + .01, h * .5, z), (x, h, z)], lambda u, r=r: r * (.36 - .1 * u), lambda u: CREAM, OWN, 6); spin(k, [(0, h - .02, dim(W, .5), TINT), (r * .9, h - .02, dim(W, .6), TINT), (r, h + r * .16, W, TINT), (r * .72, h + r * .62, W, TINT), (0, h + r * .86, W, TGLOW)], 10, (x, 0, z))
    for a in (.4, 2.4, 4.4): orb(k, (sn(a) * .125, .34 + .135, cs(a) * .125), .036, WHITE, GLOW, 6, 4)
    k.done('cap')
if want('daisy'):       # 별 꽃
    k = NEW(); tube(k, [(0, 0, 0), (0, .15, 0)], lambda u: .03, lambda u: LEAF, OWN, 5)
    for i in range(6): a = i / 6 * 2 * pi; leaf(k, (sn(a) * .04, .16, cs(a) * .04), (sn(a), .34, cs(a)), .25, .085, lambda u, s: mix(dim(W, .8), W, u), TINT, n=3, bendy=.35)
    orb(k, (0, .19, 0), (.075, .055, .075), YEL3, GLOW, 7, 5); k.done('daisy')
if want('tree'):        # 땅이 깊어지면 자라는 큰 젤리 나무
    k = NEW(); tube(k, curve([(0, 0, 0), (.10, .5, .03), (-.05, 1.1, 0), (.02, 1.6, 0)], 8), lambda u: .15 - .08 * u, lambda u: mix(lin('#4a5fb0'), lin('#8fa8ee'), u), OWN, 8)
    for q, r, h in ((0, .1, 1.5), (2.1, .1, 1.3), (4.2, .1, 1.35)):
        d = V((sn(q), 0, cs(q))); tube(k, curve([V((0, h - .3, 0)), V((0, h, 0)) + d * .25, V((0, h + .22, 0)) + d * .52], 4), lambda u: .05 - .015 * u, lambda u: lin('#8fa8ee'), OWN, 6); orb(k, V((0, h + .38, 0)) + d * .60, .30, W, TINT, 12, 8); orb(k, V((0, h + .42, 0)) + d * .60, .12, WHITE, GLOW, 7, 5)
    orb(k, (0, 2.0, 0), .44, W, TINT, 14, 9)
    for i in range(7): a = i * 2.4; y = 1.75 + i * .09; r = .43 * math.sqrt(max(.05, 1 - ((y - 2.0) / .46) ** 2)); orb(k, (sn(a) * r, y, cs(a) * r), .055, WHITE, GLOW, 6, 4)
    bake(k, .4, .7, 12, floor=0); k.done('tree')
if want('bead'):        # 선 위에 놓이는 물방울
    k = NEW(); spin(k, [(0, 0, W, TGLOW), (.115, .06, W, TGLOW), (.135, .15, W, TGLOW), (.085, .27, W, TGLOW), (0, .40, WHITE, GLOW)], 8); k.done('bead')
# ================ 둘레를 두르는 별 등불
if want('lamp'):
    k = NEW(); spin(k, [(0, -.1, STEEL3, OWN), (.30, -.1, STEEL3, OWN), (.27, .10, STEEL, OWN), (.10, .17, STEEL, OWN), (.065, .30, CREAM, OWN), (.055, 1.02, CREAM, OWN), (.10, 1.06, YEL2, OWN), (.10, 1.12, YEL2, OWN), (0, 1.14, YEL2, OWN)], 12); star2(k, (0, 1.40, 0), .33, .185, .13, lambda f, z: mix(YEL3, YEL, f), GLOW); k.done('lamp')
# ================ 황금 별 (얼굴이 있다)
if want('star'):
    k = NEW(); star2(k, (0, 0, 0), .64, .43, .32, lambda f, z: mix(YEL3, mix(YEL, YEL2, max(0, f - .8) * 3), f), OWN); eyes(k, .03, .285, .135, .06)
    for s in (-1, 1): orb(k, (s * .235, -.075, .245), (.055, .038, .02), lin('#ff9a3c'), OWN, 8)
    tube(k, curve([(-.055, -.065, .30), (0, -.105, .305), (.055, -.065, .30)], 6), lambda u: .016, lambda u: INK, OWN, 5); k.done('star')
# ================ 별똥별: 까만 돌에 금 간 자리마다 빛난다
if want('comet'):
    k = NEW(); random.seed(3); lump(k, (0, 0, 0), (.95, .90, .95), lambda p, x, y, z: mix(lin('#3a2f5a'), lin('#7a6aa8'), smooth(.5 + y * .5)), power=2.3, bump=.13, seg=22, rings=14)
    for i in range(9): a = i * 2.4; y = 1 - 2 * (i + .5) / 9; r = math.sqrt(1 - y * y); c = V((sn(a) * r, y, cs(a) * r)); star2(k, c * .90, .30, .15, .16, lambda f, z: mix(YEL3, ORG, f), GLOW, ax=(c.orthogonal().normalized(), c.cross(c.orthogonal()).normalized(), c))
    k.done('comet')
# ================ 청소 로봇: 납작한 몸, 커다란 눈, 도는 솔
if want('robo'):
    k = NEW(); spin(k, [(0, .14, STEEL3, OWN), (1.10, .14, STEEL3, OWN), (1.24, .24, ORG, OWN), (1.27, .40, ORG, OWN), (1.20, .53, ORG2, OWN), (1.16, .54, CREAM, OWN), (1.06, .74, CREAM, OWN), (.74, .92, WHITE, OWN), (.34, .99, WHITE, OWN), (0, 1.0, WHITE, OWN)], 36)
    spin(k, [(.40, .97, TEAL2, OWN), (.42, 1.06, TEAL, OWN), (.30, 1.13, TEAL, OWN), (0, 1.15, TEAL, OWN)], 20); orb(k, (0, 1.24, 0), .13, RED, GLOW, 12); tube(k, [(0, 1.1, 0), (0, 1.22, 0)], lambda u: .05, lambda u: STEEL2, OWN, 8)
    rbox(k, (0, .66, .92), (.56, .25, .16), .14, NAVY2, OWN, pitch=-.5)
    for s in (-1, 1): orb(k, (s * .24, .71, 1.075), (.13, .16, .05), SKY, GLOW, 14); orb(k, (s * .24 + .04, .76, 1.115), (.045, .055, .025), WHITE, GLOW, 8)
    for s in (-1, 1): lump(k, (s * 1.12, .22, -.25), (.16, .24, .34), INK, power=3, seg=14, rings=8)
    tube(k, curve([(0, .62, -1.05), (0, .95, -1.35), (.1, 1.35, -1.42)], 6), lambda u: .05, lambda u: STEEL2, OWN, 7); orb(k, (.1, 1.42, -1.42), .10, YEL, GLOW, 10); bake(k, .5, .6, 18, floor=0); k.done('robo')
if want('brush'):       # 청소 로봇 앞의 도는 솔
    k = NEW(); spin(k, [(0, .10, TEAL, OWN), (.16, .10, TEAL, OWN), (.14, .19, TEAL, OWN), (0, .20, TEAL, OWN)], 12)
    for i in range(10): a = i / 10 * 2 * pi; tube(k, [(sn(a) * .1, .12, cs(a) * .1), (sn(a + .12) * .34, .08, cs(a + .12) * .34), (sn(a + .3) * .52, .02, cs(a + .3) * .52)], lambda u: .035 - .012 * u, lambda u: mix(YEL, YEL3, u), OWN, 5)
    k.done('brush')
# ================ 온실 돔 (유리는 화면에서 씌운다)
if want('dome'):
    k = NEW(); spin(k, [(3.25, -.5, STEEL3, OWN), (3.25, .10, STEEL2, OWN), (3.12, .34, CREAM, OWN), (3.0, .52, CREAM, OWN), (2.86, .52, STEEL, OWN), (2.80, .30, STEEL2, OWN)], 44); spin(k, [(2.80, .31, lin('#3d9a55'), OWN), (1.4, .34, lin('#5cc46e'), OWN), (0, .35, lin('#5cc46e'), OWN)], 44, up=1); ringt(k, 3.02, .50, .10, ORG, n=44)
    for i in range(10): a = i / 10 * 2 * pi + .15; orb(k, (sn(a) * 3.20, .12, cs(a) * 3.20), .11, LIT, GLOW, 8)
    rbox(k, (0, .62, 3.05), (.78, .74, .62), .24, CREAM); rbox(k, (0, .55, 3.66), (.46, .56, .06), .10, NAVY); rbox(k, (0, .60, 3.71), (.32, .36, .03), .10, LIT, GLOW)
    random.seed(9)
    for x, z, h, r in ((-.9, -.6, 1.5, .8), (1.0, -.3, 1.15, .66), (.1, .9, .85, .5), (-1.5, .8, .7, .42), (1.5, 1.0, .65, .4), (0, -1.6, 1.0, .6)):
        tube(k, [(x, .3, z), (x + .04, .3 + h * .5, z), (x, .3 + h, z)], lambda u: .11 - .04 * u, lambda u: lin('#a8683c'), OWN, 7); lump(k, (x, .3 + h + r * .55, z), (r, r * .85, r), lambda p, a, b, c: mix(lin('#2f9a50'), lin('#8fe05a'), smooth(.5 + .5 * b)), power=2.2, bump=.10, seg=14, rings=9)
    for i in range(16): a = i * 2.4; d = .7 + 1.8 * math.sqrt(i / 16); orb(k, (sn(a) * d, .36, cs(a) * d), .10, [RED, YEL, WHITE, ORG][i % 4], OWN, 7)
    bake(k, 1.0, .55, 14, floor=0); k.done('dome')
if want('rib'):         # 돔의 뼈대
    k = NEW()
    for i in range(5): a = i / 5 * pi; tube(k, [(sn(a) * cs(q) * 2.92, .5 + sn(q) * 2.7, cs(a) * cs(q) * 2.92) for q in (j / 20 * pi for j in range(21))], lambda u: .05, lambda u: WHITE, OWN, 6)
    ringt(k, 2.92 * cs(.62), .5 + 2.7 * sn(.62), .05, WHITE, n=36, sec=6); orb(k, (0, 3.26, 0), .20, ORG, OWN, 12); k.done('rib')
# ================ 안테나 접시, 기지, 큰 로켓, 바위
if want('dish'):
    k = NEW(); spin(k, [(1.0, -.4, STEEL3, OWN), (1.0, .10, STEEL2, OWN), (.78, .30, CREAM, OWN), (.34, .42, CREAM, OWN), (.24, 1.7, CREAM2, OWN), (.34, 1.84, ORG, OWN), (.30, 2.05, ORG, OWN), (0, 2.1, ORG, OWN)], 22); Y = V((0, .62, .78)).normalized(); X = V((1, 0, 0)); Z = X.cross(Y); o = V((0, 2.1, .1))
    k.out = lambda p: -Y; spin(k, [(0, 0, STEEL2, OWN), (.5, .06, STEEL2, OWN), (1.2, .38, CREAM2, OWN), (1.75, .92, CREAM, OWN), (1.86, 1.0, ORG, OWN)], 34, o, ax=(X, Y, Z)); f0 = len(k.f); spin(k, [(1.86, 1.0, ORG, OWN), (1.72, .98, WHITE, OWN), (1.18, .46, WHITE, OWN), (.5, .16, CREAM, OWN), (0, .10, CREAM, OWN)], 34, o, ax=(X, Y, Z)); k.f[f0:] = [f if (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]).dot(Y) > 0 else f[::-1] for f in k.f[f0:]]
    for i in range(3): a = i / 3 * 2 * pi + .5; tube(k, [o + X * sn(a) * 1.3 + Y * .60 + Z * cs(a) * 1.3, o + Y * 1.75], lambda u: .04, lambda u: STEEL2, OWN, 6)
    orb(k, o + Y * 1.8, .20, RED, GLOW, 12); bake(k, .7, .6, 14, floor=0); k.done('dish')
if want('base'):        # 이어 붙인 둥근 방들
    k = NEW()
    for x, r, l in ((0, 1.25, 2.3),):
        k.out = lambda p: p - V((max(-l, min(l, p.x)), .95, 0)); rows = []
        for i, (dx, rr) in enumerate([(-l - .95, .01), (-l - .9, .45), (-l - .62, .85), (-l - .2, 1.12), (-l, 1.22), (-l + .02, 1.28), (-.9, 1.28), (-.88, 1.20), (.88, 1.20), (.9, 1.28), (l - .02, 1.28), (l, 1.22), (l + .2, 1.12), (l + .62, .85), (l + .9, .45), (l + .95, .01)]): rows.append([k.add((dx, .95 + sn(q) * rr, cs(q) * rr), ORG if i in (5, 6, 9, 10) and abs(sn(q)) > 2 else mix(CREAM2, CREAM, smooth(.5 + sn(q))), OWN) for q in (j / 26 * 2 * pi for j in range(26))])
        k.grid(rows, True)
    for x in (-2.05, -1.15, 1.15, 2.05): tube(k, [(x, .95 + sn(q) * 1.27, cs(q) * 1.27) for q in (j / 30 * 2 * pi for j in range(31))], lambda u: .085, lambda u: ORG, OWN, 7, ref=(1, 0, 0))
    for x in (-1.6, 0, 1.6): spin(k, [(.44, 0, YEL2, OWN), (.46, .12, YEL, OWN), (.36, .16, YEL, OWN), (.34, .10, LIT, GLOW), (0, .13, LIT, GLOW)], 20, (x, 1.05, 1.17), ax=(V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0))))
    for x in (-1.9, 1.9):
        for z in (-.8, .8): tube(k, [(x, .5, z), (x * 1.08, -.4, z * 1.25)], lambda u: .11, lambda u: STEEL2, OWN, 8)
    tube(k, [(-1.5, 2.1, 0), (-1.5, 3.2, 0)], lambda u: .05, lambda u: STEEL, OWN, 7); orb(k, (-1.5, 3.3, 0), .14, RED, GLOW, 10); rbox(k, (1.2, 2.42, 0), (.85, .10, .55), .06, NAVY, OWN, roll=.25); rbox(k, (1.2, 2.54, 0), (.76, .03, .47), .02, lin('#4a78e0'), OWN, roll=.25); bake(k, .8, .55, 14, floor=0); k.done('base')
if want('ship'):        # 멀리 서 있는 큰 로켓과 발사대
    k = NEW(); spin(k, [(1.9, -.6, STEEL3, OWN), (1.9, .15, STEEL2, OWN), (1.7, .32, STEEL, OWN), (0, .32, STEEL, OWN)], 28)
    spin(k, [(0, .9, INK, OWN), (.62, .7, STEEL3, OWN), (.72, .9, STEEL2, OWN), (.60, 1.15, STEEL2, OWN), (.95, 1.30, CREAM, OWN), (1.18, 2.2, WHITE, OWN), (1.20, 3.2, WHITE, OWN), (1.201, 3.21, TEAL, OWN), (1.17, 3.75, TEAL, OWN), (1.169, 3.76, WHITE, OWN), (1.02, 4.7, WHITE, OWN), (.98, 4.86, WHITE, OWN), (.979, 4.87, ORG, OWN), (.62, 5.75, ORG, OWN), (.22, 6.35, ORG, OWN), (0, 6.5, ORG, OWN)], 32); orb(k, (0, 6.62, 0), .13, YEL, GLOW, 10)
    for y in (2.55, 4.25): spin(k, [(.40, 1.0, YEL2, OWN), (.42, 1.24, YEL, OWN), (.32, 1.28, YEL, OWN), (.30, 1.2, LIT, GLOW), (0, 1.22, LIT, GLOW)], 20, (0, y, -.02), ax=(V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0))))
    for i in range(4): a = i / 4 * 2 * pi + pi / 4; X = V((sn(a), 0, cs(a))); S = V((cs(a), 0, -sn(a))); plate(k, [(.85, 1.35), (1.3, .75), (1.75, .34), (1.86, .5), (1.72, 1.4), (1.42, 2.1), (1.08, 2.5)], -.11, .11, lambda x, y, z: mix(TEAL2, TEAL, smooth(y * .6)), OWN, .06, at=lambda x, y, z, X=X, S=S: X * x + V((0, y, 0)) + S * z)
    bake(k, .9, .55, 14, floor=0); k.done('ship')
if want('rockA', 'rockB'):
    for n, s, h in (('rockA', 21, (1, .72, .85)), ('rockB', 33, (.8, 1.05, .8))): k = NEW(); random.seed(s); lump(k, (0, h[1] * .35, 0), h, lambda p, x, y, z: mix(ROCK2, ROCK3, smooth(.55 + .5 * y)), power=2.6, bump=.13, seg=20, rings=12); bake(k, .8, .6, 12, floor=0); k.done(n)
# ================ 하늘을 도는 인공위성과 비행접시
if want('sat'):
    k = NEW(); rbox(k, (0, 0, 0), (.55, .62, .55), .16, YEL2)
    for s in (-1, 1):
        tube(k, [(s * .5, 0, 0), (s * 1.0, 0, 0)], lambda u: .07, lambda u: STEEL, OWN, 7); rbox(k, (s * 2.05, 0, 0), (1.05, .58, .05), .04, CREAM)
        for i in range(3): rbox(k, (s * (1.36 + i * .69), 0, .05), (.29, .48, .03), .02, lin('#3565d8'))
    spin(k, [(0, .60, STEEL2, OWN), (.34, .75, CREAM, OWN), (.48, .98, WHITE, OWN), (.40, .95, CREAM, OWN), (0, .78, CREAM, OWN)], 20); orb(k, (0, 1.08, 0), .08, RED, GLOW, 8); k.done('sat')
if want('ufo'):
    k = NEW(); spin(k, [(0, -.30, STEEL3, OWN), (.55, -.28, STEEL2, OWN), (1.35, .02, TEAL, OWN), (1.45, .13, TEAL, OWN), (1.32, .24, CREAM, OWN), (.72, .46, CREAM, OWN), (.60, .48, WHITE, OWN), (0, .42, WHITE, OWN)], 36); ringt(k, 1.44, .13, .06, ORG, n=36)
    for i in range(9): a = i / 9 * 2 * pi; orb(k, (sn(a) * 1.08, .345, cs(a) * 1.08), .10, YEL3, GLOW, 8)
    orb(k, (0, .74, 0), (.40, .38, .40), lin('#8be04a'), OWN, 18); eyes(k, .80, .33, .14, .065)
    for s in (-1, 1): tube(k, curve([(s * .14, 1.05, 0), (s * .2, 1.22, 0), (s * .3, 1.30, 0)], 5), lambda u: .035, lambda u: lin('#5fb82e'), OWN, 6); orb(k, (s * .31, 1.33, 0), .07, YEL, GLOW, 8)
    k.done('ufo')

R = dict(rocket=.75, star=1, comet=1, robo=.55, dome=.5, rib=.8, dish=.5, base=.5, ship=.45, sat=.4, ufo=.6, lamp=.75, tree=.8) if not only else {}
for o in list(bpy.data.objects): finish(o.name, R.get(o.name, 1), o.name in ('sat',))
print('줄인 뒤:', ' '.join(f'{o.name} {sum(len(p.vertices) - 2 for p in o.data.polygons)}' for o in bpy.data.objects)); save(out); pack(out)
