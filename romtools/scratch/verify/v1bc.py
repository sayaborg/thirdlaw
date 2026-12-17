# ステージ2：$01BC（種類 $1E の目標の区切りに使う）と画面の横 $19CC・自機の画面の横を並べる（検証 151）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
D='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v')
for st in sys.argv[1:]:
    e.load(open(D+st,'rb').read()); print(st)
    for f in range(0,3001):
        if f%150==0:
            r=e.ram()[0x7e0000]; print(' f',f,'1BC',rd(r,0x1BC),'19CC',rd(r,0x19CC),'19CE',rd(r,0x19CE),'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)))
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step(['RIGHT'] if (f//100)%3 else ['RIGHT','B'])
