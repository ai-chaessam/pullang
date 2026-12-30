# 두 사진 사이를 채운다: rife.py a.png b.png 나올폴더 장수 [너비]
import sys
import cv2,numpy as np,onnxruntime as ort,os,time
so=ort.SessionOptions(); so.intra_op_num_threads=int(os.environ.get('TH','2')); so.log_severity_level=3
ss=ort.InferenceSession(os.environ['RIFE'],so,providers=['CPUExecutionProvider'])
def mid(a,b,t):
    h,w=a.shape[:2]; H,W=-(-h//64)*64,-(-w//64)*64
    f=lambda i:np.pad(i[...,::-1].astype(np.float32)/255,((0,H-h),(0,W-w),(0,0)),'edge').transpose(2,0,1)
    x=np.concatenate([f(a),f(b),np.full((1,H,W),t,np.float32)])[None]
    y=ss.run(None,{'input':x})[0][0].transpose(1,2,0)[:h,:w,::-1]; return np.clip(y*255,0,255).astype(np.uint8)
if __name__=='__main__':
    a,b,o,n=cv2.imread(sys.argv[1]),cv2.imread(sys.argv[2]),sys.argv[3],int(sys.argv[4]); os.makedirs(o,exist_ok=True)
    if len(sys.argv)>5: w=int(sys.argv[5]); a,b=[cv2.resize(i,(w,w*16//9),interpolation=cv2.INTER_AREA) for i in(a,b)]
    t=time.time()
    for i in range(n): cv2.imwrite(f'{o}/{i:03d}.png',mid(a,b,i/n) if i else a)
    print(a.shape,(time.time()-t)/n)
