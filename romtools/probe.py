import sys, json
from emu import *
e=Emu('v'); st=open('st_v2.bin','rb').read(); mem=e.data.memory
def rd16(r,a): return r[a]|(r[a+1]<<8)
def w16(a,v): mem.assign(0x7e0000+a,'<u2',int(v)&0xffff)
def foot():
    r=e.ram()[0x7e0000]; return rd16(r,0x1bc)+rd16(r,0x1952), rd16(r,0x1be)+rd16(r,0x1954)+22
def drop(x,y0,maxf=420):
    """世界座標 (x, y0) に足を置いて落とし、止まった足の高さを返す"""
    e.load(st); e.run(2)
    cx=x-80; cy=max(0,y0-166); sy=y0-22-cy
    for a in (0x1bc,0x1c0,0x19cc): w16(a,cx)
    for a in (0x1be,0x1c2,0x19ce): w16(a,cy)
    w16(0x1954,sy); w16(0x14f0,sy)
    last=None; still=0
    for f in range(maxf):
        e.step([]); p=foot()
        if last is not None and p[1]==last[1]: still+=1
        else: still=0
        last=p
        if still>=24 and f>30: return p
    return (last[0],None)
if __name__=='__main__':
    for x in [int(a) for a in sys.argv[1:]]:
        ys=[]; y0=40
        for k in range(8):
            p=drop(x,y0); ys.append((y0,p))
            if p[1] is None or p[1]>=900: break
            y0=p[1]+20
        print(x,ys,flush=True)
