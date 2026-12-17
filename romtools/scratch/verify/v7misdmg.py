# 場面 7 のミサイル（$82:B8B4/B8C6）が自機に当たったときの傷（検証 109）。無敵にせず走らせ、自機の耐久（$14D4）の減りと、同じ f に消えたミサイルの耐久を並べる
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); out=[]
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); r=e.ram()[0x7e0000]; hp=rd(r,0x14D4)
    prev={b:(rd(r,b+0x0A),s16(rd(r,b+0x22)),s16(rd(r,b+0x26))) for b in range(0x600,0x1A00,2) if rd(r,b) in (0xB8B4,0xB8C6) and rd(r,b+2)==0x8283}
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',200); e.data.memory.assign(0x7E14D5,'|u1',0); hp=200
        e.step([]); r=e.ram()[0x7e0000]; nhp=rd(r,0x14D4)
        cur={b:(rd(r,b+0x0A),s16(rd(r,b+0x22)),s16(rd(r,b+0x26))) for b in range(0x600,0x1A00,2) if rd(r,b) in (0xB8B4,0xB8C6) and rd(r,b+2)==0x8283}
        gone=[(hex(b),v) for b,v in prev.items() if b not in cur]
        if nhp!=hp or gone: out.append((st[3:-4],f,'hp drop',hp-nhp,'gone',gone,'player',s16(rd(r,0x14EC)),s16(rd(r,0x14F0))))
        prev=cur
for o in out[:20]: print(o)
