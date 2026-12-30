# 릴스 7 소리 (150BPM, 51박 = 20.4초). tools/trailer 에서: python3 seven/song.py → m_seven.wav
# 조용한 교실과 종소리 → 패드 안에서 새어 나오던 음악이 2.8초에 터진다 → 끝에 다시 교실(처음으로 이어진다). 게임 소리는 찍을 때 적어 둔 시각(snd.json) 그대로 울린다
import sys,os,json
DUB=os.environ.get('DUB') # DUB=1 이면 더빙 판(57박 = 22.8초): 끝 안내 말이 길어 끝 장면만 늘린다. rv_h1.wav … 는 voice.py 가 만든다
src=open('music.py',encoding='utf8').read(); head=src[:src.index('# ==== 0~8 바다')].replace('B=13/30; BEATS=183','B=0.4; BEATS=57' if DUB else 'B=0.4; BEATS=51'); assert 'B=0.4' in head; exec(head)
exec(src[src.index('def calm('):src.index("calm(96,")])
five=open('five/song.py',encoding='utf8').read(); exec(five[five.index('def stop('):five.index('def rip(')]); exec(five[five.index('def zap('):five.index('def cutto(')])
# ── 종: 낡은 교실 스피커에서 나오는 딩동댕동
def bell(n,d=2.2):
    t=T(d); f=hz(n); x=sum(a*np.sin(2*np.pi*f*m*t+p)*np.exp(-t*k) for m,a,k,p in ((.5,.32,1.6,0),(1,.9,1.9,.4),(1.19,.3,3.0,1),(1.5,.26,3.2,2),(2,.62,2.8,.7),(2.51,.24,5,.1),(3.01,.2,6,1.7),(4.1,.12,9,.5))); x*=np.minimum(1,t/.004); x=np.tanh(filt(x,[430,3300],'band')*1.5); return x
def chime(at,g,ns=(78,74,76,69),step=1.42):
    for i,n in enumerate(ns):
        x=bell(n-0); t0=b(at+i*step); put(fx,x,t0,g,-.25); put(fx,filt(x,1700),t0+.071,g*.42,.35); put(fx,filt(x,1100),t0+.16,g*.24,-.1)
def room(a,z,g=.03): # 사람이 있는 교실의 공기: 낮은 웅웅거림, 창밖, 옷 스치는 소리
    d=(z-a)*B; t=T(d); x=filt(noise(d),[90,420],'band')*1.6+filt(noise(d),[420,2400],'band')*.35; e=adsr(t,.02,.05,d); put(fx,np.stack([x,np.roll(x,2111)],1)*e[:,None],b(a),g)
def tok(q,g,p=0): put(fx,filt(noise(.03),[900+500*rng.random(),4200],'band')*np.exp(-T(.03)*190)+.5*np.sin(2*np.pi*(210+90*rng.random())*T(.03))*np.exp(-T(.03)*120),b(q),g,p)
def rub(q,g,p=0): d=.22+.12*rng.random(); put(fx,filt(noise(d),[1500,5200],'band')*np.sin(np.pi*T(d)/d)**2,b(q),g,p)
# ==== 0~7 교실. 음악은 아이들 패드 안에서만 조그맣게 난다
club(3,('D','A'),hook=1,sq=.5); 
i0,i1=int(b(2.6)*SR),int(b(7.6)*SR); leak=sum(x[i0:i1].copy() for x in (dr*.8,bs*.6,mu,le)); 
for x in (dr,mu,le,bs): x[i0:i1]=0
duck[:]=1; t=np.arange(i1-i0)/SR/B+2.6; tiny=filt(leak,[520,3000],'band'); near=filt(leak,[240,6500],'band'); w=np.clip((t-5)/.25,0,1); w2=np.clip((t-6.25)/.6,0,1)**1.5; gate=np.clip((t-2.95)/.1,0,1)*(t<6.93); fx[i0:i1]+=(tiny*(.20*(1-w))[:,None]+near*(.42*w*(1-w2)+.95*w2)[:,None])*gate[:,None]
room(0,6.95,.052); chime(.05,.40)
for q,g,p in ((.35,.30,-.5),(.62,.2,.4),(.95,.26,.6),(1.4,.3,-.2),(1.62,.2,-.6),(2.1,.26,.3),(2.5,.3,-.4),(2.72,.2,.5),(3.2,.4,-.3),(3.45,.34,.4),(3.9,.4,.1),(4.3,.36,-.5),(4.62,.4,.5),(5.3,.6,.3),(5.62,.5,-.2),(6.0,.6,.35)): tok(q,g*.62,p)
for q,g,p in ((.5,.05,-.4),(1.75,.05,.5),(3.1,.05,.2),(4.5,.04,-.2)): rub(q,g,p)
G('kart.boost',5.55,.10,.2); put(fx,whoosh(.62,1500),b(5.55),.62); rise(5.6,7,.62)
for i in range(6): put(dr,snare(1+i*.07),b(6.25+i/8),.03+.026*i)
# ==== 7~11 음악이 터진다. 문제를 푼다
stop(6.93); put(dr,crash(2),b(7),1.0); put(dr,boom(1.4),b(7),1.0); put(mu,stab([50,57,62,66,69],.5,4200),b(7),.5); club(7,('D','A'),hook=1); zap(7,.4)
G('sfx.tick',7.6,.16); G('sfx.tick',8.05,.16); G('sfx.tap',8.5,.62); put(fx,plop(620),b(8.5),.34)
stop(8.94); put(dr,crash(1.4),b(9),.75); club(9,('G','A'),n=2,sq=0,hook=.8); G('sfx.good',9.0,.62); put(mu,stab([55,59,62,67,71],.6,4600),b(9),.5)
for k in range(8): put(le,marimba([74,78,81,86,90,93,98,102][k],.25),b(9+k*.08),.24,.6*(-1)**k)
for k in range(3): G('kart.charge1' if k<2 else 'kart.charge2',9.9+k*.28,.26,-.3+.3*k) # 부스터 세 칸
rise(9.7,11,.55); fill(10.25,6,.22); G('loops.e2',9.9,.12,cut=1)
# ==== 11~17 카트: 꼴찌에서 넷째로
def snd(k,q0,skip,sh,mp,g=.3,lo=0,hi=99):
    # 찍을 때 울린 소리를 그 시각에. q0 박이 (skip 장)째 그림
    s=json.load(open(f'out/pl/{k}/snd.json')); t0=s['t'][0]+skip*33.33; last=-9
    for a in s['snd']:
        q=q0+(a[0]-t0)/400
        if a[1] in mp and lo<=q-q0<hi and q-last>.12: n,gg=mp[a[1]]; G(n,q,g*gg,.35*np.sin(q*7)); last=q
stop(10.8); put(dr,crash(2.2),b(11),1.0); put(dr,boom(1.5),b(11),1.0); club(11,('Bm','G')); club(15,('D','A'),n=2); zap(11,.55); G('kart.boost',11.0,.55); G('loops.e3',11,.15,cut=6); G('kart.horn',11.9,.2,.5)
snd('race71',11,4,0,{'bump':('kart.bump',1.0),'pass':('kart.pass',1.05),'up':('kart.up',1.1),'boost':('kart.boost',1.6),'item':('kart.item',.8)},.30,.3,5.9)
put(dr,crash(1),b(14),.5); zap(14,.4,1600); fill(16.25,3,.2)
# ==== 17~29 네 가지 맵: 문어, 눈싸움, 꿀꺽, 달나라
stop(16.86); club(17,('Bm','G')); club(21,('D','A')); club(25,('G','A'),arp=1.4)
for i,(q,ns) in enumerate(((17,[47,59,62,66]),(20,[43,55,59,62]),(23,[50,62,66,69]),(26,[43,59,62,67]))): put(dr,crash(1.2),b(q),.8 if i==0 else .6); put(dr,boom(.9),b(q),.5); put(mu,stab(ns,.26,3600),b(q),.42); zap(q,.5,1600+300*i); K(b(q))
G('octo.slam',17.45,.5,pk=True); G('octo.pearl',17.6,.34); G('octo.bubble',18.0,.24,-.4); snd('octo',17,1,0,{'bop':('octo.bop',1),'dash':('sfx.dash',.8),'jet':('octo.jet',.8)},.34,1.2,2.9)
snd('snow',20,11,0,{'fling':('snow.fling',1),'pow':('snow.pow',1.2),'puff':('snow.puff',.9),'thaw':('snow.thaw',.6),'dash':('sfx.dash',.8)},.32,.1,2.9)
snd('gulp2',23,10,0,{'swallow':('gulp.swallow',.8),'chomp':('gulp.chomp',1.4),'crunch':('gulp.crunch',1),'uhoh':('gulp.uhoh',.7),'spit':('gulp.spit',.8)},.36,.05,2.9)
G('moon.claim2',26.3,.44); snd('moon11' if os.path.exists('out/pl/moon11/snd.json') else 'moon10',26,4,0,{'claim':('moon.claim',1.2),'bloom':('moon.bloom',.8),'zip':('moon.zip',1)},.32,.1,2.9)
fill(28.25,3,.18)
# ==== 29~35 음악이 뚝, 쌤이 할 일
stop(28.86); thud(29,.9); put(fx,boing(200,620,.24),b(29.05),.14); calm(29,('G','A','Bm'),1.15); put(le,marimba(86,.3),b(29),.2)
put(fx,whoosh(.26,2400),b(29.62),.34); G('sfx.tap',30.67,.66); G('sfx.pick',30.72,.42)
put(fx,whoosh(.6,1500),b(31.95),.22 if DUB else .6); thud(32,.35 if DUB else .6)
for k in range(9): G('sfx.card',32.02+k*.085+k*k*.006,.07 if DUB else .24,.5*(-1)**k,sp=1.25-.03*k)
G('sfx.tap',33.83,.66); G('sfx.pick',33.88,.42); G('sfx.tap',34.83,.7); rise(33.9,35,.5); fill(34.25,3,.16)
# ==== 35~39 QR 띄우면 끝
stop(34.88); thud(35,1.1); put(dr,crash(1.6),b(35),.85); put(mu,stab([50,57,62,66,69],.7,4200),b(35),.5); club(35,('G','A'),sq=0,hg=.9); G('sfx.good',35.02,.34)
for n in range(1,8): put(fx,np.sin(2*np.pi*hz(93+[0,2,4,5,7,9,11][n-1])*T(.07))*np.exp(-T(.07)*40),b(35+(8+n*2)/12),.17,.6*np.sin(n*2))
for n,f in enumerate((10,12,13,15,17,18,20,22,24,26,28,30,33,36)): m=[74,78,81,83,86,88,90,93,95,98,100,102,105,110][n]; put(le,marimba(m,.2),b(35+f/12),.17,.6*np.sin(n*2.3)); put(fx,plop(420+n*34),b(35+f/12),.16,.6*np.sin(n*2.3)) # 말랑이가 한 마리씩 들어온다
rise(37.2,39,.55); fill(38.25,6,.2)
# ==== 39~43 유령 저택: 꽃병으로 변신했는데 들킨다
stop(38.84); put(dr,crash(2),b(39),.95); put(dr,boom(1.4),b(39),.9); club(39,('Bm','A')); zap(39,.5); G('hide.thunder',39,.24)
snd('hide',39,2,0,{'morph':('hide.morph',1.7),'heart':('hide.heart',1.5),'nab':('hide.nab',2.0),'turn':('hide.turn',.7)},.34,0,3.9)
for q in (40.0,40.5,40.88,41.2): G('hide.heart',q,.5+.12*(q-40))
G('hide.swoop',41.28,.55)
rise(40.4,41.6,.34); put(dr,crash(2.2),b(41.58),1.0); put(dr,boom(1.4),b(41.58),.9)
for k in range(10): put(le,marimba([74,78,81,86,90,93,98,102,98,105][k],.25),b(41.6+k*.09),.22,.6*(-1)**k)
# ==== 43~51 다시 조용한 교실
stop(42.94,True); room(43,57 if DUB else 51,.052); chime(43.1,.30)
for q,g,p in ((43.3,.3,-.4),(43.62,.24,.5),(44.0,.3,.2),(45.1,.3,-.5),(45.5,.24,.4),(47.3,.3,.3),(47.9,.26,-.4),(48.6,.3,.5),(49.2,.26,-.2),(49.7,.3,.4),(50.3,.26,-.5),(50.7,.3,.2)): tok(q,g*.5,p)
rub(43.75,.10,.5); put(fx,whoosh(.2,1200),b(43.85),.12); put(fx,plop(560),b(44.25),.5); put(fx,boing(300,720,.2),b(44.25),.2) # 손가락 번쩍
thud(46,.42); put(le,box(86,1),b(46),.22); put(fx,boing(220,640,.26),b(46),.16)
for i,(q,n) in enumerate(((46,74),(46.25,78),(46.5,81),(46.75,86),(47.5,83),(48,81),(48.5,78),(49,81),(49.5,86))): put(le,marimba(n+12,.5),b(q),.17,.4*(-1)**i); put(le,box(n,1.2),b(q),.10,-.3*(-1)**i)
put(mu,pad([50,57,62,66],3.6*B,1500,.1),b(46),.20); put(mu,pad([45,57,61,64],1.0*B,1500,.1),b(49.4),.12)
for q in (46.5,46.62,46.75): G('sfx.tap',q,.22)
if DUB:
    for q,g,p in ((51.2,.3,-.3),(51.8,.24,.4),(52.6,.3,.1),(53.3,.26,-.5),(54.1,.3,.3),(54.8,.24,-.2),(55.4,.3,.5),(56.1,.26,-.4),(56.6,.3,.2)): tok(q,g*.5,p)
    for i,(q,n) in enumerate(((50.5,83),(51,81),(51.5,78),(52,74),(52.5,78),(53,81),(53.5,86),(54.5,81),(55,86))): put(le,marimba(n+12,.5),b(q),.15,.4*(-1)**i); put(le,box(n,1.2),b(q),.09,-.3*(-1)**i)
    put(mu,pad([43,55,59,62],2*B,1500,.1),b(50.4),.18); put(mu,pad([45,57,61,64],2*B,1500,.1),b(52.4),.16); put(mu,pad([50,57,62,66],2*B,1500,.1),b(54.4),.16)
VO=[('h1',.04),('h2',3.06),('h3',5.38),('h4',7.25),('h5',11.1),('h6',14.25),('h7',17.05),('h8',20.05),('h9',23.05),('h10',26.05),('h11',29.1),('h12',32.1),('h13',35.05),('h14',37.55),('h15',40.4),('h16',44.3),('h17',47.15)] if DUB else []; R='seven_d' if DUB else 'seven'; P=''
mixsrc=open('rmusic.py',encoding='utf8').read().split('# ==== 섞기')[1].replace('f=int(.35*SR); m=m[:int(DUR*SR)]; m[-f:]*=np.linspace(1,0,f)[:,None]**1.2','f=int(.02*SR); m=m[:int(DUR*SR)]; m[-f:]*=np.linspace(1,0,f)[:,None]; m[:240]*=np.linspace(0,1,240)[:,None]'); exec(mixsrc)
