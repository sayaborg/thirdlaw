# レイノス：面の経過 $8076 が止まる区間（会話ほか）に、何が止まり何が動くか（検証 336 章）
# 使い方：python3 romtools/scratch/verify/lytalkstop.py 状態 [f] [送るまでの f]   右を押しつづけ、止まって [送るまで] たったら A で送る
import sys; sys.path[:0]=['romtools']
import numpy as np
from leynos_watch import emu,mem,w16,s16,s32,D,group,SLOTS
st=sys.argv[1]; F=int(sys.argv[2]) if len(sys.argv)>2 else 3000; Z=int(sys.argv[3]) if len(sys.argv)>3 else 200
e=emu(); e.load(open(D+st+'.bin','rb').read()); pm=np.array(mem(e),dtype='u1'); seg=None; frz=0; shown=0
def close(f):
    if seg and seg['n']>=8: print(st,'f',seg['a'],'〜',f,'止まり',seg['n'],{k:(dict(v) if isinstance(v,dict) else v) for k,v in seg.items() if k not in('a','n')})
for f in range(F):
    e.step([['A'],['START']][f//16%2] if frz>Z and f%16<3 else ['RIGHT']); m=np.array(mem(e),dtype='u1')
    m[0xB044]=20
    if w16(m,0x8076)==w16(pm,0x8076):
        frz+=1
        if seg is None: seg=dict(a=f,n=0,経過=w16(m,0x8076),n804C=0,画面=0,種類={},k={})
        seg['n']+=1; d=m!=pm; seg['n804C']+=bool(d[0x804C:0x804E].any()); seg['画面']+=bool(d[0xF096:0xF09E].any())
        for a in SLOTS:
            if w16(m,a) and d[a:a+0x2C].any():
                mv=bool(d[a+8:a+16].any()); q=(group(a),'%04X'%w16(m,a),'動く' if mv else '数えだけ'); seg['種類'][q]=seg['種類'].get(q,0)+1
        seg['k']={'8000':hex(w16(m,0x8000)),'8002':hex(w16(m,0x8002)),'物':sum(1 for a in SLOTS if w16(m,a))}
    else: close(f); seg=None; frz=0
    pm=m
close(F)
