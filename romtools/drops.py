import json, sys, probe2
from probe2 import *
probe2.st=open('st_live_5000.bin','rb').read()
c0,c1=int(sys.argv[1]),int(sys.argv[2]); out={}
def drop(x,y0,maxf=400):
    probe2.setup(x,y0); last=None; still=0; first=None; ok=True
    for f in range(maxf):
        e.step([]); r=R(); p=foot(r); ok=ok and live(r)
        if first is None: first=p
        still = still+1 if (last is not None and p[1]==last[1]) else 0
        last=p
        if still>=20 and f>24: return first,p,ok
    return first,None,ok
for c in range(c0,c1):
    x=c*16+8; y0=24; ch=[]
    for k in range(10):
        first,p,ok=drop(x,y0); ch.append((y0,first,p,ok))
        if p is None or not ok or p[1]>=940: break
        y0=p[1]+24
    out[c]=ch
json.dump(out,open(f'drops_{c0}_{c1}.json','w'))
