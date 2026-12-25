# 처음 화면과 맵 고르는 화면의 큰 그림을 작은 판으로도 만든다 (public/img/s). 화면 크기에 맞는 것을 브라우저가 고른다.
# python tools/icons/small.py   그림을 바꾸거나 맵을 더하면 다시 돌린다
import os, re, sys
from PIL import Image
D = os.path.join(os.path.dirname(__file__), '../../public/img/')
maps = re.findall(r"img: \['img/(\w+)\.webp'", open(os.path.join(D, '../js/main.js'), encoding='utf8').read())
L = [(m, 832, 82) for m in maps] + [('p-' + m, 600, 82) for m in maps] + [('hero', 1440, 84), ('logo3d', 960, 88), ('class', 900, 82), ('report', 960, 82), ('friends', 1100, 84), ('s1', 720, 84), ('s2', 720, 84), ('s3', 720, 84), ('hr', 720, 84)]
a = b = 0
for n, w, q in L:
    im = Image.open(D + n + '.webp'); f = D + 's/' + n + '.webp'
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f, quality=q, method=6)
    x, y = os.path.getsize(D + n + '.webp'), os.path.getsize(f); a += x; b += y; print(n, im.size, x >> 10, '→', w, y >> 10, 'KB')
# 맨 아래 줄의 배경은 처음 그림의 왼쪽 조각만 쓴다 (css/home.css 의 .last)
im = Image.open(D + 'hero.webp'); im.crop((0, 0, 680, im.height)).save(D + 's/foot.webp', quality=84, method=6); print('foot', os.path.getsize(D + 's/foot.webp') >> 10, 'KB')
print(len(L), a >> 10, '→', b >> 10, 'KB')
