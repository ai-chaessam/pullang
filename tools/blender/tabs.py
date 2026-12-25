# 처음 화면 위쪽 탭에 붙는 작은 3D 그림: 물음표(퀴즈), 깃발 섬(맵), 말랑이 둘(우리 반)
#   python tools/blender/tabs.py <잠깐 쓸 폴더>      줄인 그림은 public/img/t-*.webp 에 넣는다
import bpy, sys, math
from PIL import Image, ImageEnhance
from mathutils import Vector, Matrix
OUT = sys.argv[-1]
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True; r.film_transparent = True; r.resolution_x = r.resolution_y = 384; r.threads_mode = 'FIXED'; r.threads = 3; sc.view_settings.view_transform = 'Standard'
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (.86, .95, 1, 1); b.inputs[1].default_value = .62
    for loc, size, e in [((-3, -4, 5.5), 3.2, 290), ((4, -3, 2), 3, 70), ((1, 4, 4), 3, 170)]:
        l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = 2.5; o = bpy.data.objects.new('c', c); o.location = (0, -6, 2.1); o.rotation_euler = (Vector((0, 0, 0)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
def mat(col, rough=.16, sss=.25, coat=1):
    m = bpy.data.materials.new('m'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; c = [((v / 255) / 12.92 if v / 255 < .04 else ((v / 255 + .055) / 1.055) ** 2.4) for v in bytes.fromhex(col[1:])] + [1]
    p.inputs['Base Color'].default_value = c; p.inputs['Roughness'].default_value = rough; p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .06; p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (.3, .3, .3); p.inputs['Subsurface Scale'].default_value = .3; return m
def done(o, m, smooth=True):
    o.data.materials.clear(); o.data.materials.append(m)
    if smooth: o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    return o
def ball(loc, sc, m, seg=64): bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc); o = bpy.context.object; o.scale = sc; return done(o, m)
def mod(o, k, **a):
    x = o.modifiers.new('x', k); [setattr(x, i, v) for i, v in a.items()]; return o
def puffy(o, m, voxel=.022, it=10): mod(o, 'REMESH', mode='VOXEL', voxel_size=voxel, use_smooth_shade=True); mod(o, 'SMOOTH', factor=.6, iterations=it); return done(o, m)
def tilt(rx=0, rz=0, loc=(0, 0, 0)):
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
    for o in list(bpy.context.scene.objects):
        if o.type == 'MESH' and not o.parent: o.parent = e
    e.rotation_euler = (math.radians(rx), 0, math.radians(rz)); e.location = loc
def shot(n): bpy.context.scene.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True); print('ok', n)

def quiz():      # 굽은 길을 따라 구슬을 꿰고 한 덩어리로 녹인다
    import bmesh; b = bmesh.new(); P = [(.48 * math.cos(math.radians(d)), .42 + .46 * math.sin(math.radians(d))) for d in range(178, -36, -5)]; x, z = P[-1]
    P += [(x + (0 - x) * t - .03 * math.sin(t * math.pi), z + (-.24 - z) * t ** 1.25) for t in [i / 14 for i in range(1, 15)]]
    for i, (x, z) in enumerate(P): r = .265 + .025 * math.sin(i / len(P) * math.pi); bmesh.ops.create_uvsphere(b, u_segments=24, v_segments=14, radius=r, matrix=Matrix.Translation((x, 0, z)) @ Matrix.Diagonal((1, 1.12, 1, 1)))
    bmesh.ops.create_uvsphere(b, u_segments=48, v_segments=28, radius=.29, matrix=Matrix.Translation((0, 0, -.9)) @ Matrix.Diagonal((1, 1.1, .96, 1)))
    m = bpy.data.meshes.new('q'); b.to_mesh(m); o = bpy.data.objects.new('q', m); bpy.context.collection.objects.link(o); puffy(o, mat('#ff4a3d'), .026, 12); tilt(0, -22)
def isle():
    puffy(ball((0, 0, -.62), (.94, .94, .36), mat('#22c7a5')), mat('#22c7a5'), .03, 6); ball((0, 0, -.8), (.74, .74, .4), mat('#0f9aa6'))
    bpy.ops.mesh.primitive_cylinder_add(radius=.12, depth=1.62, location=(-.46, 0, .22), vertices=48); done(bpy.context.object, mat('#0f8f9c')); ball((-.46, 0, 1.04), (.19, .19, .19), mat('#ff4a3d'))
    # 바람에 살짝 부푼 깃발
    import bmesh; m = bpy.data.meshes.new('f'); b = bmesh.new(); n = 28; g = [[b.verts.new((-.42 + 1.36 * i / n, -.12 * math.sin(i / n * 5.2) * i / n * 1.6, .9 - (.98 * j / 14) + .05 * math.sin(i / n * 5.2) - .06 * i / n)) for j in range(15)] for i in range(n + 1)]
    for i in range(n):
        for j in range(14): b.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    b.to_mesh(m); o = bpy.data.objects.new('f', m); bpy.context.collection.objects.link(o); mod(o, 'SOLIDIFY', thickness=.24, offset=0); puffy(o, mat('#ffc21f'), .028, 26); tilt(0, 6, (0, 0, -.02))
def pals():
    ink = mat('#15323a', .1, 0)
    def pal(x, y, z, k, col, blush):
        o = ball((x, y, z), (k, k * .86, k * .9), mat(col)); [setattr(v.co, 'z', -.52 + (v.co.z + .52) * .35) for v in o.data.vertices if v.co.z < -.52]
        for s in (-1, 1):
            ball((x + s * k * .34, y - k * .77, z + k * .1), (k * .14, k * .07, k * .19), ink, 32); ball((x + s * k * .34 - k * .035, y - k * .835, z + k * .17), (k * .045, k * .03, k * .05), mat('#ffffff', .1, 0), 24); ball((x + s * k * .6, y - k * .6, z - k * .12), (k * .13, k * .05, k * .075), mat(blush, .5, 0, 0), 32); ball((x + s * k * .66, y, z + k * .72), (k * .25, k * .2, k * .25), mat(col))
        bpy.ops.mesh.primitive_torus_add(location=(x, y - k * .82, z - k * .06), rotation=(math.pi / 2, 0, 0), major_radius=k * .1, minor_radius=k * .032, major_segments=48); o = bpy.context.object; done(o, ink); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.y > .004], context='VERTS'); b.to_mesh(o.data); b.free()
    pal(.5, .5, .1, .72, '#3aa8f5', '#ff8fa0'); pal(-.3, -.35, -.18, .84, '#ffc928', '#ff8f6b'); tilt(0, 0, (-.02, 0, .02))
for n, f in (('quiz', quiz), ('isle', isle), ('pals', pals)):
    reset(); f(); shot(n)
    a = Image.open(f'{OUT}/{n}.png'); a = a.crop(a.getbbox()); c = ImageEnhance.Brightness(ImageEnhance.Color(a.convert('RGB')).enhance(1.32)).enhance(1.05); c.putalpha(a.getchannel('A')); c.resize((round(a.width * 108 / a.height), 108), Image.LANCZOS).save(f'public/img/t-{n}.webp', quality=92, method=6)
