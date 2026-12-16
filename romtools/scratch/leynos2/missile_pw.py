"""誘導弾の物体（動き $06036528）の威力（物体−36＋16 の語）と爆発の威力（＋26）を、出たときの近くの親ごとに集める。python3 missile_pw.py 状態 フレーム数（レイノス2 解析 57）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
seen=set(); c=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(120):
        if L(OT+120*n+4)==0x06036528 and n not in seen:
            seen.add(n); x,y=s16(e.peek16(OT+120*n+0x20)),s16(e.peek16(OT+120*n+0x22))
            par=min((abs(s16(e.peek16(OT+120*m+0x20))-x)+abs(s16(e.peek16(OT+120*m+0x22))-y),'%08X'%L(OT+120*m+4)) for m in range(4,120) if m!=n and L(OT+120*m+4) not in (0,0x06036528))
            c[(par[1],s16(e.peek16(OT+120*n-20)),s16(e.peek16(OT+120*n-10)))]+=1
        elif L(OT+120*n+4)!=0x06036528: seen.discard(n)
print(sys.argv[1],c.most_common())
