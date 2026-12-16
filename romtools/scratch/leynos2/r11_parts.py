"""R11 任務 1 の最後の敵：本体（物体 108）と部品 109〜112 の位置・速さ・処理を見る。python3 r11_parts.py l2_boss_m1_go.st 3000 [間]（レイノス2 解析 57）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
P=lambda n:(s16(e.peek16(OT+120*n+0x20))/16,s16(e.peek16(OT+120*n+0x22))/16)
step=int(sys.argv[3]) if len(sys.argv)>3 else 100
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    if f%step==0:
        b=P(108)
        print(f,'本体 %08X'%L(OT+120*108),b,'速さ',s16(e.peek16(OT+120*108+0x10)),s16(e.peek16(OT+120*108+0x12)),'耐',e.peek16(OT+120*108+0x1C),
              ' 部品のずれ',[(n,'%04X'%(L(OT+120*n+4)&0xFFFF),round(P(n)[0]-b[0],2),round(P(n)[1]-b[1],2),e.peek16(OT+120*n+0x1C)) for n in range(109,113)])
