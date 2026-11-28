import sys, json, numpy as np
from emu import *
e=Emu('v'); mem=e.data.memory
def rd16(r,a): return r[a]|(r[a+1]<<8)
def w16(a,v): mem.assign(0x7e0000+a,'<u2',int(v)&0xffff)
def R(): return e.ram()[0x7e0000]
def foot(r=None):
    r=r or R(); return (rd16(r,0x1bc)+rd16(r,0x14ec))&0xffff, (rd16(r,0x1be)+rd16(r,0x14f0)+22)&0xffff   # 自機の本当の位置は $14EC/$14F0（$1952/$1954 は敵がいると別の物を指す）
def live(r=None):
    r=r or R(); return r[0x3ce]==64
def mkbase():
    e.load(open('st_v_end_c.bin','rb').read()); e.run(180)
    return e.save()
st=mkbase()
def setup(x,y):
    e.load(st); e.run(2); cx=x-80; cy=max(0,y-166); sy=y-22-cy
    for a in (0x1bc,0x1c0,0x19cc): w16(a,cx)
    for a in (0x1be,0x1c2,0x19ce): w16(a,cy)
    w16(0x1954,sy); w16(0x14f0,sy); w16(0x1952,80); w16(0x14ec,80)
def run(n,keys=()):
    """n フレーム進め、足の y の列と、最後まで会話などで止まらなかったかを返す"""
    ys=[]; ok=True
    for f in range(n):
        e.step(list(keys)); r=R(); ys.append(foot(r)[1]); ok=ok and live(r)
    return ys,ok
if __name__=='__main__':
    r=R(); print('base foot',foot(r),'live',live(r), '3ce',r[0x3ce],'40a',r[0x40a])
    p0=foot(); ys,ok=run(40,['RIGHT']); print('walk right 40f: x',p0[0],'->',foot()[0],ok)
    for x,y in [(1348,150),(1620,300),(1620,200),(1500,560),(3000,560),(4500,560),(700,560),(5200,560)]:
        setup(x,y); ys,ok=run(200); print((x,y),'->',foot(),'live',ok, 'first',ys[:3])
