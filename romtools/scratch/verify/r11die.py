"""レイノス2 R11：本体（物 108）の耐久を 0 にして、部品 109〜112 と本体の処理（＋04）・耐久が f ごとにどう変わるかを並べる。
python3 r11die.py l2_boss_m1_go.st 400（検証 184 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
for n in range(9,108):
    for k in range(8): e.poke8(OT+120*n+k,0)
for f in range(30): e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
o=OT+120*108; e.poke8(o+0x1C,0); e.poke8(o+0x1D,0); prev=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    k=tuple((L(OT+120*n+4),e.peek16(OT+120*n+0x1C)) for n in range(108,113))+(e.peek8(0x0602F9D0),)
    if k!=prev: print(f,' '.join('%d:%08X/%d'%(108+i,h,hp) for i,(h,hp) in enumerate(k[:5])),'F9D0',k[5])
    prev=k
