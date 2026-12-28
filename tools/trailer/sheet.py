import sys,glob
from PIL import Image,ImageDraw
d,o,w,c=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); fs=sorted(sys.argv[5:]) or sorted(glob.glob(d+'/**/*.jpg',recursive=True)); h=w*16//9
im=Image.new('RGB',(c*(w+4),-(-len(fs)//c)*(h+4)))
for i,f in enumerate(fs):
    a=Image.open(f).convert('RGB').resize((w,h)); ImageDraw.Draw(a).text((4,4),f.replace(d,'')[-22:],fill='#ff0'); im.paste(a,((i%c)*(w+4),i//c*(h+4)))
im.save(o,quality=88)
