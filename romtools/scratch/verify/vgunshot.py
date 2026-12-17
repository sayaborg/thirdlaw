# ステージ1 の最後の敵の砲台 2 基：弾（$A531）が出た f の各砲台の ＋12（検証 149）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); e.load(open(D+'st_boss_real.bin','rb').read()); prev=set()
for f in range(1,800):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]
    now={b for b in range(0x600,0x1A00,2) if rd(r,b)==0xA531 and rd(r,b+2) in (0x8283,0x8483)}
    new=now-prev; prev=now
    if new: print(f,'new',[('%X'%b,s16(rd(r,b+0x22)),s16(rd(r,b+0x26))) for b in sorted(new)],'guns +12',[rd(r,g+0x12)&0xFF for g in (0x1578,0x15B2)],'gun x',[s16(rd(r,g+0x22)) for g in (0x1578,0x15B2)])
