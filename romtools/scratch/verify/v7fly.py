# 場面 7 の飛ぶ敵（ひな形 $83:A43F、処理 $82:B880、耐久 180）：横の速さと、出すミサイル（$83:A462）の数と間（検証 108）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
def v32(r,b,o): x=rd(r,b+o+2)<<16|rd(r,b+o); return (x-(1<<32) if x>=1<<31 else x)/65536
e=Emu('v'); vx=collections.Counter(); spawn=[]; known=set(); flies={}
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); known=set()
    for f in range(int(sys.argv[1])):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
        for b in range(0x600,0x1A00,2):
            if rd(r,b+2)!=0x8283: continue
            h=rd(r,b)
            if h==0xB880: vx[round(v32(r,b,0x18),2)]+=1; flies.setdefault((st,b),[f,0]); flies[(st,b)][1]=rd(r,b+0x38)
            if h==0xB8B4 and (st,b) not in known: known.add((st,b)); spawn.append((st[3:-4],f,s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),round(v32(r,b,0x18),3)))
        known={k for k in known if rd(r,k[1]) in (0xB8B4,0xB8C6)}
print('fly vx',sorted(vx.items())[:6],'...',sorted(vx.items())[-3:]); print('missile spawns',spawn[:12]); print('fly +38 last',{k[0][3:-4]+hex(k[1]):v for k,v in flies.items()})
