# 도깨비 시장의 손님들: 아기 도깨비, 달토끼, 여우, 임금 도깨비. diner.py 가 읽어 쓴다. 살갗은 입힌 색(TINT)이라 화가 나면 붉어진다
SKY, SKY2, RABBIT, RABBIT2, LAV, FOX, FOX2, FOXD, KRED, KRED2, HAIR, HAIR2, PUR, PUR2, GRN, GRN2, GOLD, GOLD2, GOLD3, BLUSH, MOUTH, TONGUE = map(lin, ('#58b0f5', '#3487dc', '#fff3ee', '#ecd6d6', '#c3a0f2', '#ff8a1c', '#e0660a', '#5a2a18', '#f5523a', '#cf3222', '#353a72', '#1d2048', '#7a3cb8', '#542488', '#3f9a3c', '#287030', '#ffc832', '#e59512', '#ffe88c', '#ff8f9a', '#7c1424', '#ff7a80'))
class Head:                                          # 머리 겉면 위에 얼굴을 붙인다
    def __init__(s, cy, r, p=2.3, cz=0): s.cy, s.r, s.p, s.cz = cy, r, p, cz
    def z(s, x, y): t = 1 - abs(x / s.r[0]) ** s.p - abs((y - s.cy) / s.r[1]) ** s.p; return s.cz + s.r[2] * max(0, t) ** (1 / s.p)
    def patch(s, k, x, y, rx, ry, col, lift=.015, m=OWN, n=14, shape=None, puff=.02):
        k.out = lambda p: V((0, 0, 1)); rows = []
        for i in range(5):
            u = i / 4; rows.append([k.add((px, py, s.z(px, py) + lift + puff * (1 - u * u)), col(u, q) if callable(col) else col, m) for q in (j / n * 2 * pi for j in range(n)) for a, b in [shape(q) if shape else (cs(q), sn(q))] for px, py in [(x + a * rx * u, y + b * ry * u)]])
        k.grid(rows, True)
    def eyes(s, k, x, y, r=.082, h=1.25):
        for d in (-1, 1): s.patch(k, d * x, y, r, r * h, INK, .012, puff=.035); s.patch(k, d * x - r * .28, y + r * .45, r * .34, r * .38, WHITE, .055, n=8, puff=.006); s.patch(k, d * x + r * .30, y - r * .5, r * .16, r * .18, WHITE, .05, n=6, puff=.004)
    def cheeks(s, k, x, y, r=.095):
        for d in (-1, 1): s.patch(k, d * x, y, r, r * .68, lambda u, q: mix(BLUSH, WHITE, .12 * u), .006, puff=.012)
    def mouth(s, k, y, w=.15, h=.17, fang=False):
        sh = lambda q: (cs(q) * (1 if sn(q) > 0 else .92), sn(q) * .18 if sn(q) > 0 else sn(q)); s.patch(k, 0, y, w, h, MOUTH, .010, shape=sh, n=20, puff=.006); s.patch(k, 0, y - h * .62, w * .58, h * .30, TONGUE, .024, n=12, puff=.012)
        if fang:
            for d in (-1, 1): x = d * w * .58; k.out = lambda p: V((0, 0, 1)); z = s.z(x, y) + .04; k.grid([[k.add((x - .035, y + .015, z), WHITE, OWN), k.add((x, y + .015, z + .02), WHITE, OWN), k.add((x + .035, y + .015, z), WHITE, OWN)], [k.add((x, y - .06, z), WHITE, OWN)] * 3])
    def brows(s, k, x, y, w, col, t=.022, tilt=.02):
        for d in (-1, 1): tube(k, [(px, py, s.z(px, py) + .02) for i in range(7) for a in [i / 6 * 2 - 1] for px, py in [(d * (x + a * w), y + (1 - a * a) * w * .45 + tilt * a)]], lambda u: t * (.6 + .4 * sn(pi * u)), lambda u: col, OWN, 7)
def torso(k, w, h, d, col, y0=.02, flare=1.18, m=OWN, N=34, M=9):       # 아래로 퍼지는 옷자락
    rows = []; k.out = lambda p: V((p.x, .1, p.z))
    for i in range(M + 1):
        u = i / M; e = flare - (flare - .62) * u ** 1.25; rows.append([k.add((sn(q) * w * e, y0 + (h - y0) * u, cs(q) * d * e), col(sn(q) * w * e, y0 + (h - y0) * u, q) if callable(col) else col, m) for q in (j / N * 2 * pi for j in range(N))])
    k.grid(rows, True)
def arm(k, w, y, sleeve, hand, cuff=None, z=.34, r=.13, hm=TINT):       # 두 손을 가슴 앞에 모은 팔
    for s in (-1, 1):
        P = curve([(s * w * .80, y + .02, 0), (s * w * 1.12, y - .17, .10), (s * w * .95, y - .16, z), (s * w * .62, y - .02, z + .10)], 12); tube(k, P, lambda u: r * (.85 + .35 * u), lambda u: sleeve, hm if sleeve is hand else OWN, 12)
        if cuff: ringt_at(k, P[-2], P[-1] - P[-3], r * 1.18, .035, cuff)
        orb(k, P[-1] + V((-s * .03, .04, .01)), (r * .98, r * 1.05, r * .95), hand, hm, seg=14)
def ringt_at(k, c, d, r, t, col): d = V(d).normalized(); X = d.cross(V((0, 1, 0))).normalized(); Y = d.cross(X); tube(k, [V(c) + (X * cs(q) + Y * sn(q)) * r for q in (j / 16 * 2 * pi for j in range(17))], lambda u: t, lambda u: col, OWN, 7, ref=tuple(d))
def lock(k, P, r, c1=HAIR, c2=HAIR2, n=9, sec=9, flat=.7): tube(k, curve(P, n), lambda u: r * (sn(pi * (.22 + .78 * u)) ** .75 + .02), lambda u, q: mix(c2, c1, .5 + .5 * sn(q + 1.2)), OWN, sec, flat=flat)
def feet(k, x, col, m=TINT):
    for s in (-1, 1): lump(k, (s * x, .10, .14), (.17, .11, .22), col, m, power=2.3, seg=14, rings=8)
def flower(k, c, r, col=CREAM, mid=GOLD):
    for i in range(5): a = i * 1.2566; orb(k, V(c) + V((sn(a) * r * .62, cs(a) * r * .62, 0)), (r * .42, r * .42, .02), col, seg=8, rings=5)
    orb(k, V(c) + V((0, 0, .015)), (r * .3, r * .3, .02), mid, seg=7, rings=5)
def on_robe(w, d, h, flare, x, y, y0=.02): u = (y - y0) / (h - y0); e = flare - (flare - .62) * u ** 1.25; return d * e * max(0, 1 - (x / (w * e)) ** 2) ** .5
def horn(k, c, d, L, r, bend=(0, 0, 0)):
    d = V(d).normalized(); c = V(c); P = curve([c - d * .04, c + d * L * .5 + V(bend) * .35, c + d * L + V(bend)], 12); tube(k, P, lambda u: r * (1 - u) ** .8 + .012 + .012 * abs(sn(u * 11)), lambda u: mix(GOLD2, GOLD, .3 + .7 * abs(sn(u * 11))), OWN, 14)
def trail(k, P, r, col, sec=7): tube(k, P, lambda u: r, lambda u: col, OWN, sec)

if want('goblin'):                                  # 아기 도깨비
    k = NEW(); random.seed(21); H = Head(1.66, (.62, .50, .50)); feet(k, .20, SKY)
    def tiger(x, y, q): t = sn(y * 15 + 2.2 * sn(q * 3) + q * 2); return mix(ORG, INK, .86 * smooth((t - .62) * 6)) if y > .10 else mix(ORG, ORG2, .7)
    torso(k, .42, 1.22, .34, tiger, .16, 1.22, N=72, M=24); k.out = lambda p: p - V((0, 1.1, 0)); lump(k, (0, 1.08, 0), (.33, .22, .27), SKY, TINT, power=2.2, seg=20, rings=9)
    tube(k, curve([(-.30, 1.02, .22), (-.05, 1.10, .31), (.26, 1.24, .14)], 10), lambda u: .045, lambda u: ORG, OWN, 8); lump(k, (0, 1.66, 0), H.r, lambda p, x, y, z: mix(SKY2, SKY, smooth(.75 + .5 * y)), TINT, power=2.3, seg=30, rings=18); arm(k, .42, .96, SKY, SKY, r=.12)
    for s in (-1, 1):       # 뾰족한 귀
        P = curve([(s * .52, 1.62, .02), (s * .76, 1.70, .0), (s * .98, 1.84, -.04)], 8); tube(k, P, lambda u: .17 * sn(pi * (.30 + .70 * u)) + .01, lambda u: SKY, TINT, 12, flat=.55); tube(k, [p + V((0, 0, .075 - .05 * i / 8)) for i, p in enumerate(P)][1:-1], lambda u: .085 * sn(pi * (.25 + .75 * u)), lambda u: SKY2, TINT, 9, flat=.4)
    H.eyes(k, .24, 1.68); H.cheeks(k, .41, 1.52); H.mouth(k, 1.50, .16, .17, True); H.brows(k, .25, 1.86, .07, HAIR2)
    lump(k, (0, 1.86, -.10), (.60, .36, .46), lambda p, x, y, z: mix(HAIR2, HAIR, .5 + .5 * y), power=2.2, seg=24, rings=12)
    for a, l, b in ((-1.15, .50, .1), (-.72, .52, .0), (-.28, .46, .0), (.22, .50, .06), (.66, .52, .0), (1.08, .46, .1)): x = sn(a); lock(k, [(x * .30, 2.12, .20), (x * .52, 2.08 - .04 * abs(a), .46 * cs(a * .8)), (x * .62 + .05 * (1 if a > 0 else -1), 1.88 - .07 * abs(a), .50 * cs(a * .7) + .02)], .13)
    for i in range(15): a = i / 15 * 2 * pi + .2; y = 1.72 + .17 * (i % 3); r0 = .46 - .07 * (i % 3); lock(k, [(sn(a) * r0, y, cs(a) * r0 * .8 - .12), (sn(a) * (r0 + .22), y + .12, cs(a) * (r0 + .12) * .8 - .12), (sn(a + .25) * (r0 + .34), y + .10 + .12 * (i % 2), cs(a + .25) * (r0 + .24) * .8 - .12)], .12) if cs(a) < .55 else None
    horn(k, (0, 2.16, .10), (0, 1, .10), .36, .125); bake(k, .4, .62, 18); k.done('goblin')
if want('rabbit'):                                  # 달토끼
    k = NEW(); H = Head(1.62, (.60, .47, .47)); feet(k, .19, RABBIT)
    torso(k, .43, 1.24, .35, lambda x, y, q: mix(YEL2, YEL, smooth(y * 1.4)) if y > .24 else mix(YEL2, ORG, .25), .14, 1.24); lump(k, (0, 1.62, 0), H.r, lambda p, x, y, z: mix(RABBIT2, RABBIT, smooth(.75 + .5 * y)), TINT, power=2.25, seg=30, rings=18); arm(k, .43, 1.0, CREAM, RABBIT, r=.125)
    for s in (-1, 1):
        P = curve([(s * .22, 1.98, -.02), (s * .30, 2.30, -.02), (s * .33, 2.66, -.05)], 12); tube(k, P, lambda u: .165 * sn(pi * (.24 + .72 * u)) ** .8 + .01, lambda u: RABBIT, TINT, 14, flat=.62, ref=(0, 0, 1)); tube(k, [p + V((0, 0, .070)) for p in P][1:-1], lambda u: .092 * sn(pi * (.16 + .80 * u)) ** .8 + .004, lambda u: LAV, OWN, 10, flat=.4, ref=(0, 0, 1))
    H.eyes(k, .23, 1.66); H.cheeks(k, .40, 1.51); H.mouth(k, 1.46, .12, .15); H.patch(k, 0, 1.545, .042, .030, BLUSH, .02, puff=.03); H.brows(k, .23, 1.84, .05, lin('#b89aa0'), .014)
    Z = lambda x, y: on_robe(.43, .35, 1.24, 1.24, x, y, .14)
    for s in (-1, 1): trail(k, [(s * x, y, Z(x, y) + .02) for x, y in ((.30, 1.20), (.20, 1.13), (.10, 1.04), (-.02, .94))], .050, TEAL)
    trail(k, [(0, y, Z(0, y) + .02) for y in (.95, .7, .45, .2)], .042, TEAL); [orb(k, (s * .11, .93, Z(.1, .93) + .05), (.10, .065, .05), TEAL3, seg=10) for s in (-1, 1)]; orb(k, (0, .93, Z(0, .93) + .06), .05, TEAL, seg=9); [flower(k, (s * .24, .45, Z(.24, .45) + .025), .10) for s in (-1, 1)]; bake(k, .4, .62, 18); k.done('rabbit')
if want('fox'):                                     # 여우
    k = NEW(); H = Head(1.60, (.62, .46, .47), 2.1); feet(k, .19, FOXD)
    torso(k, .42, 1.22, .34, lambda x, y, q: mix(GRN2, GRN, smooth(y * 1.4)) if y > .24 else GOLD, .14, 1.22)
    def fur(p, x, y, z): c = -.10 + .42 * abs(x) ** 1.3 - .30 * max(0, 1 - abs(x) * 5); return mix(FOX, CREAM, smooth((c - y) * 9 + .5)) if z > -.45 else mix(FOX2, FOX, smooth(.7 + .5 * y))
    lump(k, (0, 1.60, 0), H.r, fur, TINT, power=2.1, seg=44, rings=30); arm(k, .42, .98, CREAM, FOX, r=.125)
    for s in (-1, 1):
        at = lambda a, b, c, s=s: (s * (.36 + a * .94 + b * .28), 1.86 + b * .96 - a * .34, c - .03); plate(k, [(-.22, 0), (.22, -.02), (.19, .16), (.13, .32), (.06, .44), (.0, .47), (-.06, .43), (-.13, .30), (-.19, .15)][::s], -.07, .07, lambda x, y, z: mix(FOX, FOXD, smooth((y - .24) * 8)), TINT, .05, at); plate(k, [(-.12, .04), (.12, .03), (.08, .18), (.02, .32), (-.02, .32), (-.08, .18)][::s], .06, .085, CREAM, OWN, .015, at)
    H.eyes(k, .24, 1.62); H.cheeks(k, .41, 1.47); H.mouth(k, 1.42, .12, .14); H.patch(k, 0, 1.515, .055, .038, INK, .025, puff=.04); H.brows(k, .24, 1.80, .045, CREAM, .026, 0)
    lock(k, [(0, 2.02, .16), (.02, 2.12, .26), (.10, 2.20, .22)], .10, FOX, FOX2); lock(k, [(-.05, 2.02, .12), (-.10, 2.12, .22), (-.05, 2.20, .16)], .08, FOX, FOX2)
    P = curve([(.12, .30, -.30), (.52, .30, -.42), (.74, .70, -.40), (.62, 1.14, -.34)], 16); tube(k, P, lambda u: .235 * sn(pi * (.10 + .88 * u)) ** .8 + .02, lambda u, q: mix(FOX, CREAM, smooth((u - .62 + .03 * sn(q * 5)) * 12)), OWN, 16)
    Z = lambda x, y: on_robe(.42, .34, 1.22, 1.22, x, y, .14)
    for s in (-1, 1): trail(k, [(s * x, y, Z(x, y) + .02) for x, y in ((.30, 1.18), (.20, 1.11), (.10, 1.02), (-.02, .93))], .045, WHITE)
    trail(k, [(0, y, Z(0, y) + .02) for y in (.92, .7, .45, .2)], .042, GOLD); [orb(k, (s * .11, .92, Z(.1, .92) + .05), (.10, .065, .05), GOLD, seg=10) for s in (-1, 1)]; orb(k, (0, .92, Z(0, .92) + .06), .05, GOLD2, seg=9); [flower(k, (s * .24, .45, Z(.24, .45) + .025), .10, CREAM, YEL) for s in (-1, 1)]; bake(k, .4, .62, 18); k.done('fox')
if want('king'):                                    # 임금 도깨비
    k = NEW(); H = Head(1.98, (.72, .56, .58)); feet(k, .30, KRED)
    def robe(x, y, q): return GOLD if y < .24 else mix(PUR2, PUR, smooth(y * 1.1))
    torso(k, .66, 1.52, .54, robe, .14, 1.20); lump(k, (0, 1.98, 0), H.r, lambda p, x, y, z: mix(KRED2, KRED, smooth(.75 + .5 * y)), TINT, power=2.3, seg=30, rings=18); arm(k, .64, 1.22, PUR, KRED, GOLD, z=.52, r=.175)
    for s in (-1, 1):
        P = curve([(s * .62, 1.96, .02), (s * .88, 2.03, .0), (s * 1.12, 2.16, -.04)], 8); tube(k, P, lambda u: .18 * sn(pi * (.30 + .70 * u)) + .01, lambda u: KRED, TINT, 12, flat=.55); horn(k, (s * .46, 2.36, .06), (s * .8, .65, 0), .42, .15, (-s * .10, .24, 0))
    H.eyes(k, .27, 2.04, .088); H.cheeks(k, .47, 1.90, .11); H.mouth(k, 1.92, .17, .19); H.brows(k, .29, 2.25, .12, HAIR, .062, -.02)
    # 뭉게뭉게 수염
    for x, y, z, r in ((.62, 1.88, .22, .20), (.60, 1.68, .34, .25), (.36, 1.58, .50, .25), (.12, 1.47, .58, .24)):
        for s in (-1, 1): orb(k, (s * x, y, z), (r, r * .95, r * .85), mix(HAIR, HAIR2, .15), seg=16)
    orb(k, (0, 1.36, .56), .20, HAIR, seg=14)
    for s in (-1, 1): c = V((s * .17, 1.56, .80)); tube(k, [c + V((s * cs(q) * r, sn(q) * r, .02)) for i in range(18) for q, r in [(i * .62, .15 - .0075 * i)]], lambda u: .05 * (1 - .5 * u), lambda u: mix(HAIR, SKY, .16), OWN, 8)
    for a in range(9): q = 1.9 + a * .32; orb(k, (sn(q) * .60, 2.30 - .2 * abs(sn(q * 2)), cs(q) * .46), .21, HAIR, seg=10)
    spin(k, [(.38, 2.42, GOLD2, OWN), (.41, 2.42, GOLD2, OWN), (.42, 2.46, GOLD, OWN), (.41, 2.54, GOLD, OWN), (.38, 2.55, GOLD2, OWN)], 28)
    N = 40; k.out = lambda p: V((p.x, 0, p.z)); rw = [[k.add((sn(q) * r, y, cs(q) * r), mix(GOLD2, GOLD, .4 + .6 * v), OWN) for q in (j / N * 2 * pi for j in range(N)) for y in [2.50 + v * (.12 + .20 * abs(cs(q * 2.5)) ** 1.6)] for r in [.40 + .05 * v]] for v in (0, .5, 1)]; k.grid(rw, True); f0 = len(k.f) - 2 * N; k.f += [f[::-1] for f in k.f[f0:]]
    for i in range(5): q = i / 5 * 2 * pi; orb(k, (sn(q) * .45, 2.80, cs(q) * .45), .07, GOLD, seg=10); orb(k, (sn(q) * .43, 2.62, cs(q) * .43), (.055, .075, .055), PUR if i % 2 == 0 else TEAL3, seg=9)
    Z = lambda x, y: on_robe(.66, .54, 1.52, 1.20, x, y, .14)
    for s in (-1, 1): trail(k, [(s * x, y, Z(x, y) + .02) for x, y in ((.40, 1.42), (.26, 1.28), (.12, 1.14), (.03, 1.0), (.10, .7), (.22, .45), (.34, .26))], .045, GOLD); trail(k, [(s * (.42 + cs(q) * r), .50 + sn(q) * r, Z(.42, .5) + .03) for i in range(14) for q, r in [(i * .55, .13 - .007 * i)]], .022, GOLD, 5)
    orb(k, (0, 1.0, Z(0, 1.0) + .02), (.15, .15, .05), GOLD, seg=16); flower(k, (0, 1.0, Z(0, 1.0) + .065), .10, GOLD3, GOLD2); bake(k, .5, .62, 18); k.done('king')
if want('mad'):                                     # 화난 눈썹과 김. 얼굴 앞에 붙인다: 가운데가 두 눈 사이
    k = NEW()
    for s in (-1, 1): tube(k, [(s * .36, .16, -.02), (s * .24, .12, .02), (s * .10, .03, .03)], lambda u: .045 * (.7 + .3 * sn(pi * u)), lambda u: INK, OWN, 8)
    k.done('mad')
