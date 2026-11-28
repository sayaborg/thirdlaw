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
        if p[1]>60000 or p[0]>60000: return first,None,ok
        if still>=12 and f>14: return first,p,ok
    return first,None,ok
for c in range(c0,c1):
    x=c*16+8; y0=20; ch=[]
    for k in range(70):
        if y0>960: break
        first,p,ok=drop(x,y0)
        if p is None or not ok: ch.append((y0,first[1],None,int(ok))); y0+=16; continue
        ch.append((y0,first[1],p[1],1))
        y0 = p[1]+10 if p[1]>first[1]+3 else max(y0,first[1])+16
    out[c]=ch
json.dump(out,open(f'd2_{c0}_{c1}.json','w'))
