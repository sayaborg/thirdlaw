"""QZ（任務 7）：部品 101〜112 がどの物体に付いているか（r9+1＝何個前の物体か）と、本体（物体 N）の耐久力を 0 にしたとき部品が消えるかを見る。
python3 qz_die.py l2_begin_m7.st 100 400（レイノス2 解析 58）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
N=int(sys.argv[2])
for n in range(98,113):
    a=OT+120*n
    if L(a+4): print(n,'%08X'%L(a+4),'耐',s16(e.peek16(a+0x1C)),'付く先',n-e.peek8(a+0x2C+1) if e.peek8(a+0x2C+1) else '-','ずれ',s16(e.peek16(a+0x2C+18))/16,s16(e.peek16(a+0x2C+20))/16)
e.poke8(OT+120*N+0x1C,0); e.poke8(OT+120*N+0x1D,0)
prev={n:L(OT+120*n+4) for n in range(98,140)}
for f in range(int(sys.argv[3])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(98,140):
        w=L(OT+120*n+4)
        if w!=prev[n]: print(f,n,'%08X -> %08X'%(prev[n],w),'耐',s16(e.peek16(OT+120*n+0x1C)))
        prev[n]=w
