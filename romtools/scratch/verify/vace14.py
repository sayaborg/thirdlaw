# 場面 14 のエース（枠 $1578）の状態・仮のパッド $19E4（$84:C933 が作る）・縦の速さを記録する（検証 137）。自機は無敵。
#  python3 vace14.py [状態] [f数] [自機に押すボタン,…]
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
sg=lambda v: v-0x10000 if v&0x8000 else v
fx=lambda r,o,a: sg(rd(r,o+a+2))+rd(r,o+a)/65536
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/'+(sys.argv[1] if len(sys.argv)>1 else 'st_sc14_play.bin'),'rb').read())
B=[k for k in (sys.argv[3].split(',') if len(sys.argv)>3 else []) if k]
last=None
for f in range(int(sys.argv[2]) if len(sys.argv)>2 else 1500):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(B if f%40<20 else [])
    r=e.ram()[0x7e0000]; o=0x1578; h=rd(r,o); pad=rd(r,0x19E4)
    key=(h,pad&0xFF00)
    if key!=last or (h==0xD9CF and f%4==0):
        print(f,'状態 %04X'%h,'入力 %04X'%pad,'位置',sg(rd(r,o+0x22)),sg(rd(r,o+0x26)),'v %.3f %.3f'%(fx(r,o,0x18),fx(r,o,0x1C)),'自機',sg(rd(r,0x14EC)),sg(rd(r,0x14F0)),'%04X'%rd(r,0x14CA))
    last=key
