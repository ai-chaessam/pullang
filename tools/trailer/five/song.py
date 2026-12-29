# 다섯째 릴스 음악과 효과음 (150BPM, 93박 = 37.2초). tools/trailer 에서: python3 five/song.py [목소리: s5, s7 …] . fit.py 를 SID=5 로 돌려 만든 말을 얹는다. 악기와 효과음은 music.py 의 것을 쓴다 (모두 직접 만든 소리와 CC0 효과음)
import sys,os,json
P=sys.argv[1] if len(sys.argv)>1 else ''; R='five'+P; src=open('music.py',encoding='utf8').read(); head=src[:src.index('# ==== 0~8 바다')].replace('B=13/30; BEATS=183','B=0.4; BEATS=93'); assert 'B=0.4' in head; exec(head)
exec(src[src.index('def calm('):src.index("calm(96,")])
def stop(at,all=False):
    i=int(b(at)*SR); m=int(.03*SR)
    for x in (dr,mu,le,bs)+((gm,fx) if all else ()): x[i-m:i]*=np.linspace(1,0,m)[:,None]; x[i:]=0
    duck[i:]=1
def rise(a,z,g=.32): put(fx,riser((z-a)*B,300,9000),b(a),g)
def thud(t,g=.6): put(dr,boom(.8),b(t),g); put(dr,kick(),b(t),g*.8)
def rip(d=.34): # 종이가 북 찢어지는 소리: 잘게 끊기는 잡음
    t=T(d); n=filt(noise(d),[1500,12000],'band'); g=np.interp(t,np.linspace(0,d,int(d*170)),rng.random(int(d*170))**1.6); return np.stack([n*g*np.linspace(1,.3,len(t)),n*g*np.linspace(.3,1,len(t))],1)*np.minimum(1,(d-t)/.05)[:,None]*1.5
def paperhit(): t=T(.2); return filt(noise(.2),[500,5200],'band')*np.exp(-t*26)
def glitch(d=.28): t=T(d); s=np.floor(t*46)/46; return np.sign(np.sin(2*np.pi*(220+900*((s*97.3)%1))*t))*(((s*57.1)%1)>.4)*.5
def scratch(d=.36): t=T(d); f=900*np.exp(-t*5)*(1+.5*np.sin(2*np.pi*7*t)); return (np.sin(2*np.pi*np.cumsum(f)/SR)*.6+filt(noise(d),[600,4000],'band')*.6)*np.sin(np.pi*np.minimum(1,t/d))**.5
def zap(t,g=.4,c=2200): put(fx,whoosh(.42,c),b(t)-.21,g)
# 저지 클럽 장단: 쿵 쿵 쿵 쿵쿵, 사이사이 말랑이 삑삑
def club(at,ch,n=4,g=1.0,hook=1,sq=1,hg=1,**o):
    bar(at,ch,drum=0,hook=hook,hg=hg,**o)
    for q in (0,1,2,2.75,3.5): K(b(at+q),(.98 if q<2.5 else .82)*g)
    for q in (1,3): put(dr,clap(),b(at+q),.6*g)
    if sq:
        for q,f in ((.5,520),(1.5,620),(2.5,520),(3.25,700)): put(fx,boing(f,f*1.5,.11),b(at+q),.055*sq,.5*(-1)**int(q))
def cutto(at): # 뒤에서 자른다
    stop(at)
# ==== 0~4 책상 위 학습지: 시계 째깍, 연필 사각, 쿵 쿵 쿵
for i in range(8): put(fx,filt(noise(.03),[2600+900*(i%2),9000],'band')*np.exp(-T(.03)*160),b(i/2),.55,.3*(-1)**i)
for i in range(5): d=.10+.03*(i%2); t=T(d); put(fx,filt(noise(d),[2500,6500],'band')*np.sin(np.pi*t/d),b(.18+i*.17),.16,-.3)
put(mu,pad([38,45,50],4*B,420,.3),0,.20); put(dr,boom(.9),.0,.34); put(fx,paperhit(),.0,.3)
for q,g in ((1,.46),(2,.68),(3,.95)): thud(q,g); put(dr,paperhit(),b(q),.42*g); put(fx,boing(70+q*12,150+q*20,.26),b(q)+.02,.20*g); put(mu,stab([26+q,38+q,45+q],.4,1500),b(q),.34*g)
rise(1.5,4,.42)
for i in range(8): put(dr,snare(1+i*.05),b(3+i/8),.05+.03*i)
# ==== 4~6 북! 찢고 나온다. 느린 시간
i=int(b(3.93)*SR); mu[i:]=0
put(fx,rip(),b(3.98),1.0); put(dr,boom(1.8),b(4),1.0); put(dr,crash(2),b(4),.85); G('sfx.burst',4.0,.42,pk=True); G('gulp.pop',4.05,.35,sp=.8); put(fx,rip(.5),b(4.35),.35); put(mu,pad([50,57,62,66,69],1.9*B,2600,.02),b(4.05),.5)
put(fx,boing(160,560,.5),b(4.1),.26); 
for k,n in enumerate((74,78,81,86,90,93)): put(le,box(n,.8),b(4.35+k*.14),.16,.5*np.sin(k*2))
rise(4.4,6,.55); 
for i in range(10): put(dr,snare(1+i*.05),b(4.75+i/8),.05+.024*i)
# ==== 6~11 카트 (터지기 직전에 숨을 멈춘다)
stop(5.78)
put(dr,crash(),b(6),1.0); put(dr,boom(),b(6),.85); club(6,('Bm','G')); G('loops.e3',6,.11,cut=5); G('kart.boost',6.02,.36); G('kart.horn',7.3,.16,.4); zap(8); G('kart.trick',8.4,.36); G('kart.boost',8.8,.3,-.3); G('loops.wind',8.2,.09,cut=1.8); zap(10,.45); G('kart.boost',10,.34)
K(b(10)); K(b(10.5)); put(bs,bass(33,.9*B),b(10),.4); put(mu,stab([45,57,61,64],.3),b(10),.4); fill(10.25,3,.3); rise(9.4,11,.45); G('loops.skid',10,.12,cut=.9)
# ==== 11~19 단원 사이를 날아서 고르기
put(dr,crash(),b(11),.75); put(dr,boom(1),b(11),.6); club(11,('G','A'),hook=0,sq=0,arp=1.6)
for k in range(10): q=11.35+k*.335; put(fx,whoosh(.26,1500+k*230),b(q)-.13,.34); put(le,marimba([74,76,78,81,83,86,88,90,93,95][k],.3),b(q),.30,.5*(-1)**k); G('sfx.card',q,.24,.5*(-1)**k)
bar(15,('Bm','A'),drum=0,hook=0,hats=.5,chug=0,arp=.6); K(b(15)); G('sfx.pick',15.35,.4); rise(15,16,.36); fill(15.5,4,.18)
thud(16,1.0); put(dr,crash(1.6),b(16),.7); G('sfx.good',16.02,.46); G('sfx.plop',16,.4); put(mu,stab([50,57,62,66],.5),b(16),.5)
for q in (17,18,18.5): K(b(q),.9)
for q in (17,18): put(dr,clap(),b(q),.55)
for k in range(4): G('sfx.boing',16.4+k*.12,.10,.5*(-1)**k,sp=1+.1*k)
rise(17.4,19,.5); fill(18.25,6,.2); zap(18.6,.5,1500)
# ==== 19~33 열두 가지 맵
stop(18.76)
put(dr,crash(),b(19),1.0); put(dr,boom(),b(19),.8); club(19,('Bm','G')); club(23,('D','A')); club(27,('Bm','G'),arp=1.3); club(31,('D','A'),arp=1.3); club(35,('G','A'),arp=1.5); club(39,('Bm','A'),arp=1.5)
for i,ns in enumerate(([47,59,62,66],[43,55,59,62],[50,62,66,69],[45,57,61,64],[47,59,62,66],[43,55,59,62],[50,62,66,69],[45,57,61,64],[43,55,59,62],[45,57,61,64],[47,59,62,66],[45,57,61,64])):
    q=19+2*i; put(mu,stab(ns,.22,3400),b(q),.34)
    if i: put(dr,crash(.9),b(q),.26); zap(q,.38,1700+300*(i%3))
for q in (26.5,30.5,34.5,38.5): fill(q,2,.16)
G('loops.e3',19,.10,cut=2); G('kart.horn',19.3,.26); G('kart.boost',20.3,.26,.3)
G('octo.octoko',21.2,.24,sp=1.4); G('octo.slam',21.92,.5,pk=True); G('octo.bubble',22.3,.2,-.4); G('octo.ink',22.75,.4); G('octo.splot',22.95,.35)
G('gulp.honk',23.4,.16,.5); G('gulp.nom',23.9,.3,-.3); G('gulp.nom',24.3,.3,.3); G('gulp.chomp',24.85,.6,pk=True); G('gulp.swallow',24.98,.35,sp=1.1)
G('hide.thunder',25.5,.30,cut=1.2); G('hide.morph',25.95,.32,.3); G('hide.swoop',26.4,.3,-.4)
G('snow.rumble',27.2,.3,cut=1.6); G('snow.fling',27.4,.3,-.5); G('snow.pow',27.8,.34,.4); G('snow.fling',28.2,.26,.4); G('snow.crash',28.87,.42,pk=True)
G('moon.zip',29.2,.3); G('moon.claim2',29.95,.42); G('moon.bloom',30.47,.34,.4); G('moon.bloom',30.8,.26,-.4)
G('sfx.plop',31.2,.3,-.4); G('sfx.crumble',31.55,.36); G('sfx.pluck',31.8,.28,.4); G('sfx.crumble',32.3,.32,.3); G('sfx.throw',32.6,.24,-.3)
G('cook.sizzle',33.05,.3,cut=1.4); G('cook.king',33.68,.26); G('cook.coin',34.1,.34); G('cook.ding',34.5,.22,.3)
G('sfx.burst',35.27,.42,pk=True); G('sfx.dash',35.75,.28); G('sfx.jump',36.3,.24,-.4); G('sfx.boing',36.7,.2,.3)
G('hide.swoop',37.4,.22); G('sfx.pluck',38.2,.38); G('sfx.boing',38.5,.22,.3)
G('loops.wind',39,.10,cut=2); G('sfx.jump',39.25,.3,-.4); G('sfx.jump',39.62,.3,.4); G('sfx.jump',40.3,.26,-.2); G('sfx.land',40.6,.24,.2)
G('sfx.crumble',41.25,.42); G('sfx.drop',41.44,.34); G('sfx.crumble',41.8,.34,.3); G('sfx.plop',42.2,.36,-.2)
rise(39.5,42.7,.36); fill(41.75,8,.20)
# ==== 여기부터 뒤쪽은 박 번호를 11 만큼 밀어 쓴다 (맵 소개를 맵마다 두 박으로 늘렸다)
Z=11
stop(31.72); put(dr,crash(2),b(31.75),1.0); put(dr,boom(1.4),b(31.75),.95); K(b(31.75)); put(mu,stab([45,57,61,64,69],1.0,4200),b(31.75),.6); G('sfx.fanfare',31.85,.16)
for k in range(12): put(le,marimba(69+[0,2,4,7,9,12,14,16,19,21,24,26][k],.25),b(31.8+k*.06),.2,.6*(-1)**k)
fill(32.5,4,.22); zap(33,.55,1300)
# ==== 33~38 QR: 쿵 떨어지고 우르르
thud(33.28,1.0); put(dr,crash(1.6),b(33.28),.6); G('sfx.tick',33.6,.4); G('sfx.tick',33.75,.4)
club(34,('G','A'),sq=0,hg=.9); put(dr,crash(),b(34),.8)
G('sfx.good',34.0,.32)
for k in range(24): q=34+k*.085; put(fx,boing(230+(k*53)%260,560+(k*71)%400,.2),b(q),.12,.7*np.sin(k*1.9)); put(fx,plop(420+(k*97)%420),b(q+.95),.15,.7*np.sin(k*1.9))
# ==== 38~40 음악이 뚝
stop(38.0,True); put(fx,scratch(),b(37.92),.75); put(fx,glitch(.2),b(37.9),.18); put(fx,boing(420,130,.5),b(38.35),.34); put(le,marimba(74,.4),b(38.95),.34); put(le,marimba(68,.5),b(39.35),.34)
for q in (38.6,39.1,39.6): put(fx,filt(noise(.03),[3000,9000],'band')*np.exp(-T(.03)*160),b(q),.3)
put(fx,rip(.4),b(39.55),.85); rise(38.9,40,.4)
# ==== 40~52 리포트
put(dr,crash(),b(40),.8); put(dr,boom(1.2),b(40),.7); zap(40.4,.4,900); club(40,('G','A'),hook=0,arp=1.5,sq=.6); club(44,('Bm','D'),hg=.75); club(48,('G','A'),hook=0,arp=1.2,sq=0,n=4)
for q in (41.2,41.6,42,42.3): G('sfx.tick',q,.26)
for k in range(14): q=43+k*.135; put(fx,plop(330+k*42),b(q),.34,.6*np.sin(k*2.3)); G('sfx.drop' if k%4==0 else 'sfx.tap',q,.24,.6*np.sin(k*2.3))
G('sfx.boing',45.5,.24)
rise(48.9,51.6,.6); put(fx,whoosh(1.3,900),b(49.2),.5); put(fx,whoosh(1.0,2000),b(50.2),.45)
for k in range(9): put(le,marimba(69+k*2,.2),b(50+k*.17),.2,.6*(-1)**k)
G('octo.slam',51.6,.42,pk=True); thud(51.62,.6)
stop(51.72); thud(52,1.1); G('sfx.tap',52,.6); G('sfx.good',52.05,.5); put(dr,crash(),b(52),1.0); club(52,('D','A'))
for k in range(8): G('sfx.pick',52.4+k*.16,.12,.6*(-1)**k,sp=1+.05*k)
rise(53.6,55,.45); zap(55,.5); G('kart.boost',55,.4); G('kart.trick',55.3,.3); G('loops.e3',55,.1,cut=1)
# ==== 56~63 라이브러리
zap(56,.5); put(dr,crash(1.4),b(56),.5); club(56,('Bm','G'),hg=.8); bar(60,('D','A'),hook=1,drum=0)
for q in (60,61,62,62.5): K(b(q),.9)
for q in (61,): put(dr,clap(),b(q),.55)
for q in (56.15,56.3,56.42,56.55): G('sfx.tap',q,.34)
G('sfx.card',56.6,.44); put(fx,whoosh(.8,1300),b(57.2),.6); put(fx,boing(200,760,.7),b(57.3),.16); G('sfx.good',59.0,.46); thud(59,.85); put(dr,crash(1.5),b(59),.6); G('sfx.pick',59.05,.4)
for k in range(12): G('sfx.card',60+k*.12,.26,.7*np.sin(k*2.1),sp=1+.03*k)
rise(61.4,63,.5); fill(62.25,6,.2)
# ==== 63~71 말랑이 스무 마리가 팡, 그리고 이름 풀이 (풀랑 + 말랑)
stop(62.8); put(dr,crash(2.4),b(63),1.0); put(dr,boom(1.8),b(63),1.0); G('sfx.burst',63.0,.5,pk=True); G('gulp.pop',63.04,.4,sp=.8); club(63,('D','G'),sq=.8)
for k in range(20): q=63.02+((k*7)%20)*.045; put(fx,boing(210+(k*53)%300,560+(k*71)%420,.2),b(q),.13,.7*np.sin(k*1.9)); put(fx,plop(420+(k*97)%420),b(q+.72),.15,.7*np.sin(k*1.9))
for k in range(10): put(le,marimba([74,78,81,86,90,93,90,93,98,102][k],.25),b(64+k*.10),.24,.5*(-1)**k)
put(mu,stab([50,57,62,66],.4,3600),b(63),.5); G('sfx.pick',64.55,.34)
club(67,('Bm','A'),sq=.5,hook=.4)
for i,q in enumerate((66.2,66.31,66.53,66.64,66.75)): put(fx,plop(430+i*60),b(q)+.03,.26,-.4+.2*i)
for i,q in enumerate((67.7,67.81,67.92,68.03,68.14)): put(fx,plop(520+i*70),b(q)+.03,.26,-.4+.2*i)
put(fx,whoosh(.36,1600),b(69.0),.6); rise(68.2,69.45,.4); stop(69.36); thud(69.5,1.1); put(dr,crash(1.6),b(69.5),.85); G('sfx.good',69.52,.4); put(mu,stab([45,57,61,64,69],.8,4400),b(69.5),.6)
for i,n in enumerate((74,78,81,86)): put(le,box(n+12,.7),b(69.5+i*.10),.18,.4*(-1)**i)
for k in range(8): put(fx,boing(260+k*30,760+k*40,.2),b(69.6+k*.03),.09,.7*np.sin(k*2.3))
fill(70.25,6,.2); zap(71,.55,1500)
Z=19
stop(62.95)
# ==== 63~74 이름과 할 일
put(dr,crash(3),b(63.4),1.0); put(dr,boom(2),b(63.4),.95); G('sfx.fanfare',63.45,.16); put(mu,stab([50,57,62,66,69],.8,4200),b(63.4),.5)
club(63.4+.6,('D','G'),sq=.8); club(68,('Bm','A'),hook=.8,sq=.6)
for i,q in enumerate((64.4,64.9,65.4,65.9)): put(fx,plop(460+i*110),b(q)+.03,.4,-.4+.27*i); G('sfx.pick',q+.05,.22,-.4+.27*i)
G('sfx.card',67.05,.3); put(fx,whoosh(.4,1800),b(67.6),.34)
put(fx,plop(420),b(64.62),.4); put(fx,boing(260,620,.26),b(64.6),.16); G('sfx.tap',67.5,.6); G('sfx.pick',67.54,.32) # 프로필, 팔로우 누르기
for q in (68.3,68.62,68.94,69.26): G('sfx.tap',q,.55); put(fx,plop(700),b(q),.12)
G('sfx.tap',70,.6); G('sfx.good',70.05,.5); put(fx,whoosh(.5,2600),b(70.1),.4)
stop(71.98); put(dr,crash(2),b(72),.7); K(b(72)); put(dr,boom(1.2),b(72),.6); put(mu,pad([50,57,62,66,69,74],1.6*B,5200,.004),b(72),.46); put(bs,bass(38,.6),b(72),.4)
for i,nn in enumerate((74,78,81,86,90)): put(le,box(nn,.8),b(72)+i*.045,.15,.5*np.sin(i*2))
put(fx,whoosh(.55,1200),b(73.2),.6)
Z=0; VO=[('s5f16',74.25),('s5f17',77.2),('s5f18',80.95)] if P=='s5' else []; VO+=[(P+k,q) for k,q in (('f1',0.05),('f2',5.9),('f3',8.8),('f4',12),('f5',15.3),('f6',19.2),('f7',24.5),('f8',33.2),('f9',44.4),('f10',49.15),('f11',51.9),('f12',60.2),('f13',67.3),*([('f14',83)] if P!='s5' else []),('f15',85.9))]; VO.sort(key=lambda v:v[1])
exec(open('rmusic.py',encoding='utf8').read().split('# ==== 섞기')[1])
