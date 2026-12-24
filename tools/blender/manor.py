# 유령 저택(숨바꼭질)의 방, 가구, 변신할 물건 열두 가지, 술래 유령을 빚어 GLB로 내보낸다.   python tools/blender/manor.py public/models/manor.glb [모양 이름…]
import sys
from shapes import *
out = sys.argv[1]; only = sys.argv[2:]; random.seed(4); bpy.ops.wm.read_factory_settings(use_empty=True)
WAL, WAL2, WAL3, GOLD, GOLD2, GOLD3 = map(lin, ('#8a4a2c', '#5a2c1c', '#b56a3c', '#ffc53a', '#c9820f', '#ffe08a'))
RED, RED2, PUR, PUR2, PUR3 = map(lin, ('#c92240', '#8a1230', '#8a46c8', '#5a2a96', '#a86ae0'))
STONE, STONE2, LILAC, LILAC2, PANEL, PANEL2 = map(lin, ('#d8c6d6', '#a48cb0', '#dccbe0', '#b49ac4', '#5b478f', '#41326e'))
LEAF, LEAF2, LEAF3, ORG, ORG2, TERRA, TERRA2, SOIL = map(lin, ('#4fbf4a', '#1f7a3c', '#a4e05a', '#ff8a1c', '#d9560e', '#e07a44', '#b04f28', '#4a2c22'))
IRON, IRON2, STEEL, STEEL2, INK, CREAM, WHITE, TEAL, TEAL2, SLIME, SLIME2 = map(lin, ('#4a4660', '#2c2a40', '#aab4cc', '#6a7594', '#17121f', '#fff0d2', '#ffffff', '#35b6a8', '#1c7a80', '#8dff5a', '#3fd84a'))
want = lambda *n: not only or any(x in only for x in n)
wood = lambda c1, c2, f=3.0, s=0: (lambda p, *a: mix(c2, c1, smooth(.5 + .5 * sn(p.y * 14 * f / 3 + 3 * n3(p.x * 2 + s, p.y * .7, p.z * 2)) * .8)))
UP = lambda c1, c2, y0, y1: (lambda p, *a: mix(c2, c1, smooth((p.y - y0) / (y1 - y0))))
NEW = lambda: Clay(lambda p: p); circ = lambda r, y, n=40, o=(0, 0): [(o[0] + sn(q) * r, y, o[1] + cs(q) * r) for q in (j / n * 2 * pi for j in range(n + 1))]
def ringt(k, r, y, t, c, o=(0, 0), n=40, m=OWN, sec=8): tube(k, circ(r, y, n, o), lambda u: t, lambda u: c, m, sec, ref=(0, 1, 0))
def orb(k, c, r, col, m=OWN, seg=14): k.out = lambda p: p - V(c); k.ball(c, (r, r, r) if not hasattr(r, '__len__') else r, col, m, seg, max(6, seg * 2 // 3))
def leg(k, x, z, h, r=.06, c=GOLD): spin(k, [(r * 1.2, 0, dim(c, .7), OWN), (r * 1.5, h * .12, c, OWN), (r * .7, h * .3, dim(c, .8), OWN), (r * 1.1, h * .75, c, OWN), (r * 1.5, h, c, OWN)], 12, (x, 0, z))

# ================ 변신할 수 있는 물건 (둘레 .74 안쪽, 앞은 +z) ================
if want('pumpkin'):
    k = NEW(); N = 64; rows = []; R = 10
    for i in range(23):
        a = pi * i / 22; row = []
        for j in range(N):
            if i in (0, 22) and j: row.append(row[0]); continue
            q = 2 * pi * j / N; rib = abs(cs(q * R / 2)); w = .80 + .20 * (1 - (1 - rib) ** 2.2); y = .52 + cs(a) * .50 * (1 - .20 * math.exp(-(sn(a) / .30) ** 2)); r = sn(a) ** .82 * .80 * w; row.append(k.add((sn(q) * r, y, cs(q) * r), mix(mix(ORG2, dim(ORG2, .7), .4), mix(ORG, lin('#ffb23c'), .5 * smooth(cs(a) * .8 + .3)), smooth(rib * 1.5 - .35)), OWN))
        rows.append(row)
    k.grid(rows, True); tube(k, curve([(0, .88, 0), (.02, 1.06, .01), (.10, 1.20, .03), (.26, 1.27, .05)], 9), lambda u: .125 - .055 * u + .05 * smooth((u - .8) * 5), lambda u, q: mix(LEAF2, mix(LEAF, SOIL, .35), .5 + .5 * cs(q * 5)), OWN, 15)
    tube(k, curve([(-.05, .95, .08), (-.30, 1.06, .22), (-.42, .98, .34), (-.36, .90, .42), (-.28, .96, .38), (-.33, 1.03, .30), (-.46, .96, .40)], 28), lambda u: .026 * (1.1 - u * .5), lambda u: LEAF, OWN, 7)
    for a, l in ((2.3, .46), (-1.9, .38)): leaf(k, (sn(a) * .12, .98, cs(a) * .12), (sn(a), .25, cs(a)), l, .24, lambda u, s: mix(LEAF2, LEAF, .3 + .7 * u), notch=.18, n=8, bendy=.9)
    bake(k, .7, .42); k.done('pumpkin')
if want('pot'):
    k = NEW(); c = lambda y: mix(TERRA2, TERRA, smooth(y * 1.6)); spin(k, [(0, 0, TERRA2, OWN), (.40, 0, TERRA2, OWN), (.44, .04, c(.1), OWN), (.56, .52, c(.5), OWN), (.60, .56, TERRA2, OWN), (.665, .58, TERRA, OWN), (.685, .64, TERRA, OWN), (.685, .74, TERRA, OWN), (.655, .79, mix(TERRA, CREAM, .25), OWN), (.60, .79, TERRA, OWN), (.57, .72, TERRA2, OWN), (.50, .70, SOIL, OWN), (0, .74, SOIL, OWN)], 40)
    for i in range(17):
        a = i * 2.4; t = (i / 16) ** .8; e = .15 + 1.15 * (1 - t); d = V((sn(a) * cs(e), sn(e), cs(a) * cs(e))); st = V((sn(a) * .10, .72, cs(a) * .10)); L = .26 + .22 * (1 - t); m = st + d * L * 1.2 + V((0, .08, 0)); tube(k, curve([st, st + d * L * .6 + V((0, .08, 0)), m], 5), lambda u: .026, lambda u: LEAF2, OWN, 6); leaf(k, m, (d + V((0, .05, 0))), .56 - .08 * t, .235, lambda u, s: mix(mix(LEAF2, LEAF, .35 + .65 * u), LEAF3, .55 if abs(s) < .3 else .12 * u), bendy=.85, n=8, cup=.30)
    bake(k, .55, .42, 26); k.done('pot')
if want('barrel'):
    k = NEW(); R = lambda y: .56 + .16 * sn(pi * (y / 1.22)) ** .9; rows = []; N = 16 * 5
    for y in [0, .02] + [.06 + 1.1 * i / 12 for i in range(13)] + [1.20, 1.22]:
        e = .97 if y in (0, 1.22) else 1; rows.append([k.add((sn(q) * R(max(.01, min(1.21, y))) * g * e, y, cs(q) * R(max(.01, min(1.21, y))) * g * e), mix(mix(WAL2, WAL3, .35 + .5 * (.5 + .5 * sn((j // 5) * 7.7))), dim(WAL2, .6), 0 if j % 5 else .9), OWN) for j in range(N) for q in [j / N * 2 * pi] for g in [1 if j % 5 else .965]])
    k.grid(rows, True); spin(k, [(.555, 1.215, WAL2, OWN), (.49, 1.22, WAL3, OWN), (.47, 1.12, dim(WAL2, .6), OWN), (0, 1.13, WAL, OWN)], 40, up=1)
    for y in (.16, .40, .84, 1.07): r = R(y) + .012; spin(k, [(r - .02, y - .055, GOLD2, OWN), (r + .022, y - .045, GOLD, OWN), (r + .026, y, GOLD3 if y > .8 else GOLD, OWN), (r + .022, y + .045, GOLD, OWN), (r - .02, y + .055, GOLD2, OWN)], 48)
    for i in range(8): orb(k, (sn(i * pi / 4) * (R(.84) + .03), .84, cs(i * pi / 4) * (R(.84) + .03)), .028, GOLD3, seg=8)
    spin(k, [(.0, 0, WAL3, OWN), (.085, 0, WAL3, OWN), (.085, .03, WAL, OWN), (0, .07, WAL3, OWN)], 14, (0, .62, .70), ax=(V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0))))
    bake(k, .5, .5); k.done('barrel')
if want('chair'):
    k = NEW(); [leg(k, s * .43, .42, .56, .062) for s in (-1, 1)]
    for s in (-1, 1): tube(k, curve([(s * .42, 0, -.50), (s * .42, .55, -.42), (s * .44, 1.2, -.46), (s * .36, 1.62, -.52)], 9), lambda u: .062 - .012 * u, lambda u: mix(GOLD2, GOLD, u), OWN, 10)
    rbox(k, (0, .60, 0), (.53, .075, .52), .06, GOLD); lump(k, (0, .74, .02), (.50, .13, .49), lambda p, x, y, z: mix(RED2, RED, smooth(.45 + .6 * y)), power=3.4, seg=36, rings=14)
    P = [(-.44, .92), (-.46, 1.35), (-.40, 1.62), (-.24, 1.80), (0, 1.88), (.24, 1.80), (.40, 1.62), (.46, 1.35), (.44, .92), (.25, .87), (-.25, .87)][::-1]; Q = curve([(x, y, 0) for x, y in P] + [(P[0][0], P[0][1], 0)], 44)[:-1]
    zz = lambda y: -.44 - .10 * (y - .9); plate(k, [(p.x, p.y) for p in Q], -.06, .03, GOLD2, bev=.03, at=lambda x, y, z: (x, y, z + zz(y))); tube(k, [(p.x, p.y, zz(p.y) + .03) for p in Q + Q[:1]], lambda u: .055, lambda u: mix(GOLD, GOLD3, .5 + .5 * sn(u * 6.28)), OWN, 10)
    rows = []; k.out = lambda p: V((0, 0, 1)); O = (0, 1.36)
    for i in range(9): u = i / 8; rows.append([k.add((O[0] + (p.x - O[0]) * u * .93, O[1] + (p.y - O[1]) * u * .93, zz(O[1] + (p.y - O[1]) * u) + .05 + .11 * (1 - u ** 2.6)), mix(RED, RED2, u ** 3), OWN) for p in Q])
    k.grid(rows, True); orb(k, (0, 1.95, zz(1.95) + .02), (.085, .10, .07), GOLD3); [orb(k, (x, y, zz(y) + .165 - .02 * abs(x) * 6), .030, GOLD, seg=8) for x, y in ((0, 1.36), (-.17, 1.55), (.17, 1.55), (-.17, 1.17), (.17, 1.17))]
    bake(k, .6, .45); k.done('chair')
if want('sofa'):
    k = NEW(); [spin(k, [(.05, 0, GOLD2, OWN), (.115, .05, GOLD, OWN), (.115, .12, GOLD, OWN), (.06, .19, GOLD2, OWN)], 12, (x * .52, 0, z * .42 + .04)) for x in (-1, 1) for z in (-1, 1)]
    P = lambda t: (lambda p, x, y, z: mix(PUR2, mix(PUR, PUR3, t), smooth(.4 + .55 * y))); lump(k, (0, .36, .05), (.66, .22, .58), P(0), power=4.5, seg=40, rings=14); lump(k, (0, .60, .16), (.46, .15, .50), P(.6), power=3.2, seg=36, rings=14)
    for s in (-1, 1): lump(k, (s * .62, .55, .06), (.17, .31, .56), P(.2), power=3, seg=28, rings=16); tube(k, [(s * .62, .87, -.30), (s * .63, .90, .1), (s * .62, .87, .60)], lambda u: .205 + .02 * sn(u * pi), lambda u: mix(PUR, PUR3, .4), OWN, 16); orb(k, (s * .62, .87, .60), (.205, .205, .10), PUR, seg=16); orb(k, (s * .62, .87, .70), .045, GOLD, seg=10)
    rows = []; N = 34; k.out = lambda p: V((0, 0, 1)); top = lambda x: 1.38 + .20 * sn((abs(x) * .5 + .5) * pi) + .10 * cs(x * pi * 1.0); tuft = [(x + (.5 if j % 2 else 0), j) for j in range(4) for x in (-1.5, -.5, .5, 1.5)]
    for i in range(27):
        v = i / 26; row = []
        for j in range(N + 1):
            u = j / N * 2 - 1; x = u * (.66 + .05 * sn(v * pi)); y = .62 + (top(u) - .62) * v; bz = .13 * (1 - abs(u) ** 5) * (1 - abs(v * 2 - 1) ** 7); dd = min(((u * 2.2 - tx) ** 2 + ((v * 4.4 - .5 - ty) * .9) ** 2) ** .5 for tx, ty in tuft); bz -= .085 * math.exp(-(dd / .20) ** 2) * (1 if v > .12 else 0); row.append(k.add((x, y, -.36 + bz - .10 * v), mix(PUR2, mix(PUR, PUR3, .5 * v), smooth(.25 + min(1, dd * 1.5))), OWN))
        rows.append(row)
    k.grid(rows); bk = [[k.add((k.v[i].x, k.v[i].y - .02, -.60 - .06 * sn(pi * a / 26)), PUR2, OWN) for i in r] for a, r in enumerate(rows)]; k.out = lambda p: V((0, 0, -1)); k.grid(bk); k.out = lambda p: p - V((0, 1, -.45)); k.grid([rows[-1], bk[-1]]); k.grid([[r[0] for r in rows], [r[0] for r in bk]]); k.grid([[r[-1] for r in rows], [r[-1] for r in bk]])
    tube(k, [k.v[i] + V((0, .012, -.07)) for i in rows[-1]], lambda u: .062, lambda u: PUR3, OWN, 10)
    [orb(k, (tx / 2.2 * .68, .62 + .9 * (ty + .5) / 4.4, -.33 - .10 * (ty + .5) / 4.4 + .055), .034, GOLD, seg=8) for tx, ty in tuft if abs(tx) < 1.8 and ty > 0]
    bake(k, .6, .42, 26); k.done('sofa')
if want('trunk'):
    k = NEW(); w = wood(WAL3, WAL2, 2.2); rbox(k, (0, .33, 0), (.70, .30, .48), .05, lambda p, x, y, z: mix(w(p), dim(WAL2, .6), .7 * (abs(((p.y + .02) * 5) % 1 - .5) > .42)), cut=10); rows = []; N = 14
    for x, e in ((-.70, .97), (-.68, 1), (-.35, 1), (0, 1), (.35, 1), (.68, 1), (.70, .97)): rows.append([k.add((x, .64 + sn(q) * .36 * e, cs(q) * .485 * e), mix(WAL3, WAL2, .25 + .6 * (j % 3 == 0)), OWN) for j in range(N + 1) for q in [pi * j / N]])
    k.out = lambda p: p - V((0, .6, 0)); k.grid(rows)
    for s in (-1, 1): c = k.add((s * .70, .64, 0), WAL2, OWN); r = rows[0 if s < 0 else -1]; k.out = lambda p, s=s: V((s, 0, 0)); k.grid([[c] * len(r), r])
    for x in (-.52, .52): tube(k, [(x, .06, .495)] + [(x, .64 + sn(q) * .375, cs(q) * .50) for q in (pi * j / 12 for j in range(13))] + [(x, .06, -.495)], lambda u: .062, lambda u: mix(GOLD, GOLD2, .3), OWN, 8, flat=.45, ref=(1, 0, 0))
    tube(k, [(-.71, .635, .49), (.71, .635, .49)], lambda u: .045, lambda u: GOLD, OWN, 8); [tube(k, [(s * .705, .635, .49), (s * .705, .635, -.49)], lambda u: .045, lambda u: GOLD, OWN, 8, ref=(0, 1, 0)) for s in (-1, 1)]; [orb(k, (x * .70, y, z * .48), (.075, .075, .075), GOLD3, seg=10) for x in (-1, 1) for z in (-1, 1) for y in (.07, .63)]
    rbox(k, (0, .60, .52), (.135, .16, .05), .045, GOLD3); orb(k, (0, .62, .57), (.036, .036, .02), INK, seg=10); rbox(k, (0, .555, .572), (.017, .045, .012), .01, INK)
    bake(k, .5, .45); k.done('trunk')
if want('lamp'):
    k = NEW(); spin(k, [(0, 0, GOLD2, OWN), (.44, 0, GOLD2, OWN), (.46, .04, GOLD, OWN), (.36, .09, GOLD, OWN), (.14, .14, GOLD2, OWN), (.10, .24, GOLD, OWN), (.17, .33, GOLD3, OWN), (.10, .42, GOLD2, OWN), (.075, .60, GOLD, OWN), (.13, .68, GOLD, OWN), (.30, .71, WAL2, OWN), (.62, .72, WAL, OWN), (.66, .75, WAL3, OWN), (.66, .79, WAL3, OWN), (.62, .81, WAL, OWN), (0, .81, WAL, OWN)], 44); ringt(k, .655, .77, .030, GOLD)
    for i, (h, c, y, a) in enumerate(((.05, PUR, .86, .3), (.045, TEAL, .955, -.2))): rbox(k, (-.24, y, .12), (.24, h, .17), .02, c, yaw=a); rbox(k, (-.235, y, .127), (.235, h * .72, .165), .01, CREAM, yaw=a)
    O = (.16, 0, -.06); spin(k, [(.0, .81, GOLD2, OWN), (.17, .81, GOLD2, OWN), (.18, .85, GOLD, OWN), (.08, .90, GOLD2, OWN), (.06, 1.0, GOLD, OWN), (.13, 1.05, GOLD3, OWN), (.15, 1.09, GOLD, OWN)], 24, O); WM, WM2 = lin('#ffd27a'), lin('#ff9d3a'); spin(k, [(.13, 1.09, WM2, GLOW), (.22, 1.17, WM2, GLOW), (.265, 1.29, WM, GLOW), (.22, 1.41, lin('#ffe6ac'), GLOW), (.13, 1.50, WM, GLOW)], 24, O); spin(k, [(.14, 1.49, GOLD2, OWN), (.155, 1.53, GOLD, OWN), (.07, 1.58, GOLD, OWN), (.04, 1.63, GOLD3, OWN), (0, 1.67, GOLD, OWN)], 20, O)
    bake(k, .5, .5); k.done('lamp')
if want('vase'):
    k = NEW(); B1, B2 = lin('#2f6fd0'), lin('#8fd0ff'); WH = lin('#f6f2ff'); prof = [(0, 0), (.27, 0), (.30, .04), (.24, .12), (.30, .20), (.50, .40), (.585, .60), (.545, .78), (.38, .92), (.24, 1.0), (.215, 1.08), (.27, 1.15), (.31, 1.18), (.27, 1.19), (.20, 1.12), (0, 1.06)]
    def pc(i, y, q):
        if i in (2, 11, 12): return GOLD
        w = .60 + .10 * sn(q * 8); v = abs(y - w); return mix(B1, WH, smooth(v * 9 - .35)) if .32 < y < .86 else mix(B1, WH, smooth(abs(y - .93) * 22)) if y > .8 else WH
    P2 = [(r0 + (r1 - r0) * t, y0 + (y1 - y0) * t, i) for i, ((r0, y0), (r1, y1)) in enumerate(zip(prof, prof[1:])) for t in ((0, .5) if i > 3 and i < 9 else (0,))] + [(0, 1.06, 15)]; rows = [[k.add((sn(q) * r, y, cs(q) * r), pc(i, y, q), OWN) for q in (j / 64 * 2 * pi for j in range(64))] if r else [k.add((0, y, 0), WH, OWN)] * 64 for r, y, i in P2]; k.out = lambda p: p - V((0, .6, 0)); k.grid(rows, True)
    FL = [lin(c) for c in ('#b98cff', '#fff3c9', '#8f6bf0', '#ffd45a')]
    for i, (x, y, z, r) in enumerate(((0, 1.55, .02, .25), (-.27, 1.40, .10, .20), (.27, 1.42, .06, .21), (.05, 1.36, .27, .18), (-.10, 1.42, -.24, .20), (.20, 1.62, -.14, .16))):
        tube(k, curve([(x * .3, 1.08, z * .3), (x * .6, 1.2, z * .6), (x, y, z)], 5), lambda u: .02, lambda u: LEAF2, OWN, 6); c = FL[i % 4]; n = 20
        for j in range(n): a = j * 2.4; e = 1 - 2 * (j + .5) / n; s = (1 - e * e) ** .5; d = V((sn(a) * s, e, cs(a) * s)); orb(k, V((x, y, z)) + d * r * .74, (r * .36, r * .36, r * .36), mix(c, WHITE, .35 * smooth(e)), seg=8)
    for a in (.6, 2.2, 3.7, 5.2): leaf(k, (sn(a) * .12, 1.16, cs(a) * .12), (sn(a), .45, cs(a)), .44, .13, lambda u, s: mix(LEAF2, LEAF, u), bendy=1.0)
    bake(k, .45, .5); k.done('vase')
if want('books'):
    k = NEW(); CV = [PUR2, lin('#b3283c'), TEAL2, lin('#3b5fc4'), lin('#d08a1e'), PUR]; y = 0
    for i, (h, w, d, a, x) in enumerate(((.115, .62, .46, .10, 0), (.10, .56, .43, -.22, .03), (.125, .58, .42, .16, -.04), (.09, .50, .40, -.08, .05), (.11, .46, .36, .42, 0), (.085, .42, .33, -.3, -.02))):
        c = CV[i]; X = V((cs(a), 0, -sn(a))); Z = V((sn(a), 0, cs(a))); o = V((x, y + h, 0)); rbox(k, o + V((0, h - .018, 0)), (w, .018, d), .015, mix(c, WHITE, .06), yaw=a); rbox(k, o - V((0, h - .018, 0)), (w, .018, d), .015, dim(c, .85), yaw=a); rbox(k, o - X * .03, (w - .05, h - .025, d - .04), .012, lambda p, *_: mix(CREAM, lin('#d9b98a'), .5 + .5 * sn(p.y * 160)), yaw=a, cut=6)
        tube(k, [o + Z * (d - .02) - X * w + V((0, 0, 0)), o + Z * (d - .02) + X * w], lambda u: h, lambda u: mix(c, WHITE, .1) if not (.12 < u < .2 or .8 < u < .88) else GOLD, OWN, 10, flat=.28) if i % 2 == 0 else tube(k, [o + X * (w - .02) - Z * d, o + X * (w - .02) + Z * d], lambda u: h, lambda u: c, OWN, 10, flat=.28, ref=(1, 0, 0)); y += h * 2 + .004
    candle(k, (-.02, y, 0), .20, .075); spin(k, [(0, y, GOLD2, OWN), (.17, y, GOLD, OWN), (.18, y + .03, GOLD3, OWN), (.12, y + .03, GOLD2, OWN), (0, y + .03, GOLD2, OWN)], 20); bake(k, .4, .5); k.done('books')
if want('cauldron'):
    k = NEW(); spin(k, [(0, .13, IRON2, OWN), (.30, .15, IRON2, OWN), (.55, .28, IRON, OWN), (.665, .50, IRON, OWN), (.64, .72, IRON, OWN), (.55, .86, IRON2, OWN), (.545, .92, IRON, OWN), (.64, .95, mix(IRON, STEEL, .35), OWN), (.665, 1.0, mix(IRON, STEEL, .45), OWN), (.62, 1.04, IRON, OWN), (.55, 1.0, IRON2, OWN), (.52, .90, IRON2, OWN)], 44)
    for i in range(3): a = i * 2.094 + .5; spin(k, [(.05, 0, IRON2, OWN), (.10, .06, IRON, OWN), (.09, .26, IRON, OWN)], 10, (sn(a) * .42, 0, cs(a) * .42))
    for s in (-1, 1): tube(k, [(s * (.64 + .13 * sn(q)), .70 + .14 * cs(q), 0) for q in (pi * j / 10 for j in range(11))], lambda u: .042, lambda u: GOLD, OWN, 8)
    rows = []; k.out = lambda p: V((0, 1, 0)); [rows.append([k.add((sn(q) * r, .93 + .03 * sn(r * 14) * sn(q * 3), cs(q) * r), mix(SLIME, SLIME2, smooth(r * 1.6 - .1 + .2 * sn(q * 3 + r * 9))), GLOW) for q in (j / 32 * 2 * pi for j in range(32))]) for r in (.001, .12, .24, .36, .47, .55)]; k.grid(rows, True)
    for x, z, r in ((.15, .1, .15), (-.18, .16, .11), (-.05, -.22, .13), (.30, -.10, .08), (-.33, -.05, .07), (.06, .34, .07)): orb(k, (x, .95 + r * .25, z), r, mix(SLIME, WHITE, .25), GLOW, 14)
    for q in (.5, 2.0, 4.3): tube(k, [(sn(q) * .655, 1.0, cs(q) * .655), (sn(q) * .70, .92, cs(q) * .70), (sn(q) * .69, .78, cs(q) * .69)], lambda u: (.05 + .03 * u) if u < .99 else .035, lambda u: SLIME, GLOW, 9)
    bake(k, .5, .5); k.done('cauldron')
if want('clock'):
    k = NEW(); w = wood(WAL, WAL2, 1.6); w2 = wood(WAL3, WAL, 1.6, 4); rbox(k, (0, .09, 0), (.62, .09, .44), .04, GOLD); rbox(k, (0, .32, 0), (.54, .16, .38), .04, w); rbox(k, (0, 1.02, -.02), (.42, .58, .30), .05, w2, cut=8); rbox(k, (0, .50, 0), (.50, .045, .36), .03, GOLD); rbox(k, (0, 1.57, 0), (.50, .045, .36), .03, GOLD)
    P = [(-.47, 1.60), (-.50, 1.95), (-.44, 2.20), (-.28, 2.36), (0, 2.43), (.28, 2.36), (.44, 2.20), (.50, 1.95), (.47, 1.60)][::-1]; Q = curve([(x, y, 0) for x, y in P], 30); plate(k, [(p.x, p.y) for p in Q], -.32, .30, lambda x, y, z: mix(WAL, WAL3, smooth((y - 1.6) * 1.2)), bev=.05); tube(k, [(p.x, p.y, .30) for p in Q], lambda u: .045, lambda u: GOLD, OWN, 9)
    ax = (V((1, 0, 0)), V((0, 0, 1)), V((0, -1, 0))); spin(k, [(.35, 0, GOLD2, OWN), (.36, .05, GOLD, OWN), (.33, .075, GOLD3, OWN), (.295, .06, GOLD2, OWN), (.29, .03, CREAM, OWN), (0, .035, lin('#fff8e6'), OWN)], 40, (0, 1.98, .28), ax=ax)
    for i in range(12): a = i * pi / 6; rbox(k, (sn(a) * .235, 1.98 + cs(a) * .235, .325), (.012, .030 if i % 3 else .042, .008), .006, INK, roll=-a)
    rbox(k, (.055, 2.05, .335), (.018, .10, .008), .006, INK, roll=-.65); rbox(k, (-.05, 2.03, .337), (.014, .15, .008), .006, INK, roll=.75 - .15); orb(k, (0, 1.98, .34), .032, GOLD, seg=10)
    pan = [(-.24, .60), (-.24, 1.28), (-.14, 1.42), (0, 1.46), (.14, 1.42), (.24, 1.28), (.24, .60)][::-1]; plate(k, pan, .27, .292, dim(WAL2, .45), bev=.01); tube(k, [(x, y, .29) for x, y in pan + pan[:1]], lambda u: .026, lambda u: GOLD, OWN, 7); tube(k, [(0, 1.42, .31), (0, .86, .31)], lambda u: .016, lambda u: GOLD, OWN, 7); spin(k, [(0, -.03, GOLD2, OWN), (.12, -.01, GOLD, OWN), (.12, .015, GOLD3, OWN), (0, .045, GOLD3, OWN)], 24, (0, .82, .32), ax=ax)
    [orb(k, (s * .47, 2.24, .22), .085, GOLD, seg=14) for s in (-1, 1)]; spin(k, [(.05, 2.40, GOLD2, OWN), (.10, 2.45, GOLD, OWN), (.11, 2.52, GOLD3, OWN), (.05, 2.60, GOLD, OWN), (0, 2.66, GOLD3, OWN)], 14); bake(k, .5, .5); k.done('clock')
if want('armor'):
    k = NEW(); S1 = lambda p, *a: mix(STEEL2, mix(STEEL, WHITE, .15), smooth(.35 + .5 * sn(p.y * 3 + p.x))); rbox(k, (0, .06, 0), (.60, .06, .48), .04, WAL); rbox(k, (0, .125, 0), (.53, .02, .41), .015, GOLD)
    for s in (-1, 1): lump(k, (s * .20, .22, .10), (.15, .10, .24), S1, power=2.8, seg=18, rings=10); tube(k, [(s * .20, .24, .02), (s * .20, .56, 0)], lambda u: .13 + .02 * u, lambda u: mix(STEEL2, STEEL, u), OWN, 14); ringt(k, .15, .42, .028, GOLD, (s * .20, 0), 18)
    lump(k, (0, .86, 0), (.40, .36, .30), S1, power=2.6, seg=30, rings=18); ringt(k, .33, .62, .045, GOLD, n=30); lump(k, (0, .92, .24), (.13, .15, .08), PUR, power=2, seg=16, rings=10)
    for s in (-1, 1): lump(k, (s * .44, 1.02, 0), (.19, .17, .20), S1, power=2.2, seg=18, rings=12); ringt(k, .165, .92, .025, GOLD, (s * .44, 0), 18); tube(k, curve([(s * .46, .95, 0), (s * .52, .76, .10), (s * .44, .64, .26)], 6), lambda u: .10, lambda u: STEEL, OWN, 12); orb(k, (s * .44, .63, .28), .125, mix(STEEL2, STEEL, .4), seg=12)
    spin(k, [(.16, 1.17, STEEL2, OWN), (.30, 1.20, STEEL, OWN), (.355, 1.35, STEEL, OWN), (.345, 1.52, STEEL, OWN), (.26, 1.68, STEEL, OWN), (.10, 1.77, STEEL, OWN), (0, 1.79, STEEL, OWN)], 32); rbox(k, (0, 1.42, .325), (.22, .035, .06), .03, INK); [rbox(k, (0, 1.29 - .055 * i, .34 - .008 * i), (.012 + .04 * (3 - i), .012, .02), .008, INK) for i in range(3)]; tube(k, [(0, 1.20, .335), (0, 1.40, .372)], lambda u: .022, lambda u: GOLD, OWN, 7); ringt(k, .352, 1.50, .028, GOLD, n=30)
    tube(k, curve([(0, 1.76, .06), (0, 1.98, .04), (0, 2.06, -.16), (0, 1.88, -.36), (0, 1.62, -.44)], 14), lambda u: .10 * (1 - .75 * u) + .035, lambda u, q: mix(RED2, RED, .5 + .5 * cs(q * 4 + u * 9)), OWN, 14)
    sh = [(0, .16), (.19, .30), (.24, .52), (.23, .76), (.12, .80), (0, .84), (-.12, .80), (-.23, .76), (-.24, .52), (-.19, .30)]; at = lambda x, y, z: (.46 + x * .9, y + .02, .40 + z - .5 * x * x); plate(k, sh, 0, .05, lambda x, y, z: mix(PUR2, PUR, y), bev=.02, at=at); tube(k, [at(x, y, .045) for x, y in sh + sh[:1]], lambda u: .026, lambda u: GOLD, OWN, 7); orb(k, at(0, .56, .05), (.075, .075, .04), GOLD3, seg=12)
    tube(k, [(-.46, .13, .36), (-.46, 1.62, .36)], lambda u: .030, lambda u: WAL, OWN, 8); spin(k, [(0, 1.60, STEEL2, OWN), (.075, 1.66, STEEL, OWN), (.10, 1.78, WHITE, OWN), (0, 2.02, WHITE, OWN)], 10, (-.46, 0, .36)); bake(k, .5, .5); k.done('armor')

# ================ 말랑이 것: 술래 유령, 등불, 모자, 숨은 눈, 사탕 ================
if want('ghost'):                                # 몸은 입힌 색. 치맛자락은 게임에서 물결친다
    k = NEW(); rows = []; N = 48
    for i in range(27):
        u = i / 26
        if u < .5: a = u / .5 * pi / 2; r, y = sn(a) * .72, .80 + cs(a) * .66
        else: v = (u - .5) / .5; r, y = .72 + .10 * v ** 1.6, .80 - .72 * v
        row = []
        for j in range(N):
            if i == 0 and j: row.append(row[0]); continue
            q = 2 * pi * j / N; v = max(0, (u - .5) / .5); w = 1 + .075 * v ** 2 * cs(q * 7); back = max(0, -cs(q)) ** 2 * v ** 1.5; row.append(k.add((sn(q) * r * w * (1 - .25 * back), y + (.10 * cs(q * 7) * v ** 3) + .12 * back, cs(q) * r * w * .96 - .42 * back), mix(W, dim(W, .80), .9 * v ** 2), TINT))
        rows.append(row)
    k.grid(rows, True); low = [[k.add(k.v[i] * 1.0 + V((-k.v[i].x * t, .10 * t * 4, -k.v[i].z * t)), dim(W, .55 - .2 * t), TINT) for i in rows[-1]] for t in (.12, .5, 1)]; k.out = lambda p: V((0, -1, 0)); k.grid([rows[-1]] + low, True)
    face = lambda a, y, d=0: V((sn(a) * (.72 + d) * (1 - max(0, y - .8) ** 2 * 1.18) ** .5, y, cs(a) * (.70 + d) * (1 - max(0, y - .8) ** 2 * 1.18) ** .5))
    for s in (-1, 1): c = face(s * .34, .93); lump(k, c, (.088, .122, .045), INK, power=2, seg=16, rings=10, yaw=s * .34); orb(k, c + V((-.022, .050, .040)), .030, WHITE, GLOW, 8); c = face(s * .66, .76, -.015); lump(k, c, (.105, .070, .030), lin('#ff9ac0'), power=2, seg=14, rings=8, yaw=s * .66); lump(k, face(s * .92, .62, .10), (.12, .13, .12), W, TINT, power=2, seg=16, rings=10)
    lump(k, face(0, .74, -.01), (.085, .068, .035), lin('#7a1c3c'), power=2, seg=16, rings=9); lump(k, face(0, .715, .012), (.050, .030, .025), lin('#ff6f8f'), power=2, seg=12, rings=7); bake(k, .5, .78, 20, floor=None); k.done('ghost')
if want('brow'):
    k = NEW(); [tube(k, [(s * .13, 1.055, .655), (s * .24, 1.115, .640), (s * .34, 1.14, .600)], lambda u: .026, lambda u: INK, OWN, 8) for s in (-1, 1)]; k.done('brow')
if want('hat'):                                  # 처음 술래가 쓰는 집사 모자와 나비넥타이
    k = NEW(); HB, HB2 = lin('#4b2b86'), lin('#2c1758'); spin(k, [(0, 0, HB2, OWN), (.44, 0, HB2, OWN), (.47, .03, HB, OWN), (.44, .06, HB, OWN), (.27, .07, HB2, OWN), (.255, .20, GOLD, OWN), (.262, .21, HB, OWN), (.29, .50, HB, OWN), (.30, .54, mix(HB, WHITE, .15), OWN), (.26, .56, HB, OWN), (0, .55, HB2, OWN)], 32); ringt(k, .272, .125, .042, GOLD, n=26); orb(k, (0, .13, .29), (.05, .05, .03), SLIME, GLOW, 10); bake(k, .3, .6); k.done('hat')
    k = NEW(); RB = lin('#8a46c8'); [lump(k, (s * .135, 0, 0), (.125, .085, .05), lambda p, x, y, z, s=s: mix(PUR2, PUR3, smooth(.5 + .5 * abs(y) + .3 * s * x)), power=2.2, seg=16, rings=9, roll=0) for s in (-1, 1)]; orb(k, (0, 0, .03), (.05, .06, .05), GOLD, seg=10); k.done('bow')
if want('lantern'):                              # 손잡이가 (0, 0, 0)
    k = NEW(); tube(k, [(sn(q) * .13, -.12 + cs(q) * .12, 0) for q in (-pi * .62 + j / 14 * pi * 1.24 for j in range(15))], lambda u: .020, lambda u: GOLD, OWN, 7); spin(k, [(.0, -.14, GOLD, OWN), (.05, -.16, GOLD3, OWN), (.08, -.20, GOLD, OWN), (.19, -.27, GOLD2, OWN), (.20, -.30, GOLD, OWN), (.15, -.31, GOLD2, OWN)], 6); spin(k, [(.13, -.30, lin('#ffd98a'), GLOW), (.165, -.40, lin('#fff2c0'), GLOW), (.135, -.55, lin('#ffb84a'), GLOW)], 6); spin(k, [(.14, -.54, GOLD2, OWN), (.19, -.56, GOLD, OWN), (.19, -.61, GOLD2, OWN), (.10, -.64, GOLD2, OWN), (0, -.64, GOLD2, OWN)], 6)
    for i in range(6): a = i * pi / 3 + 0; tube(k, [(sn(a) * .145, -.30, cs(a) * .145), (sn(a) * .175, -.42, cs(a) * .175), (sn(a) * .150, -.56, cs(a) * .150)], lambda u: .014, lambda u: GOLD2, OWN, 6)
    k.done('lantern')
if want('eyes'):                                 # 물건으로 변신한 말랑이의 눈. 가운데가 (0, 0, 0)
    k = NEW()
    for s in (-1, 1): lump(k, (s * .155, 0, 0), (.078, .100, .05), INK, power=2, seg=16, rings=10); orb(k, (s * .155 - .022, .042, .040), .028, WHITE, GLOW, 8); orb(k, (s * .155 + .030, -.035, .042), .014, WHITE, GLOW, 6)
    k.done('eyes')
if want('candy'):
    k = NEW(); C1 = lin('#fff3d8'); rows = []; N = 24
    for i in range(15): a = pi * i / 14; rows.append([k.add((cs(a) * .27, sn(a) * sn(q) * .24, sn(a) * cs(q) * .24), mix(W, dim(W, .72), .0) if sn(q * 3 + a * 2.6) > 0 else C1, TGLOW if sn(q * 3 + a * 2.6) > 0 else GLOW) for q in (j / N * 2 * pi for j in range(N))])
    k.grid(rows, True)
    for s in (-1, 1):
        k.out = lambda p, s=s: V((s, 0, 0)); rows = [[k.add((s * (.25 + t * .22), sn(q) * (.05 + .20 * t) * (1 + .18 * cs(q * 6) * t), cs(q) * (.05 + .20 * t) * (1 + .18 * cs(q * 6) * t)), W if (j // 2) % 2 else C1, TGLOW if (j // 2) % 2 else GLOW) for j in range(24) for q in [j / 24 * 2 * pi]] for t in (0, .5, 1)]; k.grid(rows, True); f0 = len(k.f); k.f += [f[::-1] for f in k.f[-48:]]
    k.done('candy')

# ================ 방과 벽 ================
WA = lambda p, *a: mix(PANEL2, PANEL, smooth(p.y * .16 + .15 + .10 * sn(p.x * 6)))
if want('wall'):                                 # 방을 나누는 낮은 벽 한 칸 (너비 1.2). 앞뒤가 같다
    k = NEW(); rbox(k, (0, .62, 0), (.60, .62, .20), .01, PANEL2, cut=4, b=1); rbox(k, (0, .10, 0), (.60, .10, .27), .03, LILAC2, b=1); rbox(k, (0, 1.32, 0), (.60, .10, .30), .07, LILAC, b=2); rbox(k, (0, 1.20, 0), (.60, .035, .25), .02, GOLD)
    for s in (-1, 1): P = [(-.42, .32), (.42, .32), (.42, .92), (.26, 1.02), (0, 1.06), (-.26, 1.02), (-.42, .92)]; plate(k, P, .19, .225, mix(PANEL, PUR3, .25), bev=.02, at=lambda x, y, z, s=s: (x * s, y, z * s)); tube(k, [(x * s, y, s * .222) for x, y in P + P[:1]], lambda u: .022, lambda u: LILAC2, OWN, 6)
    bake(k, .5, .55, 20); k.done('wall')
if want('post'):
    k = NEW(); rbox(k, (0, .14, 0), (.38, .14, .38), .05, LILAC2); rbox(k, (0, .85, 0), (.29, .62, .29), .05, lambda p, x, y, z: mix(STONE2, LILAC, smooth(p.y)), cut=4); rbox(k, (0, 1.52, 0), (.38, .10, .38), .05, LILAC); rbox(k, (0, 1.40, 0), (.33, .04, .33), .02, GOLD); spin(k, [(.20, 1.60, GOLD2, OWN), (.13, 1.66, GOLD, OWN), (.15, 1.72, GOLD, OWN)], 20); orb(k, (0, 1.92, 0), .25, lambda p: GOLD, seg=24) if 0 else orb(k, (0, 1.92, 0), .25, GOLD, seg=24)
    for s in (-1, 1): plate(k, [(-.16, .42), (.16, .42), (.16, 1.18), (-.16, 1.18)], .28, .305, mix(LILAC, WHITE, .25), bev=.02, at=lambda x, y, z, s=s: (x * s, y, z * s)); plate(k, [(-.16, .42), (.16, .42), (.16, 1.18), (-.16, 1.18)], .28, .305, mix(LILAC, WHITE, .25), bev=.02, at=lambda x, y, z, s=s: (z * s, y, -x * s))
    bake(k, .5, .5, 20); k.done('post')
def arch(w, y0, y1, n=18): h = w; return [(-w, y0)] + [(-cs(pi * i / n) * w, y1 - h * .95 + sn(pi * i / n) * h * .95) for i in range(n + 1)] + [(w, y0)]
def bay(name, w, hole, H=8.4, glass=None):
    k = NEW(); hw = 2.3; F = lambda p, *a: mix(mix(PANEL2, dim(PANEL2, .7), .3), PANEL, smooth(.35 + .10 * sn(p.x * 8.2) + .05 * p.y)); A = arch(w, *hole); n = len(A); k.out = lambda p: V((0, 0, 1))
    def quad(x0, y0, x1, y1, nx, ny): k.grid([[k.add((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0), F(V((x0 + (x1 - x0) * i / nx, y0 + (y1 - y0) * j / ny, 0))), OWN) for i in range(nx + 1)] for j in range(ny + 1)])
    quad(-hw, 0, -w, H, 4, 10); quad(w, 0, hw, H, 4, 10); quad(-w, 0, w, hole[0], 6, 3); top = [[k.add((x, y + (H - y) * t, 0), F(V((x, y + (H - y) * t, 0))), OWN) for x, y in A[1:-1]] for t in (0, .3, .7, 1)]; k.grid(top)
    k.out = lambda p: V((0, (hole[0] + hole[1]) / 2, -.2)) - p; k.grid([[k.add((x, y, z), mix(LILAC2, STONE2, .5), OWN) for x, y in A] for z in (0, -.5)]); rbox(k, (0, hole[0] - .08, .10), (w + .28, .09, .24), .05, LILAC)
    tube(k, [(x * 1.06, y + (.06 if y > hole[1] - w else 0), .03) for x, y in A], lambda u: .13, lambda u: LILAC, OWN, 10, flat=.8); tube(k, [(x * .98, y, .02) for x, y in A], lambda u: .05, lambda u: GOLD, OWN, 8); lump(k, (0, hole[1] + .20, .10), (.20, .26, .13), GOLD, power=2.6, seg=16, rings=10)
    for y, h, z, c in ((.16, .16, .12, LILAC2), (1.42, .05, .08, LILAC), (H - .10, .22, .30, LILAC), (H - .42, .07, .16, GOLD)): rbox(k, (0, y, 0), (hw, h, z), .03, c)
    for s in (-1, 1): rbox(k, (s * hw, H / 2, .02), (.24, H / 2, .20), .05, lambda p, x, y, z: mix(STONE2, LILAC, smooth(p.y / 6 + .2)), cut=8); rbox(k, (s * hw, H - .85, .06), (.32, .14, .28), .05, GOLD); P = [(-.34, .34), (.34, .34), (.34, 1.24), (-.34, 1.24)]; (glass and glass > 1) or plate(k, [(x + s * 1.72, y) for x, y in P], 0, .05, mix(PANEL, PUR3, .3), bev=.03)
    for x in (() if glass and glass > 1 else (-.8, 0, .8)): P = [(-.32, .34), (.32, .34), (.32, 1.24), (-.32, 1.24)]; plate(k, [(x + a, y) for a, y in P], 0, .05, mix(PANEL, PUR3, .3), bev=.03)
    if glass:
        for x in ((-w / 3, w / 3) if w > 1 else (0,)): tube(k, [(x, hole[0], -.18), (x, hole[1] - .06 * w, -.18)], lambda u: .045, lambda u: TEAL2 if glass > 1 else LILAC2, OWN, 7)
        for y in ([hole[0] + (hole[1] - w - hole[0]) * t for t in (.33, .66, 1)]): tube(k, [(-w, y, -.18), (w, y, -.18)], lambda u: .045, lambda u: TEAL2 if glass > 1 else LILAC2, OWN, 7, ref=(0, 1, 0))
        tube(k, [(-cs(q) * w * .52, hole[1] - w * .95 + sn(q) * w * .5, -.18) for q in (pi * i / 14 for i in range(15))], lambda u: .04, lambda u: TEAL2 if glass > 1 else LILAC2, OWN, 7)
    bake(k, 1.0, .5, 18, 0); k.done(name)
if want('bay'): bay('bay', 1.22, (1.75, 6.3), glass=1)
if want('gbay'): bay('gbay', 1.72, (.9, 6.9), glass=2)
if want('pane'):                                 # 창에 비친 밤하늘 (높이로 색이 바뀐다. 달은 게임에서)
    k = NEW(); A = arch(1, 0, 1.0, 18); k.out = lambda p: V((0, 0, 1)); k.grid([[k.add((x, y * t, 0), W, TGLOW) for x, y in A] for t in (0, .5, 1)]); k.done('pane')
if want('drape'):                                # 창문 옆 커튼 (왼쪽). 높이 5, 오른쪽은 뒤집는다
    k = NEW(); rows = []; k.out = lambda p: V((0, 0, 1))
    for i in range(21):
        v = i / 20; w = .62 * (1 - .62 * math.exp(-((v - .66) / .13) ** 2)) + .10 * v; x0 = -.10 * math.exp(-((v - .66) / .2) ** 2); rows.append([k.add((x0 + u * w, 5 - v * 5, .10 + .085 * sn(u * 24) * (.5 + .5 * v)), mix(RED2, RED, smooth(.45 + .5 * sn(u * 24))), OWN) for u in (j / 26 for j in range(27))])
    k.grid(rows); k.f += [f[::-1] for f in k.f]; tube(k, [(-.05, 1.66, .22), (.12, 1.60, .28), (.28, 1.66, .20)], lambda u: .07, lambda u: GOLD, OWN, 9); lump(k, (.05, 1.36, .28), (.07, .20, .07), GOLD, power=2, seg=12, rings=9); bake(k, .3, .6, 12, None); k.done('drape')
if want('sconce'):
    k = NEW(); lump(k, (0, 0, .03), (.13, .24, .05), GOLD2, power=2.2, seg=16, rings=10); orb(k, (0, 0, .09), .07, GOLD3, seg=12)
    for s in (-1, 1): tube(k, curve([(0, -.04, .08), (s * .12, -.16, .22), (s * .26, -.10, .30), (s * .27, .04, .30)], 9), lambda u: .026, lambda u: GOLD, OWN, 8); spin(k, [(0, .03, GOLD2, OWN), (.10, .06, GOLD, OWN), (.11, .09, GOLD3, OWN), (0, .08, GOLD2, OWN)], 14, (s * .27, 0, .30)); candle(k, (s * .27, .08, .30), .26, .05)
    k.done('sconce')
if want('frame'):                                # 벽에 걸린 유령 초상화
    k = NEW(); Q = [(sn(q) * .62, cs(q) * .80) for q in (-2 * pi * j / 32 for j in range(32))]; plate(k, Q, 0, .05, lin('#2f2358'), bev=.02); tube(k, [(x, y, .06) for x, y in Q + Q[:1]], lambda u: .085, lambda u: mix(GOLD2, GOLD, .5 + .5 * sn(u * 6.28 * 8)), OWN, 10); lump(k, (0, -.08, .06), (.32, .42, .05), lin('#efe6ff'), power=2.2, seg=22, rings=12)
    for s in (-1, 1): lump(k, (s * .12, .02, .11), (.040, .058, .02), INK, power=2, seg=10, rings=7); lump(k, (s * .21, -.09, .105), (.05, .03, .015), lin('#ff9ac0'), power=2, seg=10, rings=6)
    lump(k, (0, -.10, .11), (.045, .03, .015), INK, power=2, seg=10, rings=6); lump(k, (0, .38, .09), (.20, .05, .05), PUR, power=2.6, seg=14, rings=8); lump(k, (0, .52, .09), (.12, .13, .05), PUR, power=3, seg=14, rings=8); k.done('frame')

# ================ 큰 가구 ================
if want('stairs'):                               # 큰 계단: 너비 7, 깊이 5 (뒤가 -z). 위는 난간이 있는 층계참
    k = NEW(); n = 8; H = 3.3; D = 3.7; MB, MB2 = LILAC, STONE2
    for i in range(n):
        y1 = H * (i + 1) / n; z1 = 2.5 - D * i / n; w = 2.55 + .62 * (1 - i / (n - 1)) ** 1.6; rbox(k, (0, y1 / 2, (z1 - 2.5) / 2), (w, y1 / 2, (z1 + 2.5) / 2), .04, lambda p, x, y, z: mix(MB2, MB, smooth(y * .8 + .5)), cut=1, b=2); d = D / n; rbox(k, (0, y1 + .012, z1 - d / 2 - .02), (1.55, .03, d / 2 + .05), .025, RED, b=1); rbox(k, (0, y1 - H / n / 2, z1 + .015), (1.55, H / n / 2, .03), .02, dim(RED, .82), b=1)
        for s in (-1, 1): rbox(k, (s * 1.42, y1 + .020, z1 - d / 2 - .02), (.09, .03, d / 2 + .055), .02, GOLD, b=1); rbox(k, (s * 1.42, y1 - H / n / 2, z1 + .022), (.09, H / n / 2, .03), .02, GOLD2, b=1)
    path = lambda i, s: V((s * (2.72 + .66 * (1 - i / (n - 1)) ** 1.6 - .32), H * (i + 1) / n, 2.5 - D * (i + .5) / n))
    for s in (-1, 1):
        P = [path(i, s) for i in range(n)] + [V((s * 2.4, H, -2.3))]; tube(k, curve([p + V((0, .98, 0)) for p in P], 40), lambda u: .115, lambda u: mix(GOLD2, GOLD, .7), OWN, 12, ref=(0, 1, 0))
        for i in range(n): p = P[i]; spin(k, [(.07, 0, GOLD2, OWN), (.10, .06, GOLD, OWN), (.05, .16, GOLD, OWN), (.105, .40, GOLD3, OWN), (.05, .66, GOLD, OWN), (.08, .92, GOLD, OWN)], 12, tuple(p))
        p = V((s * 3.02, 0, 2.62 - .34)); rbox(k, p + V((0, .62, 0)), (.32, .62, .32), .06, LILAC); rbox(k, p + V((0, 1.30, 0)), (.40, .08, .40), .05, GOLD); spin(k, [(.22, 1.38, GOLD2, OWN), (.13, 1.46, GOLD, OWN)], 18, tuple(p)); orb(k, p + V((0, 1.72, 0)), .30, GOLD, seg=24)
    bake(k, .7, .45, 20); k.done('stairs')
if want('column'):                               # 푸른 불꽃이 타는 대리석 기둥 (둘레 .62). 불꽃은 게임에서
    k = NEW(); rbox(k, (0, .14, 0), (.58, .14, .58), .05, LILAC2); N = 60; rows = [[k.add((sn(q) * r, y, cs(q) * r), mix(STONE2, LILAC, smooth(.5 + .5 * cs(q * 12)) * .7 + .3 * y / 2.4), OWN) for q in (j / N * 2 * pi for j in range(N)) for r in [R * (1 - .06 * (.5 - .5 * cs(q * 12)))]] for y, R in ((.28, .50), (.36, .44), (.8, .425), (1.4, .415), (2.0, .405), (2.1, .43))]; k.out = lambda p: V((p.x, 0, p.z)); k.grid(rows, True)
    ringt(k, .44, .33, .06, GOLD, n=30); spin(k, [(.42, 2.08, GOLD, OWN), (.50, 2.16, GOLD, OWN), (.42, 2.26, GOLD2, OWN), (.30, 2.36, GOLD, OWN), (.62, 2.62, GOLD, OWN), (.70, 2.78, GOLD3, OWN), (.62, 2.82, GOLD, OWN), (.52, 2.72, IRON2, OWN), (0, 2.66, IRON2, OWN)], 32); bake(k, .6, .5); k.done('column')
def books(k, x0, x1, y, z, h, d, rr, gap=0):
    x = x0; BC = [lin(c) for c in ('#b3283c', '#2f7f96', '#5a3a9e', '#c98a2a', '#3f8f5a', '#8a3a6a', '#3b5fc4', '#e0c08a')]
    while x < x1 - .05:
        w = rr.uniform(.05, .10); hh = h * rr.uniform(.68, .98); c = rr.choice(BC)
        if x + w * 2 > x1: break
        if rr.random() < .06: x += .16; continue
        rbox(k, (x + w, y + hh / 2, z), (w * .94, hh / 2, d * rr.uniform(.85, 1)), .022, lambda p, X, Y, Z, c=c, hh=hh: GOLD if False else c, b=1); [rbox(k, (x + w, y + hh * t, z + d * .98), (w * .95, .014, .012), .006, GOLD, b=1) for t in ((.18, .82) if rr.random() < .5 else ())]; x += w * 2 + .004
if want('shelf'):                                # 벽에 붙은 책장: 너비 4.2, 깊이 1.24, 둥근 머리
    k = NEW(); rr = random.Random(5); w1 = wood(WAL, WAL2, 1.2); rbox(k, (0, .16, 0), (2.08, .16, .60), .05, WAL2)
    for x in (-2.0, 0, 2.0): rbox(k, (x, 1.75, -.04), (.10, 1.60, .52), .04, w1, cut=6)
    rbox(k, (0, 1.75, -.50), (2.05, 1.6, .06), .02, dim(WAL2, .55))
    for y in (.36, 1.32, 2.26): rbox(k, (0, y, -.03), (1.98, .055, .52), .03, WAL3); [books(k, x0, x1, y + .055, -.05, .84, .34, rr) for x0, x1 in ((-1.88, -.12), (.12, 1.88))]
    A = lambda c: [(c - 1.06, 3.12)] + [(c - cs(pi * i / 14) * 1.06, 3.12 + sn(pi * i / 14) * .72) for i in range(15)] + [(c + 1.06, 3.12)]
    for c in (-1.0, 1.0): plate(k, A(c)[::-1], -.54, .50, lambda x, y, z: mix(WAL2, WAL, smooth(y - 2.9)), bev=.06); tube(k, [(x, y, .50) for x, y in A(c)[1:-1]], lambda u: .075, lambda u: WAL3, OWN, 10); lump(k, (c, 3.42, .52), (.16, .16, .06), GOLD, power=2, seg=16, rings=9)
    rbox(k, (0, 3.14, .02), (2.1, .07, .60), .04, GOLD); [orb(k, (x, 3.34, .42), .12, GOLD3, seg=14) for x in (-2.0, 0, 2.0)]; bake(k, .5, .4, 16); k.done('shelf')
if want('shelf2'):                               # 가운데 놓인 낮은 책장: 너비 5, 깊이 1.56, 양쪽에서 꺼낸다
    k = NEW(); rr = random.Random(9); w1 = wood(WAL, WAL2, 1.2); rbox(k, (0, .14, 0), (2.48, .14, .76), .05, WAL2); [rbox(k, (x, 1.08, 0), (.09, .92, .70), .04, w1, cut=5) for x in (-2.38, -.8, .8, 2.38)]; rbox(k, (0, 1.05, 0), (2.36, .9, .05), .02, dim(WAL2, .5)); rbox(k, (0, 2.04, 0), (2.5, .09, .78), .05, WAL3); rbox(k, (0, 1.93, 0), (2.44, .035, .74), .02, GOLD)
    for y in (.32, 1.10): rbox(k, (0, y, 0), (2.36, .05, .70), .03, WAL3); [books(k, x0, x1, y + .05, s * .36, .68, .28 * s, rr) for s in (1, -1) for x0, x1 in ((-2.28, -.9), (-.7, .7), (.9, 2.28))]
    spin(k, [(.14, 2.13, GOLD2, OWN), (.16, 2.18, GOLD, OWN), (.05, 2.24, GOLD, OWN), (.05, 2.32, GOLD, OWN)], 14, (-1.7, 0, 0)); orb(k, (-1.7, 2.60, 0), .30, TEAL, seg=20); tube(k, [(-1.7 + sn(q) * .36, 2.60 + cs(q) * .36, 0) for q in (.4 + j / 14 * 4.4 for j in range(15))], lambda u: .026, lambda u: GOLD, OWN, 7); [lump(k, (-1.7 + a, 2.60 + b, c), (.11, .08, .06), LEAF, power=2, seg=10, rings=7) for a, b, c in ((-.10, .10, .25), (.14, -.05, .23), (.0, -.18, .22))]
    [rbox(k, (1.5 + x, 2.13 + y, 0), (.30 - .03 * i, .055, .22), .02, c, yaw=a) for i, (x, y, a, c) in enumerate(((0, .055, .2, PUR), (.02, .165, -.2, RED), (-.01, .275, .4, TEAL)))]; candle(k, (1.5, 2.46, 0), .20, .06); bake(k, .5, .42, 16); k.done('shelf2')
if want('fire'):                                 # 벽난로: 너비 3.4, 깊이 1.6. 불은 게임에서
    k = NEW(); BR, BR2 = lin('#8d6a8e'), lin('#5f4470'); rbox(k, (0, .10, .1), (1.68, .10, .72), .05, STONE2)
    for s in (-1, 1): rbox(k, (s * 1.22, 1.05, 0), (.42, .95, .58), .07, lambda p, x, y, z: mix(BR2, STONE, smooth(.5 + .4 * n3(p.x * 3, p.y * 5, p.z * 3))), cut=6); rbox(k, (s * 1.22, 1.92, .08), (.47, .09, .60), .04, GOLD)
    P = [(-.84, 1.10)] + [(-cs(pi * i / 14) * .84, 1.10 + sn(pi * i / 14) * .50) for i in range(1, 14)] + [(.84, 1.10), (.84, 1.96), (-.84, 1.96)]; plate(k, P[::-1], -.4, .50, STONE, bev=.03); rbox(k, (0, .9, -.52), (.9, .95, .08), .02, IRON2); rbox(k, (0, 2.16, .04), (1.70, .13, .72), .07, LILAC); rbox(k, (0, 2.90, -.20), (1.22, .62, .44), .10, lambda p, x, y, z: mix(BR2, STONE, smooth(y * .5 + .5)), taper=.18); lump(k, (0, 1.80, .56), (.20, .22, .10), GOLD, power=2.2, seg=16, rings=10)
    [tube(k, [(x, .32 + dy, z), (x2, .32 + dy, z2)], lambda u: .10, lambda u: mix(WAL2, WAL, u), OWN, 9, ref=(0, 1, 0)) for x, z, x2, z2, dy in ((-.5, .05, .5, -.1, 0), (-.45, -.2, .45, .15, .12), (-.3, .2, .35, -.25, .24))]
    [candle(k, (x, 2.29, .1), h, .07) for x, h in ((-1.35, .34), (-1.15, .22), (1.3, .28))]; orb(k, (.72, 2.47, .05), .19, ORG, seg=16); tube(k, [(.72, 2.62, .05), (.75, 2.74, .05)], lambda u: .03, lambda u: LEAF2, OWN, 6); bake(k, .6, .45, 18); k.done('fire')
if want('table'):                                # 긴 식탁: 너비 7.4, 깊이 2.5, 높이 1.2
    k = NEW(); w1 = wood(WAL3, WAL, 1); Q = [(math.copysign(abs(cs(q)) ** .55, cs(q)) * 3.66, math.copysign(abs(sn(q)) ** .55, sn(q)) * 1.22) for q in (2 * pi * j / 56 for j in range(56))]
    plate(k, Q, 1.02, 1.20, lambda x, y, z: mix(WAL2, mix(WAL, WAL3, .5 + .5 * sn(y * 9 + 1.4 * sn(x * 1.2))), smooth((z - 1.05) * 9)), bev=.05, at=lambda x, y, z: (x, z, -y)); tube(k, [(x, 1.11, -y) for x, y in Q + Q[:1]], lambda u: .055, lambda u: GOLD2, OWN, 8, ref=(0, 1, 0))
    for x in (-2.2, 2.2): spin(k, [(.62, 0, WAL2, OWN), (.60, .08, WAL, OWN), (.24, .22, WAL, OWN), (.17, .5, WAL3, OWN), (.30, .74, WAL, OWN), (.18, .9, WAL, OWN), (.40, 1.02, WAL2, OWN)], 24, (x, 0, 0))
    rbox(k, (0, 1.215, 0), (3.2, .02, .52), .015, RED); [rbox(k, (0, 1.222, s * .46), (3.2, .02, .045), .012, GOLD) for s in (-1, 1)]
    for x in (-1.9, 1.7):                       # 세 갈래 촛대
        spin(k, [(0, 1.24, GOLD2, OWN), (.22, 1.24, GOLD, OWN), (.20, 1.29, GOLD3, OWN), (.05, 1.36, GOLD, OWN), (.08, 1.52, GOLD3, OWN), (.04, 1.62, GOLD, OWN), (.10, 1.80, GOLD, OWN)], 16, (x, 0, 0)); candle(k, (x, 1.80, 0), .34, .055); [(tube(k, curve([(x, 1.56, 0), (x + s * .16, 1.50, 0), (x + s * .32, 1.58, 0), (x + s * .33, 1.70, 0)], 8), lambda u: .03, lambda u: GOLD, OWN, 8), spin(k, [(0, 1.68, GOLD, OWN), (.09, 1.72, GOLD3, OWN), (0, 1.72, GOLD, OWN)], 12, (x + s * .33, 0, 0)), candle(k, (x + s * .33, 1.71, 0), .28, .05)) for s in (-1, 1)]
    TP = lin('#7fd6bc'); spin(k, [(0, 1.24, TP, OWN), (.20, 1.24, GOLD, OWN), (.34, 1.36, TP, OWN), (.37, 1.50, TP, OWN), (.28, 1.66, TP, OWN), (.17, 1.70, GOLD, OWN), (.15, 1.75, TP, OWN), (.05, 1.80, TP, OWN), (.05, 1.86, GOLD, OWN), (0, 1.89, GOLD, OWN)], 24, (-.2, 0, .02)); tube(k, curve([(.12, 1.42, .02), (.28, 1.48, .02), (.34, 1.64, .02), (.46, 1.70, .02)], 8), lambda u: .07 - .03 * u, lambda u: TP, OWN, 9); tube(k, [(-.50 - .17 * sn(q), 1.50 + .15 * cs(q), .02) for q in (pi * j / 9 for j in range(10))], lambda u: .032, lambda u: TP, OWN, 8)
    for x, s in ((-2.7, 1), (-1.2, 1), (.4, 1), (1.9, 1), (-2.4, -1), (-.9, -1), (.7, -1), (2.5, -1)): spin(k, [(0, 1.21, WHITE, OWN), (.16, 1.21, WHITE, OWN), (.27, 1.245, WHITE, OWN), (.275, 1.255, GOLD, OWN), (.17, 1.225, CREAM, OWN), (0, 1.225, CREAM, OWN)], 22, (x, 0, s * .82))
    spin(k, [(0, 1.23, GOLD2, OWN), (.10, 1.24, GOLD, OWN), (.05, 1.32, GOLD, OWN), (.40, 1.40, GOLD, OWN), (.42, 1.43, GOLD3, OWN), (0, 1.40, GOLD, OWN)], 24, (.85, 0, 0)); rr = random.Random(2); [orb(k, (.85 + sn(i * 2.4) * .19 * (i > 0) * (1 if i < 6 else .5), 1.50 + (.16 if i > 5 else 0), cs(i * 2.4) * .19 * (i > 0)), .12, rr.choice([RED, LEAF, ORG, GOLD, PUR3]), seg=12) for i in range(9)]
    bake(k, .6, .5, 18); k.done('table')
if want('board'):                                # 그릇장: 너비 3.4, 깊이 1.4
    k = NEW(); w1 = wood(WAL3, WAL, 1.2, 2); rbox(k, (0, .62, 0), (1.66, .56, .62), .07, w1, cut=6); rbox(k, (0, 1.22, .02), (1.70, .07, .68), .04, WAL3); [rbox(k, (x, .06, z), (.12, .08, .12), .04, GOLD) for x in (-1.45, 1.45) for z in (-.45, .45)]
    for x in (-1.08, 0, 1.08): rbox(k, (x, .62, .62), (.46, .42, .03), .02, WAL); rbox(k, (x, .62, .645), (.36, .32, .02), .015, WAL3); orb(k, (x + .30, .64, .69), .045, GOLD, seg=10)
    P = [(-1.6, 1.26), (1.6, 1.26), (1.6, 2.5), (1.2, 2.78), (.6, 2.86), (0, 3.02), (-.6, 2.86), (-1.2, 2.78), (-1.6, 2.5)]; plate(k, P, -.62, -.44, w1 if 0 else (lambda x, y, z: mix(WAL2, WAL, smooth(y - 1.2))), bev=.05); [rbox(k, (0, y, -.22), (1.5, .04, .26), .025, WAL3) for y in (1.86, 2.40)]; [rbox(k, (s * 1.52, 1.9, -.24), (.06, .66, .28), .03, WAL) for s in (-1, 1)]
    ax = (V((1, 0, 0)), V((0, .25, .97)), V((0, -.97, .25))); [spin(k, [(0, 0, WHITE, OWN), (.17, .01, WHITE, OWN), (.24, .05, lin(c), OWN), (.25, .065, GOLD, OWN), (.16, .035, WHITE, OWN), (0, .03, WHITE, OWN)], 20, (x, y, -.36), ax=ax) for y in (2.14, 1.55) for x, c in zip((-1.1, -.37, .37, 1.1), ('#4f9ae0', '#b98cff', '#4fc8a8', '#ffb84a'))]
    [spin(k, [(0, 2.44, WHITE, OWN), (.08, 2.44, WHITE, OWN), (.12, 2.60, WHITE, OWN), (.10, 2.60, CREAM, OWN), (0, 2.48, CREAM, OWN)], 14, (x, 0, -.18)) for x in (-.8, -.3, .3, .8)]; candle(k, (-1.3, 1.29, .1), .32, .08); candle(k, (1.32, 1.29, .15), .24, .08); bake(k, .6, .45, 18); k.done('board')
if want('fountain'):                             # 온실 분수 (둘레 1.75). 물은 게임에서
    k = NEW(); ST = lambda y: mix(STONE2, STONE, smooth(y * 1.6 + .1)); spin(k, [(1.74, 0, ST(0), OWN), (1.72, .12, ST(.1), OWN), (1.58, .20, ST(.2), OWN), (1.56, .52, ST(.5), OWN), (1.74, .60, STONE, OWN), (1.75, .72, WHITE and STONE, OWN), (1.66, .78, STONE, OWN), (1.44, .76, STONE, OWN), (1.40, .55, STONE2, OWN), (0, .40, TEAL2, OWN)], 48)
    for i in range(12): a = i * pi / 6; lump(k, (sn(a) * 1.60, .36, cs(a) * 1.60), (.13, .15, .08), STONE, power=2, seg=12, rings=8, yaw=a)
    spin(k, [(.34, .40, STONE2, OWN), (.30, .60, STONE, OWN), (.17, .80, STONE, OWN), (.17, 1.10, STONE, OWN), (.30, 1.22, STONE, OWN), (.78, 1.38, STONE, OWN), (.88, 1.50, STONE, OWN), (.80, 1.54, STONE, OWN), (.30, 1.42, TEAL2, OWN), (.16, 1.46, STONE, OWN), (.13, 1.70, STONE, OWN), (.24, 1.80, GOLD, OWN), (.10, 1.86, GOLD, OWN)], 36)
    rows = []; k.out = lambda p: p - V((0, 2.15, 0))       # 꼭대기의 초승달
    tube(k, [(cs(q) * .32 + .06, 2.18 + sn(q) * .32, 0) for q in (.75 + j / 20 * 4.8 for j in range(21))], lambda u: .13 * sn(pi * u) ** .8 + .004, lambda u: GOLD3, OWN, 12); bake(k, .6, .45); k.done('fountain')
def bush(k, x, z, y, n, L, r=.34, tone=0):
    for i in range(n): a = i * 2.4 + x * 3; t = (i + .5) / n; e = 1.25 - 1.05 * t; d = V((sn(a) * cs(e), sn(e), cs(a) * cs(e))); st = V((x, y, z)); m = st + d * L * .5; tube(k, [st, m], lambda u: .02, lambda u: LEAF2, OWN, 5); leaf(k, m, d, L * .62, L * .27, lambda u, s: mix(mix(LEAF2, LEAF, .25 + .7 * u), LEAF3 if tone == 0 else TEAL, .5 if abs(s) < .3 else .18), bendy=.8, n=6, cup=.28)
def bloom(k, p, r, c): [lump(k, V(p) + V((sn(a) * r * .75, 0, cs(a) * r * .75)), (r * .55, r * .30, r * .55), c, power=2, seg=10, rings=6) for a in (j * 2 * pi / 5 for j in range(5))]; orb(k, V(p) + V((0, r * .16, 0)), r * .36, GOLD, seg=10)
if want('bed'):                                  # 꽃밭 상자: 너비 3.8, 깊이 1.7
    k = NEW(); rbox(k, (0, .30, 0), (1.88, .30, .83), .07, lambda p, x, y, z: mix(TERRA2, TERRA, smooth(y * .5 + .5)), cut=3); rbox(k, (0, .62, 0), (1.92, .07, .87), .05, mix(TERRA, CREAM, .25)); rbox(k, (0, .66, 0), (1.72, .06, .68), .02, SOIL)
    rr = random.Random(3); [bush(k, x, z, .68, 9, L, tone=t) for x, z, L, t in ((-1.4, .1, .72, 0), (-.5, -.2, .92, 1), (.45, .15, .80, 0), (1.35, -.1, .85, 1))]; [bloom(k, (rr.uniform(-1.6, 1.6), .95 + rr.random() * .25, rr.uniform(-.6, .6)), .17, c) for c in [lin('#b98cff'), CREAM, lin('#8f6bf0'), lin('#ffb84a')] * 3]; bake(k, .5, .45, 16); k.done('bed')
if want('palm'):                                 # 온실 구석의 큰 잎
    k = NEW(); spin(k, [(0, 0, STONE2, OWN), (.42, 0, STONE2, OWN), (.58, .50, STONE, OWN), (.64, .56, STONE, OWN), (.56, .62, STONE, OWN), (0, .56, SOIL, OWN)], 28)
    for i in range(13):
        a = i * 2.4; t = i / 12; e = 1.35 - .85 * t; L = 2.3 - .8 * t; d = V((sn(a) * cs(e), sn(e), cs(a) * cs(e))); p = [V((0, .56, 0)) + d * L * u + V((0, -.55 * L * u * u * cs(e), 0)) for u in (0, .3, .6)]; tube(k, curve(p, 6), lambda u: .045 - .02 * u, lambda u: LEAF2, OWN, 6); leaf(k, p[-1], (p[-1] - p[-2]), .95, .42, lambda u, s: mix(mix(LEAF2, LEAF, .3 + .6 * u), LEAF3, .5 if abs(s) < .3 else 0), bendy=.9, n=10, cup=.25, notch=.35)
    bake(k, .7, .45, 14); k.done('palm')
if want('crates'):                               # 나무 상자 더미: 너비 2.7
    k = NEW()
    def crate(c, h, yaw, tone=0):
        c = V(c); w = wood(mix(WAL3, GOLD, .15 + tone), WAL, 2); X = V((cs(yaw), 0, -sn(yaw))); Z = V((sn(yaw), 0, cs(yaw))); rbox(k, c, (h * .95, h * .95, h * .95), .02, w, yaw=yaw, cut=5, b=2)
        for a in (-1, 1):
            for b in (-1, 1): rbox(k, c + X * (a * h * .92) + Z * (b * h * .92), (h * .13, h, h * .13), .03, WAL3, b=1, yaw=yaw); rbox(k, c + V((0, a * h * .9, 0)) + Z * (b * h * .93), (h, h * .12, h * .11), .03, WAL3, b=1, yaw=yaw); rbox(k, c + V((0, a * h * .9, 0)) + X * (b * h * .93), (h * .11, h * .12, h), .03, WAL3, b=1, yaw=yaw)
        for s in (-1, 1): rbox(k, c + Z * (s * h * .95), (h * 1.1, h * .11, h * .06), .02, WAL3, b=1, yaw=yaw, roll=.78 * s); rbox(k, c + X * (s * h * .95), (h * .06, h * .11, h * 1.1), .02, WAL3, b=1, yaw=yaw, pitch=.78 * s)
    crate((-.62, .62, -.55), .62, .04); crate((.66, .56, -.62), .56, -.12, .1); crate((-.10, .52, .72), .52, .18, .15); crate((-.05, 1.72, -.5), .50, .3, .08); lump(k, (.86, .40, .62), (.42, .42, .40), lambda p, x, y, z: mix(lin('#b99a6a'), lin('#e6cf9e'), smooth(.5 + .5 * y)), power=2.4, seg=20, rings=12, bump=.05); tube(k, circ(.16, .80, 14, (.86, .62)), lambda u: .035, lambda u: RED, OWN, 7, ref=(0, 1, 0)); lump(k, (.86, .90, .62), (.17, .11, .15), lin('#e6cf9e'), power=2, seg=12, rings=7); bake(k, .6, .42, 18); k.done('crates')
if want('robe'):                                 # 옷장: 너비 3, 깊이 1.4
    k = NEW(); w1 = wood(PUR, PUR2, .8); rbox(k, (0, .14, 0), (1.46, .14, .66), .05, GOLD2); rbox(k, (0, 1.56, 0), (1.40, 1.36, .60), .08, lambda p, x, y, z: mix(PUR2, PUR, smooth(.4 + .4 * y + .1 * sn(p.x * 18))), cut=6); P = [(-1.5, 2.86), (1.5, 2.86), (1.44, 3.08), (.8, 3.22), (0, 3.52), (-.8, 3.22), (-1.44, 3.08)]; plate(k, P, -.62, .68, PUR3, bev=.06); tube(k, [(x, y, .68) for x, y in P[2:]], lambda u: .055, lambda u: GOLD, OWN, 8); lump(k, (0, 3.14, .70), (.18, .18, .07), GOLD3, power=2, seg=16, rings=9)
    for s in (-1, 1): Q = [(s * .68 + x, y) for x, y in ((-.52, .46), (.52, .46), (.52, 2.35), (.3, 2.6), (0, 2.68), (-.3, 2.6), (-.52, 2.35))]; plate(k, Q, .58, .64, PUR3, bev=.03); tube(k, [(x, y, .645) for x, y in Q + Q[:1]], lambda u: .035, lambda u: GOLD, OWN, 7); orb(k, (s * .10, 1.55, .72), .075, GOLD3, seg=12)
    bake(k, .6, .5, 18); k.done('robe')
if want('piano'):                                # 그랜드 피아노: 너비 2.7, 깊이 2.3. 건반이 앞(+z)
    k = NEW(); BK, BK2 = lin('#3a2f66'), lin('#241c46'); Q = [(-1.3, -.55), (1.3, -.55), (1.3, .1)] + [(1.3 - 1.25 * u - .10 * sn(u * 6.28), .1 + .98 * smooth(u)) for u in (i / 12 for i in range(1, 12))] + [(-.55, 1.12), (-1.05, 1.05), (-1.3, .7)]; plate(k, Q, .72, 1.12, lambda x, y, z: mix(BK2, BK, smooth((z - .7) * 3)), bev=.05, at=lambda x, y, z: (x, z, -y)); tube(k, [(x, 1.10, -y) for x, y in Q + Q[:1]], lambda u: .04, lambda u: GOLD, OWN, 7, ref=(0, 1, 0))
    [leg(k, x, z, .74, .085) for x, z in ((-1.1, .4), (1.1, .4), (-.7, -.85))]; rbox(k, (0, .82, .82), (1.32, .08, .32), .04, BK); rbox(k, (0, .915, .86), (1.16, .025, .24), .012, WHITE); [rbox(k, (-1.12 + .0933 * i * 1.0, .945, .78), (.030, .03, .15), .01, INK, b=1) for i in range(25) if i % 7 not in (2, 6)]; [rbox(k, (s * 1.25, .95, .84), (.075, .14, .30), .05, BK) for s in (-1, 1)]
    rbox(k, (0, 1.36, .36), (.62, .22, .025), .02, GOLD2, pitch=-.3); rbox(k, (0, 1.38, .40), (.42, .17, .012), .008, CREAM, pitch=-.3); q = .75; plate(k, [(x, y) for x, y in Q if y > -.2] + [], 0, .06, lambda x, y, z: mix(BK, PUR2, .4), bev=.02, at=lambda x, y, z: (-1.28 + (x + 1.3) * cs(q) + z * sn(q), 1.16 + (x + 1.3) * sn(q) + z * cs(q), -y)) if 0 else None
    [candle(k, (x, 1.12, z), h, .06) for x, z, h in ((-.95, .1, .26), (-1.08, -.12, .18))]; rbox(k, (.35, 1.17, -.1), (.26, .045, .2), .02, RED, yaw=.3); bake(k, .6, .5, 18); k.done('piano')
if want('cand'):                                 # 바닥에 놓인 촛불 무리
    k = NEW(); [candle(k, p, h, r) for p, h, r in (((0, 0, 0), .42, .085), ((.19, 0, .06), .26, .075), ((-.13, 0, .15), .18, .07))]; spin(k, [(0, 0, CREAM, OWN), (.22, 0, CREAM, OWN), (.20, .02, CREAM, OWN), (0, .03, CREAM, OWN)], 14); k.done('cand')
if want('bat'):
    k = NEW(); BT, BT2 = lin('#5b3f9a'), lin('#36246a'); lump(k, (0, 0, 0), (.16, .17, .15), BT, power=2, seg=16, rings=10); [spin(k, [(.055, 0, BT, OWN), (.035, .09, BT, OWN), (0, .15, BT2, OWN)], 8, (s * .08, .13, 0)) for s in (-1, 1)]; [orb(k, (s * .06, .03, .14), .028, GOLD3, GLOW, 8) for s in (-1, 1)]
    for s in (-1, 1): k.out = lambda p: V((0, 1, 0)); f0 = len(k.f); k.grid([[k.add((s * (.12 + u * .52), .03, -.12 + .10 * sn(u * 3.1) + t * (.26 - .20 * u) - (.05 * sn(u * 9.4) if t else 0)), mix(BT, BT2, u), OWN) for u in (i / 8 for i in range(9))] for t in (0, .5, 1)]); k.f += [f[::-1] for f in k.f[f0:]]
    k.done('bat')
if not only:
    HARD = 'chair trunk lamp books clock wall post bay gbay stairs shelf shelf2 fire table board crates robe piano column armor'.split()
    R = dict(pumpkin=.55, pot=.5, barrel=.85, chair=.5, sofa=.46, trunk=.7, lamp=.62, vase=.38, books=.85, cauldron=.55, clock=.5, armor=.45, ghost=.72, hat=.7, lantern=.8, post=.5, bay=.45, gbay=.5, stairs=.6, column=.5, shelf=.75, shelf2=.8, fire=.5, table=.36, board=.42, fountain=.5, bed=.4, palm=.8, crates=.9, robe=.7, piano=.7, sconce=.6, frame=.5, drape=.8, cand=.7)
    for n, r in R.items(): finish(n, r, n in HARD)
else:
    for o in list(bpy.data.objects): finish(o.name, 1, True)
print('줄인 뒤:', ' '.join(f'{o.name} {sum(len(p.vertices) - 2 for p in o.data.polygons)}' for o in bpy.data.objects)); save(out); pack(out)
