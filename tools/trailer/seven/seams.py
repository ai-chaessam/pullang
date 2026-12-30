# 고친 그림들이 원래 그림과 어긋났는지 재고(ECC), 바뀐 자리만 살려 배경을 맞춘다: 벽이 출렁이지 않게
import cv2,numpy as np,sys
P='ph/'
def al(a,b,a0):
    ga,gb=[cv2.GaussianBlur(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY),(5,5),0) for i in(a,b)]; m=np.zeros(ga.shape,np.uint8); m[:{'l3':520,'l2':300}.get(a0,760)]=255
    W=np.eye(2,3,dtype=np.float32); c,W=cv2.findTransformECC(ga,gb,W,cv2.MOTION_AFFINE,(3,200,1e-6),m,5); return c,W
for a,L in (('l1',('l1m',)),('l2',('l2b',)),('l3',('l3b',))):
    A=cv2.imread(f'{P}{a}/{a}.png')
    for k in L:
        B=cv2.imread(f'{P}{k}/{k}.png'); c,W=al(A,B,a); C=cv2.warpAffine(B,W,(1080,1920),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
        # 색도 맞춘다
        t=slice(0,700); g=(A[t].reshape(-1,3).mean(0)/C[t].reshape(-1,3).mean(0)); C=np.clip(C*g,0,255).astype(np.uint8); cv2.imwrite(f'{P}{k}/al.png',C)
        print(k,round(c,4),np.round(W,4).tolist(),np.round(g,3),'벽 차이',np.abs(A[:700].astype(int)-C[:700]).mean().round(2))
