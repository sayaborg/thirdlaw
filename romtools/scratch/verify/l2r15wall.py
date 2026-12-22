# レイノス2：R15（$060A3108）が、速さがあるのに横の位置が動かない f（加速の道具 $06032BD8 が 32 px 先の地形で位置を戻す）を数える（検証 377 章）。使い方：python3 romtools/scratch/verify/l2r15wall.py f 数 状態…
import sys; sys.path[:0]=['romtools']
from saturn_emu import Sat
T=0x06018824; e=Sat(); e.run(2); N=int(sys.argv[1]); P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
for st in sys.argv[2:]:
    e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1); P={}; n=mv=stop=0; ids=set()
    for f in range(N):
        e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([]); W=(P32(0x060189FC),P32(0x06018A00))
        for k in range(60,240):
            o=T+120*k
            if P32(o+4)!=0x060A31A8: P.pop(k,None); continue
            ids.add(k); th=P32(o); x=(S(e.peek16(o+0x20))+W[0])&0xffffffff; vx=S(e.peek16(o+0x10)); y=S(e.peek16(o+0x22)); p=P.get(k); n+=1
            if p and th==p[0]==0x060A326C:
                if x!=p[1]: mv+=1
                elif abs(vx)>=16 and vx!=p[2]: stop+=1
            P[k]=(th,x,vx)
    print(st,'R15 の数',len(ids),'見た拍',n,'寄る段で動いた',mv,'速さがあるのに止まった',stop)
