"""レイノス2：敵を出す物 15（$060A8F20）が置く部品 $06034FB8 の枠と、その前の枠（飛ぶ艇）の処理の移り変わりを f ごとに並べ、
部品の枠がいつ空くか（艇が消えた時か、別の時か）を見る。python3 l2part.py 状態 f（検証 182 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
prev={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step(['B'] if f%8<4 else [])
    for n in range(81,113):
        h=L(OT+120*n+4)
        if n in prev and h!=prev[n] and (h==0x06034FB8 or prev[n]==0x06034FB8):
            print(f,'枠',n,'%08X → %08X'%(prev[n],h),'前の枠',n-1,'%08X'%L(OT+120*(n-1)+4))
        prev[n]=h
