"""R24 の印（自機 r11＋0 の値 4）が立っているときと消したときで、上・下を押したときの腕の向き（r11＋12 ＝ $060189A0）と縦の位置がどう違うか。python3 r24c.py l2_m1_play.st
印は L（libretro の L。任務 1 の設定 $060FB7F4 ＝ $1000 のボタン）で反転する。（レイノス2 解析 56）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
s16=lambda v: v-65536 if v>=32768 else v
P=0x06018960
bit=lambda: (e.peek16(0x06018994)>>8)&4
st=lambda: (bit(), s16(e.peek16(0x060189A0)), round(s16(e.peek16(P+0xA2))/16,1), round(((e.peek16(P+0x9C)<<16)|e.peek16(P+0x9E))/16,1))
def hold(k,n):
    for f in range(n): e.poke8(0x060189A8,2); e.step(k)
for mode in range(3):
    print('印',bit())
    for k in (['UP'],['DOWN'],['RIGHT'],['RIGHT','UP'],[]):
        a=st(); hold(k,30); print('  ',k,'前（印, 腕, 縦, 横）',a,'後',st())
    hold(['L'],3); hold([],5)
