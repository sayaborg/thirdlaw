import probe2, numpy as np, json, sys
from probe2 import *
probe2.st=open(sys.argv[1] if len(sys.argv)>1 else 'st_live_5000.bin','rb').read()
BASE=0x14ca; SZ=0x3a; N=17
def s16(v): return v-65536 if v>=32768 else v
def objs(r):
    out=[]
    for k in range(1,N):
        a=BASE+k*SZ; h=rd16(r,a)
        if h==0: continue
        out.append(dict(slot=k,h=h,w=[rd16(r,a+2*i) for i in range(29)],x=s16(rd16(r,a+0x22)),y=s16(rd16(r,a+0x26))))
    return out
if __name__=='__main__':
    found={}
    for cx in range(960,5632-256+1,96):
        for cy in range(0,768+1,96):
            x=cx+80; y=cy+166; probe2.setup(x,y)
            for f in range(12):
                e.step([]); r=R()
                if not live(r): break
                camx,camy=rd16(r,0x1bc),rd16(r,0x1be)
                for o in objs(r):
                    wx,wy=camx+o['x'],camy+o['y']; key=(o['h'],wx//24,wy//24)
                    if key not in found: found[key]=dict(h=o['h'],x=wx,y=wy,w=o['w'],f=f)
    L=sorted(found.values(),key=lambda o:(o['x'],o['y'])); json.dump(L,open('objscan.json','w'))
    from collections import Counter
    print(len(L),'objects; handlers:',Counter(hex(o['h']) for o in L).most_common(30))
