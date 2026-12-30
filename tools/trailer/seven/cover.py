import mix,cv2,numpy as np
im=mix.film(mix.look(mix.photo('l1u2',6),1.16,(560,1010),(530,1130),0,((0,0),0),330),1).astype(np.float32); Y=mix.Y[...,None]
im*=1-.42*np.clip((900-Y)/900,0,1)**1.2; im=np.clip(im,0,255).astype(np.uint8)
im=mix.put(im,'c1',540,430); im=mix.put(im,'c2',540,610); im=mix.put(im,'i2',300,1560,.78); cv2.imwrite('out/cover.png',im); cv2.imwrite('v21.png',cv2.resize(im,(540,960),interpolation=cv2.INTER_AREA))
