# 악보 기호의 테두리를 브라부라(SIL OFL) 글꼴에서 뽑아 js 로 적는다. 1em = 오선 네 칸(=4 칸), 좌표는 칸의 1/100
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import sys
f=TTFont(sys.argv[1]); cm=f.getBestCmap(); gs=f.getGlyphSet(); u=f['head'].unitsPerEm
G=dict(g=0xE050,F=0xE062,w=0xE0A2,h=0xE0A3,b=0xE0A4,f8=0xE240,f8d=0xE241,f16=0xE242,f16d=0xE243,rw=0xE4E3,rh=0xE4E4,rq=0xE4E5,r8=0xE4E6,r16=0xE4E7,sh=0xE262,fl=0xE260,na=0xE261,fer=0xE4C0,seg=0xE047,cod=0xE048,p=0xE520,m=0xE521,f=0xE522,pp=0xE52B,ff=0xE52F,mp=0xE52C,mf=0xE52D,acc=0xE4A0,stac=0xE4A2,dot=0xE1E7,br=0xE4CE,**{f't{i}':0xE080+i for i in range(10)})
print("// 악보 기호. 브라부라(Bravura) 글꼴의 모양을 tools/icons/glyph.py 로 뽑았다. SIL Open Font License 1.1, Steinberg\n// 단위는 오선 한 칸의 1/100, 위가 음수다. [모양, 너비]\nexport const GLYPH = {")
for k,c in G.items():
    n=cm[c]; p=SVGPathPen(gs,ntos=lambda v:str(round(v))); s=400/u; gs[n].draw(TransformPen(p,(s,0,0,-s,0,0))); print(f"  {k}: ['{p.getCommands()}', {round(gs[n].width*s)}],")
print("};")
