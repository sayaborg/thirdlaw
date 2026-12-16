"""R11 任務 1 の最後の敵：新しく出た物体（弾・誘導弾）を、出た f・処理・本体 108 と部品からの位置・速さ・威力で並べる。
python3 r11_fire.py l2_boss_m1_go.st 3000（レイノス2 解析 58）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
P=lambda n:(s16(e.peek16(OT+120*n+0x20))/16,s16(e.peek16(OT+120*n+0x22))/16)
prev={n:L(OT+120*n+4) for n in range(4,300)}
skip={0x06036C04}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(4,300):
        w=L(OT+120*n+4)
        if w and not prev[n] and w not in skip and n not in range(108,113):
            p=P(n); b=P(108)
            near=min((abs(P(m)[0]-p[0])+abs(P(m)[1]-p[1]),m) for m in range(108,113))
            print(f,n,'%08X'%w,'本体から',(p[0]-b[0],p[1]-b[1]),'近い',near[1],(p[0]-P(near[1])[0],p[1]-P(near[1])[1]),
                  '速さ',s16(e.peek16(OT+120*n+0x10))/16,s16(e.peek16(OT+120*n+0x12))/16,'威力',s16(e.peek16(OT+120*n-20)),
                  ' 処理108 %08X 109 %08X'%(L(OT+120*108+4),L(OT+120*109+4)))
        prev[n]=w
