# Turns the arm cut-out into a flat illustration in the same palette as the drawn man.
import numpy as np
from PIL import Image
from scipy import ndimage as nd
K=2;im=Image.open('assets/arm_cut.png').convert('RGBA');im=im.resize((im.width*K,im.height*K),Image.LANCZOS)
a=np.asarray(im).astype(float);al=a[...,3]/255;L=(a[...,:3]@[.3,.59,.11])
def nb(x,s): return nd.gaussian_filter(x*al,s)/np.maximum(nd.gaussian_filter(al,s),1e-3)
col=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)
st=lambda e,w,x:np.clip((x-e)/w+.5,0,1)[...,None]
yy,xx=np.mgrid[0:L.shape[0],0:L.shape[1]]
sat=a[...,0]-a[...,2];sl=nd.gaussian_filter(((nb(sat,6)<62)&(xx>1130*K)).astype(float),5);sl=np.clip((sl-.5)*6+.5,0,1)[...,None]
m=nd.median_filter(L,9)
def ab(x,sg): return nd.gaussian_filter(x*al,sg)/np.maximum(nd.gaussian_filter(al,sg),1e-3)
w=np.clip((xx/K-520)/110,0,1);s=ab(m,15)*(1-w)+ab(m,(17,130))*w;sk=al*(1-sl[...,0])>.9;q=np.percentile(s[sk],[16,46,86]);print(q)
o=np.broadcast_to(col('#9C5232'),a.shape[:2]+(3,)).copy()
for e,c in zip(q,('#B96A41','#CB7D50','#DB9264')): k=st(e,2.2,s);o=o*(1-k)+col(c)*k
f=nb(L,1.6);bh=nb(L,9)-f;bh=nd.gaussian_filter(bh,2.4);ln=(st(7.5,3.5,bh)[...,0]*(xx<1130*K)*nd.binary_erosion(al>.5,iterations=5))[...,None]
lab,n=nd.label(ln[...,0]>.4);sz=nd.sum(np.ones_like(lab),lab,range(n+1));big=nd.gaussian_filter((sz[lab]>420).astype(float)*(lab>0),1.2)[...,None]
o=o*(1-.8*ln*np.clip(big*1.6,0,1))+col('#7E3B22')*.8*ln*np.clip(big*1.6,0,1)
sh=nb(L,14);cl=col('#FFF8EC')*st(np.percentile(sh[sl[...,0]>.9],35),6,sh)+col('#DCC8AC')*(1-st(np.percentile(sh[sl[...,0]>.9],35),6,sh))
o=o*(1-sl)+cl*sl
A=np.clip((nd.gaussian_filter(al,2.2)-.55)*5+.5,0,1)
Image.fromarray(np.dstack([o,A*255]).clip(0,255).astype('uint8'),'RGBA').save('assets/arm_draw.png')
