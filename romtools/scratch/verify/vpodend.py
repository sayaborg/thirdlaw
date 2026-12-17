# ステージ2 のボスを倒したとき、ボスの場の物 $82:AF07（枠 $1782）はどうなるか（検証 129）：本体（枠 $1748）の耐久を 30 f ごとに −1 にして段を進め、$1782 の処理と本体の処理を見る。自機は無敵。
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s2_bossarea.bin','rb').read()); prev=None
for f in range(1500):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    if 300<=f<420 and f%30==0: e.data.memory.assign(0x7E1752,'<u2',0xFFFF)
    e.step(['A'] if f%20==0 else [])
    r=e.ram()[0x7e0000]; st=(rd(r,0x1748),rd(r,0x1782),rd(r,0x1578))
    if st!=prev: print(f,'本体 %04X'%st[0],'耐久',sg(rd(r,0x1752)),'場の物 %04X'%st[1],'x,y',sg(rd(r,0x17A4)),sg(rd(r,0x17A8)),'岩 %04X'%st[2]); prev=st
