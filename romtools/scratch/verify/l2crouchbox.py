# レイノス2：人型の敵・味方の撃たれる箱（物の ＋76）が、絵のこま（物の ＋8）でどう替わるかを数える（検証 531 章）
# 使い方：python3 romtools/scratch/verify/l2crouchbox.py [フレーム] 状態…  出力：処理・箱の表・その時のこまと f の数
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
e=Sat(); e.run(2); OT=0x06018824; F=int(sys.argv[1]); u32=lambda p:e.peek16(p)<<16|e.peek16(p+2); s16=lambda v:v-65536 if v>32767 else v
def rows(p):
    o=[]
    if not 0x06000000<=p<0x06100000: return '空'
    for i in range(5):
        v=[s16(e.peek16(p+8*i+2*k))/16 for k in range(4)]
        if v[0]==-1/16: break
        o.append('%g±%g,%g±%g'%tuple(v))
    return ' + '.join(o)
for st in sys.argv[2:]:
    e.load(open('/home/claude/rom/saturn_save/%s.st'%st,'rb').read()); C=collections.defaultdict(collections.Counter)
    for f in range(F):
        a=OT+360+0x1C; e.poke8(a,0x0F); e.poke8(a+1,0); e.run(1)
        for i in range(9,120):
            b=OT+120*i
            t=u32(b+76)
            if 0x060A0000<=t<0x060B0000: C[(i,t)][e.peek16(b+8)>>8]+=1
    n=collections.defaultdict(set)
    for (i,t) in C: n[i].add(t)
    print('==',st)
    for (i,t),c in sorted(C.items()):
        if len(n[i])>1: print(i,'%08X'%t,rows(t),dict(sorted(c.items())))
