# 実：ヴァルケン場面 14 の相手の突進（段 $DA2D）の長さと、15 f ごとの横の位置（検証 653 章）。使い方：python3 v14rush.py st_sc14_play.bin
import sys,struct; sys.path.insert(0,'romtools')
from emu import Emu
e=Emu('v'); rd=lambda r,a:struct.unpack_from('<H',r,a)[0]
for mv in (0,1):
    e.load(open('assets/original/romdata/states/'+sys.argv[1],'rb').read()); S=None; o=[]; P=[]; on=False; w=None
    for f in range(3000):
        e.data.memory.assign(0x7E14D4,'|u1',0); e.data.memory.assign(0x7E14D5,'|u1',1)
        e.step(['A'] if f%16<4 and f<200 else ((['LEFT'] if f%360<180 else ['RIGHT']) if mv and f>=200 else [])); r=e.ram()[0x7E0000]
        if S is None: S=next((s for s in range(0x600,0x1A00,2) if rd(r,s+2) in(0x8283,0x8483) and rd(r,s) in(0xD9EA,0xDA2D)),None)
        if S is None: continue
        if w is None: w=[a for a in range(S,S+0x40,2)]
        d=rd(r,S)==0xDA2D
        if d: P.append([rd(r,a) for a in w])
        elif on:
            # 横の座標：毎 f なめらかに変わり、いちばん大きく動く欄
            c=[(abs(P[-1][i]-P[0][i]),hex(w[i]-S),[abs(p[i]-P[0][i]) for p in P[14:75:15]]) for i in range(len(w)) if all(abs(a[i]-b[i])<12 for a,b in zip(P,P[1:]))]; o.append((len(P),sorted(c)[::-1][:2])); P=[]
        on=d
    print('動く' if mv else '止まる',o[:7],flush=True)
