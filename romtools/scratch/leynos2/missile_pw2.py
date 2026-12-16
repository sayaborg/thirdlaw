"""誘導弾の物体（動き $06036528）の威力（物体−36＋16）・爆発の威力（＋26）・曲がる間（＋18）を親ごとに集め、爆発（$06036C04）の長さを威力ごとに数える。
python3 missile_pw2.py 状態 フレーム数（レイノス2 解析 58）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
seen=set(); c=collections.Counter(); born={}; life=collections.Counter(); first={}
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(4,300):
        w=L(OT+120*n+4)
        if w==0x06036528 and n not in seen:
            seen.add(n); x,y=s16(e.peek16(OT+120*n+0x20)),s16(e.peek16(OT+120*n+0x22))
            par=min((abs(s16(e.peek16(OT+120*m+0x20))-x)+abs(s16(e.peek16(OT+120*m+0x22))-y),m,'%08X'%L(OT+120*m+4)) for m in range(4,120) if m!=n and L(OT+120*m+4) not in (0,0x06036528))
            k=(par[1],par[2],s16(e.peek16(OT+120*n-20)),s16(e.peek16(OT+120*n-10)),s16(e.peek16(OT+120*n-18))); c[k]+=1; first.setdefault(k,[]).append(f)
        elif w!=0x06036528: seen.discard(n)
        if w==0x06036C04 and n not in born: born[n]=(f,s16(e.peek16(OT+120*n-20)))
        elif w!=0x06036C04 and n in born: b=born.pop(n); life[(b[1],f-b[0])]+=1
print(sys.argv[1]); [print(' 親',k[0],k[1],'当たり',k[2],'爆発',k[3],'曲がる間',k[4],'数',v,'出た f',first[k][:12]) for k,v in c.most_common()]
print(' 爆発（威力, 長さ f）',sorted(life.items()))
