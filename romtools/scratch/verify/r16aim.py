# レイノス2 R16 の狙い撃ち（$060A2100〜）：r11＋2（物体 ＋10）が 43 になった f（腕が目標に向いた f）と 32 になった f（撃つ f）を物ごとに並べ、撃つ間と向け直しの長さを出す
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
OT=0x06018824; e=Sat(); e.run(2)
L=lambda a:(e.peek16(a)<<16)|e.peek16(a+2)
R=collections.defaultdict(list)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/'+st,'rb').read()); e.run(1); prev={}
    for f in range(int(sys.argv[1])):
        e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
        for n in range(1,113):
            a=OT+120*n
            if L(a+4)!=0x060A1D58: continue
            c=e.peek8(a+10)
            if c!=prev.get(n):
                if c in (43,32): R[(st,n)].append((f,c))
            prev[n]=c
for k,v in R.items():
    ev=[x for x in v]; shots=[f for f,c in ev if c==32]; aims=[f for f,c in ev if c==43]
    print(k,'撃つ間',[b-a for a,b in zip(shots,shots[1:])][:12],'43→32',[s-a for a,s in zip(aims,shots)][:6],'32→次の43',[a2-s for s,a2 in zip(shots,aims[1:])][:12])
