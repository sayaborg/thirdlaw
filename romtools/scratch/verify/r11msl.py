# 検証 259：任務 1 の R11 の部品 112 の誘導弾 5 発の出る所（表 $060A7014 を r10+1 で引く。r10+1 は r10+0 から 0 へ数え下げる）（実）
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_boss_m1_go.st','rb').read()); e.run(1)
OT=0x06018824; L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
seen=set(); part=None
for f in range(int(sys.argv[1])):
    e.poke8(0x060189A8,2); e.poke8(0x060189A9,0xBC); e.step([])
    for n in range(4,200):
        b=OT+120*n
        if 0x060A6E4C<=L(b)<=0x060A6F64 and part!=n: part=n; print(f,'部品',n,'段',hex(L(b)),'r10+0',e.peek8(b-36),'向き',e.peek8(b+14)&1)
        if L(b+4) in (0x06036454,0x06036528) and n not in seen and part is not None:
            seen.add(n); p=OT+120*part
            print(f,'誘導弾',n,'部品から',(s16(e.peek16(b+32))-s16(e.peek16(p+32)))/16,(s16(e.peek16(b+34))-s16(e.peek16(p+34)))/16,'r10+1',e.peek8(p-35),'r11+2',e.peek8(b+10),'部品の向き',e.peek8(p+14)&1)
        elif L(b+4) not in (0x06036454,0x06036528) and n in seen: seen.discard(n)
