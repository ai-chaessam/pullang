# 점을 하나하나 놓아 모양을 빚는 도구. roll.py 와 cake.py 가 함께 쓴다.  좌표는 게임과 같이 y 가 위다.
import bpy, math
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
pi = math.pi
lin = lambda c: tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)))
mix = lambda a, b, k: tuple(x + (y - x) * k for x, y in zip(a, b))
smooth = lambda t: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, t)))

class Clay:
    def __init__(s, out): s.v, s.f, s.c, s.u, s.out = [], [], [], [], out      # out: 그 점에서 바깥쪽을 가리키는 방향
    def add(s, p, c=(1, 1, 1), own=0): s.v.append(V(p)); s.c.append(c); s.u.append(own); return len(s.v) - 1
    def grid(s, rows, close=False):        # 줄마다 점 번호가 든 그물. 면이 바깥을 보게 뒤집어 준다
        start = len(s.f)
        for a, b in zip(rows, rows[1:]):
            n = len(a)
            for i in range(n if close else n - 1):
                j = (i + 1) % n; q = []
                for k in (a[i], a[j], b[j], b[i]):
                    if k not in q: q.append(k)
                if len(q) > 2: s.f.append(q)
        w = sum((s.v[f[1]] - s.v[f[0]]).cross(s.v[f[2]] - s.v[f[0]]).dot(s.out(s.v[f[0]])) for f in s.f[start:])
        if w < 0: s.f[start:] = [f[::-1] for f in s.f[start:]]
    def ball(s, c, r, col, own=1, seg=18, rings=11):
        rows = []
        for i in range(rings + 1):
            a = pi * i / rings; row = []
            for j in range(seg):
                if i in (0, rings) and j: row.append(row[0]); continue
                b = 2 * pi * j / seg; row.append(s.add((c[0] + math.sin(a) * math.cos(b) * r[0], c[1] + math.cos(a) * r[1], c[2] + math.sin(a) * math.sin(b) * r[2]), col, own))
            rows.append(row)
        s.grid(rows, True)
    # 구석일수록 어둡게. 이웃한 띠도 있다고 치고 빛이 막히는 만큼 잰다
    def shade(s, dist=2.6, rays=40, copies=(0,), dark=.0, floor=None):
        vs, fs = [], []
        for dx in copies:
            o = len(vs); vs += [v + V((dx, 0, 0)) for v in s.v]; fs += [[i + o for i in f] for f in s.f]
        if floor is not None: o = len(vs); vs += [V((-9, floor, -9)), V((9, floor, -9)), V((9, floor, 9)), V((-9, floor, 9))]; fs.append([o, o + 1, o + 2, o + 3])
        t = BVHTree.FromPolygons(vs, fs); nrm = [V() for _ in s.v]
        for f in s.f:
            a, b, c = s.v[f[0]], s.v[f[1]], s.v[f[2]]; n = (b - a).cross(c - a)
            if len(f) > 3: n += (c - a).cross(s.v[f[3]] - a)
            for i in f: nrm[i] += n
        dirs = [V((math.cos(i * 2.39996) * math.sqrt(k), math.sin(i * 2.39996) * math.sqrt(k), math.sqrt(1 - k))) for i in range(rays) for k in [(i + .5) / rays]]; res = []
        for p, n in zip(s.v, nrm):
            n = n.normalized() if n.length > 1e-9 else V((0, 1, 0)); x = n.cross(V((1, 0, 0)) if abs(n.x) < .8 else V((0, 1, 0))).normalized(); y = n.cross(x); hit = 0
            for d in dirs:
                h = t.ray_cast(p + n * .02, x * d.x + y * d.y + n * d.z, dist)
                if h[0] is not None: hit += 1 - (h[3] / dist) ** 1.2
            res.append(max(dark, 1 - hit / rays))
        return res
    def done(s, name):
        m = bpy.data.meshes.new(name); m.from_pydata([(p.x, -p.z, p.y) for p in s.v], [], s.f); o = bpy.data.objects.new(name, m); bpy.context.collection.objects.link(o)
        c = m.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); uv = m.uv_layers.new(name='UV')
        for i, k in enumerate(s.c): c.data[i].color = (*k, 1)
        for l in m.loops: uv.data[l.index].uv = (s.u[l.vertex_index], 0)
        for p in m.polygons: p.use_smooth = True
        m.color_attributes.active_color = c
        print(f'{name:8} 점 {len(m.vertices):5}  면 {sum(len(p.vertices) - 2 for p in m.polygons)}')

def save(out): bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='NONE', export_texcoords=True, export_yup=True, export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True)
