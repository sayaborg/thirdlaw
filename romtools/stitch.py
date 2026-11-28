import sys; from emu import *; from bg import *
e=Emu('v'); e.load(open('st_v2.bin','rb').read()); mem=e.data.memory
WW,WH=8192,1100; world=np.zeros((WH,WW,4),np.uint8); lastcap=None; log=[]; par=[]
def cap():
    st=e.save(); img,pri,r,mode,cg=bgmap(st,0,4); h,v=r['h'],r['v']
    H,W=img.shape[:2]
    ys=(np.arange(224)+v)%H; xs=(np.arange(256)+h)%W
    win=img[np.ix_(ys,xs)]
    if h+256<=WW and v+224<=WH:
        dst=world[v:v+224,h:h+256]; m=win[...,3]>0; dst[m]=win[m]
    R,_=regs(blocks(st)['PPU']); par.append((h,v,R[1]['h'],R[1]['v']))
    return h,v
sc0=e.ram()[0x7e0000][0x19d0]; f=0; stuck=0; lasth=-1
while f<int(sys.argv[1]):
    mem.assign(0x7e14f0,'|u1',159); mem.assign(0x7e1954,'|u1',159)
    keys=['RIGHT','A'] if (f//8)%6 else ['RIGHT','Y']
    if f%40<3: keys=['B']
    e.step(keys); f+=1
    r=e.ram()[0x7e0000]; h=r[0x1bc]|(r[0x1bd]<<8); v=r[0x1be]|(r[0x1bf]<<8)
    if r[0x19d0]!=sc0: print('scene changed at',f,r[0x19d0]); break
    if lastcap is None or abs(h-lastcap[0])>=48 or abs(v-lastcap[1])>=32:
        lastcap=cap(); 
    if f%600==0: log.append((f,h,v)); print(f,h,v,flush=True)
ys,xs=np.where(world[...,3]>0); print('extent x',xs.min(),xs.max(),'y',ys.min(),ys.max())
Image.fromarray(world[ys.min():ys.max()+1,xs.min():xs.max()+1]).save('stage1a_bg1.png')
import json; json.dump(dict(x0=int(xs.min()),y0=int(ys.min()),par=par),open('stage1a.json','w'))
open('st_v_end_a.bin','wb').write(e.save()); e.shot('stage1a_last.png')
