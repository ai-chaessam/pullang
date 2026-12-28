# 작게 여러 장면을 한꺼번에 찍어 본다: bash look.sh 장면:장들 ...
cd "$(dirname "$0")"; for a in "$@"; do s=${a%%:*}; rm -rf ../out/t5/$s; (timeout 55 node set.cjs $s 270 480 t5/$s ${a#*:} 1 2>&1 | cut -c1-300 | tail -4) & done; wait; python3 - "$@" <<'P'
import sys,glob
from PIL import Image
R=[]
for a in sys.argv[1:]:
    s=a.split(':')[0]; f=sorted(glob.glob(f'../out/t5/{s}/*.jpg'))
    if f: R.append([Image.open(x).resize((186,331)) for x in f])
if not R: sys.exit("그림 없음")
o=Image.new('RGB',(190*max(map(len,R)),335*len(R)),'#fff')
for y,r in enumerate(R):
    for x,i in enumerate(r): o.paste(i,(x*190,y*335))
o.save('../out/look.jpg',quality=88)
P
