"""R11 任務 1：威力 528 の誘導弾が出た f に、出た位置（自機からの相対 px）と、その近くの物体（処理）を並べる。
python3 r11_m528.py l2_boss_m1_go.st 2000（レイノス2 解析 58）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
P=lambda n:(s16(e.peek16(OT+120*n+0x20))/16-1024,s16(e.peek16(OT+120*n+0x22))/16-1024)
prev={n:L(OT+120*n+4) for n in range(4,300)}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(4,300):
        w=L(OT+120*n+4)
        if w==0x06036528 and prev[n]!=w and s16(e.peek16(OT+120*n-20))==528:
            p=P(n)
            near=sorted((abs(P(m)[0]-p[0])+abs(P(m)[1]-p[1]),m,'%08X'%L(OT+120*m+4)) for m in range(4,120) if m!=n and L(OT+120*m+4) not in (0,0x06036528,0x06036F34,0x06021284,0x060212A8,0x06035374))[:3]
            print(f,n,'位置',p,'速さ',s16(e.peek16(OT+120*n+0x10))/16,s16(e.peek16(OT+120*n+0x12))/16,'近く',[(m,h,round(d)) for d,m,h in near])
        prev[n]=w
