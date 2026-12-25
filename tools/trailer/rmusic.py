# 릴스 음악: python3 rmusic.py a|b|c . 악기와 효과음은 music.py 의 것을 그대로 쓰고 곡 짜임만 새로 만든다 (모두 직접 만든 소리와 CC0 효과음)
import sys,os,json
R=sys.argv[1]; TOT=dict(a=68,b=63,c=56,d=60)[R]
src=open('music.py',encoding='utf8').read(); head=src[:src.index('# ==== 0~8 바다')].replace('BEATS=183',f'BEATS={TOT}'); exec(head)
exec(src[src.index('def calm('):src.index("calm(96,")])
def stop(at,all=False): # 여기서 음악을 뚝 끊는다 (뒤에 넣을 것은 그대로)
    i=int(b(at)*SR); m=int(.03*SR)
    for x in (dr,mu,le,bs)+((gm,fx) if all else ()): x[i-m:i]*=np.linspace(1,0,m)[:,None]; x[i:]=0
    duck[i:]=1
def rise(a,z,g=.32): put(fx,riser((z-a)*B,300,9000),b(a),g)
def thud(t,g=.6): put(dr,boom(.8),b(t),g); put(dr,kick(),b(t),g*.8)
def ui_pick(at,f):
    for q in(.42,.80,1.28): G('sfx.tap',at+q*f/B,.46); put(fx,plop(560+q*80),b(at)+q*f+.03,.16,.3)
def ui_map(at):
    for i,q in enumerate((.27,.57,.93)): put(fx,whoosh(.32,2400),b(at)+q-.18,.34); put(fx,plop(440+i*90),b(at)+q+.05,.22)
    G('sfx.tap',at+1.30/B,.46); G('sfx.pick',at+1.34/B,.26)
def ui_qr(at):
    G('sfx.good',at+.1,.30)
    for i in range(10): put(fx,boing(230+i*25,640+i*50,.2),b(at)+.32+i*.085,.10,(i-4.5)/5); put(fx,plop(420+i*45),b(at)+.32+i*.085,.16,(i-4.5)/5)
def end(at,n=9): # 로고 쾅
    put(dr,crash(3),b(at),1.0); put(dr,boom(2.2),b(at),.95); bar(at,'D'); bar(at+4,('G','A')); G('sfx.fanfare',at+.05,.14)
    for i in range(8): put(fx,boing(230+i*25,640+i*50,.26),b(at+1)+i*.05,.09,(i-3.5)/4)
    G('sfx.pick',at+2.5,.2); G('sfx.pick',at+3.5,.24)
    stop(at+8); put(dr,crash(2),b(at+8),.7); K(b(at+8)); put(mu,pad([50,57,62,66,69,74],1.1,5200,.004),b(at+8),.42); put(bs,bass(26,.9),b(at+8),.4); put(le,lead(86,.7),b(at+8),.2)
    for i,nn in enumerate((74,78,81,86,90)): put(le,box(nn,1.2),b(at+8)+i*.05,.15,.5*np.sin(i*2))
if R=='a':
    put(dr,crash(),0,.7); put(dr,boom(),0,.9); put(mu,stab([35,47,54],.9),0,.5); G('kart.boost',.05,.24); G('loops.e4',0,.13,cut=3)
    for q in(.23,1.23,2.23): thud(q,.9); put(fx,boing(90,170,.3),b(q),.16)
    for q,ns in((1.23,[38,50,57]),(2.23,[31,43,50])): put(mu,stab(ns,.5),b(q),.42)
    G('gulp.chomp',3.75,.55,pk=True); put(dr,boom(1),b(3.8),.6); G('octo.octoko',4.05,.26,sp=1.3); G('octo.slam',4.5,.5,pk=True); stop(4.95)
    for i,n in enumerate((62,66,69,74,78,81)): put(le,marimba(n+12,.3),b(5+i/2),.30,.4*(-1)**i); put(dr,hat(.03),b(5+i/2),.18)
    put(fx,boing(280,620,.32),b(5)+.02,.2); put(bs,bass(38,.5),b(5),.3); put(bs,bass(45,.5),b(6.5),.3)
    G('loops.e2',8,.15,cut=2.1); rise(8,10,.40)
    for i in range(16): put(dr,snare(1+i*.03),b(8+i/8),.07+.02*i)
    G('kart.count',8,.32); G('kart.count',9,.32); stop(9.9)
    put(dr,crash(),b(10),.9); put(dr,boom(),b(10),.7); G('kart.start',10,.26); bar(10,'Bm'); bar(14,('G','G')); bar(18,'D'); bar(22,('A','A'))
    G('loops.e3',10,.09,cut=5); G('kart.boost',10.1,.34); G('loops.skid',10.4,.13,-.3,cut=1.5); G('kart.trick',12.2,.34); G('kart.boost',12.5,.30,.3); G('loops.wind',12,.10,cut=3)
    hit(15,.4); G('octo.octoko',15.05,.26,sp=1.35); G('octo.slam',16.8,.54,pk=True); put(dr,boom(1.1),b(16.8),.5); G('octo.bubble',15.6,.14,-.5); G('octo.bop',18,.24)
    hit(19,.4)
    for i in range(5): G('gulp.nom',19.2+i*.36,.36,.5*np.sin(i*2.1),sp=1-.03*i)
    G('gulp.uhoh',21,.2,-.3); G('gulp.honk',21.6,.13,.5); rise(21,23.7,.4); G('gulp.chomp',23.4,.62,pk=True); G('gulp.swallow',23.6,.45,sp=.8); stop(23.6); put(dr,boom(1.6),b(23.62),.9)
    G('hide.heart',24.6,.5); G('hide.heart',25.6,.55); put(mu,pad([30,42,49],2.6*B,500,.2),b(24.2),.5); rise(25.2,27,.42)
    for i in range(8): put(dr,snare(1.3+i*.04),b(26+i/8),.10+.02*i)
    put(dr,crash(),b(27),.9); put(dr,boom(),b(27),.8); bar(27,'D')
    for i in range(16): put(dr,sleigh(),b(27+i/4),.17+.10*(i%4==0),.3)
    G('snow.rumble',27.1,.36); G('snow.pow',28.6,.24)
    for i,q in enumerate((29.0,29.5,30,30.4)): G('snow.fling',q,.26,.7*(-1)**i); G('snow.puff',q+.36,.26,-.7*(-1)**i)
    put(dr,crash(),b(31),.5); bar(31,('Bm','F#m'),hook=0,chug=.6); put(le,theremin([(0,78),(1,83),(2,82),(3,85),(4,84)],4*B),b(31),.13,.15); G('hide.thunder',31.6,.44); G('hide.swoop',32.6,.24,-.5); G('hide.morph',33.2,.26,.4)
    hit(35,.45); bar(35,'G',arp=1.4); G('moon.zip',35.4,.24); G('moon.claim2',36.1,.44); G('moon.bloom',36.6,.3,-.4); G('moon.bloom',37.1,.3,.4)
    hit(39,.45); bar(39,('D','A'),hook=0,arp=0)
    for m in(39,):
        for q,lo in((0,1),(.75,0),(1.5,1),(2,1),(2.5,0),(2.75,0),(3,1),(3.5,0)): put(dr,janggu(lo),b(m+q),.42)
    for s,n in((0,74),(.5,78),(.75,81),(1,83),(1.5,81),(1.75,83),(2,86),(2.5,83),(2.75,81),(3,78),(3.25,81),(3.5,85)): put(le,pluck(n,1.0),b(39+s),.42,.15); put(le,marimba(n,.25),b(39+s),.10)
    G('cook.boil',39,.34); G('cook.hot',40,.3); G('cook.ding',41.1,.3); G('cook.coin',41.3,.32); G('cook.king',41.4,.22); G('cook.coin',42.2,.26)
    put(dr,crash(),b(43),.6); calm(43,('Bm','G','D','A','Bm','G','D','A'),1.25)
    for i in range(10): put(fx,plop(420+i*45),b(43)+i*.045,.24,.6*(-1)**i)
    T0=(48,51,55); ui_pick(48,.76); ui_map(51); ui_qr(55); rise(57,59,.36); fill(58,4,.2); stop(58.9); end(59)
    VO=[('a1',.12),('a2',5.05),('a3',10.4),('a4',15.2),('a5',21.0),('a6',24.0),('a7',27.75),('a8',31.4),('a9',35.5),('a10',39.6),('a11',43.2),('a12',48.2),('a13',51.4),('a14',55.2),('a15',60.4)]
if R=='b':
    put(fx,boing(200,480,.3),0,.2); G('octo.bubble',.2,.2)
    for i,n in enumerate((62,None,66,69,62,None,66,71,62,65,69,74)):
        if n: put(le,pluck(n+12,.5),b(i/2),.40,.3*(-1)**i); put(le,marimba(n+12,.25),b(i/2),.24)
        put(dr,hat(.03),b(i/2),.18)
    for q in range(6): put(bs,bass((38,45)[q%2],.3),b(q),.32); put(dr,kick(),b(q),.4)
    put(fx,boing(260,560,.3),b(2),.2); hit(4,.4); rise(4,6,.3)
    for q in(4.54,5.54): thud(q,.9)
    stop(5.92); G('hide.thunder',6.05,.34); put(mu,pad([42,54,58,61],5*B,900,.2),b(6),.36); put(le,theremin([(0,78),(1.4,77),(2.6,82),(4,81),(5,85)],5*B),b(6),.11)
    for q in range(6,11): put(dr,boom(.5),b(q),.26); G('sfx.tick',q+.5,.16)
    G('hide.heart',7.6,.4); G('hide.swoop',8.7,.2); rise(9,11,.42)
    for i in range(8): put(dr,snare(1.2+i*.04),b(10+i/8),.09+.02*i)
    stop(10.9); put(dr,crash(),b(11),1.0); put(dr,boom(),b(11),.9); bar(11,'D'); bar(15,'A'); stop(16)
    for q in(11.5,12.5): thud(q,.7)
    G('kart.boost',11.1,.34); G('kart.trick',13.2,.34); G('kart.boost',13.5,.30,.3); G('sfx.fanfare',11.05,.12)
    put(dr,crash(),b(16),.4); calm(16,('G','G','A','A','Bm','A'),1.2); ui_pick(16,1); ui_map(20); ui_qr(24)
    calm(28,('Em','F#m'),1.0); G('loops.e1',28,.08,cut=5)
    for q in(28.5,29,29.5): G('sfx.tick',q,.2)
    G('sfx.tap',29.6,.5); put(mu,stab([57,61,64,69],.3),b(29.6),.2); G('sfx.good',30.6,.5); hit(30.6,.36)
    for i in range(6): put(le,box([86,90,93,98,102,105][i],.6),b(30.6)+i*.05,.12,.6*np.sin(i))
    rise(31.4,33,.38); fill(32,4,.22); stop(32.95); put(dr,crash(),b(33),.9); put(dr,boom(),b(33),.6); bar(33,'Bm'); G('kart.boost',33.05,.38); G('loops.skid',33.6,.12,cut=1.2); G('snow.rumble',35.1,.36); G('snow.pow',36,.24)
    stop(37); put(fx,boing(420,120,.45),b(37),.30); put(le,marimba(74,.4),b(37.9),.3); put(le,marimba(69,.4),b(38.4),.3); G('hide.turn',37.1,.14)
    put(dr,crash(),b(39),.45); calm(39,('G','A','Bm'),1.25); stop(44)
    for q in(39.2,39.9): G('sfx.card',q,.26)
    put(fx,whoosh(.6,1700),b(39)+.62,.3); G('sfx.good',42.2,.3)
    put(dr,crash(),b(44),.9); bar(44,('Bm','G')); bar(48,('G','A')); bar(52,'A'); stop(54)
    for i,nm in enumerate(('octo.bop','gulp.uhoh','moon.claim2','cook.coin','hide.swoop','snow.pow','sfx.crumble','sfx.burst','gulp.nom','sfx.splat')): G(nm,44+i,.32,.5*(-1)**i); put(fx,whoosh(.26,3000),b(44+i)-.13,.26)
    rise(50,54,.4); fill(53,4,.22); stop(53.9); end(54)
    VO=[('b1',0),('b2',2.15),('b3',4.05),('b4',6.35),('b5',8.7),('b6',11.7),('b7',16.3),('b8',20.4),('b9',24.2),('b10',33.1),('b11',37.0),('b12',39.45),('b13',44.4),('b14',55.3)]
if R=='c':
    put(dr,crash(),0,.8); put(dr,boom(),0,.9); put(mu,stab([35,47,54],.8),0,.45); G('sfx.crumble',.1,.4)
    for i in range(18): put(fx,plop(rng.uniform(220,420)),b(.8+i*.16),.14,rng.uniform(-.8,.8))
    for q,n in((0,35),(1,35),(2,38),(3,34)): K(b(q),.8); put(bs,bass(n,.4),b(q),.34)
    put(mu,stab([38,50,57],.5),b(2.35),.4); thud(2.4,.9); G('sfx.pit',2.5,.3); put(fx,splash(.6),b(3),.2)
    def quiz(at,t0,ch,n,lv): # 3, 2, 1 두근두근
        stop(at); put(fx,whoosh(.45,2200),b(at)-.2,.4); put(fx,plop(420),b(at)+.1,.24); z=at+t0+4.5
        for k in range(int((z-at)*2)): q=at+k/2; put(bs,bass(C[ch][0]-12+(12 if C[ch][0]<42 else 0)+(12 if k%4==3 else 0),.2),b(q),.32); put(dr,hat(.03),b(q),.2); put(le,marimba(C[ch][1][k%4]+12+n,.2),b(q),.16,.4*(-1)**k)
        for k in range(3): q=at+t0+k*1.5; G('kart.count',q,.36); put(dr,boom(.5),b(q),.4+.12*k); put(dr,clap(),b(q+.75),.24); put(mu,pad([x+k*2+n for x in C[ch][1]],1.5*B,1600+900*k,.02),b(q),.24+.05*k)
        rise(at+t0+1.5,z,.26+.06*lv)
        for k in range(12): put(dr,snare(1+k*.04),b(z-1.5+k/8),.05+.014*k)
        stop(z-.04)
    def yes(at,ch): put(dr,crash(),b(at),.85); put(dr,boom(1),b(at),.6); G('sfx.good',at,.5); bar(at,ch); [put(le,box(n,.6),b(at)+i*.05,.12,.6*np.sin(i)) for i,n in enumerate((86,90,93,98,102))]
    quiz(4,1.5,'Bm',0,0); yes(10,'D'); G('kart.boost',10.1,.36); G('kart.trick',10.6,.28)
    quiz(13,1.5,'Em',0,1); yes(19,'G'); G('moon.claim2',19.9,.4); G('moon.bloom',20.4,.3)
    stop(22); put(mu,pad([30,42,49],2*B,600,.1),b(22),.5); G('gulp.uhoh',22.05,.24); rise(22,23.3,.34); G('gulp.chomp',23.2,.6,pk=True); put(dr,boom(1),b(23.25),.8)
    quiz(24,2.5,'F#m',0,2); yes(31,'A'); G('octo.bop',31.3,.4); G('octo.pearl',32.3,.3)
    stop(34); put(dr,crash(),b(34),1.0); put(dr,boom(),b(34),.8); bar(34,'Bm'); bar(38,('G','D')); bar(42,'A'); stop(44)
    for q in(34.5,35.5): thud(q,.7)
    G('kart.boost',34.1,.3); G('hide.thunder',36.2,.36); G('snow.rumble',38.05,.32); G('cook.coin',40.2,.32); G('gulp.nom',42.2,.36); G('gulp.nom',42.8,.36); G('gulp.nom',43.4,.36)
    put(dr,crash(),b(44),.5); calm(44,('G','A'),1.3)
    for i in range(10): put(fx,plop(420+i*45),b(44)+i*.045,.24,.6*(-1)**i)
    rise(45,47,.36); fill(46,4,.22); stop(46.9); end(47)
    VO=[('c1',.05),('c2',2.7),('c3',4.3),('c4',10.25),('c5',13.2),('c6',19.3),('c7',21.85),('c8',25.5),('c9',31.25),('c10',34.5),('c11',44.4),('c12',48.4)]
if R=='d':
    # 0~5 실사: 교실이 들썩이는 느낌만 (북과 통통 소리), 5 에서 카트로 쾅
    put(dr,crash(),0,.5); put(dr,boom(),0,.7)
    for q in range(5): K(b(q),.8); put(dr,clap(),b(q+.5),.4); put(bs,bass((35,38,31,33,33)[q],.4*B),b(q),.34)
    for i,n in enumerate((74,78,81,83,81,86,83,88,85,90)): put(le,marimba(n,.3),b(i/2),.28,.4*(-1)**i)
    rise(1,5,.42)
    for i in range(12): put(dr,snare(1+i*.03),b(3.5+i/8),.06+.018*i)
    stop(4.93); put(dr,crash(),b(5),1.0); put(dr,boom(),b(5),.9); bar(5,'Bm'); bar(9,('G','G')); stop(11); hit(11,.4); bar(11,('D','A'))
    G('kart.boost',5.05,.38); G('loops.e3',5,.09,cut=6); G('kart.trick',8.2,.34); G('kart.boost',8.5,.3,.3)
    for q in(5.23,6.23,7.23): thud(q,.8)
    for i in range(10): put(fx,plop(420+i*45),b(11)+i*.045,.24,.6*(-1)**i)
    hit(15,.45); bar(15,'Bm'); bar(19,'G'); bar(23,'D'); bar(27,('G','A')); bar(31,('A','A')); stop(33)
    G('octo.octoko',15.05,.26,sp=1.35); G('octo.slam',17.0,.5,pk=True); G('gulp.uhoh',18.2,.2); G('gulp.chomp',20.5,.55,pk=True); hit(18,.3); hit(21,.35)
    G('snow.rumble',21.05,.34); G('snow.pow',22.5,.26); G('snow.puff',23.3,.28); hit(24,.35); G('hide.thunder',24.7,.42); G('hide.swoop',25.8,.24); hit(27,.35); G('moon.claim2',28.1,.44); G('moon.bloom',28.7,.3); hit(30,.35); G('cook.hot',30.1,.32); G('cook.coin',31.3,.34); G('cook.king',31.5,.22)
    put(dr,crash(),b(33),.45); calm(33,('G','A','Bm','G','A'),1.2); stop(43.95); ui_pick(33,.76); ui_map(36); ui_qr(40)
    put(dr,kick(),b(43),.5)
    put(fx,boing(420,120,.45),b(44),.30); put(le,marimba(74,.4),b(44.9),.3); put(le,marimba(69,.4),b(45.4),.3)
    put(dr,crash(),b(46),.45); calm(46,('G','A','Bm'),1.25); rise(49,51,.36); stop(50.92); put(fx,whoosh(.6,1700),b(46)+.62,.3); G('sfx.good',49.2,.3); end(51)
    VO=[]
# ==== 섞기
ir=np.stack([noise(1.5),noise(1.5)],1)*np.exp(-T(1.5)*4.2)[:,None]; ir=filt(ir,[300,7000],'band'); ir/=np.sqrt((ir**2).sum(0))
rev=lambda x,g:np.stack([fftconvolve(x[:,i],ir[:,i])[:N] for i in(0,1)],1)*g
def dly(x,d=.75*B,g=.28):
    k=int(d*SR); y=np.zeros_like(x); s=x
    for i in range(3): s=np.roll(s,k,0)*g; s[:k]=0; y+=s[:,::-1] if i%2==0 else s
    return y
D=duck[:,None]; mu*=D; bs*=D**.9; le*=(.35+.65*D); gm*=(.55+.45*D)
bs=filt(bs,38,'high'); mu=filt(mu,170,'high'); gm=filt(gm,90,'high')
wet=rev(le+fx*.7+gm*.25+mu*.4+filt(dr,900,'high')*.12,.20)+dly(le,.75*B,.24); song=dr*.82+bs*.72+mu*1.05+le+wet; sfx=fx+gm; mix=song+sfx

# 더빙을 얹고 두 가지로 내보낸다
vo=np.zeros(N); on=np.zeros(N); LS=[]
for j,(k,at) in enumerate(VO):
    f=f'rv_{k}.wav'
    if not os.path.exists(f): print('없음',f); continue
    dur=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout); room=(b(VO[j+1][1])-b(at)+.03 if j+1<len(VO) else 99); sp=min(1.22,max(1,dur/room)); raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'atempo={sp:.4f}','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout; x=np.frombuffer(raw,np.float32).astype(float); x=filt(x,85,'high'); x=x+.35*filt(x,[2500,6500],'band'); x=np.tanh(x/np.sqrt((x[np.abs(x)>.02]**2).mean())*.42)
    i=int(b(at)*SR); x=x[:N-i]; vo[i:i+len(x)]+=x; on[max(0,i-int(.08*SR)):i+len(x)+int(.06*SR)]=1; LS.append([k,round(b(at),2),round(b(at)+len(x)/SR-.05,2)])
for p,q in zip(LS,LS[1:]):
    if p[2]>q[1]+.02: print('겹침',p,q)
json.dump(LS,open(f'lines_{R}.json','w')); print(R,LS[-1:],round(DUR,2))
k=np.hanning(int(.16*SR)); on=fftconvolve(on,k/k.sum(),'same')[:N]; g0=np.percentile(np.abs(mix),99.6)
def out(name,m):
    m=filt(m,28,'high'); m=np.tanh(m*.92)*.93; f=int(.35*SR); m=m[:int(DUR*SR)]; m[-f:]*=np.linspace(1,0,f)[:,None]**1.2; wavfile.write(name,SR,(np.clip(m,-1,1)*32000).astype(np.int16))
out(f'm_{R}.wav',mix/g0); out(f'm_{R}_vo.wav',(song*(1-.68*on)[:,None]+sfx*(1-.45*on)[:,None])/g0+np.stack([vo,vo],1)*1.05)
