"""レイノス2 任務 4：大きい車（物 17）の耐久を決めた値にして、台本の印（会話 $06018A58・$0602F9CE・$0602F9D0）、大きい車の処理、罰点の変わり目を並べる。
python3 m4bigdie.py l2_m4_escort.st 耐久 f [押す]（押すを付けると 40 f ごとに A・B を 4 f 押す）（検証 177 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
LO=lambda a:e.ram()[(a-0x00200000)^1]
o=OT+120*17; hp=int(sys.argv[2]); e.poke8(o+0x1C,(hp>>8)&255); e.poke8(o+0x1D,hp&255); prev=None
for f in range(int(sys.argv[3])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step(['B','A'] if len(sys.argv)>4 and f%40<4 else [])
    k=(e.peek8(0x060FB7FE),e.peek8(0x06018A58),e.peek8(0x0602F9CE),e.peek8(0x0602F9D0),L(o+4),(LO(0x002FFC48)<<8)|LO(0x002FFC49),e.peek8(0x0602F9CF))
    if k!=prev: print(f,'FB7FE %d 会話 %d F9CE %d F9D0 %d 大きい車 %08X 罰点 %d F9CF %d'%k,'耐久',e.peek16(o+0x1C))
    prev=k
