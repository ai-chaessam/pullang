# 첫 교실(l1) 그림들의 벽과 자리를 맞춘다: ph/이름/이름.png → al.png (벽과 천장은 첫 그림 그대로)
import cv2,numpy as np
P='ph/'; A=cv2.imread(P+'l1/l1.png'); g=lambda i:cv2.GaussianBlur(cv2.cvtColor(i,cv2.COLOR_BGR2GRAY),(5,5),0); m=np.zeros((1920,1080),np.uint8); m[60:710]=255; m[950:1200,480:590]=255
for k in ('b','c','m','u','b1','b2','c1','c2'):
    B=cv2.imread(f'{P}l1{k}/l1{k}.png'); W=np.eye(2,3,dtype=np.float32); c,W=cv2.findTransformECC(g(A),g(B),W,cv2.MOTION_AFFINE,(3,200,1e-6),m,5); C=cv2.warpAffine(B,W,(1080,1920),flags=cv2.INTER_LANCZOS4|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    q=(A[60:700].reshape(-1,3).mean(0)/C[60:700].reshape(-1,3).mean(0)); C=np.clip(C*q,0,255).astype(np.uint8)
    # 벽과 천장은 첫 사진 그대로 두고 아이들만 바꾼다
    w=np.zeros((1920,1080),np.float32); w[:690]=1; w=cv2.GaussianBlur(w,(0,0),14)[...,None]
    d=np.abs(cv2.GaussianBlur(A,(0,0),5).astype(float)-cv2.GaussianBlur(C,(0,0),5)).sum(2); 
    if k in 'mu': s=(d>40).astype(np.uint8); s[:, :500]=0; s[:1120]=0; s=cv2.dilate(cv2.morphologyEx(s,cv2.MORPH_OPEN,np.ones((9,9),np.uint8)),np.ones((45,45),np.uint8)); w=1-cv2.GaussianBlur(s.astype(np.float32),(0,0),9)[...,None]
    C=(A*w+C*(1-w)).astype(np.uint8); cv2.imwrite(f'{P}l1{k}/al.png',C); print(k,round(c,4),np.round(W,3).tolist(),np.round(q,3))
