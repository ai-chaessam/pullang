# 말랑이 모델을 만들어 GLB로 내보낸다.  실행: python tools/blender/malang.py public/models/malang.glb [미리보기.png]
# 지금은 움직임을 시험하는 임시 몸이다. 원화가 정해지면 이 파일을 고쳐 다시 만든다.
import bpy, sys, math
from mathutils import Vector
out = sys.argv[1]
bpy.ops.wm.read_factory_settings(use_empty=True)

def finish(o, name, sub=0):
    o.name = o.data.name = name
    if sub:
        m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = sub
        bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='s')
    for p in o.data.polygons: p.use_smooth = True
    return o
def ball(name, r=1, seg=28, rings=18):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r); return finish(bpy.context.object, name)
def shape(o, f):
    for v in o.data.vertices: v.co = Vector(f(*v.co))
    return o

# 블렌더 좌표: 위 +Z, 앞 -Y  (GLB로 나가면 위 +Y, 앞 +Z)
def mochi(x, y, z):                       # 아래가 넓고 정수리가 살짝 솟은 찹쌀떡 몸
    t = (z + 1) / 2                       # 0 바닥 ~ 1 정수리
    w = .74 + .13 * math.cos(t * math.pi) + .05 * math.sin(t * math.pi * 2)
    h = t ** .92 * 1.34
    flat = .1 * max(0, .16 - t) / .16     # 바닥은 눌린 모양
    return x * w * (1 + flat), y * w * .94 * (1 + flat), h
shape(ball('body', seg=40, rings=26), mochi)
shape(ball('foot', seg=18, rings=12), lambda x, y, z: (x * .2, y * .25 - .05, z * .13))
shape(ball('arm', seg=16, rings=12), lambda x, y, z: (x * .13 * (1 - .18 * z), y * .13, z * .21 - .13))

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); return finish(bpy.context.object, name)
def at(o, p, s=(1, 1, 1), r=(0, 0, 0)):
    o.location = p; o.scale = s; o.rotation_euler = r
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

join([at(ball('e', seg=16, rings=12), (s * .235, -.655, .72), (.078, .035, .105)) for s in (-1, 1)], 'eyes')
join([at(ball('g', seg=10, rings=8), (s * .235 + .026, -.69, .76), (.027, .012, .032)) for s in (-1, 1)], 'glint')
join([at(ball('c', seg=14, rings=8), (s * .41, -.565, .58), (.085, .03, .05), (0, 0, s * .55)) for s in (-1, 1)], 'cheek')
bpy.ops.mesh.primitive_torus_add(major_segments=18, minor_segments=6, major_radius=.062, minor_radius=.017)
m = bpy.context.object                    # 웃는 입: 고리의 아래쪽 반만 쓴다
import bmesh
bm = bmesh.new(); bm.from_mesh(m.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y > .012], context='VERTS'); bm.to_mesh(m.data); bm.free()
at(finish(m, 'mouth'), (0, -.69, .665), (1, 1, 1), (math.pi / 2, 0, 0))

# 몸속에 떠다니는 것
def extrude(name, pts, d, bevel):
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = d; c.bevel_depth = bevel; c.bevel_resolution = 2
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1); s.use_cyclic_u = True
    for b, (x, y) in zip(s.bezier_points, pts): b.co = (x, y, 0); b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(name, c); bpy.context.collection.objects.link(o); o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(rotation=True); return finish(bpy.context.object, name)
polar = lambda n, f: [(math.sin(i / n * 2 * math.pi) * f(i), math.cos(i / n * 2 * math.pi) * f(i)) for i in range(n)]
extrude('star', polar(10, lambda i: .2 if i % 2 == 0 else .1), .03, .025)
extrude('flower', polar(10, lambda i: .2 if i % 2 == 0 else .11), .02, .035)
extrude('fish', [(.2, 0), (.08, .11), (-.07, .06), (-.13, .02), (-.23, .11), (-.2, 0), (-.23, -.11), (-.13, -.02), (-.07, -.06), (.08, -.11)], .025, .03)

for o in bpy.data.objects: print(o.name, len(o.data.vertices), 'verts')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_materials='NONE', export_texcoords=False, export_yup=True)
