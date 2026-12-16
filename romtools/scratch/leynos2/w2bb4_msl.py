"""任務 1 の歩く機体の別種（種類 $060A2BB4、動き $060A2C74）が出す誘導弾（威力 528）を、撃った機体・機体からのずれ・向き・考える処理で並べる。
python3 w2bb4_msl.py l2_boss_m1_go.st 3000（レイノス2 解析 58）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
P=lambda n:(s16(e.peek16(OT+120*n+0x20))/16,s16(e.peek16(OT+120*n+0x22))/16)
prev={n:L(OT+120*n+4) for n in range(9,249)}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        w=L(OT+120*n+4)
        if w==0x06036528 and prev[n]!=w and s16(e.peek16(OT+120*n-20))==528:
            p=P(n)
            sh=min((abs(P(m)[0]-p[0])+abs(P(m)[1]-p[1]),m) for m in range(9,120) if L(OT+120*m+4)==0x060A2C74)
            m=sh[1]; q=P(m)
            print(f,'機体',m,'ずれ',(p[0]-q[0],p[1]-q[1]),'向き',e.peek8(OT+120*m+8+6)&1,'考える %08X'%L(OT+120*m),'速さ',s16(e.peek16(OT+120*n+0x10))/16,s16(e.peek16(OT+120*n+0x12))/16,'自機との差',(q[0]-1024,q[1]-1024))
        prev[n]=w
