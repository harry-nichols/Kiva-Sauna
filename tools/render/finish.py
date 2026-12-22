"""Light camera finish for a render: soft glow round the lamps, slight vignette, fine grain.  python finish.py in.png out.jpg"""
import sys,numpy as np
from PIL import Image,ImageFilter,ImageChops
i=Image.open(sys.argv[1]).convert('RGB');w,h=i.size
s=i.resize((w//4,h//4)).point(lambda v:max(0,v-205)*3);g=s.filter(ImageFilter.GaussianBlur(9)).resize((w,h),Image.BICUBIC).point(lambda v:int(v*.30))
i=ImageChops.screen(i,g)
y,x=np.mgrid[-1:1:90j,-1:1:160j];v=Image.fromarray(((1-.13*np.clip((x*x+y*y)-.45,0,2))*255).clip(0,255).astype('u1')).resize((w,h),Image.BICUBIC)
i=ImageChops.multiply(i,Image.merge('RGB',(v,)*3))
n=Image.fromarray(np.random.default_rng(1).normal(128,3.2,(h,w)).astype('u1'));i=ImageChops.add(i,Image.merge('RGB',(n,)*3),1,-128)
i.save(sys.argv[2],quality=93)
