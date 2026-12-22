# レイノス2：歩く機体 R1（動き $060A1E1C か $060A1EB0）の撃つ段を実機で見る：1 回の撃つ段の f 数・撃った f・ねらいの長さ（検証 379 章）。
# 使い方：python3 romtools/scratch/verify/l2r1cyc.py 状態 f 数 [ねらい 間 撃つ長さ 腕（表 $06039BAE の別の難しさの値を入れて見る）]
import sys,collections; sys.path[:0]=['romtools']
from saturn_emu import Sat
st,N=sys.argv[1],int(sys.argv[2]); V=[int(v) for v in sys.argv[3:]]; T=0x06018824; e=Sat(); e.run(2); e.load(open(f'/home/claude/rom/saturn_save/{st}.st','rb').read()); e.run(1)
P=lambda a:(e.peek16(a)<<16)|e.peek16(a+2); SH={0x060A2468,0x060A24D4,0x060A2590}; now={}; C=collections.Counter(); seen=collections.Counter()
for f in range(N):
    e.poke8(0x060189A8,0x0B); e.poke8(0x060189A9,0xB8)
    if V:
        for k in range(40,240):
            o=T+120*k
            if P(o+4)==0x060A1E1C: e.poke8(o-36+9,V[0]); e.poke8(o-36+8,V[1]); e.poke8(o-36+6,V[2]>>8); e.poke8(o-36+7,V[2]&255); e.poke8(o-36+10,V[3])
    e.step([])
    for k in range(40,240):
        o=T+120*k
        if P(o+4)!=0x060A1E1C: now.pop(k,None); continue
        s=P(o); seen[s&0xFFFF]+=1; q=now.get(k)
        if s in SH:
            if q is None: now[k]=q=[0,[],None,(e.peek8(o-36+9),e.peek8(o-36+8),e.peek16(o-36+6),e.peek8(o-36+10))]
            if s==0x060A2590 and q[2]!=s: q[1].append(q[0])
            q[0]+=1; q[2]=s
        elif q: C[(q[3],q[0],tuple(q[1]))]+=1; now.pop(k)
print(st,'難しさ',e.peekL8(0x002FFC00),'段の f',{'%04X'%a:n for a,n in seen.most_common(8)})
for (t,n,s),c in sorted(C.items()): print('  表（ねらい・間・長さ・腕）',t,'撃つ段',n,'f 撃った f',s,'×',c)
