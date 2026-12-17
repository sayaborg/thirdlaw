# レイノス2 R11 本体（物体 108）の向き（r11＋6 のビット 0、1＝左）が変わった f と、本体・自機の横（自機は 400 f ごとに右・左へ動かす）。検証 174 章
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); e.load(open('/home/claude/rom/saturn_save/l2_boss_m1_go.st','rb').read()); e.run(1)
s16=lambda v:v-65536 if v>=32768 else v
for n in range(9,108):
    for k in range(8): e.poke8(OT+120*n+k,0)
o=OT+120*108; r11=o+8
for f in range(6000):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255)
    k=(f//400)%2; e.step(['LEFT'] if k else ['RIGHT'])
    fa=e.peek8(r11+6)&1
    if fa!=globals().get("pf"): print(f,'%02X'%e.peek8(r11+6),s16(e.peek16(r11+24))/16,s16(e.peek16(0x06018994+24))/16,s16(e.peek16(r11+8))/16, '%02X'%e.peek8(0x06018994+6))
    pf=fa
