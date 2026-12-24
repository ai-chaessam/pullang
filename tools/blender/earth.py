# 달나라 하늘에 뜨는 지구 그림(가로로 펼친 세계 지도)을 그린다. 해안선은 Natural Earth(퍼블릭 도메인)를 담은 npm 꾸러미 world-atlas 의 land-50m.json
# python -I tools/blender/earth.py land-50m.json public/img/earth.webp
import sys, json, math
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
W, H, K = 1024, 512, 4; j = json.load(open(sys.argv[1])); sx, sy = j['transform']['scale']; tx, ty = j['transform']['translate']; arcs = []
for a in j['arcs']:
    x = y = 0; l = []
    for dx, dy in a: x += dx; y += dy; l.append((x * sx + tx, y * sy + ty))
    arcs.append(l)
def ring(r):                     # 날짜 변경선을 넘어가는 땅은 이어서 펴 놓고, 옆으로 한 바퀴 옮겨 한 번 더 그린다
    l = []; o = 0
    for p in (p for i in r for p in (arcs[i] if i >= 0 else arcs[~i][::-1])):
        if l and abs(p[0] + o - l[-1][0]) > 180: o += 360 if p[0] + o < l[-1][0] else -360
        l.append((p[0] + o, p[1]))
    return l + [(l[-1][0], -90), (l[0][0], -90)] if abs(l[0][0] - l[-1][0]) > 300 else l
im = Image.new('L', (W * K, H * K), 0); d = ImageDraw.Draw(im); px = lambda p: ((p[0] + 180) / 360 * W * K, (90 - p[1]) / 180 * H * K); geos = j['objects']['land']; geos = geos.get('geometries', [geos])
for g in geos:
    for poly in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs']):
        for n, r in enumerate(poly): l = ring(r); [d.polygon([px((x + k, y)) for x, y in l], fill=0 if n else 255) for k in (-360, 0, 360)]
land = np.asarray(im.resize((W, H), Image.LANCZOS), 'f4') / 255; blur = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')).filter(ImageFilter.GaussianBlur(r)), 'f4') / 255
lon, lat = np.meshgrid((np.arange(W) + .5) / W * 360 - 180, 90 - (np.arange(H) + .5) / H * 180); rng = np.random.default_rng(4)
def noise(s): return np.asarray(Image.fromarray((rng.random((max(2, H // s), max(2, W // s))) * 255).astype('u1')).resize((W, H), Image.BICUBIC), 'f4') / 255
nz = noise(40) * .5 + noise(16) * .3 + noise(7) * .2; c = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f4'); mix = lambda a, b, t: a + (b - a) * t[..., None]; st = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
blob = lambda x, y, rx, ry: np.exp(-(((lon - x) / rx) ** 2 + ((lat - y) / ry) ** 2) * 1.4)
sea = mix(np.broadcast_to(c('#1268d6'), (H, W, 3)), c('#38b4ff'), st(.02, .55, blur(land, 9))); sea = mix(sea, c('#8fe9ff'), st(.05, .6, blur(land, 2.2)) * .55); sea = mix(sea, c('#0f55bd'), st(.45, .7, nz) * .25)
dry = np.clip(blob(12, 23, 34, 11) + blob(46, 24, 15, 11) + blob(62, 34, 12, 9) + blob(98, 41, 17, 7) + blob(133, -25, 15, 9) + blob(-110, 34, 11, 8) + blob(20, -24, 9, 7) + blob(-69, -23, 5, 12) + (nz - .5) * .5, 0, 1); g = mix(np.broadcast_to(c('#3fae3f'), (H, W, 3)), c('#79d24a'), st(.35, .65, nz)); g = mix(g, c('#1f8f4a'), np.clip(blob(-60, -5, 16, 12) + blob(22, 0, 14, 9) + blob(112, 0, 16, 9), 0, 1) * .7)
g = mix(g, c('#f0cf7a'), st(.3, .75, dry)); g = mix(g, c('#5fae78'), st(48, 62, lat)); snow = np.clip(st(66, 76, lat + (nz - .5) * 10) + st(-62, -66, lat) + blob(-42, 73, 17, 13) + blob(86, 32, 12, 4) * .5, 0, 1); g = mix(g, c('#f6fbff'), snow)
o = mix(sea, g, land); o = mix(o, c('#eaf6ff'), st(78, 86, lat + (nz - .5) * 8) * (1 - land)); edge = np.clip(blur(land, 1.1) - blur(land, 2.6), -.2, .2); o = o + edge[..., None] * .55
Image.fromarray((np.clip(o, 0, 1) * 255).astype('u1')).save(sys.argv[2], quality=88, method=6)
