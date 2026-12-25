# 릴스 첫 2초: 실사 느낌 교실 사진(초록 화면)에 우리 게임을 넣고, 손에 든 카메라처럼 움직인다.
# python live.py <사진 폴더(b.jpg 책상, c.jpg 교실 TV, d.jpg 두 손)> → out/live/0000~0064.jpg
import cv2,numpy as np,sys,os
P=sys.argv[1]; H,W=1920,1080; os.makedirs('out/live',exist_ok=True)
Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def load(n,warm=0):
    im=cv2.imread(f'{P}/{n}.jpg').astype(np.float32); b,g,r=im[...,0],im[...,1],im[...,2]
    a=np.clip((g-np.maximum(b,r)-25)/70,0,1); m=(a>.9).astype(np.uint8)
    # 화면 둘레의 초록만 지운다(다른 초록 물건은 그대로)
    c=max(cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea); h=cv2.convexHull(c)
    q=cv2.approxPolyDP(h,.02*cv2.arcLength(h,True),True).reshape(-1,2).astype(np.float32); assert len(q)==4,(n,q)
    near=np.zeros((H,W),np.uint8); cv2.fillConvexPoly(near,h,1); near=cv2.dilate(near,np.ones((13,13),np.uint8)); a=a*near
    im[...,1]=np.where(near>0,np.minimum(g,np.maximum(b,r)+4),g)
    if warm: im*=np.array([1-.10*warm,1.0,1+.07*warm],np.float32); im=(im-118)*1.10+124
    s=q.sum(1); d=q[:,0]-q[:,1]; o=q[[s.argmin(),d.argmax(),s.argmax(),d.argmin()]]; o=o+(o-o.mean(0))*.012
    return np.clip(im,0,255),a[...,None],o
def screen(ph,sc,gain=1.04):
    im,a,q=ph; h,w=sc.shape[:2]; M=cv2.getPerspectiveTransform(np.float32([[0,0],[w,0],[w,h],[0,h]]),q)
    s=cv2.warpPerspective(sc.astype(np.float32),M,(W,H),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)*gain+5
    return im*(1-a)+np.clip(s,0,255)*a
def fit(im,ar):
    h,w=im.shape[:2]; n=int(h*ar); 
    if n<=w: x=(w-n)//2; return im[:,x:x+n]
    n=int(w/ar); y=(h-n)//2; return im[y:y+n]
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def shake(t,k=1): return np.array([9*np.sin(t*7.1+1)+5*np.sin(t*13.7),8*np.sin(t*8.9)+5*np.sin(t*15.1+2)])*k,.45*np.sin(t*5.3+.6)*k
def cam(z,c,t,k=1,to=None):
    # 화면 점 → 사진 점. z 배로 당기고 c 를 to(화면 자리)에 둔다
    (dx,dy),r=shake(t,k); r=np.deg2rad(r); x=(X-(to or c)[0]-dx)/z; y=(Y-(to or c)[1]-dy)/z
    return x*np.cos(r)-y*np.sin(r)+c[0],x*np.sin(r)+y*np.cos(r)+c[1]
def look(im,x,y): return cv2.remap(im.astype(np.float32),x.astype(np.float32),y.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
def hop(x,y,t,cols,top,full,amp,f):
    # 아이마다 다른 때에 콩콩 뛴다. 벽은 그대로 두고 아래만 밀어 올린다
    w=[np.exp(-((x-c)/70)**2) for c in cols]; s=sum(w)+1e-4; d=sum(k*np.abs(np.sin(np.pi*(t*f+p))) for k,p in zip(w,(0,.33,.12,.55,.25,.7)))/s
    e=sum(k*np.sin(2*np.pi*(t*f*1.0+p)) for k,p in zip(w,(.1,.5,.8,.3,.65,.2)))/s
    m=sm(top,full,y); arm=m*(1-sm(full+60,full+330,y)); return x+arm*e*13,y+m*d*amp-m*amp*.35
b,c,d=load('b'),load('c',1),load('d'); C=(612,512)
R=lambda p:cv2.imread(p)
def card(n): im=R(f'out/fin_c/{n:05d}.jpg'); return im[282:282+735]
def frame(i,t):
    if i<26:
        ph=screen(c,fit(R(f'out/w/k3/{min(25,i):04d}.jpg'),1.63)); x,y=cam(1.10+.10*(t/.87),(560,900),t+2,1.5); x,y=hop(x,y,t,(80,250,430,625,820,1010),715,900,44,2.31); return look(ph,x,y)
    if i<39:
        u=t-26/30; ph=screen(d,fit(R(f'out/w/x2/{6+int((i-26)*1.5):04d}.jpg'),1.48)); x,y=cam(1.12+.16*u,(545,1000),t,1.6)
        o=(545,1015); a=np.deg2rad(6.5*np.sin(u*2*np.pi*1.9+.3)); w=sm(690,790,y)*(1-.75*sm(1330,1900,y)); s,k=np.sin(a*w),np.cos(a*w); dx,dy=x-o[0],y-o[1]; sx,sy=dx*k-dy*s+o[0],dx*s+dy*k+o[1]
        far=1-sm(640,740,y); sy=sy+far*sm(180,330,y)*20*np.abs(np.sin(np.pi*(u*2.4+np.floor(x/260)*0+.2+x/900))); return look(ph,sx,sy)
    if i<52:
        u=t-39/30; ph=screen(b,card(TAPQ if i<44 else TAPA)); x,y=cam(1.10+.22*u,(610,950),t,1.5); tap=np.exp(-((u-.17)/.07)**2); w=np.exp(-(((x-850)/230)**2+((y-640)/250)**2)); return look(ph,x-w*16*(1-tap)*1.2,y+w*34*(1-tap))
    u=np.clip((t-52/30)/(12.4/30),0,1); e=u**1.7; ph=screen(c,fit(R(f'out/w/x1/{max(0,i-55):04d}.jpg'),1.63)); z=1.35*(5.7/1.35)**e; k=e**.5
    x,y=cam(z,C,t,1.2,(612+(540-612)*k,560+(960-560)*k)); 
    if u<.8: x,y=hop(x,y,t,(80,250,430,625,820,1010),715,900,44,2.31)
    return look(ph,x,y)
TAPQ,TAPA=int(sys.argv[2]),int(sys.argv[3]); rng=np.random.default_rng(3)
vg=1-.20*np.clip(np.hypot((X-540)/900,(Y-960)/1500),0,1)[...,None]**2
L=[int(v) for v in sys.argv[4].split(',')] if len(sys.argv)>4 else range(65)
for i in L:
    n=5 if i>=54 else 3; f=sum(frame(i,(i+.55*j/n)/30) for j in range(n))/n
    if i>=62: k=(i-61)/3.6; f=f*(1-k)+R(f'out/v/x1/{i-54:04d}.jpg')*k
    f=f*vg+cv2.resize(rng.normal(0,3.2,(H//2,W//2,1)).astype(np.float32),(W,H))[...,None]
    if i in(26,39,52): f=f*.86+36
    cv2.imwrite(f'out/live/{i:04d}.jpg',np.clip(f,0,255).astype(np.uint8),[1,94])
