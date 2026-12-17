"""レイノス2 R11 の本体（物体 108）の向き（r11＋6 のビット 0。1＝左）・横の速さ（r11＋8）・状態（r10＋36）と自機との横の差を、変わり目ごとに並べる。
ほかの敵 9〜107 は最初に消す。自機は入力で左右に動かして向きが自機を追うかを見る。python3 r11face.py l2_boss_m1_go.st 3000（検証 174 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
for n in range(9,108):
    for k in range(8): e.poke8(OT+120*n+k,0)
o=OT+120*108; r11=o+8; r10=o-36; prev=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255)
    k=(f//400)%2; e.step(['LEFT'] if k else ['RIGHT'])
    fa=e.peek8(r11+6)&1; vx=s16(e.peek16(r11+8))/16; st=L(r10+36)
    dx=s16(e.peek16(0x06018994+24))/16-s16(e.peek16(r11+24))/16
    key=(fa,st,vx>0,vx<0,dx>0)
    if key!=prev: print(f,'向き',('右','左')[fa],'状態 %08X'%st,'vx',vx,'自機−本体',dx)
    prev=key
