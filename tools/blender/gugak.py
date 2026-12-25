# 음악 문제에 쓰는 국악기 그림(거문고, 해금, 단소, 장구)을 실제 치수(cm)로 빚어 찍는다.
# python tools/blender/gugak.py <이름> <낼 png>
import bpy, sys, math, random
from mathutils import Vector as V, Matrix
name, out = sys.argv[-2:]; random.seed(3); pi = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

def hexc(h): return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)) + (1,)
def mat(a, b=None, rough=.4, coat=0, metal=0, scale=(1, 1, 1), size=1.2, bump=.0):      # 결이 있는 재질: 색 두 가지를 길게 늘인 무늬로 섞는다
    m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; p = n['Principled BSDF']
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .12; p.inputs['Base Color'].default_value = hexc(a)
    if b:
        c, mp, t, r = (n.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB')); mp.inputs['Scale'].default_value = scale; t.inputs['Scale'].default_value = size; t.inputs['Detail'].default_value = 7; t.inputs['Roughness'].default_value = .62; t.inputs['Distortion'].default_value = .5
        r.color_ramp.elements[0].position = .34; r.color_ramp.elements[1].position = .68; r.color_ramp.elements[0].color = hexc(b); r.color_ramp.elements[1].color = hexc(a)
        l.new(c.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs['Fac'], r.inputs[0]); l.new(r.outputs[0], p.inputs['Base Color'])
        if bump: q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = .1; l.new(t.outputs['Fac'], q.inputs['Height']); l.new(q.outputs[0], p.inputs['Normal'])
    return m
def add(vs, fs, m, smooth=True, bevel=0):
    d = bpy.data.meshes.new('o'); d.from_pydata([tuple(v) for v in vs], [], fs); d.update(); o = bpy.data.objects.new('o', d); sc.collection.objects.link(o); d.materials.append(m)
    for p in d.polygons: p.use_smooth = smooth
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    if smooth:
        for e in d.edges: pass
    return o
def lathe(prof, m, M=Matrix(), n=96, sharp=35):      # prof: (z, r). z 축을 따라 돌린다
    vs = [M @ V((r * math.cos(2 * pi * j / n), r * math.sin(2 * pi * j / n), z)) for z, r in prof for j in range(n)]
    fs = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]
    o = add(vs, fs, m); o.data.set_sharp_from_angle(angle=math.radians(sharp)); return o
def box(c, s, m, bevel=.1, R=Matrix()):
    x, y, z = (k / 2 for k in s); vs = [V(c) + R @ V((a * x, b * y, d * z)) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    return add(vs, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False, bevel)
def tube(pts, r, m, cyc=False, res=12):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 6; c.resolution_u = res; c.use_fill_caps = True; s = c.splines.new('NURBS' if len(pts) > 2 else 'POLY'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = r[i] if isinstance(r, list) else r
    if len(pts) > 2: s.order_u = 3; s.use_endpoint_u = not cyc; s.use_cyclic_u = cyc
    c.materials.append(m); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); return o
def cord(pts, r, m, turns=1.6, strands=3):          # 꼬인 줄. pts 는 꺾은선
    P = [V(p) for p in pts]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    n = max(12, int(L[-1] / r / 1.1)); path = []
    for i in range(n + 1):
        d = L[-1] * i / n; k = max(j for j in range(len(L)) if L[j] <= d + 1e-9); k = min(k, len(P) - 2); path.append((P[k].lerp(P[k + 1], (d - L[k]) / max(1e-9, L[k + 1] - L[k])), (P[k + 1] - P[k]).normalized()))
    for s in range(strands):
        q = []
        for i, (p, t) in enumerate(path): u = t.orthogonal().normalized(); w = t.cross(u); a = 2 * pi * (s / strands + L[-1] * i / n / (r * 6) ); q.append(p + (u * math.cos(a) + w * math.sin(a)) * r * .5)
        tube(q, r * .62, m, res=2)
def curve(P, k=8):                                   # 옆모습을 부드럽게(캣멀롬)
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for j in range(k): t = j / k; out.append(tuple(max(0, .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)) if q else .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3) for q in (0, 1)))
    return out + [P[-1]]
def cut(o, cs):                                     # 구멍 뚫기
    for c in cs: b = o.modifiers.new('x', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; c.hide_render = True; c.display_type = 'WIRE'
def cyl(a, b, r, m, n=48):
    a, b = V(a), V(b); M = Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(); h = (b - a).length; return lathe([(0, 0), (0, r), (h, r), (h, 0)], m, M, n)
def bamboo(z0, z1, r, joints, m, M=Matrix(), hollow=0):
    pr = [(z0, 0 if not hollow else hollow), (z0, r * .96), (z0 + .12, r)]; js = sorted(joints)
    for j in js: pr += [(j - 1.1, r), (j - .35, r * 1.07), (j - .1, r * 1.12), (j - .03, r * 1.02), (j + .06, r * 1.02), (j + .14, r * 1.09), (j + .6, r * 1.02), (j + 1.4, r * .985)]
    pr += [(z1 - .12, r), (z1, r * .96)] + ([(z1, hollow), (z0, hollow)] if hollow else [(z1, 0)]); return lathe(pr, m, M, 72, 50)

BAM = lambda **k: mat('#e3b866', '#c08a35', .33, .35, scale=(9, 9, .35), size=1.1, **k); SILK = mat('#f3e4b8', '#dcc48a', .5, scale=(1, 1, 1), size=9); DARK = mat('#1c1410', None, .7)
def danso():
    m = BAM(); o = bamboo(0, 40, 1.12, [7.2, 19, 30.6], m, hollow=.72)
    hole = [cyl((0, -3, z), (0, 0, z), .3, DARK) for z in (20.8, 17.2, 13.6, 9.6)] + [cyl((0, -2.2, 40.15), (0, -.75, 39.6), .52, DARK)]; cut(o, hole)
    lathe([(1, .74), (39.2, .74)], DARK); return dict(tgt=(0, 0, 20), d=(0, -1, .1), h=41.5, w=5, roll=24)
def janggu():
    red = mat('#a81f1c', '#6d0f10', .22, .7, scale=(1, 1, .16), size=.5); skin = mat('#efe2c4', '#dccaa2', .62, size=.12); iron = mat('#b9b6ae', None, .3, 0, 1); M = Matrix.Rotation(pi / 2, 4, 'Y')
    f = lambda t, R: 5.2 + (R - 5.2) * (1 - (1 - t) ** 2.3); pr = []
    for k in range(25): t = 1 - k / 24; pr.append((-5 - 20 * t, f(t, 16)))
    pr += [(-4.6, 5.9), (-4, 5.9), (-3.6, 5.15), (3.6, 5.15), (4, 5.9), (4.6, 5.9)]
    for k in range(25): t = k / 24; pr.append((5 + 20 * t, f(t, 15.2)))
    lathe(pr, red, M, 128, 30)
    for s in (-1, 1): lathe([(s * 25.0, 0), (s * 25.5, 20.3), (s * 25.2, 21.2), (s * 24.2, 21.4), (s * 23.8, 20.8), (s * 24.3, 20.2), (s * 24.7, 15)], skin, M, 128, 50); tube([(s * 24.3, 21.5 * math.cos(a), 21.5 * math.sin(a)) for a in [2 * pi * i / 40 for i in range(40)]], .42, iron, True)
    n = 8; rope = mat('#fbf7ea', '#e4dcc4', .7, size=6); lea = mat('#7a4526', '#5b3119', .55, size=.6); A = lambda i, s: 2 * pi * (i + (.5 if s > 0 else 0)) / n + .2; at = lambda i, s: V((s * 23.6, 22.1 * math.cos(A(i, s)), 22.1 * math.sin(A(i, s))))
    for i in range(n):
        for j in (0, 1): cord([at(i + j, -1), at(i, 1)], .42, rope)
        for s in (-1, 1): p = at(i, s); tube([p + V((s * 1.4, 0, 0)), p + V((s * .4, 0, 0)) * 1 + p.normalized() * 0, p + V((-s * .9, 0, 0))], .32, iron)
        a, b, c = at(i, 1), at(i, -1), at(i + 1, -1); q = [a.lerp(e, t) for t in (.1, .2) for e in (b, c)]; ou = V((0, a.y, a.z)).normalized() * .62
        ring = lambda u, w: [u + (u - w).normalized() * .6 + ou, w + (w - u).normalized() * .6 + ou, w + (w - u).normalized() * .6 - ou, u + (u - w).normalized() * .6 - ou]
        r0, r1 = ring(q[0], q[1]), ring(q[2], q[3]); add(r0 + r1, [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)], lea, False).modifiers.new('s', 'SOLIDIFY').thickness = .3
    b = BAM(); box((-1, -26, -21.5), (44, 1.4, .36), b, .12, Matrix.Rotation(-.12, 3, 'Z')); cyl((-23, -30.5, -21.2), (17, -35.5, -21.2), .5, b); o = lathe([(-1.7 + 3.4 * k / 24, max(0, 1.7 ** 2 - (-1.7 + 3.4 * k / 24) ** 2) ** .5) for k in range(25)], mat('#c98f52', '#a86f38', .4, .3, size=.6), Matrix.Translation((18.6, -35.7, -20.9)))
    return dict(tgt=(0, -4, -3.5), d=(-.5, -1, .3), h=64, w=80)
def haegeum():
    b = BAM(); wood = mat('#8a4526', '#58260f', .3, .5, scale=(.25, 1, 1), size=.7); knob = mat('#7c2f17', '#4b1809', .25, .6, scale=(1, 1, 1), size=.5); soft = mat('#e9cd96', '#cfa768', .55, scale=(1, 5, .3), size=.6); iron = mat('#c9b98a', None, .3, 0, 1)
    X = Matrix.Rotation(pi / 2, 4, 'Y'); lathe([(-6, 3.9), (-6, 4.75), (-5.6, 4.95), (-2, 5.15), (3, 5.0), (4.6, 4.8), (4.9, 4.5), (4.9, 4.2), (4.6, 4.2)], wood, X); lathe([(4.6, 0), (4.72, 4.25)], soft, X); lathe([(-6, 3.9), (4, 3.9), (4, 0)], mat('#6b3a1e', None, .7), X)
    top = [(0, 0, 4.4), (0, 0, 20), (0, 0, 40), (0, 0, 54), (.1, 0, 59), (1.6, 0, 62.4), (4.6, 0, 64), (7.2, 0, 64)]; tube(top, [1.15] * 5 + [1.1, 1.02, .95], b, res=24)
    for z in (17, 30, 42): lathe([(z - .9, 1.14), (z - .1, 1.32), (z, 1.18), (z + .1, 1.3), (z + .9, 1.14)], b)
    lathe([(4.3, 1.5), (6.4, 1.5), (6.4, 1.1)], wood)
    S = (-.55, .55); pegs = (55.6, 48.2)
    for k, z in enumerate(pegs):
        lathe([(-1.9, 0), (-1.9, .55), (-1.6, .7), (1.4, .72), (4.4, .8)] + curve([(4.6, .95), (5.1, 1.7), (6.2, 2.7), (7.7, 2.95), (9.0, 2.5), (9.75, 1.5), (10.1, 1.3), (10.5, 1.15), (10.75, .6), (10.8, 0)]), knob, Matrix.Translation((0, 0, z)) @ X)
        for q in range(6): x = 2.0 + q * .34; tube([(x, .92 * math.cos(a), z + .92 * math.sin(a)) for a in [2 * pi * i / 12 for i in range(12)]], .17, SILK, True)
        y = S[k]; cord([(3.6, y * 1.5, z), (3.75, y, 41.5), (5.95, y, 3.1)], .2, SILK); cord([(5.95, y, 3.1), (5.5, y * .7, -5.2)], .2, SILK)
    tube([(3.95, .95 * math.cos(a) , 41.5 + .1 * math.sin(a)) for a in [2 * pi * i / 12 for i in range(12)]], .16, SILK, True)
    for q in range(4): tube([(1.9 * math.cos(a) + 1.9, 1.35 * math.sin(a), 41.1 + q * .33) for a in [2 * pi * i / 16 for i in range(16)]], .17, mat('#26476b', None, .7), True)
    box((5.25, 0, 3.1), (.9, 2.6, .7), soft, .2); box((4.1, 0, -5.35), (3.2, 1.5, .5), iron, .15); lathe([(-6.4, 0), (-6.4, .8), (-5, .9), (-4.8, 1.2)], iron)
    H0, H1 = V((-23, -6.6, 9.4)), V((29, 5.6, 13.8)); hair = mat('#fbf4e2', '#e6d9b8', .6, scale=(1, 1, 1), size=3); d = (H1 - H0).normalized(); up = V((0, 0, 1))
    for i in range(9): tube([H0 + up * (i - 4) * .1, H1 + up * (i - 4) * .1], .075, hair)
    bow = mat('#9a5a2c', '#6d3a17', .35, .4, scale=(.3, 1, 1), size=.6); tube([H0 - d * 9 - up * .4, H0 - d * 3 + up * .3, H0 + d * 4 + up * 2.2, (H0 + H1) / 2 + up * 3.3, H1 - d * 5 + up * 2.6, H1 + d * .6 + up * .7, H1 + d * 1.2 - up * .3], [.62, .62, .55, .48, .42, .38, .3], bow, res=24)
    cyl(H0 - d * 7.5 - up * .25, H0 - d * 1.2 + up * .55, .86, mat('#3c2416', '#22130a', .6, size=2)); tube([H0 - d * 1.5, H0 + d * .3], .3, DARK)
    return dict(tgt=(.2, 0, 29.3), d=(.62, -1, .16), h=74, w=66)
def geomungo():
    top = mat('#a86a38', '#6d3c1b', .38, .35, scale=(.05, 1, 1), size=.35); side = mat('#4a2716', '#2b140a', .35, .4, scale=(.06, 1, 1), size=.3); fret = mat('#d9a767', '#b98345', .4, .3, scale=(1, .3, .3), size=.6); lea = mat('#2a201b', '#191310', .55, size=.5); hb = mat('#6b3f22', '#4a2712', .35, .4, size=.6); L, W = 162, 23
    # 공명통: 윗면이 둥글다
    xs = [-L / 2 + L * i / 40 for i in range(41)]; ys = [-1 + 2 * j / 24 for j in range(25)]; wid = lambda x: W / 2 * (1 - .05 * (x < -40) * ((-40 - x) / 41)); zt = lambda y: 6.2 - 1.9 * y * y; vs = [V((x, y * wid(x), zt(y))) for x in xs for y in ys]; n = 25
    add(vs, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(40) for j in range(24)], top)
    for s in (0, 24): add([p for x in xs for p in (V((x, ys[s] * wid(x), 0)), V((x, ys[s] * wid(x) * 1.0, zt(1) + .02)))], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(40)], side)
    for x, e in ((L / 2, 1), (-L / 2, -1)):
        o = add([V((x, y * wid(x), z)) for y in ys for z in (0, zt(y))], [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(24)], side); 
        P = [V((x + e * a, y * (wid(x) + .15), z)) for a in (-.0, 3.2) for y in ys for z in (-.3, zt(y) + .25)]; m = 50
        add(P, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(24)] + [(m + 2 * j, m + 2 * j + 1, m + 2 * j + 3, m + 2 * j + 2) for j in range(24)] + [(2 * j + 1, 2 * j + 3, m + 2 * j + 3, m + 2 * j + 1) for j in range(24)] + [(0, 1, m + 1, m), (48, m + 48, m + 49, 49)], hb, True).data.set_sharp_from_angle(angle=.7)
    for x in (-66, 66): box((x, 0, -1.2), (5, 17, 2.6), side, .5)
    # 대모: 술대가 부딪치는 가죽
    q = [V((x, y * 10.6, zt(y * 10.6 / 11.5) + .12)) for x in (50, 67) for y in ys]; add(q, [(j, 25 + j, 26 + j, j + 1) for j in range(24)], lea)
    Y = [-8.6, -5.1, -1.9, 1.3, 4.7, 8.1]; Z = lambda y: zt(y / 11.5); XH, XT = 70, -68         # 앞(아래)부터 문현, 유현, 대현, 괘상청, 괘하청, 무현
    box((XH, 0, 7.2), (1.6, 21, 2.6), hb, .35); box((XT, 0, 6.6), (1.3, 20, 1.6), hb, .3)
    base = 6.0; fx = [44 - 88 * (1 - (1 - i / 16) ** 1.0) * (1 - .012 * i) * .93 for i in range(16)]; ht = lambda x: 1.2 + (x - XT) / (44 - XT) * 7.0
    for i, x in enumerate(fx): h = ht(x) - .32; box((x, -1.9, base + h / 2 - .2), (.95 - i * .025, 9.4 - i * .06, h + .4), fret, .16)
    line = lambda y, pts, r: cord([V((XH + 5, y * .97, Z(y * .97) - .4)), V((XH, y, 8.7))] + pts + [V((XT, y, 7.6)), V((XT - 6, y, Z(y) + .6))], r, SILK)
    for k in (1, 2, 3): line(Y[k], [V((44, Y[k], base + ht(44) + .12))], [0, .22, .33, .28][k])
    for k, x in ((0, 27), (4, 30), (5, 18)):
        y, h = Y[k], 5.4; z = Z(y); line(y, [V((x, y, z + h + .2))], .26)
        for s in (-1, 1): tube([(x, y, z + h), (x, y + s * .3, z + h * .6), (x, y + s * 1.7, z + .1)], [.42, .55, .5], fret)
        tube([(x, y, z + h * .5), (x, y, z + h)], .52, fret); 
    navy = mat('#2f4f86', '#1f3760', .75, size=2.5)
    for k, y in enumerate(Y):                       # 부들
        for s in (-.55, .55): cord([(-73, y + s * .4, Z(y) + .8), (-79, y + s, Z(y) + 1.0), (-83.5, y * 1.0 + s, Z(y) + .7), (-86, y + s * 1.2, 2.5), (-86.5, y + s * 1.2, -1.6 - (k % 3))], .5, navy)
        lathe([(-.7, 0), (-.7, .9), (0, 1.15), (.7, .9), (.7, 0)], navy, Matrix.Translation((-73.4, y, Z(y) + .9)) @ Matrix.Rotation(pi / 2, 4, 'Y'), 24)
    cyl((24, -19.5, -1), (50, -17.2, -1), .75, BAM())
    return dict(tgt=(0, -2, 2), d=(.05, -1, .86), h=42, w=182)
v = globals()[name]()
# 빛과 카메라. 바탕은 비운다
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; d = V(v['d']).normalized(); t = V(v['tgt']); H, W = v['h'], v['w']; big = max(H, W); cam.data.lens = 85; dist = big / (36 / 85) * 1.04; cam.location = t + d * dist; q = d.to_track_quat('Z', 'Y'); cam.rotation_euler = (q.to_matrix() @ Matrix.Rotation(math.radians(v.get('roll', 0)), 3, 'Z')).to_euler(); cam.data.clip_end = 9999
R = q.to_matrix()
def light(x, y, z, s, e): a = bpy.data.lights.new('l', 'AREA'); a.size = s * big; a.energy = e * big * big * 1.0; o = bpy.data.objects.new('l', a); sc.collection.objects.link(o); o.location = t + (R @ V((x, y, z))) * big; o.rotation_euler = (o.location - t).to_track_quat('Z', 'Y').to_euler()
light(-1.0, 1.3, 1.0, 1.1, 26); light(1.4, .5, .9, 1.2, 12); light(.2, 1.1, -1.2, .8, 14)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
if 'floor' in v: f = box((0, 0, v['floor'] - .5), (900, 900, 1), mat('#ffffff', None, 1), 0); f.is_shadow_catcher = True
r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; r.film_transparent = True; r.threads_mode = 'FIXED'; r.threads = 2; sc.view_settings.view_transform = 'Standard'
k = 1000 / big; r.resolution_x, r.resolution_y = max(8, int(W * k)), max(8, int(H * k)); r.filepath = out; r.image_settings.color_mode = 'RGBA'
if name == 'danso': r.resolution_x = 640; r.resolution_y = 1000
bpy.ops.render.render(write_still=True); print('ok', name)
