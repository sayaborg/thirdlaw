# ステージ1 の最後の敵の場面（st_boss_real）：カメラの地図の位置 $19CC/$19CE、毎 f の送り $1998/$199A、本体と砲台の画面の位置（検証 104 の問い合わせ）
import sys, struct, collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from emu import Emu
D='/home/user/thirdlaw/assets/original/romdata/states/'
rd=lambda r,a: struct.unpack_from('<H',r,a)[0]
s16=lambda v:((v+0x8000)&0xFFFF)-0x8000
e=Emu('v'); e.load(open(D+'st_boss_real.bin','rb').read()); dl=collections.Counter(); rel=collections.Counter()
for f in range(int(sys.argv[1])):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step([]); r=e.ram()[0x7e0000]
    cx,cy=s16(rd(r,0x19CC)),s16(rd(r,0x19CE)); dl[(s16(rd(r,0x1998)),s16(rd(r,0x199A)))]+=1
    big=[b for b in range(0x600,0x1A00,2) if rd(r,b+2)==0x8283 and rd(r,b)>=0x8000 and 500<rd(r,b+0x0A)<5000]
    if f==0: print('big objs',[('%04X'%rd(r,b),hex(b),rd(r,b+0x0A)) for b in big])
    for b in big[:1]:
        bx,by=s16(rd(r,b+0x22)),s16(rd(r,b+0x26)); rel[(bx,by)]+=1
        if f%150==0: print(f,'cam map',cx,cy,'boss scr',bx,by,'boss map',bx+cx,by+cy,'player scr',s16(rd(r,0x14EC)),s16(rd(r,0x14F0)))
print('scroll deltas',dl.most_common(6)); print('boss screen pos',rel.most_common(5))
