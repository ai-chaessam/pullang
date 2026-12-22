# 말랑이 8마리를 빚어 GLB로 내보낸다.  실행: python tools/blender/malang.py public/models/malang.glb
# 원화: docs/art/1_lineup.webp, 2_turnaround.webp.  몸 틀은 하나고 얼굴, 귀, 몸속 장식만 다르다.
# 좌표는 게임과 같다: x 오른쪽, y 위, z 앞. 내보낼 때만 블렌더 좌표로 바꾼다.
# uv.x = 제 색(1) / 몸 색을 따름(0),  uv.y = 떠다니는 박자(+) 또는 깜빡이는 눈 높이(-)
import bpy, sys, math, random
from mathutils import Vector as V, Matrix
out = sys.argv[1]; pi = math.pi; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
H, W, D, Y0 = 1.10, .80, .63, .27          # 키, 반 너비, 반 깊이, 가장 넓은 높이
C0 = V((0, .42, 0))

def prof(y):                               # 높이 y에서 몸 둘레의 비율
    if y >= H or y <= 0: return 0
    if y > Y0: return max(0, 1 - ((y - Y0) / (H - Y0)) ** 2.15) ** .5
    p = 1 - .13 * ((Y0 - y) / Y0) ** 2
    return p - (.17 * (1 - math.sqrt(1 - ((.1 - y) / .1) ** 2)) if y < .1 else 0)
def field(p):
    r = prof(p.y); return 9 if r <= 0 else math.hypot(p.x / W, p.z / D) / r
def skin(p, s=1):                          # 몸 가운데에서 p 쪽으로 나가 겉면과 만나는 곳
    d = (p - C0).normalized(); a, b = 0, 1.6
    for _ in range(26):
        m = (a + b) / 2
        if field(C0 + d * m) < 1: a = m
        else: b = m
    return C0 + d * a * s
def normal(p):
    d = (p - C0).normalized(); a = d.cross(V((0, 1, 0))); a = a.normalized() if a.length > .01 else V((1, 0, 0)); b = a.cross(d).normalized(); e = .012
    n = (skin(p + a * e) - skin(p - a * e)).cross(skin(p + b * e) - skin(p - b * e)).normalized()
    return n if n.dot(d) > 0 else -n
lin = lambda c: tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)))
mixc = lambda a, b, k: tuple(x + (y - x) * k for x, y in zip(a, b))

class Clay:                                # 점과 면을 모아 한 덩어리로 만든다
    def __init__(s): s.v, s.f, s.c, s.u = [], [], [], []
    def add(s, p, c, own=1, code=0): s.v.append(p); s.c.append(c); s.u.append((own, code)); return len(s.v) - 1
    def grid(s, rows, close=True):         # 줄마다 점 번호가 같은 개수로 든 그물
        for a, b in zip(rows, rows[1:]):
            n = len(a)
            for i in range(n if close else n - 1):
                j = (i + 1) % n; q = []
                for k in (a[i], a[j], b[j], b[i]):
                    if k not in q: q.append(k)
                if len(q) > 2: s.f.append(q)
    def ball(s, c, r, col, own=1, rot=(0, 0, 0), seg=14, rings=9, code=0, fn=None):
        c = V(c); R = Matrix.Rotation(rot[2], 3, 'Z') @ Matrix.Rotation(rot[1], 3, 'Y') @ Matrix.Rotation(rot[0], 3, 'X'); rows = []
        for i in range(rings + 1):
            a = pi * i / rings; row = []
            for j in range(seg):
                if i in (0, rings) and j: row.append(row[0]); continue
                b = 2 * pi * j / seg; p = V((math.sin(a) * math.cos(b), math.cos(a), math.sin(a) * math.sin(b)))
                if fn: p = V(fn(p))
                row.append(s.add(c + R @ V((p.x * r[0], p.y * r[1], p.z * r[2])), col(p) if callable(col) else col, own, code))
            rows.append(row)
        s.grid(rows)
    def tube(s, pts, r, col, own=1, seg=8, code=0):
        pts = [V(p) for p in pts]; rows = []
        for i, p in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = t.cross(V((0, 0, 1)) if abs(t.z) < .9 else V((1, 0, 0))).normalized(); b = t.cross(a); q = r(i / (len(pts) - 1)) if callable(r) else r
            rows.append([s.add(p + (a * math.cos(k / seg * 2 * pi) + b * math.sin(k / seg * 2 * pi)) * q, col, own, code) for k in range(seg)])
        s.grid(rows)
    # 몸 겉면(또는 s배 안쪽)에 붙는 납작하거나 볼록한 조각. poly는 가운데에서 다 보이는 모양
    def stick(s, at, poly, col, lift=.008, puff=0, rings=3, size=1, own=1, rim=None, code=0, spin=0, off=(0, 0)):
        p = skin(V(at), 1); n = normal(p); x = V((0, 1, 0)).cross(n); x = x.normalized() if x.length > .05 else V((1, 0, 0)); y = n.cross(x).normalized(); cs, sn = math.cos(spin), math.sin(spin)
        def pt(u, v, h):
            u, v = u * cs - v * sn + off[0], u * sn + v * cs + off[1]; q = p + x * u + y * v; return skin(q, size) + normal(q) * (lift + h)
        mid = s.add(pt(0, 0, puff), col, own, code); rows = [[mid] * len(poly)]
        for k in range(1, rings + 1):
            r = math.sin(k / rings * pi / 2); rows.append([s.add(pt(u * r, v * r, puff * math.sqrt(max(0, 1 - r * r))), col if rim is None else mixc(col, WHITE, r ** 3), own if rim is None else own + (rim - own) * r ** 3, code) for u, v in poly])
        s.grid(rows)
    def line(s, at, pts, w, col, lift=.012, code=0):          # 겉면에 붓으로 그은 선
        p = skin(V(at), 1); n = normal(p); x = V((0, 1, 0)).cross(n).normalized(); y = n.cross(x).normalized(); rows = [[], [], []]
        L = [pts[0]] + pts + [pts[-1]]
        for i, (u, v) in enumerate(pts):
            a, b = L[i], L[i + 2]; t = V((b[0] - a[0], b[1] - a[1])).normalized(); k = w * min(1, .35 + min(i, len(pts) - 1 - i) * .5)
            for j, e in enumerate((-1, 0, 1)):
                q = p + x * (u - t.y * k * e) + y * (v + t.x * k * e); rows[j].append(s.add(skin(q) + normal(q) * (lift + (.012 if e == 0 else 0)), col, 1, code))
        s.grid(rows, False)
    def done(s, name):
        m = bpy.data.meshes.new(name); m.from_pydata([(p.x, -p.z, p.y) for p in s.v], [], s.f); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
        c = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); uv = m.uv_layers.new(name='UV')
        for i, k in enumerate(s.c): c.data[i].color = (*k, 1)
        for l in m.loops: uv.data[l.index].uv = s.u[l.vertex_index]
        for p in m.polygons: p.use_smooth = True
        m.color_attributes.active_color = c; m.validate()
        import bmesh; b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces) if name in ('body', 'cheese_body', 'foot', 'arm') else None; b.to_mesh(m); b.free()
        print(f'{name:12} 점 {len(m.vertices):5}  면 {sum(len(p.vertices) - 2 for p in m.polygons)}')

circ = lambda a, b=None, n=16: [(math.cos(i / n * 2 * pi) * a, math.sin(i / n * 2 * pi) * (b or a)) for i in range(n)]
polar = lambda n, f: [(math.sin(i / n * 2 * pi) * f(i), math.cos(i / n * 2 * pi) * f(i)) for i in range(n)]
arc = lambda r, a, b, n=9, sy=1: [(math.cos(a + (b - a) * i / (n - 1)) * r, math.sin(a + (b - a) * i / (n - 1)) * r * sy) for i in range(n)]
WHITE, INK, PINK = (1, 1, 1), lin('#1a1420'), lin('#ff7f90')
front = lambda x, y: (x, y, D * math.sqrt(max(.01, prof(y) ** 2 - (x / W) ** 2)))

# ---- 몸
def body(name, seg, up, down, dent=None):
    k = Clay(); ys = [Y0 + (H - Y0) * math.sin((1 - i / up) * pi / 2) for i in range(1, up + 1)] + [Y0 * (1 - i / down) ** 1.35 for i in range(1, down)] + [.004]; top = V((0, H, 0)); rows = []
    def put(p):
        c = WHITE
        if dent: p, c = dent(p)
        return k.add(p, c, 0)
    t = put(top); rows.append([t] * seg)
    for y in ys: r = prof(y); rows.append([put(V((math.sin(j / seg * 2 * pi) * W * r, y, math.cos(j / seg * 2 * pi) * D * r))) for j in range(seg)])
    r = prof(.004); rows.append([k.add(V((math.sin(j / seg * 2 * pi) * W * r * .55, 0, math.cos(j / seg * 2 * pi) * D * r * .55)), WHITE, 0) for j in range(seg)]); b = k.add(V((0, 0, 0)), WHITE, 0); rows.append([b] * seg); k.grid(rows); k.done(name)
body('body', 36, 10, 6)
HOLES = [(skin(V(p)), r) for p, r in [((-.3, .95, .35), .15), ((.05, 1.08, .15), .1), ((.42, .82, .32), .1), ((-.62, .6, .25), .1), ((-.42, .2, .45), .085), ((.62, .55, -.1), .14), ((-.2, .98, -.35), .13), ((.3, .75, -.5), .16), ((-.35, .5, -.5), .14), ((.1, .3, -.6), .1), ((-.66, .4, -.2), .12), ((.5, .28, -.4), .1), ((.12, .84, .45), .06)]]
def holes(p):
    dn, sh = 0, 0
    for c, r in HOLES:
        d = (p - c).length / r
        if d < 1.15: t = min(1, max(0, (1.15 - d) / .5)); e = t * t * (3 - 2 * t); dn = max(dn, r * .55 * e); sh = max(sh, e)
    return p - normal(p) * dn if dn else p, mixc(WHITE, (.72, .42, .12), sh * .85)
body('cheese_body', 92, 27, 12, holes)
k = Clay(); k.ball((0, 0, 0), (.165, .115, .19), WHITE, 0); k.done('foot')
k = Clay(); k.ball((0, -.07, 0), (.125, .175, .14), WHITE, 0); k.done('arm')

# ---- 얼굴
def eye(k, s, kind='open', y=.5, x=.265):
    a = front(s * x, y)
    if kind == 'open':
        k.stick(a, circ(.082, .098), INK, .004, .034, 4, code=-y); k.stick(a, circ(.031, .036, 10), WHITE, .034, .01, 2, code=-y, off=(.024, .038)); k.stick(a, circ(.015, None, 8), WHITE, .032, .006, 1, code=-y, off=(-.03, -.036)); k.stick(a, arc(.052, 1.15 * pi, 1.85 * pi, 7) + arc(.04, 1.8 * pi, 1.2 * pi, 5), lin('#6b4a3a'), .03, 0, 1, code=-y, off=(.006, -.01))
    elif kind == 'angry':
        lid = lambda u: .034 - s * u * -.55
        k.stick(a, [(u, min(v, lid(u))) for u, v in circ(.086, .096, 20)], INK, .004, .03, 4, code=-y); k.stick(a, circ(.022, None, 9), WHITE, .034, .008, 2, code=-y, off=(.02 - s * .012, .008)); k.line(a, [(u, lid(u) + .012) for u in (-.115, -.08, -.04, 0, .04, .08, .115)], .017, INK, .034, -y)
    elif kind == 'sleep': k.line(a, arc(.09, 1.08 * pi, 1.92 * pi, 11, .62), .016, INK)
    elif kind == 'wink': k.line(a, [(.08 * s, .062), (.03 * s, .032), (-.05 * s, 0), (.03 * s, -.03), (.08 * s, -.058)], .018, INK)
    k.stick(front(s * (x + .125), y - .105), circ(.092, .058), PINK, .005, .006, 4, rim=0)
def mouth(k, kind):
    a = front(0, .4)
    if kind == 'open' or kind == 'tongue':
        d = [(-.105, .035), (-.05, .026), (0, .022), (.05, .026), (.105, .035)] + arc(.105, -.02 * pi, -.98 * pi, 11, 1.08)
        k.stick(a, [(u * 1.15, v * 1.15) for u, v in d], INK, .005, 0, 2); k.stick(a, d, lin('#8c2130'), .011, 0, 2)
        if kind == 'open': k.stick(a, circ(.066, .042, 12), lin('#ff7c86'), .014, .012, 2, off=(0, -.062))
        else: k.stick(a, [(u, v if v > 0 else v * 1.5) for u, v in circ(.062, .07, 14)], lin('#ff6f80'), .016, .03, 3, off=(0, -.085)); k.line(a, [(0, -.03), (0, -.07), (0, -.12)], .006, lin('#d94a60'), .046)
    elif kind == 'o': k.stick(a, circ(.056, .082), INK, .005, 0, 2); k.stick(a, circ(.042, .067), lin('#8c2130'), .01, 0, 2); k.stick(a, circ(.03, .026, 10), lin('#ff7c86'), .013, .006, 2, off=(0, -.032))
    elif kind == 'smile': k.line(a, arc(.075, 1.12 * pi, 1.88 * pi, 9, .8), .015, INK)
    elif kind == 'smirk': k.line(a, [(-.09, .0), (-.05, -.025), (0, -.034), (.05, -.018), (.1, .022)], .015, INK)
    elif kind == 'frown': k.line(a, [(u, v - .07) for u, v in arc(.07, .12 * pi, .88 * pi, 9, .8)], .017, INK)
    elif kind == 'cat': [k.line(a, [(u + s * .038, v) for u, v in arc(.038, 1.02 * pi, 1.98 * pi, 7, .9)], .012, INK) for s in (-1, 1)]
def face(k, e1, e2, m): eye(k, -1, e1); eye(k, 1, e2); mouth(k, m)

# ---- 몸속: 앞, 옆, 뒤, 위 어디서 보아도 보이게 흩어 놓는다
AROUND = [((-.3, .92, .3), 1.15), ((.36, .84, .3), .78), ((-.62, .5, .2), .7), ((.62, .32, .25), 1.1), ((-.42, .2, .42), .85), ((.12, 1.05, -.2), .9), ((-.35, .75, -.42), 1.1), ((.4, .65, -.4), 1.2), ((-.1, .35, -.55), .95), ((.55, .22, -.3), .6), ((-.62, .25, -.25), .7), ((.2, .16, .5), .45), ((-.15, .14, .5), .4)]
bub = lambda k, n: [k.ball(skin(V((random.uniform(-1, 1), random.uniform(.1, 1.1), random.uniform(-1, 1))), .86), (r, r, r), (.86, .97, 1), 1, seg=8, rings=5, code=random.uniform(.2, 6)) for r in [random.uniform(.012, .03) for _ in range(n)]]
k = Clay()
for i, (p, z) in enumerate(AROUND): k.stick(p, [(u * z, v * z) for u, v in polar(20, lambda i: (.135, .105, .074, .105)[i % 4])], lin('#ffd91f'), 0, .045 * z, 3, .84, code=.4 + i * .5, spin=random.uniform(-.4, .4))
bub(k, 12); k.done('star_in')
k = Clay(); face(k, 'open', 'open', 'open'); k.done('star_out')

k = Clay()
for i, (p, z) in enumerate(AROUND[:11]):
    k.stick(p, [(u * z, v * z) for u, v in polar(32, lambda i: .135 * (.6 + .4 * abs(math.sin(i / 32 * 8 * pi)) ** .6))], WHITE, 0, .022, 3, .83, code=.4 + i * .5); k.stick(p, circ(.045 * z, None, 10), lin('#ffc21a'), .022, .024, 2, .83, code=.4 + i * .5)
    if i % 2: k.stick(p, [(0, .06), (.035, 0), (0, -.06), (-.035, 0)], lin('#6cb52d'), -.01, .012, 2, .82, code=.4 + i * .5, off=(.13 * z, -.12 * z), spin=.8)
k.done('flower_in')
k = Clay(); face(k, 'open', 'open', 'smile')
for s in (-1, 1):
    b = skin(V((s * .44, .97, .02))); k.tube([b - V((s * .02, .03, 0)), b + V((s * .03, .07, 0)), b + V((s * .07, .13, 0))], .024, lin('#6fbe2b')); t = b + V((s * .07, .13, 0))
    leaf = lambda q: (q.x * (1 - .35 * q.y), q.y, q.z + q.y * q.y * .5)
    k.ball(t + V((s * .1, .06, 0)), (.075, .135, .03), lin('#7fd02f'), rot=(0, 0, -s * 1.05), fn=leaf); k.ball(t + V((-s * .06, .09, 0)), (.068, .12, .03), lin('#93dc3c'), rot=(0, 0, s * .6), fn=leaf)
k.done('flower_out')

k = Clay(); OR, ST = lin('#ff7a1c'), lin('#ffe2b8')
for i, (p, z, d, r) in enumerate([((-.32, .84, .35), 1, 1, .15), ((.38, .92, .15), .9, -1, -.2), ((.6, .3, .3), 1, 1, .1), ((-.5, .6, -.35), 1.15, 1, .1), ((.35, .75, -.45), 1.2, -1, -.15), ((0, .3, -.6), 1.05, 1, .2), ((-.62, .25, .1), .8, -1, 0)]):
    c = .5 + i * .8; f = lambda P: [(u * z * d, v * z) for u, v in P]; o = dict(size=.83, code=c, spin=r)
    k.stick(p, f([(.15, 0), (.1, .055), (.02, .075), (-.07, .05), (-.12, .015), (-.12, -.015), (-.07, -.05), (.02, -.075), (.1, -.055)]), OR, 0, .045, 3, **o)
    k.stick(p, f([(-.1, 0), (-.16, .05), (-.235, .095), (-.215, .03), (-.19, 0), (-.215, -.03), (-.235, -.095), (-.16, -.05)][::1]), lin('#ffab45'), .004, .01, 2, **o); k.stick(p, f([(.05, .06), (0, .125), (-.06, .11), (-.06, .04)]), lin('#ffab45'), .006, 0, 1, **o)
    k.stick(p, f([(.035, .065), (.055, 0), (.035, -.065), (.01, -.07), (.025, 0), (.01, .07)]), ST, .04, 0, 1, **o); q = dict(o); e = V((.095 * z * d, .02 * z)); q['off'] = (e.x * math.cos(r) - e.y * math.sin(r), e.x * math.sin(r) + e.y * math.cos(r)); q['spin'] = 0; k.stick(p, circ(.014 * z, None, 8), INK, .034, .006, 1, **q)
bub(k, 24); k.done('fish_in')
k = Clay(); face(k, 'open', 'open', 'o')
for s in (-1, 1):
    b = skin(V((s * .62, .74, .0)), .95); rows = []; n = 21
    for i in range(8):
        t = i / 7; row = []
        for j in range(n):
            a = -.72 + 2.0 * j / (n - 1); rib = abs(math.cos(j / (n - 1) * 5 * pi)); r = .05 + t * (.33 + .035 * rib); row.append(k.add(b + V((s * math.cos(a) * r, math.sin(a) * r + .02, -.05 * t - .03 * rib * t)), mixc(lin('#d8f4ff'), lin('#ffb04a'), (.75 * rib ** 6 * (1 - t * .5))), .72))
        rows.append(row)
    k.grid(rows, False)
k.done('fish_out')

k = Clay(); face(k, 'sleep', 'sleep', 'cat')
for s in (-1, 1): k.ball((s * .70, .70, .0), (.155, .33, .19), WHITE, 0, (0, 0, s * .52), 18, 12, fn=lambda q: (q.x * (1 - .22 * q.y), q.y, q.z * (1 - .22 * q.y)))
k.done('mochi_out')
k = Clay(); face(k, 'angry', 'angry', 'smirk')
for s in (-1, 1): b = skin(V((s * .5, .93, .02)), .93); k.ball(b + V((s * .035, .1, 0)), (.185, .2, .11), WHITE, 0, (0, 0, -s * .3), 16, 10, fn=lambda q: (q.x * (1 - max(-.2, q.y) * .82), q.y, q.z * (1 - max(-.2, q.y) * .8)))
k.done('glitter_out')

k = Clay(); eye(k, -1); eye(k, 1); mouth(k, 'tongue'); CH = lin('#ffc93c')
def melt(j, i):                            # 녹아 흘러내린 치즈 줄기
    return None
for x0, y0, x1, z1, w in [(.50, .80, .60, .50, .055), (.60, .72, .74, .40, .05), (.42, .30, .44, .56, .035)]:
    a, b = skin(V(front(x0, y0)) if x0 < .56 else V((.6, .72, .25))), V((x1, .03, z1)); P = []
    for i in range(11):
        t = i / 10; q = a.lerp(b, t); m = skin(q) if field(q) < 1.03 else q; P.append(m + (normal(m) * .012 if field(q) < 1.03 else V((0, 0, 0))) + V((0, 0, .015 * math.sin(t * pi))))
    k.tube(P, lambda t, w=w: w * (1.05 - .5 * math.sin(t * pi) + .55 * t ** 6), WHITE, 0, 10)
k.ball((.60, .035, .47), (.27, .045, .15), WHITE, 0, (0, .5, 0), 18, 7); k.done('cheese_out')

k = Clay(); face(k, 'angry', 'angry', 'frown')
for s in (-1, 1): b = skin(V((s * .5, .95, .0)), .96); k.ball(b + V((s * .06, .07, 0)), (.165, .165, .085), WHITE, 0, (0, 0, 0), 16, 10); k.ball(b + V((s * .065, .07, .055)), (.1, .1, .045), (.72, .62, .62), 0, (0, 0, 0), 12, 7)
n, CA = 110, lin('#7a3009'); rows = [[k.add(V((0, H + .035, 0)), CA)] * n]     # 위에 흐르는 캐러멜
DR = [(-1.15, .30, .15), (-.62, .20, .12), (-.12, .12, .10), (.34, .16, .12), (.86, .34, .14), (1.35, .2, .13), (1.95, .36, .15), (2.5, .2, .13), (3.0, .3, .14), (3.6, .22, .14), (4.2, .34, .15), (4.7, .16, .12)]
edge = lambda a: .84 - max(l * math.exp(-abs(((a - c + pi) % (2 * pi) - pi) / w) ** 2.6) for c, l, w in DR)
for i in range(1, 15):
    t = i / 14; row = []
    for j in range(n):
        a = j / n * 2 * pi; ye = edge(a); y = ye + (H - ye) * (1 - math.sin(t * pi / 2) ** 1.6) if t < 1 else ye; r = prof(min(y, H - .002)); p = V((math.sin(a) * W * r, y, math.cos(a) * D * r)); h = .042 * math.sqrt(max(0, 1 - t ** 7)) * (1 + .5 * t ** 3); row.append(k.add(p + normal(p) * h, mixc(CA, lin('#b5560f'), t ** 5)))
    rows.append(row)
k.grid(rows); k.done('pudding_out')
k = Clay(); face(k, 'open', 'wink', 'smile')
for s in (-1, 1): b = skin(V((s * .36, 1.0, 0)), .96); k.tube([b, b + V((s * .04, .09, 0)), b + V((s * .085, .18, 0)), b + V((s * .12, .23, 0))], lambda t: .05 - .018 * t, WHITE, 0, 10); k.ball(b + V((s * .135, .27, 0)), (.095, .095, .095), WHITE, 0)
k.done('slime_out')
# 1등이 쓰는 별
bpy.context.view_layer.update(); c = bpy.data.curves.new('star', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .03; c.bevel_depth = .03; c.bevel_resolution = 2; sp = c.splines.new('BEZIER'); P = polar(10, lambda i: .2 if i % 2 == 0 else .1); sp.bezier_points.add(9); sp.use_cyclic_u = True
for b, (x, y) in zip(sp.bezier_points, P): b.co = (x, y, 0); b.handle_left_type = b.handle_right_type = 'AUTO'
o = bpy.data.objects.new('crown', c); bpy.context.collection.objects.link(o); o.rotation_euler = (pi / 2, 0, 0); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(rotation=True)

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='NONE', export_texcoords=True, export_yup=True, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
