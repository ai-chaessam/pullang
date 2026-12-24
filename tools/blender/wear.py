# 말랑이가 입는 것들(모자, 얼굴, 등)을 빚는다.  실행: python tools/blender/wear.py public/models/wear.glb [이름…]
# 말랑이 몸(malang.py)과 같은 자리에 빚어서, 몸에 그대로 겹쳐 그리면 맞는다. 아이템 목록은 public/js/core/wear.js
# uv.x: 1 제 색, 0 몸 색, 2 제 색으로 빛남, 3 반들반들.  uv.y 표시(MOVE)가 있는 곳은 움직인다(날개, 프로펠러, 태엽)
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shapes import *
from mathutils import Matrix
out = sys.argv[1]; only = sys.argv[2:]; want = lambda n: not only or n in only
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(5)
H, W, D, Y0 = 1.10, .80, .63, .27; Q = D / W; C0 = V((0, .42, 0)); SHINE = 3
OV = (V((1, 0, 0)), V((0, 1, 0)), V((0, 0, Q)))                 # 몸처럼 앞뒤로 납작한 축
def prof(y):
    if y >= H or y <= 0: return 0
    if y > Y0: return max(0, 1 - ((y - Y0) / (H - Y0)) ** 2.15) ** .5
    return 1 - .13 * ((Y0 - y) / Y0) ** 2
def field(p): r = prof(p.y); return 9 if r <= 0 else math.hypot(p.x / W, p.z / D) / r
def skin(p, lift=0):                                            # 몸 가운데에서 p 쪽으로 나가 겉면과 만나는 곳(에서 lift 만큼 바깥)
    p = V(p); d = (p - C0).normalized(); a, b = 0, 1.6
    for _ in range(24):
        m = (a + b) / 2
        if field(C0 + d * m) < 1: a = m
        else: b = m
    return C0 + d * (a + lift)
def nrm(p):
    d = (V(p) - C0).normalized(); a = d.cross(V((0, 1, 0))); a = a.normalized() if a.length > .01 else V((1, 0, 0)); b = a.cross(d).normalized(); e = .012
    n = (skin(p + a * e) - skin(p - a * e)).cross(skin(p + b * e) - skin(p - b * e)).normalized(); return n if n.dot(d) > 0 else -n
face = lambda x, y, up=0: V((x, y, D * math.sqrt(max(.001, prof(y) ** 2 - (x / W) ** 2)) + up))

class K(Clay):
    def __init__(s): super().__init__(lambda p: p); s.mv = set(); s.t0 = 0
    def move(s): s.mv |= set(range(s.t0, len(s.v)))
    def mark(s): s.t0 = len(s.v)
    def rot(s, M, o=(0, 0, 0)): o = V(o); s.v[s.t0:] = [o + M @ (p - o) for p in s.v[s.t0:]]
    def shift(s, d): s.v[s.t0:] = [p + V(d) for p in s.v[s.t0:]]
    def done(s, name):
        super().done(name); m = bpy.data.objects[name].data; uv = m.uv_layers.active
        for l in m.loops:
            if l.vertex_index in s.mv: uv.data[l.index].uv = (s.u[l.vertex_index], 1)
RX, RY, RZ = (lambda a: Matrix.Rotation(a, 3, 'X')), (lambda a: Matrix.Rotation(a, 3, 'Y')), (lambda a: Matrix.Rotation(a, 3, 'Z'))
def end(k, name, dark=.55, dist=.5, rays=18): bake(k, dist, dark, rays, warm=.08); k.done(name)
dome = lambda n: [math.sin((1 - i / n) * pi / 2) for i in range(1, n + 1)]
# 몸을 따라 덮는 껍데기. edge(각도) 는 끝나는 높이, lift(t, 각도) 는 두께, col(t, 각도, 점)
def shell(k, edge, lift, col, m=OWN, seg=40, n=12, lip=.05, top=0):
    k.out = lambda p: p - C0; rows = [[k.add((0, H + lift(0, 0) + top, 0), col(0, 0, V((0, H, 0))), m)] * seg]
    for i in range(1, n + 1):
        t = i / n; row = []
        for j in range(seg):
            a = j / seg * 2 * pi; e = edge(a); y = e + (H - e) * cs(t * pi / 2) ** 1.05; r = prof(min(y, H - .0005)); L = lift(t, a); p = V((sn(a) * W * r, y, cs(a) * D * r)); q = p + nrm(p) * L + V((0, top * (1 - t) ** 2, 0)); row.append(k.add(q, col(t, a, q), m))
        rows.append(row)
    if lip:                                                     # 끝을 안으로 말아 넣는다
        row = []
        for j in range(seg): a = j / seg * 2 * pi; e = edge(a); r = prof(e); p = V((sn(a) * W * r, e, cs(a) * D * r)); row.append(k.add(p + nrm(p) * lift(1, a) * .35 + V((0, -lip * .4, 0)), dim(col(1, a, p), .6), m))
        rows.append(row)
    k.grid(rows, True)
def band(k, ys, r, col, m=OWN, seg=44, off=0, flat=1):          # 몸 둘레를 도는 띠. ys(각도) 는 높이
    P = [];
    for i in range(seg + 1): a = i / seg * 2 * pi; y = ys(a); q = prof(y); p = V((sn(a) * W * q, y, cs(a) * D * q)); P.append(p + nrm(p) * off)
    ring(k, P[:-1], r, col, m, flat)
def ring(k, P, r, col, m=OWN, flat=1, sec=8):                    # 닫힌 관
    n = len(P); rows = []; mid = sum(P, V((0, 0, 0))) / n
    for i in range(n):
        d = (P[(i + 1) % n] - P[i - 1]).normalized(); o = P[i] - mid; o = (o - d * o.dot(d)).normalized(); b = d.cross(o); rows.append([k.add(P[i] + (o * cs(q) * flat + b * sn(q)) * (r(i / n) if callable(r) else r), col(i / n, q) if callable(col) else col, m) for q in (j / sec * 2 * pi for j in range(sec))])
    rows.append(rows[0]); st = len(k.f); k.out = lambda p: p; k.grid(rows, True)
    f = k.f[st]; nn = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]])
    if nn.dot(k.v[f[0]] - P[0]) < 0: k.f[st:] = [g[::-1] for g in k.f[st:]]
# 앞면이 도톰한 조각. pts 는 반시계 방향의 모양, at(u, v, h) 는 자리
def puff(k, pts, at, th, col, m=OWN, rings=3, back=.0, O=None):
    n = len(pts); cx = sum(p[0] for p in pts) / n; cy = sum(p[1] for p in pts) / n; f = col if callable(col) else lambda *_: col; mid = V(at(cx, cy, -.2)); k.out = lambda p: p - mid; rows = [[k.add(at(cx, cy, th), f(cx, cy, 0), m)] * n]
    for i in range(1, rings + 1): t = sn(i / rings * pi / 2); rows.append([k.add(at(cx + (u - cx) * t, cy + (v - cy) * t, th * math.sqrt(max(0, 1 - t * t))), f(cx + (u - cx) * t, cy + (v - cy) * t, t), m) for u, v in pts])
    rows.append([k.add(at(u, v, back), dim(f(u, v, 1), .7), m) for u, v in pts]); k.grid(rows, True)
polar = lambda n, f, a0=pi / 2: [(cs(a0 + i / n * 2 * pi) * f(i), sn(a0 + i / n * 2 * pi) * f(i)) for i in range(n)]
star = lambda R, r=.52, n=5: polar(n * 4, lambda i: R * (1 - (1 - r) * (abs(((i % 4) + 2) % 4 - 2) / 2) ** .8))
def onskin(at, spin=0):                                         # 몸 겉면에 붙는 자리
    p = skin(at); n = nrm(p); x = V((0, 1, 0)).cross(n).normalized(); y = n.cross(x).normalized(); c, s = cs(spin), sn(spin)
    def f(u, v, h): q = p + x * (u * c - v * s) + y * (u * s + v * c); return skin(q) + nrm(q) * h
    return f
C = {n: lin(c) for n, c in dict(white='#fffaf0', cream='#fff0cc', peach='#ffcfa0', black='#1c1a22', yellow='#ffcf1f', gold='#ffb81c', gold2='#d98200', orange='#ff8a1f', red='#f0432b', teal='#16b89a', teal2='#0d7f78', blue='#2f8ff5', navy='#23407f', sky='#bfe6ff', green='#5cbf3a', leaf='#2f9440', brown='#7a4522', tan='#d9a35c', purple='#8a4fe0', lime='#b5e13a', rice='#fffdf4').items()}

# ---------------------------------------------------------------- 머리
if want('bunny'):                                               # 토끼 귀
    k = K(); pts = [skin(V((sn(a) * .8, .42 + cs(a) * .8, -.02)), .012) for a in (-1.12 + 2.24 * i / 16 for i in range(17))]; tube(k, pts, lambda u: .042, lambda u: C['yellow'], OWN, 9, 1.5)
    for s in (-1, 1):
        b = V((s * .25, 1.0, -.02)); P = curve([b, b + V((s * .06, .3, .0)), b + V((s * .13, .60, -.02)), b + V((s * .17, .84, .02))] if s < 0 else [b, b + V((.06, .3, 0)), b + V((.14, .55, .02)), b + V((.33, .64, .10)), b + V((.47, .50, .17))], 16); rows = []; k.out = lambda p: p - b
        for i, p in enumerate(P):
            u = i / 16; w = .155 * (sn(pi * min(1, .20 + u * .80) ** .9) ** .62) + .004; d = (P[min(16, i + 1)] - P[max(0, i - 1)]).normalized(); X = d.cross(V((0, 0, 1))).normalized() * -1; Z = X.cross(d).normalized(); Z = Z if Z.z > 0 else -Z; row = []
            for j in range(24): q = j / 24 * 2 * pi; x, z = cs(q), sn(q); cup = .055 * (1 - x * x) if z > 0 else 0; row.append(k.add(p + X * (x * w) + Z * (z * .062 * min(1, w * 9) - cup), C['peach'] if z > .3 and abs(x) < .62 and .10 < u < .88 else C['white'], OWN))
            rows.append(row)
        e = k.add(P[-1] + (P[-1] - P[-2]) * .3, C['white']); rows.append([e] * 24); st = len(k.f); k.grid(rows, True)
        f = k.f[st]; nn = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]])
        if nn.dot(k.v[f[0]] - P[0]) < 0: k.f[st:] = [g[::-1] for g in k.f[st:]]
        k.ball(b + V((0, .01, 0)), (.10, .06, .10), C['yellow'], OWN, 14, 8)
    end(k, 'bunny')
if want('cloud'):                                               # 구름 모자: 구름 위에 무지개
    k = K(); col = lambda p, x, y, z: mix(lin('#a9d8ff'), C['white'], smooth(.62 + y * .75))
    for i, (cc, a, b) in enumerate([('#f0432b', .0, 0), ('#ffb01f', .055, 0), ('#ffe23a', .11, 0), ('#38c46a', .165, 0), ('#3f8cf5', .22, 0)]): R = .50 - a; tube(k, [V((cs(q) * R, 1.06 + sn(q) * R, -.10)) for q in (pi * j / 22 for j in range(23))], lambda u: .031, (lambda c: lambda u: c)(lin(cc)), OWN, 8)
    for x, y, z, r in [(0, 1.05, .02, .33), (-.33, .99, .04, .27), (.34, 1.0, .02, .28), (-.17, 1.0, .24, .25), (.18, .985, .25, .24), (-.18, 1.0, -.24, .25), (.18, 1.01, -.25, .26), (-.55, .93, .0, .17), (.56, .94, -.02, .18), (0, .95, .36, .17)]: lump(k, (x, y, z), (r, r * .88, r), col, power=2, seg=16, rings=10)
    end(k, 'cloud', .7, .4)
if want('horn'):                                                # 도깨비 뿔: 호랑이 무늬 띠와 뿔 두 개
    k = K(); tiger = lambda u, q: C['black'] if sn(u * 2 * pi * 9 + 1.2 * sn(q)) > .45 else C['orange']; band(k, lambda a: .85 + .035 * cs(a), .078, tiger, seg=110, off=.02, flat=.6)
    for s in (-1, 1):
        a = V((s * .30, .97, .13)); P = curve([a, a + V((s * .07, .17, .02)), a + V((s * .10, .33, .01)), a + V((s * .06, .47, -.02))], 32); tube(k, P, lambda u: .135 * (1 - u) ** .8 + .012, lambda u: mix(C['yellow'], C['cream'], u) if (u * 6.5) % 1 < .62 else mix(C['orange'], C['yellow'], u * .7), SHINE, 16)
    end(k, 'horn')
if want('shroom'):                                              # 버섯 모자
    k = K(); RD = lin('#f2542a'); cap = lambda t: (.80 * sn(t * pi / 2) ** .82, .92 + .52 * cs(t * pi / 2) ** 1.1); P = [(0, 1.44, C['orange'], OWN)] + [(*cap(i / 11), mix(C['orange'], RD, smooth(i / 11 * 1.4)), OWN) for i in range(1, 12)]; P += [(.80, .87, mix(RD, C['black'], .12), OWN), (.74, .845, C['cream'], OWN), (.60, .88, dim(C['cream'], .9), OWN), (.40, .93, dim(C['cream'], .72), OWN)]
    spin(k, P, 44, (0, 0, -.02), ax=(V((1, 0, 0)), V((0, 1, 0)), V((0, 0, .90))))
    for i, (a, t, r) in enumerate([(0, .02, .17), (.35, .62, .15), (-.75, .66, .12), (1.45, .70, .15), (-1.85, .60, .16), (2.6, .64, .14), (-2.75, .88, .09), (.92, .93, .085), (-.2, .93, .08), (2.05, .92, .09), (-1.3, .95, .08)]):
        def at(u, v, h, a=a, t=t):
            if t < .1: rr = math.hypot(u, v) / .8; aa = math.atan2(u, v); tt = math.asin(min(.99, rr) ** (1 / .82)) * 2 / pi
            else: aa = a + u / cap(t)[0]; tt = min(1, t - v / .98)
            rr, y = cap(tt); q = V((sn(aa) * rr, y, cs(aa) * rr * .9 - .02)); return q + (q - V((0, .75, 0))).normalized() * (h + .004)
        puff(k, polar(18, lambda i, r=r: r), at, .035, C['cream'], back=-.02)
    end(k, 'shroom', .5, .45)
if want('beanie'):                                              # 털방울 모자
    k = K(); st = [C['teal'], C['cream'], C['yellow'], C['teal'], C['teal2']]; col = lambda t, a, p: mix(dim(st[min(4, int(t * 5.6))], .84), st[min(4, int(t * 5.6))], .5 + .5 * cs(a * 30)); shell(k, lambda a: .80, lambda t, a: .045 + .085 * sn(pi * min(1, t * 1.02)) ** .8 + .018 * abs(cs(a * 15)), col, seg=120, n=16, lip=0, top=.14)
    P = [(-.02, .735), (.020, .72), (.050, .75), (.066, .81), (.076, .87), (.078, .92), (.055, .955), (.0, .96)]; k.out = lambda p: p - V((0, p.y, 0)); rows = []
    for o, y in P: r = prof(y); rows.append([k.add(V((sn(a) * (W * r + .045 + o * (.82 + .40 * abs(cs(a * 14)))), y, cs(a) * (D * r + .045 + o * (.82 + .40 * abs(cs(a * 14)))))), mix(dim(C['cream'], .72), C['white'], abs(cs(a * 14))), OWN) for a in (j / 112 * 2 * pi for j in range(112))])
    k.grid(rows, True); lump(k, (0, 1.38, 0), (.20, .195, .20), lambda p, x, y, z: mix(C['yellow'], C['white'], .35 + .4 * random.random()), power=2, bump=.26, seg=26, rings=16); end(k, 'beanie', .5, .3)
if want('gimbap'):                                              # 김밥 모자
    k = K(); k.mark(); R = .40; Y = 1.24
    def rice(x, y): return mix(C['rice'], lin('#e9e2cf'), .5 + .5 * sn(x * 61 + 3 * sn(y * 47)) * sn(y * 57))
    prof2 = [(R * .80, .20), (R * .93, .185), (R, .13), (R, -.13), (R * .93, -.185), (R * .80, -.20)]; k.out = lambda p: p - V((0, Y, 0)); SW = lin('#1d3a2a'); rows = [[k.add(V((cs(a) * r, Y + sn(a) * r, z)), mix(SW, C['black'], .5 + .5 * sn(a * 23 + z * 30)), SHINE if abs(z) < .19 else OWN) for a in (j / 40 * 2 * pi for j in range(40))] for r, z in prof2]; k.grid(rows, True)
    for sg in (1, -1):
        rows = [[k.add(V((cs(a) * r, Y + sn(a) * r, sg * (.20 + .012 * sn(r * 40 + a * 7)))), rice(cs(a) * r, sn(a) * r), OWN) for a in (j / 40 * 2 * pi for j in range(40))] for r in (R * .80, R * .62, R * .44, R * .26, R * .10)]; c = k.add(V((0, Y, sg * .2)), C['rice']); rows.append([c] * 40); k.out = lambda p, sg=sg: V((0, 0, sg)); k.grid(rows, True)
        for x, y, w, h, c in [(-.10, .055, .062, .062, C['yellow']), (.075, .10, .085, .045, lin('#ffe06a')), (.105, -.02, .055, .06, C['orange']), (.03, -.115, .075, .05, lin('#c4532c')), (-.10, -.075, .062, .05, C['green']), (.0, .0, .045, .045, lin('#fff3df'))]: lump(k, (x * sg * 1.28, Y + y * 1.28, sg * .205), (w * 1.28, h * 1.28, .04), lambda p, X, YY, Z, c=c: mix(c, C['white'], .12 * YY), power=3.2, seg=14, rings=8)
    k.rot(RX(-.10) @ RZ(.12), (0, .95, 0)); k.shift((0, -.07, 0)); end(k, 'gimbap', .6, .3)
if want('propel'):                                              # 프로펠러 모자
    k = K(); pan = [C['yellow'], C['teal'], C['orange'], C['blue']]; shell(k, lambda a: .84, lambda t, a: .078, lambda t, a, p: pan[int(((a + 2 * pi / 16) % (2 * pi)) / (2 * pi / 8)) % 4], seg=64, n=9)
    rows = []; k.out = lambda p: V((0, 1, .2)); f0 = len(k.f)
    for r in range(6): t = r / 5; rows.append([k.add(V((sn(a) * (W * prof(.85) + .03 + t * .13), .885 - .10 * t - .05 * t * t + .03 * cs(a * 1.6), cs(a) * (D * prof(.85) + .03 + t * .30 * cs(a * .92)))), mix(C['orange'], C['red'], t * .4), OWN) for a in (-1.25 + 2.5 * j / 20 for j in range(21))])
    k.grid(rows); g = k.f[f0:]; k.f += [q[::-1] for q in g]
    spin(k, [(.085, 1.13, C['red'], OWN), (.075, 1.17, C['red'], OWN), (.026, 1.19, C['white'], SHINE), (.022, 1.33, C['white'], SHINE)], 14); k.mark()
    for s in (-1, 1):
        rows = []; k.out = lambda p: V((0, 1, 0)); f0 = len(k.f)
        for i in range(9): u = i / 8; w = .115 * sn(pi * (.12 + .80 * u)) ** .6; tw = .55 * s; rows.append([k.add(V((s * (.03 + u * .40), 1.345 + e * w * sn(tw) * 1.0, e * w * cs(tw))), C['yellow'] if u < .72 else C['red'], SHINE) for e in (-1, -.5, 0, .5, 1)])
        k.grid(rows); g = k.f[f0:]; k.f += [q[::-1] for q in g]
    k.ball((0, 1.35, 0), (.062, .062, .062), C['red'], SHINE, 14, 9); k.move(); end(k, 'propel', .65, .3)
if want('cakehat'):                                             # 딸기 케이크 모자
    k = K(); R = .44; b = .94; sp = lin('#f7c45f'); JAM = lin('#ff4a32'); wob = lambda q, y: 1
    spin(k, [(R * .96, b, dim(C['tan'], .8), OWN), (R, b + .03, sp, OWN), (R, b + .115, sp, OWN), (R * 1.015, b + .118, C['white'], OWN), (R * 1.015, b + .15, C['white'], OWN), (R, b + .153, JAM, SHINE), (R, b + .185, JAM, SHINE), (R, b + .188, sp, OWN), (R, b + .27, sp, OWN)], 40, (0, 0, -.02))
    dr = lambda a: .10 + .07 * (sn(a * 5 + .6) + .6 * sn(a * 9 + 2)); k.out = lambda p: p - V((0, b + .2, 0)); rows = []
    for i, (r, y) in enumerate([(0, .345), (R * .5, .345), (R * .86, .34), (R * 1.0, .315), (R * 1.055, .27), (R * 1.06, None), (R * 1.0, 'e')]):
        rows.append([k.add(V((sn(a) * r, b + (y if isinstance(y, float) else .27 - max(.03, dr(a)) - (0 if y is None else .035)), cs(a) * r - .02)), C['white'], SHINE) for a in (j / 60 * 2 * pi for j in range(60))] if r else [k.add((0, b + y, -.02), C['white'], SHINE)] * 60)
    k.grid(rows, True)
    def berry(x, y, z, s):
        c = V((x, y, z)); k.mark(); lump(k, c, (s, s * 1.18, s), lambda p, X, Y, Z: mix(JAM, lin('#e0261a'), .5 - .5 * Y), SHINE, power=2, seg=22, rings=14)
        for i in range(22): Y = .75 - 1.5 * (i + .5) / 22; q = i * 2.4; w = math.sqrt(1 - Y * Y) * s; lump(k, c + V((sn(q) * w, Y * s * 1.18, cs(q) * w)), (.011, .018, .011), lambda *_: C['yellow'], OWN, power=2, seg=6, rings=4)
        k.v[k.t0:] = [c + V(((p.x - c.x) * (1 - .32 * max(0, (p.y - c.y) / s)), p.y - c.y, (p.z - c.z) * (1 - .32 * max(0, (p.y - c.y) / s)))) for p in k.v[k.t0:]]
        for j in range(6): a = j / 6 * 2 * pi; leaf(k, c + V((0, -s * 1.02, 0)), (cs(a), .10, sn(a)), s * .95, s * .32, lambda *_: C['leaf'], bendy=-.6, n=5)
    for j in range(8): a = j / 8 * 2 * pi + .2; spin(k, [(.082, b + .33, C['white'], OWN), (.088, b + .365, C['white'], OWN), (.052, b + .41, C['white'], OWN), (0, b + .455, C['white'], OWN)], 12, (sn(a) * R * .76, 0, cs(a) * R * .76 - .02), wob=lambda q, y: 1 + .12 * cs(q * 5 + y * 30))
    berry(0, b + .50, -.02, .165); end(k, 'cakehat', .62, .3)
if want('helmet'):                                              # 카트 헬멧
    k = K(); ed = lambda a: .42 + .36 * smooth((cs(a) - .30) / .42) + .05 * (cs(a) < -.5) * (-cs(a) - .5); BL, OR = lin('#1f6fe0'), C['orange']
    col = lambda t, a, p: BL
    shell(k, ed, lambda t, a: .085, col, SHINE, 72, 18, lip=.06); n = 72; P = []
    for j in range(n): a = j / n * 2 * pi; e = ed(a); r = prof(e); p = V((sn(a) * W * r, e, cs(a) * D * r)); P.append(p + nrm(p) * .075)
    ring(k, P, .030, C['black'], OWN)
    for w, cc, up in ((.135, C['white'], .092), (.085, C['yellow'], .099)):       # 가운데 줄무늬
        k.out = lambda p: p - C0; k.grid([[k.add(skin(C0 + V((e * w * 1.25, cs(th), -sn(th)))) + nrm(skin(C0 + V((0, cs(th), -sn(th))))) * (up - .004 * e * e), cc, SHINE) for e in (-1, -.5, 0, .5, 1)] for th in (-.86 + 2.36 * i / 22 for i in range(23))])
    k.out = lambda p: p - V((0, .7, 0)); rows = []                # 위로 젖힌 앞가리개
    for i in range(6): t = i / 5; y = .80 + .15 * t; rows.append([k.add(skin(V((sn(a) * W * .9, y, cs(a) * D)), .115 + .15 * t), mix(lin('#ff8a1a'), lin('#ffd63a'), t), SHINE) for a in (-1.05 + 2.1 * j / 24 for j in range(25))])
    f0 = len(k.f); k.grid(rows); k.f += [q[::-1] for q in k.f[f0:]]
    for s in (-1, 1): p = skin((s * .8, .74, .22), .10); lump(k, p, (.045, .075, .075), lambda *_: C['yellow'], SHINE, power=2, seg=14, rings=8)
    for s in (-1, 1): puff(k, star(.15), (lambda s: lambda u, v, h: (lambda q: skin(q, .09 + h))(V((s * .8, .64, -.18)) + V((0, v, -u * s))))(s), .02, C['yellow'], SHINE)
    end(k, 'helmet', .55, .4)
if want('octohat'):                                             # 문어 모자: 아기 문어가 머리를 안고 있다
    k = K(); A, B2 = lin('#ff6a2a'), lin('#ffb25a'); lump(k, (0, 1.27, -.03), (.33, .31, .31), lambda p, x, y, z: mix(A, lin('#ff8a3c'), smooth(.4 + y * .7)), SHINE, power=2.15, seg=28, rings=18)
    for i in range(8):
        a = (i + .5) / 8 * 2 * pi; ph = i * 1.7; P = []
        for j in range(15):
            u = j / 14; y = 1.09 - u * (.50 if cs(a) < .4 else .30); aa = a + .22 * sn(u * 5 + ph) * u; r = prof(max(.05, min(y, 1.085))); p = V((sn(aa) * W * r, y, cs(aa) * D * r)); lift = .055 + .13 * smooth((u - .72) / .28); P.append((p + nrm(p) * lift) + V((0, .13 * smooth((u - .74) / .26), 0)))
        tube(k, P, lambda u: .082 * (1 - u) ** .7 + .020, lambda u, q: mix(A, B2, .15 + u * .5), SHINE, 10)
    for s in (-1, 1):
        lump(k, (s * .125, 1.265, .245), (.062, .078, .045), lambda *_: C['black'], SHINE, power=2, seg=14, rings=9); k.ball((s * .125 + .018, 1.298, .285), (.022, .024, .016), C['white'], GLOW, 9, 6); lump(k, (s * .225, 1.185, .20), (.045, .028, .03), lambda *_: C['yellow'], OWN, power=2, seg=10, rings=6)
    lump(k, (0, 1.185, .285), (.040, .040, .035), lambda p, x, y, z: C['yellow'] if x * x + y * y > .35 else C['black'], OWN, power=2, seg=16, rings=10); end(k, 'octohat', .6, .35)
if want('ghost'):                                               # 유령 보자기
    k = K(); ed = lambda a: (.70 if cs(a) > .35 else .70 - .42 * smooth((.35 - cs(a)) / .75)) + .035 * cs(a * 8 + .4); W1, W2 = lin('#f4f7ff'), lin('#b9c6f2')
    shell(k, ed, lambda t, a: .045 + .055 * t * t * (1 + .55 * cs(a * 8 + .4)), lambda t, a, p: mix(W1, W2, .12 + .5 * t ** 2 * (.5 - .5 * cs(a * 8 + .4))), OWN, 96, 18, lip=.03)
    tube(k, curve([(0, 1.08, -.02), (0, 1.28, -.04), (.05, 1.44, -.06), (.17, 1.50, -.06), (.22, 1.41, -.05)], 16), lambda u: .30 * (1 - u) ** 1.7 + .035, lambda u: W1, OWN, 18)
    for s in (-1, 1): puff(k, polar(16, lambda i: .062 * (1 + .28 * abs(sn(pi / 2 + i / 16 * 2 * pi)))), lambda u, v, h, s=s: skin(face(s * .15 + u, .90 + v), .058 + h), .012, C['black'], OWN)
    puff(k, [(cs(q) * .062, sn(q) * .062) for q in (pi + pi * i / 10 for i in range(11))] + [(.03, .008), (0, .012), (-.03, .008)], lambda u, v, h: skin(face(u, .825 + v), .062 + h), .01, C['orange'], OWN)
    for s in (-1, 1): puff(k, polar(12, lambda i: .034), lambda u, v, h, s=s: skin(face(s * .255 + u * 1.4, .845 + v), .062 + h), .008, C['peach'], OWN)
    end(k, 'ghost', .62, .35)
if want('knight'):                                              # 황금 투구
    k = K(); ed = lambda a: .36 + .42 * smooth((cs(a) - .52) / .22); G, G2 = C['gold'], C['gold2']
    shell(k, ed, lambda t, a: .070 + (.020 if abs(((a + pi) % (2 * pi)) - pi) < .06 else 0), lambda t, a, p: mix(G, G2, .10 + .35 * smooth((.6 - p.y) / .4)), SHINE, 80, 18, lip=.05)
    P = []
    for j in range(80): a = j / 80 * 2 * pi; e = ed(a); r = prof(e); p = V((sn(a) * W * r, e, cs(a) * D * r)); P.append(p + nrm(p) * .070)
    ring(k, P, .034, lin('#ffe07a'), SHINE); band(k, lambda a: .815, .034, lin('#ffe07a'), SHINE, 60, .075, .8)
    puff(k, [(-.05, .14), (-.05, -.10), (0, -.17), (.05, -.10), (.05, .14), (0, .17)], lambda u, v, h: skin(face(u, .735 + v), .085 + h), .03, G, SHINE)
    for j in range(12):
        a = (j + .5) / 12 * 2 * pi; r = prof(.815); p = V((sn(a) * W * r, .815, cs(a) * D * r)); p += nrm(p) * .11; lump(k, p, (.026, .026, .026), lambda *_: C['white'], SHINE, power=2, seg=8, rings=6)
    crest = lambda th, up: skin(C0 + V((0, cs(th), -sn(th))), .07 + up)
    for i in range(13):                                          # 깃털 볏
        u = i / 12; th = -.42 + 2.05 * u; q = crest(th, .02); d = (q - C0).normalized(); d = (d + V((0, 0, -.35))).normalized(); L = .19 + .13 * sn(pi * min(1, u * .95 + .12)); lump(k, q + d * L * .8, (.050 + .02 * sn(pi * u), L, .072), lambda p, x, y, z, i=i: mix(lin('#ff3d2a') if i % 2 else lin('#ff7a22'), C['yellow'], .35 * smooth(y)), OWN, power=2, seg=12, rings=9, roll=math.atan2(d.z, d.y))
    tube(k, [crest(-.62 + 2.4 * i / 16, .02) for i in range(17)], lambda u: .050, lambda u: lin('#ffe07a'), SHINE, 9); end(k, 'knight', .5, .35)

# ---------------------------------------------------------------- 얼굴
def temple(k, s, x, y, col, m=OWN, r=.017):                       # 안경다리: 몸 옆을 따라 뒤로
    P = [];
    for i in range(12): a = math.asin(x / W) * 1.08 + i / 11 * (2.0 - math.asin(x / W)); q = prof(y + .02 * i / 11); p = V((s * sn(a) * W * q, y + .02 * i / 11, cs(a) * D * q)); P.append(p + nrm(p) * (.045 - .025 * i / 11))
    tube(k, P, lambda u: r, lambda u: col, m, 7)
if want('glasses'):                                             # 동그란 안경
    k = K(); G = lin('#ffc83a'); Rr = .148
    for s in (-1, 1):
        o = face(s * .262, .505); n = nrm(o); n = V((n.x * .55, 0, n.z)).normalized(); x = V((0, 1, 0)).cross(n).normalized(); c = o + n * .062; ring(k, [c + (x * cs(q) + V((0, 1, 0)) * sn(q)) * Rr for q in (j / 32 * 2 * pi for j in range(32))], .0195, G, SHINE, 1, 9)
        for w, (a0, a1), rr in (((.0), (2.0, 2.62), .105), ((.0), (2.85, 3.02), .105)): tube(k, [c + (x * cs(q) + V((0, 1, 0)) * sn(q)) * rr for q in (a0 + (a1 - a0) * i / 6 for i in range(7))], lambda u: .0105 * sn(pi * (.15 + .7 * u)) ** .5, lambda u: C['white'], GLOW, 6)
        temple(k, s, .40, .53, G, SHINE)
    a, b = face(-.115, .52, .072), face(.115, .52, .072); tube(k, curve([a, (0, .555, face(0, .55).z + .085), b], 10), lambda u: .017, lambda u: G, SHINE, 8); end(k, 'glasses', .75, .2)
if want('starglass'):                                           # 별 선글라스
    k = K(); Y = lin('#ffc21a')
    for s in (-1, 1):
        o = face(s * .265, .505); n = nrm(o); n = V((n.x * .6, 0, n.z)).normalized(); x = V((0, 1, 0)).cross(n).normalized(); c = o + n * .058; at = lambda u, v, h: c + x * u + V((0, 1, 0)) * v + n * h
        big = star(.205, .60); puff(k, big, at, .034, Y, SHINE, back=-.02); puff(k, star(.150, .60), lambda u, v, h: at(u, v, h + .024), .014, lambda u, v, t: mix(lin('#3a2a8c'), lin('#ff7a2a'), smooth(.5 - v * 4.2)), SHINE)
        puff(k, [(-.075, .035), (-.045, .035), (-.015, .075), (-.045, .075)], lambda u, v, h: at(u, v, h + .040), .006, C['white'], GLOW, 2); temple(k, s, .44, .53, Y, SHINE, .021)
    a, b = face(-.10, .53, .055), face(.10, .53, .055); tube(k, curve([a, (0, .555, face(0, .55).z + .06), b], 10), lambda u: .024, lambda u: Y, SHINE, 8); end(k, 'starglass', .8, .2)
if want('mustache'):                                            # 멋쟁이 콧수염
    k = K(); c0, c1 = lin('#6b3a18'), lin('#a8662c')
    for s in (-1, 1): P = [skin(face(s * x, y), .035 + .01 * sn(i)) for i, (x, y) in enumerate((q.x, q.y) for q in curve([(.005, .452, 0), (.070, .442, 0), (.135, .405, 0), (.205, .402, 0), (.248, .445, 0), (.222, .482, 0), (.192, .462, 0)], 20))]; tube(k, P, lambda u: .056 * (sn(pi * min(1, .20 + .80 * u ** .8))) ** .9 + .010, lambda u, q: mix(c0, c1, .5 + .5 * sn(q * 5 + u * 9)), OWN, 12)
    end(k, 'mustache', .8, .15)
if want('sticker'):                                             # 반짝 볼 스티커
    k = K()
    for x, y, r, sp, c in [(-.47, .36, .088, .2, C['yellow']), (.47, .36, .088, -.2, C['yellow']), (-.60, .47, .045, -.3, lin('#41d8c0')), (.60, .47, .045, .3, lin('#41d8c0')), (-.36, .255, .042, .5, C['orange']), (.36, .255, .042, -.5, C['orange'])]: f = onskin(face(x, y), sp); puff(k, star(r * 1.30, .56), lambda u, v, h: f(u, v, h + .004), .008, C['white'], OWN); puff(k, star(r, .54), lambda u, v, h: f(u, v, h + .012), .022, lambda u, v, t, c=c: mix(C['white'], c, .45 + .55 * t), SHINE)
    end(k, 'sticker', .85, .1)
if want('patch'):                                               # 해적 안대
    k = K(); L, B = lin('#5a3420'), C['black']; band(k, lambda a: .60 - .115 * sn(a + .15) * 1.0, .024, L, OWN, 64, .012, .55)
    c = (.265, .50); puff(k, [(-.135, .09), (-.145, .04), (-.11, -.06), (-.05, -.115), (.0, -.13), (.05, -.115), (.115, -.06), (.145, .03), (.13, .08), (.06, .10), (-.06, .11)][::1], lambda u, v, h: skin(face(c[0] + u, c[1] + v), .050 + h), .030, lin('#2a2440'), SHINE, back=.0)
    P = [skin(face(c[0] + u, c[1] + v), .058) for u, v in polar(28, lambda i: .118)]; puff(k, star(.066, .55), lambda u, v, h: skin(face(c[0] + u, c[1] - .012 + v), .078 + h), .012, C['yellow'], SHINE); end(k, 'patch', .75, .15)

# ---------------------------------------------------------------- 등
if want('windup'):                                              # 태엽
    k = K(); G, G2 = lin('#ffc22e'), C['gold2']; z0 = -.60; k.mark(); y0 = .60
    ax = (V((1, 0, 0)), V((0, 0, -1)), V((0, 1, 0))); spin(k, [(.13, .0, G2, SHINE), (.13, .035, G, SHINE), (.05, .055, G, SHINE), (.045, .20, G, SHINE), (.075, .215, G, SHINE), (.075, .28, G, SHINE), (.0, .30, G, SHINE)], 18, (0, y0, z0), ax=ax)
    for s in (-1, 1): ring(k, [V((s * (.215 + cs(q) * .155), y0 + sn(q) * .170 * (1 - .12 * cs(q)), z0 - .245)) for q in (j / 28 * 2 * pi for j in range(28))], .046, lambda u, q: mix(G, G2, .5 - .5 * cs(q)), SHINE, 1, 10)
    k.move(); end(k, 'windup', .65, .3)
if want('turtle'):                                              # 거북 등딱지
    k = K(); c = V((0, .52, -.40)); GR, DG = lin('#3fae4e'), lin('#1d6e44'); rx, ry, rz = .56, .50, .46
    cells = [(0, 0)] + [(cs(a) * .56, sn(a) * .56) for a in (i / 6 * 2 * pi + pi / 6 for i in range(6))] + [(cs(a) * 1.02, sn(a) * 1.02) for a in (i / 12 * 2 * pi for i in range(12))]; k.out = lambda p: p - V((0, .5, -.2)); rows = []; seg = 60
    def pt(r, a):
        x, y = cs(a) * r, sn(a) * r; d = sorted((math.hypot(x - u, y - v), i) for i, (u, v) in enumerate(cells)); e = d[1][0] - d[0][0]; g = smooth(e / .13); h = math.sqrt(max(0, 1 - (r * .96) ** 2.3)); return V((c.x + x * rx, c.y + y * ry, c.z - (h * rz + .035 * g))), mix(DG, mix(GR, lin('#8fdc5a'), .55 * smooth((e - .1) / .4)), g)
    for i in range(20): r = i / 19 * 1.0; rows.append([k.add(*pt(0, 0), SHINE)] * seg if i == 0 else [k.add(*pt(r, a), SHINE) for a in (j / seg * 2 * pi for j in range(seg))])
    k.grid(rows, True); ring(k, [V((c.x + cs(a) * rx * 1.0, c.y + sn(a) * ry * 1.0, c.z - .075)) for a in (j / 44 * 2 * pi for j in range(44))], .068, lambda u, q: C['cream'], OWN, 1.0, 10)
    for s in (-1, 1): tube(k, [skin(V((s * (.50 - .06 * sn(pi * t)), .86 - .66 * t, .42 * sn(pi * (.06 + .88 * t)) - .08)), .012) for t in (i / 14 for i in range(15))], lambda u: .036, lambda u: C['tan'], OWN, 8, 1.0)
    end(k, 'turtle', .55, .4)
def wing(k, s, P, thick, col, m, at, n=8):                        # 얇은 날개 한 장: 테두리 점 P 를 안으로 줄여 가며 채운다
    cx = sum(p[0] for p in P) / len(P); cy = sum(p[1] for p in P) / len(P)
    for sd in (1, -1):
        k.out = lambda p, sd=sd: V((0, 0, sd)); rows = [[k.add(at(cx, cy, sd * thick * 1.6), col(cx, cy, 0), m)] * len(P)]
        for i in range(1, n + 1): t = i / n; rows.append([k.add(at(cx + (u - cx) * t, cy + (v - cy) * t, sd * thick * (1.6 * (1 - t ** 3) + (.0 if i == n else .3))), col(cx + (u - cx) * t, cy + (v - cy) * t, t), m) for u, v in P])
        k.grid(rows, True)
if want('butterfly'):                                           # 나비 날개
    k = K(); OR, YE, TE, DK = lin('#ff8a1a'), lin('#ffd52e'), lin('#17c4b0'), lin('#2a1f4a')
    up = [(q.x, q.y) for q in curve([(.05, .02, 0), (.16, .34, 0), (.42, .66, 0), (.76, .78, 0), (.93, .62, 0), (.88, .34, 0), (.66, .10, 0), (.36, -.02, 0), (.05, .02, 0)], 40)][:-1]; lo = [(q.x, q.y) for q in curve([(.05, .0, 0), (.34, -.02, 0), (.62, -.08, 0), (.70, -.30, 0), (.56, -.50, 0), (.40, -.47, 0), (.24, -.34, 0), (.05, .0, 0)], 32)][:-1]
    k.mark()
    for s in (-1, 1):
        def at(u, v, h, s=s, zz=0): return V((s * (.03 + u), .62 + v, -.645 - .10 * u - .10 * u * u + zz + h))
        def cu(u, v, t): a = math.atan2(v, u); vein = abs(sn(a * 7)); r = math.hypot(u, v); return DK if t > .90 or (vein < .16 and t > .3) else C['white'] if t > .78 and sn(a * 26) > .2 else mix(YE, OR, smooth(r * 1.15 - .1))
        def cl(u, v, t): d = math.hypot(u - .47, v + .27); return DK if t > .88 else C['white'] if d < .055 else DK if d < .10 else YE if d < .15 else mix(lin('#8ff0d8'), TE, smooth(math.hypot(u, v) * 1.6))
        wing(k, s, up, .010, cu, SHINE, at, 12); wing(k, s, lo, .010, cl, SHINE, lambda u, v, h: at(u, v, h, zz=.035), 11)
    k.move(); k.mark(); lump(k, (0, .60, -.665), (.055, .20, .055), lambda p, x, y, z: DK, OWN, power=2, seg=12, rings=9); end(k, 'butterfly', .9, .1)
if want('dragon'):                                              # 꼬마 용 날개
    k = K(); SK, BN, ME = lin('#12a58c'), lin('#ffd24a'), lin('#ff9d3a'); k.mark()
    tips = [(.50, .74), (.98, .50), (.92, .04), (.58, -.22)]; el = (.26, .52)
    for s in (-1, 1):
        def at(u, v, h, s=s): return V((s * (.05 + u), .58 + v, -.60 - .16 * u + .10 * sn(u * 3.2) + h))
        P = [(0, .10), (.13, .34), el, tips[0]]; seq = [tips[0], tips[1], tips[2], tips[3], (.05, -.12)]
        for a, b in zip(seq, seq[1:]):
            for i in range(1, 9): t = i / 8; m = V((*a, 0)).lerp(V((*b, 0)), t); q = m.lerp(V((*el, 0)), .30 * sn(pi * t) ** .8); P.append((q.x, q.y))
        P.append((0, 0)); wing(k, s, P, .010, lambda u, v, t: mix(ME, lin('#ffe39a'), smooth(.55 - .7 * (math.hypot(u - .25, v - .4)) + .3 * (1 - t))), OWN, at, 9)
        bone = lambda A, r0, r1: tube(k, curve([at(u, v, 0) for u, v in A], 12), lambda u: r0 + (r1 - r0) * u, lambda u: mix(SK, lin('#4fe0b0'), u * .6), SHINE, 9)
        bone([(-.03, .04), (.12, .32), el], .062, .046); [bone([el, ((el[0] + x) / 2 + .03 * (y > 0), (el[1] + y) / 2 + .06), (x, y)], .040, .014) for x, y in tips]; lump(k, at(el[0], el[1], 0), (.058, .058, .058), lambda *_: SK, SHINE, power=2, seg=12, rings=8)
        tube(k, curve([at(el[0], el[1], 0), at(el[0] - .02, el[1] + .10, 0), at(el[0] + .05, el[1] + .17, 0)], 7), lambda u: .038 * (1 - u) + .006, lambda u: BN, SHINE, 8)
    k.move()
    for i, (y, r) in enumerate([(.99, .085), (.80, .10), (.58, .105), (.36, .095), (.17, .075)]): p = skin((0, y, -.63 if y < .9 else -.42), .0); n = nrm(p); tube(k, [p - n * .02, p + n * r * .9 + V((0, r * .25, 0)), p + n * r * 1.5 + V((0, r * .75, 0))], lambda u, r=r: r * .78 * (1 - u) ** .8 + .008, lambda u: mix(BN, ME, 1 - u), SHINE, 10)
    end(k, 'dragon', .85, .15)

# ---------------------------------------------------------------- 뛸 때 뒤에 남는 것 (색은 게임에서 입힌다)
if want('bit_star'):
    k = K(); [puff(k, star(1, .5) if sg > 0 else star(1, .5)[::-1], lambda u, v, h, sg=sg: V((u, v, sg * h)), .42, W1x, TINT, 4) for sg in (1, -1) for W1x in [(1, 1, 1)]]; k.done('bit_star')
if want('bit_drop'): k = K(); spin(k, [(0, 1.25, (1, 1, 1), TINT), (.14, .95, (1, 1, 1), TINT), (.40, .50, (1, 1, 1), TINT), (.66, .05, (1, 1, 1), TINT), (.70, -.28, (1, 1, 1), TINT), (.52, -.62, (.9, .9, .9), TINT), (.25, -.80, (.8, .8, .8), TINT), (0, -.84, (.8, .8, .8), TINT)], 14); k.done('bit_drop')
if want('bit_jelly'): k = K(); lump(k, (0, .42, 0), (1, .55, 1), lambda p, x, y, z: mix((.72, .72, .72), (1.1, 1.1, 1.1), smooth(.5 + y * .6)), TINT, power=2.7, seg=20, rings=10); k.done('bit_jelly')
if not only:
    R = dict(bunny=.8, cloud=.42, horn=.62, shroom=.5, beanie=.40, gimbap=.55, propel=.7, cakehat=.5, helmet=.5, octohat=.42, ghost=.42, knight=.34, glasses=.6, starglass=.6, mustache=.6, sticker=.6, patch=.6, windup=.6, turtle=.45, butterfly=.46, dragon=.46)
    for n, r in R.items(): finish(n, r)
print('줄인 뒤:', ' '.join(f'{o.name} {sum(len(p.vertices) - 2 for p in o.data.polygons)}' for o in bpy.data.objects)); save(out); pack(out)
