"""R11 任務 1：本体 108 と部品 109〜112 だけを残し（ほかの敵 9〜107 を最初に消す）、新しく出た物体（空きの欄に入った物）を、出た f・処理・威力・本体と部品 109 からの位置・速さで並べる。
python3 r11_solo.py l2_boss_m1_go.st 3000（レイノス2 解析 58）"""
import sys; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
P=lambda n:(s16(e.peek16(OT+120*n+0x20))/16,s16(e.peek16(OT+120*n+0x22))/16)
for n in range(9,108):
    for k in range(8): e.poke8(OT+120*n+k,0)
prev={n:L(OT+120*n+4) for n in range(9,249)}
print('109 の待ち r10+18',s16(e.peek16(OT+120*109-36+18)),'今',s16(e.peek16(OT+120*109-36+16)))
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        w=L(OT+120*n+4)
        if w and not prev[n] and n not in range(108,113) and w not in (0x06036C04,):
            p=P(n); b=P(108); q=P(109)
            print(f,n,'%08X'%w,'記録 %08X'%L(OT+120*n),'威力',s16(e.peek16(OT+120*n-20)),'本体から',(p[0]-b[0],p[1]-b[1]),'109から',(p[0]-q[0],p[1]-q[1]),'速さ',s16(e.peek16(OT+120*n+0x10))/16,s16(e.peek16(OT+120*n+0x12))/16,
                  '自機から',(p[0]-1024,p[1]-1024),'108 %04X 109 %04X'%(L(OT+120*108+4)&0xFFFF,L(OT+120*109-36+36)&0xFFFF))
        prev[n]=w
