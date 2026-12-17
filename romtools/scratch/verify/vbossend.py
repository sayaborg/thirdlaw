# ステージ2 のボス（枠 $1748）を倒したとき、岩（$82:B1xx）と場の物（$82:AF07〜）がどうなるか（検証 154）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_s2_bossarea.bin','rb').read())
B=0x1748; prev=None; snap=lambda r:{'%X'%b:'%04X'%rd(r,b) for b in [0x1578+0x3A*k for k in range(10)]}
r=e.ram()[0x7e0000]; print('f0',snap(r))
for f in range(1,1500):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    r=e.ram()[0x7e0000]
    if f%60==0 and s16(rd(r,B+0x0A))>=0 and rd(r,B)!=0: e.data.memory.assign(0x7E0000+B+0x0B,'|u1',0xFF)   # ボスの耐久を負に
    e.step([]); r=e.ram()[0x7e0000]; s=snap(r)
    if s!=prev: print(f,'boss %04X hp %d'%(rd(r,B),s16(rd(r,B+0x0A))),s)
    prev=s
