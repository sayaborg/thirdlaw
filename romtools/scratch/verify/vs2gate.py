# ステージ2 の強制スクロールが終わった所（st_s2_gate）：画面の横 $19CC の左右の限り（検証 154）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v')
for keys in (['LEFT'],['RIGHT']):
    e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s2_gate.bin','rb').read()); lo=hi=None
    for f in range(1500):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step(keys); r=e.ram()[0x7e0000]; c=rd(r,0x19CC); lo=c if lo is None else min(lo,c); hi=c if hi is None else max(hi,c)
    print(keys,'19CC の範囲',lo,hi,'終わりの自機の画面の横',s16(rd(r,0x14EC)),'地図の x',rd(r,0x1BC))
