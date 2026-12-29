# 말랑이 20마리를 빚어 GLB로 내보낸다.  실행: python tools/blender/malang.py public/models/malang.glb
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
    def done(s, name, hollow=False, cut=1.012):       # cut: 이보다 깊이 묻힌 면을 지운다. 얼굴이 있는 모형은 1.004 로 두어 겉면에 붙인 조각을 남긴다.  hollow: 몸속에 묻힌 면은 지우고 걸친 점은 겉면으로 옮긴다. 겉면에 붙인 납작한 조각까지 지우니 얼굴에는 쓰지 않는다(몸이 비칠 때 보이지 않고 가벼워진다)
        if hollow:
            e = [(p - C0).length / (skin(p) - C0).length for p in s.v]; s.f = [f for f in s.f if not all(e[i] < cut for i in f)]; z = sorted({i for f in s.f for i in f}); at = {i: j for j, i in enumerate(z)}
            near = {}; [near.setdefault(p, []).append(q) for f in s.f for p, q in [*zip(f, f[1:] + f[:1]), *zip(f[1:] + f[:1], f)] if e[p] < cut <= e[q]]; [near.setdefault(p, []).append(q) for f in s.f for p in f for q in f if e[p] < cut <= e[q] and p not in near]
            def rim(i):                       # 걸친 점을 바깥 이웃 쪽으로 밀어 몸과 만나는 자리에 놓는다. 이음매가 매끈해진다
                a, b = s.v[i], s.v[max(near[i], key=lambda q: e[q])]; lo, hi = 0, 1
                for _ in range(16): m = (lo + hi) / 2; p = a.lerp(b, m); lo, hi = (m, hi) if (p - C0).length < (cut - (.008 if cut > 1.01 else .003)) * (skin(p) - C0).length else (lo, m)
                return a.lerp(b, lo)
            s.f = [[at[i] for i in f] for f in s.f]; s.v, s.c, s.u = [rim(i) if e[i] < cut else s.v[i] for i in z], [s.c[i] for i in z], [s.u[i] for i in z]
        m = bpy.data.meshes.new(name); m.from_pydata([(p.x, -p.z, p.y) for p in s.v], [], s.f); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
        c = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); uv = m.uv_layers.new(name='UV')
        for i, k in enumerate(s.c): c.data[i].color = (*k, 1)
        for l in m.loops: uv.data[l.index].uv = s.u[l.vertex_index]
        for p in m.polygons: p.use_smooth = True
        m.color_attributes.active_color = c; m.validate()
        import bmesh; b = bmesh.new(); b.from_mesh(m); bmesh.ops.recalc_face_normals(b, faces=b.faces) if name.endswith('body') or name in ('foot', 'arm') else None; b.to_mesh(m); b.free()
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
        c, o = WHITE, 0
        q = []
        if dent: p, c, *q = dent(p)
        return k.add(p, c, *(q or [0]))
    t = put(top); rows.append([t] * seg)
    for y in ys: r = prof(y); rows.append([put(V((math.sin(j / seg * 2 * pi) * W * r, y, math.cos(j / seg * 2 * pi) * D * r))) for j in range(seg)])
    r = prof(.004); rows.append([k.add(V((math.sin(j / seg * 2 * pi) * W * r * .55, 0, math.cos(j / seg * 2 * pi) * D * r * .55)), WHITE, 0) for j in range(seg)]); b = k.add(V((0, 0, 0)), WHITE, 0); rows.append([b] * seg); k.grid(rows); k.done(name)
body('body', 36, 10, 6)
# 치즈 구멍: 크고 동그란 것 몇 개만. 공으로 파내서 가장자리가 또렷하다
HOLES = [(skin(V(p)), r) for p, r in [((-.40, .90, .34), .155), ((.40, .92, .30), .100), ((.62, .74, .22), .060), ((.72, .56, -.16), .150), ((-.70, .50, -.02), .110), ((-.36, .84, -.42), .160), ((.36, .62, -.52), .200), ((-.30, .36, -.58), .125), ((.10, .24, -.64), .070)]]
def cheese():
    import bmesh
    body('cheese_body', 64, 18, 8); o = bpy.data.objects['cheese_body']; m = o.data; b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(m); b.free(); to = lambda p: (p[0], -p[2], p[1]); cut = []
    for c, r in HOLES:
        q = c + normal(c) * r * .42; bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=16, radius=r * 1.085, location=to(q), rotation=V(to(normal(c))).to_track_quat('Z', 'Y').to_euler()); u = bpy.context.object; cut.append(u); d = o.modifiers.new('h', 'BOOLEAN'); d.operation = 'DIFFERENCE'; d.solver = 'EXACT'; d.object = u
    e = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); k = Clay(); at = {}; N = []; e.calc_loop_triangles()
    for u in cut: bpy.data.objects.remove(u)
    bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    def put(p, h):                        # 겉과 구멍 안은 점을 따로 두어 가장자리가 또렷하다
        g = (round(p.x, 5), round(p.y, 5), round(p.z, 5), h)
        if g not in at:
            if h < 0: at[g] = k.add(p, WHITE, 0); N.append(normal(p) if p.y > .02 else V((0, -1, 0)))
            else: c, r = HOLES[h]; n = normal(c); t = max(0, min(1, -(p - c).dot(n) / (r * .665))); at[g] = k.add(p, mixc((1, .90, .72), (.80, .54, .32), t ** .8), 0); N.append((c + n * r * .42 - p).normalized())
        return at[g]
    for t in e.loop_triangles:
        P = [V((v.x, v.z, -v.y)) for v in (e.vertices[i].co for i in t.vertices)]; mid = sum(P, V((0, 0, 0))) / 3; h = -1
        for i, (c, r) in enumerate(HOLES):
            if all(abs((p - c - normal(c) * r * .42).length - r * 1.085) < r * .03 for p in P) and (mid - C0).length < (skin(mid) - C0).length * .999: h = i
        k.f.append([put(p, h) for p in P])
    k.done('cheese'); o = bpy.data.objects['cheese']; m = o.data; o.name = m.name = 'cheese_body';      # 이름을 나중에 붙인다. done 이 면을 뒤집지 않게
    m.normals_split_custom_set_from_vertices([(n.x, -n.z, n.y) for n in N])
cheese()
k = Clay(); k.ball((0, 0, 0), (.165, .115, .19), WHITE, 0); k.done('foot')
k = Clay(); k.ball((0, -.07, 0), (.125, .175, .14), WHITE, 0); k.done('arm')

# ---- 얼굴
def eye(k, s, kind='open', y=.5, x=.265):
    a = front(s * x, y)
    if kind == 'star':                     # 별이 비치는 눈
        k.stick(a, circ(.088, .104, 20), INK, .004, .034, 4, code=-y); k.stick(a, polar(8, lambda i: .056 if i % 2 == 0 else .017), lin('#fff3b0'), .036, .006, 1, code=-y, off=(.012, .022)); k.stick(a, circ(.014, None, 8), WHITE, .034, .006, 1, code=-y, off=(-.034, -.044)); k.stick(a, arc(.058, 1.12 * pi, 1.88 * pi, 9) + arc(.043, 1.82 * pi, 1.18 * pi, 7), lin('#7a6bff'), .031, 0, 1, code=-y, off=(.002, -.012))
    elif kind == 'happy': k.line(a, arc(.088, .06 * pi, .94 * pi, 11, .72), .018, INK)
    elif kind == 'open' or kind == 'lash':
        if kind == 'lash': [k.line(a, [(s * u, v), (s * (u + .03), v + .022), (s * (u + .062), v + .03)], .012, INK, .03, -y) for u, v in ((.072, .05), (.05, .082))]
        k.stick(a, circ(.082, .098), INK, .004, .034, 4, code=-y); k.stick(a, circ(.031, .036, 10), WHITE, .034, .01, 2, code=-y, off=(.024, .038)); k.stick(a, circ(.015, None, 8), WHITE, .032, .006, 1, code=-y, off=(-.03, -.036)); k.stick(a, arc(.052, 1.15 * pi, 1.85 * pi, 7) + arc(.04, 1.8 * pi, 1.2 * pi, 5), lin('#6b4a3a'), .03, 0, 1, code=-y, off=(.006, -.01))
    elif kind == 'soft':                   # 작고 순한 눈. 위에 졸린 눈꺼풀이 살짝 덮인다
        k.stick(a, circ(.066, .078, 20), INK, .004, .030, 4, code=-y); k.stick(a, circ(.026, .030, 10), WHITE, .031, .009, 2, code=-y, off=(.018, .026)); k.stick(a, circ(.012, None, 8), WHITE, .029, .006, 1, code=-y, off=(-.024, -.030)); k.line(a, [(s * u, v) for u, v in ((-.070, .096), (-.035, .108), (.005, .108), (.045, .094), (.082, .066))], .011, lin('#5a3a26'), .010)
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
    elif kind == 'fang':                   # 송곳니 하나가 보이는 입
        d = [(-.135, .03), (-.07, .016), (0, .012), (.07, .016), (.135, .03)] + arc(.125, -.04 * pi, -.96 * pi, 11, .82)
        k.stick(a, [(u * 1.13, v * 1.15 + .003) for u, v in d], INK, .005, 0, 2); k.stick(a, d, lin('#8c2130'), .011, 0, 2); k.stick(a, circ(.066, .034, 12), lin('#ff7c86'), .014, .01, 2, off=(0, -.07))
        k.stick(a, [(-.027, .02), (.027, .02), (.016, -.026), (0, -.046), (-.016, -.026)], WHITE, .016, .008, 1, off=(.062, -.002))
    elif kind == 'wide': k.line(a, arc(.135, 1.10 * pi, 1.90 * pi, 13, .52), .015, INK)
    elif kind == 'teeth':                  # 뾰족한 이가 줄지어 난 상어 입
        d = [(-.165, .035), (-.08, .014), (0, .008), (.08, .014), (.165, .035)] + arc(.152, -.05 * pi, -.95 * pi, 13, .72)
        k.stick(a, [(u * 1.10, v * 1.15 + .003) for u, v in d], INK, .005, 0, 2); k.stick(a, d, lin('#8c2130'), .011, 0, 2); k.stick(a, circ(.075, .032, 12), lin('#ff7c86'), .014, .01, 2, off=(0, -.074))
        for u in (-.108, -.054, 0, .054, .108): t = .012 + 1.0 * u * u; k.stick(a, [(-.026, .010), (.026, .010), (.010, -.024), (0, -.036), (-.010, -.024)], WHITE, .016, .006, 1, off=(u, t - .008))
    elif kind == 'lick': k.line(a, arc(.1, 1.1 * pi, 1.9 * pi, 11, .72), .016, INK); k.stick(a, [(u, v if v > 0 else v * 1.35) for u, v in circ(.045, .05, 14)], lin('#ff6f80'), .012, .026, 3, off=(.062, -.078), spin=.45)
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

k = Clay(); face(k, 'open', 'open', 'open'); k.done('cheese_out')
# 치즈 위에 앉은 꼬마 생쥐. 꼬리는 치즈 뒤로 늘어뜨린다
k = Clay(); MG, MP = lin('#c9d3e4'), lin('#ff9fb0'); m0 = V((.06, H + .10, -.02))
k.ball(m0, (.150, .135, .165), MG, 1, (0, 0, 0), 20, 13, fn=lambda q: (q.x * (1 - .20 * max(0, q.z)), q.y * (1 - .16 * max(0, q.z)), q.z * 1.04))
for t in (-1, 1): e_ = m0 + V((t * .112, .125, -.015)); k.ball(e_, (.092, .092, .032), MG, 1, (0, t * .25, -t * .2), 16, 9); k.ball(e_ + V((t * .006, -.002, .018)), (.064, .064, .022), MP, 1, (0, t * .25, -t * .2), 14, 7); k.ball(m0 + V((t * .056, .036, .134)), (.017, .021, .012), INK, 1, (0, 0, 0), 10, 7); k.ball(m0 + V((t * .092, -.018, .116)), (.024, .016, .010), MP, 1, (0, t * .6, 0), 8, 5); k.ball(m0 + V((t * .060, -.098, .120)), (.034, .026, .038), MP, 1, (0, 0, 0), 10, 7)
k.ball(m0 + V((0, .002, .168)), (.022, .017, .016), MP, 1, (0, 0, 0), 10, 7)
P = [skin(V((.06 + .16 * math.sin(t * 5.2), H - .06 - .52 * t ** 1.5, -.14 - .42 * t ** .7))) for t in [i / 22 for i in range(23)]]; k.tube([p + normal(p) * .018 for p in P], lambda t: .024 - .013 * t, MP, 1, 8); k.done('cheese_top')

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
# ---- 새 말랑이 (2026-12)
RB = [lin(c) for c in ('#ff5a4f', '#ff9d2e', '#ffdb3a', '#4fd08a', '#45b4ff', '#9a6bf0')]            # 무지개
def along(phi, x=0, h=0): p = skin(C0 + V((x, math.cos(phi), -math.sin(phi)))); return p + normal(p) * h     # 정수리(0)에서 등(90도)으로 내려가는 줄

# 은하수: 까만 밤하늘 몸에 별구름이 흐르고, 머리에 토성 고리를 둘렀다
k = Clay(); face(k, 'star', 'star', 'open')
for p, z in [((-.52, .72, .3), 1), ((.5, .8, .26), .7), ((.3, 1.0, .3), .5), ((-.66, .3, .2), .55), ((.62, .3, -.25), .9), ((-.3, .85, -.45), 1.1), ((.32, .5, -.6), .8), ((-.45, .35, -.5), .6), ((.05, 1.0, -.3), .6)]: k.stick(p, polar(8, lambda i: (.085 if i % 2 == 0 else .022) * z), lin('#fff6c8'), .006, .012, 2)
k.done('galaxy_out')
k = Clay(); n = 72; T_ = Matrix.Rotation(-.24, 3, 'Z') @ Matrix.Rotation(.17, 3, 'X'); O_ = V((0, .90, -.02)); rows = []
for r0, h, c in [(.62, 0, '#ffe7a0'), (.66, .022, '#ffd45c'), (.735, .026, '#ffb84a'), (.745, .006, '#b8643a'), (.765, .006, '#b8643a'), (.775, .026, '#ffcf70'), (.87, .022, '#ffe7a0'), (.90, 0, '#fff3c8'), (.87, -.022, '#ffcf70'), (.66, -.022, '#ffb84a'), (.62, 0, '#ffe7a0')]: rows.append([k.add(O_ + T_ @ V((math.cos(j / n * 2 * pi) * r0, h, math.sin(j / n * 2 * pi) * r0 * .86)), lin(c)) for j in range(n)])
k.grid(rows); k.ball(O_ + T_ @ V((math.cos(.95) * .82, .02, math.sin(.95) * .82 * .86)), (.085, .085, .085), lin('#8fe3ff')); k.ball(O_ + T_ @ V((math.cos(3.9) * .82, .02, math.sin(3.9) * .82 * .86)), (.06, .06, .06), lin('#ff9d8a')); k.done('galaxy_top', True)

# 구름: 몽실몽실한 몸에 무지개가 걸려 있다
BU = [(skin(V((math.sin(a) * .8, y, math.cos(a) * .63))), r, h) for a, y, r, h in [(1.42, .30, .34, .17), (-1.42, .30, .34, .17), (2.1, .28, .35, .17), (-2.1, .28, .35, .17), (2.78, .28, .34, .17), (-2.78, .28, .34, .17), (.88, .05, .25, .09), (-.88, .05, .25, .09)]] + [(skin(V(p)), r, h) for p, r, h in [((-.60, .74, .14), .32, .19), ((.62, .70, .12), .30, .18), ((-.36, .98, .26), .31, .19), ((.08, 1.10, .26), .33, .21), ((.46, .92, .22), .29, .18), ((.42, .84, -.36), .34, .19), ((-.40, .86, -.36), .35, .19), ((0, .70, -.6), .36, .18), ((-.05, 1.08, -.22), .33, .18)]]
def puff(p, low=False):
    fl = min(1, max(0, (.70 - p.y) / .24)) * (1 - min(1, max(0, (-.16 - p.z) / .2)) * min(1, max(0, (.62 - abs(p.x)) / .2))) if low else 1
    h = max([a * math.sqrt(1 - ((p - c).length / r) ** 2) for c, r, a in BU if (p - c).length < r] or [0]); near = min((p - c).length / r for c, r, a in BU); g = max(0, 1 - h / .10) if near < 1 else max(0, 1 - (near - 1) / .30) ** 2; return p + normal(p) * h * fl, WHITE, 0, g * fl * (.8 if p.y > .5 else .45) * .045
body('cloud_body', 100, 36, 11, puff); body('cloud_low_body', 60, 14, 9, lambda p: puff(p, True))      # low: 모자나 등딱지를 쓸 때. 머리와 등이 매끈하다
k = Clay(); face(k, 'happy', 'happy', 'cat'); k.done('cloud_out')
k = Clay()
for i, c in enumerate(RB):
    r = .70 - i * .058; k.tube([(math.cos(a) * r + .03, .74 + math.sin(a) * r * 1.04, -.0 - .16 * math.sin(a)) for a in [pi * j / 26 for j in range(27)]], .035, c, seg=8)
k.done('cloud_top', True)

# 아기 공룡: 고무 장난감 같은 몸, 등을 따라 난 뿔판과 꼬리
OG, sp = lin('#ff9a2e'), lambda q: (q.x * (1 - .45 * max(0, q.y)), q.y, q.z * (1 - .78 * max(-.25, q.y)))
def plate(k, phi, z): p = along(phi, 0, -.02); n = normal(p); a = -math.atan2(-n.z, n.y); k.ball(p + n * .10 * z, (.06 * z, .20 * z, .155 * z), lambda q: mixc(lin('#ff7a1f'), lin('#ffd04a'), max(0, min(1, q.y * .6 + .45))), 1, (a, 0, 0), 16, 11, fn=sp)
k = Clay(); face(k, 'open', 'open', 'fang')
for s in (-1, 1): b = skin(V((s * .50, .90, .05)), .95); k.ball(b + V((s * .03, .05, 0)), (.10, .15, .10), lambda q: mixc(lin('#ff7a1f'), lin('#ffd04a'), max(0, min(1, q.y * .6 + .45))), 1, (0, 0, -s * .55), 14, 10, fn=lambda q: (q.x * (1 - .7 * max(-.2, q.y)), q.y, q.z * (1 - .7 * max(-.2, q.y)))); k.stick(front(s * .045, .475), circ(.011, .016, 8), INK, .006, 0, 1)
for p, r in [((-.6, .72, .1), .09), ((-.68, .5, -.12), .06), ((.62, .66, 0), .10), ((.55, .85, -.2), .055), ((.72, .4, -.05), .05), ((-.5, .75, -.38), .1), ((.45, .5, -.55), .11), ((-.35, .4, -.62), .075), ((.25, .85, -.5), .06), ((-.42, .98, .12), .05)]: k.stick(p, circ(r, r * .9, 18), (.62, .62, .72), .003, .008, 3, own=0)
k.done('dino_out', True, 1.004)
k = Clay(); plate(k, -.30, .78); plate(k, .16, 1.0); plate(k, .62, 1.05); k.done('dino_top', True)
k = Clay(); plate(k, 1.05, .95); plate(k, 1.42, .75)
TL = [V(p) for p in ((0, .24, -.42), (.20, .19, -.66), (.48, .16, -.80), (.76, .19, -.76), (.95, .30, -.60), (1.03, .45, -.46))]; TC = [TL[0].copy()]
for i in range(1, 21): t = i / 20 * (len(TL) - 1); a = min(int(t), len(TL) - 2); f = t - a; g = lambda i: TL[max(0, min(len(TL) - 1, i))]; q = .5 * (2 * g(a) + (g(a + 1) - g(a - 1)) * f + (2 * g(a - 1) - 5 * g(a) + 4 * g(a + 1) - g(a + 2)) * f * f + (3 * g(a) - g(a - 1) - 3 * g(a + 1) + g(a + 2)) * f ** 3); TC.append(q)
k.tube(TC, lambda t: .205 * (1 - t) ** .72 + .012, WHITE, 0, 16)
for t, z in ((.36, .62), (.56, .52), (.74, .40)): i = int(t * 20); r = .205 * (1 - t) ** .72; k.ball(TC[i] + V((0, r + .035 * z, 0)), (.05 * z, .15 * z, .12 * z), lin('#ffa93a'), 1, (0, math.atan2((TC[i + 1] - TC[i - 1]).x, (TC[i + 1] - TC[i - 1]).z), 0), 12, 8, fn=sp)
k.done('dino_bk', True)

# 유니콘: 진주빛 몸에 금빛 뿔과 무지개 갈기
k = Clay(); face(k, 'lash', 'lash', 'smile')
for s in (-1, 1):
    b = skin(V((s * .48, .93, .0)), .94); e = lambda q: (q.x * (1 - .8 * max(-.2, q.y)), q.y, q.z * (1 - .8 * max(-.2, q.y))); k.ball(b + V((s * .035, .09, 0)), (.115, .185, .08), WHITE, 0, (0, 0, -s * .34), 16, 11, fn=e); k.ball(b + V((s * .037, .08, .05)), (.062, .115, .04), lin('#ffb59a'), 1, (0, 0, -s * .34), 12, 8, fn=e)
k.done('unicorn_out')
k = Clay(); b = skin(V((0, .98, .36)), .96); ax = V((0, .93, .30)).normalized(); e1 = V((1, 0, 0)); e2 = ax.cross(e1); rows = []; n = 20
for i in range(31):
    t = i / 30; r = .102 * (1 - t) ** .9 + .006; rows.append([k.add(b + ax * (.56 * t) + (e1 * math.cos(j / n * 2 * pi) + e2 * math.sin(j / n * 2 * pi)) * r * (.84 + .22 * abs(math.sin(j / n * pi + t * 4.2 * pi)) ** .7), mixc(lin('#ffb52e'), lin('#fff0a0'), t)) for j in range(n)])
k.grid(rows)
lock = lambda k, pts, r, c: k.tube(pts, lambda t: r * (max(0, math.sin(pi * (.10 + t * .90))) ** .5) + .003, c, seg=9)
for i, (x0, x1, y1, r) in enumerate([(-.06, -.32, .80, .062), (.05, .17, .80, .058), (.10, .34, .78, .066), (.13, .47, .82, .06)]):    # 앞머리
    P = []
    for j in range(15): t = j / 14; q = skin(V((x0 + (x1 - x0) * t, 1.12 + (y1 - 1.12) * t, .06 + .40 * math.sin(t * 1.9)))); P.append(q + normal(q) * (.03 + .02 * math.sin(t * pi)) + V((.02 * math.sin(t * 7), 0, 0)))
    lock(k, P, r, RB[(5, 0, 1, 2)[i]])
WV = lambda i, t: (i - 2.5) * (.085 + .075 * t) + .045 * math.sin(t * 6)
def mane(k, a, b, m):
    for i, c in enumerate(RB): P = [along(a + (b - a) * j / m, WV(i, (a + (b - a) * j / m) / 2) * 1.0, .03 + .012 * (i % 2)) for j in range(m + 1)]; lock(k, P, .078, c)
mane(k, -.16, 1.0, 13); k.done('unicorn_top', True)
k = Clay(); mane(k, .66, 1.98, 15)
for i, c in enumerate(RB[1:5]): a = (i - 1.5); lock(k, [(a * .05 + a * .07 * math.sin(t * 2.2), .30 + .10 * math.sin(t * 2.6) - .16 * t, -.60 - .42 * t) for t in [j / 13 for j in range(14)]], .078, c)
k.done('unicorn_bk', True)

# 수박: 까만 씨가 박혀 있고, 귀도 수박 조각이다
k = Clay(); face(k, 'open', 'open', 'lick'); seed = [(0, .055), (.022, .02), (.03, -.012), (.02, -.038), (0, -.046), (-.02, -.038), (-.03, -.012), (-.022, .02)]
for i, (p, z) in enumerate([((-.38, .84, .3), 1.1), ((.02, .92, .42), .95), ((-.62, .55, .2), 1), ((.62, .5, .22), 1.05), ((.30, .74, .44), .8), ((-.12, 1.07, .12), .9), ((-.55, .35, .42), .75), ((.5, .34, .45), .7), ((-.3, .95, -.3), 1.1), ((.3, .7, -.5), 1.1), ((-.2, .6, -.6), 1.05), ((.05, .42, -.65), .9), ((-.6, .6, -.25), 1), ((.62, .42, -.3), 1), ((-.5, .38, -.5), .85), ((.3, .95, -.32), .9), ((.42, .36, -.6), .9)]): k.stick(p, [(u * z * 1.15, v * z * 1.15) for u, v in seed], lin('#2a1a1c'), .002, .02, 3, spin=(i * 1.7 % 1 - .5) * .9); k.stick(p, circ(.007 * z, .013 * z, 8), WHITE, .021, .003, 1, spin=(i * 1.7 % 1 - .5) * .9, off=(-.009 * z, .004))
for s_ in (-1, 1):
    b = skin(V((s_ * .47, .95, .02)), .93); R_ = Matrix.Rotation(-s_ * .42, 3, 'Z') @ Matrix.Rotation(s_ * .10, 3, 'Y'); at = lambda u, v, w: b + R_ @ V((u, v, w)); GR, PL, FL = lin('#1f8f3a'), lin('#eefbc4'), lin('#ff5a4f'); m = 22; ang = [pi * (-.04 + 1.08 * j / (m - 1)) for j in range(m)]; ring = lambda r, w, c, o=1: [k.add(at(math.cos(a) * r, .02 + math.sin(a) * r, w), c, o) for a in ang]
    for f_ in (1, -1): k.grid([ring(q, f_ * w, c, o) for q, w, c, o in [(.004, .052, WHITE, 0), (.145, .055, WHITE, 0), (.150, .055, PL, 1), (.176, .053, PL, 1), (.180, .052, GR, 1), (.208, .034, GR, 1), (.216, 0, GR, 1)]], False)
    for u, v, t in ((-.07, .075, .3), (.07, .075, -.3), (0, .115, 0)):
        for f_ in (1, -1): k.ball(at(u, v, f_ * .056), (.013, .021, .007), lin('#2a1a1c'), 1, (0, 0, t - s_ * .42), 8, 6)
k.done('melon_out')
# 꼬마 구미호: 쫑긋한 귀, 부채처럼 펼친 꼬리 아홉 개, 이마의 꽃잎 무늬
CR, BR = lin('#fff3dc'), lin('#5a2f22')
k = Clay(); eye(k, -1); eye(k, 1)
a = front(0, .372); [k.line(a, [(u + s * .042, v) for u, v in arc(.042, 1.02 * pi, 1.98 * pi, 9, .95)], .013, INK) for s in (-1, 1)]
k.stick(front(0, .432), [(-.040, .014), (-.024, .026), (.024, .026), (.040, .014), (.026, -.012), (0, -.026), (-.026, -.012)], INK, .006, .022, 3); k.stick(front(.0, .441), circ(.012, .006, 8), WHITE, .030, .002, 1, off=(-.010, .004))
for s in (-1, 1):                          # 귀: 겉은 몸 색, 끝은 밤색, 속은 크림색
    b = skin(V((s * .47, .92, .02)), .92); R_ = Matrix.Rotation(-s * .30, 3, 'Z') @ Matrix.Rotation(s * .16, 3, 'Y'); n, m = 32, 18; rows = []
    for i in range(m + 1):
        t = i / m; w = .205 * (1 - t ** 1.55) ** .80 + .004; d = .085 * (1 - t ** 1.4) + .003; row = []
        for j in range(n):
            g = j / n * 2 * pi; u, v = math.cos(g) * w, math.sin(g) * d
            if v > 0: v *= 1 - .95 * max(0, 1 - (u / max(.01, w * .80)) ** 2) * (1 - t) ** .5        # 앞쪽을 오목하게
            tip = t + (0, .05, .09, .05)[j % 4] > .74; inn = math.sin(g) > .2 and abs(math.cos(g)) < .80 - .30 * t and t < .62; row.append(k.add(b + R_ @ V((u, t * .47 - .03, v + .035 * t)), BR if tip else mixc(lin('#ffb58a'), CR, min(1, abs(math.cos(g)) * 1.5 + t * .5)) if inn else WHITE, 1 if tip or inn else 0))
        rows.append(row)
    k.grid(rows)
for t, x, w in ((0, 0, 1), (.62, -.052, .72), (-.62, .052, .72)): k.stick(front(0, .735), [(u * w, v * w) for u, v in [(0, .062), (.017, .036), (.024, .006), (.016, -.020), (0, -.034), (-.016, -.020), (-.024, .006), (-.017, .036)]], lin('#e8402f'), .004, .008, 3, spin=t, off=(x, -.012 if x else .012))      # 이마의 꽃잎 무늬
k.done('fox_out', True, 1.004)
def brush(k, a, L_, R, z0, bend):          # 붓처럼 통통한 꼬리 하나. a: 위에서 벌어진 각
    P, m, n = [], 20, 12
    for i in range(m + 1): t = i / m; g = a * (.45 + .65 * t) + bend * math.sin(t * pi); l = L_ / m; P.append((P[-1] + V((math.sin(g) * l, math.cos(g) * l, -(.62 - .95 * t) * l * .75))) if P else V((math.sin(a) * .05, .24, z0)))
    prof_ = lambda t: R * (.26 + .74 * math.sin(min(1, t / .60) * pi / 2) ** 1.4) * (1 if t < .60 else max(0, 1 - ((t - .60) / .40) ** 2.0) ** .62) + .003; rows = []
    for i, p in enumerate(P):
        t = i / m; T_ = (P[min(m, i + 1)] - P[max(0, i - 1)]).normalized(); x = T_.cross(V((0, 0, 1))).normalized(); y = T_.cross(x); row = []
        for j in range(n):
            tip = i + (0, 1.4, 2.8, 1.4)[j % 4] > m * .64; row.append(k.add(p + (x * math.cos(j / n * 2 * pi) + y * math.sin(j / n * 2 * pi) * .82) * prof_(t), CR if tip else mixc((.80, .74, .74), WHITE, min(1, t * 2.4)), 1 if tip else 0))
        rows.append(row)
    k.grid(rows)
k = Clay()
for i in range(9): u = i - 4; brush(k, u * .325, 1.12 - .030 * abs(u) + (.05 if i % 2 else 0), .165, -.44 - (.13 if i % 2 else 0), .10 * (1 if u > 0 else -1 if u < 0 else 0))
k.done('fox_bk', True)
# 납작한 잎이나 지느러미. P: 가운데 줄, w(t): 반 너비, d(t): 반 두께, side: 너비 쪽, cf(t, e): 색(e 는 가운데 0, 가장자리 1)
def leaf(k, P, w, d, side, cf, own=0, n=10):
    P = [V(p) for p in P]; m = len(P) - 1; rows = []
    for i, p in enumerate(P):
        t = i / m; T_ = (P[min(m, i + 1)] - P[max(0, i - 1)]).normalized(); q = V(side(t) if callable(side) else side); x = (q - T_ * q.dot(T_)).normalized(); y = T_.cross(x); rows.append([k.add(p + x * math.cos(j / n * 2 * pi) * w(t) + y * math.sin(j / n * 2 * pi) * d(t), cf(t, abs(math.cos(j / n * 2 * pi))), own) for j in range(n)])
    k.grid(rows)
bez = lambda a, b, c, n: [(1 - t) ** 2 * V(a) + 2 * t * (1 - t) * V(b) + t * t * V(c) for t in [i / n for i in range(n + 1)]]
ez = lambda q: 1 - (1 - q) ** 1.8      # 끝으로 갈수록 촘촘하게
bump = lambda t, n, k: 1 - k + k * abs(math.sin(pi * (n * t + .5)))          # 물결치는 가장자리

# 우파루파: 옆으로 펼친 깃털 아가미 여섯 개와 납작한 꼬리지느러미
k = Clay(); eye(k, -1, x=.31, y=.49); eye(k, 1, x=.31, y=.49); mouth(k, 'wide'); FR = lambda t, e: mixc((1, .95, .97), (1, .40, .50), max(0, min(1, t * .9 + e ** 2 * .55 - .12)))
LB = 3.5; TS = [0, .06, .12, .18, .235, .286, .33, .38, .43, .48, .53, .571, .62, .67, .72, .77, .81, .857, .90, .935, .965, .988, 1]; lobe = lambda t: abs(math.sin(pi * LB * t)) ** .6; tip = lambda t: max(0, 1 - max(0, (t - .72) / .28) ** 2) ** .5
for s in (-1, 1):
    for a, y, L_ in ((1.02, .92, .44), (.46, .76, .52), (-.06, .60, .42)):
        b = skin(V((s * .7, y, -.02)), .95); o = V((s * math.cos(a), math.sin(a), -.10)); up_ = V((-s * math.sin(a), math.cos(a), 0)); q = lambda t: (1 - t) ** 2 * b + 2 * t * (1 - t) * (b + o * L_ * .55 - up_ * .05) + t * t * (b + o * L_ + up_ * .10)
        at_ = lambda x: TS[round(x * (len(TS) - 1))]; leaf(k, [q(t) for t in TS], lambda x: (.050 + .090 * math.sin(pi * min(1, .12 + at_(x) * .62))) * (.76 + .24 * lobe(at_(x))) * tip(at_(x)) + .002, lambda x: (.046 - .018 * at_(x)) * tip(at_(x)) + .002, up_, FR, n=8)
k.done('axol_out', True, 1.004)
k = Clay(); ph = [.50 + 1.25 * i / 20 for i in range(21)]; RG = lambda t: .012 + .115 * math.sin(pi * t) ** .7 * bump(t, 5, .22)
leaf(k, [along(p, 0, .0) for p in ph], RG, lambda t: .030, lambda t: normal(along(ph[0] + (ph[-1] - ph[0]) * t)), FR and (lambda t, e: mixc((1, .92, .94), (1, .46, .56), e ** 2)))
TP = [V((0, .30, -.46)), V((.0, .25, -.74)), V((.20, .28, -.95)), V((.52, .42, -.98))]; cub = lambda t: (1 - t) ** 3 * TP[0] + 3 * t * (1 - t) ** 2 * TP[1] + 3 * t * t * (1 - t) * TP[2] + t ** 3 * TP[3]
leaf(k, [cub(i / 22) for i in range(23)], lambda t: (.15 + .10 * math.sin(pi * min(1, t * 1.1)) * bump(t, 4, .14)) * max(0, 1 - max(0, t - .55) ** 2 / .2025) ** .5 + .004, lambda t: .12 * (1 - t) ** 1.3 + .022, (0, 1, 0), lambda t, e: mixc((1, 1, 1), (1, .46, .56), max(0, e ** 3 * min(1, t * 3))), n=14)
k.done('axol_bk', True)

# 카피바라: 뭉툭한 주둥이, 느긋한 눈, 머리에 얹은 귤
k = Clay(); [eye(k, s, 'soft', x=.298, y=.545) for s in (-1, 1)]; SC_, SR, pw = V((0, .372, .55)), V((.198, .150, .165)), 2.4
sq = lambda q: tuple(c / max(1e-6, (abs(q.x) ** pw + abs(q.y) ** pw + abs(q.z) ** pw) ** (1 / pw)) for c in q); on = lambda u, v, h=0: SC_ + V((u, v, SR.z * max(0, 1 - abs(u / SR.x) ** pw - abs(v / SR.y) ** pw) ** (1 / pw) + h))
k.ball(SC_, SR, lambda q: mixc((.60, .52, .49), (.93, .90, .88), max(0, min(1, .62 - q.y * .9))), 0, (0, 0, 0), 24, 16, fn=sq)
for s in (-1, 1): k.ball(on(s * .066, .074, -.004), (.026, .018, .013), INK, 1, (0, 0, s * .5), 10, 7); b = skin(V((s * .50, .95, -.04)), .97); k.ball(b + V((s * .02, .045, 0)), (.105, .115, .062), (.66, .58, .55), 0, (0, 0, -s * .5), 14, 9); k.ball(b + V((s * .022, .045, .038)), (.062, .070, .034), (.42, .32, .30), 0, (0, 0, -s * .5), 12, 7)
k.tube([on(0, .036, .001), on(0, .0, .001), on(0, -.036, .001)], .008, INK, seg=6)
for s in (-1, 1): k.tube([on(s * u, v, .001) for u, v in ((0, -.036), (.028, -.060), (.062, -.066), (.094, -.050))], lambda t: .0095 - .003 * t, INK, seg=6)
k.done('capy_out', True, 1.004)
k = Clay(); O_ = V((0, H + .130, .0)); k.ball(O_, (.205, .172, .205), lambda q: mixc(lin('#ff8a12'), lin('#ffb03a'), max(0, min(1, .5 + q.y * .5))), 1, (0, 0, 0), 22, 14, fn=lambda q: (q.x, q.y - .10 * max(0, q.y) ** 9, q.z)); k.tube([O_ + V((0, .145, 0)), O_ + V((.004, .18, 0)), O_ + V((.016, .212, 0))], .014, lin('#6f8f2e'), seg=7)
for a, z in ((.35, 1), (2.9, .82)): o = V((math.cos(a), 0, math.sin(a) * .8)); leaf(k, bez(O_ + V((.004, .172, 0)), O_ + V((0, .25, 0)) + o * .10 * z, O_ + V((0, .20, 0)) + o * .27 * z, 10), lambda t: .066 * z * math.sin(pi * min(1, .06 + t * .94)) ** .8 + .002, lambda t: .010, (-math.sin(a), 0, math.cos(a)), lambda t, e: mixc(lin('#8fdc52'), lin('#3f9e34'), e), own=1, n=8)
k.done('capy_top', True)

# 판다: 까만 눈가와 귀, 등에 멘 대나무
k = Clay(); PB = lin('#2c2833')
for s in (-1, 1): k.stick(front(s * .285, .505), circ(.128, .160, 22), PB, .002, .006, 5, spin=-s * .42); eye(k, s); b = skin(V((s * .50, .95, .0)), .96); k.ball(b + V((s * .055, .065, 0)), (.165, .165, .095), PB, 1, (0, 0, 0), 18, 11); k.ball(b + V((s * .058, .062, .062)), (.095, .095, .045), lin('#4a4352'), 1, (0, 0, 0), 12, 7)
a = front(0, .372); [k.line(a, [(u + s * .042, v) for u, v in arc(.042, 1.02 * pi, 1.98 * pi, 9, .95)], .013, INK) for s in (-1, 1)]; k.stick(front(0, .438), circ(.052, .034, 16), INK, .006, .024, 3); k.stick(front(0, .445), circ(.013, .006, 8), WHITE, .032, .002, 1, off=(-.012, .006))
k.done('panda_out', True, 1.004)
k = Clay(); a0, a1 = V((-.50, .10, -.66)), V((.62, 1.26, -.42)); ax = (a1 - a0).normalized(); cut = lambda t: 1 + .16 * max(0, 1 - min(abs(t - c) for c in (0, .25, .5, .75, 1)) / .022); ts = sorted({i / 24 for i in range(25)} | {c + e for c in (.25, .5, .75) for e in (-.022, 0, .022)})
rows = [[k.add(a0, lin('#d9f0a8'))] * 14]; x = ax.cross(V((0, 0, 1))).normalized(); y = ax.cross(x)
for t in ts: rows.append([k.add(a0 + (a1 - a0) * t + (x * math.cos(j / 14 * 2 * pi) + y * math.sin(j / 14 * 2 * pi)) * .072 * cut(t), mixc(lin('#7ccb45'), lin('#4c9c34'), max(0, cut(t) - 1) * 5)) for j in range(14)])
rows.append([k.add(a1, lin('#d9f0a8'))] * 14); k.grid(rows)
for t, o, z in ((.94, (.55, .30, .10), 1), (.90, (-.30, .60, .05), .95), (.74, (.62, -.10, .12), .8), (.10, (-.60, .20, 0), .7)): b = a0 + (a1 - a0) * t; o = V(o).normalized(); leaf(k, bez(b, b + o * .18 * z + V((0, .05, 0)), b + o * .38 * z - V((0, .03, 0)), 10), lambda t: .062 * z * math.sin(pi * min(1, .08 + t * .92)) ** .9 + .002, lambda t: .010, o.cross(V((0, 0, 1))), lambda t, e: mixc(lin('#a5e25f'), lin('#55ad3a'), e), own=1, n=8)
k.done('panda_bk', True)

# 꿀벌: 줄무늬 몸, 더듬이, 하늘빛 날개 두 쌍
k = Clay(); face(k, 'open', 'open', 'smile'); BB = lin('#3b2418')
for s in (-1, 1): b = skin(V((s * .24, 1.05, .12)), .97); k.tube([b, b + V((s * .03, .10, .01)), b + V((s * .085, .185, .03)), b + V((s * .16, .225, .06))], lambda t: .026 - .006 * t, BB, 1, 9); k.ball(b + V((s * .185, .228, .07)), (.062, .062, .062), BB)
k.done('bee_out', True, 1.004)
k = Clay()
for s in (-1, 1):
    for a, L_, w_, y in ((.86, .84, .215, .86), (.16, .60, .165, .66)): b = V((s * .10, y, -.47)); o = V((s * math.cos(a), math.sin(a), -.34)).normalized(); leaf(k, [b + o * L_ * ez(i / 18) + V((0, 0, .10 * ez(i / 18) ** 2)) for i in range(19)], lambda q: w_ * (math.sin(pi / 2 * (.10 + .90 * ez(q) / .64)) if ez(q) < .64 else max(0, 1 - ((ez(q) - .64) / .36) ** 2) ** .5) + .003, lambda q: .026 * (1 - .8 * ez(q) ** 6), V((-s * math.sin(a), math.cos(a), 0)), lambda t, e: mixc(lin('#ffffff'), lin('#a9dcf7'), e ** 3), own=1, n=14)
k.ball((0, .34, -.70), (.075, .075, .14), BB, 1, (0, 0, 0), 12, 9, fn=lambda q: (q.x * (1 + .85 * min(0, q.z)), q.y * (1 + .85 * min(0, q.z)), q.z)); k.done('bee_bk', True)

# 아기 상어: 등지느러미, 뾰족한 이, 옆으로 휜 꼬리
k = Clay(); eye(k, -1, y=.56, x=.29); eye(k, 1, y=.56, x=.29); mouth(k, 'teeth')
for s in (-1, 1):
    for i in range(3): k.stick(skin(V((s * (.62 + .035 * i), .72 - .03 * i, .20 - .13 * i))), circ(.013, .072 - .008 * i, 12), (.42, .48, .60), .004, .003, 2, own=0, spin=s * .25)
k.done('shark_out', True, 1.004)
def fin(k, b, up_, back, H_, C_, sweep, th):   # 상어 지느러미: 뒤로 휜 세모
    rows = []; x = up_.cross(back).normalized()
    for i in range(15):
        t = i / 14; c = C_ * (1 - t ** 1.5) ** .85 + .012; o = b + up_ * (H_ * t) + back * (sweep * t ** 1.5); rows.append([k.add(o + back * (math.cos(j / 16 * 2 * pi) * c * .5) + x * (math.sin(j / 16 * 2 * pi) * th * (1 - .8 * t)), mixc((.94, .95, .97), (.62, .68, .78), t ** 1.6), 0) for j in range(16)])
    k.grid(rows + [[k.add(o + up_ * .01, (.62, .68, .78), 0)] * 16])
k = Clay(); fin(k, V((0, .98, -.04)), V((0, 1, 0)), V((0, 0, -1)), .43, .52, .30, .118); k.done('shark_top', True)
k = Clay(); TP = [V((0, .28, -.42)), V((0, .22, -.72)), V((.14, .26, -.90)), V((.36, .40, -.96))]; k.tube([cub(i / 14) for i in range(15)], lambda t: .175 * (1 - t) ** .8 + .046, WHITE, 0, 14)
e = cub(1); bk_ = V((.86, .10, -.30)).normalized(); fin(k, e - V((.05, .03, 0)), V((.10, 1, .02)).normalized(), bk_, .42, .23, .20, .042); fin(k, e - V((.05, -.03, 0)), V((.10, -1, .02)).normalized(), bk_, .26, .20, .13, .040); k.done('shark_bk', True)

# 삼색 고양이: 귀마다 색이 다르고, 꼬리를 살랑 세웠다
k = Clay(); eye(k, -1); eye(k, 1); a = front(0, .378); [k.line(a, [(u + s * .042, v) for u, v in arc(.042, 1.02 * pi, 1.98 * pi, 9, .95)], .013, INK) for s in (-1, 1)]; k.stick(front(0, .425), [(-.032, .014), (-.018, .021), (.018, .021), (.032, .014), (.020, -.008), (0, -.020), (-.020, -.008)], lin('#ff7f8f'), .006, .018, 3)
CO, CD = lin('#ff9d3c'), lin('#4a3a38')
for s in (-1, 1):
    for v, z in ((.045, 1), (.0, 1.08), (-.045, .96)): k.line(front(s * .50, .40), [(s * (.0 + .055 * i * z), v + (v * .30) * i) for i in range(4)], .0065, lin('#6b5a58'), .012)
    b = skin(V((s * .46, .93, .02)), .92); R_ = Matrix.Rotation(-s * .26, 3, 'Z') @ Matrix.Rotation(s * .16, 3, 'Y'); n, m = 24, 12; rows = []
    for i in range(m + 1):
        t = i / m; w = .195 * (1 - t ** 1.7) ** .85 + .004; d = .080 * (1 - t ** 1.4) + .003; row = []
        for j in range(n):
            g = j / n * 2 * pi; u, v = math.cos(g) * w, math.sin(g) * d
            if v > 0: v *= 1 - .95 * max(0, 1 - (u / max(.01, w * .80)) ** 2) * (1 - t) ** .5
            inn = math.sin(g) > .2 and abs(math.cos(g)) < .74 - .30 * t and t < .74; row.append(k.add(b + R_ @ V((u, t * .36 - .03, v + .03 * t)), lin('#ffb0a6') if inn else CO if s > 0 else CD, 1))
        rows.append(row)
    k.grid(rows)
k.done('cat_out', True, 1.004)
k = Clay(); TP = [V((0, .22, -.46)), V((-.05, .10, -1.02)), V((-.62, .46, -1.0)), V((-.50, 1.02, -.62))]; rows = []; P = [cub(i / 26) for i in range(27)]
for i, p in enumerate(P):
    t = i / 26; T_ = (P[min(26, i + 1)] - P[max(0, i - 1)]).normalized(); x = T_.cross(V((0, 0, 1)) if abs(T_.z) < .9 else V((1, 0, 0))).normalized(); y = T_.cross(x); q = .088 * (1 - max(0, t - .86) ** 2 / .0196 * .98) ** .5; rows.append([k.add(p + (x * math.cos(j / 12 * 2 * pi) + y * math.sin(j / 12 * 2 * pi)) * q, *((CO, 1) if .30 + .02 * (j % 2) < t < .50 + .02 * (j % 2) else (CD, 1) if t > .74 + .02 * (j % 2) else (WHITE, 0))) for j in range(12)])
k.grid(rows + [[k.add(P[-1] + T_ * .004, CD)] * 12]); k.done('cat_bk', True)
# ---- 동물 말랑이의 몸속: 저마다 좋아하는 것이 젤리 속에 떠 있다
random.seed(21)
def group(k, p, r, z, code, size=.83):      # 여러 조각으로 된 장식 하나. 조각은 (모양, 색, 가운데에서 떨어진 곳, 돌린 각도)
    cs, sn = math.cos(r), math.sin(r)
    def put(poly, col, at=(0, 0), spin=0, lift=0, puff=.02, rings=2): u, v = at[0] * z, at[1] * z; k.stick(p, [(a * z, b * z) for a, b in poly], col, lift, puff * z, rings, size, code=code, spin=r + spin, off=(u * cs - v * sn, u * sn + v * cs))
    return put
NEAR = [((-.36, .80, .36), 1.1), ((.40, .76, .34), .85)] + AROUND[2:6] + [((.03, .80, -.48), 1.1), ((-.47, .45, -.42), 1), ((.60, .32, -.30), 1)] + AROUND[11:]      # 앞에서 볼 때 뒤쪽 것이 눈이나 앞쪽 것과 겹치지 않게 놓는다
def scatter(k, n, fn, z=1, size=.83):
    for i, (p, q) in enumerate(NEAR[:n]): fn(group(k, p, random.uniform(-.6, .6), max(.6, q) * z, .4 + i * .5, size), i)
heart = lambda s: [(s * .062 * 16 * math.sin(t) ** 3 / 10, s * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 10) for t in [i / 20 * 2 * pi for i in range(20)]]
def fishes(k, a, b, l):
    for i, (p, z, d, r) in enumerate(l):
        g = group(k, p, r, z, .5 + i * .8); m = lambda P: [(u * d, v) for u, v in P]
        g(m([(.15, 0), (.1, .055), (.02, .075), (-.07, .05), (-.12, .015), (-.12, -.015), (-.07, -.05), (.02, -.075), (.1, -.055)]), a, puff=.045, rings=3); g(m([(.075, 0), (0, .075), (-.045, .06), (-.02, 0), (-.045, -.06), (0, -.075)]), b, (-.15 * d, 0), lift=.002, puff=.012); g(m([(-.05, -.02), (.05, -.02), (.0, .05), (-.05, .045)]), b, (-.01 * d, .075), lift=.004, puff=0, rings=1); g(circ(.016, None, 8), INK, (.092 * d, .018), lift=.036, puff=.006, rings=1)
k = Clay(); fishes(k, lin('#2fb4dc'), lin('#8be3f5'), [((-.36, .80, .36), 1, 1, .15), ((.42, .78, .30), .85, -1, -.2), ((.62, .30, .28), .9, 1, .1), ((-.50, .60, -.35), 1.15, 1, .1), ((.35, .75, -.45), 1.2, -1, -.15), ((-.62, .22, .15), .8, -1, 0)]); bub(k, 14); k.done('cat_in')
k = Clay(); fishes(k, lin('#ffc21f'), lin('#ffe88a'), [((-.36, .92, .28), .72, 1, .15), ((.44, .80, .24), .66, -1, -.2), ((-.50, .66, -.35), .85, 1, .1), ((.35, .82, -.42), .9, -1, -.15)]); bub(k, 34)
for p, r_ in (((.62, .34, .3), .055), ((-.60, .26, .28), .06), ((.1, 1.0, .1), .05), ((.5, .3, -.45), .065), ((-.3, .22, -.55), .05)): k.ball(skin(V(p), .82), (r_,) * 3, (.88, .98, 1), 1, seg=12, rings=8, code=random.uniform(.2, 6))
k.done('shark_in')
def bamboo(g, i):
    L1 = [(0, -.10), (.030, -.045), (.034, .02), (.020, .085), (0, .15), (-.020, .085), (-.034, .02), (-.030, -.045)]
    for a, z, c in ((0, 1, '#3fae3a'), (.95, .85, '#6cc93f'), (-.95, .85, '#57bb3c'))[:3 if i % 3 else 2]: g([(u * z, v * z) for u, v in L1], lin(c), (-math.sin(a) * .10, math.cos(a) * .10 - .06), a, lift=.004 * z, puff=.022)
k = Clay(); scatter(k, 10, bamboo, 1.0); bub(k, 8); k.done('panda_in')
def honey(g, i):
    if i % 2: g([(0, .135), (.030, .06), (.070, -.005), (.078, -.055), (.050, -.10), (0, -.115), (-.050, -.10), (-.078, -.055), (-.070, -.005), (-.030, .06)], lin('#e8720a'), puff=.05, rings=3); g(circ(.016, .028, 8), lin('#ffe9a8'), (-.034, -.03), -.3, lift=.046, puff=.004, rings=1)
    else: g(polar(25, lambda i: .125 * (.6 + .4 * abs(math.sin(i / 25 * 5 * pi)) ** .6)), WHITE, puff=.022); g(circ(.042, None, 10), lin('#ff9a1a'), lift=.022, puff=.022)
k = Clay(); scatter(k, 10, honey); bub(k, 8); k.done('bee_in')
MAPLE = [(0, .165), (.030, .095), (.075, .110), (.066, .055), (.150, .062), (.112, .014), (.132, -.012), (.060, -.040), (.070, -.085), (.012, -.066), (0, -.075)]; MAPLE += [(-u, v) for u, v in MAPLE[-2:0:-1]]
def leaf_(g, i): g(MAPLE, lin(('#e23a22', '#ffc92e', '#c9271c')[i % 3]), puff=.020); g([(-.007, .05), (.007, .05), (.007, -.05), (-.007, -.05)], lin('#8c2a14'), (0, -.115), lift=.004, puff=.004, rings=1)
k = Clay(); scatter(k, 10, leaf_, .95); bub(k, 8); k.done('fox_in')
def hearts(g, i): g(heart(1), lin('#ff3f6e') if i % 2 else WHITE, puff=.045, rings=3)
k = Clay(); scatter(k, 10, hearts, .95); bub(k, 26); k.done('axol_in')
def citrus(g, i):                           # 반으로 자른 귤
    g(circ(.115, None, 18), lin('#ff8a12'), puff=.02); g(circ(.098, None, 16), lin('#fff0cf'), lift=.016, puff=.006, rings=1)
    for j in range(7): a = j / 7 * 2 * pi; g([(0, -.036), (.028, .016), (.018, .034), (-.018, .034), (-.028, .016)], lin('#ff9d1e'), (-math.sin(a) * .050, math.cos(a) * .050), a, lift=.026, puff=.008, rings=1)
    if i % 2 == 0: g([(-.05, 0), (0, .030), (.06, .012), (.075, -.004), (0, -.024)], lin('#4fae3a'), (.07, .115), .3, lift=.0, puff=.012, rings=1)
k = Clay(); scatter(k, 10, citrus, .95); bub(k, 8); k.done('capy_in')
def dig(g, i):                              # 뼈다귀와 발자국
    if i % 2:
        g([(-.085, .026), (.085, .026), (.085, -.026), (-.085, -.026)], lin('#fff3d6'), puff=.024)
        for u in (-1, 1): [g(circ(.036, None, 10), lin('#fff3d6'), (u * .100, v * .031), puff=.030) for v in (-1, 1)]
    else:
        g(circ(.062, .056, 12), lin('#ffcf2a'), (0, -.035), puff=.026)
        for u, v, a in ((-.068, .045, .5), (0, .072, 0), (.068, .045, -.5)): g([(0, .050), (.026, .008), (.022, -.028), (-.022, -.028), (-.026, .008)], lin('#ffcf2a'), (u, v), a, puff=.018)
k = Clay(); scatter(k, 10, dig, 1.05); bub(k, 8); k.done('dino_in')
# 1등이 쓰는 별
bpy.context.view_layer.update(); c = bpy.data.curves.new('star', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = .03; c.bevel_depth = .03; c.bevel_resolution = 2; sp = c.splines.new('BEZIER'); P = polar(10, lambda i: .2 if i % 2 == 0 else .1); sp.bezier_points.add(9); sp.use_cyclic_u = True
for b, (x, y) in zip(sp.bezier_points, P): b.co = (x, y, 0); b.handle_left_type = b.handle_right_type = 'AUTO'
o = bpy.data.objects.new('crown', c); bpy.context.collection.objects.link(o); o.rotation_euler = (pi / 2, 0, 0); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(rotation=True)

bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='NONE', export_texcoords=True, export_yup=True, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
