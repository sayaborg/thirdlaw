# 場面 5 の母艦（処理 $82:D0AE → D0B7）：E70F（表 $83:C09D）と横の速さの切り（$0130 と ＋19 を比べて ＋18 に書く）を当てる（検証 106）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
def e70f(v,p,t,tw,aw):
    if p==t and 0<=v<1: return 0.0
    if p<t: return v+(aw if v<0 else tw)/65536
    return v-(aw if v>=0 else tw)/65536
e=Emu('v'); e.load(open(D+'st_s5_play.bin','rb').read()); cnt=collections.Counter(); bad=[]; seen=None; mx=[0,0]
for f in range(4000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r0=e.ram()[0x7e0000]
    bs={b:(rd(r0,b+0x18),rd(r0,b+0x1A),v32(r0,b,0x18),v32(r0,b,0x1C),s16(rd(r0,b+0x22)),s16(rd(r0,b+0x26))) for b in range(0x600,0x1A00,2) if rd(r0,b) in (0xD0AE,0xD0B7) and rd(r0,b+2)==0x8283}
    e.step(['A'] if f%20<2 else []); r=e.ram()[0x7e0000]
    for b,(lo,hi,vx,vy,x,y) in bs.items():
        if rd(r,b)!=0xD0B7: continue
        if seen is None: seen=(f,rd(r,0x19C2),hex(b),x,y,s16(rd(r,b+0x36)),s16(rd(r,b+0x38)))
        # $82:D0BA：16 ビットの ＋19（横の速さの 8.8）が $0130 より大きければ、＋18 に $0130 を書く
        if ((lo>>8)|((hi&0xFF)<<8)) > 0x130 and ((lo>>8)|((hi&0xFF)<<8))<0x8000: lo=0x130|(lo&0)  ; vx=hi+ (0x130)/65536 if False else ((hi<<16|0x0130)-(1<<32) if (hi<<16|0x0130)>=1<<31 else (hi<<16|0x0130))/65536
        tx,ty=s16(rd(r,b+0x36)),s16(rd(r,b+0x38)); nx,ny=v32(r,b,0x18),v32(r,b,0x1C)
        px=e70f(vx,x,tx,0x900,0x2800); py=e70f(vy,y,ty,0x900,0x2800); mx=[max(mx[0],abs(nx)),max(mx[1],abs(ny))]
        ok=(abs(nx-px)<0.002,abs(ny-py)<0.002); cnt[ok]+=1
        if not all(ok) and len(bad)<6: bad.append((f,round(vx,4),x,tx,round(nx,4),round(px,4),'|',round(vy,4),y,ty,round(ny,4),round(py,4)))
print('first',seen); print(dict(cnt),'vmax',mx); [print(x) for x in bad]
