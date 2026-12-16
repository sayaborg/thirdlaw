"""R16・R20（$060A1CA8）の 7 方向の弾：銃の処理（r10+28）の移り、待ち（r10+0・r10+18）、間の印（r11+1）と、弾の命を見る。
python3 r16_gun.py l2_boss_m5_go.st 81 800（レイノス2 解析 57）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
N=int(sys.argv[2]); a=OT+120*N
print('難しさ',e.peekL8(0x002FFC00),'r10+0',e.peek16(a-36),'r10+3',e.peek8(a-33),'r10+5',e.peek8(a-31))
pg=None; born={}; life=collections.Counter(); hdl=collections.Counter()
for f in range(int(sys.argv[3])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    g=L(a-36+28)&0xFFFF
    if g!=pg: print(f,'銃 %04X'%g,'r10+18',s16(e.peek16(a-36+18)),'r11+1',e.peek8(a+9),'横の速さ',s16(e.peek16(a+0x10)),'考え %04X'%(L(a)&0xFFFF)); pg=g
    for n in range(113,300):
        b=OT+120*n; rec=L(b-36+20) if False else None
        w=L(b+4)
        if w and n not in born: born[n]=(f,w)
        elif not w and n in born: s=born.pop(n); life[(('%08X'%s[1]),f-s[0])]+=1
print('物の命',sorted(life.items())[:30])
