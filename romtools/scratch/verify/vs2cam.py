# ステージ2：強制スクロールの始めと止まる所の画面の横 $19CC（検証 154。試作 camL と比べる）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
D='/home/user/thirdlaw/assets/original/romdata/states/'
e=Emu('v'); e.load(open(D+'st_stage2.bin','rb').read()); p=None; first=None
for f in range(2000):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['START'] if f%120==0 and f<600 else []); r=e.ram()[0x7e0000]; c=rd(r,0x19CC)
    if p is not None and c!=p and first is None: first=(f,p,c,s16(rd(r,0x14EC)),s16(rd(r,0x14F0))); print('動き出し',first)
    if f%60==0 or 550<f<620: print(f,c,'自機',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),'速さ',c-(p or 0))
    p=c
