# 트레일러 음악과 효과음: 모두 직접 만든 소리 (120BPM, 한 마디 2초)
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=48000; DUR=50.0; N=int(SR*DUR); rng=np.random.default_rng(3)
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
# ---- 버스
dr,mu,le,fx,bs=buf(),buf(),buf(),buf(),buf(); duck=np.ones(N)
def K(t,g=1.0): put(dr,kick(),t,.92*g); i=int(t*SR); m=int(.3*SR); e=1-.78*g*np.exp(-np.arange(m)/SR*11); duck[i:i+m]=np.minimum(duck[i:i+m],e[:max(0,min(m,N-i))])
CH=[(47,[59,62,66,69]),(43,[59,62,67,71]),(50,[57,62,66,69]),(45,[57,61,64,69])]          # Bm G D A
# 주 멜로디: (박, 음, 길이)  네 마디
HOOK=[(0,74,.4),(.5,78,.4),(1,81,.7),(1.75,78,.2),(2,83,.7),(2.75,81,.2),(3,78,.4),(3.5,74,.4),
 (4,71,.4),(4.5,74,.4),(5,79,.7),(5.75,78,.2),(6,79,.4),(6.5,83,.4),(7,81,.4),(7.5,79,.4),
 (8,78,.4),(8.5,81,.4),(9,86,.7),(9.75,85,.2),(10,86,.4),(10.5,81,.4),(11,78,.4),(11.5,81,.4),
 (12,85,.7),(12.75,83,.2),(13,81,.4),(13.5,76,.4),(14,81,.3),(14.5,83,.3),(15,85,.3),(15.5,88,.4)]
def full(t0,bars,hook=1,start=0,sparse=0):
    for b in range(bars):
        t=t0+b*2; r,c=CH[(b+start)%4]
        for q in range(4):
            K(t+q*.5); put(dr,hat(.09 if 1 else .05),t+q*.5+.25,.34,.15)
        for q in (1,3): put(dr,clap(),t+q*.5,.62)
        for q in range(16): put(dr,hat(.028),t+q*.125,.11+.07*(q%4==2),-.2 if q%2 else .2)
        for s,l in ((0,.34),(.375,.2),(.75,.34),(1.125,.2),(1.5,.2),(1.75,.2)):
            x=sum(supersaw(n,l+.05) for n in c+[c[0]+12]); tt=T(l+.05); put(mu,filt(x,5200)*adsr(tt,.004,.06,l+.05)[:,None],t+s,.105)
        put(mu,pad([n for n in c],2.02,2600,.02),t,.10)
        for s,o in ((0,0),(.25,0),(.5,12),(.75,0),(1,0),(1.25,12),(1.5,0),(1.75,12)): put(bs,bass(r-12+o,.23),t+s,.36)
        for q in range(16): put(le,marimba(c[q*3%4]+12+(12 if q%4==3 else 0),.16),t+q*.125,.07,.45*np.sin(q))
    if hook:
        pv=None
        for r in range((bars+3)//4):
            for b,n,l in HOOK:
                b2=(b-start*4)%16+r*16
                if b2<bars*4: put(le,lead(n,l*.5,pv),t0+b2*.5,.20,-.12); put(le,marimba(n+12,.3),t0+b2*.5,.17,.2); pv=n
# 0~4 바다: 오르골, 숨 쉬는 화음
put(mu,pad([50,57,62,66],4.4,900,1.4),0,.30); put(mu,pad([47,54,59,66],4.2,1100,.8),2.6,.24)
for t,n in((.5,81),(1.0,78),(1.5,74),(2.0,78),(2.5,81),(2.75,83),(3.0,86),(3.5,85)): put(le,box(n),t,.17,.3*np.sin(t*5)); put(le,box(n-12,1.2),t+.02,.06,-.3)
o=filt(noise(6),[250,1100],'band')*(.5+.5*np.sin(2*np.pi*T(6)*.27-1.2))*adsr(T(6),1.2,2.2,6); put(fx,np.stack([o,np.roll(o,900)],1),0,.10)
# 4~6 얼굴: 통통 튀는 물음표
for i,(t,n) in enumerate(((4,62),(4.25,66),(4.5,69),(4.75,66),(5,71),(5.25,67),(5.5,74),(5.75,73))): put(le,marimba(n+12,.3),t,.28,.4*(-1)**i); put(dr,hat(.03),t,.16)
for t in(4,5): put(bs,bass(38,.4),t,.28)
put(fx,boing(260,520,.3),4.02,.17); put(fx,boing(300,700,.3),5.02,.17)
# 6~8 부르릉, 셋 둘 하나
put(fx,engine(1.8,.15,1.5),5.95,.15); put(fx,riser(1.78),6,.34); put(mu,pad([45,57,61,64],1.8,1800,.9),6,.30)
for i in range(3): t=6+i*.5; tt=T(.16); put(fx,np.sin(2*np.pi*hz(81)*tt)*env(tt,.003,.16,3),t,.22); put(dr,boom(.7),t,.30)
for i in range(14): t=6.0+i*.125; put(dr,snare(1+i*.03),t,.06+.022*i)
put(fx,boing(200,900,.22),7.77,.26)
# 8 ~ 32 본 게임 (12마디)
put(dr,crash(),8,.8); put(dr,boom(),8,.65); full(8,12)
for t in(14,18,22,25,28.5): put(dr,crash(1.5),t,.42); put(fx,whoosh(.55),t-.32,.55)
for t in(10,12,16,20,23.5,26.5,30): put(fx,whoosh(.42,2600),t-.24,.38)
put(fx,engine(3.9,1.1,1.9),8.05,.055); put(fx,riser(.9,500,6000),11.2,.16)
for t in(12.5,12.62,12.76,12.95): put(fx,boing(240,760,.45),t,.10,rng.uniform(-.6,.6))
for t in(14.6,15.3,16.4,17.1,17.6): put(fx,plop(620),t,.20,rng.uniform(-.6,.6)); put(fx,box(98,.4),t+.06,.05)
for t in np.arange(18.7,21.9,.23): put(fx,plop(rng.uniform(300,520)),t+rng.uniform(0,.08),.10,rng.uniform(-.7,.7))
for t in(22.4,22.9): put(fx,boing(190,560,.3),t,.13)
for t in(23.7,23.9,24.2): x=T(.9); put(fx,np.sin(2*np.pi*np.cumsum(1250*np.exp(-x*1.7))/SR)*adsr(x,.02,.3,.9),t,.055,rng.uniform(-.5,.5))
put(fx,splash(),24.7,.22); put(dr,boom(1.1),26.72,.5); put(fx,splash(.5),26.72,.34)
for i in range(9): put(fx,plop(rng.uniform(420,900)),26.74+i*.05,.13,rng.uniform(-.8,.8))
put(dr,boom(1.4),30.2,.45); 
for i in range(18): put(fx,plop(rng.uniform(220,420)),30.2+i*.055,.12,rng.uniform(-.8,.8))
for t in(31.1,31.35,31.6): put(fx,splash(.6),t,.22,rng.uniform(-.5,.5))
# 32~38 수업 장면: 숨 고르기
put(dr,crash(2.8),32,.4)
for b in range(3):
    t=32+b*2; r,c=CH[[1,2,3][b]]; put(mu,pad(c+[c[0]+12],2.15,1700,.05),t,.30); put(bs,bass(r-12+(0 if r>44 else 12),1.7),t,.24)
    for q in(1,3): put(dr,clap(),t+q*.5,.26)
    for q in range(8): put(dr,hat(.03),t+q*.25,.12); put(le,marimba(c[q%4]+12,.3),t+q*.25,.11,.4*np.sin(q*2))
for t,n in((32,83),(32.5,79),(33,86),(34,81),(34.5,78),(35,86),(36,85),(36.5,81),(37,88)): put(le,box(n),t,.15); put(le,marimba(n,.4),t,.14)
put(fx,box(100,.5),33.0,.10); put(fx,plop(820),35.02,.36)                                   # QR 삑, 답 누르기
for i,n in enumerate((79,83,86,91)): put(fx,box(n,.7),35.52+i*.07,.17)                      # 딩동댕
# 38~42 박자 컷
put(fx,riser(3.9,300,11000),38,.36)
for i in range(8):
    t=38+i*.5; K(t,.9); put(dr,clap(),t,.40); put(fx,whoosh(.3,3000),t-.16,.36); c=CH[i//2%4]; x=sum(supersaw(n+(i//4)*0,.3) for n in c[1]+[c[1][0]+12]); put(mu,filt(x,2200+i*700)*adsr(T(.3),.004,.1,.3)[:,None],t,.15); put(bs,bass(c[0]-12,.4),t,.36); put(le,lead([74,78,79,83,81,86,85,88][i],.36),t,.20); put(le,marimba([86,90,91,95,93,98,97,100][i],.3),t,.15)
n=[.25]*8+[.125]*12+[.0625]*8; t=38
for i,d in enumerate(n): put(dr,snare(1+i*.012),t,.05+.011*i); t+=d
# 42~43 멈칫, 43 쾅
put(fx,boing(150,520,.4),42.43,.24); put(fx,box(98,.6),42.5,.12); put(fx,box(93,1.2),42.05,.13); put(fx,riser(.9,900,9000),42.05,.22)
for i in range(8): put(fx,boing(230+i*25,640+i*50,.26),42.98+i*.07,.10,(i-3.5)/4)
put(dr,crash(3),43,1.0); put(dr,boom(2.2),43,.95); full(43,2,1,0)
t=47; put(dr,crash(3),t,.8); put(dr,boom(2.4),t,.7); K(t)
for k in range(1): put(mu,pad([50,57,62,66,69,74],2.8,5200,.004),t,.42); put(bs,bass(26,1.6),t,.4)
for i,nn in enumerate((74,78,81,86,90,93,98)): put(le,box(nn,1.8),t+i*.06,.15,.5*np.sin(i*2)); 
put(le,lead(86,1.0),t,.2)
# ---- 섞기
ir=np.stack([noise(1.5),noise(1.5)],1)*np.exp(-T(1.5)*4.2)[:,None]; ir=filt(ir,[300,7000],'band'); ir/=np.sqrt((ir**2).sum(0))
rev=lambda x,g:np.stack([fftconvolve(x[:,i],ir[:,i])[:N] for i in(0,1)],1)*g
def delay(x,d,g): y=x.copy(); k=int(d*SR); 
def dly(x,d=.375,g=.28):
    k=int(d*SR); y=np.zeros_like(x); s=x
    for i in range(3): s=np.roll(s,k,0)*g; s[:k]=0; y+=s[:,::-1] if i%2==0 else s
    return y
D=duck[:,None]; mu*=D**1.0; bs*=D**.9; le*=(.35+.65*D)
bs=filt(bs,38,'high'); mu=filt(mu,170,'high')
mix=dr*.82+bs*.72+mu*1.05+le*1.0+fx*1.0+rev(le+fx*.7+mu*.4+filt(dr,900,'high')*.12,.20)+dly(le,.375,.24)
mix[int(7.76*SR):int(8*SR)]*=np.linspace(1,.75,int(.24*SR))[:,None]*1
mix=filt(mix,28,'high'); g=np.max(np.abs(mix))/1.0; mix/=np.percentile(np.abs(mix),99.6); mix=np.tanh(mix*.92)*.93
f=int(1.2*SR); e=int(49*SR); mix=mix[:e]; mix[-f:]*=np.linspace(1,0,f)[:,None]**1.4
wavfile.write('music.wav',SR,(np.clip(mix,-1,1)*32000).astype(np.int16))
for a,b in((0,4),(4,8),(8,14),(14,32),(32,38),(38,42),(43,47)): s=mix[int(a*SR):int(b*SR)]; print(a,b,'rms',round(20*np.log10(np.sqrt((s**2).mean())),1),'peak',round(np.abs(s).max(),2))
