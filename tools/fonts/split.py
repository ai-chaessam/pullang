# 글꼴을 두 조각으로 나눈다. 브라우저가 화면에 나온 글자를 보고 필요한 조각만 받는다(css 의 unicode-range).
#   a 화면 문구에 쓰는 글자, b 나머지(문제에 나오는 글자, 이름에 쓸 만한 한글)
# 뒤에 적은 규칙이 이기니, b 를 넓게 먼저 적고 a 를 그 뒤에 적으면 목록이 짧아진다.
# 만들기: python tools/fonts/split.py  (fonttools, brotli 가 있어야 한다. 화면 문구에 새 글자가 많이 늘면 다시 돌린다)
import glob, os, re
from fontTools.ttLib import TTFont
from fontTools import subset
W = 'node_modules/pretendard/dist/web/static/woff2/Pretendard-'
SRC = {'jalnan': 'tools/fonts/jalnan.woff2', 'pretendard-medium': W + 'Medium.woff2', 'pretendard-bold': W + 'Bold.woff2'}
def read(l): return set(''.join(re.sub(r'(^|\s)//.*$', '', open(f, encoding='utf8').read(), flags=re.M) for f in l))
ui = read([f for f in glob.glob('public/js/**/*.js', recursive=True) if 'vendor' not in f and 'standards' not in f and 'demo-qs' not in f] + glob.glob('public/*.html')) | {chr(c) for c in range(32, 127)}
bank = read(glob.glob('src/**/*.js', recursive=True)) | read(['public/js/core/standards.js', 'public/js/demo-qs.js'])
ks = {bytes([a, b]).decode('euc-kr') for a in range(0xb0, 0xc9) for b in range(0xa1, 0xff)}      # 흔한 한글 2350자
css = []
def ranges(s):
    l = sorted(map(ord, s)); out = []; a = b = l[0]
    for c in l[1:] + [None]:
        if c is not None and c == b + 1: b = c; continue
        out.append(f'U+{a:x}' if a == b else f'U+{a:x}-{b:x}'); a = b = c
    return ','.join(out)
for name, src in SRC.items():
    have = {chr(c) for c in TTFont(src).getBestCmap()}; latin = {c for c in have if ord(c) < 0x250 or 0x2000 <= ord(c) < 0x2c00 or 0x3000 <= ord(c) < 0x3400 or 0xff00 <= ord(c) < 0xfff0}
    parts = {'b': (have if name == 'jalnan' else have & (bank | ks | latin)) - ui, 'a': have & ui}
    for k, s in parts.items():
        o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga', 'calt', 'ccmp', 'locl', 'mark', 'mkmk']; o.name_IDs = ['*']; o.notdef_outline = True; o.hinting = False; o.drop_tables += ['FFTM']
        f = subset.load_font(src, o); z = subset.Subsetter(o); z.populate(unicodes=map(ord, s)); z.subset(f); p = f'public/fonts/{name}-{k}.woff2'; subset.save_font(f, p, o); print(p, len(s), os.path.getsize(p) // 1024, 'KB')
        fam, w = ('Jalnan', '') if name == 'jalnan' else ('Pretendard', 'font-weight:100 500;' if 'medium' in name else 'font-weight:600 900;')
        r = ranges(s) if k == 'a' else ranges({chr(c) for lo, hi in ((0xa0, 0x33ff), (0xac00, 0xd7a3), (0xff00, 0xffef)) for c in range(lo, hi + 1)} - (ui - have))      # 글꼴에 없는 화면 글자 때문에 b 를 받지 않게 뺀다
        css.append(f"@font-face{{font-family:{fam};src:url(../fonts/{name}-{k}.woff2) format('woff2');{w}font-display:swap;unicode-range:{r}}}")
open('public/css/fonts.css', 'w').write('\n'.join(css) + '\n'); print('css', len('\n'.join(css)))
