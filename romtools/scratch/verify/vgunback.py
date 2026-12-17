# ステージ1 の最後の敵の砲台（$82:A019）：出た時の ＋12 と、壊れたあと上へ去って戻るか（検証 149）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); e.load(open(D+'st_boss_real.bin','rb').read()); r=e.ram()[0x7e0000]
for b in (0x1578,0x15B2): print('f0 %X'%b,'%04X'%rd(r,b),'+12=%02X'%(rd(r,b+0x12)&0xFF),'+36',s16(rd(r,b+0x36)),'+38',s16(rd(r,b+0x38)),'hp',s16(rd(r,b+0x0A)))
B=0x1578; e.data.memory.assign(0x7E0000+B+0x0A,'|u1',0xFF); e.data.memory.assign(0x7E0000+B+0x0B,'|u1',0xFF)
last=None
for f in range(1,1200):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step([]); r=e.ram()[0x7e0000]
    st=rd(r,B); key=(st,)
    if key!=last or f%60==0:
        print(f,'%04X'%st,'x',s16(rd(r,B+0x22)),'y',s16(rd(r,B+0x26)),'tx',s16(rd(r,B+0x36)),'ty',s16(rd(r,B+0x38)),'+12',rd(r,B+0x12),'hp',s16(rd(r,B+0x0A)),'1FE',rd(r,0x1FE),'7A',rd(r,0x7A))
    last=key
