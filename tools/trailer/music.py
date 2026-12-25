# 트레일러 음악과 효과음 (138.46BPM. 한 박이 30장 가운데 13장이라 장면이 박자에 딱 맞는다)
# 음악은 모두 직접 만든 소리, 게임 소리는 public/audio 의 효과음 묶음(CC0)을 그대로 쓴다
import json,subprocess,sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=48000; B=13/30; BEATS=183; DUR=BEATS*B; N=int(SR*(DUR+1.5)); rng=np.random.default_rng(3)
hz=lambda n:440*2**((n-69)/12)
def buf(): return np.zeros((N,2))
def filt(x,f,kind='low',o=2): return sosfilt(butter(o,np.clip(np.array(f)/(SR/2),1e-4,.99),kind,output='sos'),x,axis=0)
def put(b,x,t,g=1,pan=0):
    i=int(t*SR); 
    if i>=N: return
    if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    n=min(len(x),N-i); b[i:i+n]+=x[:n]*g
def T(d): return np.arange(int(d*SR))/SR
def env(t,a,d,k=5): return np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)*k/d)
def adsr(t,a,r,d): return np.clip(t/a,0,1)*np.clip((d-t)/r,0,1)
def saw(f,t,ph=0): p=(f*t+ph)%1; dt=f/SR; y=2*p-1; m=p<dt; q=p/dt; y=np.where(m,y-(2*q-q*q-1),y); m=p>1-dt; q=(p-1)/dt; y=np.where(m,y-(q*q+2*q+1),y); return y
def supersaw(n,d,det=.13,v=7):
    t=T(d); L=np.zeros(len(t));R=L.copy()
    for i in range(v):
        c=(i-(v-1)/2)/((v-1)/2); f=hz(n+c*det); s=saw(f,t,rng.random()); L+=s*(1-.7*max(0,c));R+=s*(1+.7*min(0,c))
    return np.stack([L,R],1)/v**.7
def noise(d): return rng.standard_normal(int(d*SR))
# ---- 악기
def kick():
    t=T(.42); f=46+150*np.exp(-t*38)+400*np.exp(-t*240); x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5); return np.tanh((x+filt(noise(.42),3000,'high')*np.exp(-t*320)*.25)*1.7)
def clap():
    t=T(.34); n=filt(noise(.34),[900,7500],'band'); e=sum(np.where(t>=d,np.exp(-(t-d)*k),0) for d,k in((0,160),(.011,160),(.023,20))); b=np.sin(2*np.pi*190*t)*np.exp(-t*28)*.35; return n*e*.75+b
def hat(d=.05): t=T(d*3); return filt(noise(d*3),8500,'high')*np.exp(-t/d*2.2)*.6
def snare(p=1): t=T(.2); return filt(noise(.2),[1400*p,9000],'band')*np.exp(-t*22)*.7+np.sin(2*np.pi*200*p*t)*np.exp(-t*30)*.6
def crash(d=2.4):
    t=T(d); a=filt(noise(d),4200,'high')*np.exp(-t*2.1); b=filt(noise(d),4200,'high')*np.exp(-t*2.1); return np.stack([a,b],1)*.42
def boom(d=1.6): t=T(d); f=34+70*np.exp(-t*7); return np.tanh((np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*2.6)+filt(noise(d),260)*np.exp(-t*5)*2.2)*1.3)
def marimba(n,d=.45,br=1):      # 말랑한 통통 소리
    t=T(d+.25); f=hz(n)*(1+.035*np.exp(-t*50)); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p)+.32*br*np.sin(p*4)*np.exp(-t*26)+.16*br*np.sin(p*9.2)*np.exp(-t*60)+.25*np.sin(p*2)*np.exp(-t*12))*env(t,.003,d,5)
def lead(n,d,pre=None):         # 반짝이는 주 멜로디
    t=T(d+.12); f=np.full(len(t),hz(n)); 
    if pre: f*=2**((pre-n)/12*np.exp(-t*55))
    f*=1+.005*np.sin(2*np.pi*5.5*t)*np.clip(t*4-.5,0,1); ph=np.cumsum(f)/SR; p=ph%1; pul=np.where(p<.36,1.,-1.)-(-.28); s=2*((ph*1.004)%1)-1; x=filt(pul*.55+s*.4,6200); return x*adsr(t,.006,.11,d+.12)*(.55+.45*np.exp(-t*5))
def box(n,d=1.6): t=T(d); f=hz(n); return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*5)+.18*np.sin(2*np.pi*f*6.2*t)*np.exp(-t*14))*env(t,.002,d,4.6)
def bass(n,d): t=T(d); s=filt(saw(hz(n),t)+saw(hz(n)*1.006,t),900); return np.tanh((s*.6+np.sin(2*np.pi*hz(n)*t)*1.0)*1.25)*adsr(t,.004,.03,d)
def pad(ns,d,cut=1500,a=.6): x=sum(supersaw(n,d,.1,5) for n in ns); t=T(d); return filt(x,cut)*adsr(t,a,min(.8,d/2),d)[:,None]*.5
def riser(d,f0=300,f1=9000):
    n=noise(d); o=np.zeros(len(n)); k=48; h=len(n)//k
    for i in range(k):
        c=f0*(f1/f0)**(i/k); seg=n[i*h:(i+1)*h+2000]; y=filt(seg,[c*.7,min(c*1.5,20000)],'band'); w=np.ones(len(y)); m=min(2000,len(y)); w[:m]=np.linspace(0,1,m); w[-m:]*=np.linspace(1,0,m); o[i*h:i*h+len(y)]+=y*w
    t=T(d)[:len(o)]; return o*(t/d)**2.2
def whoosh(d=.5,c=1800):
    t=T(d); a=np.sin(np.pi*t/d)**2.4; x=filt(noise(d),[c*.35,c*2.2],'band')*a; p=np.linspace(-1,1,len(t))*rng.choice([-1,1]); return np.stack([x*np.clip(1-p,0,1),x*np.clip(1+p,0,1)],1)
def boing(f=180,to=620,d=.32): t=T(d); f=f*(to/f)**(t/d)*(1+.09*np.sin(2*np.pi*19*t)*np.exp(-t*5)); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(t,.006,d,3.4)
def plop(f=500): t=T(.2); return np.sin(2*np.pi*np.cumsum(f*(.35+1.5*(t/.2)**.7))/SR)*np.exp(-t*20)*np.minimum(1,t*300)
def splash(d=.8): t=T(d); return (filt(noise(d),[500,5200],'band')*np.exp(-t*6)*.9+filt(noise(d),[180,700],'band')*np.exp(-t*9))
def engine(d,k0,k1):
    t=T(d); k=k0+(k1-k0)*np.clip(t/d,0,1)+.12*np.sin(2*np.pi*1.7*t); f=48+k*110; p=np.cumsum(f)/SR; x=(2*(p%1)-1)+.6*np.sign(np.sin(2*np.pi*p*1.5))+.4*(2*((p*2.01)%1)-1); return filt(np.tanh(x*.9),1300)*adsr(t,.12,.12,d)

def pluck(n,d=1.1,br=.5):       # 가야금처럼 뜯는 소리 (줄 하나를 울린다)
    p=int(SR/hz(n)); x=filt(noise(p/SR+.001)[:p],3500+br*5000); m=int(d*SR); y=np.zeros(m+p); y[:p]=x/np.abs(x).max()
    for k in range(p,m,p): seg=y[k-p:k]; y[k:k+p]=(.5*seg+.5*np.roll(seg,1))[:len(y[k:k+p])]*.994
    t=T(d); w=y[:m]; bend=1+.012*np.exp(-t*9); q=np.cumsum(bend); return np.interp(np.clip(q,0,m-1),np.arange(m),w)*np.exp(-t*2.6)
def janggu(lo): # 덩(낮은 쪽), 덕(높은 쪽)
    t=T(.3)
    if lo: return np.tanh(np.sin(2*np.pi*np.cumsum(88+70*np.exp(-t*30))/SR)*np.exp(-t*11)*1.6)
    return (np.sin(2*np.pi*430*t)*np.exp(-t*34)*.5+filt(noise(.3),[1800,7000],'band')*np.exp(-t*60)*.8)
def stab(ns,d=.34,cut=2600): # 금관처럼 빵!
    x=sum(supersaw(n,d+.1,.08,5) for n in ns); t=T(d+.1); e=np.clip(t/.012,0,1)*np.exp(-t*3.2)*np.clip((d+.1-t)/.08,0,1); return filt(x,cut)*e[:,None]
def sleigh(): t=T(.16); return filt(noise(.16),[5200,11000],'band')*np.exp(-t*26)+.14*np.sin(2*np.pi*6300*t)*np.exp(-t*30)+.10*np.sin(2*np.pi*7900*t)*np.exp(-t*30)
def theremin(ns,d): # 으스스한 노랫소리: (박, 음) 사이를 미끄러진다
    t=T(d); f=np.interp(t,[a*B for a,_ in ns],[hz(n) for _,n in ns]); f*=1+.012*np.sin(2*np.pi*5.8*t); p=2*np.pi*np.cumsum(f)/SR; return (np.sin(p)+.22*np.sin(2*p)+.08*np.sin(3*p))*adsr(t,.09,.25,d)
# ---- 버스
dr,mu,le,fx,bs,gm=buf(),buf(),buf(),buf(),buf(),buf(); duck=np.ones(N)
Z=0 # 뒤쪽 장면을 통째로 미는 박 수
b=lambda x:(x+Z)*B
def K(t,g=1.0): put(dr,kick(),t,.92*g); i=int(t*SR); m=int(.3*SR); e=1-.78*g*np.exp(-np.arange(m)/SR*11); duck[i:i+m]=np.minimum(duck[i:i+m],e[:max(0,min(m,N-i))])
# ---- 진짜 게임 효과음: 이름, 박, 세기, 왼쪽 오른쪽
AT=json.load(open('../../public/audio/sfx.json')); SH={}
def sheet(n):
    if n in SH: return SH[n]
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'../../public/audio/{n}.mp3','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout; d=np.frombuffer(raw,np.float32).astype(float); h=np.abs(d[:int(.21*SR)]); k=int(h.argmax()); SH[n]=(d,k/SR-.1 if h[k]>.2 else 0); return SH[n]
def G(name,beat,g=.4,pan=0,sp=1,cut=None,pk=False):
    n,k=name.split('.'); d,off=sheet(n); L=AT[n][k]; a,l=(L if n=='loops' else L[int(rng.integers(len(L)))]); x=d[int((a+off)*SR):int((a+off+l)*SR)].copy()
    if sp!=1: x=np.interp(np.arange(0,len(x)-1,sp),np.arange(len(x)),x)
    if cut: x=np.tile(x,int(cut*B*SR/len(x))+1)[:int(cut*B*SR)]; t=np.arange(len(x))/SR; x*=adsr(t,.06,.12,cut*B)
    m=np.abs(x).max(); x=x/m if m>0 else x; t0=b(beat)-(np.abs(x).argmax()/SR if pk else 0); put(gm,x,max(0,t0),g,pan)
# ---- 화음과 멜로디
C={'Bm':(47,[59,62,66,69]),'G':(43,[59,62,67,71]),'D':(50,[57,62,66,69]),'A':(45,[57,61,64,69]),'Em':(40,[59,64,67,71]),'F#':(42,[58,61,66,70]),'F#m':(42,[57,61,66,69]),'Gm7':(43,[59,62,66,71])}
PH={'Bm':[(0,74,.4),(.5,78,.4),(1,81,.7),(1.75,78,.2),(2,83,.7),(2.75,81,.2),(3,78,.4),(3.5,74,.4)],
 'G':[(0,71,.4),(.5,74,.4),(1,79,.7),(1.75,78,.2),(2,79,.4),(2.5,83,.4),(3,81,.4),(3.5,79,.4)],
 'D':[(0,78,.4),(.5,81,.4),(1,86,.7),(1.75,85,.2),(2,86,.4),(2.5,81,.4),(3,78,.4),(3.5,81,.4)],
 'A':[(0,85,.7),(.75,83,.2),(1,81,.4),(1.5,76,.4),(2,81,.3),(2.5,83,.3),(3,85,.3),(3.5,88,.4)]}
_ss={}
def ss(n,l):
    k=(n,round(l,4))
    if k not in _ss: _ss[k]=supersaw(n,l)
    return _ss[k]
def bar(at,ch,hook=1,drum=1,chug=1,arp=1,hats=1,cut=5200,bg=1,hg=1):     # 네 박 한 마디. ch 는 화음 하나, 또는 앞뒤 둘
    ch=ch if isinstance(ch,tuple) else (ch,ch); c=lambda q:C[ch[0] if q<2 else ch[1]]
    for q in range(4):
        if drum: K(b(at+q),drum)
        if hats: put(dr,hat(.09 if q%2 else .05),b(at+q+.5),.34*hats,.15)
        if drum and q%2: put(dr,clap(),b(at+q),.62*drum)
    if hats:
        for q in range(16): put(dr,hat(.028),b(at+q/4),(.10+.07*(q%4==2))*hats,-.2 if q%2 else .2)
    if chug:
        for s,l in ((0,.66),(.75,.4),(1.5,.66),(2.25,.4),(3,.4),(3.5,.4)):
            d=l*B; x=sum(ss(n,d+.05) for n in c(s)[1]+[c(s)[1][0]+12]); put(mu,filt(x,cut)*adsr(T(d+.05)[:len(x)],.004,.06,d+.05)[:,None],b(at+s),.105*chug)
        for h in (0,2): put(mu,pad(c(h)[1],2*B+.03,2600,.02),b(at+h),.10*chug)
    if bg:
        for q in range(8): put(bs,bass(c(q/2)[0]-12+(12 if q%8 in(2,5,7) else 0)+(12 if c(q/2)[0]<42 else 0),.46*B),b(at+q/2),.36*bg)
    if arp:
        for q in range(16): r=c(q/4)[1]; put(le,marimba(r[q*3%4]+12+(12 if q%4==3 else 0),.16),b(at+q/4),.07*arp,.45*np.sin(q))
    if hook:
        pv=None
        for h in (0,1):
            for s,n,l in PH[ch[h]]:
                if (s>=2)!=bool(h): continue
                put(le,lead(n,l*B,pv),b(at+s),.20*hook*hg,-.12); put(le,marimba(n+12,.28),b(at+s),.17*hook*hg,.2); pv=n
def fill(at,n=4,g=.16): # 넘어갈 때 두구두구
    for i in range(n): put(dr,snare(1+i*.05),b(at+i/4),g*(.6+.4*i/n)); 
def hit(at,g=.42): put(dr,crash(1.6),b(at),g); put(fx,whoosh(.5),b(at)-.30,.42)
# ==== 0~8 바다: 오르골과 숨 쉬는 화음
put(mu,pad([50,57,62,66],b(5)+.4,900,1.2),0,.30); put(mu,pad([47,54,59,66],b(4)+.3,1100,.7),b(4),.26)
for t,n in((1,81),(2,78),(3,74),(4,78),(5,81),(5.5,83),(6,86),(7,85)): put(le,box(n),b(t),.17,.3*np.sin(t*5)); put(le,box(n-12,1.2),b(t)+.02,.06,-.3)
o=filt(noise(5),[250,1100],'band')*(.5+.5*np.sin(2*np.pi*T(5)*.3-1.2))*adsr(T(5),1.0,1.8,5); put(fx,np.stack([o,np.roll(o,900)],1),0,.10)
# ==== 8~12 얼굴: "퀴즈가 되고 / 게임이 되면?" 통통 튀는 물음
for i,n in enumerate((62,66,69,66,71,67,74,73)): put(le,marimba(n+12,.3),b(8+i/2),.28,.4*(-1)**i); put(dr,hat(.03),b(8+i/2),.16)
for t in(8,10): put(bs,bass(38,.4),b(t),.28); put(fx,boing(260+t*8,560+t*16,.3),b(t)+.02,.17)
G('loops.e1',8.2,.05,cut=4)
# ==== 12~16 부르릉, 셋 둘 하나
G('loops.e2',12,.10,cut=2.2); G('loops.e4',14,.13,cut=2.1); put(fx,riser(4*B),b(12),.34); put(mu,pad([45,57,61,64],4*B+.05,1800,.9),b(12),.30)
for q in(13,14,15): G('kart.count',q,.34,pk=False); put(dr,boom(.6),b(q),.30)
for i in range(14): put(dr,snare(1+i*.03),b(12.4+i*.25),.05+.022*i)
# ==== 16~28 말랑 카트
put(dr,crash(),b(16),.8); put(dr,boom(),b(16),.65); G('kart.start',16,.26)
bar(16,'Bm'); bar(20,'G'); bar(24,('D','A')); fill(27)
G('loops.e3',16,.09,cut=4); G('kart.boost',16.1,.34); G('kart.hop',17.4,.2,.3); G('kart.item',18.9,.16,.4); hit(20,.26)
G('loops.skid',20,.13,-.3,cut=2.6); G('kart.charge1',20.4,.20); G('kart.charge2',21.6,.24); G('kart.boost',22.9,.36,.2); G('loops.jet',22.9,.08,cut=1.2); hit(24,.30)
G('kart.trick',24.4,.34); G('kart.boost',24.6,.26,-.3); G('loops.wind',24.2,.10,cut=3.6); G('kart.pass',26,.22,-.5); G('kart.pass',26.8,.22,.5)
# ==== 28~36 대왕 문어: 낮은 금관과 물방울
hit(28); bar(28,'Bm',hg=.9,arp=.4); bar(32,('G','A')); fill(35)
for q,ns in((28,[35,47,54]),(28.75,[35,47,54]),(29.5,[38,50,57]),(32,[31,43,50]),(33,[31,43,50]),(34,[33,45,52]),(35,[33,45,52])): put(mu,stab(ns,.42),b(q),.26)
G('octo.octoko',28.05,.30,sp=1.35); G('octo.slam',29.9,.52,pk=True); put(dr,boom(1.1),b(29.9),.40); G('octo.bubble',28.6,.14,-.5); G('octo.bubble',31.2,.14,.5)
G('octo.jet',32.1,.14,.5); G('octo.bop',32.7,.26); G('octo.bop',33.8,.42,pk=True); G('octo.pearl',34.0,.36); G('octo.squash',35,.2)
# ==== 36~44 꿀꺽 말랑이: 뒤뚱뒤뚱 튜바, 갈수록 크게
hit(36,.36); bar(36,'D',chug=.55,arp=1); bar(40,('G','A'),chug=.9,hook=.9)
for i,q in enumerate(np.arange(36,43,1)): r=[38,45,38,45,43,38,45][i]; put(bs,filt(np.tanh(saw(hz(r-12+12),T(.26))*1.4),520)*env(T(.26),.02,.26,2.6),b(q),.34); put(fx,boing(110+i*8,200+i*10,.2),b(q+.5),.07)
for i,q in enumerate((36.4,36.9,37.3,37.7,38.1,38.5,38.8,39.1,39.4,39.7)): G('gulp.nom',q,.34,.5*np.sin(i*2.1),sp=1-.02*i)
G('gulp.crunch',37.5,.16); G('gulp.level',39.0,.18); G('gulp.uhoh',40.3,.20,-.3); G('gulp.honk',41.2,.13,.5); G('gulp.honk',41.8,.11,-.5); put(fx,riser(2.6*B,400,7000),b(41),.26); G('gulp.chomp',43.55,.60,pk=True); G('gulp.swallow',43.7,.4,sp=.8); put(dr,boom(1.3),b(43.62),.6)
# ==== 44~52 유령 저택: 북을 멈추고 살금살금
G('hide.thunder',44.05,.26); put(mu,pad([47,54,59,62],4*B+.2,900,.25),b(44),.34); put(mu,pad([42,54,58,64],4*B+.1,1100,.2),b(48),.34); put(bs,bass(35,1.2),b(44),.30); put(bs,bass(30,1.2),b(48),.32)
put(le,theremin([(0,78),(1,78),(1.2,83),(2.4,83),(2.6,82),(3.4,78),(4,77),(4.6,78),(5.6,85),(6.6,84),(7.3,82),(8,82)],8*B),b(44),.105,.15)
for i in range(16): c=[59,66,62,66,59,66,62,71,58,66,64,66,58,66,64,70][i]; put(le,marimba(c+12,.2,.5),b(44+i/2),.17,.5*(-1)**i); put(le,box(c+24,.5),b(44+i/2),.045,-.5*(-1)**i)
for q in range(44,52): put(dr,snare(2.0),b(q),.05); put(dr,hat(.02),b(q+.5),.10)
for q in(44,46,48,49,50,51): put(dr,boom(.5),b(q),.22)
G('hide.swoop',44.5,.24,-.5); G('hide.swoop',46.3,.2,.3); G('hide.heart',46.9,.42); G('hide.heart',47.6,.46); G('hide.thunder',48.45,.40); G('hide.morph',49.4,.26,-.3); G('hide.morph',50.5,.26,.4); G('hide.turn',50.6,.14); put(fx,riser(2*B,500,9000),b(50),.26); fill(51,4,.18)
# ==== 52~60 눈싸움: 방울 소리
put(dr,crash(),b(52),.62); put(fx,whoosh(.55),b(52)-.3,.5); bar(52,'D'); bar(56,('G','A')); fill(59)
for i in range(32): put(dr,sleigh(),b(52+i/4),.17+.10*(i%4==0),.3)
for s,n in((0,86),(1,86),(2,86),(4,83),(5,85),(6,88),(7,85)): put(le,box(n+12,.8),b(52+s),.10,.4)
for i,q in enumerate((52.2,52.6,53.0,53.4,53.9,54.2,55.0,55.4)): G('snow.fling',q,.26,.7*(-1)**i); G('snow.puff',q+.42,.24,-.7*(-1)**i)
G('snow.snowman',54.4,.24,-.4); G('snow.pow',53.6,.22); G('snow.rumble',56.1,.40); G('snow.crash',59.1,.46); put(dr,boom(1.2),b(59.4),.4)
# ==== 60~68 달나라: 둥실 떠오르기, 선이 닿으면 활짝
hit(60,.5); bar(60,'G',drum=.0,chug=.0,arp=.9,hook=0,hats=.5,bg=.6); bar(64,('G','A'),drum=0,chug=0,arp=0,hook=0,hats=.5,bg=.6)
put(mu,pad([55,62,66,71,74],4*B+.5,3200,.25),b(60),.40); put(mu,pad([57,61,64,69,76],2.2*B,4200,.2),b(64),.36); K(b(60),.8); K(b(62),.6); K(b(64),.7)
for i in range(32): n=[67,74,78,83,79,78,74,71][i%8]+(12 if i%16>7 else 0); put(le,filt(ss(n,.2)[:,0]*env(T(.2),.003,.2,4),4200),b(60+i/4) if i<25 else b(200),.085,.6*np.sin(i*1.3))
for s,n,l in((0,83,1.4),(1.5,81,.4),(2,86,1.8),(4,85,1.0),(5,83,.4),(5.5,85,.4),(6.25,90,1.6)): put(le,lead(n,l*B),b(60+s),.17); put(le,box(n,1.2),b(60+s),.09)
G('moon.whee',60.3,.18); G('moon.claim',61.4,.24,-.4); G('moon.claim',62.8,.24,.4); G('moon.comet',63,.12); G('moon.zip',64.5,.26); G('moon.zip',65.3,.26,sp=1.12); G('moon.claim2',66.25,.44); G('moon.bloom',66.7,.28,-.4); G('moon.bloom',67.2,.28,.4)
bar(66.25-.25,('A','A'),hook=0,drum=0,chug=0,arp=0,hats=0,bg=0); K(b(66.25),.9); K(b(67),.8); put(dr,clap(),b(67),.5); put(mu,pad([57,61,64,69,73,76],1.8*B,6500,.01),b(66.25),.36); fill(67.25,3,.2)
# ==== 68~72 마지막 한 마리
hit(68); bar(68,('Bm','A'))
for q in np.arange(68.1,71.8,.31): put(fx,plop(rng.uniform(300,520)),b(q),.10,rng.uniform(-.7,.7))
G('sfx.throw',68.6,.24,-.4); G('sfx.splat',69.3,.26,.3); hit(70,.22); G('sfx.throw',70.4,.22,.4); G('sfx.pit',70.9,.24)
# ==== 72~80 분식집: 가야금과 장구
hit(72,.40); bar(72,'G',chug=.45,arp=0,hook=.0,drum=.75); bar(76,('D','A'),chug=.8,arp=0,hook=.0)
for m in(72,76):
    for q,lo in((0,1),(.75,0),(1.5,1),(2,1),(2.5,0),(2.75,0),(3,1),(3.5,0)): put(dr,janggu(lo),b(m+q),.42 if lo else .40,-.25 if lo else .3)
for s,n in((0,74),(.5,76),(.75,78),(1,81),(1.75,78),(2,76),(2.5,78),(3,74),(3.25,71),(3.5,69),(4,74),(4.5,78),(4.75,81),(5,83),(5.5,81),(5.75,83),(6,86),(6.5,83),(6.75,81),(7,78),(7.25,81),(7.5,85)): put(le,pluck(n,1.0),b(72+s),.40,.15); put(le,pluck(n-12,.8,.2),b(72+s),.16,-.3); put(le,marimba(n,.25),b(72+s),.09)
G('cook.boil',72.0,.34); G('cook.hot',72.9,.30,-.3); G('cook.hot',74.4,.30,.3); G('cook.fizz',74.2,.16); G('cook.dish',76.2,.24,-.4); G('cook.ding',77.0,.30); G('cook.coin',77.15,.30); G('cook.king',77.3,.22); G('cook.coin',77.8,.24,-.5); G('cook.yum',78.4,.28,-.4); G('cook.coin',78.6,.22,.5); G('cook.yum',79.0,.26,.5); fill(79)
# ==== 80~96 문, 꼬리, 통, 바닥: 점점 세게
hit(80); bar(80,'Bm'); hit(84); bar(84,'G'); hit(88); bar(88,'D'); fill(91); hit(92); bar(92,'A',cut=7000)
G('sfx.bonk',80.9,.26,.4); G('sfx.dash',81.3,.22,-.4); G('sfx.burst',82.45,.44,pk=True); put(dr,boom(1.0),b(82.5),.40)
for i in range(9): put(fx,plop(rng.uniform(420,900)),b(82.5+i*.12),.13,rng.uniform(-.8,.8))
G('sfx.dash',84.3,.2,.5); G('sfx.pluck',85.2,.24,-.4); G('sfx.pluck',86.4,.34); G('sfx.burst',86.6,.26); 
for i in range(6): put(le,box([86,90,93,98,102,105][i],.6),b(86.5+i*.13),.10,.6*np.sin(i))
G('sfx.jump',88.4,.24,-.3); G('sfx.boing',89.0,.26); G('sfx.bonk',89.3,.24,.3); G('sfx.slip',90.2,.24); G('sfx.splash',91.4,.32,-.4)
G('sfx.tick',92.0,.2); G('sfx.crumble',92.35,.42); put(dr,boom(1.4),b(92.5),.45)
for i in range(20): put(fx,plop(rng.uniform(220,420)),b(92.5+i*.13),.12,rng.uniform(-.8,.8))
for q in(93.6,94.3,95): put(fx,splash(.6),b(q),.17,rng.uniform(-.5,.5))
# ==== 96~152 플랫폼 소개: 화면을 마우스가 누르며 설명한다. 말이 얹히니 가볍게
put(dr,crash(2.6),b(96),.40)
def calm(at,ch,lift=1.):
    for h in range(0,len(ch)*2,2):
        r,c=C[ch[h//2]]; put(mu,pad(c+[c[0]+12],2*B+.12,2000,.03),b(at+h),.28*lift); put(bs,bass(r-12+(12 if r<45 else 0),.9*B),b(at+h),.26); put(bs,bass(r-12+(12 if r<45 else 0),.4*B),b(at+h+1.5),.18); K(b(at+h),.42)
        for q in range(4): put(dr,hat(.03),b(at+h+q/2),.12*lift); put(le,marimba(c[q%4]+12,.3),b(at+h+q/2),.12*lift,.4*np.sin(q*2+h))
        put(dr,clap(),b(at+h+1),.28)
calm(96,('G','G','A','A','Bm','A')); calm(108,('D','D','A')); calm(114,('G','A','Bm','D','A'),1.1); calm(124,('G','D','A')); calm(130,('Bm','G','A')); calm(136,('D','A','Bm','G','A')); calm(146,('G','A','A'),1.2)
for s,n in enumerate((83,79,86,83,81,85,88,85,86,83,85,88,90,86,81,86,85,88,86,83,85,81,83,90,90,86,88,85,91,86,90,86,88,85,86,90,91,86,88,85,86,90,88,85,90,86,91,86,88,85,86,91,88,93,90,93)): put(le,box(n),b(96+s),.13); put(le,marimba(n,.4),b(96+s),.13)
for q in(108,114,136,146): put(fx,whoosh(.45,2200),b(q)-.2,.40); put(fx,plop(420),b(q)+.12,.20); put(fx,boing(240,560,.24),b(q)+.14,.10,.5)
for q in(96+5,96+7,96+8.75,96+9.5,96+11.5,108+3,108+5.4,114+8,136+2,136+4,146+1,146+3,146+3.85): G('sfx.tap',q,.46)
for q in(96+5,96+7,96+8.75,96+9.5,108+3): put(fx,plop(560+(q%7)*40),b(q)+.03,.16,.3)
for i,q in enumerate((1.7,3.6,5.1,6.75)): put(fx,plop(440+i*90),b(114+q),.24,(.7,-.1,-.2,-.6)[i])
put(fx,whoosh(.6,2600),b(114+8.2),.40); G('kart.boost',114+8.25,.24); G('sfx.pick',114+8.05,.24)
put(fx,whoosh(.4),b(124)-.2,.36)
for i,q in enumerate((.5,1.0,1.4,1.9,2.3,2.7,3.2,3.7,4.2)): G('sfx.drop',124+q,.24,.6*np.sin(i*2)); put(fx,plop(520+i*40),b(124+q),.12,.6*np.sin(i*2))
put(fx,whoosh(.45,2200),b(130)-.15,.42); G('sfx.tap',132,.44); G('sfx.good',133,.42); put(fx,splash(.3),b(133),.06)
for i in range(6): G('sfx.tick',136+(.17+i*.09)/B,.15,.2)
G('sfx.card',140.1,.26); put(fx,whoosh(.7,1500),b(142.8),.18); G('sfx.good',150.4,.38)
put(fx,riser(3*B,300,8000),b(149),.26); fill(151,4,.18)
Z=36
# ==== 116~132 빠른 컷: 박마다 쿵, 화음이 한 계단씩 오른다
put(fx,riser(16*B,260,11000),b(116),.36)
for m,ch in enumerate(('Em','F#m','G','A')):
    r,c=C[ch]
    for q in range(4):
        t=116+m*4+q; K(b(t),.92); put(dr,clap(),b(t),.26+.04*m); put(fx,whoosh(.26,3000),b(t)-.13,.26); put(dr,hat(.06),b(t+.5),.34); put(bs,bass(r-12+12*(r<41),.42*B),b(t),.36); put(bs,bass(r+12*(r<41),.42*B),b(t+.5),.30)
        for h in(0,.5): x=sum(ss(n,.24) for n in c+[c[0]+12]); put(mu,filt(x,2000+m*1500+q*250)*adsr(T(.24),.004,.08,.24)[:,None],b(t+h),.13+.012*m)
        n=[[76,79,83,81],[78,81,85,83],[79,83,86,88],[85,88,90,93]][m][q]; put(le,lead(n,.42),b(t),.20); put(le,marimba(n+12,.3),b(t),.16)
for i in range(6): put(fx,plop(480+i*80),b(120+i)+.02,.30,(i-2.5)/4); put(fx,boing(260+i*30,620+i*70,.2),b(120+i)+.02,.12,(i-2.5)/4)
G('kart.boost',116,.22); G('octo.bop',117,.22); G('gulp.pop',118,.22); G('hide.swoop',119,.2); G('snow.pow',120,.2); G('moon.boom',121,.18); G('cook.ding',122,.16); G('kart.trick',123,.2)
G('sfx.fanfare',126.02,.16)
for i in range(16): put(dr,snare(1+i*.02),b(124+i/2) if i<8 else b(128+(i-8)/4),.07+.012*i)
for i in range(16): put(dr,snare(1.3+i*.03),b(130+i/8),.14+.008*i)
for i in range(8): put(fx,whoosh(.2,3400),b(128+i/2)-.09,.24)
# ==== 132~147 화산이 깨고, 쾅, 로고
put(mu,pad([57,61,64,69],2*B,1500,.2),b(132),.22); put(fx,boing(150,520,.4),b(132.45),.26); put(fx,box(98,.6),b(132.5),.14); put(fx,box(93,1.0),b(132.05),.13); put(fx,riser(1.9*B,900,9000),b(132.1),.26)
for i in range(8): put(fx,boing(230+i*25,640+i*50,.26),b(134)+i*.06,.10,(i-3.5)/4)
put(dr,crash(3),b(134),1.0); put(dr,boom(2.2),b(134),.95); bar(134,'D'); bar(138,('G','A')); fill(141,4,.2)
for i,q in enumerate(np.arange(135,142,1)): put(fx,plop(420+30*(i%4)),b(q)+.02,.08)
put(fx,whoosh(.4),b(136)-.2,.3); G('sfx.pick',138.05,.2)
put(dr,crash(3),b(142),.85); put(dr,boom(2.4),b(142),.7); K(b(142)); put(mu,pad([50,57,62,66,69,74],2.9,5200,.004),b(142),.42); put(bs,bass(26,1.7),b(142),.4); put(le,lead(86,1.0),b(142),.2)
for i,nn in enumerate((74,78,81,86,90,93,98)): put(le,box(nn,1.8),b(142)+i*.06,.15,.5*np.sin(i*2))
Z=0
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
i0,i1=int((b(16)-.22)*SR),int(b(16)*SR); mix[i0:i1]*=np.linspace(1,.6,i1-i0)[:,None]
i0,i1=int((b(170)-.10)*SR),int(b(170)*SR); mix[i0:i1]*=np.linspace(1,.3,i1-i0)[:,None]
# 더빙: vo.py 가 만든 말(vo_*.wav)을 장면 첫머리에 얹고, 말하는 동안 음악을 낮춘다
import os
VO=dict(pick=(96,.15),lib=(108,.12),map=(114,.02),qr=(124,.22),win=(130,.12),rep=(136,.10),redo=(146,.10)); vo=np.zeros(N); on=np.zeros(N)
for k,(at,d) in VO.items():
    f=f'vo_{k}.wav'
    if not os.path.exists(f): continue
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True,check=True).stdout; x=np.frombuffer(raw,np.float32).astype(float); x=filt(x,85,'high'); x=x+.35*filt(x,[2500,6500],'band'); x=np.tanh(x/np.sqrt((x[np.abs(x)>.02]**2).mean())*.42)
    i=int((b(at)+d)*SR); vo[i:i+len(x)]+=x; on[max(0,i-int(.10*SR)):i+len(x)+int(.10*SR)]=1
k=np.hanning(int(.22*SR)); on=fftconvolve(on,k/k.sum(),'same')[:N]; g0=np.percentile(np.abs(mix),99.6)
def out(name,m):
    m=filt(m,28,'high'); m=np.tanh(m*.92)*.93; f=int(1.5*SR); m=m[:int(DUR*SR)]; m[-f:]*=np.linspace(1,0,f)[:,None]**1.3; wavfile.write(name,SR,(np.clip(m,-1,1)*32000).astype(np.int16)); print(name,round(len(m)/SR,2),'초')
out('music.wav',mix/g0)
rat=np.divide(mix,song+sfx,out=np.ones_like(mix),where=np.abs(song+sfx)>1e-9); L=(1-.70*on)[:,None]; M=(1-.42*on)[:,None]
if vo.any(): out('music-vo.wav',(song*L+sfx*M)*rat/g0+np.stack([vo,vo],1)*1.0)
