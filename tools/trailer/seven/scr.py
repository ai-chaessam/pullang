# 초록 화면마다 네 귀를 찾는다(가려진 쪽은 태블릿 비율로 늘린다)
import cv2,numpy as np,json,sys
def green(im):
    f=im.astype(np.float32); b,g,r=f[...,0],f[...,1],f[...,2]; return np.clip((g-np.maximum(b,r)-25)/70,0,1)
def quads(p,ar,full):
    im=cv2.imread(p); m=(green(im)>.9).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); out=[]
    for c in cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c)<1500: continue
        h=cv2.convexHull(c); q=None
        for e in (.015,.02,.03,.04):
            a=cv2.approxPolyDP(h,e*cv2.arcLength(h,True),True).reshape(-1,2).astype(np.float32)
            if len(a)==4: q=a; break
        fill=cv2.contourArea(c)/max(1,cv2.contourArea(h))
        rect=cv2.boxPoints(cv2.minAreaRect(c)).astype(np.float32)
        if q is None or cv2.contourArea(q)<.9*cv2.contourArea(h): q=rect
        s=q.sum(1); d=q[:,0]-q[:,1]; o=q[[s.argmin(),d.argmax(),s.argmax(),d.argmin()]]
        if len({tuple(x) for x in o.tolist()})<4: # 많이 기울었을 때
            cx=q.mean(0); t=np.arctan2(q[:,1]-cx[1],q[:,0]-cx[0]); o=q[np.argsort(t)]; k=np.argmin(o.sum(1)); o=np.roll(o,-k,0)
        w=(np.linalg.norm(o[1]-o[0])+np.linalg.norm(o[2]-o[3]))/2; hh=(np.linalg.norm(o[3]-o[0])+np.linalg.norm(o[2]-o[1]))/2; big=w*hh>90000 and not full
        if not big and w/hh<ar*.94 and not full:
            k=ar*hh/w-1; 
            if o[:,0].mean()<540: o[0]-=(o[1]-o[0])*k; o[3]-=(o[2]-o[3])*k
            else: o[1]+=(o[1]-o[0])*k; o[2]+=(o[2]-o[3])*k
        out.append([np.round(o,1).tolist(),round(float(w/hh),2),round(fill,2)])
    return sorted(out,key=lambda x:np.mean(x[0],0)[1])
if __name__=='__main__':
    R={}
    for a,b,full in (('l2','l2b',0),('l3','l3b',1),('l5','l5b',0)):
        A,B=quads(f'ph/{a}.webp',1.40,full),quads(f'ph/{b}.webp',1.40,full); print(a,len(A),len(B))
        L=[]
        for q,ar,f in A:
            c=np.mean(q,0); j=min(range(len(B)),key=lambda i:np.linalg.norm(np.mean(B[i][0],0)-c)); L.append([q,B[j][0]]); print(' ',np.round(c).tolist(),ar,f,'→',np.round(np.mean(B[j][0],0)).tolist(),B[j][1],B[j][2])
        R[a]=L
        im=cv2.imread(f'ph/{a}.webp'); im2=cv2.imread(f'ph/{b}.webp')
        for q,r in L: cv2.polylines(im,[np.int32(q)],True,(0,0,255),4); cv2.polylines(im2,[np.int32(r)],True,(0,0,255),4)
        cv2.imwrite(f't_{a}.jpg',cv2.resize(np.hstack([im,im2]),None,fx=.42,fy=.42))
    # 앞줄 두 패드는 머리카락과 손에 많이 가려서 손으로 짚은 자리를 쓴다
    R['l2'][5]=[[[261,1124],[527,1131],[525,1307],[238,1305]],[[326,1097],[572,1173],[515,1347],[280,1274]]]
    R['l2'][6]=[[[647,1127],[913,1127],[921,1308],[655,1308]],[[674,1108],[925,1177],[892,1348],[641,1279]]]
    json.dump(R,open('scr.json','w'))
