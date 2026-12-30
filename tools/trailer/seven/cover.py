# 커버: 쉬는 시간인데 안 나가요
import mix,cv2,numpy as np
im=mix.film(mix.look(mix.turn(-12),1.12,(520,1010),(540,900),0,((0,0),0)),1).astype(np.float32); Y=mix.Y[...,None]
im*=1-.46*np.clip((820-Y)/700,0,1); im=np.clip(im,0,255).astype(np.uint8)
im=mix.put(im,'i2',540,330,.62); im=mix.put(im,'c1',540,490); im=mix.put(im,'c2',540,655); cv2.imwrite('out/cover.png',im); cv2.imwrite('v21.png',cv2.resize(im,(540,960),interpolation=cv2.INTER_AREA))
