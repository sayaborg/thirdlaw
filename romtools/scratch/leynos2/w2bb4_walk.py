"""歩く機体の別種（動き $060A2C74）と $060A1D50（動き $060A1E1C）の横の速さ・縦の速さの分布を比べる。python3 w2bb4_walk.py 状態 フレーム数（レイノス2 解析 58 の 5 章）"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
vx=collections.defaultdict(collections.Counter); vy=collections.defaultdict(collections.Counter); th=collections.defaultdict(collections.Counter)
for f in range(int(sys.argv[2])):
    e.poke8(0x060189A8,9000>>8); e.poke8(0x060189A9,9000&255); e.step([])
    for n in range(9,249):
        h=L(OT+120*n+4)
        if h in (0x060A2C74,0x060A1E1C):
            k='%08X'%h; vx[k][abs(s16(e.peek16(OT+120*n+0x10)))/16]+=1; vy[k][s16(e.peek16(OT+120*n+0x12))/16]+=1; th[k]['%08X'%L(OT+120*n)]+=1
for k in vx: print(k,'横',vx[k].most_common(5),'縦（最小）',min(vy[k]),'考える',th[k].most_common(8))
