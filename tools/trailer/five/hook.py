# 릴스 첫 장면: 책상 위 학습지가 쿵쿵 들썩이다 말랑이가 찢고 튀어나온다. python hook.py 저장폴더 해상도% 샘플 장목록|a-b
import bpy, bmesh, sys, math, random, os, time
import numpy as np
from mathutils import Vector as V, Matrix, Quaternion
OUT, PCT, SPP, FR = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
HERE = os.path.dirname(os.path.abspath(__file__)); TMP = HERE + '/../out/hook'; os.makedirs(TMP + '/world', exist_ok=True); K = HERE + '/../out/v/x1/'; GLB = HERE + '/../../../public/models/malang.glb'
rng = np.random.default_rng(5); pi = math.pi; random.seed(4)
T1, T2, T3, BU, END = 12, 24, 36, 48, 72
lin = lambda c: [((v / 255) / 12.92 if v / 255 < .04 else ((v / 255 + .055) / 1.055) ** 2.4) for v in bytes.fromhex(c[1:])] + [1]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; cy = sc.cycles
cy.samples = SPP; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.adaptive_threshold = .03; cy.max_bounces = 7; cy.transmission_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4
r.resolution_x, r.resolution_y, r.resolution_percentage = 1080, 1920, PCT; r.use_persistent_data = True; r.threads_mode = "FIXED"; r.threads = int(os.environ.get("TH", 4)); sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = float(os.environ.get('EX', .22)); r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; r.use_motion_blur = False
link = sc.collection.objects.link
def node(m, t, **a):
    n = m.node_tree.nodes.new(t); [setattr(n, k, v) for k, v in a.items()]; return n
def material(name, col='#ffffff', rough=.5, **inp):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = lin(col); p.inputs['Roughness'].default_value = rough
    for k, v in inp.items(): p.inputs[k.replace('_', ' ')].default_value = v
    return m, p
def tex(m, path, color=True):
    n = node(m, 'ShaderNodeTexImage'); n.image = bpy.data.images.load(path); n.image.colorspace_settings.name = 'sRGB' if color else 'Non-Color'; return n
def obj(name, v, f, m=None, smooth=True, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(x) for x in v], [], f); o = bpy.data.objects.new(name, me); link(o)
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); idx = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', idx); l.data.foreach_set('uv', np.asarray(uv)[idx].ravel())
    if m: me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); return o
# ---- 책상: 가운데에 구멍이 있고 그 아래에 카트 세상이 있다
HR = .80; cxy = V((.02, .10, 0))
md, p = material('desk', rough=.38, Coat_Weight=.25, Coat_Roughness=.25); t = tex(md, HERE + '/desk.jpg'); L = md.node_tree.links; L.new(t.outputs['Color'], p.inputs['Base Color']); bu = node(md, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = .12; bu.inputs['Distance'].default_value = .01; L.new(t.outputs['Color'], bu.inputs['Height']); L.new(bu.outputs['Normal'], p.inputs['Normal'])
n = 96; ring = [(cxy.x + math.cos(i / n * 2 * pi) * HR, cxy.y + math.sin(i / n * 2 * pi) * HR) for i in range(n)]
def sq(i, a=6.5, b=3.9): c, s = math.cos(i / n * 2 * pi), math.sin(i / n * 2 * pi); k = min(a / max(abs(c), 1e-6), b / max(abs(s), 1e-6)); return (c * k, s * k - .3)
v = [(*q, 0) for q in ring] + [(*sq(i), 0) for i in range(n)] + [(*q, -.16) for q in ring]; f = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)] + [(i, (i + 1) % n, (i + 1) % n + 2 * n, i + 2 * n) for i in range(n)]
obj('desk', v, f, md, False, [(x[0] / 7.2 + .5, x[1] / 4.8 + .5) for x in v]).data.validate()
# ---- 종이
PW, PH, RH, NP, NU, NV, NW = 2.10, 2.97, .92, 11, 12, 22, 24; ROT = math.radians(-4)
ang = np.sort((np.arange(NP) + rng.uniform(-.28, .28, NP)) / NP * 2 * pi); ang = np.append(ang, ang[0] + 2 * pi)
jag = []
for k in range(NP):
    j = np.cumsum(rng.normal(0, .055, NV + 1)); j -= np.linspace(0, j[-1], NV + 1); jag.append(j + rng.normal(0, .02, NV + 1) * (np.arange(NV + 1) > 0))
jag.append(jag[0]); vs = np.linspace(.0, 1, NV + 1); us = np.linspace(0, 1, NU + 1)
A0, V0 = [], []; rest, kind = [], []; faces = []; PET = []
c0 = np.array([cxy.x, cxy.y])
for k in range(NP):
    base = len(rest); a, b = ang[k] + jag[k], ang[k + 1] + jag[k + 1]; mid = (ang[k] + ang[k + 1]) / 2
    for i, vv in enumerate(vs):
        for u in us: th = a[i] + (b[i] - a[i]) * u; rest.append((math.cos(th) * vv * RH, math.sin(th) * vv * RH)); kind.append(k)
    for i in range(NV):
        for j in range(NU): q = base + i * (NU + 1) + j; faces.append((q, q + NU + 1, q + NU + 2, q + 1))
    PET.append((base, mid, rng.uniform(0, .30), rng.uniform(1.75, 2.55), rng.uniform(1.2, 2.2), rng.uniform(0, 1.2)))
base = len(rest); TH = np.concatenate([ang[k] + (ang[k + 1] - ang[k]) * us[:-1] for k in range(NP)]); M = len(TH)
def rect(th):       # 종이 테두리와 만나는 곳 (종이는 살짝 돌아가 있다)
    d = np.array([math.cos(th - ROT), math.sin(th - ROT)]); o = np.array([math.cos(ROT) * c0[0] + math.sin(ROT) * c0[1], -math.sin(ROT) * c0[0] + math.cos(ROT) * c0[1]]); ks = []
    for ax, h in ((0, PW / 2), (1, PH / 2)):
        if abs(d[ax]) > 1e-9: ks.append((math.copysign(h, d[ax]) - o[ax]) / d[ax])
    return min(ks)
KS = np.array([rect(t) for t in TH]); ws = np.linspace(0, 1, NW + 1) ** 1.15
for w in ws:
    for t, k in zip(TH, KS): rr = RH + (k - RH) * w; rest.append((math.cos(t) * rr, math.sin(t) * rr)); kind.append(-1)
for i in range(NW):
    for j in range(M): q = base + i * M; faces.append((q + j, q + M + j, q + M + (j + 1) % M, q + (j + 1) % M))
rest = np.array(rest); kind = np.array(kind); world = rest + c0; loc = np.stack([math.cos(ROT) * world[:, 0] + math.sin(ROT) * world[:, 1], -math.sin(ROT) * world[:, 0] + math.cos(ROT) * world[:, 1]], 1); uv = np.stack([loc[:, 0] / PW + .5, loc[:, 1] / PH + .5], 1)
mp, p = material('paper', rough=.72); L = mp.node_tree.links; t = tex(mp, TMP + '/sheet.png'); g = node(mp, 'ShaderNodeNewGeometry'); mx = node(mp, 'ShaderNodeMix', data_type='RGBA'); L.new(g.outputs['Backfacing'], mx.inputs['Factor']); L.new(t.outputs['Color'], mx.inputs[6]); mx.inputs[7].default_value = (.80, .79, .75, 1); L.new(mx.outputs[2], p.inputs['Base Color'])
tr = node(mp, 'ShaderNodeBsdfTranslucent'); L.new(mx.outputs[2], tr.inputs['Color']); ms = node(mp, 'ShaderNodeMixShader'); ms.inputs[0].default_value = .30; o = mp.node_tree.nodes['Material Output']; L.new(p.outputs[0], ms.inputs[1]); L.new(tr.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], o.inputs[0])
nz = node(mp, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 260; b = node(mp, 'ShaderNodeBump'); b.inputs['Strength'].default_value = .06; b.inputs['Distance'].default_value = .004; L.new(nz.outputs[0], b.inputs['Height']); L.new(b.outputs[0], p.inputs['Normal'])
paper = obj('paper', [(*q, 0) for q in world], faces, mp, True, uv)
RR = np.hypot(rest[:, 0], rest[:, 1]); TT = np.arctan2(rest[:, 1], rest[:, 0])
# 구김: 여러 방향의 뾰족한 주름
CR = [(rng.uniform(0, pi), rng.uniform(5, 13), rng.uniform(0, 6)) for _ in range(9)]
crumple = sum((1 - np.abs(np.sin((rest[:, 0] * math.cos(a) + rest[:, 1] * math.sin(a)) * w + p + 1.4 * np.sin(rest[:, 0] * 3.1 * math.sin(a) + rest[:, 1] * 2.7 * math.cos(a)))) ** .8) for a, w, p in CR) / 9
def spring(x, k=.24, w=.62): return 0 if x < 0 else (1 - math.exp(-k * x) * math.cos(w * x))
def imp(x, a): return 0 if x < 0 else a * (x / 1.6 if x < 1.6 else math.exp(-(x - 1.6) / 4) * math.cos((x - 1.6) * .5))
SP = np.concatenate([[0], np.cumsum([1.5 if x < 3 else .50 if x < 10 else 1.1 for x in np.arange(0, 60, .25)]) * .25]); tau = lambda f: 0 if f <= BU else float(np.interp((f - BU) * 4, np.arange(len(SP)), SP))
def bulge(f): return imp(f - T1, .26) + imp(f - T2, .42) + imp(f - T3, .50) + (.035 if f >= T1 else 0) + (.075 if f >= T2 else 0) + (.15 if f >= T3 else 0) + (max(0, f - 41) / 7) ** 2 * .22 + (math.sin(f * 2.6) * .012 if f > 38 else 0)
def paper_at(f):
    A = min(bulge(f), .85) if f < BU else .5 * math.exp(-tau(f) / 2.2) + .10; Z = A * np.exp(-(RR / .60) ** 2) + .02 * np.clip((RR - .9), 0, 9) ** 2 * (1 + .6 * np.sin(TT * 3 + 1))
    kr = (.0 if f < T1 else .035 if f < T2 else .06 if f < T3 else .085) * np.exp(-(RR / 1.05) ** 2); Z += kr * crumple + .004; P = np.stack([world[:, 0], world[:, 1], Z], 1)
    pull = 1 - A * .07 * np.exp(-(RR / 1.1) ** 2) * (1 - min(1, max(0, (f - BU + 1) / 2.5))); P[:, :2] = c0 + rest * pull[:, None]
    for base, mid, s0, ph, curl, dl in PET:
        sl = slice(base, base + (NV + 1) * (NU + 1)); e = np.array([math.cos(mid), math.sin(mid)]); tn = np.array([-e[1], e[0]]); q = rest[sl].reshape(NV + 1, NU + 1, 2)
        if f < T3: phi = 0
        elif f < BU: phi = .16 + .10 * math.sin(f * 2.1 + mid * 3) + ((f - T3) / 12) ** 2 * .35
        else: phi = .5 + (ph - .5) * spring(max(0, tau(f) - dl * .6), .30, .55)
        if phi == 0: continue
        lon, lat = q @ e, q @ tn; H = lon[-1:]; s = np.clip(H - lon, 0, None) / RH; g = np.clip((s - s0) / .34, 0, 1); an = phi * (g * g * (3 - 2 * g)) * (1 + (curl - 1) * np.clip((s - s0 - .3) / .7, 0, 1) * min(1, phi)); ds = np.diff(s, axis=0, prepend=s[:1] * 0) * RH; 
        # s 는 가운데가 크다: 바깥(경첩)에서 안쪽으로 따라가며 휜다
        an2 = an[::-1]; dd = np.diff(np.concatenate([np.zeros((1, NU + 1)), s[::-1]]), axis=0) * RH; cx = np.cumsum(-np.cos(an2) * dd, 0)[::-1]; cz = np.cumsum(np.sin(an2) * dd, 0)[::-1]; hz = Z[sl].reshape(NV + 1, NU + 1)
        L2 = H + cx; BB = min(1, max(0, (f - BU + 1) / 2.5)); XY = c0 + L2[..., None] * e + lat[..., None] * tn; q0 = P[sl, :2].reshape(NV + 1, NU + 1, 2); P[sl] = np.concatenate([q0 * (1 - BB) + XY * BB, np.maximum(hz * (1 - BB) + hz[-1:] * BB + cz, .004)[..., None]], -1).reshape(-1, 3)
    return P
# ---- 튀는 종잇조각
bits = []
for i in range(54):
    k = rng.integers(3, 6); a = np.sort(rng.uniform(0, 2 * pi, k)); s = rng.uniform(.03, .11) * (1.5 if i < 9 else 1); q = np.stack([np.cos(a) * s, np.sin(a) * s * rng.uniform(.5, 1), rng.normal(0, s * .22, k)], 1); u0 = rng.uniform(.15, .8, 2); o = obj('bit', q, [tuple(range(k))], mp, False, u0 + q[:, :2] * .33); th = rng.uniform(0, 2 * pi); sp = rng.uniform(.10, .34); bits.append((o, np.array([c0[0] + math.cos(th) * .25, c0[1] + math.sin(th) * .25, .2]), np.array([math.cos(th) * sp, math.sin(th) * sp, rng.uniform(.18, .42)]), V(rng.normal(0, 1, 3)).normalized(), rng.uniform(-.5, .5)))
# ---- 연필과 지우개
def group(name): e = bpy.data.objects.new(name, None); link(e); return e
pen = group('pen'); R0 = .062; hexa = lambda z, q=R0, n=6: [(math.cos(i / n * 2 * pi) * q, math.sin(i / n * 2 * pi) * q, z) for i in range(n)]
def lathe(name, secs, m, par, nn=6, smooth=False):
    v = [q for z, q in secs for q in hexa(z, q, nn)]; f = [(i * nn + j, i * nn + (j + 1) % nn, (i + 1) * nn + (j + 1) % nn, (i + 1) * nn + j) for i in range(len(secs) - 1) for j in range(nn)] + [tuple(range(nn))[::-1], tuple(range((len(secs) - 1) * nn, len(secs) * nn))]; o = obj(name, v, f, m, smooth); o.parent = par; return o
lathe('b', [(0, R0), (1.42, R0)], material('py', '#f0b018', .28, Coat_Weight=.8)[0], pen); lathe('w', [(1.42, R0 * .98), (1.62, .018)], material('pw', '#e3bd8a', .7)[0], pen, 18, True); lathe('l', [(1.618, .019), (1.67, .004)], material('pl', '#2b2b30', .35)[0], pen, 12, True); lathe('f', [(-.12, R0 * 1.04), (0, R0 * 1.04)], material('pf', '#b9bcc2', .22, Metallic=1.)[0], pen, 20, True); lathe('e', [(-.23, .045), (-.215, .058), (-.12, .058)], material('pe', '#e06a62', .7)[0], pen, 20, True)
def box(name, a, b, m, par, bev=.02):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = b; bpy.ops.object.transform_apply(scale=True); o.location = a; x = o.modifiers.new('b', 'BEVEL'); x.width = bev; x.segments = 4; o.data.materials.append(m); o.parent = par; [setattr(q, 'use_smooth', True) for q in o.data.polygons]; return o
er = group('er'); box('e1', (0, 0, .11), (.52, .24, .2), material('ew', '#f4f3ee', .6, Subsurface_Weight=.2)[0], er, .045); box('e2', (.09, 0, .11), (.36, .25, .212), material('es', '#2467c8', .45)[0], er, .012); box('e3', (.09, 0, .11), (.10, .252, .214), material('es2', '#f4f3ee', .45)[0], er, .012)
# ---- 말랑이
bpy.ops.import_scene.gltf(filepath=GLB); SRC = {o.name: o for o in bpy.context.selected_objects if o.type == 'MESH'}
for o in SRC.values(): o.hide_render = True
def jelly(col, part):
    m = bpy.data.materials.new('j'); m.use_nodes = True; nt = m.node_tree; L = nt.links; p = nt.nodes['Principled BSDF']; o = nt.nodes['Material Output']; at = node(m, 'ShaderNodeVertexColor'); u = node(m, 'ShaderNodeUVMap'); s = node(m, 'ShaderNodeSeparateXYZ'); L.new(u.outputs[0], s.inputs[0]); mu = node(m, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mu.inputs['Factor'].default_value = 1; L.new(at.outputs[0], mu.inputs[6]); mu.inputs[7].default_value = lin(col); mi = node(m, 'ShaderNodeMix', data_type='RGBA'); L.new(s.outputs[0], mi.inputs['Factor']); L.new(mu.outputs[2], mi.inputs[6]); L.new(at.outputs[0], mi.inputs[7]); C = mi.outputs[2]
    p.inputs['Roughness'].default_value = .10 if part == 'body' else .25; p.inputs['Coat Weight'].default_value = 1; p.inputs['Coat Roughness'].default_value = .04; p.inputs['Subsurface Radius'].default_value = (.35, .35, .35)
    if part == 'solid': p.inputs['Subsurface Weight'].default_value = .5; p.inputs['Subsurface Scale'].default_value = .25; L.new(C, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .16
    elif part == 'body':
        c = lin(col); p.inputs['Base Color'].default_value = c; p.inputs['Subsurface Weight'].default_value = .7; p.inputs['Subsurface Scale'].default_value = .45
        gl = node(m, 'ShaderNodeBsdfTransparent'); gl.inputs[0].default_value = [min(1, x * .75 + .25) for x in c[:3]] + [1]; lw = node(m, 'ShaderNodeLayerWeight'); lw.inputs[0].default_value = .35; rp = node(m, 'ShaderNodeMapRange'); L.new(lw.outputs['Facing'], rp.inputs[0]); rp.inputs[1].default_value = 0; rp.inputs[2].default_value = .75; rp.inputs[3].default_value = .42; rp.inputs[4].default_value = .97; ms = node(m, 'ShaderNodeMixShader'); L.new(rp.outputs[0], ms.inputs[0]); L.new(gl.outputs[0], ms.inputs[1]); L.new(p.outputs[0], ms.inputs[2]); L.new(ms.outputs[0], o.inputs[0])
    else:
        L.new(C, p.inputs['Base Color'])
        if part == 'in': L.new(C, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .55
    return m
HUE = dict(star='#1fcaa2', flower='#f7d51d', fish='#3da5f5', pudding='#f4483c', glitter='#a052dc', slime='#7ccb35', cheese='#ffb730', mochi='#fbeee0')
def malang(kind):
    g = group(kind); col = HUE[kind]; seeth = kind in ('star', 'flower', 'fish', 'glitter')
    def put(n, m, x=(0, 0, 0), rot=None, k=1):
        if n not in SRC: return
        o = bpy.data.objects.new(n, SRC[n].data.copy()); link(o); o.data.materials.clear(); o.data.materials.append(m); o.parent = g; o.location = (x[0], -x[2], x[1]); o.scale = (k,) * 3
        if rot: o.rotation_euler = rot
        s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1 if n in ('body', 'foot', 'arm') or n.endswith('_out') else 0; return o
    if seeth: b = put('body', jelly(col, 'body')); i = put('body', jelly(col, 'solid')); i.scale = (.74, .74, .74); i.location = (0, .05, .09); put(kind + '_in', jelly(col, 'in'))
    else: put('cheese_body' if kind == 'cheese' else 'body', jelly(col, 'solid'))
    out = jelly(col, 'out'); put(kind + '_out', out); so = jelly(col, 'solid')
    for s in (-1, 1): put('foot', so, (s * .3, -.02, .34), (.5, 0, 0)); a = put('arm', so, (s * .80, .60, .06), (0, -s * 2.35, 0))
    return g
def key(f, ks): x = [k[0] for k in ks]; return [float(np.interp(f, x, [k[1][i] for k in ks])) for i in range(len(ks[0][1]))]
def smooth(f, ks):  # 부드럽게 잇는 길 (단조 3차)
    from scipy.interpolate import PchipInterpolator as Q; x = [k[0] for k in ks]; return Q(x, np.array([k[1] for k in ks], float), axis=0)(min(max(f, x[0]), x[-1]))
ENDING = os.environ.get('MODE') == 'end'; HERO = malang('star'); PALS = [(malang(k), a, d, s) for k, a, d, s in (('pudding', 2.5, 5, .50), ('flower', .6, 7, .46), ('fish', 4.4, 9, .44), ('glitter', 1.6, 6, .42))]
# ---- 카트 세상 (구멍 아래)
FOV = 65; ZC = -.75; ZP = -3.4; hh = 2 * (ZC - ZP) * math.tan(math.radians(FOV / 2)); ww = hh * 9 / 16
def below(f):
    from PIL import Image, ImageFilter
    p = f'{TMP}/world/{f:04d}'
    if not os.path.exists(p + 'b.jpg'):
        a = Image.open(f'{K}{f:04d}.jpg').convert('RGB'); s = np.asarray(a.resize((270, 480))); q = np.pad(s, ((480, 480), (270, 270), (0, 0)), 'edge'); im = Image.fromarray(q); b1, b2 = im.filter(ImageFilter.GaussianBlur(5)), im.filter(ImageFilter.GaussianBlur(26)); yy, xx = np.mgrid[0:q.shape[0], 0:q.shape[1]]; d = np.maximum(np.abs(xx - q.shape[1] / 2) / 135, np.abs(yy - q.shape[0] / 2) / 240) - 1; k = (np.clip(d / .9, 0, 1) * 255).astype('uint8'); Image.composite(b2, b1, Image.fromarray(k)).save(p + 'b.jpg', quality=92)
        m = np.ones((1920, 1080)); w = 110; ey = np.clip(np.minimum(np.arange(1920), np.arange(1920)[::-1]) / w, 0, 1); ex = np.clip(np.minimum(np.arange(1080), np.arange(1080)[::-1]) / w, 0, 1); m = np.minimum.outer(ey, ex); m = m * m * (3 - 2 * m); a.putalpha(Image.fromarray((m * 255).astype('uint8'))); a.save(p + 'a.png', compress_level=1)
    return p
def glow(name, k, z, ext):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; e = node(m, 'ShaderNodeEmission'); t = node(m, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(below(10) + ext); nt.links.new(t.outputs[0], e.inputs[0]); o = nt.nodes['Material Output']
    if ext == 'a.png': tr = node(m, 'ShaderNodeBsdfTransparent'); ms = node(m, 'ShaderNodeMixShader'); nt.links.new(t.outputs[1], ms.inputs[0]); nt.links.new(tr.outputs[0], ms.inputs[1]); nt.links.new(e.outputs[0], ms.inputs[2]); nt.links.new(ms.outputs[0], o.inputs[0])
    else: nt.links.new(e.outputs[0], o.inputs[0])
    x, y = ww * k / 2, hh * k / 2; obj(name, [(cxy.x - x, cxy.y - y, z), (cxy.x + x, cxy.y - y, z), (cxy.x + x, cxy.y + y, z), (cxy.x - x, cxy.y + y, z)], [(0, 1, 2, 3)], m, False, [(0, 0), (1, 0), (1, 1), (0, 1)]); return t.image, e.inputs[1], ext
IM = [glow('world', 1, ZP, 'a.png'), glow('world2', 3, ZP - .02, 'b.jpg')]
# ---- 빛
bg = sc.world = bpy.data.worlds.new('w'); bg.use_nodes = True; bg.node_tree.nodes['Background'].inputs[0].default_value = (.95, .93, .88, 1); bg.node_tree.nodes['Background'].inputs[1].default_value = .36
def light(t, loc, e, col, to=(0, 0, 0), **a):
    l = bpy.data.lights.new('l', t); l.energy = e; l.color = col; [setattr(l, k, v) for k, v in a.items()]; o = bpy.data.objects.new('l', l); o.location = loc; o.rotation_euler = (V(to) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); link(o); return l, o
SUN = V((-5.2, 5.0, 5.4)); light('SUN', SUN, 4.3, (1, .86, .66), angle=math.radians(1.6)); light('AREA', (-4.5, 2.5, 4), 150, (1, .95, .86), size=3.5); light('AREA', (3.5, -4, 4.5), 60, (.86, .93, 1), size=4)
# 창틀 그림자
mb, _ = material('bar', '#000000', 1); d = SUN.normalized(); a = d.cross(V((0, 0, 1))).normalized(); b2 = a.cross(d); C = SUN * .55
for s in (-2.1, -.95, .25, 1.6, 2.9):
    q = [C + a * (s + e) + b2 * h for e, h in ((-.10, -4), (.10, -4), (.10, 4), (-.10, 4))]; setattr(obj('bar', q, [(0, 1, 2, 3)], mb), 'visible_camera', False)
for s in (-1.75, .75, 2.4): q = [C + b2 * (s + e) + a * h for e, h in ((-.09, -5), (.09, -5), (.09, 5), (-.09, 5))]; setattr(obj('bar', q, [(0, 1, 2, 3)], mb), 'visible_camera', False)
UL, UO = light('POINT', (cxy.x, cxy.y, .03), 0, (1, .62, .22), shadow_soft_size=.12)
# ---- 교실 (먼 배경)
mr = bpy.data.materials.new('room'); mr.use_nodes = True; e = node(mr, 'ShaderNodeEmission'); t = node(mr, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(HERE + '/room.jpg'); mr.node_tree.links.new(t.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1.25; mr.node_tree.links.new(e.outputs[0], mr.node_tree.nodes['Material Output'].inputs[0]); RY = 11; rw = 10.6; rh = rw * 1.5; z0 = -6.4
room = obj('room', [(-rw / 2, RY, z0), (rw / 2, RY, z0), (rw / 2, RY, z0 + rh), (-rw / 2, RY, z0 + rh)], [(0, 1, 2, 3)], mr, False, [(0, 0), (1, 0), (1, 1), (0, 1)]); room.visible_shadow = False
# ---- 카메라
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); link(cam); sc.camera = cam; cd.sensor_fit = 'VERTICAL'; cd.angle = math.radians(FOV); cd.dof.use_dof = True; cd.clip_start = .02
PA = [(0, (.10, -2.98, 2.42)), (47, (.03, -2.66, 2.12)), (52, (.0, -3.02, 1.80)), (58, (0, -2.86, 1.90)), (63, (0, -1.55, 2.12)), (67, (.01, -.35, 1.35)), (72, (cxy.x, cxy.y - .001, ZC))]
LO = [(0, (.02, .52, .18)), (47, (.01, .42, .34)), (52, (0, .20, .98)), (58, (0, .20, 1.10)), (63, (0, .12, .1)), (67, (cxy.x, cxy.y, -1)), (72, (cxy.x, cxy.y + .02, ZP))]
def frame(f):
    P = paper_at(f); paper.data.vertices.foreach_set('co', P.ravel()); paper.data.update()
    t = tau(f)
    for o, p0, v, ax, w in bits:
        o.hide_render = f < BU; o.location = p0 + v * t * 1.15 + np.array([0, 0, -.0125]) * t * t; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Quaternion(ax, w * t)
    def hop(ph): return sum(max(0, h * (x := f - T - ph) - .5 * h / 3.4 * x * x) if 0 < f - T - ph < 6.8 else 0 for T, h in ((T1, .06), (T2, .11), (T3, .15)))
    tt = t; fly = max(0, .30 * tt - .012 * tt * tt)
    pen.rotation_mode = 'XYZ'; pen.location = (1.30 + .03 * tt, -.55 - .01 * tt, R0 + hop(0) + fly * .8); pen.rotation_euler = (math.radians(-90) + .06 * hop(0) * 20 + tt * .07, 0, math.radians(14) + hop(0) * .8 + tt * .1); er.location = (-1.22 - .05 * tt, -.35 - .03 * tt, hop(.6) * 1.2 + fly); er.rotation_euler = (hop(.6) * 1.6 + tt * .16, hop(.6) * 1.1, math.radians(24) + tt * .12)
    UL.energy = 0 if f < T1 else (imp(f - T1, 9) + imp(f - T2, 22) + imp(f - T3, 40) + (2 if f < T2 else 6 if f < T3 else 16) + max(0, f - 40) * 7 if f < BU else 130 * math.exp(-t / 5) + 40); UL.energy = max(0, UL.energy) * 1.6; UO.location.z = .03 if f < BU else -.35
    # 주인공이 솟구친다
    z = smooth(f, [(BU - 1, (-1.6, 0)), (BU, (-.85, 0)), (BU + 2, (.42, -.05)), (BU + 5, (.78, -.12)), (BU + 9, (.90, -.2)), (BU + 12, (1.15, -.3)), (BU + 16, (3.4, -1.2)), (BU + 24, (7, -2))]); HERO.location = (cxy.x, cxy.y + z[1], z[0]); st = smooth(f, [(BU - 1, (1.35,)), (BU + 2, (1.30,)), (BU + 5, (.99,)), (BU + 7, (.95,)), (BU + 10, (1.03,)), (BU + 13, (1.16,)), (BU + 24, (1.2,))])[0]; HERO.scale = (.98 / st ** .5, .98 / st ** .5, .98 * st); HERO.rotation_euler = (math.radians(-10), 0, math.radians(10 * math.sin(t * .35))); hide(HERO, f < BU - 1 or f > BU + 19)
    for g, a, d, s in PALS:
        q = max(0, t - d * .55); h = -.9 + .52 * q - .021 * q * q; g.location = (cxy.x + math.cos(a) * (.25 + .115 * q), cxy.y + .25 + math.sin(a) * .1 * q, h); g.scale = (s,) * 3; g.rotation_euler = (math.radians(-12), 0, math.sin(q * .3 + a) * .25); hide(g, f < BU or q <= 0)
    im = below(max(10, min(55, round(f - BU - 4 + 10)))); wk = math.pow(2, -sc.view_settings.exposure) * (1 + (0 if f < T1 else 1.6 if f < BU else 1.6 * math.exp(-(f - BU) / 6)))
    for i, s, ext in IM: i.filepath = im + ext; i.reload(); s.default_value = wk
    p, l = V(smooth(f, PA)), V(smooth(f, LO)); sh = sum(a * math.exp(-(f - T) / 2.4) for T, a in ((T1, .022), (T2, .036), (T3, .050), (BU, .085)) if f >= T) + (.004 if f > 40 and f < BU else 0); p += V((math.sin(f * 2.9) * sh, 0, math.cos(f * 3.7) * sh)); cam.location = p; d = (l - p).normalized(); up = V((0, 1, 0)) if f >= 63 else V((0, 0, 1)); q = d.to_track_quat('-Z', 'Y')
    x = d.cross(V((0, .25, 1)).normalized() if f < 60 else V((0, 1, .3)).normalized()).normalized(); y = x.cross(d); cam.rotation_euler = Matrix((x, y, -d)).transposed().to_euler(); foc = (V((cxy.x, cxy.y - .3, .15 if f < BU else .9)) - p).length if f < 62 else 3; cd.dof.focus_distance = foc; cd.dof.aperture_fstop = .55 if f < BU else .9 if f < 62 else 8
def hide(g, h):
    for c in g.children: c.hide_render = h
if ENDING:   # 끝: 찢어진 학습지 위에 말랑이들이 모여 박자에 맞춰 뛴다 (24장이 되풀이된다)
    for k in ('cheese', 'mochi', 'slime'): PALS.append((malang(k), 0, 0, 0))
    PLACE = [(-.92, -.50, .58, 14), (.92, -.58, .56, -12), (1.02, .55, .60, -14), (-1.02, .55, .62, 14), (-.46, 1.15, .66, 6), (.50, 1.20, .66, -6), (-.36, -1.22, .40, 8)]; P9 = paper_at(BU + 60); TOR = 1
    def frame(f):
        paper.data.vertices.foreach_set('co', P9.ravel()); paper.data.update(); frame.n = 1
        for k, (o, p0, v, ax, w) in enumerate(bits): th = k * 2.4; q = .95 + (k % 7) * .17; o.hide_render = k % 3 > 0; o.location = (cxy.x + math.cos(th) * q, cxy.y + math.sin(th) * q * 1.15, .02); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Quaternion(V((0, 0, 1)), k)
        pen.rotation_mode = 'XYZ'; pen.location = (1.62, -.95, R0); pen.rotation_euler = (math.radians(-90), 0, math.radians(8)); er.location = (-1.62, -.75, 0); er.rotation_euler = (0, 0, math.radians(38)); UL.energy = 60; UO.location.z = -.35
        for i, (g, (x, y, s, rz), dl, H) in enumerate([(HERO, (cxy.x, cxy.y + .02, .98, 0), 0, .26)] + [(g, p, .06 + .05 * (j % 3), .34) for j, ((g, *_), p) in enumerate(zip(PALS, PLACE))]):
            b = (f / 12 - dl) % 2; u = b % 1; sd = 1 if b < 1 else -1; a = .72; h = 4 * H * (u / a) * (1 - u / a) if u < a else 0; sq = (1 + .10 * math.cos(u / a * 2 * pi)) if u < a else 1 - .20 * math.sin((u - a) / (1 - a) * pi); g.location = (x, y, h * (1 if i else .8) + (.02 if i == 0 else 0)); g.scale = (s / sq ** .5, s / sq ** .5, s * sq); g.rotation_euler = (math.radians(-9), math.radians(sd * 5 * (math.sin(pi * u / a) if u < a else 0)), math.radians(rz)); hide(g, False)
        for i, s, ext in IM: i.filepath = below(30) + ext; i.reload(); s.default_value = math.pow(2, -sc.view_settings.exposure)
        p, l = V((0, -3.75, 2.05)), V((0, .55, .60)); cam.location = p; d = (l - p).normalized(); x = d.cross(V((0, .25, 1)).normalized()).normalized(); y = x.cross(d); cam.rotation_euler = Matrix((x, y, -d)).transposed().to_euler(); cd.dof.focus_distance = 3.7; cd.dof.aperture_fstop = 1.1
os.makedirs(OUT, exist_ok=True)
if '-' in FR: a, b = map(int, FR.split('-')); L = range(a, b)
else: L = [float(x) for x in FR.split(',')]
for f in L:
    t0 = time.time(); r.resolution_percentage = PCT if f < 48 or PCT < 60 or ENDING else 84; frame(f); r.filepath = f'{OUT}/{int(f):04d}.jpg'; bpy.ops.render.render(write_still=True); print('ok', f, round(time.time() - t0, 1), flush=True)
