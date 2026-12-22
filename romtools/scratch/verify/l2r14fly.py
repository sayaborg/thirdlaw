# レイノス2：無重力の R14（$060A013C）の段の割合、顔が自機と逆の f、地形で止まった f（速さがあるのに位置が動かない軸）を実機で数える（検証 378 章）。使い方：python3 romtools/scratch/verify/l2r14fly.py 状態 f 数
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P32=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); S=lambda v:v-65536 if v&0x8000 else v
C=collections.Counter(); H=collections.Counter(); old={}; W=collections.Counter(); run={}; R=[]; ph={}; tr=collections.Counter()
O=lambda a:(P32(a)+0x8000)//65536 if 0 else P32(a)
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8); e.step([]); px=S(e.peek16(0x060189AC))
    for k in range(40,240):
        o=T+120*k
        if P32(o+4)!=0x060A0234: old.pop(k,None); run.pop(k,None); ph.pop(k,None); continue
        s=P32(o); C['%04X'%(s&0xFFFF)]+=1
        if ph.get(k,s)!=s: tr['%04X→%04X'%(ph[k]&0xFFFF,s&0xFFFF)]+=1
        ph[k]=s
        if s!=0x060A0AB4: run.pop(k,None); continue
        x=S(e.peek16(o+0x20)); back=(px<x)!=bool(e.peek8(o+0xE)&1); H['逆' if back else '自機の側']+=1
        if back: run[k]=run.get(k,0)+1
        elif k in run: R.append(run.pop(k))
        vx,vy=S(e.peek16(o+0x10)),S(e.peek16(o+0x12)); W[('横 0' if vx==0 else '横 動','縦 0' if vy==0 else '縦 動')]+=1
print(st,'場の印',e.peekL8(0x002A0026)&1,'段',dict(C)); print('  段の移り',dict(tr.most_common(14))); print('  飛ぶ段の顔',dict(H),'逆の続き f 最大',max(R or [0]),'平均',round(sum(R)/max(1,len(R)),1)); print('  速さ',dict(W))
