# 여러 맵의 모형이 함께 쓰는 빚기 도구: 돌려 빚기, 관, 둥근 상자, 판자, 부드러운 줄.  앞은 +z, 위는 +y
# 색 = 제 색 x 그늘.  uv.x: 1 제 색, 0 게임에서 입힌 색, 2 제 색으로 빛남, -1 입힌 색으로 빛남
import bpy, math, random
from clay import V, Clay, lin, mix, smooth, save
pi = math.pi; cs, sn = math.cos, math.sin; OWN, TINT, GLOW, TGLOW = 1, 0, 2, -1; W = (1, 1, 1)
dim = lambda c, k: tuple(x * k for x in c)
def bake(k, dist, dark, rays=24, floor=0, warm=0):       # 구석일수록 어둡게. warm 이 있으면 그늘에 그 색이 돈다
    ao = k.shade(dist, rays, dark=0, floor=floor); t = (1 + warm, 1, 1 - warm)
    k.c = [c if u in (GLOW, TGLOW) else tuple(x * (dark + (1 - dark) * a) ** (1 / w) for x, w in zip(c, t)) for a, c, u in zip(ao, k.c, k.u)]
def n3(x, y, z): return (sn(x * 1.7 + 1.3 * sn(z * 1.1)) + sn(y * 1.9 + 1.7 * sn(x * .9 + 2)) + sn(z * 1.6 + 1.1 * sn(y * 1.3 + 4))) / 3
def spin(k, prof, seg=32, o=(0, 0, 0), wob=None, ax=None, up=0):
    X, Y, Z = ax or (V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))); rows = []; mid = V(o) + Y * (sum(p[1] for p in prof) / len(prof)); k.out = (lambda p: Y) if up else (lambda p: p - mid)
    for r, y, c, m in prof:
        if r < 1e-4: rows.append([k.add(V(o) + Y * y, c, m)] * seg); continue
        rows.append([k.add(V(o) + X * (cs(q) * r * w) + Y * y + Z * (sn(q) * r * w), c, m) for q in (j / seg * 2 * pi for j in range(seg)) for w in [wob(q, y) if wob else 1]])
    k.grid(rows, True)
def tube(k, pts, rad, col, m, sec=10, flat=1, ref=(0, 0, 1)):
    pts = [V(p) for p in pts]; rows = []; n = len(pts); ref = V(ref)
    for i, p in enumerate(pts):
        d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized(); a = d.cross(ref); a = (a if a.length > .05 else d.cross(V((1, 0, 0)))).normalized(); b = d.cross(a); u = i / (n - 1); rows.append([k.add(p + (a * cs(q) + b * sn(q) * flat) * rad(u), col(u) if col.__code__.co_argcount == 1 else col(u, q), m) for q in (j / sec * 2 * pi for j in range(sec))])
    for i in range(n - 1):
        for j in range(sec): f = [rows[i][j], rows[i][(j + 1) % sec], rows[i + 1][(j + 1) % sec], rows[i + 1][j]]; m0 = (k.v[f[1]] - k.v[f[0]]).cross(k.v[f[2]] - k.v[f[0]]); k.f.append(f if m0.dot(k.v[f[0]] - pts[i]) > 0 else f[::-1])
    if (pts[0] - pts[-1]).length > 1e-3:
        for i, s in ((0, -1), (n - 1, 1)): d = (pts[min(n - 1, i + 1)] - pts[max(0, i - 1)]).normalized() * s; k.out = lambda p, d=d: d; c = k.add(pts[i] + d * rad(i / (n - 1)) * .45, col(i / (n - 1)) if col.__code__.co_argcount == 1 else col(i / (n - 1), 0), m); k.grid([[c] * sec, rows[i]], True)
def curve(P, n):                                 # 점들을 지나는 매끄러운 줄
    P = [V(p) for p in P]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; r = []
    for i in range(n + 1):
        t = i / n * (len(P) - 3); j = min(len(P) - 4, int(t)); t -= j; a, b, c, d = P[j:j + 4]; r.append(b * .5 * 2 + ((c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) * .5)
    return r
def lump(k, c, h, col, m=1, yaw=0, bump=0, seg=20, rings=12, tilt=0, power=4, roll=0):
    c = V(c); ax, ay, az = V((cs(yaw), 0, -sn(yaw))), V((0, 1, 0)), V((sn(yaw), 0, cs(yaw))); rows = []
    if tilt: ax, ay = ax * cs(tilt) + ay * sn(tilt), ay * cs(tilt) - ax * sn(tilt)
    if roll: ay, az = ay * cs(roll) + az * sn(roll), az * cs(roll) - ay * sn(roll)
    e = 2 / power; pw = lambda t: math.copysign(abs(t) ** e, t); k.out = lambda p: p - c; s = random.uniform(0, 90)
    for i in range(rings + 1):
        a = pi * i / rings; row = []
        for j in range(seg):
            if i in (0, rings) and j: row.append(row[0]); continue
            b = 2 * pi * (j + .5) / seg; x, y, z = pw(sn(a)) * pw(cs(b)), pw(cs(a)), pw(sn(a)) * pw(sn(b)); w = 1 + bump * n3(x * 3 + s, y * 3 + s, z * 3 - s); p = c + ax * x * h[0] * w + ay * y * h[1] * w + az * z * h[2] * w; row.append(k.add(p, col(p, x, y, z) if callable(col) else col, m))
        rows.append(row)
    k.grid(rows, True)
def loft(k, S, col, m=1, seg=24, power=2):     # 앞뒤(z)로 이어지는 몸통.  S = [(z, x, y, 옆 반지름, 위 반지름, 아래 반지름)]
    rows = []; e = 2 / power; pw = lambda t: math.copysign(abs(t) ** e, t); k.out = lambda p: p - V((0, S[len(S) // 2][2], max(S[-1][0], min(S[0][0], p.z)) if S[0][0] > S[-1][0] else max(S[0][0], min(S[-1][0], p.z))))
    for z, x, y, rx, ru, rd in S:
        if rx < 1e-4: rows.append([k.add((x, y, z), col(x, y, z, 0), m)] * seg); continue
        rows.append([k.add((x + pw(cs(q)) * rx, y + pw(sn(q)) * (ru if sn(q) > 0 else rd), z), col(x + cs(q) * rx, y + sn(q), z, sn(q)), m) for q in (j / seg * 2 * pi for j in range(seg))])
    k.grid(rows, True)
def rbox(k, c, h, r, col, m=OWN, yaw=0, pitch=0, roll=0, b=3, cut=1, taper=0):      # 모서리가 둥근 상자. h 는 반쪽 크기, cut 은 옆면을 위아래로 나누는 수, taper 는 위로 갈수록 좁아지는 정도
    c = V(c); r = min(r, *h) * .999; X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))
    from mathutils import Matrix as M
    q = M.Rotation(yaw, 3, 'Y') @ M.Rotation(pitch, 3, 'X') @ M.Rotation(roll, 3, 'Z'); f = col if callable(col) else lambda p, x, y, z: col
    def put(x, y, z): t = 1 - taper * (y / h[1] * .5 + .5); p = c + q @ V((x * t, y, z * t)); return k.add(p, f(p, x / h[0], y / h[1], z / h[2]), m)
    k.out = lambda p: p - c; rows = []; ring = [(sx, sz, a) for (sx, sz, a0) in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)) for a in (a0 + pi / 2 * i / b for i in range(b + 1))]
    lat = [(pi / 2 * i / b, 1) for i in range(b + 1)]; ys = [(sn(pi / 2 - t) * r + h[1] - r, sn(t)) for t, _ in lat] + [((h[1] - r) * (1 - 2 * i / cut), 1) for i in range(1, cut)] + [(-(sn(t) * r + h[1] - r), cs(t)) for t, _ in lat]
    for y, w in ys: rows.append([put(sx * (h[0] - r) + cs(a) * r * w, y, sz * (h[2] - r) + sn(a) * r * w) for sx, sz, a in ring])
    n = len(ring); st = b + 1
    for row, s in ((rows[0], 1), (rows[-1], -1)):
        g = [row[i] for i in range(n)]; f0 = [g[j * st] for j in range(4)]; nn = (k.v[f0[1]] - k.v[f0[0]]).cross(k.v[f0[2]] - k.v[f0[0]]); k.f.append(f0 if nn.dot(q @ Y) * s > 0 else f0[::-1])
    k.grid(rows, True)
def plate(k, pts, z0, z1, col, m=OWN, bev=.03, at=None):   # 옆모습(점들)을 두께만큼 밀어 만든 판. at(x, y, z) 로 자리를 옮긴다. 점은 시계 반대로
    at = at or (lambda x, y, z: (x, y, z)); n = len(pts); f = col if callable(col) else lambda *_: col; cx = sum(p[0] for p in pts) / n; cy = sum(p[1] for p in pts) / n
    def inset(d):
        r = []
        for i in range(n):
            a, b, c = V((*pts[i - 1], 0)), V((*pts[i], 0)), V((*pts[(i + 1) % n], 0)); e1 = (b - a).normalized(); e2 = (c - b).normalized(); t = (e1 + e2); t = t.normalized() if t.length > 1e-6 else e1; nr = V((-t.y, t.x, 0)); s = max(.35, V((-e1.y, e1.x, 0)).dot(nr)); r.append(b + nr * d / s)
        return r
    rows = [[k.add(at(p.x, p.y, z), f(p.x, p.y, z), m) for p in inset(d)] for z, d in ((z1, bev), (z1 - bev, 0), (z0 + bev, 0), (z0, bev))]; O = V(at(cx, cy, (z0 + z1) / 2)); start = len(k.f)
    for a, b in zip(rows, rows[1:]):
        for i in range(n): j = (i + 1) % n; k.f.append([a[i], b[i], b[j], a[j]])
    k.f.append(rows[0][:]); k.f.append(rows[-1][::-1]); A = V(at(0, 0, 1)) - V(at(0, 0, 0)); q = k.f[-2]; nn = V()
    for i in range(1, len(q) - 1): nn += (k.v[q[i]] - k.v[q[0]]).cross(k.v[q[i + 1]] - k.v[q[0]])
    if nn.dot(A) < 0: k.f[start:] = [g[::-1] for g in k.f[start:]]
def leaf(k, base, d, l, w, col, m=OWN, bendy=.5, side=None, n=7, cup=.18, notch=0):         # 잎사귀 한 장. d 는 뻗는 쪽
    base = V(base); d = V(d).normalized(); S = V(side) if side else d.cross(V((0, 1, 0))); S = (S if S.length > .05 else V((1, 0, 0))).normalized(); rows = []; p = base.copy(); f0 = len(k.f); up = S.cross(d); k.out = lambda q: up if up.y > 0 else -up
    for i in range(n + 1):
        u = i / n; ww = w * sn(pi * min(1, .06 + .94 * u) ** .72) * (1 - notch * (i % 2)) + .004; dd = (d + V((0, -bendy * u * 1.3, 0))).normalized(); N = S.cross(dd); N = N if N.y > 0 else -N; rows.append([k.add(p + S * (s * ww) + N * (cup * abs(s) * ww), col(u, s) if callable(col) else col, m) for s in (-1, -.5, 0, .5, 1)]); p = p + dd * (l / n)
    k.grid(rows); k.f += [g[::-1] for g in k.f[f0:]]
def candle(k, p, h=.3, r=.055, wax='#fff3da'):
    x, y, z = p; c = lin(wax); spin(k, [(r * 1.0, y, dim(c, .75), OWN), (r, y + h * .5, c, OWN), (r * 1.02, y + h * .94, c, OWN), (r * .7, y + h, mix(c, lin('#ffb84a'), .5), GLOW), (0, y + h * .98, lin('#ffb84a'), GLOW)], 10, (x, 0, z)); f, g = lin('#ffe27a'), lin('#ff8a1e')
    k.out = lambda q: q - V((x, y + h + r * 2, z)); spin(k, [(0, y + h, g, GLOW), (r * .62, y + h + r * .9, g, GLOW), (r * .78, y + h + r * 1.7, f, GLOW), (r * .45, y + h + r * 3, f, GLOW), (0, y + h + r * 4.6, lin('#fff6cf'), GLOW)], 9, (x, 0, z))
def finish(name, ratio=1, hard=False):               # 면 줄이기(평평한 곳부터)와 납작한 면의 결 다듬기
    o = bpy.data.objects[name]; bpy.context.view_layer.objects.active = o; mods = []
    if ratio < 1: d = o.modifiers.new('d', 'DECIMATE'); d.ratio = ratio; mods.append('d')
    if hard: d = o.modifiers.new('w', 'WEIGHTED_NORMAL'); d.mode = 'FACE_AREA'; d.weight = 60; d.keep_sharp = False; mods.append('w')
    for m in mods: bpy.ops.object.modifier_apply(modifier=m)
    if ratio < 1 and not hard:
        for p in o.data.polygons: p.use_smooth = True
def pack(path):                                      # 받는 양을 반으로: 결, 색, 표시를 한 바이트씩으로 줄인다 (view/kit.js 의 loadShapes 가 읽는다)
    import struct, json, numpy as np
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); B = b[28 + n:]; T = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; K = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}; out = bytearray(); views = []; accs = []
    def get(i): a = j['accessors'][i]; w = j['bufferViews'][a['bufferView']]; d = np.frombuffer(B, T[a['componentType']], a['count'] * K[a['type']], w.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(a['count'], -1); return d.astype('f4') / {5121: 255, 5123: 65535}[a['componentType']] if a.get('normalized') else d
    def put(d, ct, ty, **x):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': d.nbytes}); accs.append({'bufferView': len(views) - 1, 'componentType': ct, 'count': len(d), 'type': ty, **x}); out.extend(d.tobytes()); return len(accs) - 1
    for m in j['meshes']:
        p = m['primitives'][0]; q = p['attributes']; P = get(q['POSITION']); N = get(q['NORMAL']); C = get(q['COLOR_0'])[:, :3]; U = get(q['TEXCOORD_0']) if 'TEXCOORD_0' in q else np.ones((len(P), 2), 'f4'); four = lambda a: np.concatenate([a, np.zeros((len(a), 4 - a.shape[1]), a.dtype)], 1)
        I = get(p['indices']); p['attributes'] = {'POSITION': put(P.astype('<f4'), 5126, 'VEC3', min=P.min(0).tolist(), max=P.max(0).tolist()), 'NORMAL': put(four(np.round(N * 127).astype('i1')), 5120, 'VEC4', normalized=True), 'COLOR_0': put(four(np.round(np.sqrt(np.clip(C / 1.6, 0, 1)) * 255).astype('u1')), 5121, 'VEC4', normalized=True), 'TEXCOORD_0': put(four(np.round(U).astype('i1')), 5120, 'VEC4')}
        p['indices'] = put(I.reshape(-1, 1).astype('<u2') if len(P) < 65536 else I.reshape(-1, 1).astype('<u4'), 5123 if len(P) < 65536 else 5125, 'SCALAR')
    while len(out) % 4: out.append(0)
    j.update(accessors=accs, bufferViews=views, buffers=[{'byteLength': len(out)}]); J = json.dumps(j, separators=(',', ':')).encode(); J += b' ' * (-len(J) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(J) + len(out)) + struct.pack('<II', len(J), 0x4E4F534A) + J + struct.pack('<II', len(out), 0x004E4942) + out)
