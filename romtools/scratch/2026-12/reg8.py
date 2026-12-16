import pickle, numpy as np
from PIL import Image
fr=pickle.load(open('/tmp/st8.pkl','rb'))
ims=[f[2][:,:,:3].astype(int) for f in fr]
def fgmask(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    back=((r>g+60)&(r>b+60)) | ((r+g+b)<30)
    return ~back
pos=[(0,0)]
for k in range(1,len(ims)):
    A,B=ims[k-1],ims[k]; mA=fgmask(A); mB=fgmask(B); best=None
    for dy in range(-10,11):
        for dx in range(-10,11):
            # B の点 (y,x) は A の (y+dy, x+dx)
            ya0,ya1=max(0,dy),min(224,224+dy); xa0,xa1=max(0,dx),min(256,256+dx)
            sa=A[ya0:ya1,xa0:xa1]; sb=B[ya0-dy:ya1-dy,xa0-dx:xa1-dx]; m=mA[ya0:ya1,xa0:xa1]&mB[ya0-dy:ya1-dy,xa0-dx:xa1-dx]
            n=m.sum()
            if n<2000: continue
            d=np.abs(sa-sb).sum(-1)[m].mean()
            if best is None or d<best[0]: best=(d,dx,dy,n)
    if best is None: pos.append(pos[-1]); continue
    pos.append((pos[-1][0]+best[1],pos[-1][1]+best[2]))
    if k%10==0: print(k,best,pos[-1])
xs=[p[0] for p in pos]; ys=[p[1] for p in pos]
W=256+max(xs)-min(xs); H=224+max(ys)-min(ys); can=np.zeros((H,W,4),np.uint8)
for (x,y),a in zip(pos,ims):
    m=fgmask(a); X=x-min(xs); Y=y-min(ys)
    sub=can[Y:Y+224,X:X+256]; sub[m,:3]=a[m]; sub[m,3]=255
Image.fromarray(can).save('/tmp/shuttle_full.png'); print(can.shape)
