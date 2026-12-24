# 옷장 화면의 작은 무대: 벨벳 커튼, 불 켜진 둥근 단상, 금빛 거울과 모자걸이.  python closet.py 출력.glb [이름…]
import bpy, sys, math, random, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clay import V, Clay, lin, mix, smooth, save
from shapes import *
bpy.ops.wm.read_factory_settings(use_empty=True)
out = sys.argv[1]; only = sys.argv[2:]; want = lambda *n: not only or any(x in only for x in n); NEW = lambda: Clay(lambda p: p)
TEAL, DEEP, SEA = lin('#1c8f8c'), lin('#0c4d57'), lin('#2bb3a6'); GOLD, GOLD2 = lin('#ffcb4a'), lin('#c98a1c'); CREAM, WARM = lin('#fff3dc'), lin('#f2d9a8'); LIT = lin('#fff2b8'); WOOD, WOOD2 = lin('#b8743c'), lin('#7c4520'); SKY = lin('#cdf0f2')

if want('stand'):                                   # 둥근 두 단 단상. 금테와 전구
    k = NEW(); g = lambda y: mix(WARM, CREAM, smooth(y * 2))
    spin(k, [(0, -.5, CREAM, OWN), (2.05, -.5, DEEP, OWN), (2.10, -.47, DEEP, OWN), (2.10, -.40, TEAL, OWN), (2.14, -.38, GOLD, OWN), (2.08, -.33, GOLD, OWN), (2.0, -.32, CREAM, OWN), (1.90, -.31, CREAM, OWN), (1.86, -.31, SEA, OWN), (1.58, -.31, TEAL, OWN)], 64)
    spin(k, [(1.56, -.33, DEEP, OWN), (1.56, -.10, TEAL, OWN), (1.60, -.06, GOLD, OWN), (1.57, -.01, GOLD, OWN), (1.48, 0, CREAM, OWN)], 64)
    spin(k, [(1.50, 0, TEAL, OWN), (1.40, .012, SEA, OWN), (1.0, .014, SEA, OWN), (.96, .016, CREAM, OWN), (.90, .016, CREAM, OWN), (.86, .014, SEA, OWN), (0, .014, mix(SEA, CREAM, .25), OWN)], 64, up=1)
    for i in range(26): q = i / 26 * 2 * pi; lump(k, (cs(q) * 1.585, -.20, sn(q) * 1.585), (.070, .070, .070), lambda *_: LIT, GLOW, power=2, seg=9, rings=6)
    bake(k, .7, .55, 16, floor=-.5); k.done('stand')
if want('drape'):                                   # 뒤쪽 커튼: 주름이 둥글게 감싼다. 아래는 어둡고 가운데는 조명이 닿아 밝다
    k = NEW(); rows = []; k.out = lambda p: V((-p.x, 0, -p.z - 1)); n = 220
    for i in range(15):
        t = i / 14; y = -.6 + 7.2 * t; row = []
        for j in range(n + 1):
            a = -1.75 + 3.5 * j / n; f = cs(a * 34 + .5 * sn(a * 9)); r = 5.3 + .20 * f * (1 - .25 * t) + .05 * sn(a * 13 + t * 3); lit = math.exp(-(a * 1.25) ** 2 - ((y - 2.2) / 2.6) ** 2); c = mix(DEEP, TEAL, .16 + .40 * (.5 - .5 * f) + .62 * lit); row.append(k.add((sn(a) * r, y, -cs(a) * r + .4), c, OWN))
        rows.append(row)
    k.grid(rows); k.done('drape')
if want('swag'):                                    # 위쪽에 늘어뜨린 천과 금술
    k = NEW()
    for s in range(-2, 3):
        a0 = s * .46; rows = []; k.out = lambda p: V((-p.x, 0, -p.z))
        for i in range(9):
            t = i / 8; rows.append([])
            for j in range(25): u = j / 24 * 2 - 1; a = a0 + u * .25; dip = 1.15 * (1 - u * u) + .22; y = 4.75 - t * dip; r = 4.72 - .20 * sn(t * pi) - .05 * cs(t * 26); rows[-1].append(k.add((sn(a) * r, y, -cs(a) * r + .4), mix(SEA, TEAL, .5 + .5 * cs(t * 26)) if t < .97 else GOLD, OWN))
        k.grid(rows); P = [(sn(a0 + u * .25) * 4.70, 4.75 - 1.15 * (1 - u * u) - .24, -cs(a0 + u * .25) * 4.70 + .4) for u in (j / 16 * 2 - 1 for j in range(17))]; tube(k, P, lambda u: .055, lambda u: GOLD, OWN, 7)
        for j in range(1, 16): p = P[j]; tube(k, [p, (p[0], p[1] - .12, p[2]), (p[0], p[1] - .24, p[2])], lambda u: .026 + .02 * u, lambda u: mix(GOLD, GOLD2, u), OWN, 5)
    for s in range(-2, 4):
        a = (s - .5) * .46; p = V((sn(a) * 4.6, 4.65, -cs(a) * 4.6 + .4)); lump(k, p, (.17, .17, .17), lambda q, x, y, z: mix(GOLD2, GOLD, smooth(y + .5)), OWN, power=2, seg=14, rings=9); spin(k, [(0, 4.55, GOLD2, OWN), (.10, 4.50, GOLD, OWN), (.17, 3.95, GOLD2, OWN), (.10, 3.91, GOLD2, OWN), (0, 3.93, GOLD2, OWN)], 10, (p.x, 0, p.z), wob=lambda q, y: 1 + .08 * cs(q * 5))
    k.done('swag')
if want('floor'): k = NEW(); spin(k, [(0, -.5, mix(DEEP, TEAL, .95), OWN), (2.2, -.5, mix(DEEP, TEAL, .55), OWN), (3.6, -.5, mix(DEEP, TEAL, .4), OWN), (5.6, -.5, mix(DEEP, TEAL, .12), OWN), (9, -.5, dim(DEEP, .7), OWN)], 48, up=1); k.done('floor')
if want('mirror'):                                  # 금빛 둥근 거울
    k = NEW(); o = V((-2.15, 0, -2.1)); q = .50; X = V((cs(q), 0, -sn(q))); Z = V((sn(q), 0, cs(q))); at = lambda x, y, z=0: o + X * x + V((0, y, 0)) + Z * z; ring = lambda k0, z=0: [at(sn(a) * .82 * k0, 1.42 + cs(a) * 1.28 * k0, z) for a in (i / 48 * 2 * pi for i in range(49))]
    k.out = lambda p: Z; c0 = k.add(at(0, 1.42, .02), mix(SKY, CREAM, .5), OWN); R = [[k.add(p, mix(SKY, TEAL, .10 + .35 * smooth(.5 - .5 * (p.y - 1.4))), OWN) for p in ring(e, .02)[:-1]] for e in (.5, .98)]; k.grid([[c0] * 48] + R, True)
    for x in (-.32, .02): f = lambda y: at(x + .34 * y / 1.6, 1.42 + y * .62, .035); k.grid([[k.add(f(y) + X * w, mix(SKY, (1, 1, 1), .75), OWN) for w in (0, .17 if x < 0 else .07)] for y in (-1, 0, 1)])
    tube(k, ring(1), lambda u: .105, lambda u: mix(GOLD2, GOLD, .5 + .5 * cs(u * 2 * pi)), OWN, 10); tube(k, ring(.90, .05), lambda u: .035, lambda u: CREAM, OWN, 6)
    for i in range(20): a = i / 20 * 2 * pi; lump(k, at(sn(a) * .82, 1.42 + cs(a) * 1.28, .10), (.052, .052, .052), lambda *_: LIT, GLOW, power=2, seg=8, rings=5)
    lump(k, at(0, 2.82, .02), (.20, .17, .10), lambda p, x, y, z: mix(GOLD2, GOLD, smooth(y + .6)), OWN, power=2, seg=14, rings=9)
    for s in (-1, 1): tube(k, curve([at(s * .5, .42, 0), at(s * .62, .1, .05), at(s * .72, -.3, .3), at(s * .70, -.46, .42)], 9), lambda u: .07, lambda u: GOLD2, OWN, 7); tube(k, curve([at(s * .5, .42, 0), at(s * .62, .1, -.05), at(s * .72, -.46, -.42)], 7), lambda u: .06, lambda u: GOLD2, OWN, 7)
    bake(k, .6, .6, 14, floor=-.5); k.done('mirror')
if want('rack'):                                    # 모자걸이. 모자는 view/closet.js 가 세 끝에 걸어 준다
    k = NEW(); x, z = 2.2, -2.0; tube(k, [(x, -.45, z), (x, 1.2, z), (x, 2.5, z)], lambda u: .075, lambda u: WOOD, OWN, 10); lump(k, (x, 2.60, z), (.13, .13, .13), lambda *_: GOLD, OWN, power=2, seg=14, rings=9)
    for i in range(3): q = i / 3 * 2 * pi + .5; tube(k, curve([(x, -.12, z), (x + cs(q) * .35, -.20, z + sn(q) * .35), (x + cs(q) * .62, -.46, z + sn(q) * .62)], 8), lambda u: .065 - .01 * u, lambda u: WOOD2, OWN, 8)
    for s in (-1, 1): tube(k, curve([(x, 1.45, z), (x + s * .38, 1.45, z + .1), (x + s * .62, 1.78, z + .16)], 10), lambda u: .05, lambda u: WOOD, OWN, 8); lump(k, (x + s * .62, 1.82, z + .16), (.09, .09, .09), lambda *_: GOLD, OWN, power=2, seg=12, rings=8)
    bake(k, .6, .55, 14, floor=-.5); k.done('rack')
if want('gem'):                                     # 젤리 돈: 물방울처럼 통통한 젤리 한 알 (화면 그림으로만 쓴다)
    k = NEW(); spin(k, [(sn(q) ** .86 * .86 * (1 - .10 * cs(q)), -.10 + cs(q) * (.70 if cs(q) > 0 else .56), W, OWN) for q in (max(1e-6, i / 22 * pi * .99999) for i in range(23))], 48); k.done('gem')
for n, r in dict(drape=.5, swag=.55, stand=.7, mirror=.6, rack=.7).items():
    if n in bpy.data.objects: finish(n, r)
print('줄인 뒤:', ' '.join(f'{o.name} {sum(len(p.vertices) - 2 for p in o.data.polygons)}' for o in bpy.data.objects)); save(out); pack(out)
