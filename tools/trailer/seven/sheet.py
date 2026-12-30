import sys,glob,cv2,numpy as np
F=[int(x) for x in sys.argv[2:]] if len(sys.argv)>2 else []
F=[f'out/f/{i:05d}.jpg' for i in F] or sorted(glob.glob('out/f/*.jpg')); n=9; w=214; h=380; R=-(-len(F)//n); m=np.zeros((R*h,n*w,3),np.uint8)
for k,f in enumerate(F): m[k//n*h:k//n*h+h,k%n*w:k%n*w+w]=cv2.resize(cv2.imread(f),(w,h),interpolation=cv2.INTER_AREA)
cv2.imwrite(sys.argv[1],m)
