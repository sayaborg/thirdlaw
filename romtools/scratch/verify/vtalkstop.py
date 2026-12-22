# ヴァルケン：会話の間に何が止まり何が動くか（検証 336 章）。場面 N に入り、右を押しつづけ、場面の時計 $19C2 が止まった区間ごとに、動いた f の数を数える
# 使い方：python3 romtools/scratch/verify/vtalkstop.py N [f]   会話は 200 f 放っておいてから B で送る
import sys,struct; sys.path[:0]=['romtools']
import numpy as np
from emu import Emu
N=int(sys.argv[1]); F=int(sys.argv[2]) if len(sys.argv)>2 else 2500
e=Emu('v'); e.load(open('assets/original/romdata/states/st_sc13_play.bin','rb').read())
R=lambda: np.frombuffer(bytes(e.ram()[0x7E0000]),'u1').copy()
w=lambda m,a: int(m[a])|int(m[a+1])<<8
W=lambda a,v: [e.data.memory.assign(0x7E0000+a+i,'|u1',(v>>(8*i))&255) for i in(0,1)]
W(0x19D0,N-1); W(0x0202,0); W(0x01FE,2); W(0x14D2,0x8026)
pm=R(); st=None; seg=None; out=[]; frz=0
def close(f):
    if seg and seg['n']>=8: print('  f',seg['a'],'〜',f,'止まり',seg['n'],'時計',seg['c'],{k:v for k,v in seg.items() if k not in('a','n','c')})
for f in range(F):
    W(0x14D4,256)
    key=['B'] if frz>200 and f%16<2 or st is None and f%24<2 else ['RIGHT']
    e.step(key); m=R()
    if st is None:
        if w(m,0x19D0)==N and f>60 and w(m,0x14CA) : st=f
        pm=m; continue
    if w(m,0x19D0)!=N: break
    if w(m,0x19C2)==w(pm,0x19C2):
        frz+=1
        if seg is None: seg=dict(a=f-st,n=0,c=w(m,0x19C2),自機=0,画面=0,物=0,物の数え=0,旗03CE=0)
        seg['n']+=1; d=m!=pm
        seg['自機']+=bool(d[0x14EA:0x14F2].any()); seg['画面']+=bool(d[0x19CC:0x19D0].any()); seg['旗03CE']=w(m,0x03CE)
        o=[a for a in range(0x0600,0x1A00-58,58)]
        seg['物の数え']+=bool(d[0x0600:0x14CA].any() or d[0x1504:0x19A0].any()); seg.setdefault('変わる番地',set())
        seg['変わる番地']|={hex(i) for i in np.nonzero(d[0x600:0x1A00])[0]+0x600 if not 0x1990<=i<0x1A00} if seg['n']>4 else set()
    else:
        close(f-st); seg=None; frz=0
    pm=m
close(f-st if st else f); print('場面',N,'終わり f',f)
