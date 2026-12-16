"""任務 5・6 の味方 3 機（物体 9〜11）が撃つ弾（記録 $060392E0）を、出た f・いちばん近い味方・味方からのずれで数え、味方ごとの間を出す。
python3 ally_shot.py l2_run_m5_1500.st 2000（レイノス2 解析 58）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
P=lambda n:(s16(e.peek16(OT+120*n+0x20))/16,s16(e.peek16(OT+120*n+0x22))/16)
prevh={}; t=collections.defaultdict(list); off=collections.Counter(); hit=collections.Counter()
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(12,249):
        h=L(OT+120*n+4)
        if h in (0x06035374,0x06035380) and prevh.get(n) not in (0x06035374,0x06035380,0x0603523C) and L(OT+120*n)==0x060392E0:
            p=P(n); d,m=min((abs(P(a)[0]-p[0])+abs(P(a)[1]-p[1]),a) for a in (9,10,11)); t[m].append(f); off[(round(p[0]-P(m)[0]),round(p[1]-P(m)[1]))]+=1
        prevh[n]=h
for m,v in sorted(t.items()):
    g=[b-a for a,b in zip(v,v[1:])]; print('味方',m,'弾',len(v),'最初',v[:6],'間',collections.Counter(g).most_common(5))
print('ずれ（1 f 進んだ後）',off.most_common(8))
