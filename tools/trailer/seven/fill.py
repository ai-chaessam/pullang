import sys,os; os.environ.setdefault('TH','1')
from rife import *
a,b,o,n=cv2.imread(sys.argv[1]),cv2.imread(sys.argv[2]),sys.argv[3],int(sys.argv[4]); os.makedirs(o,exist_ok=True)
for i in [int(x) for x in sys.argv[5].split(',')] if len(sys.argv)>5 else range(n+1):
    if not os.path.exists(f'{o}/{i:02d}.png'): cv2.imwrite(f'{o}/{i:02d}.png',a if i==0 else b if i==n else mid(a,b,i/n))
