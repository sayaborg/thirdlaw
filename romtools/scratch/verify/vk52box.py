# 種類 52 の当たりの箱（ひな形 ＋08＝$83:AC91）を、地面に立つ時の物の縦と自機の縦で足元に合わせて比べる（検証 113）
import sys, struct; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); e.load(open(D+sys.argv[1],'rb').read())
for f in range(int(sys.argv[2])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
    if f%30: continue
    out=['f%d me(x%d y%d box%04X vy%d)'%(f,s16(rd(r,0x14EC)),s16(rd(r,0x14F0)),rd(r,0x14CA+8),s16(rd(r,0x14CA+0x1E)))]
    for b in range(0x600,0x1A00,2):
        if rd(r,b+2)==0x8283 and rd(r,b) in (0xC217,0xC233,0xC204):
            out.append('52@%04X x%d y%d box%04X vy%d'%(b,s16(rd(r,b+0x22)),s16(rd(r,b+0x26)),rd(r,b+8),s16(rd(r,b+0x1E))))
    print(' '.join(out))
