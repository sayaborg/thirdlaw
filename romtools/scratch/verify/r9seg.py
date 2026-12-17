# レイノス2 任務 2 の最後の敵（動き $060A5E24 系、R9）：横の速さ r11＋8（物体 ＋16、1/16 px/f）が同じ値の続く長さと、その時の自機の側（自機の横 − 敵の横）の符号を数える
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2); D='/home/claude/rom/saturn_save/'
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); s16=lambda v:v-65536 if v>=32768 else v
C=collections.defaultdict(list)
for st in sys.argv[2:]:
    e.load(open(D+st,'rb').read()); e.run(1); seg={}
    for f in range(int(sys.argv[1])):
        e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
        px=s16(e.peek16(0x06018994+24))
        for n in range(81,113):
            a=OT+120*n; mv=L(a+4)
            if not (0x060A5E00<=mv<0x060A7400): seg.pop(n,None); continue
            vx=s16(e.peek16(a+16)); vy=s16(e.peek16(a+18)); x=s16(e.peek16(a+32))
            p=seg.get(n)
            if p and p[0]==vx and vy==0: p[1]+=1
            else:
                if p and p[0]!=0 and p[3]: C[abs(p[0])].append((p[1],'寄る' if p[0]*p[2]>0 else '離れる'))
                seg[n]=[vx,1,px-x,vy==0]
for v in sorted(C):
    if v in (5,10): print(v,C[v])
    L2=C[v]; print('速さ',v,'/16 回',len(L2),'長さ',min(l for l,_ in L2),'〜',max(l for l,_ in L2),collections.Counter(d for _,d in L2))
