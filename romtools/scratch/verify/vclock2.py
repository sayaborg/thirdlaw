# 場面 2 の時計 $19C2：場面の始めからの f か、会話の間も進むか（検証 155）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
e=Emu('v'); e.load(open('/home/user/thirdlaw/assets/original/romdata/states/st_sc02_7.bin','rb').read()); p=None; same=0
for f in range(1200):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
    e.step(['A'] if f%40==0 else []); r=e.ram()[0x7e0000]; c=rd(r,0x19C2)
    if p is not None and c==p: same+=1
    if f%50==0 or (p is not None and c==p and f%10==0): print(f,'時計',c,'19CC',rd(r,0x19CC),'止まり累計',same)
    p=c
