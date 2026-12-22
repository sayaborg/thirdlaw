# ヴァルケンの機体が跳ぶ間隔：組 ＋2A ごとに、宙の段（組の表の ＋04）へ入った f と、その時の数え ＋12 を記録する（検証 367 章）
# 使い方：python3 romtools/scratch/verify/vjumpgap.py 状態 組(16進) [f の数] [talk] [RIGHT 90 …]  （talk：A を押して会話を送る。キーと f：その長さだけ押す）
import sys,struct,collections; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); e.load(open('assets/original/romdata/states/'+sys.argv[1],'rb').read()); SET=int(sys.argv[2],16); N=int(sys.argv[3]) if len(sys.argv)>3 else 1500
rd=lambda r,a:struct.unpack_from('<H',r,a)[0]
rom=open('/home/claude/rom/valken/Juusou Kihei Valken (Japan).sfc','rb').read(); q=(3<<15)|(SET&0x7FFF); st=[rom[q+i]|rom[q+i+1]<<8 for i in(0,2,4)]; NM={st[0]:'地上',st[1]:'着地',st[2]:'宙'}
KEYS=[(sys.argv[i],int(sys.argv[i+1])) for i in range(4,len(sys.argv)-1) if sys.argv[i] in('LEFT','RIGHT')]; seq=[k for k,n in KEYS for _ in range(n)]
p={}; T={}; L=collections.defaultdict(list)
for f in range(N):
    e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1); e.step((['A'] if f%40<4 and 'talk' in sys.argv else [])+([seq[f]] if f<len(seq) else [])); r=e.ram()[0x7E0000]
    for s in range(0x610,0x1A00,0x3A):
        if rd(r,s+2) in(0x8283,0x8483) and rd(r,s+0x2A)==SET and rd(r,s):
            k=rd(r,s)
            if p.get(s)!=k: L[s].append('%d:%s 数%d（%d f）'%(f,NM.get(k,'%04X'%k),rd(r,s+0x12),f-T.get(s,f))); p[s]=k; T[s]=f
        elif s in p: L[s].append('%d:いない'%f); del p[s]
print(sys.argv[1],'組 %04X 段'%SET,['%04X'%x for x in st])
for s in L: print('  %04X'%s,' | '.join(L[s][:18]))
