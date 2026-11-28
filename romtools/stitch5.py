from emu import *; from bg import *
e=Emu('v'); e.load(open('st_v2.bin','rb').read())
W1=np.zeros((1100,3000,4),np.uint8); W2=np.zeros((700,1024,4),np.uint8); par=[]; last=None
def paste(world,img,h,v):
    H,W=img.shape[:2]; ys=(np.arange(224)+v)%H; xs=(np.arange(256)+h)%W; win=img[np.ix_(ys,xs)]
    if v+224<=world.shape[0] and h+256<=world.shape[1]:
        dst=world[v:v+224,h:h+256]; m=win[...,3]>0; dst[m]=win[m]
def cap():
    st=e.save(); i1,_,r1,_,cg=bgmap(st,0,4); i2,_,r2,_,_=bgmap(st,1,4)
    paste(W1,i1,r1['h'],r1['v']); h2=(r2['h']-55296)%65536; paste(W2,i2,h2,r2['v']); par.append((r1['h'],r1['v'],h2,r2['v']))
# 左へ・上へも少し動いてから右へ
script=[(('LEFT',),160),(('B',),50),((),90),(('RIGHT','Y'),1700)]
k=0
for keys,n in script:
    for _ in range(n):
        kk=list(keys)
        if 'Y' in kk and (k//10)%8==0: kk.remove('Y')
        e.step(kk); k+=1
        r=e.ram()[0x7e0000]; h=r[0x1bc]|(r[0x1bd]<<8); v=r[0x1be]|(r[0x1bf]<<8)
        if last is None or abs(h-last[0])>=40 or abs(v-last[1])>=24: cap(); last=(h,v)
for nm,Wd in (('s1_bg1',W1),('s1_bg2',W2)):
    ys,xs=np.where(Wd[...,3]>0); x0,y0=int(xs.min()),int(ys.min()); crop=Wd[y0:ys.max()+1,x0:xs.max()+1]; Image.fromarray(crop).save(nm+'.png'); print(nm,'origin',x0,y0,'size',crop.shape[1],crop.shape[0])
print(par[::6])
