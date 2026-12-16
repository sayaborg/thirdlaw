"""選ぶ表を書きかえて、出なかった分かれを起こす（試すための手）。python3 force.py 状態 書く番地:値[,…] N"""
import sys,collections; sys.path.insert(0,'/home/user/thirdlaw/romtools')
from saturn_emu import Sat
SAVE='/home/claude/rom/saturn_save/'; OT=0x06018824
e=Sat(); e.run(2); e.load(open(SAVE+sys.argv[1],'rb').read()); e.run(1)
L=lambda a: (e.peek16(a)<<16)|e.peek16(a+2)
s16=lambda v: v-65536 if v>=32768 else v
for kv in sys.argv[2].split(','):
    a,v=kv.split(':'); a=int(a,16); v=int(v,16); n=len(kv.split(':')[1])//2
    for i in range(n): e.poke8(a+i,(v>>(8*(n-1-i)))&255)
pb=None; seq=[]; vs=collections.Counter(); shots=collections.Counter(); seen={}
for f in range(int(sys.argv[3])):
    e.poke8(0x060189A8,700>>8); e.poke8(0x060189A9,700&255); e.step([])
    b=L(OT+120*112)
    if b!=pb: seq.append((f,'%04X'%(b&0xFFFF))); pb=b
    vs[(s16(e.peek16(OT+120*112+0x10)),s16(e.peek16(OT+120*112+0x12)))]+=1
    for n in range(113,300):
        w=L(OT+120*n+4); r=L(OT+120*n)
        if w in (0x06035374,0x06035380,0x06036528) and seen.get(n)!=r: shots['%08X'%r]+=1
        seen[n]=r if w in (0x06035374,0x06035380,0x06036528) else None
print(' '.join('%d:%s'%x for x in seq[:60])); print(vs.most_common(8)); print(shots)
