# 5C（大きな腕、処理 $CC49 など）：自機の耐久を毎 f 256 に戻し、減った量と自機の横の速さ（+1A）を、腕の箱との重なりと並べる
import sys,struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
S='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(S+'st_sc10_k5C.bin','rb').read())
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
import collections; C=collections.Counter(); first=None
for f in range(900):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['RIGHT'] if (f//60)%2==0 else ['LEFT']); r=e.ram()[0x7e0000]
    arm=[s for s in range(0x600,0x1A00,2) if rd(r,s+2) in (0x8283,0x8483) and rd(r,s+8)==0xB840 and rd(r,s)]
    hp=rd(r,0x14D4); vx=s16(rd(r,0x14CA+0x1A))
    d=256-hp
    if d: C[(d,vx)]+=1; first=first or (f,[ (s16(rd(r,a+0x22)),s16(rd(r,a+0x26))) for a in arm], (rd(r,0x14CA+0x22),rd(r,0x14CA+0x26)))
print('減った量と自機の横の速さ（整数部）',C.most_common(6),'始めに減った f と腕・自機の位置',first)
