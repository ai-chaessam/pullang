# 릴스 7 합성기: python mix.py <처음 장> <끝 장> [건너뛰기] → out/f/00000.jpg (1080x1920, 30fps, 150BPM = 12장에 한 박)
import cv2,numpy as np,json,os,sys,glob,functools
cv2.setNumThreads(1); D=os.path.dirname(os.path.abspath(__file__)); os.chdir(D); OUT=os.environ.get('OUT','out/f'); os.makedirs(OUT,exist_ok=True)
H,W=1920,1080; Y,X=np.mgrid[0:H,0:W].astype(np.float32); PL='../out/pl/'; FL='../out/fl/'
SCR=json.load(open('scr.json')); clip=lambda x,a=0.,b=1.:min(b,max(a,x))
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def back(t,k=1.9): t=clip(t)-1; return 1+t*t*((k+1)*t+k)
# ── 시간표(장) ──
T=dict(L1=0,L2=36,L3=60,ask=84,yes=108,race=132,octo=204,snow=240,gulp=276,moon=312,quiz=348,map=384,qr=420,goal=468,end=516,fin=int(os.environ.get('FIN',612)))
@functools.lru_cache(140)
def jpg(p): im=cv2.imread(p); assert im is not None,p; return im
@functools.lru_cache(8)
def names(k): return sorted(glob.glob(PL+k+'/*.jpg'))
def play(k,i): L=names(k); return jpg(L[int(clip(round(i),0,len(L)-1))])
# ── 실사 ──
def shake(t,k=1): return np.array([7*np.sin(t*5.1+1)+4*np.sin(t*10.7),6*np.sin(t*6.3)+4*np.sin(t*11.1+2)])*k,.32*np.sin(t*3.9+.6)*k
def look(im,z,c,to,rot=0,sh=((0,0),0),top=0):
    (dx,dy),r=sh; r=np.deg2rad(r+rot); x=(X-to[0]-dx)/z; y=(Y-to[1]-dy)/z
    u,v=x*np.cos(r)-y*np.sin(r)+c[0],x*np.sin(r)+y*np.cos(r)+c[1]
    if top: lo=float(v.min()); d=top-v; D_=top-lo; k=top/D_; v=np.where(d>0,top-d*(1-(1-k)*np.clip(d/D_,0,1)),v) # 천장을 위로 늘인다(거울처럼 비치지 않게)
    return cv2.remap(im,u.astype(np.float32),v.astype(np.float32),cv2.INTER_LINEAR if z>.99 else cv2.INTER_AREA,borderMode=cv2.BORDER_REFLECT)
@functools.lru_cache(24)
def photo(k,s): im=cv2.imread(f'mv/{k}/{s:02d}.png'); assert im is not None,(k,s); return im
def quad(k,s,j):
    n=len(glob.glob(f'mv/{k}/*.png'))-1; a,b=np.float32(SCR[k][j]); q=a+(b-a)*s/n; return q+(q-q.mean(0))*(.02 if j else .008)
@functools.lru_cache(20)
def plate(k,s):
    im=photo(k,s).astype(np.float32); b,g,r=im[...,0],im[...,1],im[...,2]; a=np.clip((g-np.maximum(b,r)-22)/62,0,1); near=np.zeros((H,W),np.uint8)
    for j in range(len(SCR[k])): cv2.fillConvexPoly(near,np.int32(quad(k,s,j)),1)
    near=cv2.dilate(near,np.ones((19,19),np.uint8)); hot=cv2.dilate(((g-np.maximum(b,r))>75).astype(np.uint8),np.ones((9,9),np.uint8)); near=np.maximum(near,hot); a=cv2.GaussianBlur(a*near,(3,3),0); im[...,1]=np.where(near>0,np.minimum(g,np.maximum(b,r)*1.02+3),g); return im,a
def fit(im,ar):
    h,w=im.shape[:2]; n=int(h*ar)
    if n<=w: x=(w-n)//2; return im[:,x:x+n]
    n=int(w/ar); y=(h-n)//2; return im[y:y+n]
def scene(k,s,shows):
    # 초록 화면마다 보여 줄 그림을 원근에 맞춰 끼운다. shows[j] = (그림, 밝기)
    im,a=plate(k,s); out=im.copy()
    for j,(sc,gain) in enumerate(shows):
        q=quad(k,s,j); h,w=sc.shape[:2]; x0,y0=np.maximum(0,np.floor((q+(q-q.mean(0))*.2).min(0))).astype(int); x1,y1=np.minimum([W,H],np.ceil((q+(q-q.mean(0))*.2).max(0))).astype(int); long=np.linalg.norm(q[1]-q[0]); f=min(1,long*1.5/w)
        if f<1: sc=cv2.resize(sc,None,fx=f,fy=f,interpolation=cv2.INTER_AREA); h,w=sc.shape[:2]
        M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),q-np.float32([x0,y0])); s_=cv2.warpPerspective(sc,M,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)*gain+6
        A=a[y0:y1,x0:x1,None]; m=np.zeros((y1-y0,x1-x0),np.uint8); cv2.fillConvexPoly(m,np.int32(q-[x0,y0]+(q-q.mean(0))*.2),1); A=A*m[...,None]; o=out[y0:y1,x0:x1]; out[y0:y1,x0:x1]=o*(1-A)+np.minimum(s_,255)*A
    return np.clip(out,0,255).astype(np.uint8)
rng=np.random.default_rng(3); VG=(1-.17*np.clip(np.hypot((X-540)/900,(Y-960)/1500),0,1)**2)[...,None].astype(np.float32)
def film(im,i):
    n=np.random.default_rng(i).normal(0,3.0,(H//2,W//2,1)).astype(np.float32); return np.clip(im.astype(np.float32)*VG+cv2.resize(n,(W,H))[...,None],0,255).astype(np.uint8)
# ── 자막 ──
@functools.lru_cache(40)
def cap(k): im=cv2.imread(f'cap/{k}.png',cv2.IMREAD_UNCHANGED); assert im is not None,k; im=im.astype(np.float32); im[...,:3]*=im[...,3:]/255; return im
def put(im,k,cx,cy,z=1,al=1,rot=0):
    c=cap(k); h,w=c.shape[:2]
    if al<=.01 or z<=.02: return im
    M=cv2.getRotationMatrix2D((w/2,h/2),rot,z); M[0,2]+=cx-w/2; M[1,2]+=cy-h/2; o=cv2.warpAffine(c,M,(W,H),flags=cv2.INTER_LINEAR if z>.7 else cv2.INTER_AREA); a=o[...,3:]*(al/255)
    return np.clip(im*(1-a)+o[...,:3]*al,0,255).astype(np.uint8)
def pop(im,k,i,a,b,cx,cy,z=1,out=3,rot=0):
    # a 장에 톡 튀어나와 b 장에 사라진다
    if i<a or i>=b: return im
    u=(i-a+1)/6; s=.72+.28*back(u,2.6); al=clip((i-a+1)/2.2); e=clip((i-(b-out))/out) if out else 0; return put(im,k,cx,cy,z*s*(1+.05*e),al*(1-e),rot)
def ai(im): return put(im,'ai',222,196)
# ── 장면 ──
def turn(p): # 아이들이 패드를 핸들처럼 꺾는다: -12 왼쪽 … 0 반듯 … 12 오른쪽
    k=int(clip(round(abs(p)),0,12)); return photo('l1c' if p<0 else 'l1b',k)[:,::-1] # 창문이 뒤에서 찍은 컷과 같은 쪽에 오게 뒤집는다
def ez(a,b,x): t=clip((x-a)/(b-a)); return t*t*(3-2*t)
def two(f,x): # 셔터가 열린 동안의 두 순간을 겹쳐 자연스럽게 번지게 한다
    a,b=f(x),f(x+.5); return a if a is b else cv2.addWeighted(a,.5,b,.5,0)
def L1(i,t):
    f=lambda x:turn(-12*ez(0,11,x)+24*ez(14,29,x)-5*ez(31,38,x))
    return look(two(f,i),1.10+.08*i/36,(520,1010),(540,920),0,shake(t+.7,1))
def L2(i,t):
    j=i-T['L2']; s=int(clip(round(sm(0,22,j)*14),0,14)); P=lambda o,g=1.02:(fit(play('pad',(o+j)%64),1.46),g)
    sh=[(fit(play('tv',j),1.67),1.0),P(14),P(5),P(26),P(20),P(1),P(38)]; u=j/24; return look(scene('l2',s,sh),1.05+.08*u,(560,870),(540,1040),0,shake(t+2,1.1),238)
def Z3(j,t):
    # 패드 화면 속으로 빨려 들어간다
    s=int(clip(round(sm(0,17,j)*14),0,14)); im=scene('l3',s,[(play('pad',14+j),1.05)]); q=quad('l3',s,0); c=q.mean(0); v=(q[1]-q[0])+(q[2]-q[3]); an=np.degrees(np.arctan2(v[1],v[0])); u=clip((j-15)/9); e=u**2.2
    z=(1.04+.05*j/24)*(4.1/1.09)**e; k=e**.55; return look(im,z,(545+(c[0]-545)*k,980+(c[1]-980)*k),(540,980-20*k),an*k,shake(t+4,1.1*(1-k)))
def zoomin(im,z,cx=540,cy=960,ang=0):
    if abs(z-1)<.002 and not ang: return im
    M=cv2.getRotationMatrix2D((cx,cy),ang,z); return cv2.warpAffine(im,M,(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def blur(im,z,n=5):
    # 화면 가운데로 번지는 빠른 줌
    a=np.zeros((H,W,3),np.float32)
    for k in range(n): a+=zoomin(im,1+(z-1)*k/(n-1))
    return (a/n).astype(np.uint8)
def punch(im,i,at,k=.07,cy=900): # 박자에 맞춰 톡 당겼다 놓는다
    d=i-at; return zoomin(im,1+k*np.exp(-d/2.6),540,cy) if 0<=d<12 else im
def whip(im,i,at,dx=1):
    # 맵이 바뀔 때 옆으로 휙(앞 4장)
    d=i-at
    if d>=4: return im
    e=(1-(d+.6)/4.6)**2.2*dx*640; n=15; a=np.zeros((H,W,3),np.float32)
    for k in range(n): M=np.float32([[1.06,0,e*(1-.42*k/n)-32],[0,1.06,-58]]); a+=cv2.warpAffine(im,M,(W,H),borderMode=cv2.BORDER_REFLECT)
    return (a/n).astype(np.uint8)
def flash(im,d,k=.8,n=5): return im if d>=n or d<0 else cv2.addWeighted(im,1-k*(1-d/n)**1.6,np.full_like(im,255),k*(1-d/n)**1.6,0)
@functools.lru_cache(2)
def longmap(): return cv2.imread(FL+'mfull.png')
def dot(im,x,y,i,at):
    # 손가락으로 누른 자리
    d=i-at
    if d<-9 or d>8: return im
    u=clip((d+9)/8); z=1.25-.45*sm(0,1,u) if d<=0 else .8+.09*d; return put(im,'dot',x+(1-sm(0,1,u))*150,y+(1-sm(0,1,u))*210,z,clip((d+9)/3) if d<=0 else 1-d/8.)
def press(im,box,i,at):
    d=i-at
    if abs(d)>2: return im
    x,y,w,h=[int(v) for v in box]; x0,y0,x1,y1=max(0,x),max(0,y),min(W,x+w),min(H,y+h); c=im[y0:y1,x0:x1]; s=cv2.resize(c,None,fx=.95,fy=.95); o=im.copy(); hh,ww=s.shape[:2]; oy,ox=y0+(y1-y0-hh)//2,x0+(x1-x0-ww)//2; o[oy:oy+hh,ox:ox+ww]=s; return o
def quiz(i):
    j=i-T['quiz']; U=lambda p:jpg(FL+p+'.png')
    if j<7: im=U('q1')
    elif j<13: # 손가락으로 쓱 내린다
        A=U('q1'); V=np.vstack([A[:1630],U('q2')[1630-827:1630]]); a=np.zeros((1630,W,3),np.float32)
        for k in range(6): d=int(827*(1-(1-clip((j-7+k/6*.8)/6))**2)); a+=V[d:d+1630]
        im=A.copy(); im[:1630]=a/6
    else: im=U('q2') if j<20 else U('q3')
    return dot(im,91*2.5,446*2.5,j,20)
def maps(i):
    j=i-T['map']; L=longmap(); y1=min(L.shape[0]-H,3037*2.5)
    if j<16:
        u=clip(j/14); e=1-(1-u)**2.4; n=7; a=np.zeros((H,W,3),np.float32)
        for k in range(n): uu=clip((j+k/n*.9)/14); yy=int(y1*(1-(1-uu)**2.4)); a+=L[yy:yy+H]
        return (a/n).astype(np.uint8)
    im=jpg(FL+('m0' if j<22 else 'm1')+'.png'); im=dot(im,216*2.5,400*2.5,j,22) if j<27 else dot(im,318*2.5+40,729*2.5+20,j,34); return im
def L5(i,t):
    j=i-T['qr']; s=int(clip(round(sm(2,30,j)*12),0,12)); wall=jpg(FL+'w%d.jpg'%(j%10 if j%20<10 else 9-j%10)); base=scene('l5',s,[(wall,1.03)]+[(np.full((90,130,3),200,np.uint8),1)]*7); sh=[(wall,1.03)]; c=quad('l5',s,0).mean(0)
    for n in range(1,8):
        # 아이들 패드에는 카메라로 본 벽이 비친다. 잡히면 노란 테두리와 주소가 뜬다
        r=np.random.default_rng(n); w=430+r.integers(-20,40); h=int(w/1.45); cx=c[0]-95+r.integers(-25,25)+6*np.sin(t*4+n); cy=c[1]+r.integers(-12,16)+5*np.sin(t*5+n*2); x0,y0=int(clip(cx-w/2,0,W-w)),int(max(0,cy-h/2)); v=cv2.resize(base[y0:y0+h,x0:x0+w],(870,600),interpolation=cv2.INTER_CUBIC); v=cv2.convertScaleAbs(v,alpha=.98,beta=4); k=870/w; qx,qy=(c[0]-157-x0)*k,(c[1]-51-y0)*k;
        if j>8+n*2:
            r_=68*k*.9; col=(40,205,255);
            for sx in(-1,1):
                for sy in(-1,1): p=(int(qx+sx*r_*.75),int(qy+sy*r_*.75)); cv2.line(v,p,(int(p[0]-sx*46),p[1]),col,11,cv2.LINE_AA); cv2.line(v,p,(p[0],int(p[1]-sy*46)),col,11,cv2.LINE_AA)
            cv2.rectangle(v,(225,505),(645,570),(255,255,255),-1); cv2.putText(v,'pullang.chaessam.com',(246,549),cv2.FONT_HERSHEY_SIMPLEX,1.08,(40,40,40),3,cv2.LINE_AA)
        sh.append((v,1.0))
    return look(scene('l5',s,sh),1.05+.07*j/48,(560,830),(540,860),0,shake(t+6,1))
ME=np.zeros((H,W),np.float32); ME[1165:,512:705]=1; ME[1260:,700:]=1; ME=cv2.GaussianBlur(ME,(0,0),4)[:,::-1,None]
AW=(np.clip((X-500)/34,0,1)*np.clip((708-X)/34,0,1)*np.clip((1660-Y)/250,0,1)).astype(np.float32) # 팔이 있는 곳
def arm(k,s,dy): im=photo(k,s); return im if abs(dy)<.3 else cv2.remap(im,X.astype(np.float32),(Y-dy*AW).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def hand(q,bob=0): # 0 패드 → 6 귀 옆 → 12 번쩍. 귀 옆부터는 팔만 밀어 올려 손가락이 흐려지지 않게 한다
    if q<6: return photo('l1u1',int(round(q)))
    u=(q-6)/6; return arm('l1u1',6,-132*u) if u<.45 else arm('l1u2',6,132*(1-u)-bob)
def E(i,t):
    # 다들 계속 놀고, 앞줄 왼쪽 친구만 고개도 안 들고 손가락을 번쩍 든다
    j=i-T['end']; n=T['fin']-T['end']; hold=(16,n-14); L=hold[1]-hold[0]; c=max(1,round(L/34))
    def boy(x):
        if x<8: return photo('l1u1',0)
        return hand(12*ez(7,17,x)-12*ez(n-13,n-2,x),7*abs(np.sin((x-18)*np.pi/17)) if 18<x<n-14 else 0)
    def f(x):
        if x<8: return turn(10*(1-ez(0,8,x)))
        o=turn(9*(1-np.cos(2*np.pi*c*clip((x-hold[0])/L)))/2) if hold[0]<=x<=hold[1] else turn(0); return np.clip(o*(1-ME)+boy(x)[:,::-1]*ME,0,255).astype(np.uint8)
    u=j/n; return look(two(f,j),1.18-.08*sm(0,1,u),(520,1010),(540,920),0,shake(.7+(j-n)/30,1))
def frame(i):
    t=i/30
    if i<T['L2']: im=ai(film(L1(i,t),i)); return put(im,'a1',540,470) if i<2 else pop(im,'a1',i,-9,T['L2'],540,470,out=0)
    if i<T['L3']: im=ai(film(L2(i,t),i)); return pop(im,'a2',i,T['L2'],T['L3'],540,334,out=0)
    if i<T['ask']:
        j=i-T['L3']; n=1 if j<16 else 4; im=(sum(Z3(j+.7*k/n,t+.7*k/n/30).astype(np.float32) for k in range(n))/n).astype(np.uint8); im=film(im,i) if j<20 else im
        if j<18: im=ai(im)
        im=pop(im,'a3',i,T['L3'],T['L3']+17,540,430); return flash(im,1.2-(j-22),.55,2) if j>=22 else im
    if i<T['yes']:
        j=i-T['ask']; im=play('ask',3+j); im=blur(im,1+.55*(1-(j+.5)/6)**2,7) if j<5 else im; im=flash(im,j,.5,4); im=punch(im,i,T['ask']+18,.03,520); return pop(im,'d1',i,T['ask']+2,T['yes'],540,1010,.98)
    if i<T['race']: j=i-T['yes']; return punch(play('yes',4+j),i,T['yes'],.09,960)
    if i<T['octo']:
        j=i-T['race']; im=play('race71',4+j); im=punch(im,i,T['race'],.16,1150); im=blur(im,1.10,5) if j<3 else im; im=punch(im,i,T['race']+37,.09,1150); im=pop(im,'e1',i,T['race']+2,T['race']+34,590,640); return pop(im,'e2',i,T['race']+38,T['octo'],590,640)
    for k,src,o,c,dx in(('octo','octo',1,'f1',1),('snow','snow',11,'f2',-1),('gulp','gulp2',10,'f3',1),('moon',MOON,4,'f4',-1)):
        a=T[k]
        if a<=i<a+36: j=i-a; im=whip(punch(play(src,o+j),i,a+4,.05),i,a,dx); return pop(im,c,i,a+1,a+36,540,560,.96,out=2)
    if i<T['map']: im=quiz(i); im=punch(im,i,T['quiz'],.05); return pop(im,'g1',i,T['quiz']+1,T['map'],540,1400)
    if i<T['qr']: return pop(maps(i),'g2',i,T['map']+1,T['qr'],540,1195)
    if i<T['goal']:
        im=ai(film(L5(i,t),i)); im=pop(im,'g3',i,T['qr']+1,T['goal'],540,1395); return pop(im,'g4',i,T['qr']+15,T['goal'],540,1520)
    if i<T['end']:
        j=i-T['goal']; im=play(GOAL,14+j); im=punch(im,i,T['goal'],.08); im=flash(im,j-31,.55,5) if j>=31 else im; im=pop(im,'h1',i,T['goal']+1,T['goal']+23,540,640); return pop(im,'h2',i,T['goal']+24,T['end'],540,640,.93)
    im=ai(film(E(i,t),i)); im=pop(im,'i1',i,T['end']+15,T['fin']-13,520,1010); im=pop(im,'i2',i,T['end']+36,T['fin']-7,540,318,1.0); return pop(im,'i3',i,T['end']+42,T['fin']-7,540,650,.98)
GOAL='goal2' if len(glob.glob(PL+'goal2/*.jpg'))>61 else 'goal'
MOON='moon11' if len(glob.glob(PL+'moon11/*.jpg'))>51 else 'moon10'
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2]); s=int(sys.argv[3]) if len(sys.argv)>3 else 1
    for i in range(a,b,s): cv2.imwrite(f'{OUT}/{i:05d}.jpg',frame(i),[1,94])
