# ステージ2 のボスの岩：処理の移りかわりと、岩から出る弾（処理 $82:AE37）を記録する（検証 94）
import sys, struct, collections, math; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]; s16=lambda v: v-65536 if v>=32768 else v
e=Emu('v'); e.load(open(D+'st_s2_bossarea.bin','rb').read())
prev={}; trans=collections.Counter(); shots=[]; far=collections.Counter(); seen=set()
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]
    for b in range(0x1578,0x1748,0x3A):
        h=rd(r,b)
        if prev.get(b) not in (None,h): trans[('%04X'%prev[b],'%04X'%h)]+=1
        prev[b]=h
        if h==0xB1B4:
            d=math.hypot(s16(rd(r,b+0x36))-s16(rd(r,b+0x22)),s16(rd(r,b+0x38))-s16(rd(r,b+0x26)))
            far[int(d//32)*32]+=1
    for b in range(0x0600,0x1A00,2):
        if rd(r,b)==0xAE37 and rd(r,b+2) in (0x8283,0x8483) and b not in seen:
            seen.add(b); shots.append((f,hex(b),s16(rd(r,b+0x1A)),s16(rd(r,b+0x1E)),rd(r,b+0x0A)))
    seen={b for b in seen if rd(r,b)==0xAE37}
print('transitions',trans); print('rock-to-target distance (px, frames)',sorted(far.items()))
print('shots',len(shots),shots[:12])
