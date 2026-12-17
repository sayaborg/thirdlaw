"""レイノス2 R11（任務 1 の最後の敵）の部品 109 の砲：状態（r10＋36）・絵のこま（r11＋0）・砲の向き（r11＋12）・狙う向き（r10＋20）を f ごとに記録し、
状態の変わり目と、砲の向きが狙う向きに着くまでの f を並べる。ほかの敵 9〜107 は最初に消す（r11_solo.py と同じ）。
python3 r11gun.py l2_boss_m1_go.st 2000（検証 173 章）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/'+sys.argv[1],'rb').read()); e.run(1)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v:v-65536 if v>=32768 else v
for n in range(9,108):
    for k in range(8): e.poke8(OT+120*n+k,0)
o=OT+120*109; r11=o+8; r10=o-36; prev=None
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    st=L(r10+36); fr=e.peek8(r11); g=s16(e.peek16(r11+12)); t=s16(e.peek16(r10+20)); c=s16(e.peek16(r10+16))
    px=s16(e.peek16(0x06018994+24))/16-s16(e.peek16(r11+24))/16; py=s16(e.peek16(0x06018994+26))/16-s16(e.peek16(r11+26))/16
    k=(st,fr>=9,g==t)
    if k!=prev: print(f,'状態 %08X'%st,'こま',fr,'砲',g,'狙う',t,'数え',c,'自機−109 (%.0f,%.0f)'%(px,py))
    prev=k
