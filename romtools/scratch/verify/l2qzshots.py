# レイノス2：任務 7 の QZ の部品が出した弾・誘導弾を記録ごとに数え、いちばん近い撃つ段の始めからの f と個数を並べる（検証 379 章）。使い方：python3 romtools/scratch/verify/l2qzshots.py 状態 f 数
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); on0={}; st0={}; old={}; R=collections.defaultdict(list); tot=0; rel=collections.Counter()
rec={0x060393E4:(104,105),0x060393F8:(106,),0x0603940C:(107,),0x06039420:(108,109),0x06039434:(110,111),0x06039448:(112,)}
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([])
    for k in range(101,113):
        o=T+120*k; s=P(o); on=P(o+4)!=0 and s==P(o-36+24)
        if on and not on0.get(k): st0[k]=f
        on0[k]=on
    b=collections.Counter(); alive=0
    for k in range(40,240):
        o=T+120*k; p=P(o+4); q=old.get(k); old[k]=p; alive+=p!=0
        if p in(0x06035374,0x06035380) and q not in(0x06035374,0x06035380): b[P(o)]+=1
        elif p==0x06036528 and q!=p: b['msl']+=1
    for r,n in b.items():
        ks=rec.get(r,(101,102,103)); a=[f-st0[k] for k in ks if k in st0]
        if a: R[r].append((min(a),n))
for r,l in R.items(): print(st,r if r=='msl' else '%08X'%r,'回',len(l),l[:34])
